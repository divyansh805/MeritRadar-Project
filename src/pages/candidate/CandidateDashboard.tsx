import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileText,
  UserPlus,
  ArrowRight,
  Radar,
  FileCheck2,
  ShieldCheck,
  Target,
  FolderArchive,
  Sparkles,
  CheckCircle2,
  Clock,
  ExternalLink
} from "lucide-react";
import { useCandidate } from "@/src/context/CandidateContext";
import { useAuth } from "@/src/context/AuthContext";
import { getRadixCategoryMeta, levelToBloomTaxonomy } from "@/src/types/talentMatch";
import { PageTransition, AnimatedBarFill } from "@/src/components/ui/MotionPrimitives";
import { SelectableWorkspaceCard } from "@/src/components/ui/SelectableWorkspaceCard";

export const CandidateDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    candidate,
    profileCompleteness,
    activeJd,
    savedJds,
    matchReports,
    assessmentReports
  } = useCandidate();

  const hasProfile = Boolean(
    candidate.fullName.trim() ||
      candidate.skills.length > 0 ||
      candidate.education.length > 0
  );

  const [selectedWorkspace, setSelectedWorkspace] = useState<"jd" | "profile">(() =>
    hasProfile && !activeJd ? "profile" : "jd"
  );

  const latestMatch = matchReports[0] || null;
  const latestAssessment = assessmentReports[0] || null;

  const suggestedNextAction = useMemo(() => {
    if (!activeJd) {
      return {
        title: "Analyse your first target job description",
        description:
          "Paste or upload a real job description to extract skills and uncover aligned companies across 150 benchmarks.",
        ctaLabel: "Open Job Intelligence",
        to: "/candidate/jd"
      };
    }
    if (candidate.skills.length === 0) {
      return {
        title: "Add your skills or upload your resume",
        description: `You have an active analysis for ${activeJd.jobTitle}. Add your profile details next to measure exact match gaps.`,
        ctaLabel: "Open Profile Builder",
        to: "/candidate/profile-builder"
      };
    }
    if (!latestMatch) {
      return {
        title: `Compare your profile against ${activeJd.jobTitle}`,
        description:
          "Both your profile and active JD are ready. Inspect skill alignment, weighted gap scores, and improvement focus.",
        ctaLabel: "Run Skill Matching",
        to: "/candidate/match"
      };
    }
    return {
      title: "Benchmark your resume against target roles",
      description:
        "Run a 7-dimension Resume Intelligence audit or scan Opportunity Radar for cross-sector company matches.",
      ctaLabel: "Open Resume Intelligence",
      to: "/candidate/profile-builder?mode=testing"
    };
  }, [activeJd, candidate.skills.length, latestMatch]);

  return (
    <PageTransition className="space-y-8 pb-14">
      {/* Clean Welcome Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-slate-900 dark:bg-teal-600 text-white font-bold text-lg flex items-center justify-center shrink-0 font-heading">
              {(candidate.fullName || (hasProfile && user?.fullName) || "S").charAt(0).toUpperCase()}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                Career Intelligence Workspace
              </div>
              <h1 className="font-heading text-[26px] sm:text-[30px] font-bold text-slate-900 dark:text-white tracking-tight truncate leading-tight">
                {candidate.fullName || (hasProfile && user?.fullName) || "Student Profile"}
              </h1>
              <p className="text-[15px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {candidate.summaryHeadline ||
                  (hasProfile
                    ? "Decode job descriptions, discover matching companies, and build a verified career profile."
                    : "Complete your profile to unlock personalized opportunities")}
              </p>
              {(candidate.email || candidate.location || candidate.githubUrl || candidate.linkedinUrl) && (
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  {candidate.email && <span>{candidate.email}</span>}
                  {candidate.location && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{candidate.location}</span>
                    </>
                  )}
                  {candidate.githubUrl && (
                    <>
                      <span aria-hidden="true">·</span>
                      <a
                        href={candidate.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  )}
                  {candidate.linkedinUrl && (
                    <>
                      <span aria-hidden="true">·</span>
                      <a
                        href={candidate.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1"
                      >
                        <span>LinkedIn</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/candidate/jd?view=radar"
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
            >
              <Radar className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span>Opportunity Radar</span>
            </Link>
            <Link
              to="/candidate/jd"
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>Analyse Job Description</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Primary Workspace Cards — 2 Prominent SURAKSHA Layered Cards */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-0.5">
          <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
            Core Student Workspaces
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select a workspace to preview status or open directly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <SelectableWorkspaceCard
            selected={selectedWorkspace === "jd"}
            onClick={() => setSelectedWorkspace("jd")}
            backingLayoutId="overview-workspace-selection"
            accent="teal"
            asButton={false}
            className="p-6 sm:p-7 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                    selectedWorkspace === "jd"
                      ? "bg-teal-600 border-teal-600 text-white"
                      : "bg-blue-50 dark:bg-blue-950/60 border-blue-100 dark:border-blue-900 text-blue-600 dark:text-blue-400"
                  }`}
                >
                  <FileText className="w-5 h-5" />
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    selectedWorkspace === "jd"
                      ? "text-teal-700 dark:text-teal-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {selectedWorkspace === "jd" && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>Job Discovery</span>
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
                  Job Description
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Extract role requirements, technical skills, and eligibility criteria, then scan 150 company profiles on Opportunity Unlock Radar.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-4 py-3 text-xs space-y-1">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {activeJd
                    ? `${activeJd.jobTitle} · ${activeJd.companyName}`
                    : "No active job description yet"}
                </div>
                <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeJd
                    ? `${activeJd.skills.length} skills extracted · ${savedJds.length} saved JD${savedJds.length === 1 ? "" : "s"}`
                    : "Paste text or upload PDF / DOCX / TXT"}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/candidate/jd");
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Open Job Intelligence</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/candidate/jd?view=radar");
                }}
                className="py-2.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Radar className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                <span>Radar</span>
              </button>
            </div>
          </SelectableWorkspaceCard>

          <SelectableWorkspaceCard
            selected={selectedWorkspace === "profile"}
            onClick={() => setSelectedWorkspace("profile")}
            backingLayoutId="overview-workspace-selection"
            accent="teal"
            asButton={false}
            className="p-6 sm:p-7 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                    selectedWorkspace === "profile"
                      ? "bg-teal-600 border-teal-600 text-white"
                      : "bg-teal-50 dark:bg-teal-950/60 border-teal-100 dark:border-teal-900 text-teal-700 dark:text-teal-400"
                  }`}
                >
                  <UserPlus className="w-5 h-5" />
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    selectedWorkspace === "profile"
                      ? "text-teal-700 dark:text-teal-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {selectedWorkspace === "profile" && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>Profile &amp; Audit</span>
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
                  Profile Builder
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Upload a resume or complete your 6-step profile, then run 7-dimension Resume Intelligence and JD suitability benchmarking.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-4 py-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {hasProfile
                      ? `${candidate.skills.length} skills · ${candidate.projects?.length || 0} projects`
                      : "Profile not started yet"}
                  </span>
                  <span className="font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                    {profileCompleteness}%
                  </span>
                </div>
                <AnimatedBarFill
                  percent={profileCompleteness}
                  heightClass="h-1.5"
                  trackClassName="bg-slate-200 dark:bg-slate-700"
                  className="bg-teal-700 dark:bg-teal-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/candidate/profile-builder");
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{hasProfile ? "Manage Profile" : "Open Profile Builder"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/candidate/profile-builder?mode=testing");
                }}
                className="py-2.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>Resume Audit</span>
              </button>
            </div>
          </SelectableWorkspaceCard>
        </div>
      </div>

      {/* Compact Progress Summary (Real User State Only) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Profile Completion</span>
            <span className="text-teal-700 dark:text-teal-400 tabular-nums">{profileCompleteness}%</span>
          </div>
          <AnimatedBarFill
            percent={profileCompleteness}
            heightClass="h-2"
            trackClassName="bg-slate-100 dark:bg-slate-800"
            className="bg-teal-700 dark:bg-teal-500"
          />
          <p className="text-[13px] text-slate-600 dark:text-slate-400">
            {hasProfile
              ? `${candidate.education.length} education · ${candidate.internships.length} experience · ${candidate.skills.length} skills`
              : "Complete your profile to unlock personalized opportunities"}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Latest JD Analysis
          </div>
          {activeJd ? (
            <>
              <div className="text-[15px] font-bold text-slate-900 dark:text-white truncate">
                {activeJd.jobTitle}
              </div>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                {activeJd.companyName} · {activeJd.skills.length} requirements mapped
              </p>
              <Link
                to="/candidate/jd?view=intelligence"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline pt-1"
              >
                <span>Inspect Report</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </>
          ) : (
            <p className="text-[13px] text-slate-500 dark:text-slate-400 pt-1">
              No job description analysed yet. Paste or upload one in Job Intelligence.
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Recent Activity
            </span>
            <Clock className="w-3.5 h-3.5 text-slate-400" />
          </div>
          {latestMatch ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-bold text-slate-900 dark:text-white truncate">
                  {latestMatch.jobTitle}
                </span>
                <span className="text-sm font-bold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
                  {latestMatch.result.overallMatchPercentage ?? "—"}%
                </span>
              </div>
              <p className="text-[13px] text-slate-500 dark:text-slate-400 truncate">
                {latestMatch.companyName} · {matchReports.length} saved match{matchReports.length === 1 ? "" : "es"}
              </p>
              <Link
                to="/candidate/reports"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline pt-1"
              >
                <span>Open Reports Archive</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </>
          ) : latestAssessment ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-bold text-slate-900 dark:text-white truncate">
                  {latestAssessment.targetLabel}
                </span>
                <span className="text-sm font-bold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
                  {latestAssessment.result.overallReadinessScore}/100
                </span>
              </div>
              <p className="text-[13px] text-slate-500 dark:text-slate-400">
                Skills Assessment snapshot saved
              </p>
            </>
          ) : (
            <p className="text-[13px] text-slate-500 dark:text-slate-400 pt-1">
              Your saved Skill Matches and Skills Assessments will appear here once generated.
            </p>
          )}
        </div>
      </div>

      {/* Suggested Next Action & Secondary Tool Strip */}
      <div className="bg-slate-900 dark:bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Suggested Next Action</span>
          </div>
          <h2 className="font-heading text-lg sm:text-xl font-bold tracking-tight">
            {suggestedNextAction.title}
          </h2>
          <p className="text-[14px] text-slate-300 max-w-2xl leading-relaxed">
            {suggestedNextAction.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to={suggestedNextAction.to}
            className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <span>{suggestedNextAction.ctaLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/candidate/match"
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Target className="w-3.5 h-3.5 text-blue-300" />
            <span>Skill Matching</span>
          </Link>
          <Link
            to="/candidate/skills-assessment"
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
            <span>Skills Assessment</span>
          </Link>
          <Link
            to="/candidate/reports"
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <FolderArchive className="w-3.5 h-3.5 text-slate-300" />
            <span>Reports</span>
          </Link>
        </div>
      </div>

      {/* Concise Top Skills Preview when Profile Has Skills */}
      {candidate.skills.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Captured Skills ({candidate.skills.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Top technical &amp; core competencies in your active profile.
              </p>
            </div>
            <Link
              to="/candidate/profile-builder"
              className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1"
            >
              <span>Edit Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {candidate.skills.slice(0, 6).map((skill) => {
              const meta = getRadixCategoryMeta(skill.category);
              const bloom = levelToBloomTaxonomy(skill.proficiencyLevel);

              return (
                <div
                  key={skill.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">{meta.code}</span>
                    <span className="font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                      L{skill.proficiencyLevel} · {bloom.code}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                    {skill.skillName}
                  </div>
                  {skill.evidence && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {skill.evidence}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </PageTransition>
  );
};
