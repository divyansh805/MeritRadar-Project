import React, { useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  FolderArchive,
  Target,
  FileText,
  ShieldCheck,
  UserCheck,
  Trash2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Printer,
  Clock,
  GraduationCap,
  Code2,
  FolderGit2,
  Briefcase
} from "lucide-react";
import { useCandidate } from "@/src/context/CandidateContext";
import {
  SavedSkillMatchReport,
  SavedTalentAssessmentReport,
  getRadixCategoryMeta
} from "@/src/types/talentMatch";
import { PageTransition, ExpandCollapse } from "@/src/components/ui/MotionPrimitives";
import { ScrollProgress } from "@/components/motion-primitives/scroll-progress";
import { PriorityBadge, MatchStatusBadge } from "@/src/components/ui/SkillBadge";
import { toast } from "sonner";

type ReportTab = "all" | "matches" | "jds" | "assessments" | "profile";

function formatReportDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return iso;
  }
}

export const Reports: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as ReportTab) || "all";
  const [activeTab, setActiveTab] = useState<ReportTab>(
    ["all", "matches", "jds", "assessments", "profile"].includes(initialTab)
      ? initialTab
      : "all"
  );

  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [expandedAssessmentId, setExpandedAssessmentId] = useState<string | null>(null);

  const {
    candidate,
    profileCompleteness,
    savedJds,
    setActiveJd,
    removeSavedJd,
    matchReports,
    deleteMatchReport,
    assessmentReports,
    deleteAssessmentReport,
    jobReadinessReports
  } = useCandidate();

  const handleTabChange = (tab: ReportTab) => {
    setActiveTab(tab);
    setSearchParams(tab === "all" ? {} : { tab }, { replace: true });
  };

  const totalAssessmentsCount = assessmentReports.length + jobReadinessReports.length;
  const totalItemsCount =
    matchReports.length + savedJds.length + totalAssessmentsCount;

  const hasProfile = Boolean(
    candidate.fullName.trim() ||
      candidate.skills.length > 0 ||
      candidate.education.length > 0
  );

  const groupedSkills = useMemo(() => {
    const map = new Map<string, number>();
    candidate.skills.forEach((s) => {
      map.set(s.category, (map.get(s.category) || 0) + 1);
    });
    return Array.from(map.entries());
  }, [candidate.skills]);

  const renderMatchCard = (report: SavedSkillMatchReport) => {
    const isExpanded = expandedMatchId === report.id;
    const score = report.result.overallMatchPercentage;

    return (
      <div
        key={report.id}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800">
                Skill Match Snapshot
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3" />
                {formatReportDate(report.createdAt)}
              </span>
            </div>
            <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white truncate">
              {report.jobTitle} — {report.companyName}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Profile snapshot: {report.profileSnapshot.fullName} ({report.profileSnapshot.skillCount} skills
              {report.profileSnapshot.educationLabel
                ? `, ${report.profileSnapshot.educationLabel}`
                : ""}
              ) · Saved snapshot
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right tabular-nums">
              <div className="text-2xl font-bold text-slate-900 dark:text-white font-heading">
                {score !== null ? `${score}%` : "N/A"}
              </div>
              <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                {report.result.matchTier}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExpandedMatchId(isExpanded ? null : report.id)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{isExpanded ? "Hide" : "Details"}</span>
              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                deleteMatchReport(report.id);
                toast.info("Match report removed from archive.");
              }}
              className="p-2 rounded-xl text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
              aria-label="Delete saved match report"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <ExpandCollapse open={isExpanded}>
          <div className="px-5 pb-5 pt-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400 text-[11px]">Must-Have Matched</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {report.result.requiredMatchedCount}/{report.result.totalRequiredCount}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400 text-[11px]">Preferred Matched</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {report.result.preferredMatchedCount}/{report.result.totalPreferredCount}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400 text-[11px]">Skills to Improve</div>
                <div className="font-bold text-amber-700 dark:text-amber-400 mt-0.5 tabular-nums">
                  {report.result.missingSkills.length}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400 text-[11px]">Bonus Skills</div>
                <div className="font-bold text-teal-700 dark:text-teal-400 mt-0.5 tabular-nums">
                  {report.result.surplusSkills.length}
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    <th className="py-2.5 px-3">Requirement</th>
                    <th className="py-2.5 px-3">Priority</th>
                    <th className="py-2.5 px-3">Level</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.result.matchedSkills.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                        {item.skillName}
                      </td>
                      <td className="py-2.5 px-3">
                        <PriorityBadge importance={item.importance === "required" ? "required" : "preferred"} compact />
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-slate-600 dark:text-slate-400">
                        L{item.candidateLevel} / L{item.jdRequiredLevel}
                      </td>
                      <td className="py-2.5 px-3">
                        <MatchStatusBadge status={item.matchStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Snapshot</span>
              </button>
            </div>
          </div>
        </ExpandCollapse>
      </div>
    );
  };

  const renderAssessmentCard = (report: SavedTalentAssessmentReport) => {
    const isExpanded = expandedAssessmentId === report.id;
    return (
      <div
        key={report.id}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800">
                {report.mode === "active-jd" ? "Job Benchmark" : "12-Skill Company Bar"}
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3" />
                {formatReportDate(report.createdAt)}
              </span>
            </div>
            <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white truncate">
              {report.targetLabel}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {report.result.strengths.length} strengths · {report.result.gaps.length} skill gaps
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right tabular-nums">
              <div className="text-xl font-bold text-slate-900 dark:text-white font-heading">
                {report.result.overallReadinessScore}/100
              </div>
              <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                {report.result.readinessTier}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExpandedAssessmentId(isExpanded ? null : report.id)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{isExpanded ? "Hide" : "Gaps"}</span>
              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                deleteAssessmentReport(report.id);
                toast.info("Assessment report removed.");
              }}
              className="p-2 rounded-xl text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
              aria-label="Delete assessment report"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <ExpandCollapse open={isExpanded}>
          <div className="px-5 pb-5 pt-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
            {report.result.gaps.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                All benchmarked competencies satisfied in this assessment snapshot.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {report.result.gaps.map((g) => (
                  <div
                    key={g.category}
                    className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">{g.categoryName}</span>
                    <span className="text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                      L{g.candidateLevel} / L{g.companyRequiredLevel} (-{g.gap})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ExpandCollapse>
      </div>
    );
  };

  return (
    <PageTransition className="space-y-6 pb-16">
      <ScrollProgress className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-gradient-to-r from-teal-700 via-teal-500 to-blue-600 no-print" />

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div>
          <div className="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-1">
            Saved History &amp; Snapshots
          </div>
          <h1 className="font-heading text-[26px] sm:text-[30px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            Reports &amp; Saved Analyses
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl leading-relaxed">
            Every saved Skill Match report keeps an exact snapshot of your profile and the job requirements at the time you generated it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/candidate/jd"
            className="h-10 px-4 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center transition-colors"
          >
            Analyse New Job
          </Link>
          <Link
            to="/candidate/match"
            className="h-10 px-4 text-xs sm:text-sm font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <span>New Skill Match</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Skill Match Reports
          </div>
          <div className="text-3xl font-bold text-slate-900 dark:text-white font-heading mt-1.5 tabular-nums">
            {matchReports.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Analysed Jobs
          </div>
          <div className="text-3xl font-bold text-slate-900 dark:text-white font-heading mt-1.5 tabular-nums">
            {savedJds.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Skills Assessments
          </div>
          <div className="text-3xl font-bold text-slate-900 dark:text-white font-heading mt-1.5 tabular-nums">
            {totalAssessmentsCount}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Profile Completeness
          </div>
          <div className="text-3xl font-bold text-teal-700 dark:text-teal-400 font-heading mt-1.5 tabular-nums">
            {profileCompleteness}%
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {(
          [
            { id: "all", label: `All (${totalItemsCount})` },
            { id: "matches", label: `Skill Matching (${matchReports.length})` },
            { id: "jds", label: `Job Intelligence (${savedJds.length})` },
            { id: "assessments", label: `Skills Assessments (${totalAssessmentsCount})` },
            { id: "profile", label: "Profile Snapshot" }
          ] as Array<{ id: ReportTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleTabChange(tab.id)}
            aria-pressed={activeTab === tab.id}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "bg-teal-700 dark:bg-teal-600 text-white shadow-2xs"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Skill Match Snapshots Section */}
      {(activeTab === "all" || activeTab === "matches") && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>Saved Skill Match Reports</span>
            </h2>
          </div>

          {matchReports.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2.5">
              <FolderArchive className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
              <div className="text-base font-semibold text-slate-800 dark:text-white">
                No Skill Match Reports Saved Yet
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Open Skill Matching and click &ldquo;Save Match Report&rdquo; to store a permanent snapshot of your fit score.
              </p>
              <Link
                to="/candidate/match"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold mt-1"
              >
                <span>Open Skill Matching</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">{matchReports.map(renderMatchCard)}</div>
          )}
        </section>
      )}

      {/* Analysed Job Descriptions Section */}
      {(activeTab === "all" || activeTab === "jds") && (
        <section className="space-y-3">
          <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Saved Job Intelligence Reports</span>
          </h2>

          {savedJds.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">No job descriptions analysed yet.</p>
              <Link
                to="/candidate/jd"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                <span>Analyse a Job Description</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedJds.map((jd) => (
                <div
                  key={jd.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                        {jd.companyName}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                        {formatReportDate(jd.analyzedAt)}
                      </span>
                    </div>
                    <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                      {jd.jobTitle}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {jd.extractedRoleSummary || jd.rawDescription.slice(0, 140)}
                    </p>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                      <span>{jd.skills.length} skills extracted</span>
                      {jd.location && <span>· {jd.location}</span>}
                      {jd.experienceLevel && <span>· {jd.experienceLevel}</span>}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveJd(jd);
                          navigate("/candidate/jd");
                        }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        Open Report
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveJd(jd);
                          navigate("/candidate/match");
                        }}
                        className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Run Match
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeSavedJd(jd.id);
                        toast.info(`Removed ${jd.jobTitle}.`);
                      }}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                      aria-label={`Delete ${jd.jobTitle}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Skills Assessments & Job Readiness Reports Section */}
      {(activeTab === "all" || activeTab === "assessments") && (
        <section className="space-y-3">
          <h2 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>Saved Skills Assessments</span>
          </h2>

          {totalAssessmentsCount === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No skills assessments saved yet. Complete a practical skills check or save a benchmark from Skills Assessment to track readiness over time.
              </p>
              <Link
                to="/candidate/skills-assessment"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <span>Open Skills Assessment</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {jobReadinessReports.map((jr) => (
                <div
                  key={jr.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800">
                        Job Readiness Report
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {formatReportDate(jr.generatedAt)}
                      </span>
                    </div>
                    <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white truncate">
                      {jr.jobTitle} — {jr.companyName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {jr.strengths.length} strengths · {jr.gaps.length} gaps · {jr.newlyAssessedCount} newly verified
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right tabular-nums">
                      <div className="text-xl font-bold text-slate-900 dark:text-white font-heading">
                        {jr.overallReadinessScore}%
                      </div>
                      <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                        {jr.readinessTier}
                      </div>
                    </div>
                    <Link
                      to={`/candidate/skills-assessment?mode=jd&jdId=${encodeURIComponent(jr.jdId)}`}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))}
              {assessmentReports.map(renderAssessmentCard)}
            </div>
          )}
        </section>
      )}

      {/* Profile Snapshot Section */}
      {(activeTab === "all" || activeTab === "profile") && (
        <section className="space-y-3">
          <h2 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Active Student Profile Snapshot</span>
          </h2>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            {!hasProfile ? (
              <div className="text-center py-4 space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No structured student profile created yet.
                </p>
                <Link
                  to="/candidate/profile-builder"
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors"
                >
                  <span>Build My Profile</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                      {candidate.fullName || "Unnamed Student"}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {[candidate.email, candidate.location].filter(Boolean).join(" · ") ||
                        "No contact metadata added"}
                    </p>
                  </div>
                  <Link
                    to="/candidate/profile-builder"
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <span>Edit Profile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                      <Code2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Skills</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {candidate.skills.length}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                      <GraduationCap className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Education</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {candidate.education.length}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                      <FolderGit2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>Projects</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {candidate.projects.length}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                      <Briefcase className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                      <span>Experience</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {candidate.internships.length}
                    </div>
                  </div>
                </div>

                {groupedSkills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {groupedSkills.map(([cat, count]) => {
                      const meta = getRadixCategoryMeta(cat as any);
                      return (
                        <span
                          key={cat}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 tabular-nums"
                        >
                          {meta.shortLabel}: {count}
                        </span>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </PageTransition>
  );
};
