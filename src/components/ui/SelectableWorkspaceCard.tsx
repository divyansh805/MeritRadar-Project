import React from "react";
import { motion, useReducedMotion } from "motion/react";

export type SelectableCardAccent = "teal" | "blue" | "violet" | "amber" | "navy";

interface SelectableWorkspaceCardProps {
  selected?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  accent?: SelectableCardAccent;
  backingLayoutId?: string;
  asButton?: boolean;
  ariaLabel?: string;
  disabled?: boolean;
}

const ACCENT_MAP: Record<
  SelectableCardAccent,
  {
    backing: string;
    selectedBorder: string;
    hoverBorder: string;
    ring: string;
  }
> = {
  teal: {
    backing: "bg-teal-500/15 dark:bg-teal-400/15 border-teal-500/35 dark:border-teal-400/35",
    selectedBorder: "border-teal-600 dark:border-teal-500",
    hoverBorder: "hover:border-teal-400/70 dark:hover:border-teal-600/70",
    ring: "focus-visible:ring-teal-600"
  },
  blue: {
    backing: "bg-blue-500/15 dark:bg-blue-400/15 border-blue-500/35 dark:border-blue-400/35",
    selectedBorder: "border-blue-600 dark:border-blue-500",
    hoverBorder: "hover:border-blue-400/70 dark:hover:border-blue-600/70",
    ring: "focus-visible:ring-blue-600"
  },
  violet: {
    backing: "bg-violet-500/15 dark:bg-violet-400/15 border-violet-500/35 dark:border-violet-400/35",
    selectedBorder: "border-violet-600 dark:border-violet-500",
    hoverBorder: "hover:border-violet-400/70 dark:hover:border-violet-600/70",
    ring: "focus-visible:ring-violet-600"
  },
  amber: {
    backing: "bg-amber-500/15 dark:bg-amber-400/15 border-amber-500/35 dark:border-amber-400/35",
    selectedBorder: "border-amber-600 dark:border-amber-500",
    hoverBorder: "hover:border-amber-400/70 dark:hover:border-amber-600/70",
    ring: "focus-visible:ring-amber-600"
  },
  navy: {
    backing: "bg-slate-900/10 dark:bg-slate-100/10 border-slate-900/25 dark:border-slate-300/25",
    selectedBorder: "border-slate-900 dark:border-slate-200",
    hoverBorder: "hover:border-slate-400 dark:hover:border-slate-600",
    ring: "focus-visible:ring-slate-900"
  }
};

export const SelectableWorkspaceCard: React.FC<SelectableWorkspaceCardProps> = ({
  selected = false,
  onClick,
  children,
  className = "",
  accent = "teal",
  backingLayoutId,
  asButton = true,
  ariaLabel,
  disabled = false
}) => {
  const shouldReduceMotion = useReducedMotion();
  const styles = ACCENT_MAP[accent];

  const cardInner = (
    <>
      {selected && (
        <motion.div
          layoutId={backingLayoutId}
          aria-hidden="true"
          initial={shouldReduceMotion ? false : { opacity: 0, x: 0, y: 0, scale: 0.985 }}
          animate={{ opacity: 1, x: 6, y: 6, scale: 1 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 360, damping: 28 }
          }
          className={`pointer-events-none absolute inset-0 rounded-2xl border ${styles.backing}`}
        />
      )}

      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                y: selected ? -2 : 0
              }
        }
        whileHover={
          shouldReduceMotion || disabled
            ? undefined
            : {
                y: selected ? -3 : -2
              }
        }
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={`relative z-10 h-full w-full rounded-2xl border transition-colors duration-200 ${
          selected
            ? `bg-white dark:bg-slate-900 ${styles.selectedBorder} shadow-[0_14px_34px_-16px_rgba(15,23,42,0.18)] dark:shadow-[0_16px_38px_-16px_rgba(0,0,0,0.6)]`
            : `bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 ${styles.hoverBorder} shadow-2xs`
        } ${className}`}
      >
        {children}
      </motion.div>
    </>
  );

  if (asButton) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-pressed={selected}
        aria-label={ariaLabel}
        className={`relative block w-full text-left rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${styles.ring} ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        {cardInner}
      </button>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative rounded-2xl ${onClick ? "cursor-pointer" : ""}`}
    >
      {cardInner}
    </div>
  );
};
