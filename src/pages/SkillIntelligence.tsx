import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  BrainCircuit,
  Lock,
  ChevronDown,
  ChevronUp,
  Layers,
  Flame,
  Info,
  AlertCircle,
  RefreshCw,
  BarChart3
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from "recharts";
import { useCompany } from "@/src/context/CompanyContext";
import { useTheme } from "@/src/context/ThemeContext";
import { CompanyLogo } from "@/src/components/CompanyLogo";
import { DashboardSkill } from "@/src/lib/companyData";
import { useCompanyProfile, useCompanySkills } from "@/src/lib/companyApi";
import { ExpandCollapse } from "@/src/components/ui/MotionPrimitives";

const BLOOM_LEVELS = [
  { code: "CU", name: "Conceptual Understanding", range: "Levels 1–2", color: "#3b82f6", bg: "#eff6ff", border: "#bfdbfe" },
  { code: "AP", name: "Application", range: "Levels 3–4", color: "#22c55e", bg: "#f0fdf4", border: "#bbf7d0" },
  { code: "AS", name: "Analysis", range: "Levels 5–6", color: "#eab308", bg: "#fefce8", border: "#fef08a" },
  { code: "EV", name: "Evaluation", range: "Levels 7–8", color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
  { code: "CR", name: "Creation", range: "Levels 9–10", color: "#a855f7", bg: "#faf5ff", border: "#e9d5ff" }
];

const CRITICALITY_CARDS = [
  {
    name: "Critical",
    scoreRange: "Level ≥ 7",
    color: "#ef4444",
    bg: "#fef2f2",
    border: "#fecaca",
    description: "Core elimination criteria in primary technical & coding evaluations"
  },
  {
    name: "Important",
    scoreRange: "Levels 5–6",
    color: "#2563eb",
    bg: "#eff6ff",
    border: "#bfdbfe",
    description: "High impact on placement selection rounds and client deployments"
  },
  {
    name: "Baseline",
    scoreRange: "Levels 1–4",
    color: "#16a34a",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    description: "Foundational aptitude and operational readiness baseline"
  }
];

export const SkillIntelligence: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isDark } = useTheme();
  const { selectedCompanyId, selectedSummary, selectCompany, isInitialized } = useCompany();

  const urlCompanyIdParam = searchParams.get("companyId");
  const parsedUrlCompanyId = urlCompanyIdParam ? Number(urlCompanyIdParam) : NaN;
  const activeCompanyId =
    Number.isInteger(parsedUrlCompanyId) && parsedUrlCompanyId > 0
      ? parsedUrlCompanyId
      : selectedCompanyId;

  const { data: profileDetail } = useCompanyProfile(activeCompanyId);

  // Fetch skills and roadmaps via React Query hook
  const {
    data: skillsData,
    isLoading,
    isError,
    error,
    refetch
  } = useCompanySkills(activeCompanyId);

  const [expandedSkillIds, setExpandedSkillIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (profileDetail?.company_id && profileDetail.summary?.name) {
      selectCompany({
        company_id: profileDetail.company_id,
        short_json: profileDetail.short_json,
        name: profileDetail.summary.name,
        logo_url: profileDetail.summary.logo_url
      });
    }
  }, [profileDetail?.company_id, profileDetail?.summary?.name]);

  useEffect(() => {
    if (isInitialized && !activeCompanyId) {
      navigate("/companies");
    }
  }, [isInitialized, activeCompanyId, navigate]);

  const displaySummary = profileDetail?.summary || selectedSummary;
  const rawSkills = skillsData?.skills || [];
  const roadmaps = skillsData?.roadmaps || {};

  // Sort skills descending by required_level
  const sortedSkills = useMemo(() => {
    return [...rawSkills].sort((a, b) => b.required_level - a.required_level);
  }, [rawSkills]);

  const toggleSkill = (id: number) => {
    setExpandedSkillIds((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const expandAll = () => {
    const all: Record<number, boolean> = {};
    sortedSkills.forEach((s) => {
      all[s.skill_set_id] = true;
    });
    setExpandedSkillIds(all);
  };

  const collapseAll = () => {
    setExpandedSkillIds({});
  };

  const chartData = useMemo(() => {
    return sortedSkills.map((s) => ({
      name: s.skill_set_name.length > 16 ? s.skill_set_name.slice(0, 14) + "…" : s.skill_set_name,
      fullName: s.skill_set_name,
      level: s.required_level,
      criticality: s.criticality,
      color:
        s.criticality === "Critical"
          ? "#0f172a"
          : s.criticality === "Important"
          ? "#0d9488"
          : "#2563eb"
    }));
  }, [sortedSkills]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 font-body">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <CompanyLogo
                name={displaySummary?.name || "Company"}
                logoUrl={displaySummary?.logo_url}
                websiteUrl={displaySummary?.website_url}
                size="lg"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-0.5 rounded-lg border border-teal-200 dark:border-teal-800/70">
                    Competency Matrix
                  </span>
                </div>
                <h1 className="font-heading text-[26px] sm:text-[30px] font-bold text-slate-900 dark:text-white mt-1.5 tracking-tight">
                  {displaySummary?.short_name || displaySummary?.name || `Company #${activeCompanyId}`} Skill Intelligence
                </h1>
                <p className="text-[14px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Target technical competencies, Bloom taxonomy mappings, and 10-level preparation ladders.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <button
                onClick={expandAll}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
              >
                Expand All Ladders
              </button>
              <button
                onClick={collapseAll}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
              >
                Collapse All
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {isError && (
          <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              <div className="text-xs text-rose-800 dark:text-rose-200">
                <span className="font-semibold">Unable to fetch live competency data:</span>{" "}
                {(error as Error)?.message || "Failed to query skill tables in Supabase."}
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

        {/* Benchmark Context Banner */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>
            <strong className="text-slate-900 dark:text-white font-semibold">Company Competency Benchmark:</strong> Target skill expectations are mapped across 12 standardized disciplines (1–10 scale) and do not imply active job vacancies.
          </span>
          <span className="font-semibold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
            {sortedSkills.length} Disciplines Mapped
          </span>
        </div>

        {/* Bloom 5-Column Legend */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h2 className="font-heading font-semibold text-slate-900 dark:text-white text-sm">
                Bloom Taxonomy Competency Tiers
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Standardized Cognitive Depth Scale</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {BLOOM_LEVELS.map((bloom) => (
              <div
                key={bloom.code}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span
                    style={{ color: bloom.color }}
                    className="font-mono font-bold text-xs px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-current shadow-2xs"
                  >
                    {bloom.code}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {bloom.range}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                  {bloom.name}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Target Proficiency Distribution Chart */}
        {!isLoading && chartData.length > 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h2 className="font-heading font-semibold text-slate-900 dark:text-white text-sm">
                  Skill Distribution &amp; Target Proficiency (1–10 Scale)
                </h2>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-900 dark:bg-slate-300" />
                  Critical (L7+)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-teal-600" />
                  Important (L5–6)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
                  Baseline (L1–4)
                </span>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#334155" : "#e2e8f0"} vertical={false} />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                    height={52}
                    tick={{ fontSize: 11, fill: isDark ? "#cbd5e1" : "#475569" }}
                  />
                  <YAxis
                    domain={[0, 10]}
                    ticks={[0, 2, 4, 6, 8, 10]}
                    tick={{ fontSize: 11, fill: isDark ? "#94a3b8" : "#64748b" }}
                  />
                  <Tooltip
                    formatter={(value: any, _name: any, props: any) => [
                      `Level ${value}/10 (${props?.payload?.criticality || ""})`,
                      props?.payload?.fullName || "Target"
                    ]}
                    contentStyle={{
                      backgroundColor: isDark ? "#0f172a" : "#ffffff",
                      borderColor: isDark ? "#334155" : "#e2e8f0",
                      borderRadius: "10px",
                      fontSize: "12px"
                    }}
                  />
                  <Bar dataKey="level" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {chartData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          isDark && entry.criticality === "Critical"
                            ? "#e2e8f0"
                            : entry.color
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Criticality 3-Card Legend */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h2 className="font-heading font-semibold text-slate-900 dark:text-white text-sm">
              Placement Criticality Spectrum
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {CRITICALITY_CARDS.map((crit) => (
              <div
                key={crit.name}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between shadow-2xs"
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    style={{ color: crit.color }}
                    className="font-heading font-bold text-sm tracking-tight"
                  >
                    {crit.name}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    {crit.scoreRange}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {crit.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Skill Cards List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h2 className="font-heading font-semibold text-slate-900 dark:text-white text-base">
                Required Technical &amp; Aptitude Competencies
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Sorted by Target Depth (Desc) · {sortedSkills.length} Verified Skills
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                  <div className="flex justify-between">
                    <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                    <div className="h-5 bg-slate-100 dark:bg-slate-800/70 rounded w-24" />
                  </div>
                  <div className="h-2.5 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
                </div>
              ))}
            </div>
          ) : !isError && sortedSkills.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                No competency mappings found
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                No skill level rows are currently mapped for Company #{activeCompanyId} in Supabase.
              </p>
              <Link
                to="/companies"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
              >
                Browse Company Directory
              </Link>
            </div>
          ) : !isError ? (
            <div className="space-y-4">
              {sortedSkills.map((skill) => {
                const isExpanded = !!expandedSkillIds[skill.skill_set_id];
                const roadmap = roadmaps[skill.skill_set_id];
                const percentage = Math.round((skill.required_level / 10) * 100);

                const critTheme = {
                  Critical: {
                    text: "text-rose-700 dark:text-rose-300",
                    bg: "bg-rose-50 dark:bg-rose-950/60",
                    border: "border-rose-200 dark:border-rose-800/70"
                  },
                  Important: {
                    text: "text-blue-700 dark:text-blue-300",
                    bg: "bg-blue-50 dark:bg-blue-950/60",
                    border: "border-blue-200 dark:border-blue-800/70"
                  },
                  Baseline: {
                    text: "text-emerald-700 dark:text-emerald-300",
                    bg: "bg-emerald-50 dark:bg-emerald-950/60",
                    border: "border-emerald-200 dark:border-emerald-800/70"
                  }
                }[skill.criticality];

                return (
                  <div
                    key={skill.skill_set_id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700"
                  >
                    <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span
                            style={{ color: skill.bloom_color }}
                            className="px-2 py-0.5 rounded-md text-xs font-bold border border-current bg-slate-50 dark:bg-slate-800 font-mono shadow-2xs"
                          >
                            {skill.bloom_level} · {skill.bloom_name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${critTheme.text} ${critTheme.bg} ${critTheme.border}`}
                          >
                            {skill.criticality}
                          </span>
                          <span className="text-xs font-medium text-slate-400">
                            {skill.difficulty}
                          </span>
                        </div>

                        <h3 className="font-heading font-bold text-slate-900 dark:text-white text-base sm:text-lg">
                          {skill.skill_set_name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-4 min-w-[240px]">
                        <div className="flex-1">
                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span className="text-slate-500 dark:text-slate-400">Target Proficiency</span>
                            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                              {skill.required_level} / 10
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/50 dark:border-slate-700">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: skill.bloom_color
                              }}
                            />
                          </div>
                        </div>

                        <button
                          onClick={() => toggleSkill(skill.skill_set_id)}
                          className="inline-flex items-center gap-1 h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 hover:text-teal-800 dark:hover:bg-slate-700 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                          aria-expanded={isExpanded}
                        >
                          <span>{isExpanded ? "Hide Ladder" : "View Ladder"}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                          )}
                        </button>
                      </div>
                    </div>

                    <ExpandCollapse open={isExpanded}>
                      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-5 sm:p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                          <div className="flex items-center gap-2">
                            <Info className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                            <h4 className="font-heading font-semibold text-slate-800 dark:text-slate-200 text-xs">
                              10-Level Technical Competency Ladder
                            </h4>
                          </div>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Levels 1–{skill.required_level} required for selection; Levels {skill.required_level + 1}–10 beyond target scope.
                          </span>
                        </div>

                        {roadmap && roadmap.levels && roadmap.levels.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {roadmap.levels.map((lvl, lvlIdx) => {
                              const isRequired = lvl.level_number <= skill.required_level;

                              return (
                                <div
                                  key={`${lvl.level_number}-${lvlIdx}`}
                                  className={`flex items-start gap-3 p-3.5 rounded-xl border text-xs transition-colors ${
                                    isRequired
                                      ? "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-2xs"
                                      : "bg-slate-100/60 dark:bg-slate-900/40 border-slate-200/50 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-75"
                                  }`}
                                >
                                  <div className="mt-0.5 shrink-0">
                                    {isRequired ? (
                                      <div
                                        style={{ color: skill.bloom_color }}
                                        className="w-5 h-5 rounded-full bg-slate-50 dark:bg-slate-800 border border-current flex items-center justify-center font-bold text-[10px] tabular-nums"
                                      >
                                        {lvl.level_number}
                                      </div>
                                    ) : (
                                      <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400">
                                        <Lock className="w-3 h-3" />
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-1 mb-0.5">
                                      <span
                                        className={`font-semibold ${
                                          isRequired ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400"
                                        }`}
                                      >
                                        Level {lvl.level_number}
                                      </span>
                                      {!isRequired && (
                                        <span className="text-[10px] font-medium text-slate-400 italic">
                                          Beyond scope
                                        </span>
                                      )}
                                    </div>
                                    <p className="leading-relaxed">
                                      {lvl.topic}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 dark:text-slate-400 py-2">
                            Roadmap ladder currently being mapped for this competency.
                          </div>
                        )}
                      </div>
                    </ExpandCollapse>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
