import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Radar,
  Search,
  CheckCircle2,
  Compass,
  TrendingUp,
  MapPin,
  Briefcase,
  ShieldCheck,
  ExternalLink,
  AlertCircle,
  FileCheck2,
  ArrowRight,
  Info,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import {
  JobDescriptionSkillResult,
  OpportunityRadarCategory,
  RadarOpportunity
} from "@/src/types/talentMatch";
import { useCompanyRadarDataset } from "@/src/lib/companyApi";
import { classifyOpportunityUnlockRadar } from "@/src/lib/opportunityRadar";
import { useCandidate } from "@/src/context/CandidateContext";
import { SelectableWorkspaceCard } from "@/src/components/ui/SelectableWorkspaceCard";
import { SkeletonCard, ExpandCollapse } from "@/src/components/ui/MotionPrimitives";
import { INPUT_CLASS } from "@/src/components/ui/WorkspacePrimitives";

interface OpportunityUnlockRadarProps {
  activeJd: JobDescriptionSkillResult;
}

type CategoryFilter = "all" | OpportunityRadarCategory;

const CATEGORY_META: Record<
  OpportunityRadarCategory,
  {
    title: string;
    subtitle: string;
    badgeText: string;
    badgeStyle: string;
    accent: "teal" | "violet" | "amber";
  }
> = {
  direct_match: {
    title: "Direct Match",
    subtitle: "Strong skill, stack, and role alignment with high compatibility",
    badgeText: "Direct Match",
    badgeStyle:
      "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70",
    accent: "teal"
  },
  hidden_opportunity: {
    title: "Hidden Opportunities",
    subtitle: "Different sectors or titles requiring similar transferable skills",
    badgeText: "Hidden Opportunity",
    badgeStyle:
      "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70",
    accent: "violet"
  },
  almost_eligible: {
    title: "Almost Eligible",
    subtitle: "Close compatibility with 1–3 bridgeable skill or stack gaps",
    badgeText: "Almost Eligible",
    badgeStyle:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    accent: "amber"
  }
};

