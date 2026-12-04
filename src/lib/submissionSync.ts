import type { CandidateProfile } from "@/src/types/talentMatch";
import {
  supabase,
  isSupabaseConfigured,
  isSupabaseInCooldown,
  markSupabaseSuccess,
  markSupabaseFailure,
  withTimeout,
  SUPABASE_REQUEST_TIMEOUT_MS
} from "@/src/lib/supabaseClient";
import {
  listPendingSubmissions,
  upsertPendingSubmission,
  deletePendingSubmission,
  sanitizeCachePayload,
  type PendingSubmissionKind,
  type PendingSubmissionRecord
} from "@/src/lib/indexedDbCache";

export type CloudSyncStatus = "idle" | "syncing" | "synced" | "pending" | "failed";

export interface SubmissionSyncResult {
  synced: boolean;
  pending: boolean;
  status: CloudSyncStatus;
  idempotencyKey: string;
  error?: string;
  deduplicated?: boolean;
}

export interface PendingSyncBatchResult {
  syncedCount: number;
  remainingCount: number;
  lastError?: string;
}

export const MAX_AUTO_SYNC_ATTEMPTS = 5;

const activeSubmissionLocks = new Map<string, Promise<SubmissionSyncResult>>();
const lastSyncedFingerprintByUser = new Map<string, string>();

/**
 * Deterministic FNV-1a 32-bit hash over stable profile content fields so
 * retries/double-clicks with unchanged data share one idempotencyKey.
 */
export function computeProfileFingerprint(profile: CandidateProfile): string {
  const canonical = {
    id: profile.id || "",
    fullName: (profile.fullName || "").trim(),
    email: (profile.email || "").trim().toLowerCase(),
    phone: (profile.phone || "").trim(),
    location: (profile.location || "").trim(),
    githubUrl: (profile.githubUrl || "").trim(),
    linkedinUrl: (profile.linkedinUrl || "").trim(),
    portfolioUrl: (profile.portfolioUrl || "").trim(),
    summaryHeadline: (profile.summaryHeadline || "").trim(),
    preferredRoles: profile.preferredRoles || [],
    careerPreferences: profile.careerPreferences || null,
    education: profile.education || [],
    skills: profile.skills || [],
    projects: profile.projects || [],
    hackathons: profile.hackathons || [],
    internships: profile.internships || [],
    certifications: profile.certifications || [],
    isCompleted: Boolean(profile.isCompleted)
  };
  const str = JSON.stringify(canonical);
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `prof_${(hash >>> 0).toString(16)}_${str.length}`;
}

function isMissingOptionalTableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const anyErr = err as { code?: unknown; message?: unknown; status?: unknown };
  const code = String(anyErr.code || "").toUpperCase();
  const msg = String(anyErr.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("could not find the table") ||
    msg.includes("does not exist")
  );
}

function formatErrorMessage(err: unknown): string {
  if (!err) return "Cloud synchronization unavailable.";
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object" && "message" in err && typeof (err as any).message === "string") {
    return (err as any).message;
  }
  return String(err);
}

function getPendingRecordId(userId: string, kind: PendingSubmissionKind): string {
  return `pending:${userId}:${kind}`;
}

async function queuePendingDraft(
  userId: string,
  kind: PendingSubmissionKind,
  profile: CandidateProfile,
  idempotencyKey: string,
  errorMsg: string,
  previousAttempts = 0
): Promise<void> {
  const now = new Date().toISOString();
  const id = getPendingRecordId(userId, kind);
  const existingList = await listPendingSubmissions<CandidateProfile>(userId);
  const existing = existingList.find((item) => item.id === id);

  const attempts = Math.max(previousAttempts, existing?.attempts || 0) + 1;
  const sanitizedProfile = sanitizeCachePayload(profile);

  await upsertPendingSubmission<CandidateProfile>({
    id,
    idempotencyKey,
    userId,
    kind,
    payload: sanitizedProfile,
    status: attempts >= MAX_AUTO_SYNC_ATTEMPTS ? "failed" : "pending",
    attempts,
    lastError: errorMsg,
    createdAt: existing?.createdAt || now,
    updatedAt: now
  });
}

