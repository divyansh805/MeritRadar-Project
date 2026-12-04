import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { Database, ExternalLink, ArrowRight, Info } from "lucide-react";
import type { CompanyListingItem } from "@/src/lib/companyApi";
import { isSupabaseConfigured } from "@/src/lib/supabaseClient";

interface DataSourcesTransparencyProps {
  companies: CompanyListingItem[];
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

function sanitizeWebsiteUrl(raw: unknown): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "Not Available") return null;
  try {
    const parsed = new URL(
      trimmed.startsWith("http") ? trimmed : `https://${trimmed}`
    );
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export const DataSourcesTransparency: React.FC<DataSourcesTransparencyProps> = ({
  companies,
  isLoading = false,
  isError = false,
  error,
  onRetry
}) => {
  const verifiedCompanyLinks = useMemo(() => {
    const seen = new Set<string>();
    const results: Array<{
      id: number;
      name: string;
      category: string;
      url: string;
    }> = [];

    for (const item of companies) {
      const url = sanitizeWebsiteUrl(
        item.short_json?.website_url || item.summary?.website_url
      );
      if (!url) continue;
      const name =
        item.summary?.short_name ||
        item.summary?.name ||
        `Company #${item.company_id}`;
      if (seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      results.push({
        id: item.company_id,
        name,
        category: item.summary?.category || "Technology & Enterprise",
        url
      });
      if (results.length >= 6) break;
    }

    return results;
  }, [companies]);

  const datasetCount = companies.length;

  return (
    <div className="bg-[#fafaf8] dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 transition-colors">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Summary */}
        <div className="lg:col-span-5 space-y-3.5">
          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0f766e] dark:text-teal-400">
            <Database className="w-4 h-4" />
            <span>
              {isError
                ? "Supabase Dataset Unavailable"
                : isSupabaseConfigured
                ? "Live Company Dataset Connected"
                : "Supabase Configuration Required"}
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white font-heading tabular-nums">
              {isLoading ? "—" : isError ? "0" : datasetCount}
            </span>
            <span className="text-[15px] sm:text-base font-medium text-slate-600 dark:text-slate-300">
              structured company skill profiles across{" "}
              <span className="text-blue-700 dark:text-blue-400 font-semibold">12 skill domains</span>
            </span>
          </div>

          <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Each profile maps required technical disciplines, competency depth, and eligibility signals so Opportunity Unlock Radar can surface relevant roles beyond a single job title.
          </p>

          <div className="pt-1">
            <Link
              to="/companies"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0f766e] dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
            >
              <span>Browse company benchmarks</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Right Sample Company Websites */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
            Sample Company Records &amp; Official Websites
          </div>

          {verifiedCompanyLinks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {verifiedCompanyLinks.map((company) => (
                <a
                  key={company.id}
                  href={company.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 hover:border-[#0f766e] dark:hover:border-teal-500 text-[13px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs group"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A] dark:text-slate-100 group-hover:text-[#0f766e] dark:group-hover:text-teal-400 truncate">
                      {company.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {company.category}
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0f766e] dark:group-hover:text-teal-400 shrink-0" />
                </a>
              ))}
            </div>
          ) : isError ? (
            <div className="text-[13px] text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 rounded-xl p-4 flex items-center justify-between gap-3">
              <span>
                {error instanceof Error
                  ? error.message
                  : "Unable to load company records from Supabase."}
              </span>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          ) : (
            <div className="text-[13px] text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
              {isLoading
                ? "Loading company website links from Supabase..."
                : "No company website links returned from the connected dataset."}
            </div>
          )}

          {/* Brief Source Transparency Note */}
          <div className="flex items-start gap-2 pt-2 text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <p>
              Source transparency: MeritRadar matches against structured private company competency profiles and does not integrate external government vacancy APIs or confirm active hiring status across every listed company.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
