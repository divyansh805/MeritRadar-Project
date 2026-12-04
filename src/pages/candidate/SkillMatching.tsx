import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  ArrowRight,
  ShieldAlert,
  Briefcase,
  TrendingUp,
  FileText,
  Target,
  Printer,
  BookmarkCheck,
  BookOpen,
  GraduationCap,
  FolderArchive,
  Sparkles
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { useCandidate } from "@/src/context/CandidateContext";
import { evaluateSkillMatching } from "@/src/lib/candidateApi";
import { SKILL_TOPICS_ROADMAP } from "@/src/data/skillTopics";
import { getRadixCategoryMeta } from "@/src/types/talentMatch";
import {
  PageTransition,
  AnimatedProgressRing,
  AnimatedScore
} from "@/src/components/ui/MotionPrimitives";
import { useTheme } from "@/src/context/ThemeContext";
import { ScrollProgress } from "@/components/motion-primitives/scroll-progress";
import { PriorityBadge, MatchStatusBadge } from "@/src/components/ui/SkillBadge";
import { SELECT_CLASS } from "@/src/components/ui/WorkspacePrimitives";
import { toast } from "sonner";

const MatchDonutTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-md px-3.5 py-2 text-xs">
      <div className="font-semibold text-slate-900 dark:text-white">{item.name}</div>
      <div className="text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
        <strong className="text-slate-900 dark:text-white">{item.value}</strong> requirement{item.value === 1 ? "" : "s"}
      </div>
    </div>
  );
};

const SkillComparisonTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-md px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-semibold text-slate-900 dark:text-white">{row.fullSkill}</div>
      <div className="text-slate-600 dark:text-slate-300">
        Status: <strong className="text-slate-900 dark:text-white">{row.status}</strong>
      </div>
      <div className="flex items-center gap-3 tabular-nums pt-0.5">
        <span className="text-blue-600 dark:text-blue-400 font-semibold">Your Level: L{row.Candidate}</span>
        <span className="text-slate-500 dark:text-slate-400 font-semibold">Job Target: L{row.Required}</span>
      </div>
    </div>
  );
};

