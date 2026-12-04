import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ScrollReveal } from "@/src/components/ui/MotionPrimitives";

export interface FaqItem {
  id: string;
  question: string;
  bullets: string[];
}

export const MERITRADAR_FAQS: FaqItem[] = [
  {
    id: "what-is-meritradar",
    question: "What is MeritRadar?",
    bullets: [
      "AI-powered career intelligence platform.",
      "Understand your skills and evaluate your profile.",
      "Analyse job descriptions and discover relevant opportunities.",
      "Identify areas where you can improve."
    ]
  },
  {
    id: "how-matching-works",
    question: "How does MeritRadar match me with job opportunities?",
    bullets: [
      "Compares your profile with job requirements.",
      "Evaluates skills, qualifications and experience.",
      "Highlights matching skills and missing requirements.",
      "Helps you understand your opportunity readiness."
    ]
  },
  {
    id: "resume-requirement",
    question: "Do I need to upload my resume?",
    bullets: [
      "Resume upload is optional.",
      "You can also build your profile manually.",
      "Resume analysis helps extract your skills and experience.",
      "Review and improve your profile before exploring opportunities."
    ]
  },
  {
    id: "job-description-analysis",
    question: "What is Job Description Analysis?",
    bullets: [
      "Analyses the job description you provide.",
      "Extracts required skills and qualifications.",
      "Identifies responsibilities and eligibility criteria.",
      "Helps you understand what employers expect."
    ]
  },
  {
    id: "opportunity-unlock-radar",
    question: "What is Opportunity Unlock Radar?",
    bullets: [
      "Compares your profile against opportunity requirements.",
      "Highlights strong and partial matches.",
      "Identifies missing skills and eligibility gaps.",
      "Helps you understand where to improve."
    ]
  },
  {
    id: "skills-assessment",
    question: "What is Skills Assessment?",
    bullets: [
      "Evaluates your existing skills.",
      "Identifies strengths and improvement areas.",
      "Provides useful feedback.",
      "Helps you improve your career readiness."
    ]
  },
  {
    id: "company-usage",
    question: "Can companies use MeritRadar?",
    bullets: [
      "Yes, includes a dedicated Company Portal for recruiting teams.",
      "Organises structured company competency profiles and role benchmarks.",
      "Helps teams explore relevant talent against required skill levels."
    ]
  },
  {
    id: "placement-guarantee",
    question: "Does MeritRadar guarantee placement?",
    bullets: [
      "No, MeritRadar provides career intelligence rather than guaranteed placement.",
      "Evaluates skill readiness and highlights genuine profile gaps honestly.",
      "Helps you prepare and focus on stronger-fit opportunities before applying."
    ]
  }
];

export const FaqAccordion: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const [openIds, setOpenIds] = useState<string[]>([MERITRADAR_FAQS[0].id]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const renderBulletList = (bullets: string[]) => (
    <ul className="space-y-2 text-[14.5px] sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
      {bullets.map((point) => (
        <li key={point} className="flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#0f766e] dark:bg-teal-400 shrink-0 mt-2"
          />
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <section
      id="faqs"
      aria-labelledby="faqs-heading"
      className="scroll-mt-20 bg-[#F8FAFC] dark:bg-[#0B1220] border-t border-slate-200/80 dark:border-slate-800 py-16 sm:py-20 w-full"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <ScrollReveal className="text-center max-w-2xl mx-auto space-y-3">
          <div className="text-[13px] font-semibold text-[#0f766e] dark:text-teal-400">
            FAQs
          </div>
          <h2
            id="faqs-heading"
            className="text-[28px] sm:text-[32px] lg:text-[36px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-tight font-heading"
          >
            Frequently Asked Questions
          </h2>
          <p className="text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Everything you need to know about MeritRadar and how it helps you discover your career opportunities.
          </p>
        </ScrollReveal>

        <div className="space-y-3">
          {MERITRADAR_FAQS.map((item, idx) => {
            const isOpen = openIds.includes(item.id);
            const triggerId = `faq-trigger-${item.id}`;
            const panelId = `faq-panel-${item.id}`;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border transition-colors duration-200 ${
                  isOpen
                    ? "bg-white dark:bg-slate-900 border-teal-500/45 dark:border-teal-500/50 shadow-xs"
                    : "bg-white/85 dark:bg-slate-900/70 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <h3 className="m-0">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                    className="w-full px-5 sm:px-6 py-4 sm:py-4.5 flex items-center justify-between gap-4 text-left cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] dark:focus-visible:ring-teal-400"
                  >
                    <span className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <span className="text-xs font-mono font-semibold text-[#0f766e] dark:text-teal-400 tabular-nums pt-0.5 sm:pt-0 shrink-0">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`text-[15px] sm:text-[16px] font-semibold font-heading leading-snug transition-colors ${
                          isOpen
                            ? "text-[#0f766e] dark:text-teal-300"
                            : "text-[#0F172A] dark:text-white"
                        }`}
                      >
                        {item.question}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isOpen
                          ? "bg-teal-50 dark:bg-teal-950/70 text-[#0f766e] dark:text-teal-300"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : "rotate-0"
                        }`}
                      />
                    </span>
                  </button>
                </h3>

                {shouldReduceMotion ? (
                  isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="px-5 sm:px-6 pb-5 pt-0.5 pl-12 sm:pl-14"
                    >
                      {renderBulletList(item.bullets)}
                    </div>
                  )
                ) : (
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{
                          opacity: 1,
                          height: "auto",
                          transition: {
                            height: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
                            opacity: { duration: 0.22, delay: 0.04, ease: "easeOut" }
                          }
                        }}
                        exit={{
                          opacity: 0,
                          height: 0,
                          transition: {
                            height: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
                            opacity: { duration: 0.16, ease: "easeIn" }
                          }
                        }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 pt-0.5 pl-12 sm:pl-14">
                          {renderBulletList(item.bullets)}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
