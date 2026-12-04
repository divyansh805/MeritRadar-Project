/**
 * Security-first IndexedDB persistence layer for:
 *  1. Read-only public catalog data (companies, company profiles, skills, roadmaps)
 *  2. User-scoped pending submission drafts (profile/resume saves awaiting cloud sync)
 *
 * Security invariants:
 *  - Public catalog store strictly rejects private student data or credentials.
 *  - Neither store ever persists passwords, access/refresh tokens, or service-role keys.
 *  - Falls back cleanly to an isolated in-memory Map when IndexedDB is unavailable
 *    (e.g. SSR, restricted private browsing, or Node test environments).
 */

const DB_NAME = "meritradar_cache_v1";
const DB_VERSION = 1;
const PUBLIC_CATALOG_STORE = "public_catalog";
const PENDING_SUBMISSIONS_STORE = "pending_submissions";

export interface PublicCatalogCacheEntry<T = unknown> {
  key: string;
  data: T;
  updatedAt: number;
  itemCount: number;
}

export type PendingSubmissionKind = "candidate_profile" | "resume_draft";
export type PendingSubmissionStatus = "pending" | "syncing" | "failed";

export interface PendingSubmissionRecord<T = unknown> {
  id: string;
  idempotencyKey: string;
  userId: string;
  kind: PendingSubmissionKind;
  payload: T;
  status: PendingSubmissionStatus;
  attempts: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

const ALLOWED_PUBLIC_CATALOG_PREFIXES = [
  "companies_list",
  "company_radar_dataset",
  "company_profile:",
  "company_skills:",
  "skill_master_catalog"
] as const;

const SENSITIVE_KEY_PATTERN =
  /^(password|passcode|token|access_token|refresh_token|id_token|secret|service_role|service_role_key|api_key|apikey|authorization|jwt|private_key)$/i;

export function isAllowedPublicCatalogKey(key: string): boolean {
  return ALLOWED_PUBLIC_CATALOG_PREFIXES.some(
    (prefix) => key === prefix || (prefix.endsWith(":") && key.startsWith(prefix))
  );
}

/**
 * Recursively strips any accidental credential/token fields before persisting locally.
 */
export function sanitizeCachePayload<T>(value: T, depth = 0): T {
  if (depth > 12 || value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeCachePayload(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      continue;
    }
    clean[k] = sanitizeCachePayload(v, depth + 1);
  }
  return clean as T;
}

function hasValidCatalogData(data: unknown): boolean {
  if (data === null || data === undefined) return false;
  if (Array.isArray(data)) return data.length > 0;
  if (typeof data === "object") return Object.keys(data as Record<string, unknown>).length > 0;
  return true;
}

function getItemCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  return data ? 1 : 0;
}

// In-memory fallback stores used when IndexedDB is unavailable or fails
const memoryPublicCatalog = new Map<string, PublicCatalogCacheEntry>();
const memoryPendingSubmissions = new Map<string, PendingSubmissionRecord>();

let dbPromise: Promise<IDBDatabase | null> | null = null;
let idbDisabledForSession = false;

function hasIndexedDbSupport(): boolean {
  return (
    !idbDisabledForSession &&
    typeof globalThis !== "undefined" &&
    typeof globalThis.indexedDB !== "undefined" &&
    globalThis.indexedDB !== null
  );
}

