export type AuthUserRole = "candidate" | "company" | "admin";

export interface AuthenticatedProfileSummary {
  id: string;
  email: string;
  fullName: string;
  role: AuthUserRole;
  isDemoUser?: boolean;
}

export interface LocalStudentAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  createdAt: string;
}

export interface LocalStudentSession {
  id: string;
  name: string;
  email: string;
  role: "candidate";
  loggedInAt: string;
}

export interface StudentSignUpServiceResult {
  success: boolean;
  error?: string;
  account?: LocalStudentAccount;
}

export interface StudentSignInServiceResult {
  success: boolean;
  error?: string;
  user?: AuthenticatedProfileSummary;
}

export const STUDENT_ACCOUNTS_STORAGE_KEY = "meritradar_student_accounts_v1";
export const STUDENT_SESSION_STORAGE_KEY = "meritradar_student_session_v1";

const LEGACY_AUTH_LOCALSTORAGE_KEYS = [
  "radix_auth_session_v1",
  "skillsync_auth_session_v1",
  "meritradar_auth_session_v1",
  "auth_user",
  "auth_session",
  "isLoggedIn",
  "user_role",
  "candidate_auth"
];

function createLocalAccountId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `student-${crypto.randomUUID()}`;
  }
  return `student-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Removes legacy localStorage auth keys and any leftover demo student session entries
 * without modifying student profiles, saved JDs, assessments, or theme preferences.
 */
export function clearLegacyStudentAuthStorage(): void {
  try {
    if (typeof localStorage === "undefined") return;

    for (const key of LEGACY_AUTH_LOCALSTORAGE_KEYS) {
      localStorage.removeItem(key);
    }

    const prefixedKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith("radix_auth_") ||
          key.startsWith("skillsync_auth_") ||
          key.startsWith("meritradar_auth_") ||
          key.startsWith("demo_auth_"))
      ) {
        prefixedKeys.push(key);
      }
    }
    for (const key of prefixedKeys) {
      localStorage.removeItem(key);
    }

    // Purge any corrupted or demo entry if present inside the current session key
    const rawSession = localStorage.getItem(STUDENT_SESSION_STORAGE_KEY);
    if (rawSession) {
      try {
        const parsed = JSON.parse(rawSession) as Partial<LocalStudentSession> & {
          isDemoUser?: boolean;
        };
        if (
          !parsed ||
          typeof parsed.email !== "string" ||
          !parsed.email.trim() ||
          parsed.isDemoUser === true
        ) {
          localStorage.removeItem(STUDENT_SESSION_STORAGE_KEY);
        }
      } catch {
        localStorage.removeItem(STUDENT_SESSION_STORAGE_KEY);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export function getRegisteredStudentAccounts(): LocalStudentAccount[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(STUDENT_ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalStudentAccount =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.email === "string" &&
        typeof item.password === "string"
    );
  } catch {
    return [];
  }
}

function saveRegisteredStudentAccounts(accounts: LocalStudentAccount[]): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(STUDENT_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}

export function registerLocalStudentAccount(params: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): StudentSignUpServiceResult {
  const trimmedName = params.name.trim();
  const trimmedEmail = params.email.trim();
  const normalized = normalizeEmail(trimmedEmail);

  if (!trimmedName) {
    return { success: false, error: "Please enter your name." };
  }

  if (!trimmedEmail || !isValidEmailFormat(trimmedEmail)) {
    return { success: false, error: "Please enter a valid email address." };
  }

  if (!params.password) {
    return { success: false, error: "Please enter a password." };
  }

  if (params.password !== params.confirmPassword) {
    return { success: false, error: "Passwords do not match." };
  }

  const existingAccounts = getRegisteredStudentAccounts();
  const duplicate = existingAccounts.some(
    (acc) => normalizeEmail(acc.email) === normalized
  );

  if (duplicate) {
    return {
      success: false,
      error: "An account with this email is already registered."
    };
  }

  const newAccount: LocalStudentAccount = {
    id: createLocalAccountId(),
    name: trimmedName,
    email: trimmedEmail,
    password: params.password,
    createdAt: new Date().toISOString()
  };

  saveRegisteredStudentAccounts([...existingAccounts, newAccount]);

  return {
    success: true,
    account: newAccount
  };
}

export function loginLocalStudent(params: {
  email: string;
  password: string;
}): StudentSignInServiceResult {
  const trimmedEmail = params.email.trim();
  const normalized = normalizeEmail(trimmedEmail);

  if (!trimmedEmail || !params.password) {
    return {
      success: false,
      error: "Please enter your email and password."
    };
  }

  const accounts = getRegisteredStudentAccounts();
  if (accounts.length === 0) {
    return {
      success: false,
      error: "Please create an account first"
    };
  }

  const matched = accounts.find(
    (acc) =>
      normalizeEmail(acc.email) === normalized && acc.password === params.password
  );

  if (!matched) {
    return {
      success: false,
      error: "Invalid email or password"
    };
  }

  const sessionPayload: LocalStudentSession = {
    id: matched.id,
    name: matched.name,
    email: matched.email,
    role: "candidate",
    loggedInAt: new Date().toISOString()
  };

  if (typeof localStorage !== "undefined") {
    localStorage.setItem(
      STUDENT_SESSION_STORAGE_KEY,
      JSON.stringify(sessionPayload)
    );
  }

  return {
    success: true,
    user: {
      id: matched.id,
      email: matched.email,
      fullName: matched.name,
      role: "candidate",
      isDemoUser: false
    }
  };
}

export function getLocalStudentSession(): AuthenticatedProfileSummary | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(STUDENT_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalStudentSession>;
    if (
      !parsed ||
      typeof parsed.id !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.name !== "string"
    ) {
      return null;
    }

    return {
      id: parsed.id,
      email: parsed.email,
      fullName: parsed.name,
      role: "candidate",
      isDemoUser: false
    };
  } catch {
    return null;
  }
}

export function logoutLocalStudent(): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(STUDENT_SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
