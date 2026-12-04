import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion
} from "motion/react";
import {
  GraduationCap,
  Workflow,
  Building2,
  Layers,
  HelpCircle
} from "lucide-react";
import {
  Dock,
  DockIcon,
  DockItem,
  DockLabel
} from "@/components/motion-primitives/dock";
import { useCandidate } from "@/src/context/CandidateContext";

/* -------------------------------------------------------------------------- */
/* Controlled 3D Hover Tilt Panel (desktop fine pointer only)                 */
/* -------------------------------------------------------------------------- */
interface HoverTiltPanelProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

export const HoverTiltPanel: React.FC<HoverTiltPanelProps> = ({
  children,
  className = "",
  maxTiltDeg = 2.2
}) => {
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springCfg = { stiffness: 220, damping: 24, mass: 0.5 };
  const rotateX = useSpring(
    useTransform(mouseY, [-0.5, 0.5], [maxTiltDeg, -maxTiltDeg]),
    springCfg
  );
  const rotateY = useSpring(
    useTransform(mouseX, [-0.5, 0.5], [-maxTiltDeg, maxTiltDeg]),
    springCfg
  );

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div style={{ perspective: 1100 }} className={className}>
      <motion.div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="w-full h-full"
      >
        {children}
      </motion.div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* In-View UI Showcase Reveal (opacity + subtle scale + blur)                 */
/* -------------------------------------------------------------------------- */
interface InViewShowcaseRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export const InViewShowcaseReveal: React.FC<InViewShowcaseRevealProps> = ({
  children,
  className = "",
  delay = 0
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 16, filter: "blur(5px)" }}
      whileInView={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* Animated Segmented Tabs with Spring Layout Indicator                       */
/* -------------------------------------------------------------------------- */
export interface SegmentedTabItem<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

interface AnimatedSegmentedTabsProps<T extends string> {
  items: SegmentedTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  layoutGroupId: string;
  className?: string;
}

export function AnimatedSegmentedTabs<T extends string>({
  items,
  activeId,
  onChange,
  layoutGroupId,
  className = ""
}: AnimatedSegmentedTabsProps<T>) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl ${className}`}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={`relative px-3.5 py-1.5 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer z-10 ${
              isActive
                ? "text-[#0F172A] dark:text-white"
                : "text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutGroupId}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-lg shadow-xs border border-slate-200/80 dark:border-slate-700 -z-10"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive
                      ? "text-teal-700 dark:text-teal-400"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Compact Floating Application Dock (Synced with Navbar + Scroll Spy)        */
/* -------------------------------------------------------------------------- */
interface MeritRadarFloatingDockProps {
  onScrollToSection: (sectionId: string) => void;
}

export const MeritRadarFloatingDock: React.FC<MeritRadarFloatingDockProps> = ({
  onScrollToSection
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDemoMode, exitDemoMode } = useCandidate();
  const [activeKey, setActiveKey] = useState<string>(() => {
    if (location.pathname.startsWith("/company")) return "company-portal";
    if (location.pathname.startsWith("/candidate")) return "student-workspace";
    return "how-it-works";
  });

  useEffect(() => {
    if (location.pathname !== "/") {
      if (location.pathname.startsWith("/company")) {
        setActiveKey("company-portal");
      } else if (location.pathname.startsWith("/candidate")) {
        setActiveKey("student-workspace");
      }
      return;
    }

    const trackedSections: { id: string; key: string }[] = [
      { id: "how-it-works", key: "how-it-works" },
      { id: "career-intelligence", key: "platform" },
      { id: "faqs", key: "faqs" }
    ];

    const syncActiveSectionFromScroll = () => {
      const anchorY = window.innerHeight * 0.35;
      let matchedKey = "how-it-works";
      for (const section of trackedSections) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorY) {
          matchedKey = section.key;
        }
      }
      setActiveKey(matchedKey);
    };

    syncActiveSectionFromScroll();
    window.addEventListener("scroll", syncActiveSectionFromScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncActiveSectionFromScroll);
  }, [location.pathname]);

  const dockItems = [
    {
      key: "how-it-works",
      label: "How It Works",
      icon: Workflow,
      action: () => {
        setActiveKey("how-it-works");
        onScrollToSection("how-it-works");
      }
    },
    {
      key: "platform",
      label: "Platform",
      icon: Layers,
      action: () => {
        setActiveKey("platform");
        onScrollToSection("career-intelligence");
      }
    },
    {
      key: "faqs",
      label: "FAQs",
      icon: HelpCircle,
      action: () => {
        setActiveKey("faqs");
        onScrollToSection("faqs");
      }
    },
    {
      key: "student-workspace",
      label: "Student Workspace",
      icon: GraduationCap,
      action: () => {
        setActiveKey("student-workspace");
        if (isDemoMode) exitDemoMode(true);
        navigate("/candidate/dashboard");
      }
    },
    {
      key: "company-portal",
      label: "Company Portal",
      icon: Building2,
      action: () => {
        setActiveKey("company-portal");
        navigate("/company/login");
      }
    }
  ];

  return (
    <div
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 pointer-events-none max-w-[calc(100vw-1rem)]"
      aria-label="Quick navigation dock"
    >
      <div className="pointer-events-auto">
        <Dock
          panelHeight={54}
          baseSize={40}
          magnification={54}
          distance={105}
          ariaLabel="MeritRadar quick navigation dock"
          className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700 shadow-lg shadow-slate-900/12 px-2.5 sm:px-3.5 rounded-2xl"
        >
          {dockItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeKey === item.key;
            return (
              <DockItem
                key={item.key}
                onClick={item.action}
                ariaLabel={item.label}
                ariaCurrent={isSelected ? "location" : undefined}
                active={isSelected}
                className={`rounded-xl border cursor-pointer transition-[background-color,border-color,color,box-shadow] duration-150 ${
                  isSelected
                    ? "bg-teal-50 dark:bg-teal-950/75 border-[#0f766e] dark:border-teal-400 text-[#0f766e] dark:text-teal-300 shadow-xs hover:bg-teal-100/90 dark:hover:bg-teal-900/80 hover:shadow-md hover:ring-2 hover:ring-teal-500/25"
                    : "bg-slate-50 dark:bg-slate-800 border-slate-200/90 dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:bg-teal-50/90 dark:hover:bg-slate-700/90 hover:text-[#0f766e] dark:hover:text-teal-300 hover:border-teal-500/70 dark:hover:border-teal-400 hover:shadow-md"
                }`}
              >
                <DockLabel className="bg-[#0F172A] dark:bg-slate-800 text-white border-slate-800 dark:border-slate-700 font-semibold">
                  {item.label}
                </DockLabel>
                <DockIcon>
                  <Icon className="w-[18px] h-[18px]" />
                </DockIcon>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#0f766e] dark:bg-teal-400"
                  />
                )}
              </DockItem>
            );
          })}
        </Dock>
      </div>
    </div>
  );
};
