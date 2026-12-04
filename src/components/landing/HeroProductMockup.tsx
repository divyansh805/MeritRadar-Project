import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  FileText,
  ScanSearch,
  Network,
  Radar,
  Building2,
  CheckCircle2,
  AlertCircle,
  Pause,
  Play,
  Layers
} from "lucide-react";
import { HoverTiltPanel } from "@/src/components/landing/SurakshaMotionPrimitives";

const WORKFLOW_STAGES = [
  { id: 0, shortLabel: "1. JD Input" },
  { id: 1, shortLabel: "2. Skill Extraction" },
  { id: 2, shortLabel: "3. Intelligence Map" },
  { id: 3, shortLabel: "4. Results" }
] as const;

const EXTRACTED_SKILLS = [
  { name: "Java", priority: "Core" },
  { name: "DSA", priority: "Core" },
  { name: "SQL", priority: "Core" },
  { name: "React", priority: "Frontend" },
  { name: "Problem Solving", priority: "Analytical" }
] as const;

const GRAPH_SKILL_NODES = [
  { id: "java", label: "Java · Backend", y: 18 },
  { id: "dsa", label: "DSA · Algorithms", y: 46 },
  { id: "sql", label: "SQL · Databases", y: 74 },
  { id: "react", label: "React · UI", y: 102 }
] as const;

const GRAPH_ROLE_NODES = [
  {
    id: "swe",
    label: "Software Engineering",
    sub: "Direct Match",
    y: 22,
    dotColor: "#0f766e"
  },
  {
    id: "product",
    label: "Platform & Product",
    sub: "Hidden Title",
    y: 60,
    dotColor: "#7c3aed"
  },
  {
    id: "cloud",
    label: "Cloud Systems",
    sub: "Gap: Docker",
    y: 98,
    dotColor: "#d97706"
  }
] as const;

const RESULT_CARDS = [
  {
    bucket: "Direct Match",
    role: "Software Developer",
    company: "Enterprise Cloud Platforms",
    match: "89%",
    matched: "Java, DSA, SQL",
    missing: "Core stack aligned",
    isGap: false,
    badgeClass: "bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800"
  },
  {
    bucket: "Hidden Opportunities",
    role: "Platform Product Engineer",
    company: "FinTech Analytics Systems",
    match: "81%",
    matched: "React, SQL, Problem Solving",
    missing: "API telemetry basics",
    isGap: true,
    badgeClass: "bg-violet-50 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 border-violet-200 dark:border-violet-800"
  },
  {
    bucket: "Almost Eligible",
    role: "Cloud Application Engineer",
    company: "Distributed Data Systems",
    match: "74%",
    matched: "Java, SQL, DSA",
    missing: "Docker workflow",
    isGap: true,
    badgeClass: "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
  }
] as const;

