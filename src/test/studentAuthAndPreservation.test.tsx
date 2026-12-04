import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider } from "@/src/context/ThemeContext";
import { TooltipProvider } from "@/src/components/ui/tooltip";
import { AuthProvider } from "@/src/context/AuthContext";
import { CompanyProvider } from "@/src/context/CompanyContext";
import { CandidateProvider } from "@/src/context/CandidateContext";
import { LandingPage } from "@/src/pages/LandingPage";
import { Auth } from "@/src/pages/Auth";
import { CompanyAuth } from "@/src/pages/CompanyAuth";
import { CandidateLayout } from "@/src/components/candidate/CandidateLayout";
import { JDAnalytics } from "@/src/pages/candidate/JDAnalytics";
import { ProfileBuilder } from "@/src/pages/candidate/ProfileBuilder";
import {
  STUDENT_ACCOUNTS_STORAGE_KEY,
  STUDENT_SESSION_STORAGE_KEY,
  clearLegacyStudentAuthStorage,
  registerLocalStudentAccount,
  loginLocalStudent,
  getLocalStudentSession,
  logoutLocalStudent,
  getRegisteredStudentAccounts
} from "@/src/lib/studentAuthService";
import { __resetIndexedDbCacheForTests } from "@/src/lib/indexedDbCache";
import { __clearCompanyApiInFlightForTests } from "@/src/lib/companyApi";
import { __resetSubmissionSyncForTests } from "@/src/lib/submissionSync";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
}

