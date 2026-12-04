import React, { useState, useEffect, useRef, useMemo, memo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ExternalLink,
  Globe,
  Star,
  CheckCircle2,
  Video,
  Mail,
  Layers,
  AlertCircle,
  RefreshCw,
  Building2
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useCompany } from "@/src/context/CompanyContext";
import { CompanyLogo } from "@/src/components/CompanyLogo";
import { CategoryBadge } from "@/src/components/CategoryBadge";
import { buildIntelligenceSections, IntelligenceSection, IntelligenceField } from "@/src/data/intelligenceData";
import { isNullishOrNA, splitItems } from "@/src/lib/companyData";
import { useCompanyProfile } from "@/src/lib/companyApi";
import { ScrollProgress } from "@/components/motion-primitives/scroll-progress";

const FieldRow = memo(function FieldRow({ field }: { field: IntelligenceField }) {
  const isNull = isNullishOrNA(field.value);

  const renderFieldValue = () => {
    if (isNull) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
          Not Available
        </span>
      );
    }

    const valStr = String(field.value).trim();

    if (field.type === "url" || (typeof field.value === "string" && (valStr.startsWith("http://") || valStr.startsWith("https://")) && !field.type?.includes("video"))) {
      return (
        <a
          href={valStr}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 hover:underline font-medium text-xs break-all"
        >
          <span>{valStr}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      );
    }

    if (field.type === "video") {
      return (
        <a
          href={valStr}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/70 text-xs font-medium transition-colors"
        >
          <Video className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>Watch Corporate Presentation</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      );
    }

    if (field.type === "email") {
      return (
        <a
          href={`mailto:${valStr}`}
          className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 hover:underline font-medium text-xs"
        >
          <Mail className="w-3.5 h-3.5 text-slate-400" />
          <span>{valStr}</span>
        </a>
      );
    }

    if (field.type === "rating") {
      const match = valStr.match(/([\d.]+)/);
      const score = match ? parseFloat(match[1]) : null;
      return (
        <div className="flex items-center gap-2">
          <div className="flex items-center text-amber-500">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
          </div>
          <span className="font-semibold text-slate-900 dark:text-white text-sm tabular-nums">{valStr}</span>
          {score && (
            <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden hidden sm:block">
              <div
                className="h-full bg-amber-500 rounded-full"
                style={{ width: `${Math.min(100, (score / 5) * 100)}%` }}
              />
            </div>
          )}
        </div>
      );
    }

    if (field.type === "list" || valStr.includes(";") || (valStr.includes(",") && valStr.split(",").length > 2)) {
      const items = splitItems(valStr);
      if (items.length > 1) {
        return (
          <div className="flex flex-wrap gap-1.5">
            {items.map((item, idx) => (
              <span
                key={idx}
                className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700"
              >
                {item}
              </span>
            ))}
          </div>
        );
      }
    }

    if (field.type === "badge" || ["profitable", "high", "medium", "balanced"].includes(valStr.toLowerCase())) {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70">
          {valStr}
        </span>
      );
    }

    return <span className="text-slate-700 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">{valStr}</span>;
  };

  return (
    <div className="py-3 px-4 sm:px-6 flex flex-col sm:flex-row sm:items-start border-b border-slate-100 dark:border-slate-800 last:border-b-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
      <div className="sm:w-1/3 text-xs font-medium text-slate-500 dark:text-slate-400 pb-1 sm:pb-0 sm:pr-4 flex items-center gap-1.5">
        <span>{field.label}</span>
      </div>
      <div className="sm:w-2/3 text-sm text-slate-900 dark:text-slate-100 break-words">
        {renderFieldValue()}
      </div>
    </div>
  );
});

