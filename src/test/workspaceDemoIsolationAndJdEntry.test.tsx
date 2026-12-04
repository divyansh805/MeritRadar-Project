import fs from "fs";
import path from "path";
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
import { CandidateLayout } from "@/src/components/candidate/CandidateLayout";
import { CandidateDashboard } from "@/src/pages/candidate/CandidateDashboard";
import { JDAnalytics } from "@/src/pages/candidate/JDAnalytics";
import { Reports } from "@/src/pages/candidate/Reports";
import { SkillsAssessment } from "@/src/pages/candidate/SkillsAssessment";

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

function renderWorkspaceRoute(initialEntry: string) {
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
                    <Route path="/candidate" element={<CandidateLayout />}>
                      <Route path="dashboard" element={<CandidateDashboard />} />
                      <Route path="jd" element={<JDAnalytics />} />
                      <Route path="reports" element={<Reports />} />
                      <Route path="skills-assessment" element={<SkillsAssessment />} />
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

describe("MeritRadar Navigation, Blank Profile, Live Demo & JD Input Verification", () => {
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
  });

  it("TEST A — Normal User: Explore the Platform routes directly to Student Workspace with blank profile, and Job Intelligence opens Step 1 JD Input immediately", () => {
    const landingSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/LandingPage.tsx"),
      "utf-8"
    );
    const layoutSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/candidate/CandidateLayout.tsx"),
      "utf-8"
    );
    const howItWorksSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/HowItWorksTimeline.tsx"),
      "utf-8"
    );

    // 1. Getting Started navigates to Student Login / Sign Up (/get-started) without bypassing auth
    expect(landingSrc).toContain("Getting Started");
    expect(landingSrc).not.toContain("Explore the Platform");
    expect(landingSrc).not.toContain("Open Opportunities");
    expect(landingSrc).toContain('navigate("/get-started")');
    expect(landingSrc).toContain("exitDemoMode(true)");
    expect(landingSrc).not.toContain("/candidate/start");

    // 2. Live Demo links across landing & How It Works point to ?demo=aarav
    expect(landingSrc).toContain('navigate("/candidate/dashboard?demo=aarav")');
    expect(howItWorksSrc).toContain('to="/candidate/dashboard?demo=aarav"');

    // 3. Sidebar Job Intelligence item points to /candidate/jd
    expect(layoutSrc).toContain('{ id: "jd", label: "Job Intelligence", to: "/candidate/jd"');

    // 4. Render /candidate/dashboard for a fresh normal user
    const dashboardHtml = renderWorkspaceRoute("/candidate/dashboard");
    expect(dashboardHtml).toContain("Student Profile");
    expect(dashboardHtml).toContain("0%");
    expect(dashboardHtml).toContain("Complete your profile to unlock personalized opportunities");
    expect(dashboardHtml).toContain("No active job description yet");
    expect(dashboardHtml).not.toContain("Aarav Sharma");
    expect(dashboardHtml).not.toContain("Target Analytics Corp");
    expect(dashboardHtml).not.toContain("Accenture plc");

    // 5. Render /candidate/jd for a fresh normal user -> Step 1 JD Input opens completely blank with no sample presets
    const jdHtml = renderWorkspaceRoute("/candidate/jd");
    expect(jdHtml).toContain("Paste or Upload a Job Description");
    expect(jdHtml).toContain("Enter Your Target Job Description");
    expect(jdHtml).toContain('placeholder="Paste your job description here..."');
    expect(jdHtml).toContain("Paste Job Description");
    expect(jdHtml).toContain("Upload JD Document");
    expect(jdHtml).toContain("Analyse Job Description");
    expect(jdHtml).toContain("Saved Job Descriptions (0)");
    expect(jdHtml).not.toContain("Load a Sample Preset");
    expect(jdHtml).not.toContain("Examples:");
    expect(jdHtml).not.toContain("Accenture · Cloud");
    expect(jdHtml).not.toContain("Clear Text");

    // 5b. Normal user visiting ?view=radar before submitting a JD gets blank JD input & zero Opportunity Radar results
    const normalRadarHtml = renderWorkspaceRoute("/candidate/jd?view=radar");
    expect(normalRadarHtml).toContain("Enter Your Target Job Description");
    expect(normalRadarHtml).not.toContain("Want to know how well you match this opportunity?");

    // 5c. Normal user visiting Skills Assessment starts blank with zero sample JD or sample results
    const normalAssessHtml = renderWorkspaceRoute("/candidate/skills-assessment");
    expect(normalAssessHtml).toContain("Upload Your Resume or Add Profile Skills First");
    expect(normalAssessHtml).not.toContain("Aarav Sharma");
    expect(normalAssessHtml).not.toContain("Cloud &amp; Platform Software Engineer");

    const normalJdAssessHtml = renderWorkspaceRoute("/candidate/skills-assessment?mode=jd");
    expect(normalJdAssessHtml).toContain("No job description analysed yet");
    expect(normalJdAssessHtml).toContain("Select or Analyse a Job Description First");

    // 6. Normal user has zero demo reports or assessment results
    const normalReportsHtml = renderWorkspaceRoute("/candidate/reports");
    expect(normalReportsHtml).not.toContain("Aarav Sharma");
    expect(normalReportsHtml).not.toContain("Accenture plc");
  });

  it("TEST B — Live Demo: Loads Aarav Sharma with exact 100% completeness, full demo data, match report, assessment results, and Job Intelligence still opens Step 1 input immediately", async () => {
    const api = await import("../lib/candidateApi");

    // Simulate entering Live Demo session
    globalThis.sessionStorage.setItem("meritradar_demo_mode_v1", "1");

    expect(api.calculateProfileCompleteness(api.SAMPLE_CANDIDATE_PROFILE)).toBe(100);
    expect(api.getDemoMatchReports().length).toBeGreaterThan(0);
    expect(api.getDemoAssessedSkills().length).toBeGreaterThan(0);
    expect(api.getDemoAssessmentReports().length).toBeGreaterThan(0);
    expect(api.getDemoJobReadinessReports().length).toBeGreaterThan(0);

    // Render Student Workspace in Live Demo mode
    const demoDashboardHtml = renderWorkspaceRoute("/candidate/dashboard");
    expect(demoDashboardHtml).toContain("Aarav Sharma");
    expect(demoDashboardHtml).toContain("aarav.sharma@jssaten.ac.in");
    expect(demoDashboardHtml).toContain("100%");
    expect(demoDashboardHtml).toContain("Live Demo — Sample Profile (Aarav Sharma)");
    expect(demoDashboardHtml).toContain("Cloud &amp; Platform Software Engineer");
    expect(demoDashboardHtml).toContain("Accenture plc");

    // Even when activeJd is loaded in Demo Mode, clicking Job Intelligence (/candidate/jd) MUST open Step 1 Input immediately
    const demoJdInputHtml = renderWorkspaceRoute("/candidate/jd");
    expect(demoJdInputHtml).toContain("Paste or Upload a Job Description");
    expect(demoJdInputHtml).toContain("Load a Sample Preset or Paste Your Own Job Description");
    expect(demoJdInputHtml).toContain("Examples:");
    expect(demoJdInputHtml).toContain("Paste Job Description");
    expect(demoJdInputHtml).toContain("Upload JD Document");
    expect(demoJdInputHtml).toContain("Clear Text");
    expect(demoJdInputHtml).toContain("Saved Job Descriptions (3)");
    expect(demoJdInputHtml).not.toContain("Skill Analysis &amp; Required Proficiency Levels");

    // Explicitly opening ?view=intelligence or ?view=radar shows Step 2 / Step 3
    const demoJdIntelHtml = renderWorkspaceRoute("/candidate/jd?view=intelligence");
    expect(demoJdIntelHtml).toContain("Skill Analysis &amp; Required Proficiency Levels");

    const demoJdRadarHtml = renderWorkspaceRoute("/candidate/jd?view=radar");
    expect(demoJdRadarHtml).toContain("Want to know how well you match this opportunity?");

    // Live Demo Reports & Skills Assessment show pre-populated match reports & verified skills
    const demoReportsHtml = renderWorkspaceRoute("/candidate/reports");
    expect(demoReportsHtml).toContain("Skill Match Snapshot");
    expect(demoReportsHtml).toContain("Cloud &amp; Platform Software Engineer");
    expect(demoReportsHtml).toContain("Accenture plc");

    const demoAssessHtml = renderWorkspaceRoute("/candidate/skills-assessment");
    expect(demoAssessHtml).toContain("5 verified skills");

    // Confirm real user localStorage was NOT written during Live Demo rendering
    expect(globalThis.localStorage.getItem("radix_candidate_profile_default")).toBeNull();
    expect(globalThis.localStorage.getItem("radix_saved_jds_v1")).toBeNull();
  });

  it("TEST C — Data Isolation: Demo mutations and exiting demo leave real user profile/JD intact with zero Aarav demo data, and guards block sample profile/JD leaks", async () => {
    const api = await import("../lib/candidateApi");
    const { extractJdSkillsFromText } = api;

    // 1. Real user saves their own profile (e.g. authenticated email + custom education/skills)
    const realUserId = "real-user-div200758";
    const realProfile = {
      ...api.BLANK_CANDIDATE_PROFILE,
      id: `cand-${realUserId}`,
      userId: realUserId,
      fullName: "Divya Verma",
      email: "div200758@gmail.com",
      skills: [
        {
          id: "sk-real-1",
          category: "COD" as const,
          skillName: "Python",
          proficiencyLevel: 7,
          bloomLevel: "EV" as const
        }
      ],
      isDemoData: false
    };
    api.saveCandidateProfile(realProfile, realUserId);

    // Attempting to save demo profile or sample JD into real user storage must be rejected by guards
    api.saveCandidateProfile(api.SAMPLE_CANDIDATE_PROFILE, realUserId);
    api.saveStoredJd(api.SAMPLE_JOB_DESCRIPTIONS[0], realUserId);
    api.saveStoredActiveJd(api.SAMPLE_JOB_DESCRIPTIONS[0], realUserId);
    expect(api.getStoredJds(realUserId)).toEqual([]);
    expect(api.getStoredActiveJd(realUserId)).toBeNull();

    // Real user submits their own custom JD and generates their own JD intelligence
    const customJd = extractJdSkillsFromText(
      "Backend Data Engineer at FinGrid Systems. Required skills: Python, SQL, PostgreSQL, Docker, REST APIs, and AWS.",
      "Backend Data Engineer",
      "FinGrid Systems"
    );
    api.saveStoredJd(customJd, realUserId);
    api.saveStoredActiveJd(customJd, realUserId);
    expect(api.getStoredJds(realUserId)).toHaveLength(1);
    expect(api.getStoredActiveJd(realUserId)?.companyName).toBe("FinGrid Systems");

    const loadedAfterGuard = api.getStoredCandidateProfile(realUserId);
    expect(loadedAfterGuard.fullName).toBe("Divya Verma");
    expect(loadedAfterGuard.email).toBe("div200758@gmail.com");

    // Guard also rejects reading contaminated demo profile & sample JD from normal user keys
    globalThis.localStorage.setItem(
      "radix_candidate_profile_contaminated",
      JSON.stringify(api.SAMPLE_CANDIDATE_PROFILE)
    );
    globalThis.localStorage.setItem(
      "radix_saved_jds_v1_contaminated",
      JSON.stringify([api.SAMPLE_JOB_DESCRIPTIONS[0]])
    );
    const sanitized = api.getStoredCandidateProfile("contaminated");
    expect(sanitized.fullName).toBe("");
    expect(sanitized.email).toBe("");
    expect(sanitized.skills).toEqual([]);
    expect(api.getStoredJds("contaminated")).toEqual([]);
    expect(api.getStoredActiveJd("contaminated")).toBeNull();

    // 2. Run Demo Mode & clear demo storage -> real user's data and normal JD store remain completely intact
    globalThis.sessionStorage.setItem("meritradar_demo_mode_v1", "1");
    api.saveDemoCandidateProfile({ ...api.SAMPLE_CANDIDATE_PROFILE, fullName: "Aarav Modified" });
    api.clearDemoAllStorage();
    globalThis.sessionStorage.removeItem("meritradar_demo_mode_v1");

    const finalRealProfile = api.getStoredCandidateProfile(realUserId);
    expect(finalRealProfile.fullName).toBe("Divya Verma");
    expect(finalRealProfile.email).toBe("div200758@gmail.com");
    expect(finalRealProfile.skills.map((s) => s.skillName)).toEqual(["Python"]);
    expect(api.calculateProfileCompleteness(finalRealProfile)).toBe(30);
    expect(api.getStoredActiveJd(realUserId)?.companyName).toBe("FinGrid Systems");

    // Fresh normal guest renders completely blank without Aarav Sharma or sample JD
    const postExitDashboard = renderWorkspaceRoute("/candidate/dashboard");
    expect(postExitDashboard).toContain("Student Profile");
    expect(postExitDashboard).toContain("0%");
    expect(postExitDashboard).not.toContain("Aarav Sharma");

    const postExitJdHtml = renderWorkspaceRoute("/candidate/jd");
    expect(postExitJdHtml).toContain("Saved Job Descriptions (0)");
    expect(postExitJdHtml).not.toContain("Examples:");
  });
});
