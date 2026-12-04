import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  FileText,
  Radar,
  ClipboardList,
  UserCheck,
  ArrowRight,
  CheckCircle2,
  MousePointerClick
} from "lucide-react";

interface WorkspaceModule {
  id: "jd" | "radar" | "profile" | "resume";
  number: string;
  title: string;
  tag: string;
  description: string;
  previewSummary: string;
  signals: string[];
  actionLabel: string;
  actionTo: string;
  icon: React.ElementType;
  idleIconClass: string;
  idleTagClass: string;
}

const WORKSPACE_MODULES: WorkspaceModule[] = [
  {
    id: "jd",
    number: "01",
    title: "Job Intelligence",
    tag: "Skill Extraction",
    description:
      "Understand a job description, extract its requirements and identify the skills that matter.",
    previewSummary:
      "Breaks raw job descriptions into required vs. preferred technologies, experience bands, and degree eligibility criteria.",
    signals: [
      "Extracts core technical & soft skills automatically",
      "Identifies required experience years and degree baselines",
      "Structures unstructured role summaries into testable competencies"
    ],
    actionLabel: "Open Job Intelligence",
    actionTo: "/candidate/jd",
    icon: FileText,
    idleIconClass: "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300",
    idleTagClass: "text-blue-700 dark:text-blue-400"
  },
  {
    id: "radar",
    number: "02",
    title: "Opportunity Unlock Radar",
    tag: "Role Discovery",
    description:
      "Discover direct matches, differently titled roles with similar requirements and almost-eligible opportunities.",
    previewSummary:
      "Compares extracted job competencies against structured company benchmarks so you see opportunities beyond a single job title.",
    signals: [
      "Direct Match: strong overlap with company competency profiles",
      "Hidden Opportunities: cross-sector roles using the same skill stack",
      "Almost Eligible: close fits with 1–3 bridgeable skill gaps"
    ],
    actionLabel: "Explore Unlock Radar",
    actionTo: "/candidate/jd?view=radar",
    icon: Radar,
    idleIconClass: "bg-violet-50 dark:bg-violet-950/60 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300",
    idleTagClass: "text-violet-700 dark:text-violet-400"
  },
  {
    id: "profile",
    number: "03",
    title: "Profile Builder",
    tag: "Structured Profile",
    description:
      "Create a structured career profile with skills, education, projects and experience.",
    previewSummary:
      "Import a PDF, Word, or text resume or complete the structured guided builder without fabricated achievements or inflated skills.",
    signals: [
      "Parses existing resumes while flagging missing fields clearly",
      "Organizes education, projects, internships, and technical stacks",
      "Connects directly to job matching and resume evaluation"
    ],
    actionLabel: "Open Profile Builder",
    actionTo: "/candidate/profile-builder",
    icon: ClipboardList,
    idleIconClass: "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-[#0F172A] dark:text-slate-200",
    idleTagClass: "text-[#0F172A] dark:text-slate-300"
  },
  {
    id: "resume",
    number: "04",
    title: "Resume Intelligence",
    tag: "7-Dimension Audit",
    description:
      "Evaluate resume quality, understand gaps and compare the resume with target roles.",
    previewSummary:
      "Scores resume readiness across 7 grounded quality dimensions and compares your profile directly against any target job description.",
    signals: [
      "7-dimension evaluation covering projects, skills, impact, and structure",
      "Highlights missing evidence and actionable resume improvements",
      "Measures direct JD alignment with matched vs. missing skills"
    ],
    actionLabel: "Evaluate Resume Readiness",
    actionTo: "/candidate/profile-builder?mode=testing",
    icon: UserCheck,
    idleIconClass: "bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300",
    idleTagClass: "text-teal-700 dark:text-teal-400"
  }
];

