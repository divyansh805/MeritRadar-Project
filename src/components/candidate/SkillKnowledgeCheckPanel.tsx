import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileCheck2,
  FolderGit2,
  Info,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  UserCheck
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  CandidateProfile,
  JobDescriptionSkillResult,
  JobReadinessReport,
  SkillAssessmentRecord,
  SkillAssessmentTarget,
  getRadixCategoryMeta
} from "@/src/types/talentMatch";
import { useTheme } from "@/src/context/ThemeContext";
import { normalizeSkillName } from "@/src/lib/candidateApi";
import {
  buildJobReadinessReport,
  extractAssessableSkills,
  findAssessedRecord,
  findMatchingProfileSkill
} from "@/src/lib/skillAssessmentQuestions";
import {
  PracticalEvaluationOutcome,
  evaluatePracticalSubmission,
  extractSupportingPortfolioEvidence,
  getPracticalTaskForSkill
} from "@/src/lib/skillPracticalEvaluator";
import {
  AnimatedProgressRing,
  AnimatedScore
} from "@/src/components/ui/MotionPrimitives";
import { toast } from "sonner";

interface SkillKnowledgeCheckPanelProps {
  focus: "profile" | "jd";
  onChangeFocus: (next: "profile" | "jd") => void;
  candidate: CandidateProfile;
  activeJd: JobDescriptionSkillResult | null;
  assessedSkills: SkillAssessmentRecord[];
  selectedAssessmentTargets: SkillAssessmentTarget[];
  onSaveSkillAssessments: (records: SkillAssessmentRecord[]) => SkillAssessmentRecord[];
  onSaveJobReadinessReport: (report: JobReadinessReport) => JobReadinessReport[];
  latestJdReport?: JobReadinessReport;
  hideFocusTabs?: boolean;
  companyBenchmarkLabel?: string;
}

interface SkillMatrixRow {
  target: SkillAssessmentTarget;
  expectedLevel: number;
  importance: "required" | "preferred";
  inProfile: boolean;
  selfReportedLevel: number | null;
  profileEvidence?: string;
  portfolioEvidence: ReturnType<typeof extractSupportingPortfolioEvidence>;
  assessedRecord?: SkillAssessmentRecord;
  bucket: "strong" | "needs_improvement" | "missing" | "not_assessed";
}

const EvalDonutTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-md px-3.5 py-2 text-xs">
      <div className="font-semibold text-slate-900 dark:text-white">{item.name}</div>
      <div className="text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
        <strong className="text-slate-900 dark:text-white">{item.value}</strong> skill
        {item.value === 1 ? "" : "s"}
      </div>
    </div>
  );
};

const ProficiencyBarTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-md px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-semibold text-slate-900 dark:text-white">{row.fullSkill}</div>
      <div className="text-slate-600 dark:text-slate-300">
        Practical Status:{" "}
        <strong className="text-slate-900 dark:text-white">{row.statusLabel}</strong>
      </div>
      <div className="flex items-center gap-3 tabular-nums pt-0.5">
        <span className="text-teal-700 dark:text-teal-400 font-semibold">
          Verified: {row.isAssessed ? `L${row.Verified}/10` : "Not assessed"}
        </span>
        <span className="text-slate-500 dark:text-slate-400 font-semibold">
          Expected: L{row.Expected}/10
        </span>
      </div>
    </div>
  );
};

