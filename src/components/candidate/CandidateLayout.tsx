import React, { useEffect, useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Radar,
  UserCheck,
  FileCheck2,
  ShieldCheck,
  ChevronRight,
  LogOut,
  Menu,
  X,
  Save,
  ArrowRight,
  RotateCcw,
  Sparkles
} from "lucide-react";
import { useCandidate } from "@/src/context/CandidateContext";
import { useAuth } from "@/src/context/AuthContext";
import { SaveProgressModal } from "@/src/components/candidate/SaveProgressModal";
import { MeritRadarLogo } from "@/src/components/MeritRadarLogo";
import { ThemeToggle } from "@/src/components/ui/ThemeToggle";
import { BackToHomeButton } from "@/src/components/ui/BackToHomeButton";
import { AnimatedBarFill } from "@/src/components/ui/MotionPrimitives";

interface NavItem {
  id: "overview" | "jd" | "radar" | "profile" | "skills-assessment" | "resume";
  label: string;
  to: string;
  icon: React.ElementType;
}

const SIDEBAR_NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", to: "/candidate/dashboard", icon: LayoutDashboard },
  { id: "jd", label: "Job Intelligence", to: "/candidate/jd", icon: FileText },
  { id: "radar", label: "Opportunity Radar", to: "/candidate/jd?view=radar", icon: Radar },
  { id: "profile", label: "Profile Builder", to: "/candidate/profile-builder", icon: UserCheck },
  {
    id: "skills-assessment",
    label: "Skills Assessment",
    to: "/candidate/skills-assessment",
    icon: ShieldCheck
  },
  {
    id: "resume",
    label: "Resume Intelligence",
    to: "/candidate/profile-builder?mode=testing",
    icon: FileCheck2
  }
];

function isNavItemActive(id: NavItem["id"], pathname: string, search: string): boolean {
  const params = new URLSearchParams(search);
  const viewParam = params.get("view") || params.get("step");
  const modeParam = params.get("mode");

  switch (id) {
    case "overview":
      return pathname === "/candidate/dashboard" || pathname === "/candidate/start";
    case "jd":
      return pathname.startsWith("/candidate/jd") && viewParam !== "radar";
    case "radar":
      return pathname.startsWith("/candidate/jd") && viewParam === "radar";
    case "profile":
      return (
        (pathname.startsWith("/candidate/profile-builder") ||
          pathname.startsWith("/candidate/profile")) &&
        modeParam !== "testing"
      );
    case "skills-assessment":
      return (
        pathname.startsWith("/candidate/skills-assessment") ||
        pathname.startsWith("/candidate/talent-check") ||
        pathname.startsWith("/candidate/skill-assessment") ||
        pathname.startsWith("/candidate/assessment")
      );
    case "resume":
      return (
        (pathname.startsWith("/candidate/profile-builder") && modeParam === "testing") ||
        pathname.startsWith("/candidate/resume")
      );
  }
}

function getPageMeta(
  pathname: string,
  search: string
): {
  breadcrumb: string;
  title: string;
  subtitle: string;
  nextCta?: { label: string; to: string };
} {
  const params = new URLSearchParams(search);
  const viewParam = params.get("view") || params.get("step");
  const modeParam = params.get("mode");

  if (pathname.startsWith("/candidate/start")) {
    return {
      breadcrumb: "Start Journey",
      title: "Student Workspace",
      subtitle: "Choose how you want to begin — analyze a job description or build your profile"
    };
  }
  if (pathname.startsWith("/candidate/jd") && viewParam === "radar") {
    return {
      breadcrumb: "Opportunity Radar",
      title: "Opportunity Unlock Radar",
      subtitle: "Discover direct, cross-sector, and near-match companies across 150 benchmarks",
      nextCta: { label: "Resume Intelligence", to: "/candidate/profile-builder?mode=testing" }
    };
  }
  if (pathname.startsWith("/candidate/jd")) {
    return {
      breadcrumb: "Job Intelligence",
      title: "Job Intelligence",
      subtitle: "Extract role requirements, core skills, eligibility, and matching companies",
      nextCta: { label: "Compare My Skills", to: "/candidate/match" }
    };
  }
  if (
    (pathname.startsWith("/candidate/profile-builder") && modeParam === "testing") ||
    pathname.startsWith("/candidate/resume")
  ) {
    return {
      breadcrumb: "Resume Intelligence",
      title: "Resume Intelligence",
      subtitle: "Audit resume readiness across 7 dimensions and evaluate specific JD fit",
      nextCta: { label: "Analyse a Job", to: "/candidate/jd" }
    };
  }
  if (
    pathname.startsWith("/candidate/profile-builder") ||
    pathname.startsWith("/candidate/profile")
  ) {
    return {
      breadcrumb: "Profile Builder",
      title: "Profile Builder",
      subtitle: "Complete your 6-step career profile via upload or guided editor",
      nextCta: { label: "Resume Intelligence", to: "/candidate/profile-builder?mode=testing" }
    };
  }
  if (
    pathname.startsWith("/candidate/skills-assessment") ||
    pathname.startsWith("/candidate/talent-check") ||
    pathname.startsWith("/candidate/skill-assessment") ||
    pathname.startsWith("/candidate/assessment")
  ) {
    return {
      breadcrumb: "Skills Assessment",
      title: "Skills Assessment",
      subtitle: "Verify your profile skills or run a targeted job readiness assessment",
      nextCta: { label: "Skill Matching", to: "/candidate/match" }
    };
  }
  if (pathname.startsWith("/candidate/match")) {
    return {
      breadcrumb: "Skill Matching",
      title: "Skill Matching",
      subtitle: "Inspect side-by-side competency gaps and evidence against your target role",
      nextCta: { label: "Saved Reports", to: "/candidate/reports" }
    };
  }
  if (pathname.startsWith("/candidate/reports")) {
    return {
      breadcrumb: "Saved Reports",
      title: "Reports Archive",
      subtitle: "Review your saved job intelligence snapshots, skill matches, and assessments",
      nextCta: { label: "Run Skill Match", to: "/candidate/match" }
    };
  }
  return {
    breadcrumb: "Overview",
    title: "Student Workspace",
    subtitle: "Your skills, active job analysis, and next recommended career step",
    nextCta: { label: "Analyse a Job", to: "/candidate/jd" }
  };
}