function openCacheDatabase(): Promise<IDBDatabase | null> {
  if (!hasIndexedDbSupport()) {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = globalThis.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PUBLIC_CATALOG_STORE)) {
          db.createObjectStore(PUBLIC_CATALOG_STORE, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(PENDING_SUBMISSIONS_STORE)) {
          const store = db.createObjectStore(PENDING_SUBMISSIONS_STORE, { keyPath: "id" });
          store.createIndex("by_userId", "userId", { unique: false });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        idbDisabledForSession = true;
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      idbDisabledForSession = true;
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function runIdbRequest<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  return openCacheDatabase().then((db) => {
    if (!db) return null;
    return new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
        tx.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  });
}

/* -------------------------------------------------------------------------- */
/* Public Catalog Cache API (Read-Only Company & Skill Catalog Only)          */
/* -------------------------------------------------------------------------- */

export async function readPublicCatalogCache<T>(
  key: string
): Promise<PublicCatalogCacheEntry<T> | null> {
  if (!isAllowedPublicCatalogKey(key)) {
    return null;
  }

  const mem = memoryPublicCatalog.get(key) as PublicCatalogCacheEntry<T> | undefined;
  const dbEntry = await runIdbRequest<PublicCatalogCacheEntry<T>>(
    PUBLIC_CATALOG_STORE,
    "readonly",
    (store) => store.get(key)
  );

  if (dbEntry && hasValidCatalogData(dbEntry.data)) {
    // Keep memory mirror synchronized
    memoryPublicCatalog.set(key, dbEntry);
    return dbEntry;
  }

  if (mem && hasValidCatalogData(mem.data)) {
    return mem;
  }

  return null;
}

export async function writePublicCatalogCache<T>(
  key: string,
  data: T
): Promise<boolean> {
  if (!isAllowedPublicCatalogKey(key)) {
    console.warn(`[Cache] Blocked disallowed public catalog key "${key}".`);
    return false;
  }

  // Never overwrite valid cached data with empty or invalid results
  if (!hasValidCatalogData(data)) {
    return false;
  }

  const sanitized = sanitizeCachePayload(data);
  if (!hasValidCatalogData(sanitized)) {
    return false;
  }

  const entry: PublicCatalogCacheEntry<T> = {
    key,
    data: sanitized,
    updatedAt: Date.now(),
    itemCount: getItemCount(sanitized)
  };

  memoryPublicCatalog.set(key, entry);

  await runIdbRequest(PUBLIC_CATALOG_STORE, "readwrite", (store) => store.put(entry));
  return true;
}

/* -------------------------------------------------------------------------- */
/* Pending Submission Draft Queue (User-Scoped, Credential-Free)              */
/* -------------------------------------------------------------------------- */

export async function listPendingSubmissions<T = unknown>(
  userId: string
): Promise<PendingSubmissionRecord<T>[]> {
  if (!userId || !userId.trim()) return [];

  const fromDb = await runIdbRequest<PendingSubmissionRecord<T>[]>(
    PENDING_SUBMISSIONS_STORE,
    "readonly",
    (store) => {
      try {
        return store.index("by_userId").getAll(userId);
      } catch {
        return store.getAll();
      }
    }
  );

  const byId = new Map<string, PendingSubmissionRecord<T>>();

  if (Array.isArray(fromDb)) {
    for (const rec of fromDb) {
      if (rec && rec.userId === userId) {
        byId.set(rec.id, rec);
        memoryPendingSubmissions.set(rec.id, rec);
      }
    }
  }

  for (const rec of memoryPendingSubmissions.values()) {
    if (rec && rec.userId === userId && !byId.has(rec.id)) {
      byId.set(rec.id, rec as PendingSubmissionRecord<T>);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
  );
}

export async function upsertPendingSubmission<T = unknown>(
  record: PendingSubmissionRecord<T>
): Promise<PendingSubmissionRecord<T> | null> {
  if (!record.userId || !record.userId.trim() || !record.id) {
    return null;
  }

  const cleanRecord: PendingSubmissionRecord<T> = {
    ...record,
    payload: sanitizeCachePayload(record.payload)
  };

  memoryPendingSubmissions.set(cleanRecord.id, cleanRecord);

  await runIdbRequest(PENDING_SUBMISSIONS_STORE, "readwrite", (store) =>
    store.put(cleanRecord)
  );

  return cleanRecord;
}

export async function deletePendingSubmission(id: string): Promise<void> {
  if (!id) return;
  memoryPendingSubmissions.delete(id);
  await runIdbRequest(PENDING_SUBMISSIONS_STORE, "readwrite", (store) => store.delete(id));
}

export async function clearPendingSubmissionsForUser(userId: string): Promise<void> {
  if (!userId) return;
  const existing = await listPendingSubmissions(userId);
  for (const rec of existing) {
    await deletePendingSubmission(rec.id);
  }
}

export function __resetIndexedDbCacheForTests(): void {
  memoryPublicCatalog.clear();
  memoryPendingSubmissions.clear();
  dbPromise = null;
  idbDisabledForSession = false;
}