export const SkillKnowledgeCheckPanel: React.FC<SkillKnowledgeCheckPanelProps> = ({
  focus,
  onChangeFocus,
  candidate,
  activeJd,
  assessedSkills,
  selectedAssessmentTargets,
  onSaveSkillAssessments,
  onSaveJobReadinessReport,
  latestJdReport,
  hideFocusTabs = false,
  companyBenchmarkLabel
}) => {
  const { isDark } = useTheme();

  // Build targets based on active focus
  const targetEntries = useMemo(() => {
    if (focus === "jd" && activeJd) {
      const seen = new Set<string>();
      const out: Array<{
        target: SkillAssessmentTarget;
        expectedLevel: number;
        importance: "required" | "preferred";
      }> = [];
      for (const s of activeJd.skills) {
        const key = normalizeSkillName(s.normalizedSkill || s.skillName);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push({
          target: {
            key,
            label: s.skillName,
            category: s.category,
            sourceSkillName: s.skillName
          },
          expectedLevel: s.requiredLevel || 6,
          importance: s.importance
        });
      }
      return out;
    }

    const baseTargets =
      selectedAssessmentTargets.length > 0
        ? selectedAssessmentTargets
        : extractAssessableSkills(candidate.skills);

    return baseTargets.map((target) => ({
      target,
      expectedLevel: 7,
      importance: "required" as const
    }));
  }, [focus, activeJd, selectedAssessmentTargets, candidate.skills]);

  const rows = useMemo<SkillMatrixRow[]>(() => {
    return targetEntries.map(({ target, expectedLevel, importance }) => {
      const profileMatch = findMatchingProfileSkill(candidate.skills, target.key, target.label);
      const inProfile = Boolean(profileMatch.profileSkill && profileMatch.matchType !== "none");
      const assessedRecord = findAssessedRecord(assessedSkills, target.key);
      const portfolioEvidence = extractSupportingPortfolioEvidence(
        candidate,
        target.label,
        target.key
      );

      let bucket: SkillMatrixRow["bucket"] = "not_assessed";
      if (assessedRecord) {
        bucket =
          assessedRecord.assessedLevel >= expectedLevel && assessedRecord.status === "strong"
            ? "strong"
            : assessedRecord.status === "strong" && focus === "profile"
            ? "strong"
            : "needs_improvement";
      } else if (focus === "jd" && !inProfile) {
        bucket = "missing";
      } else {
        bucket = "not_assessed";
      }

      return {
        target,
        expectedLevel,
        importance,
        inProfile,
        selfReportedLevel: profileMatch.profileSkill?.proficiencyLevel ?? null,
        profileEvidence: profileMatch.profileSkill?.evidence,
        portfolioEvidence,
        assessedRecord,
        bucket
      };
    });
  }, [targetEntries, candidate, assessedSkills, focus]);

  const strongRows = useMemo(() => rows.filter((r) => r.bucket === "strong"), [rows]);
  const needsImprovementRows = useMemo(
    () => rows.filter((r) => r.bucket === "needs_improvement"),
    [rows]
  );
  const missingRows = useMemo(() => rows.filter((r) => r.bucket === "missing"), [rows]);
  const notAssessedRows = useMemo(
    () => rows.filter((r) => r.bucket === "not_assessed"),
    [rows]
  );
  const evaluatedRows = useMemo(
    () => rows.filter((r) => Boolean(r.assessedRecord)),
    [rows]
  );

  const hasAnyEvaluated = evaluatedRows.length > 0;

  const overallReadinessPercent = useMemo(() => {
    if (!hasAnyEvaluated || rows.length === 0) return null;
    if (focus === "jd" && activeJd) {
      let weightedAchieved = 0;
      let weightedTotal = 0;
      for (const row of rows) {
        const w = row.importance === "required" ? 1.5 : 1.0;
        weightedTotal += w;
        if (row.assessedRecord) {
          const ratio = Math.min(
            1,
            row.assessedRecord.assessedLevel / Math.max(1, row.expectedLevel)
          );
          weightedAchieved += w * ratio;
        }
      }
      return weightedTotal > 0 ? Math.round((weightedAchieved / weightedTotal) * 100) : 0;
    }

    const avgScore =
      evaluatedRows.reduce((sum, r) => sum + (r.assessedRecord?.scorePercent || 0), 0) /
      evaluatedRows.length;
    return Math.round(avgScore);
  }, [hasAnyEvaluated, rows, evaluatedRows, focus, activeJd]);

  const readinessTier = useMemo(() => {
    if (overallReadinessPercent === null) return "Not assessed";
    if (overallReadinessPercent >= 78) return "Strong Readiness";
    if (overallReadinessPercent >= 55) return "Developing Readiness";
    return "Needs Upskilling";
  }, [overallReadinessPercent]);

  const donutData = useMemo(() => {
    return [
      { name: "Strong", value: strongRows.length, color: "#0f766e" },
      { name: "Needs Improvement", value: needsImprovementRows.length, color: "#d97706" },
      { name: "Missing from Profile", value: missingRows.length, color: "#e11d48" },
      { name: "Not Assessed", value: notAssessedRows.length, color: "#94a3b8" }
    ].filter((d) => d.value > 0);
  }, [strongRows.length, needsImprovementRows.length, missingRows.length, notAssessedRows.length]);

  const barChartData = useMemo(() => {
    const prioritized = [...rows].sort((a, b) => {
      const order = { needs_improvement: 0, missing: 1, not_assessed: 2, strong: 3 };
      return order[a.bucket] - order[b.bucket];
    });

    return prioritized.slice(0, 10).map((row) => ({
      skill:
        row.target.label.length > 18
          ? row.target.label.slice(0, 16) + "…"
          : row.target.label,
      fullSkill: row.target.label,
      isAssessed: Boolean(row.assessedRecord),
      Verified: row.assessedRecord ? row.assessedRecord.assessedLevel : 0,
      Expected: row.expectedLevel,
      statusLabel: row.assessedRecord
        ? row.bucket === "strong"
          ? "Strong"
          : "Needs Improvement"
        : row.bucket === "missing"
        ? "Missing & Not Assessed"
        : "Not assessed"
    }));
  }, [rows]);

  // Active practical task selection
  const [selectedSkillKey, setSelectedSkillKey] = useState<string>(
    () => rows[0]?.target.key || ""
  );
  const [draftSubmissions, setDraftSubmissions] = useState<Record<string, string>>({});
  const [evidenceNotes, setEvidenceNotes] = useState<Record<string, string>>({});
  const [lastOutcomeBySkill, setLastOutcomeBySkill] = useState<
    Record<string, PracticalEvaluationOutcome>
  >({});

  useEffect(() => {
    if (rows.length === 0) {
      setSelectedSkillKey("");
      return;
    }
    const stillExists = rows.some((r) => r.target.key === selectedSkillKey);
    if (!stillExists) {
      const firstPending = rows.find((r) => !r.assessedRecord) || rows[0];
      setSelectedSkillKey(firstPending.target.key);
    }
  }, [rows, selectedSkillKey]);

  const activeRow = useMemo(
    () => rows.find((r) => r.target.key === selectedSkillKey) || rows[0] || null,
    [rows, selectedSkillKey]
  );

  const activeTask = useMemo(
    () => (activeRow ? getPracticalTaskForSkill(activeRow.target) : null),
    [activeRow]
  );

  const activeSubmission = useMemo(() => {
    if (!activeRow || !activeTask) return "";
    return draftSubmissions[activeRow.target.key] ?? activeTask.starterTemplate;
  }, [activeRow, activeTask, draftSubmissions]);

  const activeEvidenceNote = useMemo(() => {
    if (!activeRow) return "";
    if (evidenceNotes[activeRow.target.key] !== undefined) {
      return evidenceNotes[activeRow.target.key];
    }
    if (activeRow.assessedRecord?.evidenceNote) {
      return activeRow.assessedRecord.evidenceNote;
    }
    if (activeRow.portfolioEvidence.length > 0) {
      return activeRow.portfolioEvidence
        .slice(0, 2)
        .map((e) => `${e.kind}: ${e.title}`)
        .join(" | ");
    }
    return "";
  }, [activeRow, evidenceNotes]);

  const activeOutcome = useMemo(() => {
    if (!activeRow) return null;
    if (lastOutcomeBySkill[activeRow.target.key]) {
      return lastOutcomeBySkill[activeRow.target.key];
    }
    return null;
  }, [activeRow, lastOutcomeBySkill]);

  const handleRunPracticalEvaluation = () => {
    if (!activeRow || !activeTask) return;
    const outcome = evaluatePracticalSubmission({
      target: activeRow.target,
      task: activeTask,
      submissionText: activeSubmission,
      portfolioEvidenceNote: activeEvidenceNote
    });

    const mergedAll = onSaveSkillAssessments([outcome.record]);
    setLastOutcomeBySkill((prev) => ({
      ...prev,
      [activeRow.target.key]: outcome
    }));

    if (focus === "jd" && activeJd) {
      const priorReused = new Set(
        assessedSkills
          .filter((s) => s.normalizedSkill !== activeRow.target.key)
          .map((s) => s.normalizedSkill)
      );
      const updatedReport = buildJobReadinessReport(activeJd, mergedAll, priorReused, 1);
      onSaveJobReadinessReport(updatedReport);
    }

    if (outcome.record.status === "strong") {
      toast.success(
        `${activeRow.target.label} verified at L${outcome.record.assessedLevel}/10 (${outcome.record.scorePercent}%).`
      );
    } else {
      toast.info(
        `${activeRow.target.label} evaluated (${outcome.record.correctCount}/${outcome.record.totalQuestions} checks passed). Review feedback below.`
      );
    }
  };

  const handleCompileReadinessSnapshot = () => {
    if (!activeJd || !hasAnyEvaluated) return;
    const reusedKeys = new Set(assessedSkills.map((r) => r.normalizedSkill));
    const report = buildJobReadinessReport(activeJd, assessedSkills, reusedKeys, 0);
    onSaveJobReadinessReport(report);
    toast.success(`Readiness report saved for ${activeJd.jobTitle}.`);
  };

  const handleSelectNextUnevaluated = () => {
    if (!activeRow) return;
    const nextPending =
      rows.find((r) => !r.assessedRecord && r.target.key !== activeRow.target.key) ||
      rows[(rows.findIndex((r) => r.target.key === activeRow.target.key) + 1) % rows.length];
    if (nextPending) {
      setSelectedSkillKey(nextPending.target.key);
    }
  };

  // Empty gate
  if (rows.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center mx-auto">
          <ClipboardCheck className="w-6 h-6" />
        </div>
        <div className="space-y-1.5 max-w-lg mx-auto">
          <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
            {focus === "jd"
              ? "Select or Analyse a Job Description First"
              : "Upload Your Resume or Add Profile Skills First"}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {focus === "jd"
              ? "Analyse a target job description first so MeritRadar can map its required skills and run hands-on practical skill evaluations."
              : "Add your technical skills or upload a resume in Profile Builder so you can verify proficiency through practical tasks."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            to="/candidate/profile-builder?mode=upload"
            className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <span>Upload Resume / Build Profile</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/candidate/jd"
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold"
          >
            Analyse a Job Description
          </Link>
        </div>
      </div>
    );
  }

  const ringColor =
    overallReadinessPercent === null
      ? "#94a3b8"
      : overallReadinessPercent >= 78
      ? "#0d9488"
      : overallReadinessPercent >= 55
      ? "#2563eb"
      : "#d97706";

  const targetContextHeading =
    focus === "jd" && activeJd
      ? `${activeJd.jobTitle} · ${activeJd.companyName}`
      : companyBenchmarkLabel
      ? `${companyBenchmarkLabel} · Profile Verification`
      : "Profile & Resume Skills Verification";

  return (
    <div className="space-y-6">
      {/* Executive Summary Card & 4 KPIs (Job Match Report Visual System) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 flex items-center gap-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <AnimatedProgressRing
            score={overallReadinessPercent ?? 0}
            size={140}
            strokeWidth={11}
            accentColor={ringColor}
            label={hasAnyEvaluated ? "%" : undefined}
            displayText={!hasAnyEvaluated ? "Not assessed" : undefined}
            isNeutral={!hasAnyEvaluated}
            sublabel={hasAnyEvaluated ? "Practical Score" : "0 of " + rows.length + " verified"}
          />

          <div className="space-y-2 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {targetContextHeading}
            </div>
            <div
              className={`inline-block text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-lg border ${
                !hasAnyEvaluated
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  : overallReadinessPercent !== null && overallReadinessPercent >= 78
                  ? "bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800"
                  : overallReadinessPercent !== null && overallReadinessPercent >= 55
                  ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                  : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
              }`}
            >
              {readinessTier}
            </div>

            <div className="flex flex-wrap gap-3 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 tabular-nums pt-0.5">
              <span>
                Evaluated:{" "}
                <strong>
                  {evaluatedRows.length}/{rows.length}
                </strong>
              </span>
              <span>
                Profile Claims:{" "}
                <strong>{rows.filter((r) => r.inProfile).length}</strong>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {hasAnyEvaluated
                ? "Readiness score reflects verified practical task checks only — self-reported profile claims are tracked separately."
                : "No practical evaluations completed yet. Select any skill below to verify proficiency through a hands-on task."}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Strong Skills
            </span>
            <div className="text-3xl font-bold text-teal-700 dark:text-teal-400 mt-2 font-heading tabular-nums">
              <AnimatedScore value={strongRows.length} />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Verified at target level
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Needs Improvement
            </span>
            <div className="text-3xl font-bold text-amber-600 dark:text-amber-400 mt-2 font-heading tabular-nums">
              <AnimatedScore value={needsImprovementRows.length} />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Below target benchmark
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Missing from Profile
            </span>
            <div className="text-3xl font-bold text-rose-600 dark:text-rose-400 mt-2 font-heading tabular-nums">
              <AnimatedScore value={missingRows.length} />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Absent in resume/profile
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Not Assessed
            </span>
            <div className="text-3xl font-bold text-slate-900 dark:text-white mt-2 font-heading tabular-nums">
              <AnimatedScore value={notAssessedRows.length + missingRows.length} />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Awaiting practical check
            </span>
          </div>
        </div>
      </div>

      {/* Dual Analytics Charts Row (Matches Job Match Report Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut Chart: Skill Breakdown */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Skill evaluation breakdown
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Distribution of verified strengths, gaps, missing skills, and unassessed items.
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
                <Tooltip content={<EvalDonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-slate-900 dark:text-white font-heading tabular-nums">
                {rows.length}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                Target Skills
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 shrink-0" />
              <span className="truncate font-medium">Strong ({strongRows.length})</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 shrink-0" />
              <span className="truncate font-medium">
                Needs Improvement ({needsImprovementRows.length})
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 shrink-0" />
              <span className="truncate font-medium">Missing ({missingRows.length})</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 shrink-0" />
              <span className="truncate font-medium">Not Assessed ({notAssessedRows.length})</span>
            </div>
          </div>
        </div>

        {/* Horizontal Bar Chart: Verified Practical Proficiency vs Expected Role Proficiency */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Current proficiency vs. expected proficiency
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Verified practical proficiency (0 = Not assessed) compared against target role level (L1–L10).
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
                <Tooltip content={<ProficiencyBarTooltip />} />
                <Legend
                  wrapperStyle={{
                    fontSize: "13px",
                    color: isDark ? "#cbd5e1" : "#334155"
                  }}
                />
                <Bar
                  dataKey="Verified"
                  name="Verified Practical Level"
                  fill="#0f766e"
                  radius={[0, 4, 4, 0]}
                  barSize={10}
                />
                <Bar
                  dataKey="Expected"
                  name="Expected Role Level"
                  fill={isDark ? "#475569" : "#cbd5e1"}
                  radius={[0, 4, 4, 0]}
                  barSize={10}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Explicit 3-Layer Methodology & Evidence Separation Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>1. Verified Practical Evaluation</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Measured strictly by running hands-on engineering, SQL, architecture, or analytics tasks below. Unassessed skills stay labeled <strong>Not assessed</strong>.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
            <UserCheck className="w-4 h-4" />
            <span>2. Self-Reported Profile Claims</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Skills extracted from your resume or 6-step profile builder. Shown alongside practical scores so claims are never confused with verified mastery.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
            <FolderGit2 className="w-4 h-4" />
            <span>3. Supporting Portfolio Evidence</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Projects, internships, hackathons, and certifications from your profile that corroborate practical application of each skill.
          </p>
        </div>
      </div>

      {/* Interactive Practical Task Evaluation Workbench + Skill Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Target Skills List & Status Selector (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                Skills to Evaluate ({rows.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select any skill to complete its hands-on practical check.
              </p>
            </div>
            {focus === "jd" && activeJd && hasAnyEvaluated && (
              <button
                type="button"
                onClick={handleCompileReadinessSnapshot}
                className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                Save Report
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
            {rows.map((row) => {
              const cat = getRadixCategoryMeta(row.target.category);
              const isSelected = activeRow?.target.key === row.target.key;

              return (
                <button
                  key={row.target.key}
                  type="button"
                  onClick={() => setSelectedSkillKey(row.target.key)}
                  className={`w-full text-left px-5 py-4 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    isSelected
                      ? "bg-teal-50/80 dark:bg-teal-950/40 border-l-4 border-l-teal-700 dark:border-l-teal-400"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/50 border-l-4 border-l-transparent"
                  }`}
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        style={{ backgroundColor: cat.bgLight, color: cat.color }}
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded font-mono shrink-0"
                      >
                        {cat.code}
                      </span>
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {row.target.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Target: L{row.expectedLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Profile:{" "}
                        {row.selfReportedLevel !== null
                          ? `Self L${row.selfReportedLevel}`
                          : "Not in profile"}
                      </span>
                      {row.portfolioEvidence.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-violet-700 dark:text-violet-400 font-medium">
                            {row.portfolioEvidence.length} portfolio ref
                            {row.portfolioEvidence.length === 1 ? "" : "s"}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {row.assessedRecord ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold ${
                          row.bucket === "strong"
                            ? "bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300"
                            : "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {row.bucket === "strong" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        L{row.assessedRecord.assessedLevel} · {row.assessedRecord.scorePercent}%
                      </span>
                    ) : row.bucket === "missing" ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300">
                        Missing · Not assessed
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        Not assessed
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Hands-On Practical Evaluation Workbench (7 cols) */}
        {activeRow && activeTask && (
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-400">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>
                    Practical Task Evaluation · {activeTask.roleContext}
                  </span>
                </div>
                <h3 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  {activeRow.target.label}: {activeTask.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() =>
                  setDraftSubmissions((prev) => ({
                    ...prev,
                    [activeRow.target.key]: activeTask.starterTemplate
                  }))
                }
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Scaffold</span>
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Scenario & Role Expectations */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 p-4 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Scenario Brief
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeTask.scenario}
                </p>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 pt-1">
                  {activeTask.promptInstructions.map((inst, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                        {i + 1}.
                      </span>
                      <span>{inst}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Supporting Portfolio Evidence & Self-Report Context */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1">
                  <div className="font-semibold text-slate-500 dark:text-slate-400">
                    Self-Reported Profile Claim
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {activeRow.selfReportedLevel !== null
                      ? `Claimed L${activeRow.selfReportedLevel}/10`
                      : "Not listed in profile"}
                  </div>
                  {activeRow.profileEvidence && (
                    <p className="text-slate-500 dark:text-slate-400 line-clamp-2">
                      {activeRow.profileEvidence}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1">
                  <div className="font-semibold text-slate-500 dark:text-slate-400">
                    Supporting Portfolio Evidence
                  </div>
                  {activeRow.portfolioEvidence.length > 0 ? (
                    <ul className="space-y-1 text-slate-700 dark:text-slate-200">
                      {activeRow.portfolioEvidence.slice(0, 2).map((ev, idx) => (
                        <li key={idx} className="truncate">
                          <strong className="text-violet-700 dark:text-violet-400">
                            {ev.kind}:
                          </strong>{" "}
                          {ev.title}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-slate-500 dark:text-slate-400">
                      No matching project, internship, or certification found yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Solution Workspace */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="practical-solution-editor"
                    className="font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <Code2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>
                      Your Practical Implementation ({activeTask.deliverableFormat.toUpperCase()})
                    </span>
                  </label>
                  <span className="text-slate-400 tabular-nums">
                    {activeSubmission.length} chars
                  </span>
                </div>
                <textarea
                  id="practical-solution-editor"
                  rows={10}
                  value={activeSubmission}
                  onChange={(e) =>
                    setDraftSubmissions((prev) => ({
                      ...prev,
                      [activeRow.target.key]: e.target.value
                    }))
                  }
                  placeholder="Write or refine your implementation, SQL query, or architectural solution..."
                  className="w-full p-4 font-mono text-xs sm:text-[13px] leading-relaxed rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              {/* Optional Evidence Note */}
              <div className="space-y-1.5">
                <label
                  htmlFor="portfolio-evidence-note"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Supporting Project / Internship Reference (optional)
                </label>
                <input
                  id="portfolio-evidence-note"
                  type="text"
                  value={activeEvidenceNote}
                  onChange={(e) =>
                    setEvidenceNotes((prev) => ({
                      ...prev,
                      [activeRow.target.key]: e.target.value
                    }))
                  }
                  placeholder="e.g., Implemented Redis cache invalidation in CampusSync project"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleRunPracticalEvaluation}
                  className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {activeRow.assessedRecord
                      ? "Re-run Practical Evaluation"
                      : "Run Practical Evaluation"}
                  </span>
                </button>

                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={handleSelectNextUnevaluated}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Evaluate Next Skill</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Rubric Verification Results */}
              {(activeOutcome || activeRow.assessedRecord?.rubricResults) && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      Automated Rubric Verification
                    </div>
                    {activeRow.assessedRecord && (
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-lg ${
                          activeRow.assessedRecord.status === "strong"
                            ? "bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
                            : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        Verified L{activeRow.assessedRecord.assessedLevel}/10 ·{" "}
                        {activeRow.assessedRecord.correctCount}/
                        {activeRow.assessedRecord.totalQuestions} checks passed
                      </span>
                    )}
                  </div>

                  {activeOutcome && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      {activeOutcome.improvementFeedback}
                    </p>
                  )}

                  <div className="space-y-2">
                    {(
                      activeOutcome?.rubricResults ||
                      activeRow.assessedRecord?.rubricResults ||
                      []
                    ).map((item, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                          item.passed
                            ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200"
                            : "bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200"
                        }`}
                      >
                        {item.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-0.5">
                          <div className="font-semibold">{item.label}</div>
                          <div className="opacity-90">{item.feedback}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {activeRow.assessedRecord?.status === "needs_improvement" && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 space-y-1.5">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Recommended Focus Topics</span>
                      </div>
                      <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                        {activeTask.studyTopics.map((topic, idx) => (
                          <li key={idx}>• {topic}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Categorized Breakdown Cards (Strong / Needs Improvement / Missing & Not Assessed) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Strong Skills */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>Strong Skills ({strongRows.length})</span>
            </h3>
          </div>
          {strongRows.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Complete practical evaluations above to verify strong skills at target role depth.
            </p>
          ) : (
            <div className="space-y-2.5">
              {strongRows.map((row) => (
                <div
                  key={row.target.key}
                  className="p-3 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/50 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-semibold text-slate-900 dark:text-white truncate">
                    {row.target.label}
                  </span>
                  <span className="font-mono font-bold text-teal-800 dark:text-teal-300 shrink-0">
                    L{row.assessedRecord?.assessedLevel}/10
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Needs Improvement */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Needs Improvement ({needsImprovementRows.length})</span>
            </h3>
          </div>
          {needsImprovementRows.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              No evaluated skills currently fall below the target level.
            </p>
          ) : (
            <div className="space-y-2.5">
              {needsImprovementRows.map((row) => (
                <div
                  key={row.target.key}
                  className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {row.target.label}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      Target L{row.expectedLevel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSkillKey(row.target.key)}
                    className="font-mono font-bold text-amber-800 dark:text-amber-300 hover:underline shrink-0 cursor-pointer"
                  >
                    L{row.assessedRecord?.assessedLevel} → Re-evaluate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Missing & Not Assessed */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>
                Missing &amp; Not Assessed ({missingRows.length + notAssessedRows.length})
              </span>
            </h3>
          </div>
          {missingRows.length + notAssessedRows.length === 0 ? (
            <p className="text-xs text-teal-700 dark:text-teal-400 font-medium">
              All target skills have completed practical evaluations.
            </p>
          ) : (
            <div className="space-y-2.5">
              {[...missingRows, ...notAssessedRows].slice(0, 6).map((row) => (
                <div
                  key={row.target.key}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {row.target.label}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {row.bucket === "missing" ? "Missing from profile" : "Not assessed"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSkillKey(row.target.key)}
                    className="font-semibold text-teal-700 dark:text-teal-400 hover:underline shrink-0 cursor-pointer"
                  >
                    Evaluate →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detailed Evidence & Evaluation Methodology Table (Matches Job Match Report Table) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white">
            Skill Evidence &amp; Verification Matrix ({rows.length})
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Practical scores are never fabricated from self-reported resume claims</span>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 font-semibold text-xs">
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-4">Skill</th>
                <th className="py-3 px-4">Self-Reported Claim</th>
                <th className="py-3 px-4">Portfolio Evidence</th>
                <th className="py-3 px-4">Verified Practical Result</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => {
                const cat = getRadixCategoryMeta(row.target.category);
                return (
                  <tr
                    key={row.target.key}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <span
                        style={{ backgroundColor: cat.bgLight, color: cat.color }}
                        className="text-xs font-bold px-2 py-0.5 rounded font-mono"
                      >
                        {cat.code}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {row.target.label}
                      <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        Expected: L{row.expectedLevel}/10
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {row.selfReportedLevel !== null
                        ? `Self L${row.selfReportedLevel}/10`
                        : "Not in profile"}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                      {row.portfolioEvidence.length > 0 ? (
                        <span className="truncate block">
                          {row.portfolioEvidence[0].kind}: {row.portfolioEvidence[0].title}
                        </span>
                      ) : row.assessedRecord?.evidenceNote ? (
                        <span className="truncate block">{row.assessedRecord.evidenceNote}</span>
                      ) : (
                        <span className="text-slate-400">No linked portfolio evidence</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {row.assessedRecord ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                            row.bucket === "strong"
                              ? "bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300"
                              : "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          L{row.assessedRecord.assessedLevel}/10 ·{" "}
                          {row.assessedRecord.correctCount}/
                          {row.assessedRecord.totalQuestions} checks
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          Not assessed
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedSkillKey(row.target.key)}
                        className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                      >
                        {row.assessedRecord ? "Re-evaluate" : "Start Evaluation"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
