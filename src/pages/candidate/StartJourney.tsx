import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  UserPlus,
  ArrowRight,
  CheckCircle2,
  Radar,
  FileCheck2,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { useCandidate } from "@/src/context/CandidateContext";
import { PageTransition } from "@/src/components/ui/MotionPrimitives";
import { SelectableWorkspaceCard } from "@/src/components/ui/SelectableWorkspaceCard";

export const StartJourney: React.FC = () => {
  const navigate = useNavigate();
  const { candidate, savedJds, activeJd, isDemoMode } = useCandidate();
  const [selectedOption, setSelectedOption] = useState<"jd" | "profile">("jd");

  const hasProfile = Boolean(
    candidate.fullName.trim() ||
      candidate.skills.length > 0 ||
      candidate.education.length > 0
  );

  return (
    <PageTransition className="max-w-5xl mx-auto py-8 sm:py-12 space-y-9">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 text-xs font-semibold text-teal-800 dark:text-teal-300">
          Student Workspace
        </div>
        <h1 className="font-heading text-[28px] sm:text-[34px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
          Choose how you want to start
        </h1>
        <p className="text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
          Select a starting path below. You can switch freely between Job Description analysis and your Profile Builder anytime.
        </p>
      </div>

      {/* Live Demo Quick-Jump Strip when Demo Mode is active */}
      {isDemoMode && (
        <div className="bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/70 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Demo Walkthrough · Aarav Sharma</span>
            </div>
            <p className="text-[14px] text-slate-700 dark:text-slate-300">
              Sample profile ({candidate.skills.length} skills), sample resume, and {savedJds.length} sample JDs are loaded. Jump straight into any workspace:
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/candidate/jd")}
              className="h-9 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>JD Analysis</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/candidate/jd?view=radar")}
              className="h-9 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Radar className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
              <span>Opportunity Radar</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/candidate/profile-builder")}
              className="h-9 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Profile &amp; Resume</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/candidate/skills-assessment")}
              className="h-9 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Skills Assessment</span>
            </button>
          </div>
        </div>
      )}

      {/* Strictly Two Student Options with Layered Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Option 1: Job Description */}
        <SelectableWorkspaceCard
          selected={selectedOption === "jd"}
          onClick={() => setSelectedOption("jd")}
          backingLayoutId="start-journey-selection"
          accent="teal"
          asButton={false}
          className="p-7 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                  selectedOption === "jd"
                    ? "bg-teal-700 border-teal-700 text-white"
                    : "bg-blue-50 dark:bg-blue-950/60 border-blue-100 dark:border-blue-900 text-blue-600 dark:text-blue-400"
                }`}
              >
                <FileText className="w-5 h-5" />
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  selectedOption === "jd"
                    ? "text-teal-700 dark:text-teal-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {selectedOption === "jd" && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Option 1 · Discovery</span>
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Job Description
              </h2>
              <p className="text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Paste or upload a complete job description to extract role requirements and scan 150 company benchmarks for Direct Matches, Hidden Opportunities, and Almost Eligible roles.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 font-medium">
                <Radar className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                Opportunity Unlock Radar
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 font-medium">
                {savedJds.length > 0
                  ? `${savedJds.length} saved JD${savedJds.length === 1 ? "" : "s"}`
                  : "Instant skill extraction"}
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeJd
                ? `Active analysis: ${activeJd.jobTitle} (${activeJd.companyName})`
                : "No job description analysed yet"}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate("/candidate/jd");
              }}
              className={`w-full h-11 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                selectedOption === "jd"
                  ? "bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white"
                  : "bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white"
              }`}
            >
              <span>Open Job Description</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </SelectableWorkspaceCard>

        {/* Option 2: Profile Builder */}
        <SelectableWorkspaceCard
          selected={selectedOption === "profile"}
          onClick={() => setSelectedOption("profile")}
          backingLayoutId="start-journey-selection"
          accent="teal"
          asButton={false}
          className="p-7 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                  selectedOption === "profile"
                    ? "bg-teal-700 border-teal-700 text-white"
                    : "bg-teal-50 dark:bg-teal-950/60 border-teal-100 dark:border-teal-900 text-teal-700 dark:text-teal-400"
                }`}
              >
                <UserPlus className="w-5 h-5" />
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  selectedOption === "profile"
                    ? "text-teal-700 dark:text-teal-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {selectedOption === "profile" && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Option 2 · Readiness</span>
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Profile Builder
              </h2>
              <p className="text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Upload a resume or complete our 6-step guided builder, then run Resume Intelligence for a 7-dimension quality audit and honest JD suitability scoring.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 font-medium">
                <FileCheck2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                7-Dimension Resume Audit
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 font-medium">
                6-Step Guided Profile
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {hasProfile
                ? `Active profile: ${candidate.fullName || "Draft"} · ${candidate.skills.length} skills`
                : "Build your profile or upload a resume"}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate("/candidate/profile-builder");
              }}
              className={`w-full h-11 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                selectedOption === "profile"
                  ? "bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white"
                  : "bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white"
              }`}
            >
              <span>Open Profile Builder</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </SelectableWorkspaceCard>
      </div>
    </PageTransition>
  );
};