async function performSupabaseProfileSync(
  profile: CandidateProfile,
  userId: string
): Promise<void> {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error("Supabase backend is currently unavailable.");
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("Device is offline.");
  }
  if (isSupabaseInCooldown()) {
    throw new Error("Supabase service is temporarily in recovery cooldown.");
  }

  // Enforce authenticated Supabase session matching userId (never bypass Auth/RLS)
  const sessionRes = await withTimeout(
    supabase.auth.getSession(),
    SUPABASE_REQUEST_TIMEOUT_MS,
    "Authentication session check timed out."
  );

  if (sessionRes.error) {
    throw sessionRes.error;
  }

  const activeSessionUserId = sessionRes.data?.session?.user?.id;
  if (!activeSessionUserId || activeSessionUserId !== userId) {
    throw new Error("Active authenticated session is unavailable for cloud synchronization.");
  }

  const sanitizedProfile = sanitizeCachePayload(profile);

  const updateRes = await withTimeout(
    supabase.auth.updateUser({
      data: {
        candidate_profile: sanitizedProfile,
        isCompleted: Boolean(sanitizedProfile.isCompleted),
        full_name: sanitizedProfile.fullName
      }
    }),
    SUPABASE_REQUEST_TIMEOUT_MS,
    "Cloud profile metadata update timed out."
  );

  if (updateRes.error) {
    throw updateRes.error;
  }

  const upsertRes = await withTimeout(
    Promise.resolve(
      supabase.from("candidate_profiles").upsert(
        {
          id: sanitizedProfile.id,
          user_id: userId,
          full_name: sanitizedProfile.fullName,
          email: sanitizedProfile.email,
          profile_data: sanitizedProfile,
          updated_at: sanitizedProfile.updatedAt || new Date().toISOString()
        },
        { onConflict: "user_id" }
      )
    ),
    SUPABASE_REQUEST_TIMEOUT_MS,
    "Cloud profile table synchronization timed out."
  );

  if (upsertRes.error && !isMissingOptionalTableError(upsertRes.error)) {
    throw upsertRes.error;
  }

  markSupabaseSuccess();
}

/**
 * Submits a student profile/draft update to Supabase with:
 * - In-flight deduplication (prevents accidental duplicate submissions on double-clicks/retries)
 * - Fingerprint idempotency check (skips redundant unchanged network requests)
 * - IndexedDB pending draft persistence if Supabase is temporarily unavailable
 * - Honest return status (never falsely reports failed sync as synced)
 */
export async function submitCandidateProfileToSupabase(
  profile: CandidateProfile,
  userId: string,
  options: {
    kind?: PendingSubmissionKind;
    force?: boolean;
  } = {}
): Promise<SubmissionSyncResult> {
  const kind = options.kind || "candidate_profile";
  const idempotencyKey = computeProfileFingerprint(profile);
  const lockKey = `${userId}:${kind}:${idempotencyKey}`;

  // Reuse in-flight request for the exact same user + payload
  const existingLock = activeSubmissionLocks.get(lockKey);
  if (existingLock) {
    return existingLock;
  }

  // Skip redundant network call if exact payload is already confirmed synced
  const pendingId = getPendingRecordId(userId, kind);
  const existingPending = (await listPendingSubmissions<CandidateProfile>(userId)).find(
    (p) => p.id === pendingId
  );

  if (
    !options.force &&
    !existingPending &&
    lastSyncedFingerprintByUser.get(userId) === idempotencyKey
  ) {
    return {
      synced: true,
      pending: false,
      status: "synced",
      idempotencyKey,
      deduplicated: true
    };
  }

  const execute = async (): Promise<SubmissionSyncResult> => {
    try {
      await performSupabaseProfileSync(profile, userId);
      lastSyncedFingerprintByUser.set(userId, idempotencyKey);
      // Clear any superseded pending drafts for this user
      await deletePendingSubmission(getPendingRecordId(userId, "candidate_profile"));
      await deletePendingSubmission(getPendingRecordId(userId, "resume_draft"));
      return {
        synced: true,
        pending: false,
        status: "synced",
        idempotencyKey
      };
    } catch (err) {
      markSupabaseFailure(err);
      const errorMsg = formatErrorMessage(err);
      await queuePendingDraft(
        userId,
        kind,
        profile,
        idempotencyKey,
        errorMsg,
        existingPending?.attempts || 0
      );
      return {
        synced: false,
        pending: true,
        status: "pending",
        idempotencyKey,
        error: errorMsg
      };
    }
  };

  const task = execute().finally(() => {
    if (activeSubmissionLocks.get(lockKey) === task) {
      activeSubmissionLocks.delete(lockKey);
    }
  });

  activeSubmissionLocks.set(lockKey, task);
  return task;
}

