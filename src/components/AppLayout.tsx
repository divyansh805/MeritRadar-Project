import React, { useState } from "react";
import { Outlet, Link, useLocation, Navigate, useNavigate } from "react-router-dom";
import { Menu, ChevronRight, Building, Home, LogOut } from "lucide-react";
import { AppSidebar } from "@/src/components/AppSidebar";
import { useCompany } from "@/src/context/CompanyContext";
import { useAuth } from "@/src/context/AuthContext";
import { ThemeToggle } from "@/src/components/ui/ThemeToggle";
import { BackToHomeButton } from "@/src/components/ui/BackToHomeButton";

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { selectedCompanyId, selectedSummary, isInitialized } = useCompany();
  const { isAuthenticated, role, isLoading: authLoading, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!authLoading && (!isAuthenticated || (role !== "company" && role !== "admin"))) {
    return (
      <Navigate
        to="/company/login"
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (isInitialized && !selectedCompanyId) {
    return <Navigate to="/companies" replace />;
  }

  const isSkillsPage = location.pathname.includes("/skills");
  const currentPageTitle = isSkillsPage ? "Skill Intelligence" : "Company Intelligence";

  const handleSignOut = async () => {
    await signOut();
    navigate("/company/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <AppSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? "lg:pl-18" : "lg:pl-64"
        }`}
      >
        {/* Top Header with Breadcrumbs & Theme Control */}
        <header className="h-16 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 no-print">
          <div className="flex items-center gap-2.5 sm:gap-3 overflow-hidden">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none cursor-pointer shrink-0"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <BackToHomeButton />

            <nav className="hidden md:flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 truncate" aria-label="Breadcrumb">
              <Link to="/companies" className="flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                <Home className="w-3.5 h-3.5 shrink-0" />
                <span>Company Directory</span>
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-semibold truncate">
                <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{selectedSummary?.short_name || "Company"}</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-teal-700 dark:text-teal-400 font-semibold truncate">{currentPageTitle}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <Link
              to="/companies"
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50/70 dark:hover:bg-slate-800 transition-colors"
            >
              Switch Company
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className="flex-1 bg-slate-50 dark:bg-slate-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