export const OpportunityUnlockRadar: React.FC<OpportunityUnlockRadarProps> = ({
  activeJd
}) => {
  const navigate = useNavigate();
  const { candidate, setTestingTargetJd } = useCandidate();
  const { data: radarDataset, isLoading, isError, error, refetch } = useCompanyRadarDataset();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [factorProfile, setFactorProfile] = useState(() => candidate.skills.length > 0);
  const [showCountByCat, setShowCountByCat] = useState<Record<OpportunityRadarCategory, number>>({
    direct_match: 6,
    hidden_opportunity: 6,
    almost_eligible: 6
  });
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const toggleCardDetails = (cardKey: string) => {
    setExpandedCards((prev) => ({ ...prev, [cardKey]: !prev[cardKey] }));
  };

  const radarResult = useMemo(() => {
    if (!radarDataset || radarDataset.length === 0) return null;
    return classifyOpportunityUnlockRadar(
      activeJd,
      radarDataset,
      candidate,
      factorProfile && candidate.skills.length > 0
    );
  }, [activeJd, radarDataset, candidate, factorProfile]);

  const filterList = (items: RadarOpportunity[]) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.companyName.toLowerCase().includes(q) ||
        item.derivedRoleTitle.toLowerCase().includes(q) ||
        (item.location || "").toLowerCase().includes(q) ||
        (item.focusSectors || "").toLowerCase().includes(q) ||
        item.techStackTags.some((t) => t.toLowerCase().includes(q))
    );
  };

  const handleTestResumeAgainstOpportunity = (opp: RadarOpportunity) => {
    setTestingTargetJd({
      id: `radar-${opp.companyId}-${Date.now()}`,
      jobTitle: opp.derivedRoleTitle,
      companyName: opp.companyName,
      rawDescription: opp.syntheticJdText,
      sourceLabel: `Opportunity Unlock Radar · ${opp.companyName}`,
      requiredSkills: opp.requiredSkills.map((s) => s.name),
      experienceLevel: opp.experienceRequirements,
      eligibilityCriteria: [opp.eligibilitySummary]
    });
    navigate("/candidate/profile-builder?mode=testing");
  };

  const renderOpportunityCard = (opp: RadarOpportunity) => {
    const catMeta = CATEGORY_META[opp.category];
    const cardKey = `${opp.category}-${opp.companyId}`;
    const isExpanded = Boolean(expandedCards[cardKey]);
    const matchedCompetencies = opp.requiredSkills.filter((s) => s.matchedByJd);

    return (
      <div
        key={cardKey}
        className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-5 hover:border-teal-400/70 dark:hover:border-teal-600/70 transition-colors shadow-2xs"
      >
        <div className="space-y-4">
          {/* Zone 1: Top Header — Badge, Company, Category & Match % */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`px-2.5 py-0.5 rounded-md border font-semibold ${catMeta.badgeStyle}`}>
                  {catMeta.badgeText}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {opp.opportunityStatus === "verified_active_vacancy"
                    ? "Verified Active Listing"
                    : "Company Intelligence Match"}
                </span>
              </div>
              <h4 className="font-heading text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {opp.companyName}
              </h4>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {[opp.companyCategory, opp.employeeSize, opp.focusSectors?.split(";")[0]?.trim()]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>

            <div className="text-center shrink-0 bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200/70 dark:border-teal-800/60 rounded-xl px-3.5 py-2">
              <div className="text-xl font-bold font-heading tabular-nums text-teal-700 dark:text-teal-400 leading-none">
                {opp.matchPercentage}%
              </div>
              <div className="text-[11px] font-semibold text-teal-800/80 dark:text-teal-300/80 mt-1">
                Match
              </div>
            </div>
          </div>

          {/* Zone 2: Middle — Potential Role Fit, Location, Experience, Eligibility */}
          <div className="space-y-3">
            <div className="bg-slate-50/90 dark:bg-slate-800/65 rounded-xl px-4 py-3 space-y-0.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Potential Role Fit
              </div>
              <div className="font-semibold text-slate-900 dark:text-white text-[14px]">
                {opp.derivedRoleTitle}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              {opp.location && (
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">
                    <strong className="text-slate-800 dark:text-slate-200">Location:</strong>{" "}
                    {opp.location}
                  </span>
                </div>
              )}
              <div className="flex items-start gap-2">
                <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span className="leading-snug">
                  <strong className="text-slate-800 dark:text-slate-200">Experience:</strong>{" "}
                  {opp.experienceRequirements}
                </span>
              </div>
              <div className="sm:col-span-2 flex items-start gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span className="leading-snug">
                  <strong className="text-slate-800 dark:text-slate-200">Eligibility:</strong>{" "}
                  {opp.eligibilitySummary}
                </span>
              </div>
            </div>
          </div>

          {/* Zone 3: Full Readable Benchmark Competencies & Tech Stack */}
          <div className="space-y-2.5 pt-1">
            <div className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">
              Key Benchmark Competencies
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {opp.requiredSkills.slice(0, 5).map((s) => (
                <span
                  key={s.skillSetId}
                  className={`px-2.5 py-1 rounded-lg font-medium border ${
                    s.matchedByJd
                      ? "bg-teal-50/80 text-teal-900 border-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-800/70"
                      : "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700"
                  }`}
                >
                  {s.name} · L{s.requiredLevel}
                </span>
              ))}
            </div>

            {opp.techStackTags.length > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
                  Tech Stack:
                </span>
                {opp.techStackTags.slice(0, 6).map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Zone 4: Collapsible Match Details Accordion */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => toggleCardDetails(cardKey)}
              aria-expanded={isExpanded}
              className="w-full py-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 transition-colors cursor-pointer"
            >
              <span>View Match Details</span>
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            <ExpandCollapse open={isExpanded}>
              <div className="mt-3 space-y-3.5 text-xs bg-slate-50/70 dark:bg-slate-800/40 rounded-xl p-4">
                <div className="space-y-1.5">
                  <div className="text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                    Why Suggested
                  </div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {opp.reasonsForMatching.map((r, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 leading-snug">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {matchedCompetencies.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[12px] font-semibold text-teal-800 dark:text-teal-300">
                      Matched Skills
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {matchedCompetencies.map((m) => `${m.name} (L${m.requiredLevel})`).join(", ")}
                    </p>
                  </div>
                )}

                {opp.missingRequirements.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[12px] font-semibold text-amber-800 dark:text-amber-300">
                      Missing / Gap Requirements
                    </div>
                    <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                      {opp.missingRequirements.map((m, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 leading-snug">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {opp.improvementGuidance && (
                  <div className="space-y-1">
                    <div className="text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                      Improvement Recommendations
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 rounded-lg px-3 py-2 border border-slate-200/70 dark:border-slate-700/60">
                      {opp.improvementGuidance}
                    </p>
                  </div>
                )}
              </div>
            </ExpandCollapse>
          </div>
        </div>

        {/* Zone 5: Bottom — Conditional Metadata Links + Action CTA */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {(opp.applicationLink || opp.lastVerifiedDate || opp.companyWebsiteUrl) && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                {opp.applicationLink && (
                  <a
                    href={opp.applicationLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 font-semibold"
                  >
                    <span>Apply</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {opp.companyWebsiteUrl && (
                  <a
                    href={opp.companyWebsiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 hover:underline inline-flex items-center gap-1 font-medium"
                  >
                    <span>
                      {opp.companyWebsiteUrl.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              {opp.lastVerifiedDate && (
                <span>Verified {opp.lastVerifiedDate}</span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => handleTestResumeAgainstOpportunity(opp)}
            className="w-full py-2.5 px-4 bg-slate-900 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Test Resume Against This Opportunity</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  const renderSection = (cat: OpportunityRadarCategory, items: RadarOpportunity[]) => {
    const filtered = filterList(items);
    const meta = CATEGORY_META[cat];
    const limit = showCountByCat[cat] || 6;
    const visible = filtered.slice(0, limit);

    return (
      <div key={cat} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-heading text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              {cat === "direct_match" && <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />}
              {cat === "hidden_opportunity" && <Compass className="w-4 h-4 text-violet-600 dark:text-violet-400" />}
              {cat === "almost_eligible" && <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
              <span>{meta.title}</span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                ({filtered.length})
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{meta.subtitle}</p>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            No {meta.title.toLowerCase()} matched your current filter criteria. Try clearing the search filter or broadening the job description.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {visible.map(renderOpportunityCard)}
            </div>
            {filtered.length > visible.length && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setShowCountByCat((prev) => ({ ...prev, [cat]: prev[cat] + 8 }))
                  }
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Show More {meta.title} ({filtered.length - visible.length} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  const categoryCards: Array<{
    id: OpportunityRadarCategory;
    label: string;
    desc: string;
    count: number;
    accent: "teal" | "violet" | "amber";
    textColor: string;
  }> = radarResult
    ? [
        {
          id: "direct_match",
          label: "Direct Match",
          desc: "Strong role & stack alignment",
          count: radarResult.directMatches.length,
          accent: "teal",
          textColor: "text-teal-700 dark:text-teal-400"
        },
        {
          id: "hidden_opportunity",
          label: "Hidden Opportunities",
          desc: "Cross-sector skill transfers",
          count: radarResult.hiddenOpportunities.length,
          accent: "violet",
          textColor: "text-violet-700 dark:text-violet-400"
        },
        {
          id: "almost_eligible",
          label: "Almost Eligible",
          desc: "Bridgeable 1–3 skill gaps",
          count: radarResult.almostEligible.length,
          accent: "amber",
          textColor: "text-amber-700 dark:text-amber-400"
        }
      ]
    : [];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-400">
            <Radar className="w-4 h-4" />
            <span>Opportunity Unlock Radar</span>
          </div>
          <h2 className="font-heading text-[22px] sm:text-[26px] font-bold text-slate-900 dark:text-white tracking-tight">
            {radarDataset?.length || 150}-Company Opportunity Discovery
          </h2>
          <p className="text-[15px] text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Compares <strong className="text-slate-900 dark:text-white">{activeJd.jobTitle}</strong> against MeritRadar&apos;s live {radarDataset?.length || 150}-company dataset to uncover Direct Matches, Hidden Opportunities, and Almost Eligible targets.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`h-10 px-4 rounded-xl text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
            categoryFilter === "all"
              ? "bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-600"
              : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
          }`}
        >
          Show All Categories
        </button>
      </div>

      {/* MeritRadar Layered Category Cards */}
      {radarResult && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categoryCards.map((card) => {
            const isSelected = categoryFilter === card.id;
            return (
              <SelectableWorkspaceCard
                key={card.id}
                selected={isSelected}
                onClick={() =>
                  setCategoryFilter((prev) => (prev === card.id ? "all" : card.id))
                }
                accent={card.accent}
                backingLayoutId="radar-category-backing"
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {card.label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {card.desc}
                  </div>
                </div>
                <div className={`text-2xl font-bold font-heading tabular-nums shrink-0 ${card.textColor}`}>
                  {card.count}
                </div>
              </SelectableWorkspaceCard>
            );
          })}
        </div>
      )}

      {/* Truthfulness Notice */}
      <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
        <span>
          <strong className="text-slate-900 dark:text-white">Dataset Transparency:</strong>{" "}
          Opportunities below are competency matches derived from company intelligence across{" "}
          <strong className="tabular-nums">{radarDataset?.length || 150}</strong> Supabase records — distinct from confirmed active job openings. Application links and verification dates are shown only when present in the database.
        </span>
      </div>

      {/* Search + Profile Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          {candidate.skills.length > 0 && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={factorProfile}
                onChange={(e) => setFactorProfile(e.target.checked)}
                className="accent-teal-600 rounded"
              />
              <span>Factor in My Profile ({candidate.skills.length} skills)</span>
            </label>
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter company, stack, city..."
            className={`${INPUT_CLASS} pl-10`}
          />
        </div>
      </div>

      {/* Loading / Error / Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : isError ? (
        <div className="p-5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center justify-between gap-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <span>
            Unable to load the company Radar dataset:{" "}
            {error instanceof Error ? error.message : "Database query failed."}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3.5 py-1.5 bg-slate-900 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      ) : radarResult ? (
        <div className="space-y-8">
          {(categoryFilter === "all" || categoryFilter === "direct_match") &&
            renderSection("direct_match", radarResult.directMatches)}
          {(categoryFilter === "all" || categoryFilter === "hidden_opportunity") &&
            renderSection("hidden_opportunity", radarResult.hiddenOpportunities)}
          {(categoryFilter === "all" || categoryFilter === "almost_eligible") &&
            renderSection("almost_eligible", radarResult.almostEligible)}
        </div>
      ) : null}
    </div>
  );
};
