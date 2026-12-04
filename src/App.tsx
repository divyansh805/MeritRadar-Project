import React, { Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/src/components/ui/tooltip";
import { AuthProvider } from "@/src/context/AuthContext";
import { ThemeProvider, ThemeRouteObserver } from "@/src/context/ThemeContext";
import { CompanyProvider } from "@/src/context/CompanyContext";
import { CandidateProvider } from "@/src/context/CandidateContext";
import { LandingPage } from "@/src/pages/LandingPage";
import { Auth } from "@/src/pages/Auth";
import { CompanyAuth } from "@/src/pages/CompanyAuth";
import { Index } from "@/src/pages/Index";
import { AppLayout } from "@/src/components/AppLayout";
import { CompanyIntelligence } from "@/src/pages/CompanyIntelligence";
import { SkillIntelligence } from "@/src/pages/SkillIntelligence";
import { CandidateLayout } from "@/src/components/candidate/CandidateLayout";
import { CandidateDashboard } from "@/src/pages/candidate/CandidateDashboard";
import { ProfileBuilder } from "@/src/pages/candidate/ProfileBuilder";
import { ResumeParser } from "@/src/pages/candidate/ResumeParser";
import { JDAnalytics } from "@/src/pages/candidate/JDAnalytics";
import { SkillsAssessment } from "@/src/pages/candidate/SkillsAssessment";
import { SkillMatching } from "@/src/pages/candidate/SkillMatching";
import { StartJourney } from "@/src/pages/candidate/StartJourney";
import { Reports } from "@/src/pages/candidate/Reports";
import { LegalPage } from "@/src/pages/LegalPage";
import { ContactPage } from "@/src/pages/ContactPage";
import { NotFound } from "@/src/pages/NotFound";
import { isRateLimitError, isSupabaseInCooldown } from "@/src/lib/supabaseClient";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: (failureCount, error) =>
        failureCount < 1 && !isRateLimitError(error) && !isSupabaseInCooldown(),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true
    }
  }
});

const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
};

function resolveDocumentTitle(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  const view = params.get("view");
  const mode = params.get("mode");

  if (pathname === "/") return "MeritRadar — Your Potential. Your Opportunities.";
  if (pathname === "/login" || pathname === "/get-started") return "Student Workspace | MeritRadar";
  if (pathname === "/company/login") return "Company Portal Sign In | MeritRadar";
  if (pathname.startsWith("/companies")) return "Company Directory | MeritRadar";
  if (pathname.startsWith("/company/intelligence")) return "Company Intelligence | MeritRadar";
  if (pathname.startsWith("/company/skills")) return "Skill Intelligence | MeritRadar";
  if (pathname.startsWith("/candidate/jd") && view === "radar") return "Opportunity Unlock Radar | MeritRadar";
  if (pathname.startsWith("/candidate/jd")) return "Job Description Analysis | MeritRadar";
  if (pathname.startsWith("/candidate/profile-builder") && mode === "testing") {
    return "Resume Intelligence | MeritRadar";
  }
  if (pathname.startsWith("/candidate/profile-builder") || pathname.startsWith("/candidate/resume")) {
    return "Profile Builder | MeritRadar";
  }
  if (pathname.startsWith("/candidate/skills-assessment")) return "Skills Assessment | MeritRadar";
  if (pathname.startsWith("/candidate/match")) return "Skill Matching | MeritRadar";
  if (pathname.startsWith("/candidate/reports")) return "Saved Reports | MeritRadar";
  if (pathname.startsWith("/candidate/dashboard") || pathname.startsWith("/candidate/start")) {
    return "Student Dashboard | MeritRadar";
  }
  if (pathname === "/privacy") return "Privacy Policy | MeritRadar";
  if (pathname === "/terms") return "Terms of Use | MeritRadar";
  if (pathname === "/contact") return "Contact Us | MeritRadar";
  return "MeritRadar — Your Potential. Your Opportunities.";
}

const DocumentTitleObserver: React.FC = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    document.title = resolveDocumentTitle(pathname, search);
  }, [pathname, search]);
  return null;
};

const RedirectToSkillsAssessment: React.FC = () => {
  const { search } = useLocation();
  return <Navigate to={`/candidate/skills-assessment${search}`} replace />;
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster position="top-right" richColors />
          <AuthProvider>
            <CompanyProvider>
              <CandidateProvider>
                <BrowserRouter>
                  <ScrollToTop />
                  <DocumentTitleObserver />
                  <ThemeRouteObserver />
                  <Suspense
                    fallback={
                      <div className="min-h-screen bg-[#fafaf8] dark:bg-slate-950 flex flex-col items-center justify-center gap-3">
                        <div className="w-8 h-8 border-3 border-teal-700 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tracking-wide">
                          Loading MeritRadar...
                        </span>
                      </div>
                    }
                  >
                    <Routes>
                      {/* Public Landing Page — Strictly Light Mode Entry Point */}
                      <Route path="/" element={<LandingPage />} />

                      {/* Student Portal Entry & Authentication Routes */}
                      <Route path="/get-started" element={<Auth />} />
                      <Route path="/login" element={<Auth />} />

                      {/* Dedicated Company Recruiter Authentication Route */}
                      <Route path="/company/login" element={<CompanyAuth />} />

                      {/* Student Career Intelligence Workspace */}
                      <Route path="/candidate" element={<CandidateLayout />}>
                        <Route index element={<Navigate to="/candidate/dashboard" replace />} />
                        <Route path="start" element={<StartJourney />} />
                        <Route path="dashboard" element={<CandidateDashboard />} />
                        <Route path="jd" element={<JDAnalytics />} />
                        <Route path="resume" element={<ResumeParser />} />
                        <Route path="profile-builder" element={<ProfileBuilder />} />
                        <Route path="profile" element={<Navigate to="/candidate/profile-builder" replace />} />
                        <Route path="skills-assessment" element={<SkillsAssessment />} />
                        <Route path="talent-check" element={<RedirectToSkillsAssessment />} />
                        <Route path="skill-assessment" element={<RedirectToSkillsAssessment />} />
                        <Route path="assessment" element={<RedirectToSkillsAssessment />} />
                        <Route path="match" element={<SkillMatching />} />
                        <Route path="reports" element={<Reports />} />
                      </Route>

                      {/* Company Recruitment Portal (Auth-Guarded in AppLayout) */}
                      <Route path="/company" element={<AppLayout />}>
                        <Route index element={<Navigate to="intelligence" replace />} />
                        <Route path="intelligence" element={<CompanyIntelligence />} />
                        <Route path="skills" element={<SkillIntelligence />} />
                      </Route>

                      {/* All-Companies Benchmark Directory */}
                      <Route path="/companies" element={<Index />} />

                      {/* Policy, Terms & Contact Pages */}
                      <Route path="/privacy" element={<LegalPage mode="privacy" />} />
                      <Route path="/terms" element={<LegalPage mode="terms" />} />
                      <Route path="/contact" element={<ContactPage />} />

                      {/* 404 Route */}
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </BrowserRouter>
              </CandidateProvider>
            </CompanyProvider>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
