import React from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  FileText,
  BrainCircuit,
  Building2,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Home
} from "lucide-react";
import { useCompany } from "@/src/context/CompanyContext";
import { useAuth } from "@/src/context/AuthContext";
import { CompanyLogo } from "@/src/components/CompanyLogo";
import { MeritRadarLogo } from "@/src/components/MeritRadarLogo";

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile
}) => {
  const { selectedSummary } = useCompany();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    {
      name: "Company Overview",
      to: "/companies",
      icon: Building2,
      end: true
    },
    {
      name: "Company Intelligence",
      to: "/company/intelligence",
      icon: FileText,
      end: false
    },
    {
      name: "Skill Intelligence",
      to: "/company/skills",
      icon: BrainCircuit,
      end: false
    }
  ];

  const handleSignOut = async () => {
    onCloseMobile();
    await signOut();
    navigate("/company/login", { replace: true });
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 transition-all duration-200 select-none ${
          collapsed ? "w-18" : "w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Top MeritRadar Brand Header */}
        <div className="h-16 border-b border-slate-200/90 dark:border-slate-800 px-4 flex items-center justify-between shrink-0">
          <Link to="/" onClick={onCloseMobile} className="min-w-0">
            <MeritRadarLogo collapsed={collapsed} subtitle="Company Portal" />
          </Link>

          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Active Organization Lockup */}
        {!collapsed && selectedSummary && (
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-800/40 flex items-center gap-3">
            <CompanyLogo
              name={selectedSummary.name}
              logoUrl={selectedSummary.logo_url}
              websiteUrl={selectedSummary.website_url}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Active Company
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {selectedSummary.short_name || selectedSummary.name}
              </div>
            </div>
          </div>
        )}

        {/* Navigation Section — Company Portal Only */}
        <div className="flex-1 py-4 px-2.5 space-y-1.5 overflow-y-auto">
          {!collapsed && (
            <div className="px-3 pb-1.5 text-[12px] font-semibold text-slate-400 dark:text-slate-500">
              Company Portal
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-semibold transition-all duration-150 ${
                    isActive
                      ? "bg-teal-50/90 dark:bg-teal-950/55 text-teal-950 dark:text-white border border-teal-600/25 dark:border-teal-500/35 shadow-2xs"
                      : "text-slate-600 dark:text-slate-300 border border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
                  } ${collapsed ? "justify-center px-0" : ""}`
                }
                title={collapsed ? item.name : undefined}
              >
                {({ isActive }) => (
                  <>
                    {isActive && !collapsed && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-teal-700 dark:bg-teal-400"
                      />
                    )}
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? "text-teal-700 dark:text-teal-400"
                          : "text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300"
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.name}</span>}
                  </>
                )}
              </NavLink>
            );
          })}

          <div className="pt-4">
            {!collapsed && (
              <div className="px-3 pb-1.5 text-[12px] font-semibold text-slate-400 dark:text-slate-500">
                Platform
              </div>
            )}
            <Link
              to="/"
              onClick={onCloseMobile}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title={collapsed ? "Platform Home" : undefined}
            >
              <Home className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" />
              {!collapsed && <span className="truncate">Platform Home</span>}
            </Link>
          </div>
        </div>

        {/* Footer: Recruiter Session & Sign Out */}
        <div className="p-3 border-t border-slate-200/90 dark:border-slate-800 space-y-2 shrink-0 bg-slate-50/70 dark:bg-slate-900/80">
          {!collapsed && user && (
            <div className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60">
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user.fullName}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