export const HeroProductMockup: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const [stage, setStage] = useState<number>(shouldReduceMotion ? 3 : 0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (shouldReduceMotion || isPaused) {
      if (shouldReduceMotion) setStage(3);
      return;
    }

    // Deliberate, readable pacing across JD -> Skills -> Mapping Graph -> Results
    const timings = [2400, 2500, 3100, 3800];
    const timer = setTimeout(() => {
      setStage((prev) => (prev + 1) % WORKFLOW_STAGES.length);
    }, timings[stage] ?? 2600);

    return () => clearTimeout(timer);
  }, [stage, isPaused, shouldReduceMotion]);

  const showSkills = stage >= 1;
  const showNetwork = stage >= 2;
  const showResults = stage >= 3;

  return (
    <div className="w-full max-w-[650px] ml-auto">
      <HoverTiltPanel maxTiltDeg={2.0}>
        <div
          className="relative bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-lg shadow-slate-900/8 dark:shadow-slate-950/60 overflow-hidden"
          aria-label="4-stage interactive MeritRadar workflow preview"
        >
          {/* Compact Application Chrome */}
          <div className="px-4 py-2.5 bg-[#0F172A] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-5 h-5 rounded-md bg-[#0f766e] flex items-center justify-center shrink-0">
                <Radar className="w-3 h-3 text-white" />
              </div>
              <span className="text-xs font-bold tracking-tight font-heading truncate">
                MeritRadar Intelligence Preview
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline text-[11px] text-slate-300">
                Illustrative Sample Data
              </span>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? "Play workflow preview" : "Pause workflow preview"}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/15 text-[11px] text-slate-200 cursor-pointer transition-colors"
              >
                {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{isPaused ? "Play" : "Pause"}</span>
              </button>
            </div>
          </div>

          {/* Compact 4-Stage Scrubber + Animated Progress Bar */}
          <div className="bg-slate-50 dark:bg-slate-900/95 border-b border-slate-200/80 dark:border-slate-800">
            <div className="px-3 py-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {WORKFLOW_STAGES.map((item) => {
                const active = stage === item.id;
                const completed = stage > item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setStage(item.id);
                      setIsPaused(true);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold text-left transition-colors cursor-pointer truncate ${
                      active
                        ? "bg-[#0F172A] dark:bg-teal-600 text-white"
                        : completed
                        ? "bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800"
                        : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:text-[#0F172A] dark:hover:text-white"
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>
            <div className="h-[2.5px] w-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <motion.div
                initial={false}
                animate={{ scaleX: (stage + 1) / WORKFLOW_STAGES.length }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                }
                style={{ originX: 0 }}
                className="h-full w-full bg-gradient-to-r from-blue-600 via-[#0f766e] to-violet-600"
              />
            </div>
          </div>

          {/* Compact Workspace Canvas */}
          <div className="p-3 sm:p-3.5 bg-[#F8FAFC] dark:bg-[#0B1220] space-y-2.5">
            {/* Row 1: JD Input & Extracted Blue Skill Tags side-by-side on desktop */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              {/* Stage 1: JD Input */}
              <div
                className={`sm:col-span-6 relative bg-white dark:bg-slate-900 border rounded-xl p-2.5 space-y-1 overflow-hidden transition-colors ${
                  stage === 0 ? "border-[#0f766e] dark:border-teal-500 shadow-2xs" : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-bold text-[#0F172A] dark:text-white inline-flex items-center gap-1 font-heading">
                    <FileText className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                    <span>JD Input (Sample)</span>
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">0–2 yrs · CS</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                  <strong className="text-[#0F172A] dark:text-white">Software Developer:</strong> Build React interfaces, Java APIs, SQL schemas &amp; solve algorithmic problems.
                </p>

                {stage === 0 && !shouldReduceMotion && (
                  <motion.div
                    initial={{ x: "-100%" }}
                    animate={{ x: "140%" }}
                    transition={{ duration: 1.8, ease: "easeInOut" }}
                    aria-hidden="true"
                    className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-teal-500/15 to-transparent pointer-events-none"
                  />
                )}
              </div>

              {/* Stage 2: Extracted Electric Blue Skills */}
              <div
                className={`sm:col-span-6 bg-white dark:bg-slate-900 border rounded-xl p-2.5 space-y-1.5 transition-colors ${
                  stage === 1 ? "border-blue-600 dark:border-blue-500 shadow-2xs" : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#0F172A] dark:text-white inline-flex items-center gap-1 font-heading">
                    <ScanSearch className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Extracted Skills</span>
                  </span>
                  <span className="text-blue-700 dark:text-blue-400 font-semibold tabular-nums">
                    {showSkills ? "5 signals" : "Ready"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1">
                  {EXTRACTED_SKILLS.map((skill, idx) => (
                    <motion.span
                      key={skill.name}
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.35 }}
                      animate={{ opacity: showSkills ? 1 : 0.4 }}
                      transition={{
                        duration: 0.3,
                        delay: shouldReduceMotion ? 0 : showSkills ? idx * 0.1 : 0
                      }}
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold transition-colors ${
                        showSkills
                          ? "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400"
                      }`}
                    >
                      {skill.name}
                    </motion.span>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 2: Meaningful Stage 3 Intelligence Mapping Graph (Blue -> Teal -> Violet + Amber) */}
            <div
              className={`bg-white dark:bg-slate-900 border rounded-xl p-2.5 space-y-1.5 transition-colors ${
                stage === 2 ? "border-violet-600 dark:border-violet-500 shadow-2xs" : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#0F172A] dark:text-white inline-flex items-center gap-1.5 font-heading">
                  <Network className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  <span>Skill-to-Role Intelligence Mapping</span>
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  <span className="text-blue-700 dark:text-blue-400 font-semibold">Skills</span> →{" "}
                  <span className="text-[#0f766e] dark:text-teal-400 font-semibold">Engine</span> →{" "}
                  <span className="text-violet-700 dark:text-violet-400 font-semibold">Roles</span>
                </span>
              </div>

              <div className="grid grid-cols-12 items-center gap-1.5">
                {/* Left: Individual Blue Skill Nodes */}
                <div className="col-span-4 space-y-1">
                  {GRAPH_SKILL_NODES.map((node, idx) => (
                    <motion.div
                      key={node.id}
                      animate={{ opacity: showNetwork ? 1 : 0.55 }}
                      transition={{ duration: 0.3, delay: idx * 0.06 }}
                      className={`px-2 py-1 rounded-md border text-[11px] font-semibold flex items-center justify-between transition-colors ${
                        showNetwork
                          ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <span className="truncate">{node.label}</span>
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0"
                      />
                    </motion.div>
                  ))}
                </div>

                {/* Center: Animated SVG Paths & Teal MeritRadar Hub */}
                <div className="col-span-4">
                  <svg
                    viewBox="0 0 180 120"
                    className="w-full h-[106px] overflow-visible"
                    aria-hidden="true"
                  >
                    {/* Left Blue Paths into Central Teal Node */}
                    {GRAPH_SKILL_NODES.map((node, idx) => {
                      const d = `M 0 ${node.y} C 42 ${node.y}, 46 60, 74 60`;
                      return (
                        <g key={node.id}>
                          <path d={d} fill="none" className="stroke-slate-200 dark:stroke-slate-700" strokeWidth="1.6" />
                          <motion.path
                            d={d}
                            fill="none"
                            stroke="#2563eb"
                            strokeWidth="2"
                            strokeLinecap="round"
                            initial={{ pathLength: shouldReduceMotion ? 1 : 0 }}
                            animate={{ pathLength: showNetwork ? 1 : 0 }}
                            transition={{
                              duration: 0.7,
                              delay: shouldReduceMotion ? 0 : idx * 0.12
                            }}
                          />
                        </g>
                      );
                    })}

                    {/* Right Paths from Teal Hub into Violet / Teal / Amber Role Nodes */}
                    {GRAPH_ROLE_NODES.map((role, idx) => {
                      const d = `M 106 60 C 134 60, 138 ${role.y}, 180 ${role.y}`;
                      return (
                        <g key={role.id}>
                          <path d={d} fill="none" className="stroke-slate-200 dark:stroke-slate-700" strokeWidth="1.6" />
                          <motion.path
                            d={d}
                            fill="none"
                            stroke={idx === 2 ? "#d97706" : idx === 1 ? "#7c3aed" : "#0f766e"}
                            strokeWidth="2"
                            strokeLinecap="round"
                            initial={{ pathLength: shouldReduceMotion ? 1 : 0 }}
                            animate={{ pathLength: showNetwork ? 1 : 0 }}
                            transition={{
                              duration: 0.75,
                              delay: shouldReduceMotion ? 0 : 0.45 + idx * 0.15
                            }}
                          />
                        </g>
                      );
                    })}

                    {/* Central MeritRadar Teal Intelligence Node */}
                    <circle
                      cx="90"
                      cy="60"
                      r="20"
                      fill="#0f766e"
                      stroke={showNetwork ? "#99f6e4" : "#cbd5e1"}
                      strokeWidth="3"
                    />
                    <text
                      x="90"
                      y="58"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="6.6"
                      fontWeight="700"
                    >
                      MeritRadar
                    </text>
                    <text
                      x="90"
                      y="67"
                      textAnchor="middle"
                      fill="#ccfbf1"
                      fontSize="6.2"
                      fontWeight="600"
                    >
                      Engine
                    </text>
                  </svg>
                </div>

                {/* Right: Violet Role Category & Amber Gap Nodes */}
                <div className="col-span-4 space-y-1.5">
                  {GRAPH_ROLE_NODES.map((role, idx) => (
                    <motion.div
                      key={role.id}
                      animate={{ opacity: showNetwork ? 1 : 0.55 }}
                      transition={{ duration: 0.3, delay: 0.25 + idx * 0.08 }}
                      className={`px-2 py-1 rounded-md border text-[11px] transition-colors ${
                        showNetwork
                          ? idx === 2
                            ? "bg-amber-50/90 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200"
                            : idx === 1
                            ? "bg-violet-50/90 dark:bg-violet-950/60 border-violet-200 dark:border-violet-800 text-violet-900 dark:text-violet-200"
                            : "bg-teal-50/90 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <div className="font-semibold truncate">{role.label}</div>
                      <div
                        className={`text-[10px] font-medium truncate ${
                          idx === 2
                            ? "text-amber-700 dark:text-amber-300"
                            : idx === 1
                            ? "text-violet-700 dark:text-violet-300"
                            : "text-[#0f766e] dark:text-teal-300"
                        }`}
                      >
                        {role.sub}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 3: Stage 4 Opportunity Results */}
            <div
              className={`bg-white dark:bg-slate-900 border rounded-xl p-2.5 space-y-1.5 transition-colors ${
                stage === 3 ? "border-[#0f766e] dark:border-teal-500 shadow-2xs" : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#0F172A] dark:text-white inline-flex items-center gap-1.5 font-heading">
                  <Radar className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                  <span>Opportunity Results (Sample Matches)</span>
                </span>
                <span className="text-slate-500 dark:text-slate-400">Not active vacancies</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {RESULT_CARDS.map((card, idx) => (
                  <motion.div
                    key={card.bucket}
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.45 }}
                    animate={{ opacity: showResults ? 1 : 0.5 }}
                    transition={{
                      duration: 0.35,
                      delay: shouldReduceMotion ? 0 : showResults ? idx * 0.1 : 0
                    }}
                    className="bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/70 rounded-lg p-2 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border truncate ${card.badgeClass}`}
                      >
                        {card.bucket}
                      </span>
                      <span
                        className={`text-sm font-bold font-heading tabular-nums ${
                          idx === 0
                            ? "text-[#0f766e] dark:text-teal-400"
                            : idx === 1
                            ? "text-violet-700 dark:text-violet-400"
                            : "text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {card.match}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                      {card.role}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                      <Building2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">{card.company}</span>
                    </div>
                    <div className="pt-1 border-t border-slate-200/80 dark:border-slate-700/70 text-[10px] flex items-center gap-1 truncate">
                      {card.isGap ? (
                        <>
                          <AlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span className="text-amber-800 dark:text-amber-300 truncate">{card.missing}</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-[#0f766e] dark:text-teal-400 shrink-0" />
                          <span className="text-teal-800 dark:text-teal-300 truncate">{card.matched}</span>
                        </>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </HoverTiltPanel>
    </div>
  );
};
