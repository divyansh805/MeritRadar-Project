import React, { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  SearchX,
  EyeOff,
  FileQuestion,
  FileCheck2,
  Cpu,
  Radar,
  Award
} from "lucide-react";

type ComparisonMode = "without" | "with";

interface ComparisonStep {
  step: string;
  title: string;
  description: string;
  footerLabel: string;
  icon: React.ElementType;
}

const WITHOUT_STEPS: ComparisonStep[] = [
  {
    step: "Step 01",
    title: "Scattered Job Information",
    description:
      "Dense job postings mix core technical skills with generic boilerplate across different formats.",
    footerLabel: "Scattered information",
    icon: FileWarning
  },
  {
    step: "Step 02",
    title: "Manual Skill Comparison",
    description:
      "Guessing by hand which skills are mandatory and how your projects measure up.",
    footerLabel: "Manual comparison",
    icon: SearchX
  },
  {
    step: "Step 03",
    title: "Missed Opportunities",
    description:
      "Overlooking differently titled roles across other sectors that look for the exact same competencies.",
    footerLabel: "Hidden role matches",
    icon: EyeOff
  },
  {
    step: "Step 04",
    title: "Unclear Resume Readiness",
    description:
      "Submitting applications without knowing which requirements or impact metrics are missing.",
    footerLabel: "Unclear skill gaps",
    icon: FileQuestion
  }
];

const WITH_STEPS: ComparisonStep[] = [
  {
    step: "Step 01",
    title: "Structured JD Analysis",
    description:
      "Separates required vs. preferred skills, experience levels, and degree eligibility cleanly.",
    footerLabel: "Structured requirements",
    icon: FileCheck2
  },
  {
    step: "Step 02",
    title: "Skill Intelligence",
    description:
      "Maps extracted job demands directly against your profile competencies and proficiency levels.",
    footerLabel: "Clear skill alignment",
    icon: Cpu
  },
  {
    step: "Step 03",
    title: "Opportunity Discovery",
    description:
      "Surfaces direct matches, hidden cross-sector titles, and almost-eligible roles with clear gaps.",
    footerLabel: "Expanded opportunity discovery",
    icon: Radar
  },
  {
    step: "Step 04",
    title: "Resume & Profile Improvement",
    description:
      "Evaluates 7 resume quality dimensions and builds a concrete plan to close missing skill gaps.",
    footerLabel: "Actionable improvement plan",
    icon: Award
  }
];

export const ComparisonSection: React.FC = () => {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [mode, setMode] = useState<ComparisonMode>("with");

  const isWithout = mode === "without";
  const steps = isWithout ? WITHOUT_STEPS : WITH_STEPS;

  return (
    <section
      id="comparison"
      className="scroll-mt-20 bg-white dark:bg-[#0F172A] border-y border-slate-200/80 dark:border-slate-800 py-16 sm:py-20 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-9">
        {/* Header + Stronger Navy/Teal Segmented Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-[13px] font-semibold text-[#0f766e] dark:text-teal-400 uppercase tracking-wider">
              Workflow Comparison
            </div>
            <h2 className="text-[28px] sm:text-[32px] lg:text-[34px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-tight font-heading">
              The Difference <span className="text-[#0f766e] dark:text-teal-400">MeritRadar</span> Makes
            </h2>
            <p className="text-[16px] sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed">
              See the difference between searching with fragmented information and making informed career decisions.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Comparison workflow mode"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl self-start lg:self-auto shrink-0"
          >
            {[
              { id: "without" as const, label: "Without MeritRadar" },
              { id: "with" as const, label: "With MeritRadar" }
            ].map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(item.id)}
                  className={`relative px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer z-10 ${
                    active
                      ? "text-white"
                      : "text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white bg-white/60 dark:bg-slate-900/70"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="comparison-mode-pill"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 32 }
                      }
                      className={`absolute inset-0 rounded-lg shadow-xs -z-10 ${
                        item.id === "without"
                          ? "bg-amber-700"
                          : "bg-gradient-to-r from-[#0F172A] to-teal-800"
                      }`}
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Comparison Flow Canvas */}
        <div
          className={`relative rounded-2xl border p-5 sm:p-7 transition-colors duration-300 ${
            isWithout
              ? "bg-amber-50/45 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-800/60"
              : "bg-teal-50/45 dark:bg-teal-950/20 border-teal-200/80 dark:border-teal-800/60"
          }`}
        >
          {/* Desktop Animated Flow Line Behind Cards */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-[88px] left-[12%] right-[12%] h-[2px] pointer-events-none"
          >
            {isWithout ? (
              <div className="w-full h-full border-t-2 border-dashed border-amber-300/90 dark:border-amber-700/70" />
            ) : (
              <div className="w-full h-full bg-teal-200/90 dark:bg-teal-900/80 rounded-full overflow-hidden relative">
                {!shouldReduceMotion && (
                  <motion.div
                    initial={{ x: "-30%" }}
                    animate={{ x: "130%" }}
                    transition={{
                      duration: 2.8,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className="w-36 h-full bg-gradient-to-r from-transparent via-teal-600 dark:via-teal-400 to-transparent"
                  />
                )}
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.26 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative z-10"
            >
              {steps.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={`${mode}-${item.step}`}
                    initial={
                      shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: shouldReduceMotion ? 0 : idx * 0.06
                    }}
                    className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between space-y-4 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${
                      isWithout
                        ? "border-amber-200/90 dark:border-amber-800/70 hover:border-amber-300 dark:hover:border-amber-700"
                        : "border-teal-200/90 dark:border-teal-800/70 hover:border-teal-400 dark:hover:border-teal-500"
                    }`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                            isWithout
                              ? "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300"
                              : "bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800/70 text-[#0f766e] dark:text-teal-300"
                          }`}
                        >
                          <Icon className="w-4.5 h-4.5" />
                        </div>
                        <span
                          className={`font-mono text-[13px] font-semibold tabular-nums ${
                            isWithout ? "text-amber-700 dark:text-amber-400" : "text-[#0f766e] dark:text-teal-400"
                          }`}
                        >
                          {item.step}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-[19px] sm:text-[20px] font-bold text-[#0F172A] dark:text-white font-heading leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`pt-3 border-t flex items-center gap-2 text-[13px] font-semibold ${
                        isWithout
                          ? "border-amber-100 dark:border-amber-900/60 text-amber-800 dark:text-amber-300"
                          : "border-teal-100 dark:border-teal-900/60 text-teal-800 dark:text-teal-300"
                      }`}
                    >
                      {isWithout ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                      )}
                      <span>{item.footerLabel}</span>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
