import { createClient, SupabaseClient } from "@supabase/supabase-js";

const env = import.meta.env as Record<string, string | undefined>;

const rawUrl = (env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
const rawKey = (
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  env.VITE_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)?.trim();

export const SUPABASE_REQUEST_TIMEOUT_MS = 10_000;
const BASE_OUTAGE_COOLDOWN_MS = 15_000;
const MAX_OUTAGE_COOLDOWN_MS = 120_000;
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 30_000;

/**
 * Normalizes user-provided Supabase URLs:
 * - Accepts PostgreSQL connection strings: postgresql://...db.<ref>.supabase.co... -> https://<ref>.supabase.co
 * - Accepts full HTTPS URLs: https://<ref>.supabase.co
 * - Accepts hostnames: <ref>.supabase.co
 * - Accepts raw project refs: <ref> -> https://<ref>.supabase.co
 */
export function normalizeSupabaseUrl(input: string | undefined): string | null {
  if (!input) return null;
  let trimmed = input.trim();
  if (
    trimmed === "" ||
    trimmed.includes("YOUR_") ||
    trimmed.includes("MY_SUPABASE") ||
    trimmed === "placeholder"
  ) {
    return null;
  }

  // Handle PostgreSQL connection string format (e.g. postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres)
  const dbMatch = trimmed.match(/db\.([a-z0-9_-]+)\.supabase\.co/i);
  if (dbMatch && dbMatch[1]) {
    return `https://${dbMatch[1]}.supabase.co`;
  }

  // Handle standard supabase.co host match
  const hostMatch = trimmed.match(/([a-z0-9_-]+)\.supabase\.co/i);
  if (hostMatch && hostMatch[1]) {
    return `https://${hostMatch[1]}.supabase.co`;
  }

  // Prepend https:// if protocol is missing
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    if (!trimmed.includes(".")) {
      trimmed = `https://${trimmed}.supabase.co`;
    } else {
      trimmed = `https://${trimmed}`;
    }
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.origin;
    }
  } catch {
    return null;
  }
  return null;
}

function isServiceRoleOrSecretKey(key: string): boolean {
  if (key.startsWith("sb_secret_")) return true;
  const parts = key.split(".");
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(json) as { role?: string };
    return payload?.role === "service_role";
  } catch {
    return false;
  }
}

const resolvedUrl = normalizeSupabaseUrl(rawUrl);
const hasDisallowedSecretKey = Boolean(rawKey && isServiceRoleOrSecretKey(rawKey));

let configError: string | null = null;
if (!rawUrl || !rawKey) {
  configError =
    "Supabase credentials are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in your environment.";
} else if (!resolvedUrl) {
  configError = `Invalid Supabase URL "${rawUrl}". Expected a valid HTTP/HTTPS Supabase URL or project reference.`;
} else if (rawKey.length <= 5) {
  configError =
    "Invalid Supabase publishable/anon key. Verify VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY).";
} else if (hasDisallowedSecretKey) {
  configError =
    "A Supabase service_role/secret key cannot be used in frontend code. Configure VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) instead.";
}

export const supabaseConfigError: string | null = configError;
export const isSupabaseConfigured: boolean = configError === null;

if (configError) {
  console.warn(`[Supabase] ${configError}`);
}

/* -------------------------------------------------------------------------- */
/* Health, Timeout & Rate-Limit Circuit State                                 */
/* -------------------------------------------------------------------------- */

export interface SupabaseHealthState {
  status: "available" | "degraded" | "unconfigured";
  consecutiveFailures: number;
  cooldownUntil: number;
  lastSuccessAt: number | null;
  lastFailureAt: number | null;
  lastError: string | null;
}

const healthState: SupabaseHealthState = {
  status: isSupabaseConfigured ? "available" : "unconfigured",
  consecutiveFailures: 0,
  cooldownUntil: 0,
  lastSuccessAt: null,
  lastFailureAt: null,
  lastError: configError
};

export function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
  if (Number(anyErr.status) === 429 || String(anyErr.code) === "429") return true;
  const msg = String(anyErr.message || "").toLowerCase();
  return msg.includes("rate limit") || msg.includes("too many requests") || msg.includes("429");
}

export function isTransientSupabaseError(err: unknown): boolean {
  if (!err) return false;
  if (isRateLimitError(err)) return true;
  const anyErr = err as { name?: unknown; status?: unknown; code?: unknown; message?: unknown };
  const status = Number(anyErr.status);
  if (status >= 500 || status === 408 || status === 429) return true;
  const name = String(anyErr.name || "").toLowerCase();
  if (name === "aborterror" || name === "timeouterror") return true;
  const msg = String(anyErr.message || err || "").toLowerCase();
  return (
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    msg.includes("econn") ||
    msg.includes("unavailable") ||
    msg.includes("aborted") ||
    msg.includes("fetch")
  );
}