export const CandidateLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const {
    candidate,
    profileCompleteness,
    saveProfileToCloud,
    isDemoMode,
    enterDemoMode,
    exitDemoMode,
    resetDemoMode
  } = useCandidate();
  const { user, isAuthenticated, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Trigger isolated Live Demo when navigating with ?demo=aarav (or ?demo=1)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const demoParam = params.get("demo");
    if (demoParam === "aarav" || demoParam === "1" || demoParam === "true") {
      enterDemoMode();
      params.delete("demo");
      const nextSearch = params.toString();
      navigate(
        {
          pathname: location.pathname,
          search: nextSearch ? `?${nextSearch}` : ""
        },
        { replace: true }
      );
    }
  }, [location.pathname, location.search]);

  const pageMeta = getPageMeta(location.pathname, location.search);

  const handleLogout = async () => {
    await signOut();
    navigate("/get-started");
  };

  const handleSaveAction = async () => {
    await saveProfileToCloud();
  };

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200/90 dark:border-slate-800">
      {/* Top Brand */}
      <div className="h-16 px-5 border-b border-slate-200/90 dark:border-slate-800 flex items-center justify-between shrink-0">
        <Link to="/" onClick={onNavigate}>
          <MeritRadarLogo size="md" subtitle="Student Workspace" />
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Student Navigation */}
      <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto" aria-label="Student Workspace Navigation">
        <div className="px-3 pb-1.5 text-[12px] font-semibold text-slate-400 dark:text-slate-500">
          Student Workspace
        </div>
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(item.id, location.pathname, location.search);

          return (
            <Link
              key={item.id}
              to={item.to}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-semibold transition-all duration-150 ${
                active
                  ? "bg-teal-50/90 dark:bg-teal-950/55 text-teal-950 dark:text-white border border-teal-600/25 dark:border-teal-500/35 shadow-2xs"
                  : "text-slate-600 dark:text-slate-300 border border-transparent hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/70"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-teal-700 dark:bg-teal-400"
                />
              )}
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  active
                    ? "text-teal-700 dark:text-teal-400"
                    : "text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Readiness & Account Block */}
      <div className="p-4 border-t border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 space-y-3.5 shrink-0">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">Profile Readiness</span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              {profileCompleteness}%
            </span>
          </div>
          <AnimatedBarFill
            percent={profileCompleteness}
            heightClass="h-1.5"
            trackClassName="bg-slate-200 dark:bg-slate-800"
            className="bg-teal-700 dark:bg-teal-500"
          />
        </div>

        <div className="flex items-center gap-2.5 pt-0.5">
          <div className="w-9 h-9 rounded-xl bg-slate-900 dark:bg-teal-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
            {(candidate.fullName || (isDemoMode ? "A" : "S")).charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {candidate.fullName || user?.fullName || "Student Profile"}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {candidate.email || (candidate.skills.length > 0 ? "Saved in workspace" : "Profile not completed yet")}
            </div>
          </div>
        </div>

        <div>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSaveModalOpen(true)}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-teal-50/70 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>Workspace Options</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex text-slate-900 dark:text-slate-100 font-body transition-colors">
      {/* Persistent Desktop Left Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-full h-full z-10">
            {renderSidebarContent(() => setMobileMenuOpen(false))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Consistent Workspace Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200/90 dark:border-slate-800 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                aria-label="Open workspace menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <BackToHomeButton />
              <div className="min-w-0 hidden md:block pl-1">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <Link
                    to="/candidate/dashboard"
                    className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
                  >
                    Student Portal
                  </Link>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span className="text-teal-700 dark:text-teal-400 font-semibold truncate">
                    {pageMeta.breadcrumb}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white font-heading truncate leading-tight">
                  {pageMeta.title}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <ThemeToggle />

              <button
                type="button"
                onClick={handleSaveAction}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span className="hidden sm:inline">Save Progress</span>
              </button>

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              )}

              {pageMeta.nextCta && (
                <Link
                  to={pageMeta.nextCta.to}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors whitespace-nowrap shadow-2xs"
                >
                  <span>{pageMeta.nextCta.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Isolated Live Demo Banner */}
        {isDemoMode && (
          <div className="bg-teal-900 dark:bg-teal-950 text-white border-b border-teal-700/80 no-print">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-teal-300 shrink-0" />
                <span className="font-semibold truncate">
                  Live Demo — Sample Profile (Aarav Sharma)
                </span>
                <span className="hidden md:inline text-teal-200/90">
                  · Isolated demo workspace; your personal profile &amp; reports stay untouched.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={resetDemoMode}
                  className="px-2.5 py-1 rounded-lg bg-teal-800 hover:bg-teal-700 text-white font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Demo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exitDemoMode();
                    navigate("/candidate/dashboard", { replace: true });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white text-teal-950 hover:bg-teal-50 font-semibold transition-colors cursor-pointer"
                >
                  Exit Demo
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Workspace Page Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
          <Outlet />
        </main>
      </div>

      <SaveProgressModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
      />
    </div>
  );
};