export const SkillMatching: React.FC = () => {
  const { isDark } = useTheme();
  const {
    candidate,
    savedJds,
    activeJd,
    setActiveJd,
    generateAndSaveMatchReport,
    matchReports,
    updateWorkflowState
  } = useCandidate();

  const [selectedJdId, setSelectedJdId] = useState<string>(
    activeJd ? activeJd.id : savedJds.length > 0 ? savedJds[0].id : ""
  );
  const [lastSavedReportId, setLastSavedReportId] = useState<string | null>(null);

  useEffect(() => {
    updateWorkflowState({ skillMatchingVisited: true });
  }, []);

  useEffect(() => {
    if (activeJd && selectedJdId !== activeJd.id) {
      setSelectedJdId(activeJd.id);
      setLastSavedReportId(null);
    }
  }, [activeJd]);

  const currentJd = useMemo(() => {
    if (activeJd && (!selectedJdId || selectedJdId === activeJd.id)) {
      return activeJd;
    }
    return savedJds.find((j) => j.id === selectedJdId) || activeJd || savedJds[0] || null;
  }, [activeJd, savedJds, selectedJdId]);

  const matchResult = useMemo(() => {
    if (!currentJd) return null;
    return evaluateSkillMatching(candidate, currentJd);
  }, [candidate, currentJd]);

  const {
    strongMatches,
    partialOrUnverified,
    missingSkills,
    donutData,
    barChartData,
    learningRoadmapItems
  } = useMemo(() => {
    if (!matchResult) {
      return {
        strongMatches: [],
        partialOrUnverified: [],
        missingSkills: [],
        donutData: [],
        barChartData: [],
        learningRoadmapItems: []
      };
    }

    const strong = matchResult.matchedSkills.filter((s) => s.matchStatus === "Strong Match");
    const partial = matchResult.matchedSkills.filter(
      (s) => s.matchStatus === "Partial Match" || s.matchStatus === "Needs Verification"
    );
    const missing = matchResult.matchedSkills.filter((s) => s.matchStatus === "Missing");

    const donut = [
      { name: "Strong Match", value: strong.length, color: "#0f766e" },
      { name: "Partial Match", value: partial.length, color: "#2563eb" },
      { name: "Needs Improvement", value: missing.length, color: "#d97706" }
    ].filter((d) => d.value > 0);

    // Prioritize missing and high-priority requirements at top of comparison chart
    const sortedForChart = [...matchResult.matchedSkills].sort((a, b) => {
      const rank = (status: string) =>
        status === "Missing" ? 0 : status === "Partial Match" || status === "Needs Verification" ? 1 : 2;
      return rank(a.matchStatus) - rank(b.matchStatus);
    });

    const bars = sortedForChart.slice(0, 10).map((item) => ({
      skill: item.skillName.length > 18 ? item.skillName.slice(0, 16) + "…" : item.skillName,
      fullSkill: item.skillName,
      status: item.matchStatus === "Missing" ? "Needs Improvement" : item.matchStatus,
      Candidate: item.candidateLevel,
      Required: item.jdRequiredLevel
    }));

    const priorityMap = new Map<
      string,
      { categoryCode: string; skillName: string; importance: string; topics: string[] }
    >();
    [...missing, ...partial].forEach((item) => {
      if (priorityMap.has(item.category)) return;
      const meta = getRadixCategoryMeta(item.category);
      const roadmap = SKILL_TOPICS_ROADMAP[meta.id];
      const topics = roadmap
        ? roadmap.levels
            .filter(
              (lvl) =>
                lvl.level_number > item.candidateLevel &&
                lvl.level_number <= Math.max(item.jdRequiredLevel, item.candidateLevel + 2)
            )
            .slice(0, 3)
            .map((lvl) => `L${lvl.level_number}: ${lvl.topic}`)
        : [];
      priorityMap.set(item.category, {
        categoryCode: meta.code,
        skillName: item.skillName,
        importance: item.importance,
        topics
      });
    });

    return {
      strongMatches: strong,
      partialOrUnverified: partial,
      missingSkills: missing,
      donutData: donut,
      barChartData: bars,
      learningRoadmapItems: Array.from(priorityMap.values())
    };
  }, [matchResult]);

  // Honest eligibility comparison
  const eligibilityComparison = useMemo(() => {
    if (!currentJd) return [];
    const candidateDegrees = candidate.education
      .map((e) => [e.degree, e.fieldOfStudy].filter(Boolean).join(" in "))
      .filter(Boolean);
    const totalMonths = candidate.internships.reduce(
      (sum, i) => sum + (i.durationMonths || 0),
      0
    );
    const expLabel =
      candidate.internships.length > 0
        ? `${candidate.internships.length} role${
            candidate.internships.length === 1 ? "" : "s"
          }${totalMonths > 0 ? ` (${totalMonths} mos)` : ""}`
        : "No work/internship roles listed";

    return [
      {
        label: "Education",
        jdValue:
          currentJd.educationRequirements && currentJd.educationRequirements.length > 0
            ? currentJd.educationRequirements.join("; ")
            : "Not specified in job posting",
        candidateValue:
          candidateDegrees.length > 0
            ? candidateDegrees.join("; ")
            : "Not added to profile",
        aligned:
          !currentJd.educationRequirements?.length || candidateDegrees.length > 0
      },
      {
        label: "Experience Level",
        jdValue: currentJd.experienceLevel || "Not specified in job posting",
        candidateValue: expLabel,
        aligned:
          !currentJd.experienceLevel ||
          currentJd.experienceLevel.toLowerCase().includes("entry") ||
          currentJd.experienceLevel.toLowerCase().includes("intern") ||
          candidate.internships.length > 0
      },
      {
        label: "Location & Work Mode",
        jdValue: currentJd.location || "Not specified in job posting",
        candidateValue:
          candidate.location ||
          candidate.careerPreferences?.preferredLocation ||
          "Not specified in profile",
        aligned: true
      }
    ];
  }, [currentJd, candidate]);

  const handleGenerateAndSaveSnapshot = () => {
    if (!currentJd) return;
    const saved = generateAndSaveMatchReport(currentJd.id);
    if (saved) {
      setLastSavedReportId(saved.id);
      toast.success(
        `Match report snapshot saved for ${saved.jobTitle} (${saved.result.overallMatchPercentage ?? "N/A"}%).`
      );
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const scoreValue = matchResult?.overallMatchPercentage ?? 0;
  const ringColor =
    scoreValue >= 80 ? "#0d9488" : scoreValue >= 60 ? "#2563eb" : "#d97706";

  return (
    <PageTransition className="space-y-6 pb-16">
      <ScrollProgress className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-gradient-to-r from-teal-700 via-teal-500 to-blue-600 no-print" />

      {/* Header & Target Selection */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div>
          <div className="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-1">
            Job Match Report
          </div>
          <h1 className="font-heading text-[26px] sm:text-[30px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            How well your skills match this job
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
            Comparing{" "}
            <strong className="text-slate-900 dark:text-white">
              {candidate.fullName || "Your Profile"}
            </strong>{" "}
            against{" "}
            <strong className="text-slate-900 dark:text-white">
              {currentJd?.jobTitle || "Selected Role"}
            </strong>{" "}
            at{" "}
            <strong className="text-slate-900 dark:text-white">
              {currentJd?.companyName || "Target Company"}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
          {savedJds.length > 0 && (
            <select
              value={currentJd?.id || ""}
              onChange={(e) => {
                setSelectedJdId(e.target.value);
                setLastSavedReportId(null);
                const found = savedJds.find((j) => j.id === e.target.value);
                if (found) setActiveJd(found);
              }}
              aria-label="Select analysed job description"
              className={`${SELECT_CLASS} h-10 w-auto max-w-[260px] text-xs sm:text-sm font-semibold`}
            >
              {savedJds.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.jobTitle} — {j.companyName}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="h-10 px-4 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            disabled={!matchResult || matchResult.status !== "COMPUTED"}
            onClick={handleGenerateAndSaveSnapshot}
            className="h-10 px-4 text-xs sm:text-sm font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>{lastSavedReportId ? "Report Saved" : "Save Match Report"}</span>
          </button>
        </div>
      </div>

      {/* Snapshot Confirmation Banner */}
      {lastSavedReportId && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-emerald-900 dark:text-emerald-200 print:hidden">
          <span>
            Snapshot saved. Future updates to your profile will not change this historical match report.
          </span>
          <Link
            to="/candidate/reports"
            className="font-semibold text-emerald-800 dark:text-emerald-300 hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <FolderArchive className="w-4 h-4" />
            <span>View in Reports Archive</span>
          </Link>
        </div>
      )}

      {/* State Guards */}
      {!matchResult || !currentJd ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <AlertCircle className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">No Job Description Selected</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Analyse a job description first so MeritRadar can evaluate your profile against its actual skill and eligibility criteria.
          </p>
          <Link
            to="/candidate/jd"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 text-white rounded-xl text-sm font-semibold"
          >
            <span>Analyse a Job Description</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : matchResult.status === "INCOMPLETE_PROFILE" ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-800 p-10 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
            Your Profile Needs Skills Before Matching
          </h2>
          <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            {matchResult.statusMessage}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/candidate/profile-builder?mode=upload"
              className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold"
            >
              Upload Resume
            </Link>
            <Link
              to="/candidate/profile-builder?mode=manual"
              className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl text-sm font-semibold"
            >
              Add Skills Manually
            </Link>
          </div>
        </div>
      ) : matchResult.status === "INSUFFICIENT_JOB_DATA" ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-800 p-10 text-center space-y-4">
          <FileText className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
            Insufficient Job Requirements
          </h2>
          <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            {matchResult.statusMessage}
          </p>
          <Link
            to="/candidate/jd"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 text-white rounded-xl text-sm font-semibold"
          >
            <span>Update Job Description</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* Executive Summary Card & 4 KPIs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 flex items-center gap-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <AnimatedProgressRing
                score={scoreValue}
                size={140}
                strokeWidth={11}
                accentColor={ringColor}
                label="%"
                sublabel="Match Score"
              />
              <div className="space-y-2 min-w-0">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  What Your Match Score Means
                </div>
                <div
                  className={`inline-block text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-lg border ${
                    matchResult.matchTier === "Strong Fit"
                      ? "bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800"
                      : matchResult.matchTier === "Good Potential"
                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                      : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                  }`}
                >
                  {matchResult.matchTier}
                </div>
                <div className="flex flex-wrap gap-3 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 tabular-nums pt-0.5">
                  <span>
                    Must-Have:{" "}
                    <strong>
                      {matchResult.requiredMatchedCount}/{matchResult.totalRequiredCount}
                    </strong>
                  </span>
                  <span>
                    Nice-to-Have:{" "}
                    <strong>
                      {matchResult.preferredMatchedCount}/{matchResult.totalPreferredCount}
                    </strong>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {matchResult.formulaExplanation}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Strong Match
                </span>
                <div className="text-3xl font-bold text-teal-700 dark:text-teal-400 mt-2 font-heading tabular-nums">
                  <AnimatedScore value={strongMatches.length} />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">Verified full match</span>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Partial Match
                </span>
                <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2 font-heading tabular-nums">
                  <AnimatedScore value={partialOrUnverified.length} />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">Needs higher depth or proof</span>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Missing Skills
                </span>
                <div className="text-3xl font-bold text-amber-600 dark:text-amber-400 mt-2 font-heading tabular-nums">
                  <AnimatedScore value={missingSkills.length} />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">Skills to learn or add</span>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Bonus Strengths
                </span>
                <div className="text-3xl font-bold text-slate-900 dark:text-white mt-2 font-heading tabular-nums">
                  <AnimatedScore value={matchResult.surplusSkills.length} />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">Extra skills you bring</span>
              </div>
            </div>
          </div>

          {/* Dual Analytics Charts: Donut Distribution + Horizontal Bar Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Donut Chart: Your skill breakdown */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  Your skill breakdown
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Share of job skills you match strongly, partially, or need to improve.
                </p>
              </div>

              <div className="h-60 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={86}
                      paddingAngle={3}
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<MatchDonutTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white font-heading tabular-nums">
                    {matchResult.matchedSkills.length}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                    Skills
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 shrink-0" />
                  <span className="truncate font-medium">Strong ({strongMatches.length})</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 shrink-0" />
                  <span className="truncate font-medium">Partial ({partialOrUnverified.length})</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 shrink-0" />
                  <span className="truncate font-medium">Improve ({missingSkills.length})</span>
                </div>
              </div>
            </div>

            {/* Horizontal Bar Chart: Your Level vs Job Target */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  Your level vs. what the job asks for
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Side-by-side proficiency benchmark across key job skills (1–10 scale), with priority gaps listed first.
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? "#334155" : "#e2e8f0"}
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      domain={[0, 10]}
                      tick={{ fontSize: 12, fill: isDark ? "#94a3b8" : "#64748b" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="skill"
                      width={126}
                      tick={{ fontSize: 12, fill: isDark ? "#cbd5e1" : "#334155" }}
                    />
                    <Tooltip content={<SkillComparisonTooltip />} />
                    <Legend
                      wrapperStyle={{
                        fontSize: "13px",
                        color: isDark ? "#cbd5e1" : "#334155"
                      }}
                    />
                    <Bar
                      dataKey="Candidate"
                      name="Your Level"
                      fill="#2563eb"
                      radius={[0, 4, 4, 0]}
                      barSize={10}
                    />
                    <Bar
                      dataKey="Required"
                      name="Job Target"
                      fill={isDark ? "#475569" : "#cbd5e1"}
                      radius={[0, 4, 4, 0]}
                      barSize={10}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Eligibility Alignment */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span>Do you meet the job requirements?</span>
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Side-by-side comparison of education, experience, and location against your profile.
                </p>
              </div>
              {matchReports.length > 0 && (
                <Link
                  to="/candidate/reports"
                  className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  <FolderArchive className="w-4 h-4" />
                  <span>Saved Reports ({matchReports.length})</span>
                </Link>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {eligibilityComparison.map((row) => (
                <div key={row.label} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{row.label}</span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded ${
                        row.aligned
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {row.aligned ? "Aligned" : "Review"}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-white">Job asks for:</span> {row.jdValue}
                  </div>
                  <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-white">Your profile:</span>{" "}
                    {row.candidateValue}
                  </div>
                </div>
              ))}
            </div>

            {currentJd.eligibilityCriteria && currentJd.eligibilityCriteria.length > 0 && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Additional Eligibility Notes
                </div>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {currentJd.eligibilityCriteria.slice(0, 4).map((crit, idx) => (
                    <li key={idx}>• {crit}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 3-Column Categorized Breakdown: Matched | Partial/Unverified | Missing */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Matched Skills</span>
                </h3>
                <span className="text-sm font-bold text-teal-600 dark:text-teal-400 tabular-nums">
                  {strongMatches.length}
                </span>
              </div>
              {strongMatches.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">
                  No verified full matches yet. Add project or internship evidence in My Profile.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {strongMatches.map((item, i) => (
                    <div key={i} className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.skillName}
                        </span>
                        <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                          L{item.candidateLevel} / L{item.jdRequiredLevel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {item.evidenceDescription || item.rationale}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Partial &amp; Unverified</span>
                </h3>
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                  {partialOrUnverified.length}
                </span>
              </div>
              {partialOrUnverified.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">
                  No partial or unverified skill claims.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {partialOrUnverified.map((item, i) => (
                    <div key={i} className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.skillName}
                        </span>
                        <MatchStatusBadge status={item.matchStatus} />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.rationale}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Target className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Skills you need to improve</span>
                </h3>
                <span className="text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {missingSkills.length}
                </span>
              </div>
              {missingSkills.length === 0 ? (
                <p className="text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-3.5 rounded-lg text-center">
                  Zero missing skills — you cover all extracted job requirements.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {missingSkills.map((item, i) => (
                    <div key={i} className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.skillName}
                        </span>
                        <PriorityBadge importance={item.importance} compact />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Target Level {item.jdRequiredLevel}/10 · {item.rationale}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Candidate Strengths & Skill Improvement Roadmap */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <span>Extra Strengths You Bring</span>
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Additional verified skills in your profile beyond what this job posting asks for.
              </p>

              {matchResult.surplusSkills.length === 0 ? (
                <p className="text-sm text-slate-400">
                  All profile skills are directly mapped to the active job requirements.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {matchResult.surplusSkills.slice(0, 8).map((sk) => {
                    const meta = getRadixCategoryMeta(sk.category);
                    return (
                      <div
                        key={sk.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            style={{ backgroundColor: meta.bgLight, color: meta.color }}
                            className="text-xs font-bold px-2 py-0.5 rounded font-mono shrink-0"
                          >
                            {meta.code}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {sk.skillName}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          L{sk.proficiencyLevel}/10
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <span>Skill Improvement Roadmap</span>
              </h2>

              <div className="space-y-2.5">
                {matchResult.recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/70 p-3.5 rounded-lg"
                  >
                    <span className="w-6 h-6 rounded-md bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{rec}</span>
                  </div>
                ))}
              </div>

              {learningRoadmapItems.length > 0 && (
                <div className="pt-2 space-y-3">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Topics to Study Next
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {learningRoadmapItems.slice(0, 4).map((item) => (
                      <div key={item.categoryCode} className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-900 dark:text-white">{item.skillName}</span>
                          <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
                            {item.categoryCode}
                          </span>
                        </div>
                        <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                          {item.topics.map((t, idx) => (
                            <li key={idx} className="line-clamp-1">
                              • {t}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Complete Requirements Audit Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                  <span>Complete Job Requirements Breakdown</span>
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Every requirement from {currentJd.companyName} evaluated against your profile.
                </p>
              </div>
              <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {matchResult.matchedSkills.length} skills
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 font-semibold text-xs">
                    <th className="py-3 px-6">Category</th>
                    <th className="py-3 px-4">Skill</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Your Level / Target</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6">Details &amp; Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {matchResult.matchedSkills.map((item, idx) => {
                    const meta = getRadixCategoryMeta(item.category);
                    return (
                      <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3.5 px-6">
                          <span
                            style={{ backgroundColor: meta.bgLight, color: meta.color }}
                            className="text-xs font-bold px-2 py-0.5 rounded font-mono"
                          >
                            {meta.code}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                          {item.skillName}
                        </td>
                        <td className="py-3.5 px-4">
                          <PriorityBadge importance={item.importance} compact />
                        </td>
                        <td className="py-3.5 px-4 tabular-nums font-medium text-slate-700 dark:text-slate-300">
                          L{item.candidateLevel} / L{item.jdRequiredLevel}
                        </td>
                        <td className="py-3.5 px-4">
                          <MatchStatusBadge status={item.matchStatus} />
                        </td>
                        <td className="py-3.5 px-6 max-w-sm text-xs text-slate-600 dark:text-slate-300">
                          <div>{item.rationale}</div>
                          {item.evidenceDescription && (
                            <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium truncate">
                              Evidence: {item.evidenceDescription}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-5 bg-slate-50/80 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/candidate/reports"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                >
                  <FolderArchive className="w-4 h-4" />
                  <span>View All Saved Reports</span>
                </Link>
                <Link
                  to="/candidate/profile-builder"
                  className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  Update My Profile
                </Link>
                <Link
                  to="/candidate/jd"
                  className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>Analyse Another Job</span>
                </Link>
              </div>

              <Link
                to={`/candidate/skills-assessment?mode=jd&jdId=${encodeURIComponent(currentJd.id)}`}
                className="px-6 py-3 text-sm font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white inline-flex items-center justify-center gap-2 transition-colors shadow-xs shrink-0"
              >
                <span>Assess Your Skills →</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </PageTransition>
  );
};
