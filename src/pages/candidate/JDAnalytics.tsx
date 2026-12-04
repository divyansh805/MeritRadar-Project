import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Upload,
  ArrowRight,
  Code2,
  Plus,
  Trash2,
  MapPin,
  Briefcase,
  GraduationCap,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ListChecks,
  ShieldCheck,
  Tag,
  UserCheck,
  RefreshCw,
  Layers,
  BarChart3,
  Radar,
  FileText,
  Edit3
} from "lucide-react";
import {
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from "recharts";
import { useCandidate } from "@/src/context/CandidateContext";
import { SAMPLE_JOB_DESCRIPTIONS } from "@/src/lib/candidateApi";
import { parseDocumentFile } from "@/src/lib/documentParser";
import {
  analyzeJdViaApi,
  MAX_AI_TEXT_LENGTH,
  MIN_JD_TEXT_LENGTH,
  validateClientTextInput
} from "@/src/lib/aiClient";
import {
  levelToBloomTaxonomy,
  getRadixCategoryMeta,
  ExtractedJdSkill,
  JobDescriptionSkillResult,
  RADIX_CATEGORIES,
  RadixSkillCategory
} from "@/src/types/talentMatch";
import {
  PageTransition,
  ParsingProgressOverlay
} from "@/src/components/ui/MotionPrimitives";
import {
  FormField,
  INPUT_CLASS,
  SELECT_CLASS,
  TEXTAREA_CLASS
} from "@/src/components/ui/WorkspacePrimitives";
import { useTheme } from "@/src/context/ThemeContext";
import { PriorityBadge } from "@/src/components/ui/SkillBadge";
import { OpportunityUnlockRadar } from "@/src/components/candidate/OpportunityUnlockRadar";
import { AssessJobReadinessCard } from "@/src/components/candidate/AssessJobReadinessCard";
import { toast } from "sonner";

type JdStep = "input" | "intelligence" | "radar";

const JD_PARSING_STAGES = [
  "Reading job description document",
  "Extracting role overview, responsibilities, and qualifications",
  "Identifying must-have vs. preferred skills",
  "Mapping skills across MeritRadar career categories"
];

const JdSkillChartTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-md px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-semibold text-slate-900 dark:text-white">{item.fullName || item.name}</div>
      <div className="text-slate-600 dark:text-slate-300">
        Priority:{" "}
        <strong className={item.priority === "Required" ? "text-blue-700 dark:text-blue-400" : "text-violet-700 dark:text-violet-400"}>
          {item.priority === "Required" ? "Must-Have" : "Preferred"}
        </strong>
      </div>
      <div className="text-slate-600 dark:text-slate-300 tabular-nums">
        Target Proficiency: <strong className="text-slate-900 dark:text-white">Level {item.level}/10</strong>
      </div>
    </div>
  );
};

const CategoryChartTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-md px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-semibold text-slate-900 dark:text-white">{item.label}</div>
      <div className="text-slate-600 dark:text-slate-300 tabular-nums">
        Skills identified: <strong className="text-slate-900 dark:text-white">{item.count}</strong>
      </div>
      <div className="text-slate-600 dark:text-slate-300 tabular-nums">
        Avg target level: <strong className="text-slate-900 dark:text-white">L{item.avgLevel}/10</strong>
      </div>
    </div>
  );
};

const RatioChartTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-md px-3 py-2 text-xs">
      <span className="font-semibold text-slate-900 dark:text-white">{item.name}: </span>
      <span className="tabular-nums text-slate-600 dark:text-slate-300">{item.value} skills</span>
    </div>
  );
};

