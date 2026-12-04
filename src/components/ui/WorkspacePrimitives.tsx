import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ClipboardCheck,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { JdSkillReadinessItem } from "@/src/types/talentMatch";

export const LABEL_CLASS =
  "block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5";

export const INPUT_CLASS =
  "w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-600/15 dark:focus:ring-teal-500/20 disabled:opacity-60 disabled:cursor-not-allowed";

export const SELECT_CLASS =
  "w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[15px] text-slate-900 dark:text-slate-100 transition-colors focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-600/15 dark:focus:ring-teal-500/20";

export const TEXTAREA_CLASS =
  "w-full px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed transition-colors focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-600/15 dark:focus:ring-teal-500/20";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required = false,
  helperText,
  error,
  className = "",
  children
}) => (
  <div className={className}>
    <label htmlFor={htmlFor} className={LABEL_CLASS}>
      <span>{label}</span>
      {required && (
        <span className="text-rose-600 dark:text-rose-400 ml-0.5" aria-hidden="true">
          *
        </span>
      )}
    </label>
    {children}
    {error ? (
      <p className="mt-1.5 text-[13px] font-medium text-rose-600 dark:text-rose-400">{error}</p>
    ) : helperText ? (
      <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">{helperText}</p>
    ) : null}
  </div>
);

interface WorkspaceSectionCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export const WorkspaceSectionCard: React.FC<WorkspaceSectionCardProps> = ({
  title,
  subtitle,
  icon,
  action,
  children,
  className = "",
  bodyClassName = ""
}) => (
  <section
    className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden ${className}`}
  >
    <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-800/90 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="font-heading text-[17px] sm:text-[18px] font-bold text-slate-900 dark:text-white tracking-tight truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[13px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    <div className={`p-6 ${bodyClassName}`}>{children}</div>
  </section>
);

interface InteractiveChipProps {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  trailing?: React.ReactNode;
  showCheck?: boolean;
  strikeUnselected?: boolean;
  className?: string;
  title?: string;
}

export const InteractiveChip: React.FC<InteractiveChipProps> = ({
  selected,
  onClick,
  children,
  trailing,
  showCheck = true,
  strikeUnselected = false,
  className = "",
  title
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={title}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className={`px-3 py-1.5 rounded-xl border text-[13px] font-medium inline-flex items-center gap-2 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1 ${
        selected
          ? "bg-teal-700 border-teal-700 text-white shadow-xs dark:bg-teal-600 dark:border-teal-500 dark:text-white"
          : `bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-400 dark:hover:border-teal-600 hover:bg-teal-50/60 dark:hover:bg-teal-950/30 ${
              strikeUnselected ? "line-through opacity-75 hover:opacity-100" : ""
            }`
      } ${className}`}
    >
      {showCheck && (
        <span
          className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 transition-colors ${
            selected
              ? "bg-white/20 text-white"
              : "bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-transparent"
          }`}
        >
          <Check className="w-3 h-3 stroke-[2.75]" />
        </span>
      )}
      <span>{children}</span>
      {trailing}
    </motion.button>
  );
};

interface JobReadinessCategoryGridProps {
  presentInProfile: JdSkillReadinessItem[];
  needsImprovement: JdSkillReadinessItem[];
  missingSkills: JdSkillReadinessItem[];
  needsAssessment: JdSkillReadinessItem[];
  initialVisibleCount?: number;
}

interface CategoryBucketConfig {
  id: string;
  title: string;
  subtitle: string;
  items: JdSkillReadinessItem[];
  emptyText: string;
  emptySuccess?: boolean;
  icon: React.ReactNode;
  cardBorder: string;
  headerBg: string;
  iconWrap: string;
  countBadge: string;
  chipClass: string;
  showVerifiedLevel?: boolean;
}

