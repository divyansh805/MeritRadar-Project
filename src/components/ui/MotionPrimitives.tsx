import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { CheckCircle2, Loader2 } from "lucide-react";

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export const PageTransition: React.FC<PageTransitionProps> = ({ children, className = "" }) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface ScrollRevealProps {
  children: React.ReactNode;
  direction?: "up" | "left" | "right";
  delay?: number;
  className?: string;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  direction = "up",
  delay = 0,
  className = ""
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const initialOffset =
    direction === "left"
      ? { opacity: 0, x: -28, y: 0 }
      : direction === "right"
      ? { opacity: 0, x: 28, y: 0 }
      : { opacity: 0, x: 0, y: 18 };

  return (
    <motion.div
      initial={initialOffset}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
  staggerInterval?: number;
}

export const StaggerGrid: React.FC<StaggerGridProps> = ({
  children,
  className = "",
  staggerInterval = 0.085
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.16 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerInterval,
            delayChildren: 0.05
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerCardProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerCard: React.FC<StaggerCardProps> = ({ children, className = "" }) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 22, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: {
            duration: 0.48,
            ease: [0.22, 1, 0.36, 1]
          }
        }
      }}
      whileHover={{
        y: -4,
        transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const SectionDividerReveal: React.FC<{ className?: string }> = ({ className = "" }) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={`h-px w-full bg-slate-200/80 ${className}`} />;
  }

  return (
    <motion.div
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      style={{ originX: 0 }}
      className={`h-px w-full bg-gradient-to-r from-blue-600/35 via-indigo-500/25 to-transparent ${className}`}
    />
  );
};

interface CountUpNumberProps {
  value: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

export const CountUpNumber: React.FC<CountUpNumberProps> = ({
  value,
  suffix = "",
  durationMs = 950,
  className = ""
}) => {
  const shouldReduceMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.35 });
  const hasAnimatedRef = useRef(false);
  const [displayValue, setDisplayValue] = useState<number>(shouldReduceMotion ? value : 0);

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayValue(value);
      return;
    }

    if (!isInView) return;

    // Animate from 0 on first viewport entry; if target updates dynamically afterwards, settle cleanly.
    const from = hasAnimatedRef.current ? displayValue : 0;
    hasAnimatedRef.current = true;

    let frameId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + (value - from) * eased);
      setDisplayValue(next);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [isInView, value, durationMs, shouldReduceMotion]);

  const formatted = new Intl.NumberFormat().format(displayValue);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {formatted}
      {suffix}
    </span>
  );
};

interface AnimatedScoreProps {
  value: number;
  suffix?: string;
  className?: string;
}

export const AnimatedScore: React.FC<AnimatedScoreProps> = ({
  value,
  suffix = "",
  className = ""
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(shouldReduceMotion ? value : 0);

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayValue(value);
      return;
    }

    let frameId: number;
    const start = performance.now();
    const duration = 650;
    const from = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, shouldReduceMotion]);

  return (
    <span className={`tabular-nums ${className}`}>
      {new Intl.NumberFormat().format(displayValue)}
      {suffix}
    </span>
  );
};

interface AnimatedProgressRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  accentColor?: string;
  label?: string;
  sublabel?: string;
  displayText?: string;
  isNeutral?: boolean;
}

export const AnimatedProgressRing: React.FC<AnimatedProgressRingProps> = ({
  score,
  size = 136,
  strokeWidth = 10,
  accentColor = "#0f766e",
  label,
  sublabel,
  displayText,
  isNeutral = false
}) => {
  const shouldReduceMotion = useReducedMotion();
  const clamped = isNeutral ? 0 : Math.max(0, Math.min(100, score));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-700"
          strokeWidth={strokeWidth}
        />
        {!isNeutral && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={accentColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={
              shouldReduceMotion
                ? { strokeDashoffset: targetOffset }
                : { strokeDashoffset: circumference }
            }
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        {displayText ? (
          <div className="text-sm sm:text-base font-bold text-slate-600 dark:text-slate-300 leading-tight font-heading">
            {displayText}
          </div>
        ) : (
          <div className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white leading-none tracking-tight tabular-nums font-heading">
            <AnimatedScore value={clamped} suffix={label === "%" ? "%" : ""} />
          </div>
        )}
        {sublabel && (
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1.5">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

interface ParsingProgressOverlayProps {
  stages: string[];
  activeStageIndex: number;
  title: string;
}

export const ParsingProgressOverlay: React.FC<ParsingProgressOverlayProps> = ({
  stages,
  activeStageIndex,
  title
}) => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Loader2 className="w-5 h-5 text-teal-700 dark:text-teal-400 animate-spin" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
        </div>
        <span className="text-sm font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          {Math.min(100, Math.round(((activeStageIndex + 1) / stages.length) * 100))}%
        </span>
      </div>

      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-teal-700 to-teal-500 rounded-full"
          initial={{ width: "12%" }}
          animate={{
            width: `${Math.min(100, ((activeStageIndex + 1) / stages.length) * 100)}%`
          }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {stages.map((stage, idx) => {
          const isDone = idx < activeStageIndex;
          const isCurrent = idx === activeStageIndex;
          return (
            <div
              key={stage}
              className={`flex items-center gap-2.5 text-sm px-3.5 py-2.5 rounded-lg border transition-colors ${
                isDone
                  ? "bg-teal-50/70 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800/70 text-teal-900 dark:text-teal-200"
                  : isCurrent
                  ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/70 text-blue-900 dark:text-blue-200 font-medium"
                  : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-700/60 text-slate-400 dark:text-slate-500"
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
              ) : (
                <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />
              )}
              <span className="truncate">{stage}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SkeletonCard: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 animate-pulse">
    <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className={`h-3.5 bg-slate-100 dark:bg-slate-800/70 rounded ${idx === lines - 1 ? "w-2/3" : "w-full"}`}
      />
    ))}
  </div>
);

export const StaggerSection: React.FC<{
  children: React.ReactNode;
  className?: string;
  staggerInterval?: number;
}> = ({ children, className = "", staggerInterval = 0.055 }) => {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerInterval,
            delayChildren: 0.02
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const ExpandCollapse: React.FC<{
  open: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({ open, children, className = "" }) => {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return open ? <div className={className}>{children}</div> : null;
  }
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const AnimatedBarFill: React.FC<{
  percent: number;
  className?: string;
  trackClassName?: string;
  heightClass?: string;
}> = ({
  percent,
  className = "bg-teal-600 dark:bg-teal-500",
  trackClassName = "bg-slate-100 dark:bg-slate-800",
  heightClass = "h-2"
}) => {
  const shouldReduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className={`w-full ${heightClass} ${trackClassName} rounded-full overflow-hidden`}>
      <motion.div
        className={`h-full rounded-full ${className}`}
        initial={shouldReduceMotion ? { width: `${clamped}%` } : { width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  );
};

export const ModalSurface: React.FC<{
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, children, maxWidthClass = "max-w-lg" }) => {
  const shouldReduceMotion = useReducedMotion();
  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
      >
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.97, y: 6 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className={`relative w-full ${maxWidthClass} bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden`}
        >
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