/**
 * Replays pending IndexedDB drafts for the authenticated user when connectivity returns.
 * Respects MAX_AUTO_SYNC_ATTEMPTS and cooldown windows to prevent infinite retry storms.
 */
export async function syncPendingSubmissionsForUser(
  userId: string,
  options: { resetAttemptLimit?: boolean } = {}
): Promise<PendingSyncBatchResult> {
  if (!userId || !supabase || !isSupabaseConfigured) {
    const existing = userId ? await listPendingSubmissions(userId) : [];
    return { syncedCount: 0, remainingCount: existing.length };
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    const existing = await listPendingSubmissions(userId);
    return { syncedCount: 0, remainingCount: existing.length };
  }
  if (!options.resetAttemptLimit && isSupabaseInCooldown()) {
    const existing = await listPendingSubmissions(userId);
    return { syncedCount: 0, remainingCount: existing.length };
  }

  const pendingItems = await listPendingSubmissions<CandidateProfile>(userId);
  if (pendingItems.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  let syncedCount = 0;
  let lastError: string | undefined;

  for (const item of pendingItems) {
    if (!options.resetAttemptLimit && item.attempts >= MAX_AUTO_SYNC_ATTEMPTS) {
      continue;
    }

    const lockKey = `${userId}:${item.kind}:${item.idempotencyKey}`;
    if (activeSubmissionLocks.has(lockKey)) {
      continue;
    }

    try {
      await upsertPendingSubmission({
        ...item,
        status: "syncing",
        updatedAt: new Date().toISOString()
      });
      await performSupabaseProfileSync(item.payload, userId);
      lastSyncedFingerprintByUser.set(userId, item.idempotencyKey);
      await deletePendingSubmission(item.id);
      syncedCount += 1;
    } catch (err) {
      markSupabaseFailure(err);
      lastError = formatErrorMessage(err);
      const nextAttempts = item.attempts + 1;
      await upsertPendingSubmission({
        ...item,
        status: nextAttempts >= MAX_AUTO_SYNC_ATTEMPTS ? "failed" : "pending",
        attempts: nextAttempts,
        lastError,
        updatedAt: new Date().toISOString()
      });
      // Stop processing remaining items on outage/rate-limit
      break;
    }
  }

  const remaining = await listPendingSubmissions(userId);
  return {
    syncedCount,
    remainingCount: remaining.length,
    lastError
  };
}

export async function getLatestPendingDraftForUser(
  userId: string
): Promise<PendingSubmissionRecord<CandidateProfile> | null> {
  if (!userId) return null;
  const items = await listPendingSubmissions<CandidateProfile>(userId);
  if (items.length === 0) return null;
  return items[items.length - 1];
}

export function __resetSubmissionSyncForTests(): void {
  activeSubmissionLocks.clear();
  lastSyncedFingerprintByUser.clear();
}
