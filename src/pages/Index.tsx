import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  X,
  Building2,
  Filter,
  RotateCcw,
  AlertCircle,
  RefreshCw,
  LogIn,
  LogOut
} from "lucide-react";
import { CompanyCard } from "@/src/components/CompanyCard";
import { CATEGORY_COLORS } from "@/src/components/CategoryBadge";
import { useCompanies } from "@/src/lib/companyApi";
import { useAuth } from "@/src/context/AuthContext";
import { MeritRadarLogo } from "@/src/components/MeritRadarLogo";
import { ThemeToggle } from "@/src/components/ui/ThemeToggle";
import { BackToHomeButton } from "@/src/components/ui/BackToHomeButton";
import { INPUT_CLASS } from "@/src/components/ui/WorkspacePrimitives";

export const Index: React.FC = () => {
  const { data: companies = [], isLoading, isError, error, refetch } = useCompanies();
  const { isAuthenticated, role, signOut } = useAuth();
  const isRecruiterSignedIn = isAuthenticated && (role === "company" || role === "admin");

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 200);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: companies.length,
      "Super Dream": 0,
      Dream: 0,
      Standard: 0,
      Regular: 0
    };

    companies.forEach((company) => {
      const type = company.short_json?.company_type || "Dream";
      if (counts[type] !== undefined) {
        counts[type] += 1;
      } else {
        counts["Dream"] += 1;
      }
    });

    return counts;
  }, [companies]);

  const filteredCompanies = useMemo(() => {
    return companies.filter((company) => {
      const short = company.short_json || {};
      const matchesCategory =
        activeCategory === "All" ||
        (short.company_type || "Dream").toLowerCase() === activeCategory.toLowerCase();

      if (!matchesCategory) return false;

      if (!debouncedSearch.trim()) return true;

      const q = debouncedSearch.toLowerCase().trim();
      const nameMatch = (short.name || "").toLowerCase().includes(q);
      const shortNameMatch = (short.short_name || "").toLowerCase().includes(q);
      const categoryMatch = (short.category || "").toLowerCase().includes(q);
      const hqMatch = (short.headquarters_address || "").toLowerCase().includes(q);

      return nameMatch || shortNameMatch || categoryMatch || hqMatch;
    });
  }, [companies, activeCategory, debouncedSearch]);

  const categories = ["All", "Super Dream", "Dream", "Standard", "Regular"];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-body">
      {/* Top Navbar Header */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BackToHomeButton />
            <Link to="/" className="hidden sm:flex items-center gap-2.5 min-w-0">
              <MeritRadarLogo subtitle="Company Directory" />
            </Link>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            {isRecruiterSignedIn ? (
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <Link
                to="/company/login"
                className="flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Company Sign In</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                  MeritRadar Company Intelligence
                </span>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  Supabase Benchmark Directory
                </span>
              </div>
              <h1 className="font-heading text-[28px] sm:text-[34px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                Recruiting Companies &amp; Competency Benchmarks
              </h1>
              <p className="text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Explore {companies.length || "verified"} recruiting partner profiles, role tiers, organizational intelligence, and 10-level technical competency matrices.
              </p>
            </div>

            {/* Tier Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
              {(["Super Dream", "Dream", "Standard", "Regular"] as const).map((tier) => (
                <div
                  key={tier}
                  className="px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700"
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {tier}
                  </div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums font-heading">
                    {categoryCounts[tier] || 0}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative flex items-center max-w-xl mt-6">
            <Search className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search companies by name, sector, tech stack, or location..."
              className={`${INPUT_CLASS} pl-10 pr-10`}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                aria-label="Clear search query"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Directory Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Filter Controls Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1 mr-2 shrink-0">
              <Filter className="w-3.5 h-3.5" />
              Tier:
            </span>
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              const count = categoryCounts[cat] || 0;
              const theme = CATEGORY_COLORS[cat];

              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? theme
                        ? `${theme.cls} shadow-2xs`
                        : "bg-teal-700 text-white border-teal-700 dark:bg-teal-600 dark:border-teal-500 shadow-2xs"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[11px] tabular-nums ${
                      isActive
                        ? cat === "All"
                          ? "bg-white/20 text-white font-bold"
                          : "bg-white/80 dark:bg-slate-900/60 font-bold"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium self-end sm:self-auto">
            Showing <span className="font-semibold text-slate-900 dark:text-white tabular-nums">{filteredCompanies.length}</span> of{" "}
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">{companies.length}</span> recruiting partners
          </div>
        </div>

        {/* Error Banner */}
        {isError && (
          <div className="mb-6 p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              <div className="text-xs text-rose-800 dark:text-rose-200">
                <span className="font-semibold">Unable to refresh live data from Supabase:</span>{" "}
                {(error as Error)?.message || "Network request failed."}
              </div>
            </div>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800" />
                  <div className="w-16 h-5 rounded-md bg-slate-100 dark:bg-slate-800" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-1/2" />
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-5/6" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-4/6" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCompanies.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCompanies.map((company) => (
              <CompanyCard key={company.company_id} company={company} />
            ))}
          </div>
        ) : isError && companies.length === 0 ? (
          <div className="py-16 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-500 mx-auto flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="font-heading font-semibold text-slate-900 dark:text-white text-lg mb-1">
              Unable to load companies
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              {(error as Error)?.message || "Supabase could not be reached. Please check your connection and retry."}
            </p>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry loading
            </button>
          </div>
        ) : companies.length === 0 ? (
          <div className="py-16 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-4">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="font-heading font-semibold text-slate-900 dark:text-white text-lg mb-1">
              No companies available
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              No company records were returned from Supabase.
            </p>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh directory
            </button>
          </div>
        ) : (
          <div className="py-16 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-4">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="font-heading font-semibold text-slate-900 dark:text-white text-lg mb-1">
              No matching companies found
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              No organizations matched "{debouncedSearch}" in the {activeCategory} category.
            </p>
            <button
              onClick={() => {
                setSearchTerm("");
                setActiveCategory("All");
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset filters
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            &copy; {new Date().getFullYear()} MeritRadar. Your Potential. Your Opportunities.
          </div>
          <div className="flex items-center gap-4">
            <span>Company Recruitment Intelligence</span>
            <span>·</span>
            <Link to="/company/login" className="hover:text-teal-700 dark:hover:text-teal-400">
              Company Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