function renderAppRoute(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AuthProvider>
            <CompanyProvider>
              <CandidateProvider>
                <MemoryRouter initialEntries={[initialEntry]}>
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/get-started" element={<Auth />} />
                    <Route path="/login" element={<Auth />} />
                    <Route path="/company/login" element={<CompanyAuth />} />
                    <Route path="/candidate" element={<CandidateLayout />}>
                      <Route path="jd" element={<JDAnalytics />} />
                      <Route path="profile-builder" element={<ProfileBuilder />} />
                    </Route>
                  </Routes>
                </MemoryRouter>
              </CandidateProvider>
            </CompanyProvider>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe("Simple Local Student Auth, Cleanup & Platform Preservation", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: createMemoryStorage(),
      configurable: true,
      writable: true
    });
    Object.defineProperty(globalThis, "sessionStorage", {
      value: createMemoryStorage(),
      configurable: true,
      writable: true
    });
    __resetIndexedDbCacheForTests();
    __clearCompanyApiInFlightForTests();
    __resetSubmissionSyncForTests();
  });

  it("1. Removes old localStorage auth & demo keys while preserving non-auth app data and removing hardcoded student demo login", () => {
    globalThis.localStorage.setItem(
      "radix_auth_session_v1",
      JSON.stringify({ email: "aarav.sharma@jssaten.ac.in", isDemoUser: true })
    );
    globalThis.localStorage.setItem("skillsync_auth_session_v1", "old-session");
    globalThis.localStorage.setItem("isLoggedIn", "true");
    globalThis.localStorage.setItem("radix_auth_legacy_flag", "1");
    globalThis.localStorage.setItem("meritradar_theme_v1", "dark");
    globalThis.localStorage.setItem("radix_candidate_profile_user1", '{"fullName":"Priya"}');

    clearLegacyStudentAuthStorage();

    expect(globalThis.localStorage.getItem("radix_auth_session_v1")).toBeNull();
    expect(globalThis.localStorage.getItem("skillsync_auth_session_v1")).toBeNull();
    expect(globalThis.localStorage.getItem("isLoggedIn")).toBeNull();
    expect(globalThis.localStorage.getItem("radix_auth_legacy_flag")).toBeNull();

    // App data & preferences remain completely intact
    expect(globalThis.localStorage.getItem("meritradar_theme_v1")).toBe("dark");
    expect(globalThis.localStorage.getItem("radix_candidate_profile_user1")).toBe('{"fullName":"Priya"}');

    const authContextSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/context/AuthContext.tsx"),
      "utf-8"
    );
    expect(authContextSrc).not.toContain("aarav.sharma@jssaten.ac.in");
    expect(authContextSrc).not.toContain("demo-candidate-aarav");
  });

  it("2. Simple signup validates password confirmation, checks duplicate emails, and saves accounts locally in localStorage", () => {
    const mismatchRes = registerLocalStudentAccount({
      name: "Priya Sharma",
      email: "priya@university.edu",
      password: "mypassword",
      confirmPassword: "differentpassword"
    });
    expect(mismatchRes.success).toBe(false);
    expect(mismatchRes.error).toContain("Passwords do not match");
    expect(getRegisteredStudentAccounts()).toHaveLength(0);

    const createRes = registerLocalStudentAccount({
      name: "Priya Sharma",
      email: "priya@university.edu",
      password: "mypassword",
      confirmPassword: "mypassword"
    });
    expect(createRes.success).toBe(true);
    expect(createRes.account?.name).toBe("Priya Sharma");
    expect(createRes.account?.email).toBe("priya@university.edu");

    // Stored separately from session in localStorage
    expect(globalThis.localStorage.getItem(STUDENT_ACCOUNTS_STORAGE_KEY)).not.toBeNull();
    expect(globalThis.localStorage.getItem(STUDENT_SESSION_STORAGE_KEY)).toBeNull();

    // Rejects duplicate email regardless of casing
    const duplicateRes = registerLocalStudentAccount({
      name: "Another Priya",
      email: "PRIYA@university.edu",
      password: "otherpassword",
      confirmPassword: "otherpassword"
    });
    expect(duplicateRes.success).toBe(false);
    expect(duplicateRes.error?.toLowerCase()).toContain("already registered");
    expect(getRegisteredStudentAccounts()).toHaveLength(1);
  });

  it("3. Simple login enforces exact messages, stores session separately, restores session, and clears session on logout", () => {
    // Empty fields -> clear validation error
    const blankLoginRes = loginLocalStudent({ email: "", password: "" });
    expect(blankLoginRes.success).toBe(false);
    expect(blankLoginRes.error).toBe("Please enter your email and password.");

    // No registered accounts yet
    const emptyLoginRes = loginLocalStudent({
      email: "priya@university.edu",
      password: "mypassword"
    });
    expect(emptyLoginRes.success).toBe(false);
    expect(emptyLoginRes.error).toBe("Please create an account first");

    // Register account
    registerLocalStudentAccount({
      name: "Priya Sharma",
      email: "priya@university.edu",
      password: "mypassword",
      confirmPassword: "mypassword"
    });

    // Wrong password -> "Invalid email or password"
    const badPwRes = loginLocalStudent({
      email: "priya@university.edu",
      password: "wrong"
    });
    expect(badPwRes.success).toBe(false);
    expect(badPwRes.error).toBe("Invalid email or password");

    // Wrong email -> "Invalid email or password"
    const badEmailRes = loginLocalStudent({
      email: "other@university.edu",
      password: "mypassword"
    });
    expect(badEmailRes.success).toBe(false);
    expect(badEmailRes.error).toBe("Invalid email or password");

    // Valid credentials -> opens session separately without storing password in session
    const okRes = loginLocalStudent({
      email: "priya@university.edu",
      password: "mypassword"
    });
    expect(okRes.success).toBe(true);
    expect(okRes.user?.fullName).toBe("Priya Sharma");
    expect(okRes.user?.email).toBe("priya@university.edu");

    const rawSession = globalThis.localStorage.getItem(STUDENT_SESSION_STORAGE_KEY);
    expect(rawSession).not.toBeNull();
    expect(rawSession).not.toContain("mypassword");
    expect(getLocalStudentSession()?.email).toBe("priya@university.edu");

    // Logout clears current session only while keeping registered accounts intact
    logoutLocalStudent();
    expect(getLocalStudentSession()).toBeNull();
    expect(globalThis.localStorage.getItem(STUDENT_SESSION_STORAGE_KEY)).toBeNull();
    expect(getRegisteredStudentAccounts()).toHaveLength(1);
  });

  it("4. Login and Sign Up UI match requested fields/buttons, and Student Workspace exposes Logout when logged in", () => {
    const loginHtml = renderAppRoute("/get-started");
    expect(loginHtml).toContain("Email");
    expect(loginHtml).toContain("Password");
    expect(loginHtml).toContain("Login");
    expect(loginHtml).toContain("Don&#x27;t have an account?");
    expect(loginHtml).toContain("Sign Up");

    const signupHtml = renderAppRoute("/get-started?mode=signup");
    expect(signupHtml).toContain("Name");
    expect(signupHtml).toContain("Email");
    expect(signupHtml).toContain("Password");
    expect(signupHtml).toContain("Confirm Password");
    expect(signupHtml).toContain("Create Account");

    // Simulate active student session and confirm Logout option appears in Student Workspace
    registerLocalStudentAccount({
      name: "Priya Sharma",
      email: "priya@university.edu",
      password: "mypassword",
      confirmPassword: "mypassword"
    });
    loginLocalStudent({ email: "priya@university.edu", password: "mypassword" });

    const workspaceHtml = renderAppRoute("/candidate/jd");
    expect(workspaceHtml).toContain("Logout");
    expect(workspaceHtml).toContain("Priya Sharma");
  });

  it("5. Landing CTA Getting Started opens Login, no Supabase/Firebase/OTP/timers exist in student auth, and Company Login + JD/Profile features stay unchanged", () => {
    const landingHtml = renderAppRoute("/");
    expect(landingHtml).toContain("Getting Started");
    expect(landingHtml).not.toContain("Explore the Platform");
    expect(landingHtml).not.toContain("Explore Platform");

    const studentServiceSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/lib/studentAuthService.ts"),
      "utf-8"
    );
    const authSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/Auth.tsx"),
      "utf-8"
    );
    expect(studentServiceSrc).not.toContain("supabase");
    expect(studentServiceSrc).not.toContain("firebase");
    expect(studentServiceSrc).not.toContain("Otp");
    expect(authSrc).not.toContain("supabase");
    expect(authSrc).not.toContain("firebase");
    expect(authSrc).not.toContain("cooldownSeconds");
    expect(authSrc).not.toContain("email verification");

    const companyAuthHtml = renderAppRoute("/company/login");
    expect(companyAuthHtml).toContain("Company Sign In");
    expect(companyAuthHtml).toContain("Enter Demo Company Portal");

    const jdHtml = renderAppRoute("/candidate/jd");
    expect(jdHtml).toContain("Paste or Upload a Job Description");

    const profileHtml = renderAppRoute("/candidate/profile-builder");
    expect(profileHtml).toContain("Profile Builder");
  });
});