export const HowItWorksTimeline: React.FC = () => {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [selectedId, setSelectedId] = useState<WorkspaceModule["id"] | null>(null);

  const activeIndex = selectedId
    ? WORKSPACE_MODULES.findIndex((item) => item.id === selectedId)
    : -1;
  const activeModule = activeIndex >= 0 ? WORKSPACE_MODULES[activeIndex] : null;
  const ActiveIcon = activeModule ? activeModule.icon : MousePointerClick;

  const handleToggleCard = (id: WorkspaceModule["id"]) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    id: WorkspaceModule["id"]
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleToggleCard(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Subtle Connected Workflow Stage Strip */}
      <div className="hidden lg:flex items-center justify-between px-6 py-3 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xs">
        {WORKSPACE_MODULES.map((mod, idx) => {
          const isSelected = mod.id === selectedId;
          const isCompletedOrSelected = activeIndex >= idx;
          return (
            <React.Fragment key={mod.id}>
              <button
                type="button"
                onClick={() => handleToggleCard(mod.id)}
                className={`inline-flex items-center gap-2 text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "text-teal-700 dark:text-teal-400"
                    : isCompletedOrSelected
                    ? "text-[#0F172A] dark:text-white"
                    : "text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-mono font-bold flex items-center justify-center transition-colors tabular-nums ${
                    isSelected
                      ? "bg-[#0f766e] text-white"
                      : isCompletedOrSelected
                      ? "bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {mod.number}
                </span>
                <span>{mod.title}</span>
              </button>

              {idx < WORKSPACE_MODULES.length - 1 && (
                <div className="flex-1 mx-4 h-[2px] bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{
                      scaleX: activeIndex > idx ? 1 : 0.22,
                      opacity: activeIndex > idx ? 1 : 0.45
                    }}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                    }
                    style={{ originX: 0 }}
                    className="h-full w-full bg-gradient-to-r from-teal-600 to-blue-600"
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* 4 Expanding-Bubble Interactive Cards */}
      <motion.div
        initial={shouldReduceMotion ? "visible" : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={{
          hidden: {},
          visible: {
            transition: {
              staggerChildren: shouldReduceMotion ? 0 : 0.085,
              delayChildren: 0.04
            }
          }
        }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        role="group"
        aria-label="MeritRadar workflow steps"
      >
        {WORKSPACE_MODULES.map((mod) => {
          const Icon = mod.icon;
          const isSelected = mod.id === selectedId;

          return (
            <motion.div
              key={mod.id}
              variants={{
                hidden: { opacity: 0, y: 20, scale: 0.98 },
                visible: {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: {
                    duration: 0.46,
                    ease: [0.22, 1, 0.36, 1]
                  }
                }
              }}
              className="h-full"
            >
              <div
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                data-active={isSelected ? "true" : "false"}
                onClick={() => handleToggleCard(mod.id)}
                onKeyDown={(e) => handleKeyDown(e, mod.id)}
                className="how-it-works-bubble-card h-full rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between gap-6 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2 select-none"
              >
                {/* Foreground Content Above Expanding Teal Bubble */}
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors duration-350 ${
                        isSelected
                          ? "bg-white/15 border-white/30 text-white"
                          : mod.idleIconClass
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`how-it-works-bubble-text font-mono text-[13px] font-bold tabular-nums ${
                        isSelected ? "text-teal-100" : "text-slate-400"
                      }`}
                    >
                      {mod.number}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div
                      className={`how-it-works-bubble-text text-[13px] font-semibold tracking-wide ${
                        isSelected ? "text-teal-100" : mod.idleTagClass
                      }`}
                    >
                      {mod.tag}
                    </div>
                    <h3
                      className={`how-it-works-bubble-text text-[19px] sm:text-[20px] font-bold font-heading leading-snug ${
                        isSelected ? "text-white" : "text-[#0F172A] dark:text-white"
                      }`}
                    >
                      {mod.title}
                    </h3>
                    <p
                      className={`how-it-works-bubble-text text-[15px] sm:text-base leading-relaxed ${
                        isSelected ? "text-teal-50/95" : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {mod.description}
                    </p>
                  </div>
                </div>

                {/* Inner Button — White Background with Teal Text when Selected */}
                <div className="relative z-10 pt-2">
                  <span
                    className={`how-it-works-bubble-btn w-full inline-flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold border ${
                      isSelected
                        ? "bg-white text-[#0f766e] border-white shadow-sm"
                        : "bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-teal-600/50 hover:text-teal-700 dark:hover:text-teal-400"
                    }`}
                  >
                    <span>{isSelected ? "Active Step" : "Explore Step"}</span>
                    <ArrowRight
                      className={`w-4 h-4 transition-transform duration-300 ${
                        isSelected ? "translate-x-0.5 text-[#0f766e]" : ""
                      }`}
                    />
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Selected Module Operational Preview / Prompt Strip */}
      <AnimatePresence mode="wait">
        {activeModule ? (
          <motion.div
            key={activeModule.id}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white dark:bg-slate-900 border border-teal-200/90 dark:border-teal-800/70 rounded-2xl p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
          >
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-teal-700 dark:text-teal-400">
                <ActiveIcon className="w-4 h-4" />
                <span>
                  Module {activeModule.number} · {activeModule.tag}
                </span>
              </div>
              <h4 className="text-[20px] sm:text-[22px] font-bold text-[#0F172A] dark:text-white font-heading">
                {activeModule.title}
              </h4>
              <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeModule.previewSummary}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-4">
                <Link
                  to={activeModule.actionTo}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f766e] hover:bg-teal-800 text-white text-sm font-semibold transition-colors shadow-xs"
                >
                  <span>{activeModule.actionLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="text-[13px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer transition-colors"
                >
                  Reset card view
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {activeModule.signals.map((signal) => (
                <div
                  key={signal}
                  className="bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700 rounded-xl p-4 space-y-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <p className="text-[14px] font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                    {signal}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="idle-prompt"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 text-[15px] text-slate-600 dark:text-slate-300">
              <MousePointerClick className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>
                Click any workflow card above to inspect its capabilities, or launch the live workspace directly.
              </span>
            </div>
            <Link
              to="/candidate/dashboard?demo=aarav"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Try Live Demo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
