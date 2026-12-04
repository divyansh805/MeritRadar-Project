import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  FileText,
  Radar,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Building2,
  ShieldCheck,
  FileCheck2
} from "lucide-react";
import { useCompanyRadarDataset } from "@/src/lib/companyApi";
import {
  SAMPLE_JOB_DESCRIPTIONS,
  extractJdSkillsFromText
} from "@/src/lib/candidateApi";
import { classifyOpportunityUnlockRadar } from "@/src/lib/opportunityRadar";
import { ScrollReveal } from "@/src/components/ui/MotionPrimitives";
import {
  AnimatedSegmentedTabs,
  HoverTiltPanel,
  InViewShowcaseReveal
} from "@/src/components/landing/SurakshaMotionPrimitives";
import type { OpportunityRadarCategory } from "@/src/types/talentMatch";

interface WorkflowModuleNode {
  id: string;
  title: string;
  description: string;
  stepTag: string;
  icon: React.ComponentType<{ className?: string }>;
  borderClass: string;
  iconBgClass: string;
  iconColorClass: string;
  tagBorderClass: string;
  tagTextClass: string;
  connectorColor: string;
  dotColor: string;
}

const WORKFLOW_MODULES: WorkflowModuleNode[] = [
  {
    id: "company-role",
    title: "Company & Role Intelligence",
    description: "Maps extracted role skills against 150 company competency benchmarks.",
    stepTag: "Step 3 · Benchmarks",
    icon: Building2,
    borderClass: "border-teal-500/45 hover:border-teal-400",
    iconBgClass: "bg-teal-500/15 border-teal-400/35",
    iconColorClass: "text-teal-300",
    tagBorderClass: "border-teal-500/40 bg-teal-950/50",
    tagTextClass: "text-teal-300",
    connectorColor: "border-teal-400/60",
    dotColor: "bg-teal-400"
  },
  {
    id: "profile-matching",
    title: "Profile Matching",
    description: "Compares resume evidence and project depth against target expectations.",
    stepTag: "Step 4 · Fit Score",
    icon: UserCheck,
    borderClass: "border-blue-500/45 hover:border-blue-400",
    iconBgClass: "bg-blue-500/15 border-blue-400/35",
    iconColorClass: "text-blue-300",
    tagBorderClass: "border-blue-500/40 bg-blue-950/50",
    tagTextClass: "text-blue-300",
    connectorColor: "border-blue-400/60",
    dotColor: "bg-blue-400"
  },
  {
    id: "missing-skills",
    title: "Missing Skills",
    description: "Pinpoints unverified competencies and skill depth gaps honestly.",
    stepTag: "Step 5 · Gap Check",
    icon: AlertCircle,
    borderClass: "border-amber-500/45 hover:border-amber-400",
    iconBgClass: "bg-amber-500/15 border-amber-400/35",
    iconColorClass: "text-amber-300",
    tagBorderClass: "border-amber-500/40 bg-amber-950/50",
    tagTextClass: "text-amber-300",
    connectorColor: "border-amber-400/60",
    dotColor: "bg-amber-400"
  },
  {
    id: "resume-improvements",
    title: "Resume Improvements",
    description: "Guides concrete bullet & skill updates grounded in your real work.",
    stepTag: "Step 6 · Action Edits",
    icon: FileCheck2,
    borderClass: "border-emerald-500/45 hover:border-emerald-400",
    iconBgClass: "bg-emerald-500/15 border-emerald-400/35",
    iconColorClass: "text-emerald-300",
    tagBorderClass: "border-emerald-500/40 bg-emerald-950/50",
    tagTextClass: "text-emerald-300",
    connectorColor: "border-emerald-400/60",
    dotColor: "bg-emerald-400"
  }
];