export function markSupabaseSuccess(): void {
  if (!isSupabaseConfigured) return;
  healthState.status = "available";
  healthState.consecutiveFailures = 0;
  healthState.cooldownUntil = 0;
  healthState.lastSuccessAt = Date.now();
  healthState.lastError = null;
}

export function markSupabaseFailure(err: unknown, retryAfterMs?: number): void {
  if (!isSupabaseConfigured) return;
  healthState.consecutiveFailures += 1;
  healthState.lastFailureAt = Date.now();
  healthState.lastError =
    err instanceof Error ? err.message : String((err as any)?.message || err || "Request failed");

  if (isRateLimitError(err)) {
    const cooldown =
      typeof retryAfterMs === "number" && retryAfterMs > 0
        ? Math.min(MAX_OUTAGE_COOLDOWN_MS, retryAfterMs)
        : DEFAULT_RATE_LIMIT_COOLDOWN_MS;
    healthState.status = "degraded";
    healthState.cooldownUntil = Date.now() + cooldown;
    return;
  }

  if (isTransientSupabaseError(err) && healthState.consecutiveFailures >= 2) {
    const backoff = Math.min(
      MAX_OUTAGE_COOLDOWN_MS,
      BASE_OUTAGE_COOLDOWN_MS * Math.pow(2, Math.min(3, healthState.consecutiveFailures - 2))
    );
    healthState.status = "degraded";
    healthState.cooldownUntil = Date.now() + backoff;
  }
}

export function isSupabaseInCooldown(): boolean {
  if (!isSupabaseConfigured) return true;
  if (healthState.cooldownUntil <= 0) return false;
  if (Date.now() >= healthState.cooldownUntil) {
    // Allow a single probe after cooldown expires
    healthState.cooldownUntil = 0;
    return false;
  }
  return true;
}

export function getSupabaseHealthState(): SupabaseHealthState {
  return { ...healthState };
}

export function __resetSupabaseHealthForTests(): void {
  healthState.status = isSupabaseConfigured ? "available" : "unconfigured";
  healthState.consecutiveFailures = 0;
  healthState.cooldownUntil = 0;
  healthState.lastSuccessAt = null;
  healthState.lastFailureAt = null;
  healthState.lastError = configError;
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs = SUPABASE_REQUEST_TIMEOUT_MS,
  timeoutMessage = "Supabase request timed out."
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error(timeoutMessage);
          err.name = "TimeoutError";
          reject(err);
        }, timeoutMs);
      })
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function parseRetryAfterMs(headerVal: string | null): number | undefined {
  if (!headerVal) return undefined;
  const seconds = Number(headerVal);
  if (Number.isFinite(seconds) && seconds > 0) {
    return seconds * 1000;
  }
  const dateMs = Date.parse(headerVal);
  if (Number.isFinite(dateMs)) {
    const delta = dateMs - Date.now();
    return delta > 0 ? delta : undefined;
  }
  return undefined;
}

/**
 * Timeout-bounded fetch wrapper attached to the Supabase JS client.
 * Prevents stalled TCP/TLS connections from hanging the UI and tracks 429/5xx health.
 */
export async function resilientSupabaseFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const callerSignal = init?.signal;

  if (callerSignal?.aborted) {
    controller.abort(callerSignal.reason);
  }

  const onCallerAbort = () => controller.abort(callerSignal?.reason);
  callerSignal?.addEventListener("abort", onCallerAbort, { once: true });

  const timeoutId = setTimeout(() => {
    const timeoutErr = new Error("Supabase request timed out.");
    timeoutErr.name = "TimeoutError";
    controller.abort(timeoutErr);
  }, SUPABASE_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(input, {
      ...init,
      signal: controller.signal
    });

    if (response.status === 429) {
      const retryMs = parseRetryAfterMs(response.headers.get("retry-after"));
      markSupabaseFailure({ status: 429, message: "Rate limit exceeded (429)" }, retryMs);
    } else if (response.status >= 500) {
      markSupabaseFailure({ status: response.status, message: `Supabase HTTP ${response.status}` });
    } else {
      markSupabaseSuccess();
    }

    return response;
  } catch (err) {
    markSupabaseFailure(err);
    throw err;
  } finally {
    clearTimeout(timeoutId);
    callerSignal?.removeEventListener("abort", onCallerAbort);
  }
}

let client: SupabaseClient | null = null;

if (isSupabaseConfigured && resolvedUrl && rawKey) {
  try {
    client = createClient(resolvedUrl, rawKey, {
      global: {
        fetch: resilientSupabaseFetch
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  } catch (err) {
    console.warn("[Supabase] Failed to initialize Supabase client:", err);
    client = null;
  }
}

export const supabase: SupabaseClient | null = client;

export function requireSupabaseClient(): SupabaseClient {
  if (!supabase || supabaseConfigError) {
    throw new Error(
      supabaseConfigError ||
        "Supabase client is not initialized. Verify VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY."
    );
  }
  return supabase;
}
