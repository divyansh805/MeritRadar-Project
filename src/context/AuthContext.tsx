import React, { createContext, useContext, useState, useEffect } from "react";
import { User, Session } from "@supabase/supabase-js";
import {
  supabase,
  isSupabaseConfigured,
  withTimeout,
  SUPABASE_REQUEST_TIMEOUT_MS
} from "@/src/lib/supabaseClient";
import {
  clearLegacyStudentAuthStorage,
  registerLocalStudentAccount,
  loginLocalStudent,
  getLocalStudentSession,
  logoutLocalStudent,
  type AuthUserRole,
  type AuthenticatedProfileSummary
} from "@/src/lib/studentAuthService";
import { toast } from "sonner";

export type UserRole = AuthUserRole;
export type AuthUser = AuthenticatedProfileSummary;

export interface SignUpResult {
  success: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
  emailVerified?: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  supabaseUser: User | null;
  session: Session | null;
  role: UserRole;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAuthConfigured: boolean;
  hasCompletedProfile: boolean;
  setHasCompletedProfile: (val: boolean) => void;
  signIn: (
    email: string,
    password: string,
    selectedRole?: UserRole
  ) => Promise<{ success: boolean; error?: string }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    role: UserRole,
    confirmPassword?: string
  ) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  loginAsDemo: (role: UserRole) => void;
  switchRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === "object" && err !== null && "message" in err) {
    const msg = String((err as { message?: unknown }).message || "").trim();
    if (msg) return msg;
  }
  if (err instanceof Error && err.message.trim()) return err.message.trim();
  return fallback;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    clearLegacyStudentAuthStorage();
    return getLocalStudentSession();
  });
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole>(() => {
    const localSession = getLocalStudentSession();
    return localSession ? "candidate" : "candidate";
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [hasCompletedProfile, setHasCompletedProfile] = useState<boolean>(false);

  const isAuthConfigured = Boolean(supabase && isSupabaseConfigured);

  // Restore local student session immediately; preserve Company Portal auth separately if active
  useEffect(() => {
    let mounted = true;

    clearLegacyStudentAuthStorage();
    const localStudent = getLocalStudentSession();
    if (localStudent) {
      setUser(localStudent);
      setRole("candidate");
      setSupabaseUser(null);
      setSession(null);
      setIsLoading(false);
      return () => {
        mounted = false;
      };
    }

    async function checkCompanySessionIfPresent() {
      if (!supabase || !isSupabaseConfigured) return;
      try {
        const { data } = await withTimeout(
          supabase.auth.getSession(),
          6000,
          "Session check timed out."
        );
        if (!mounted || !data?.session?.user) return;
        const meta = data.session.user.user_metadata || {};
        const assignedRole = meta.role as AuthUserRole | undefined;
        if (assignedRole === "company" || assignedRole === "admin") {
          setSupabaseUser(data.session.user);
          setSession(data.session);
          setRole(assignedRole);
          setUser({
            id: data.session.user.id,
            email: data.session.user.email || "",
            fullName: meta.full_name || meta.fullName || "Recruiter",
            role: assignedRole,
            isDemoUser: false
          });
        }
      } catch {
        // Ignore transient session errors
      }
    }

    void checkCompanySessionIfPresent();

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = async (
    email: string,
    password: string,
    selectedRole: UserRole = "candidate"
  ): Promise<{ success: boolean; error?: string }> => {
    // Student login: strictly localStorage-based temporary demo auth (no Supabase/API/OTP)
    if (selectedRole === "candidate") {
      const res = loginLocalStudent({ email, password });
      if (res.success && res.user) {
        setUser(res.user);
        setRole("candidate");
        setSupabaseUser(null);
        setSession(null);
      }
      return { success: res.success, error: res.error };
    }

    // Company Portal authentication preserved untouched
    if (!supabase || !isSupabaseConfigured) {
      return {
        success: false,
        error: "Company authentication service is unavailable."
      };
    }

    setIsLoading(true);
    try {
      const { data, error } = await withTimeout(
        supabase.auth.signInWithPassword({ email: email.trim(), password }),
        SUPABASE_REQUEST_TIMEOUT_MS,
        "Sign in timed out. Please try again."
      );
      if (error || !data?.user) {
        return {
          success: false,
          error: extractErrorMessage(error, "Sign in failed. Please check your credentials.")
        };
      }
      const meta = data.user.user_metadata || {};
      const assignedRole: AuthUserRole = (meta.role as AuthUserRole) || selectedRole;
      setSession(data.session || null);
      setSupabaseUser(data.user);
      setRole(assignedRole);
      setUser({
        id: data.user.id,
        email: data.user.email || email.trim(),
        fullName: meta.full_name || meta.fullName || "Recruiter",
        role: assignedRole,
        isDemoUser: false
      });
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: extractErrorMessage(err, "Unable to sign in right now.")
      };
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    assignedRole: UserRole,
    confirmPassword?: string
  ): Promise<SignUpResult> => {
    // Student signup: strictly localStorage-based registration (no Supabase/OTP/email verification)
    if (assignedRole === "candidate") {
      const res = registerLocalStudentAccount({
        name: fullName,
        email,
        password,
        confirmPassword: confirmPassword ?? password
      });
      return {
        success: res.success,
        error: res.error
      };
    }

    // Company Portal signup preserved untouched
    if (!supabase || !isSupabaseConfigured) {
      return {
        success: false,
        error: "Company authentication service is unavailable."
      };
    }

    setIsLoading(true);
    try {
      const { data, error } = await withTimeout(
        supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim() || "Recruiter",
              role: assignedRole,
              isCompleted: false
            }
          }
        }),
        SUPABASE_REQUEST_TIMEOUT_MS,
        "Account creation timed out. Please try again."
      );
      if (error || !data?.user) {
        return {
          success: false,
          error: extractErrorMessage(error, "Could not create company account.")
        };
      }
      setSession(data.session || null);
      setSupabaseUser(data.user);
      setRole(assignedRole);
      setUser({
        id: data.user.id,
        email: data.user.email || email.trim(),
        fullName: fullName.trim() || "Recruiter",
        role: assignedRole,
        isDemoUser: false
      });
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: extractErrorMessage(err, "Could not create company account.")
      };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    const previousRole = role;
    logoutLocalStudent();

    if (previousRole !== "candidate" && supabase && isSupabaseConfigured) {
      try {
        await withTimeout(supabase.auth.signOut(), 6000, "Sign out timed out.");
      } catch {
        // Ignore network errors on signOut
      }
    }

    setUser(null);
    setSupabaseUser(null);
    setSession(null);
    setRole("candidate");
    setHasCompletedProfile(false);
    toast.info("Logged out successfully.");
  };

  const resetPassword = async (email: string) => {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      return { success: false, error: "Please enter your work email address." };
    }
    if (!supabase || !isSupabaseConfigured) {
      return {
        success: false,
        error: "Password reset service is unavailable."
      };
    }
    try {
      const { error } = await withTimeout(
        supabase.auth.resetPasswordForEmail(normalizedEmail),
        SUPABASE_REQUEST_TIMEOUT_MS,
        "Password reset request timed out."
      );
      if (error) {
        return {
          success: false,
          error: extractErrorMessage(error, "Unable to send password reset email.")
        };
      }
      return { success: true };
    } catch (err: unknown) {
      return {
        success: false,
        error: extractErrorMessage(err, "Unable to send password reset email.")
      };
    }
  };

  // Kept solely for Company Portal preview button in untouched CompanyAuth.tsx;
  // student demo login and hardcoded student credentials have been removed.
  const loginAsDemo = (demoRole: UserRole) => {
    if (demoRole !== "company" && demoRole !== "admin") return;
    const demoUser: AuthUser = {
      id: "company-preview-session",
      email: "company-preview@meritradar.local",
      fullName: "Company Recruiter Preview",
      role: demoRole,
      isDemoUser: true
    };
    setUser(demoUser);
    setRole(demoRole);
    setHasCompletedProfile(false);
    toast.success("Entered Company Portal preview.");
  };

  const switchRole = (newRole: UserRole) => {
    if (user) {
      setUser({ ...user, role: newRole });
      setRole(newRole);
      toast.info(
        `Switched active view to ${newRole === "company" ? "Company Recruiter" : "Candidate"}`
      );
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        supabaseUser,
        session,
        role,
        isLoading,
        isAuthenticated: Boolean(user),
        isAuthConfigured,
        hasCompletedProfile,
        setHasCompletedProfile,
        signIn,
        signUp,
        signOut,
        resetPassword,
        loginAsDemo,
        switchRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