export const JDAnalytics: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDark } = useTheme();
  const {
    candidate,
    isDemoMode,
    savedJds,
    saveNewJd,
    removeSavedJd,
    activeJd,
    setActiveJd,
    updateWorkflowState,
    assessedSkills,
    jobReadinessReports
  } = useCandidate();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const initialStepFromUrl = (): JdStep => {
    const viewParam = searchParams.get("view") || searchParams.get("step");
    if (viewParam === "radar" && activeJd) return "radar";
    if (viewParam === "intelligence" && activeJd) return "intelligence";
    return "input";
  };

  const [activeStep, setActiveStep] = useState<JdStep>(initialStepFromUrl);
  const [inputMode, setInputMode] = useState<"paste" | "upload">("paste");
  const [rawJdText, setRawJdText] = useState<string>(() => {
    return activeJd?.rawDescription || "";
  });
  const [optionalTitle, setOptionalTitle] = useState<string>("");
  const [optionalCompany, setOptionalCompany] = useState<string>("");

  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsingStageIdx, setParsingStageIdx] = useState(0);

  const [activeAnalysis, setActiveAnalysis] = useState<JobDescriptionSkillResult | null>(() => {
    return activeJd || null;
  });

  // Inline quick-add competency state
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCat, setNewSkillCat] = useState<RadixSkillCategory>("SWE");
  const [newSkillImportance, setNewSkillImportance] = useState<"required" | "preferred">("required");
  const [newSkillLevel, setNewSkillLevel] = useState(6);

  useEffect(() => {
    const viewParam = searchParams.get("view") || searchParams.get("step");
    if (viewParam === "radar" && (activeAnalysis || activeJd)) {
      setActiveStep("radar");
    } else if (viewParam === "intelligence" && (activeAnalysis || activeJd)) {
      setActiveStep("intelligence");
    } else {
      setActiveStep("input");
    }
  }, [searchParams, activeAnalysis, activeJd]);

  useEffect(() => {
    if (activeJd) {
      if (activeJd.id !== activeAnalysis?.id) {
        setActiveAnalysis(activeJd);
        setRawJdText(activeJd.rawDescription || "");
      }
    } else if (activeAnalysis || rawJdText) {
      setActiveAnalysis(null);
      setRawJdText("");
      setOptionalTitle("");
      setOptionalCompany("");
      setUploadedFileName(null);
      setUploadError(null);
      setActiveStep("input");
    }
  }, [activeJd]);

  const switchStep = (step: JdStep) => {
    if (step !== "input" && !activeAnalysis) {
      toast.info(
        isDemoMode
          ? "Paste or upload a job description (or pick an example) first."
          : "Paste or upload your job description first."
      );
      setActiveStep("input");
      return;
    }
    setActiveStep(step);
    const next = new URLSearchParams(searchParams);
    if (step === "radar") {
      next.set("view", "radar");
      next.delete("step");
    } else if (step === "intelligence") {
      next.set("view", "intelligence");
      next.delete("step");
    } else {
      next.delete("view");
      next.delete("step");
    }
    setSearchParams(next, { replace: true });
  };

  const hasExistingProfile = Boolean(
    candidate.skills.length > 0 || candidate.fullName.trim() || candidate.education.length > 0
  );
  const canRunMatching = candidate.skills.length > 0 && (activeAnalysis?.skills.length ?? 0) > 0;

  const commitAnalysis = (updated: JobDescriptionSkillResult) => {
    setActiveAnalysis(updated);
    saveNewJd(updated);
    setActiveJd(updated);
  };

  const runAnalysisPipeline = async (
    textToAnalyze: string,
    sourceLabel?: string,
    titleHint?: string,
    companyHint?: string
  ) => {
    if (isProcessing) return;

    const validation = validateClientTextInput(
      textToAnalyze,
      "Job description",
      MIN_JD_TEXT_LENGTH,
      MAX_AI_TEXT_LENGTH
    );
    if (!validation.ok) {
      toast.error(validation.error || "Please provide valid job description text.");
      return;
    }

    setIsProcessing(true);
    setParsingStageIdx(0);
    setUploadError(null);

    const t1 = setTimeout(() => setParsingStageIdx(1), 160);
    const t2 = setTimeout(() => setParsingStageIdx(2), 340);
    const t3 = setTimeout(() => setParsingStageIdx(3), 520);

    try {
      const { result: extracted, rateLimited } = await analyzeJdViaApi({
        rawText: validation.text,
        titleHint: titleHint?.trim() || undefined,
        companyHint: companyHint?.trim() || undefined
      });

      commitAnalysis(extracted);
      updateWorkflowState({ jdConfirmed: true });
      setActiveStep("intelligence");
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("view", "intelligence");
      nextParams.delete("step");
      setSearchParams(nextParams, { replace: true });

      if (rateLimited) {
        toast.warning(
          "AI analysis rate limit reached (10 requests/min). Showing transparent rule-based local analysis."
        );
      } else if (extracted.skills.length === 0) {
        toast.warning(
          "No explicit technical skills were detected. Review the report or add requirements manually."
        );
      } else {
        toast.success(
          sourceLabel
            ? `Analysed ${sourceLabel}: ${extracted.jobTitle}`
            : `Job Intelligence generated for ${extracted.jobTitle}`
        );
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to analyse job description.");
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      setIsProcessing(false);
    }
  };

  const handleAnalyzeClick = () => {
    void runAnalysisPipeline(rawJdText, undefined, optionalTitle, optionalCompany);
  };

  const handleReanalyse = () => {
    const sourceText = rawJdText.trim() || activeAnalysis?.rawDescription || "";
    if (!sourceText.trim() || sourceText.trim().length < MIN_JD_TEXT_LENGTH) {
      switchStep("input");
      toast.info("Paste or upload a job description above to analyse.");
      return;
    }
    void runAnalysisPipeline(
      sourceText,
      undefined,
      optionalTitle.trim() || activeAnalysis?.jobTitle,
      optionalCompany.trim() || activeAnalysis?.companyName
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    try {
      const parsed = await parseDocumentFile(file);
      setUploadedFileName(parsed.fileName);
      setRawJdText(parsed.text);
      if (parsed.wasTruncated) {
        toast.warning(
          `${parsed.fileName} exceeded ${MAX_AI_TEXT_LENGTH.toLocaleString()} characters and was trimmed to fit safe analysis limits.`
        );
      }
      await runAnalysisPipeline(parsed.text, parsed.fileName, optionalTitle, optionalCompany);
    } catch (err: any) {
      const errorMsg = err?.message || "Could not read job description file.";
      setUploadError(errorMsg);
      toast.error(errorMsg);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSelectStoredJd = (jd: JobDescriptionSkillResult) => {
    setRawJdText(jd.rawDescription);
    setOptionalTitle(jd.jobTitle || "");
    setOptionalCompany(jd.companyName || "");
    setUploadedFileName(null);
    setUploadError(null);
    const isAlreadySaved = savedJds.some((s) => s.id === jd.id);
    if (isAlreadySaved) {
      setActiveAnalysis(jd);
      setActiveJd(jd);
      toast.success(`Loaded ${jd.jobTitle} (${jd.companyName})`);
    } else {
      toast.info(`Filled sample JD for ${jd.jobTitle}. Click "Analyse Job Description" to generate report.`);
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 80);
    }
  };

  const handleDeleteStoredJd = (jdId: string) => {
    removeSavedJd(jdId);
    toast.info("Removed job description from saved list.");
  };

  const handleClear = () => {
    setRawJdText("");
    setOptionalTitle("");
    setOptionalCompany("");
    setUploadedFileName(null);
    setUploadError(null);
  };

  const handleExploreAnotherJob = () => {
    handleClear();
    setInputMode("paste");
    switchStep("input");
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
  };

  const handleAddSkill = () => {
    if (!activeAnalysis) return;
    if (!newSkillName.trim()) {
      toast.error("Enter a skill or competency name.");
      return;
    }
    const bloom = levelToBloomTaxonomy(newSkillLevel);
    const newSkill: ExtractedJdSkill = {
      id: `jd-manual-${Date.now()}`,
      category: newSkillCat,
      skillName: newSkillName.trim(),
      normalizedSkill: newSkillName.trim().toLowerCase(),
      importance: newSkillImportance,
      requiredLevel: newSkillLevel,
      bloomLevel: bloom.code,
      criticality: newSkillImportance === "required" ? "High" : "Medium",
      quoteContext: "Added during requirement review"
    };
    commitAnalysis({
      ...activeAnalysis,
      skills: [...activeAnalysis.skills, newSkill]
    });
    setNewSkillName("");
    setShowAddSkill(false);
    toast.success("Skill requirement added.");
  };

  const handleRemoveRequirement = (id: string) => {
    if (!activeAnalysis) return;
    commitAnalysis({
      ...activeAnalysis,
      skills: activeAnalysis.skills.filter((s) => s.id !== id)
    });
  };

  const handleUpdateRequirement = (id: string, partial: Partial<ExtractedJdSkill>) => {
    if (!activeAnalysis) return;
    commitAnalysis({
      ...activeAnalysis,
      skills: activeAnalysis.skills.map((s) => {
        if (s.id !== id) return s;
        const newLevel = partial.requiredLevel !== undefined ? partial.requiredLevel : s.requiredLevel;
        const bloom = levelToBloomTaxonomy(newLevel);
        return {
          ...s,
          ...partial,
          requiredLevel: newLevel,
          bloomLevel: bloom.code
        };
      })
    });
  };

  // Partition skills + build chart analytics
  const {
    requiredSkills,
    preferredSkills,
    levelChartData,
    categoryChartData,
    comparisonPieData,
    avgRequiredLevel,
    avgPreferredLevel
  } = useMemo(() => {
    const req: ExtractedJdSkill[] = [];
    const pref: ExtractedJdSkill[] = [];
    const catMap = new Map<RadixSkillCategory, { count: number; totalLevel: number }>();

    const skillsList = activeAnalysis?.skills || [];
    skillsList.forEach((s) => {
      if ((s.importance || "required") === "required") req.push(s);
      else pref.push(s);

      const prev = catMap.get(s.category) || { count: 0, totalLevel: 0 };
      catMap.set(s.category, {
        count: prev.count + 1,
        totalLevel: prev.totalLevel + s.requiredLevel
      });
    });

    const levels = skillsList.slice(0, 8).map((s) => ({
      name: s.skillName.length > 16 ? s.skillName.slice(0, 14) + "…" : s.skillName,
      fullName: s.skillName,
      level: s.requiredLevel,
      priority: (s.importance || "required") === "required" ? "Required" : "Preferred"
    }));

    const categories = Array.from(catMap.entries())
      .map(([cat, stats]) => {
        const meta = getRadixCategoryMeta(cat);
        return {
          code: meta.code,
          label: meta.shortLabel,
          count: stats.count,
          avgLevel: Math.round((stats.totalLevel / stats.count) * 10) / 10,
          color: meta.color || "#0f766e"
        };
      })
      .sort((a, b) => b.count - a.count || b.avgLevel - a.avgLevel);

    const ratio = [
      { name: "Must-Have", value: req.length, color: "#2563eb" },
      { name: "Preferred", value: pref.length, color: "#7c3aed" }
    ].filter((d) => d.value > 0);

    const avgReq =
      req.length > 0
        ? Math.round((req.reduce((acc, s) => acc + s.requiredLevel, 0) / req.length) * 10) / 10
        : 0;
    const avgPref =
      pref.length > 0
        ? Math.round((pref.reduce((acc, s) => acc + s.requiredLevel, 0) / pref.length) * 10) / 10
        : 0;

    return {
      requiredSkills: req,
      preferredSkills: pref,
      levelChartData: levels,
      categoryChartData: categories,
      comparisonPieData: ratio,
      avgRequiredLevel: avgReq,
      avgPreferredLevel: avgPref
    };
  }, [activeAnalysis?.skills]);

  const derivedKeywords = useMemo(() => {
    if (!activeAnalysis) return [];
    if (activeAnalysis.importantKeywords && activeAnalysis.importantKeywords.length > 0) {
      return activeAnalysis.importantKeywords;
    }
    const fromSkills = activeAnalysis.skills.map((s) => s.normalizedSkill).filter(Boolean);
    return Array.from(new Set(fromSkills));
  }, [activeAnalysis]);

  const renderSkillRow = (skill: ExtractedJdSkill) => {
    const meta = getRadixCategoryMeta(skill.category);
    const bloom = levelToBloomTaxonomy(skill.requiredLevel);
    const isRequired = (skill.importance || "required") === "required";

    return (
      <div
        key={skill.id}
        className="py-3.5 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="min-w-0 space-y-1 flex-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              style={{ backgroundColor: meta.bgLight, color: meta.color }}
              className="text-[11px] font-mono font-bold px-2 py-0.5 rounded shrink-0"
            >
              {meta.code} · {meta.shortLabel}
            </span>
            <span className="text-[15px] font-semibold text-slate-900 dark:text-white">
              {skill.skillName}
            </span>
            <PriorityBadge importance={isRequired ? "required" : "preferred"} compact />
          </div>
          {skill.quoteContext && (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
              {skill.quoteContext}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <select
            value={skill.importance || "required"}
            onChange={(e) =>
              handleUpdateRequirement(skill.id, {
                importance: e.target.value as "required" | "preferred"
              })
            }
            aria-label={`Priority for ${skill.skillName}`}
            className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200"
          >
            <option value="required">Must-Have (3×)</option>
            <option value="preferred">Preferred (1×)</option>
          </select>

          <div className="flex items-center gap-2 w-32">
            <input
              type="range"
              min="1"
              max="10"
              value={skill.requiredLevel}
              onChange={(e) =>
                handleUpdateRequirement(skill.id, {
                  requiredLevel: parseInt(e.target.value, 10)
                })
              }
              aria-label={`Target level for ${skill.skillName}`}
              className="w-full accent-teal-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded cursor-pointer"
            />
            <span
              title={bloom.name}
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums w-12 text-right shrink-0"
            >
              L{skill.requiredLevel} ({bloom.code})
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleRemoveRequirement(skill.id)}
            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md transition-colors cursor-pointer"
            title="Remove requirement"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  const steps: Array<{ id: JdStep; number: number; label: string; icon: React.ElementType }> = [
    { id: "input", number: 1, label: "Job Description Input", icon: FileText },
    { id: "intelligence", number: 2, label: "Extracted Intelligence", icon: Sparkles },
    { id: "radar", number: 3, label: "Opportunity Unlock", icon: Radar }
  ];

  const activeStepNum = activeStep === "input" ? 1 : activeStep === "intelligence" ? 2 : 3;

  return (
    <PageTransition className="space-y-6 pb-16">
      {/* 3-Step Connected Workflow Navigation Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-1 min-w-0">
            <div className="text-[13px] font-semibold text-teal-700 dark:text-teal-400">
              Job Intelligence Workflow
            </div>
            <h1 className="font-heading text-[24px] sm:text-[28px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
              {activeStep === "input" || !activeAnalysis
                ? "Paste or Upload a Job Description"
                : activeStep === "intelligence"
                ? `${activeAnalysis.jobTitle} · Extracted Intelligence`
                : `${activeAnalysis.jobTitle} · Opportunity Unlock Radar`}
            </h1>
          </div>

          {/* Connected 3-Stage Stepper */}
          <nav aria-label="Job intelligence stages" className="w-full xl:w-auto">
            <ol className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-0">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                const isCurrent = activeStep === step.id;
                const isCompleted =
                  (step.id === "input" && Boolean(activeAnalysis) && activeStepNum > 1) ||
                  (step.id === "intelligence" && Boolean(activeAnalysis) && activeStepNum > 2);

                return (
                  <React.Fragment key={step.id}>
                    <li className="flex-1 sm:flex-initial">
                      <button
                        type="button"
                        onClick={() => switchStep(step.id)}
                        className={`w-full sm:w-auto px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                          isCurrent
                            ? "bg-teal-700 border-teal-700 text-white shadow-xs dark:bg-teal-600 dark:border-teal-500"
                            : isCompleted
                            ? "bg-teal-50/80 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800/70 text-teal-900 dark:text-teal-200 hover:bg-teal-100/70"
                            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                            isCurrent
                              ? "bg-white/20 text-white"
                              : isCompleted
                              ? "bg-teal-700 text-white dark:bg-teal-600"
                              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500"
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Icon className="w-3.5 h-3.5" />
                          )}
                        </span>
                        <span className="text-[13px] font-semibold whitespace-nowrap">
                          {step.number}. {step.label}
                        </span>
                      </button>
                    </li>
                    {idx < steps.length - 1 && (
                      <li aria-hidden="true" className="hidden sm:flex items-center px-1.5">
                        <div
                          className={`w-6 lg:w-9 h-0.5 rounded-full transition-colors ${
                            activeStepNum > step.number
                              ? "bg-teal-600 dark:bg-teal-500"
                              : "bg-slate-200 dark:bg-slate-700"
                          }`}
                        />
                      </li>
                    )}
                  </React.Fragment>
                );
              })}
            </ol>
          </nav>
        </div>

        {/* Active JD Summary Bar when viewing Step 2 or Step 3 */}
        {activeStep !== "input" && activeAnalysis && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[14px] text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/60 text-xs font-semibold text-teal-800 dark:text-teal-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Active JD</span>
              </span>
              <strong className="text-slate-900 dark:text-white">{activeAnalysis.jobTitle}</strong>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span>{activeAnalysis.companyName}</span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="tabular-nums text-[13px] text-slate-500 dark:text-slate-400">
                {activeAnalysis.skills.length} skills extracted
              </span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-xs font-semibold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
                {activeAnalysis.analysisSource === "ai"
                  ? "AI-Powered JD Analysis"
                  : "Rule-Based Local Analysis"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => switchStep("input")}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>Edit / Paste New JD</span>
              </button>
              <button
                type="button"
                onClick={handleReanalyse}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reanalyse</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PROCESSING OVERLAY */}
      {isProcessing ? (
        <ParsingProgressOverlay
          title="Generating Job Intelligence Report..."
          stages={JD_PARSING_STAGES}
          activeStageIndex={parsingStageIdx}
        />
      ) : (
        <>
          {/* STEP 1: JOB DESCRIPTION INPUT */}
          {activeStep === "input" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                    {isDemoMode
                      ? "Load a Sample Preset or Paste Your Own Job Description"
                      : "Enter Your Target Job Description"}
                  </div>
                  {!isDemoMode && (
                    <p className="text-[13px] text-slate-500 dark:text-slate-400">
                      {searchParams.get("view") === "radar" && !activeAnalysis
                        ? "Enter and analyse your own job description below first to unlock Opportunity Radar results."
                        : "Paste your own job description or upload a document below to extract required skills and generate Opportunity Radar matches."}
                    </p>
                  )}
                </div>
                {isDemoMode && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
                      Examples:
                    </span>
                    {SAMPLE_JOB_DESCRIPTIONS.slice(0, 3).map((jd) => (
                      <button
                        key={jd.id}
                        type="button"
                        onClick={() => handleSelectStoredJd(jd)}
                        className={`h-8 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          activeAnalysis?.id === jd.id
                            ? "bg-teal-700 text-white border-teal-700"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                        }`}
                      >
                        {jd.companyName.split(" ")[0]} · {jd.jobTitle.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 8 cols: Paste / Upload Input */}
                <div className="lg:col-span-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setInputMode("paste")}
                        className={`h-8 px-3.5 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer ${
                          inputMode === "paste"
                            ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        Paste Job Description
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode("upload")}
                        className={`h-8 px-3.5 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer ${
                          inputMode === "upload"
                            ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        Upload JD Document
                      </button>
                    </div>

                    {rawJdText && (
                      <button
                        type="button"
                        onClick={handleClear}
                        className="text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Clear Text</span>
                      </button>
                    )}
                  </div>

                  {uploadError && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-[13px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{uploadError}</span>
                    </div>
                  )}

                  {inputMode === "upload" && (
                    <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer bg-slate-50/60 dark:bg-slate-800/40 hover:bg-teal-50/20 dark:hover:bg-teal-950/20 transition-colors text-center">
                      <Upload className="w-7 h-7 text-slate-400 mb-2" />
                      <span className="text-[14px] font-semibold text-slate-800 dark:text-slate-200">
                        {uploadedFileName ? uploadedFileName : "Drop JD file or click to browse"}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Supports PDF (.pdf), Word (.docx), and Text (.txt) up to 10MB
                      </span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                        onChange={handleFileUpload}
                        disabled={isProcessing}
                        className="hidden"
                      />
                    </label>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <label htmlFor="jd-raw-textarea" className="font-medium text-slate-700 dark:text-slate-300">
                        {inputMode === "upload" ? "Extracted Document Text" : "Complete Job Description"}
                      </label>
                      <span
                        className={`text-xs tabular-nums ${
                          rawJdText.length > MAX_AI_TEXT_LENGTH
                            ? "text-amber-600 dark:text-amber-400 font-semibold"
                            : "text-slate-400"
                        }`}
                      >
                        {rawJdText.length.toLocaleString()} / {MAX_AI_TEXT_LENGTH.toLocaleString()} chars
                      </span>
                    </div>
                    <textarea
                      ref={textareaRef}
                      id="jd-raw-textarea"
                      rows={8}
                      value={rawJdText}
                      onChange={(e) => setRawJdText(e.target.value)}
                      placeholder="Paste your job description here..."
                      className={`${TEXTAREA_CLASS} font-mono text-[14px]`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
                    <div className="sm:col-span-4">
                      <FormField label="Job Title (optional)">
                        <input
                          type="text"
                          value={optionalTitle}
                          onChange={(e) => setOptionalTitle(e.target.value)}
                          placeholder="Auto-detected if blank"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-4">
                      <FormField label="Company Name (optional)">
                        <input
                          type="text"
                          value={optionalCompany}
                          onChange={(e) => setOptionalCompany(e.target.value)}
                          placeholder="Auto-detected if blank"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-4">
                      <button
                        type="button"
                        onClick={handleAnalyzeClick}
                        disabled={isProcessing || !rawJdText.trim()}
                        className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-xl text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>Analyse Job Description</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right 4 cols: Saved Job Descriptions Selector */}
                <div className="lg:col-span-4 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                      Saved Job Descriptions ({savedJds.length})
                    </span>
                  </div>
                  {savedJds.length === 0 ? (
                    <p className="text-[13px] text-slate-500 dark:text-slate-400">
                      Analysed jobs are saved here automatically so you can switch and compare anytime.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {savedJds.map((j) => {
                        const isCurrent = activeAnalysis?.id === j.id;
                        return (
                          <div
                            key={j.id}
                            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border transition-colors ${
                              isCurrent
                                ? "bg-teal-700 text-white border-teal-700"
                                : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectStoredJd(j);
                                switchStep("intelligence");
                              }}
                              className="flex-1 text-left min-w-0 cursor-pointer"
                            >
                              <div className="text-[14px] font-semibold truncate">{j.jobTitle}</div>
                              <div
                                className={`text-xs truncate ${
                                  isCurrent ? "text-teal-100" : "text-slate-500 dark:text-slate-400"
                                }`}
                              >
                                {j.companyName} · {j.skills.length} skills
                              </div>
                            </button>
                            {savedJds.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteStoredJd(j.id)}
                                className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                                  isCurrent
                                    ? "text-teal-100 hover:text-white"
                                    : "text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                                }`}
                                title="Delete stored JD"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: EXTRACTED INTELLIGENCE */}
          {activeStep === "intelligence" && activeAnalysis && (
            <div className="space-y-6">
              {activeAnalysis.analysisSource !== "ai" && activeAnalysis.analysisStatusNote && (
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>Analysis Mode:</strong> {activeAnalysis.analysisStatusNote}
                  </div>
                </div>
              )}

              {/* Report Header & KPIs */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-w-0">
                    <FormField label="Job Title / Role">
                      <input
                        type="text"
                        value={activeAnalysis.jobTitle}
                        onChange={(e) =>
                          commitAnalysis({ ...activeAnalysis, jobTitle: e.target.value })
                        }
                        className={`${INPUT_CLASS} font-semibold`}
                      />
                    </FormField>
                    <FormField label="Company / Organization">
                      <input
                        type="text"
                        value={activeAnalysis.companyName}
                        onChange={(e) =>
                          commitAnalysis({ ...activeAnalysis, companyName: e.target.value })
                        }
                        className={`${INPUT_CLASS} font-semibold`}
                      />
                    </FormField>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => switchStep("radar")}
                      className="h-11 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
                    >
                      <Radar className="w-4 h-4" />
                      <span>Open Opportunity Radar</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <Link
                      to="/candidate/match"
                      className="h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[14px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Compare My Skills</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* Uniform KPI Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-slate-600 dark:text-slate-300">
                        Total Identified Skills
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                        <Code2 className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="text-[26px] font-bold text-slate-900 dark:text-white font-heading tabular-nums mt-2 leading-none">
                      {activeAnalysis.skills.length}
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                      Across {categoryChartData.length} discipline{categoryChartData.length === 1 ? "" : "s"}
                    </div>
                  </div>

                  <div className="bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-slate-600 dark:text-slate-300">
                        Required (Must-Have)
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="text-[26px] font-bold text-slate-900 dark:text-white font-heading tabular-nums mt-2 leading-none">
                      {requiredSkills.length}
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                      {avgRequiredLevel > 0 ? `Avg target Level ${avgRequiredLevel}/10` : "Core requirements"}
                    </div>
                  </div>

                  <div className="bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-slate-600 dark:text-slate-300">
                        Preferred Skills
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-400 flex items-center justify-center">
                        <Sparkles className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="text-[26px] font-bold text-slate-900 dark:text-white font-heading tabular-nums mt-2 leading-none">
                      {preferredSkills.length}
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                      {avgPreferredLevel > 0 ? `Avg target Level ${avgPreferredLevel}/10` : "Bonus qualifications"}
                    </div>
                  </div>

                  <div className="bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-slate-600 dark:text-slate-300">
                        Experience &amp; Location
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center">
                        <MapPin className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="text-[17px] font-bold text-slate-900 dark:text-white font-heading mt-2 leading-snug truncate">
                      {activeAnalysis.experienceLevel || "Not specified"}
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                      {activeAnalysis.location || "Location not specified"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Job Overview 2-Column */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-5">
                  <div className="space-y-2">
                    <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                      <span>Role Summary</span>
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeAnalysis.extractedRoleSummary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs sm:text-sm text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/60">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        value={activeAnalysis.location || ""}
                        placeholder="Location not specified"
                        onChange={(e) =>
                          commitAnalysis({ ...activeAnalysis, location: e.target.value })
                        }
                        aria-label="Job location"
                        className="bg-transparent w-full text-xs sm:text-sm focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs sm:text-sm text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/60">
                      <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        value={activeAnalysis.experienceLevel || ""}
                        placeholder="Experience not specified"
                        onChange={(e) =>
                          commitAnalysis({ ...activeAnalysis, experienceLevel: e.target.value })
                        }
                        aria-label="Experience requirement"
                        className="bg-transparent w-full text-xs sm:text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ListChecks className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                      <span>Key Responsibilities</span>
                    </h3>
                    {activeAnalysis.responsibilities && activeAnalysis.responsibilities.length > 0 ? (
                      <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                        {activeAnalysis.responsibilities.slice(0, 6).map((resp, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                            <span className="text-teal-600 dark:text-teal-400 font-bold mt-0.5">•</span>
                            <span>{resp}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Not explicitly specified in this job description.
                      </p>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 rounded-xl p-4 space-y-2">
                    <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>Education &amp; Experience</span>
                    </h3>
                    <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                      <div>
                        <strong className="text-slate-800 dark:text-white">Education:</strong>{" "}
                        {activeAnalysis.educationRequirements?.length
                          ? activeAnalysis.educationRequirements.join("; ")
                          : "Not specified in JD"}
                      </div>
                      <div>
                        <strong className="text-slate-800 dark:text-white">Experience:</strong>{" "}
                        {activeAnalysis.experienceLevel || "Not specified in JD"}
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 rounded-xl p-4 space-y-2">
                    <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <span>Eligibility Criteria</span>
                    </h3>
                    {activeAnalysis.eligibilityCriteria && activeAnalysis.eligibilityCriteria.length > 0 ? (
                      <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                        {activeAnalysis.eligibilityCriteria.map((item, idx) => (
                          <li key={idx}>• {item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No additional eligibility constraints detected.
                      </p>
                    )}
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 rounded-xl p-4 space-y-2">
                    <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Tag className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                      <span>Important Keywords</span>
                    </h3>
                    {derivedKeywords.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                        {derivedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="font-mono px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No keywords extracted yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Skill Analysis Table */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Code2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <span>Skill Analysis &amp; Required Proficiency Levels</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Review required (blue) and preferred (violet) competencies, adjust target levels (L1–L10), or add missing skills.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddSkill(!showAddSkill)}
                    className="px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-teal-100 dark:hover:bg-teal-950 transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Skill Requirement</span>
                  </button>
                </div>

                {showAddSkill && (
                  <div className="p-5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
                    <div className="sm:col-span-4">
                      <FormField label="Skill Name">
                        <input
                          type="text"
                          value={newSkillName}
                          onChange={(e) => setNewSkillName(e.target.value)}
                          placeholder="e.g. Kubernetes, GraphQL"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-3">
                      <FormField label="Category">
                        <select
                          value={newSkillCat}
                          onChange={(e) => setNewSkillCat(e.target.value as RadixSkillCategory)}
                          className={SELECT_CLASS}
                        >
                          {RADIX_CATEGORIES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code} — {c.shortLabel}
                            </option>
                          ))}
                        </select>
                      </FormField>
                    </div>
                    <div className="sm:col-span-3">
                      <FormField label={`Priority & Level (L${newSkillLevel})`}>
                        <div className="flex items-center gap-2">
                          <select
                            value={newSkillImportance}
                            onChange={(e) =>
                              setNewSkillImportance(e.target.value as "required" | "preferred")
                            }
                            className={`flex-1 ${SELECT_CLASS}`}
                          >
                            <option value="required">Must-Have</option>
                            <option value="preferred">Preferred</option>
                          </select>
                          <input
                            type="range"
                            min={1}
                            max={10}
                            value={newSkillLevel}
                            onChange={(e) => setNewSkillLevel(parseInt(e.target.value, 10))}
                            aria-label="New skill required level"
                            className="w-16 accent-teal-600 cursor-pointer"
                          />
                        </div>
                      </FormField>
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        onClick={handleAddSkill}
                        className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-[13px] font-semibold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}

                {/* Must-Have Skills */}
                <div className="border-b border-slate-200 dark:border-slate-800">
                  <div className="px-6 py-3 bg-blue-50/60 dark:bg-blue-950/20 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      Must-Have Skills ({requiredSkills.length})
                    </h3>
                    <span className="text-xs text-blue-700 dark:text-blue-400 font-medium">
                      Weighted 3× in Skill Matching
                    </span>
                  </div>
                  {requiredSkills.length === 0 ? (
                    <div className="p-5 text-sm text-amber-800 dark:text-amber-300 bg-amber-50/40 dark:bg-amber-950/20">
                      No mandatory technical skills detected. Use &ldquo;Add Skill Requirement&rdquo; to include requirements manually.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {requiredSkills.map(renderSkillRow)}
                    </div>
                  )}
                </div>

                {/* Preferred Skills */}
                <div>
                  <div className="px-6 py-3 bg-violet-50/60 dark:bg-violet-950/20 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      Preferred Skills ({preferredSkills.length})
                    </h3>
                    <span className="text-xs text-violet-700 dark:text-violet-400 font-medium">
                      Weighted 1× in Skill Matching
                    </span>
                  </div>
                  {preferredSkills.length === 0 ? (
                    <div className="p-5 text-sm text-slate-500 dark:text-slate-400">
                      No separate preferred skills specified in this job description.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {preferredSkills.map(renderSkillRow)}
                    </div>
                  )}
                </div>
              </div>

              {/* Visual Insights Charts */}
              {activeAnalysis.skills.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 space-y-3">
                    <div>
                      <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Required Skill Levels</span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Target proficiency (1–10 scale)
                      </p>
                    </div>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={levelChartData}
                          layout="vertical"
                          margin={{ top: 4, right: 14, left: 4, bottom: 4 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={isDark ? "#334155" : "#e2e8f0"}
                            horizontal={false}
                          />
                          <XAxis type="number" domain={[0, 10]} hide />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={106}
                            tick={{ fontSize: 11, fill: isDark ? "#cbd5e1" : "#334155" }}
                          />
                          <Tooltip content={<JdSkillChartTooltip />} />
                          <Bar dataKey="level" radius={[0, 4, 4, 0]} barSize={14}>
                            {levelChartData.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={entry.priority === "Required" ? "#2563eb" : "#7c3aed"}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 space-y-3">
                    <div>
                      <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>Skill Category Distribution</span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Skills grouped by MeritRadar discipline
                      </p>
                    </div>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={categoryChartData}
                          margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={isDark ? "#334155" : "#e2e8f0"}
                            vertical={false}
                          />
                          <XAxis
                            dataKey="code"
                            tick={{ fontSize: 11, fill: isDark ? "#cbd5e1" : "#334155" }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fontSize: 11, fill: isDark ? "#94a3b8" : "#64748b" }}
                          />
                          <Tooltip content={<CategoryChartTooltip />} />
                          <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={24}>
                            {categoryChartData.map((entry) => (
                              <Cell key={entry.code} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        Must-Have vs. Preferred
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Priority split and average proficiency demand
                      </p>
                    </div>

                    <div className="h-40 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={comparisonPieData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={42}
                            outerRadius={66}
                            paddingAngle={3}
                            strokeWidth={0}
                          >
                            {comparisonPieData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip content={<RatioChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
                      <div className="bg-blue-50/70 dark:bg-blue-950/30 rounded-lg px-3 py-2">
                        <div className="font-semibold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-blue-600" />
                          Must-Have
                        </div>
                        <div className="text-slate-700 dark:text-slate-300 tabular-nums mt-0.5">
                          {requiredSkills.length} · Avg L{avgRequiredLevel}
                        </div>
                      </div>
                      <div className="bg-violet-50/70 dark:bg-violet-950/30 rounded-lg px-3 py-2">
                        <div className="font-semibold text-violet-800 dark:text-violet-300 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-violet-600" />
                          Preferred
                        </div>
                        <div className="text-slate-700 dark:text-slate-300 tabular-nums mt-0.5">
                          {preferredSkills.length} · Avg L{avgPreferredLevel}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Part B: Assess Your Job Readiness Card */}
              <AssessJobReadinessCard
                activeJd={activeAnalysis}
                candidate={candidate}
                assessedSkills={assessedSkills}
                latestReport={jobReadinessReports.find((r) => r.jdId === activeAnalysis.id)}
              />

              {/* Step 2 Next Action Prompt -> Step 3 Opportunity Radar */}
              <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300 uppercase tracking-wider">
                    <Radar className="w-3.5 h-3.5" />
                    <span>Step 3 · Opportunity Discovery</span>
                  </div>
                  <h2 className="font-heading text-xl font-bold tracking-tight">
                    Scan 150 companies matched to these exact skills
                  </h2>
                  <p className="text-sm text-slate-300 max-w-2xl">
                    Explore Direct Matches, Hidden Cross-Sector Opportunities, and Almost Eligible companies, or compare directly with your profile.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => switchStep("radar")}
                    className="px-5 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>View Opportunity Radar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {canRunMatching ? (
                    <button
                      type="button"
                      onClick={() => navigate("/candidate/match")}
                      className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4 text-teal-300" />
                      <span>Match My Profile</span>
                    </button>
                  ) : (
                    <Link
                      to="/candidate/profile-builder"
                      className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <span>{hasExistingProfile ? "Update Profile" : "Build Profile"}</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: OPPORTUNITY UNLOCK RADAR */}
          {activeStep === "radar" && activeAnalysis && (
            <div className="space-y-6">
              <OpportunityUnlockRadar activeJd={activeAnalysis} />

              {/* Journey A Conversion Card */}
              <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                  <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight">
                    Want to know how well you match this opportunity?
                  </h2>
                  <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-2xl">
                    Compare your built profile against {activeAnalysis.jobTitle}, or run Resume Intelligence to audit your resume against any discovered company.
                  </p>
                </div>

                {canRunMatching && (
                  <div className="bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-3 flex items-center gap-2.5 text-sm text-teal-200">
                    <UserCheck className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>
                      Profile ready (<strong className="text-white">{candidate.fullName || "Your Profile"}</strong> · {candidate.skills.length} skills). Compare directly with <strong className="text-white">{activeAnalysis.jobTitle}</strong>.
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  {canRunMatching ? (
                    <button
                      type="button"
                      onClick={() => navigate("/candidate/match")}
                      className="px-5 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>See How Well I Match This Job</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <Link
                      to="/candidate/profile-builder"
                      className="px-5 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <span>{hasExistingProfile ? "Update Profile for Matching" : "Build Profile for Opportunity Matching"}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}

                  <Link
                    to={`/candidate/skills-assessment?mode=jd&jdId=${encodeURIComponent(activeAnalysis.id)}`}
                    className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-teal-400" />
                    <span>Take Skills Assessment</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleExploreAnotherJob}
                    className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Explore Another Job</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </PageTransition>
  );
};
