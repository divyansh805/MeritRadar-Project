import React, { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  ArrowRight,
  UserPlus,
  Sparkles
} from "lucide-react";
import {
  CandidateProfile,
  JobDescriptionSkillResult,
  JobReadinessReport,
  SkillAssessmentRecord
} from "@/src/types/talentMatch";
import { analyzeJdSkillReadiness } from "@/src/lib/skillAssessmentQuestions";
import { JobReadinessCategoryGrid } from "@/src/components/ui/WorkspacePrimitives";

interface AssessJobReadinessCardProps {
  activeJd: JobDescriptionSkillResult;
  candidate: CandidateProfile;
  assessedSkills: SkillAssessmentRecord[];
  latestReport?: JobReadinessReport;
}

export const AssessJobReadinessCard: React.FC<AssessJobReadinessCardProps> = ({
  activeJd,
  candidate,
  assessedSkills,
  latestReport
}) => {
  const navigate = useNavigate();

  const breakdown = useMemo(
    () => analyzeJdSkillReadiness(candidate, activeJd, assessedSkills),
    [candidate, activeJd, assessedSkills]
  );

  const handleTakeJdAssessment = () => {
    navigate(`/candidate/skills-assessment?mode=jd&jdId=${encodeURIComponent(activeJd.id)}`);
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 space-y-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-teal-700 dark:text-teal-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Job vs. Profile Skill Readiness</span>
          </div>
          <h2 className="font-heading text-[20px] sm:text-[22px] font-bold text-slate-900 dark:text-white tracking-tight">
            Assess Your Job Readiness
          </h2>
          <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Compares <strong className="text-slate-900 dark:text-white">{activeJd.jobTitle}</strong> requirements against your profile and verified assessments, automatically reusing any skills you&apos;ve already validated.
          </p>
        </div>

        {breakdown.hasProfileSkills && activeJd.skills.length > 0 && (
          <button
            type="button"
            onClick={handleTakeJdAssessment}
            className="h-11 px-5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Take Job-Specific Skills Assessment</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {!breakdown.hasProfileSkills ? (
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[15px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>Upload your resume or build your profile first</span>
            </div>
            <p className="text-[14px] text-slate-600 dark:text-slate-300 max-w-xl">
              Your profile has no skills recorded yet. Upload a resume or add your skills in Profile Builder so we can check which requirements you already cover.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/candidate/profile-builder?mode=upload"
              className="h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              <span>Upload Resume</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/candidate/profile-builder?mode=manual"
              className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-[13px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center"
            >
              Build Profile
            </Link>
          </div>
        </div>
      ) : activeJd.skills.length === 0 ? (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-[14px] text-slate-600 dark:text-slate-300">
          Add at least one skill requirement to this job description above to evaluate job readiness.
        </div>
      ) : (
        <>
          <JobReadinessCategoryGrid
            presentInProfile={breakdown.presentInProfile}
            needsImprovement={breakdown.needsImprovement}
            missingSkills={breakdown.missingSkills}
            needsAssessment={breakdown.needsAssessment}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-[13px] text-slate-600 dark:text-slate-300">
            <div>
              {breakdown.reusedAssessedCount > 0 ? (
                <span>
                  <strong className="text-teal-700 dark:text-teal-400 tabular-nums">
                    {breakdown.reusedAssessedCount}
                  </strong>{" "}
                  previously verified skill{breakdown.reusedAssessedCount === 1 ? "" : "s"} will be reused automatically in your Job Readiness Report.
                </span>
              ) : (
                <span>
                  Complete a focused practical check across these job skills to verify proficiency beyond self-reported mentions.
                </span>
              )}
            </div>

            {latestReport && latestReport.jdId === activeJd.id && (
              <button
                type="button"
                onClick={handleTakeJdAssessment}
                className="text-[13px] font-semibold text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0 tabular-nums"
              >
                <span>
                  Latest Job Readiness Score: {latestReport.overallReadinessScore}% ({latestReport.readinessTier}) →
                </span>
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
};