export const JobReadinessCategoryGrid: React.FC<JobReadinessCategoryGridProps> = ({
  presentInProfile,
  needsImprovement,
  missingSkills,
  needsAssessment,
  initialVisibleCount = 6
}) => {
  const [expandedBuckets, setExpandedBuckets] = useState<Record<string, boolean>>({});

  const toggleBucket = (id: string) => {
    setExpandedBuckets((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const buckets: CategoryBucketConfig[] = [
    {
      id: "profile",
      title: "In Your Profile",
      subtitle: "Verified or present on profile",
      items: presentInProfile,
      emptyText: "No direct matches found in your profile yet.",
      icon: <CheckCircle2 className="w-4 h-4" />,
      cardBorder: "border-teal-200/80 dark:border-teal-800/60",
      headerBg: "bg-teal-50/60 dark:bg-teal-950/30",
      iconWrap: "bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300",
      countBadge: "bg-teal-700 text-white dark:bg-teal-600",
      chipClass:
        "bg-teal-50/70 dark:bg-teal-950/40 border-teal-200/90 dark:border-teal-800/70 text-teal-950 dark:text-teal-100",
      showVerifiedLevel: true
    },
    {
      id: "improvement",
      title: "Needs Improvement",
      subtitle: "Below role benchmark",
      items: needsImprovement,
      emptyText: "No assessed skills scored below role expectations.",
      icon: <AlertTriangle className="w-4 h-4" />,
      cardBorder: "border-amber-200/80 dark:border-amber-800/60",
      headerBg: "bg-amber-50/60 dark:bg-amber-950/30",
      iconWrap: "bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300",
      countBadge: "bg-amber-600 text-white dark:bg-amber-500",
      chipClass:
        "bg-amber-50/70 dark:bg-amber-950/40 border-amber-200/90 dark:border-amber-800/70 text-amber-950 dark:text-amber-100"
    },
    {
      id: "missing",
      title: "Missing from Profile",
      subtitle: "Not yet listed in profile",
      items: missingSkills,
      emptyText: "All job skills are represented in your profile.",
      emptySuccess: true,
      icon: <XCircle className="w-4 h-4" />,
      cardBorder: "border-rose-200/80 dark:border-rose-800/60",
      headerBg: "bg-rose-50/60 dark:bg-rose-950/30",
      iconWrap: "bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300",
      countBadge: "bg-rose-600 text-white dark:bg-rose-500",
      chipClass:
        "bg-rose-50/70 dark:bg-rose-950/40 border-rose-200/90 dark:border-rose-800/70 text-rose-950 dark:text-rose-100"
    },
    {
      id: "assessment",
      title: "Needs Assessment",
      subtitle: "Unverified by practical check",
      items: needsAssessment,
      emptyText: "All relevant skills already have verified assessment scores.",
      emptySuccess: true,
      icon: <ClipboardCheck className="w-4 h-4" />,
      cardBorder: "border-blue-200/80 dark:border-blue-800/60",
      headerBg: "bg-blue-50/60 dark:bg-blue-950/30",
      iconWrap: "bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300",
      countBadge: "bg-blue-600 text-white dark:bg-blue-500",
      chipClass:
        "bg-blue-50/70 dark:bg-blue-950/40 border-blue-200/90 dark:border-blue-800/70 text-blue-950 dark:text-blue-100"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {buckets.map((bucket) => {
        const isExpanded = Boolean(expandedBuckets[bucket.id]);
        const hasOverflow = bucket.items.length > initialVisibleCount;
        const visibleItems = isExpanded
          ? bucket.items
          : bucket.items.slice(0, initialVisibleCount);
        const hiddenCount = bucket.items.length - initialVisibleCount;

        return (
          <div
            key={bucket.id}
            className={`rounded-2xl border ${bucket.cardBorder} bg-white dark:bg-slate-900 flex flex-col justify-between overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]`}
          >
            <div>
              <div
                className={`px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 ${bucket.headerBg} flex items-center justify-between gap-3`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${bucket.iconWrap}`}
                  >
                    {bucket.icon}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[14px] font-bold text-slate-900 dark:text-white leading-tight truncate">
                      {bucket.title}
                    </h4>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                      {bucket.subtitle}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums shrink-0 ${bucket.countBadge}`}
                >
                  {bucket.items.length}
                </span>
              </div>

              <div className="p-4">
                {bucket.items.length === 0 ? (
                  <p
                    className={`text-[13px] leading-relaxed ${
                      bucket.emptySuccess
                        ? "text-teal-700 dark:text-teal-400 font-medium"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {bucket.emptyText}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {visibleItems.map((item) => (
                      <span
                        key={item.normalizedSkill}
                        title={item.reason}
                        className={`px-2.5 py-1 rounded-lg border text-[13px] font-medium leading-snug inline-flex items-center gap-1.5 ${bucket.chipClass}`}
                      >
                        <span>{item.skillName}</span>
                        {bucket.showVerifiedLevel && item.assessedRecord && (
                          <span className="text-[11px] font-mono font-semibold opacity-80">
                            L{item.assessedRecord.assessedLevel}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {hasOverflow && (
              <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30">
                <button
                  type="button"
                  onClick={() => toggleBucket(bucket.id)}
                  className="w-full flex items-center justify-center gap-1.5 text-[13px] font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-300 cursor-pointer py-0.5"
                >
                  {isExpanded ? (
                    <>
                      <span>Show Less</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Show More (+{hiddenCount})</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