const SectionCard = memo(function SectionCard({
  section,
  index
}: {
  section: IntelligenceSection;
  index: number;
}) {
  const Icon = section.icon || Layers;
  const populatedCount = section.fields.filter(f => !isNullishOrNA(f.value)).length;

  return (
    <section
      id={section.id}
      data-section-idx={index}
      className="scroll-mt-[195px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden mb-6"
    >
      <div className="bg-slate-50/70 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0 shadow-2xs">
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 tabular-nums">
                {String(section.number).padStart(2, "0")}
              </span>
              <h2 className="font-heading font-semibold text-slate-900 dark:text-white text-base sm:text-lg">
                {section.title}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
              {section.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
          <CheckCircle2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
          <span>
            {populatedCount}/{section.fields.length} metrics
          </span>
        </div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {section.fields.map((field) => (
          <FieldRow key={field.key} field={field} />
        ))}
      </div>
    </section>
  );
});

export const CompanyIntelligence: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedCompanyId, selectCompany, isInitialized } = useCompany();
  const prefersReducedMotion = useReducedMotion();

  const urlCompanyIdParam = searchParams.get("companyId");
  const parsedUrlCompanyId = urlCompanyIdParam ? Number(urlCompanyIdParam) : NaN;
  const activeCompanyId =
    Number.isInteger(parsedUrlCompanyId) && parsedUrlCompanyId > 0
      ? parsedUrlCompanyId
      : selectedCompanyId;

  const {
    data: companyDetail,
    isLoading,
    isError,
    error,
    refetch
  } = useCompanyProfile(activeCompanyId);

  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const isScrollingRef = useRef(false);
  const scrollTimeoutRef = useRef<number | null>(null);
  const tabListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (companyDetail?.company_id && companyDetail.summary?.name) {
      selectCompany({
        company_id: companyDetail.company_id,
        short_json: companyDetail.short_json,
        name: companyDetail.summary.name,
        logo_url: companyDetail.summary.logo_url
      });
    }
  }, [companyDetail?.company_id, companyDetail?.summary?.name]);

  useEffect(() => {
    if (isInitialized && !activeCompanyId) {
      navigate("/companies");
    }
  }, [isInitialized, activeCompanyId, navigate]);

  useEffect(() => {
    setActiveTabIdx(0);
    isScrollingRef.current = false;
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [activeCompanyId]);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  const profile = companyDetail?.profile;
  const summary = companyDetail?.summary;

  const sections = useMemo(() => {
    return buildIntelligenceSections(profile || {});
  }, [profile]);

  useEffect(() => {
    const handleScroll = () => {
      if (isScrollingRef.current) return;

      const activeThreshold = 210;
      let currentIdx = 0;

      for (let i = 0; i < sections.length; i++) {
        const el = document.getElementById(sections[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= activeThreshold) {
            currentIdx = i;
          }
        }
      }

      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 60
      ) {
        currentIdx = sections.length - 1;
      }

      setActiveTabIdx(currentIdx);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [sections]);

  useEffect(() => {
    if (!tabListRef.current) return;
    const container = tabListRef.current;
    const activeBtn = container.children[activeTabIdx] as HTMLElement;
    if (activeBtn) {
      const btnLeft = activeBtn.offsetLeft;
      const btnWidth = activeBtn.offsetWidth;
      const containerWidth = container.offsetWidth;
      container.scrollTo({
        left: btnLeft - containerWidth / 2 + btnWidth / 2,
        behavior: "smooth"
      });
    }
  }, [activeTabIdx]);

  const scrollToSection = (idx: number) => {
    if (idx < 0 || idx >= sections.length) return;
    setActiveTabIdx(idx);
    isScrollingRef.current = true;

    const targetSection = sections[idx];
    if (targetSection) {
      const el = document.getElementById(targetSection.id);
      if (el) {
        el.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }
    }

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = window.setTimeout(() => {
      isScrollingRef.current = false;
    }, 750);
  };

  const linkedinUrl = profile?.linkedin_url;
  const websiteUrl = summary?.website_url;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 font-body">
      <ScrollProgress className="fixed top-0 z-50 h-0.5 bg-gradient-to-r from-teal-700 via-teal-500 to-blue-600" />

      {/* Sticky Top Information Bar */}
      <div className="sticky top-16 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CompanyLogo
              name={summary?.name || "Company"}
              logoUrl={summary?.logo_url}
              websiteUrl={summary?.website_url}
              size="md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight">
                  {summary?.name || "Company Intelligence"}
                </h1>
                <CategoryBadge type={summary?.company_type || "Dream"} size="sm" />
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                <span>{summary?.category || "Enterprise"}</span>
                {summary?.incorporation_year && (
                  <>
                    <span>·</span>
                    <span>Incorporated {summary.incorporation_year}</span>
                  </>
                )}
                {summary?.headquarters_address && (
                  <>
                    <span>·</span>
                    <span>{summary.headquarters_address}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold shadow-2xs transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Website</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            )}
            {linkedinUrl && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold shadow-2xs transition-colors"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Sticky Tab Bar */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 px-4 sm:px-6 lg:px-8">
          <div
            ref={tabListRef}
            role="tablist"
            aria-label="Company Intelligence Sections"
            className="flex items-center gap-1.5 overflow-x-auto py-2 scrollbar-none"
          >
            {sections.map((section, idx) => {
              const isActive = activeTabIdx === idx;
              return (
                <button
                  key={section.id}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={section.id}
                  onClick={() => scrollToSection(idx)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? "text-white font-semibold"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="company-intel-active-tab"
                      transition={prefersReducedMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-teal-700 dark:bg-teal-600 shadow-2xs"
                    />
                  )}
                  <span className="relative z-10 opacity-75 tabular-nums">{section.number}.</span>
                  <span className="relative z-10">{section.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Sections Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="mb-5 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>
            <strong className="text-slate-900 dark:text-white font-semibold">Company Intelligence Dossier</strong> · Structured benchmark fields retrieved from Supabase; unavailable disclosures are marked transparently.
          </span>
          <span className="font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
            {sections.length} Sections
          </span>
        </div>

        {isError && (
          <div className="mb-6 p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              <div className="text-xs text-rose-800 dark:text-rose-200">
                <span className="font-semibold">Unable to fetch company intelligence:</span>{" "}
                {(error as Error)?.message || "Failed to load live record from Supabase."}
              </div>
            </div>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors shadow-2xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-6 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex justify-between">
                  <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-48" />
                  <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-20" />
                </div>
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-full" />
                  <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-5/6" />
                </div>
              </div>
            ))}
          </div>
        ) : !isError && !companyDetail ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
              Company profile not found
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              No profile record was found for Company #{activeCompanyId}. Choose another organization from the directory.
            </p>
            <div className="pt-2">
              <Link
                to="/companies"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
              >
                Browse Company Directory
              </Link>
            </div>
          </div>
        ) : !isError ? (
          sections.map((section, idx) => (
            <SectionCard key={section.id} section={section} index={idx} />
          ))
        ) : null}
      </div>
    </div>
  );
};