/* -------------------------------------------------------------------------- */
/* Combined Feature Section: MeritRadar Connected Workflow Showcase           */
/* -------------------------------------------------------------------------- */
export const CareerIntelligenceShowcase: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);

  return (
    <section
      id="career-intelligence"
      className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 w-full"
    >
      <div className="rounded-[28px] border border-teal-200/75 dark:border-teal-800/50 bg-gradient-to-br from-[#F1FAFA] via-[#F7FCFC] to-[#E8F5F5] dark:from-slate-900 dark:via-[#0F172A] dark:to-teal-950/35 p-6 sm:p-10 lg:p-12 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Side: Strong Heading, Description, Highlights & CTAs */}
          <div className="lg:col-span-5 space-y-5">
            <div className="text-[13px] font-semibold text-[#0f766e] dark:text-teal-400">
              Career Intelligence · Connected JD &amp; Resume Workflow
            </div>

            <h2 className="text-[28px] sm:text-[34px] lg:text-[38px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-[1.14] font-heading">
              See MeritRadar in action.
            </h2>

            <p className="text-[15px] sm:text-[16px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Follow one unified workflow connecting Job Description Analysis and Resume Evaluation—extracting role requirements, mapping company benchmarks, measuring profile fit, and surfacing concrete resume improvements.
            </p>

            {/* Quiet Unboxed Feature Highlights */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[13px] font-medium text-slate-700 dark:text-slate-200 pt-0.5">
              <div className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0" />
                <span>Unified 6-stage career pipeline</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0" />
                <span>Verified 150-company dataset</span>
              </div>
            </div>

            {/* Clean Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/candidate/jd"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0f766e] hover:bg-teal-800 text-white text-sm font-semibold transition-colors shadow-xs"
              >
                <span>Open Job Intelligence</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/candidate/profile-builder?mode=testing"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-white border border-slate-200/90 dark:border-slate-700 text-sm font-semibold transition-colors shadow-2xs"
              >
                <FileText className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
                <span>Evaluate Resume</span>
              </Link>
            </div>
          </div>

          {/* Right Side: Unified Deep-Navy Connected Workflow Diagram */}
          <InViewShowcaseReveal className="lg:col-span-7">
            <HoverTiltPanel maxTiltDeg={1.4}>
              <div
                className="bg-[#0B1D33] border border-slate-800/90 rounded-2xl p-5 sm:p-6 shadow-xl shadow-slate-900/15 text-white relative overflow-hidden"
                style={{
                  backgroundImage:
                    "radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px)",
                  backgroundSize: "20px 20px"
                }}
              >
                {/* Top Stage Banner: Job Description -> Skill Extraction */}
                <div className="rounded-xl border border-teal-500/45 bg-teal-950/35 px-4 py-3.5">
                  <div className="text-xs font-semibold text-teal-300">
                    Step 1 &amp; Step 2 · Input &amp; Competency Parsing
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[15px] sm:text-base font-bold text-white font-heading">
                    <span>Job Description</span>
                    <motion.span
                      aria-hidden="true"
                      animate={shouldReduceMotion ? undefined : { x: [0, 4, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                      className="inline-flex items-center text-teal-300"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </motion.span>
                    <span>Skill Extraction</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Extracts required skills, preferred technologies, and target depth levels directly from any job description.
                  </p>
                </div>

                {/* Animated Vertical Dashed Connectors */}
                <div
                  aria-hidden="true"
                  className="hidden sm:grid sm:grid-cols-2 xl:grid-cols-4 gap-2.5 px-4"
                >
                  {WORKFLOW_MODULES.map((node, idx) => (
                    <div key={node.id} className="flex justify-center">
                      <div className={`relative h-7 border-l-2 border-dashed ${node.connectorColor}`}>
                        {!shouldReduceMotion && (
                          <motion.span
                            animate={{ y: [0, 18, 0], opacity: [0.35, 1, 0.35] }}
                            transition={{
                              duration: 2.2,
                              delay: idx * 0.28,
                              repeat: Infinity,
                              ease: "easeInOut"
                            }}
                            className={`absolute -left-[4px] top-0 w-1.5 h-1.5 rounded-full ${node.dotColor}`}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Mobile Spacer */}
                <div className="h-3 sm:hidden" />

                {/* 4 Connected Workflow Stage Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {WORKFLOW_MODULES.map((node) => {
                    const Icon = node.icon;
                    const isHovered = activeNodeId === node.id;

                    return (
                      <div
                        key={node.id}
                        onMouseEnter={() => setActiveNodeId(node.id)}
                        onMouseLeave={() => setActiveNodeId(null)}
                        className={`rounded-xl border bg-slate-900/65 p-3.5 flex flex-col justify-between gap-3 transition-colors duration-200 ${
                          node.borderClass
                        } ${isHovered ? "bg-slate-900/95" : ""}`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start gap-2">
                            <div
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${node.iconBgClass}`}
                            >
                              <Icon className={`w-3.5 h-3.5 ${node.iconColorClass}`} />
                            </div>
                            <h3 className="text-[13px] font-bold text-white font-heading leading-snug">
                              {node.title}
                            </h3>
                          </div>

                          <p className="text-[11.5px] text-slate-300 leading-relaxed">
                            {node.description}
                          </p>
                        </div>

                        <div
                          className={`rounded-md border px-2 py-1 text-[11px] font-semibold leading-tight text-center ${node.tagBorderClass} ${node.tagTextClass}`}
                        >
                          {node.stepTag}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Synthesis Gate Bar */}
                <div className="mt-3.5 rounded-xl border border-slate-700/85 bg-slate-900/80 px-4 py-3 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="text-[13px] font-semibold text-white">
                      Unified Skill Taxonomy Across Job Analysis &amp; Resume Evaluation
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Every skill gap and improvement cue traces directly to real job requirements and authentic resume evidence—with zero fabricated credentials.
                    </p>
                  </div>
                </div>
              </div>
            </HoverTiltPanel>
          </InViewShowcaseReveal>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* Opportunity Unlock Radar Showcase                                          */
/* -------------------------------------------------------------------------- */
export const ShowcaseUnlockRadar: React.FC<{ companiesCount: number }> = ({
  companiesCount
}) => {
  const shouldReduceMotion = useReducedMotion();
  const {
    data: radarDataset = [],
    isLoading,
    isError,
    error,
    refetch
  } = useCompanyRadarDataset();
  const [activeBucket, setActiveBucket] =
    useState<OpportunityRadarCategory>("direct_match");

  const defaultJd = useMemo(
    () =>
      extractJdSkillsFromText(
        SAMPLE_JOB_DESCRIPTIONS[0].rawDescription,
        SAMPLE_JOB_DESCRIPTIONS[0].jobTitle,
        SAMPLE_JOB_DESCRIPTIONS[0].companyName
      ),
    []
  );

  const radarResult = useMemo(() => {
    if (!radarDataset.length) return null;
    return classifyOpportunityUnlockRadar(defaultJd, radarDataset);
  }, [defaultJd, radarDataset]);

  const bucketItems = useMemo(() => {
    if (!radarResult) return [];
    if (activeBucket === "direct_match") return radarResult.directMatches.slice(0, 3);
    if (activeBucket === "hidden_opportunity")
      return radarResult.hiddenOpportunities.slice(0, 3);
    return radarResult.almostEligible.slice(0, 3);
  }, [radarResult, activeBucket]);

  const tabs: Array<{ id: OpportunityRadarCategory; label: string; badge?: number }> = [
    {
      id: "direct_match",
      label: "Direct Match",
      badge: radarResult?.directMatches.length
    },
    {
      id: "hidden_opportunity",
      label: "Hidden Cross-Sector Roles",
      badge: radarResult?.hiddenOpportunities.length
    },
    {
      id: "almost_eligible",
      label: "Almost Eligible",
      badge: radarResult?.almostEligible.length
    }
  ];

  return (
    <section
      id="showcase-radar"
      className="scroll-mt-20 bg-[#fafaf8] dark:bg-[#0B1220] py-16 sm:py-20 border-b border-slate-200/80 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Side: Live Opportunity Matching Interface */}
        <InViewShowcaseReveal className="lg:col-span-7 order-2 lg:order-1">
          <HoverTiltPanel maxTiltDeg={2.0}>
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-lg shadow-slate-900/5 overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0F172A] text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-bold font-heading">
                  <Radar className="w-4 h-4 text-teal-400" />
                  <span>Opportunity Unlock Radar</span>
                </div>
                <span className="text-xs text-slate-300 tabular-nums">
                  {isLoading
                    ? "Loading connected companies..."
                    : isError
                    ? "Supabase connection error"
                    : `Scanned ${radarDataset.length || companiesCount} connected companies · Sample JD`}
                </span>
              </div>

              <div className="p-5 space-y-4">
                <AnimatedSegmentedTabs
                  items={tabs}
                  activeId={activeBucket}
                  onChange={setActiveBucket}
                  layoutGroupId="showcase-radar-tabs"
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeBucket}
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.24 }}
                    className="space-y-3"
                  >
                    {isError ? (
                      <div className="p-5 text-center text-[13px] text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/50 rounded-xl border border-rose-200 dark:border-rose-800/70 space-y-2.5">
                        <div>
                          Unable to load live Supabase company benchmarks:{" "}
                          {error instanceof Error ? error.message : "Database query failed."}
                        </div>
                        <button
                          type="button"
                          onClick={() => refetch()}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Retry
                        </button>
                      </div>
                    ) : bucketItems.length === 0 ? (
                      <div className="p-6 text-center text-[13px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                        {isLoading
                          ? "Scanning connected company benchmarks..."
                          : "Select a category above or open the full Opportunity Unlock Radar."}
                      </div>
                    ) : (
                      bucketItems.map((opp, idx) => (
                        <motion.div
                          key={`${activeBucket}-${opp.companyId}`}
                          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.24, delay: idx * 0.06 }}
                          className="bg-[#fafaf8] dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700 hover:border-teal-300 dark:hover:border-teal-500 rounded-xl p-4 space-y-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                                  {opp.companyName}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">
                                  Potential match (not an active vacancy)
                                </span>
                              </div>
                              <div className="text-[17px] font-bold text-[#0F172A] dark:text-white font-heading truncate">
                                {opp.derivedRoleTitle}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div
                                className={`text-xl font-bold font-heading tabular-nums ${
                                  activeBucket === "hidden_opportunity"
                                    ? "text-violet-700 dark:text-violet-400"
                                    : activeBucket === "almost_eligible"
                                    ? "text-amber-700 dark:text-amber-400"
                                    : "text-[#0f766e] dark:text-teal-400"
                                }`}
                              >
                                {opp.matchPercentage}%
                              </div>
                              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Match</div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/80 text-[13px] text-slate-600 dark:text-slate-300">
                            <div className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 mt-0.5" />
                              <span className="line-clamp-2">
                                <strong className="text-[#0F172A] dark:text-white">Matched Skills:</strong>{" "}
                                {opp.techStackTags.slice(0, 3).join(", ") ||
                                  opp.requiredSkills
                                    .slice(0, 3)
                                    .map((s) => s.code)
                                    .join(", ")}
                              </span>
                            </div>
                            <div className="flex items-start gap-1.5">
                              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                              <span className="line-clamp-2">
                                <strong className="text-[#0F172A] dark:text-white">Missing / Eligibility:</strong>{" "}
                                {opp.missingRequirements[0] || opp.eligibilitySummary}
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      ))
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </HoverTiltPanel>
        </InViewShowcaseReveal>

        {/* Right Side: Concise Copy + Single Link */}
        <ScrollReveal direction="right" className="lg:col-span-5 order-1 lg:order-2 space-y-5">
          <div className="text-[13px] font-semibold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
            Opportunity Unlock Radar
          </div>
          <h2 className="text-[28px] sm:text-[32px] lg:text-[34px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-tight font-heading">
            Unlock <span className="text-violet-700 dark:text-violet-400">Hidden Opportunities</span> across{" "}
            <span className="tabular-nums">
              {companiesCount > 0 ? companiesCount : "connected"}
            </span>{" "}
            companies
          </h2>
          <p className="text-[16px] sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Instead of evaluating only the single posting you pasted, MeritRadar compares its skill profile against our company dataset to surface direct matches, cross-sector hidden titles, and almost-eligible roles.
          </p>

          <ul className="space-y-2.5 pt-1">
            {[
              "Direct Match, Hidden Cross-Sector Roles, and Almost Eligible categories",
              "Shows matched skills, missing requirements, and eligibility context",
              "Transparently marks skill-aligned company matches rather than fabricated openings"
            ].map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-2.5 text-[15px] text-slate-700 dark:text-slate-200"
              >
                <CheckCircle2 className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 mt-1" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <Link
              to="/candidate/jd"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0f766e] dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
            >
              <span>Open Opportunity Unlock Radar</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
