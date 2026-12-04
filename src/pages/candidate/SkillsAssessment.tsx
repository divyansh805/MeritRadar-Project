import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  FolderArchive,
  Info,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  UserCheck
} from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip
} from "recharts";
import { useCandidate } from "@/src/context/CandidateContext";
import { useTheme } from "@/src/context/ThemeContext";
import { useCompanies, useCompanySkills } from "@/src/lib/companyApi";
import {
  evaluateActiveJdAssessment,
  evaluateTalentCheck
} from "@/src/lib/candidateApi";
import {
  analyzeJdSkillReadiness,
  extractAssessableSkills,
  findAssessedRecord
} from "@/src/lib/skillAssessmentQuestions";
import {
  getRadixCategoryMeta,
  levelToBloomTaxonomy,
  RADIX_CATEGORIES,
  RadixSkillCategory
} from "@/src/types/talentMatch";
import {
  AnimatedProgressRing,
  AnimatedScore,
  ExpandCollapse,
  PageTransition
} from "@/src/components/ui/MotionPrimitives";
import { SelectableWorkspaceCard } from "@/src/components/ui/SelectableWorkspaceCard";
import {
  InteractiveChip,
  JobReadinessCategoryGrid,
  SELECT_CLASS
} from "@/src/components/ui/WorkspacePrimitives";
import { SkillKnowledgeCheckPanel } from "@/src/components/candidate/SkillKnowledgeCheckPanel";
import { ScrollProgress } from "@/components/motion-primitives/scroll-progress";
import { toast } from "sonner";

type MainAssessmentMode = "skills" | "jd";

const CustomRadarTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-md px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-semibold text-slate-900 dark:text-white">{point.subject}</div>
      <div className="flex items-center gap-3 tabular-nums">
        <span className="text-blue-600 dark:text-blue-400 font-semibold">
          Your Level: L{point.CandidateLevel}/10
        </span>
        <span className="text-slate-500 dark:text-slate-400 font-semibold">
          Target: L{point.RequiredLevel}/10
        </span>
      </div>
    </div>
  );
};

export const SkillsAssessment: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    candidate,
    activeJd,
    savedJds,
    setActiveJd,
    addSkill,
    updateSkill,
    saveAssessmentReport,
    assessmentReports,
    updateWorkflowState,
    assessedSkills,
    saveSkillAssessments,
    selectedAssessmentTargets,
    setSelectedAssessmentTargets,
    jobReadinessReports,
    saveJobReadinessReport
  } = useCandidate();

  const {
    data: companies = [],
    isLoading: loadingCompanies,
    isError: isCompaniesError,
    error: companiesError,
    refetch: refetchCompanies
  } = useCompanies();

  const urlMode = searchParams.get("mode");
  const urlJdId = searchParams.get("jdId");

  const [mainMode, setMainMode] = useState<MainAssessmentMode>(() =>
    urlMode === "jd" || Boolean(urlJdId) ? "jd" : "skills"
  );
  const [showBenchmarkPanel, setShowBenchmarkPanel] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number>(1);
  const [benchmarkTab, setBenchmarkTab] = useState<"results" | "calibrate">("results");
  const [savedReportId, setSavedReportId] = useState<string | null>(null);

  useEffect(() => {
    updateWorkflowState({ talentCheckVisited: true });
  }, []);

  useEffect(() => {
    if (urlMode === "jd") {
      setMainMode("jd");
    } else if (urlMode === "skills") {
      setMainMode("skills");
    }
    if (urlJdId && savedJds.length > 0) {
      const targetJd = savedJds.find((j) => j.id === urlJdId);
      if (targetJd && activeJd?.id !== targetJd.id) {
        setActiveJd(targetJd);
      }
    }
  }, [urlMode, urlJdId, savedJds]);

  useEffect(() => {
    if (activeJd?.companyName && companies.length > 0) {
      const targetLower = activeJd.companyName.toLowerCase();
      const matched = companies.find(
        (c) =>
          c.summary.name.toLowerCase().includes(targetLower.split(" ")[0]) ||
          targetLower.includes(c.summary.short_name.toLowerCase())
      );
      if (matched) {
        setSelectedCompanyId(matched.company_id);
      }
    }
  }, [activeJd?.companyName, companies]);

  const handleSwitchMainMode = (next: MainAssessmentMode) => {
    setMainMode(next);
    setSavedReportId(null);
    const params = new URLSearchParams(searchParams);
    params.set("mode", next);
    if (next === "skills") {
      params.delete("jdId");
    } else if (activeJd?.id) {
      params.set("jdId", activeJd.id);
    }
    setSearchParams(params, { replace: true });
  };

  // --- Mode A: Selectable Skills extracted from Resume / Profile ---
  const profileTargets = useMemo(
    () => extractAssessableSkills(candidate.skills),
    [candidate.skills]
  );

  const [selectedKeys, setSelectedKeys] = useState<string[]>(() => {
    if (selectedAssessmentTargets.length > 0) {
      const validSet = new Set(profileTargets.map((t) => t.key));
      const matched = selectedAssessmentTargets
        .map((t) => t.key)
        .filter((k) => validSet.has(k));
      if (matched.length > 0) return matched;
    }
    return profileTargets.map((t) => t.key);
  });

  useEffect(() => {
    setSelectedKeys((prev) => {
      const targetSet = new Set(profileTargets.map((t) => t.key));
      if (profileTargets.length === 0) return [];
      const retained = prev.filter((k) => targetSet.has(k));
      if (retained.length === 0) {
        return profileTargets.map((t) => t.key);
      }
      const newlyAdded = profileTargets
        .filter((t) => !prev.includes(t.key))
        .map((t) => t.key);
      return [...retained, ...newlyAdded];
    });
  }, [profileTargets]);

  const activeProfileTargets = useMemo(
    () => profileTargets.filter((t) => selectedKeys.includes(t.key)),
    [profileTargets, selectedKeys]
  );

  useEffect(() => {
    setSelectedAssessmentTargets(activeProfileTargets);
  }, [activeProfileTargets]);

  const groupedProfileTargets = useMemo(() => {
    const groups = new Map<RadixSkillCategory, typeof profileTargets>();
    profileTargets.forEach((t) => {
      const arr = groups.get(t.category) || [];
      arr.push(t);
      groups.set(t.category, arr);
    });
    return RADIX_CATEGORIES.filter((c) => groups.has(c.code)).map((meta) => ({
      meta,
      items: groups.get(meta.code)!
    }));
  }, [profileTargets]);

  const toggleSkillSelection = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // --- Mode B: JD vs Profile Comparison ---
  const jdBreakdown = useMemo(() => {
    if (!activeJd) return null;
    return analyzeJdSkillReadiness(candidate, activeJd, assessedSkills);
  }, [candidate, activeJd, assessedSkills]);

  // --- Optional 12-Discipline Industry / Job Benchmark Radar ---
  const selectedCompany = useMemo(() => {
    return companies.find((c) => c.company_id === selectedCompanyId) || companies[0];
  }, [companies, selectedCompanyId]);

  const {
    data: skillsData,
    isLoading: loadingSkills,
    isError: isSkillsError,
    error: skillsError,
    refetch: refetchSkills
  } = useCompanySkills(selectedCompanyId);

  const activeJdCheck = useMemo(() => {
    if (!activeJd || activeJd.skills.length === 0) return null;
    return evaluateActiveJdAssessment(candidate, activeJd);
  }, [candidate, activeJd]);

  const companyCheck = useMemo(() => {
    if (!skillsData?.skills?.length) return null;
    return evaluateTalentCheck(
      candidate,
      selectedCompanyId,
      selectedCompany?.summary?.name || "Target Company",
      skillsData.skills
    );
  }, [candidate, selectedCompanyId, selectedCompany, skillsData]);

  const useJdBenchmark = mainMode === "jd" && Boolean(activeJdCheck);
  const checkResult = useJdBenchmark ? activeJdCheck : companyCheck;

  const targetLabel =
    useJdBenchmark && activeJd
      ? `${activeJd.jobTitle} (${activeJd.companyName})`
      : selectedCompany?.summary?.name || "Company Benchmark";

  const evaluatedCategories = useMemo(() => {
    if (!checkResult) return [];
    return [...checkResult.strengths, ...checkResult.gaps].sort((a, b) =>
      a.categoryName.localeCompare(b.categoryName)
    );
  }, [checkResult]);

  const calibratedCount = useMemo(() => {
    return evaluatedCategories.filter((item) =>
      candidate.skills.some((s) => s.category === item.category)
    ).length;
  }, [evaluatedCategories, candidate.skills]);

  const radarChartData = useMemo(() => {
    if (useJdBenchmark && activeJdCheck) {
      const allItems = [...activeJdCheck.strengths, ...activeJdCheck.gaps];
      return allItems.map((item) => {
        const meta = getRadixCategoryMeta(item.category);
        return {
          subject: meta.shortLabel,
          RequiredLevel: item.companyRequiredLevel,
          CandidateLevel: item.candidateLevel
        };
      });
    }

    if (!skillsData?.skills) return [];
    return skillsData.skills.map((compSkill) => {
      const code = (
        compSkill.skill_set_name.includes("Coding")
          ? "COD"
          : compSkill.skill_set_name.includes("Structures")
          ? "DSA"
          : compSkill.skill_set_name.includes("Aptitude")
          ? "APTI"
          : compSkill.skill_set_name.includes("Communication")
          ? "COMM"
          : compSkill.skill_set_name.includes("Design") && compSkill.skill_set_id === 5
          ? "OOD"
          : compSkill.skill_set_name.includes("AI")
          ? "AI"
          : compSkill.skill_set_name.includes("Database")
          ? "SQL"
          : compSkill.skill_set_name.includes("System")
          ? "SYSD"
          : compSkill.skill_set_name.includes("Cloud")
          ? "CLOUD"
          : compSkill.skill_set_name.includes("Software")
          ? "SWE"
          : compSkill.skill_set_name.includes("Network")
          ? "NETW"
          : "OS"
      ) as RadixSkillCategory;

      const meta = getRadixCategoryMeta(code);
      const candInCat = candidate.skills.filter((s) => s.category === meta.code);
      const candLevel =
        candInCat.length > 0 ? Math.max(...candInCat.map((s) => s.proficiencyLevel)) : 1;

      return {
        subject: meta.shortLabel,
        RequiredLevel: compSkill.required_level || 5,
        CandidateLevel: candLevel
      };
    });
  }, [useJdBenchmark, activeJdCheck, skillsData, candidate]);

  const handleCalibrateCategory = (category: RadixSkillCategory, newLevel: number) => {
    const existingInCat = candidate.skills.filter((s) => s.category === category);
    if (existingInCat.length > 0) {
      const primary = [...existingInCat].sort(
        (a, b) => b.proficiencyLevel - a.proficiencyLevel
      )[0];
      updateSkill(primary.id, { proficiencyLevel: newLevel });
    } else {
      const meta = getRadixCategoryMeta(category);
      addSkill({
        category,
        skillName: meta.shortLabel,
        proficiencyLevel: newLevel,
        evidence: "Self-calibrated in Skills Assessment"
      });
    }
    setSavedReportId(null);
  };

  const handleSaveAssessment = () => {
    if (!checkResult) return;
    const saved = saveAssessmentReport(
      checkResult,
      useJdBenchmark ? "active-jd" : "company-bar",
      targetLabel
    );
    setSavedReportId(saved.id);
    toast.success("Skills assessment snapshot saved to your Reports archive.");
  };

  const scoreValue = checkResult?.overallReadinessScore || 0;
  const accentHex =
    scoreValue >= 80 ? "#0d9488" : scoreValue >= 60 ? "#2563eb" : "#d97706";

  return (
    <PageTransition className="space-y-6 pb-16">
      <ScrollProgress className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-gradient-to-r from-slate-900 via-teal-600 to-blue-600 no-print" />

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div>
          <div className="text-[13px] font-semibold text-teal-700 dark:text-teal-400 mb-1">
            Unified Skill Verification
          </div>
          <h1 className="font-heading text-[26px] sm:text-[32px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            Skills Assessment
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
            Verify your actual proficiency across skills extracted from your resume/profile or run a targeted readiness check for a specific job description — keeping assessed scores separate from self-reported resume claims.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {assessedSkills.length > 0 && (
            <div className="h-10 px-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 text-[13px] font-semibold text-teal-800 dark:text-teal-300 tabular-nums inline-flex items-center">
              {assessedSkills.length} verified skill{assessedSkills.length === 1 ? "" : "s"}
            </div>
          )}
          {(assessmentReports.length > 0 || jobReadinessReports.length > 0) && (
            <Link
              to="/candidate/reports?tab=assessments"
              className="h-10 px-3.5 rounded-xl text-[13px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <FolderArchive className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Saved Reports ({assessmentReports.length + jobReadinessReports.length})</span>
            </Link>
          )}
        </div>
      </div>

      {/* Primary Assessment Mode Cards: A. My Skills Assessment vs B. Job-Specific Skills Assessment */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <SelectableWorkspaceCard
          selected={mainMode === "skills"}
          onClick={() => handleSwitchMainMode("skills")}
          accent="teal"
          backingLayoutId="skills-assessment-main-mode"
          className="p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  mainMode === "skills"
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-[12px] font-semibold text-teal-700 dark:text-teal-400">
                  Mode A · Profile &amp; Resume
                </div>
                <div className="font-heading text-[17px] sm:text-[18px] font-bold text-slate-900 dark:text-white">
                  My Skills Assessment
                </div>
                <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Review skills detected from your resume or profile, deselect unwanted items, and verify what you know.
                </p>
              </div>
            </div>
            {mainMode === "skills" && (
              <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-xs font-semibold text-teal-700 dark:text-teal-300 shrink-0">
                Active
              </span>
            )}
          </div>
        </SelectableWorkspaceCard>

        <SelectableWorkspaceCard
          selected={mainMode === "jd"}
          onClick={() => handleSwitchMainMode("jd")}
          accent="blue"
          backingLayoutId="skills-assessment-main-mode"
          className="p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  mainMode === "jd"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-[12px] font-semibold text-blue-700 dark:text-blue-400">
                  Mode B · Target Role
                </div>
                <div className="font-heading text-[17px] sm:text-[18px] font-bold text-slate-900 dark:text-white">
                  Job-Specific Skills Assessment
                </div>
                <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Compare against an analysed job description, reuse verified skills, and generate a Job Readiness Report.
                </p>
              </div>
            </div>
            {mainMode === "jd" && (
              <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-xs font-semibold text-blue-700 dark:text-blue-300 shrink-0">
                Active
              </span>
            )}
          </div>
        </SelectableWorkspaceCard>
      </div>

      {/* Mode A Controls: Category-Grouped Selectable Skill Chips from Resume / Profile */}
      {mainMode === "skills" && profileTargets.length > 0 && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-heading text-[18px] font-bold text-slate-900 dark:text-white">
                Extracted Profile &amp; Resume Skills ({activeProfileTargets.length}/{profileTargets.length} selected)
              </h2>
              <p className="text-[14px] text-slate-500 dark:text-slate-400 mt-0.5">
                Click any skill chip to deselect incorrectly detected items before taking or reviewing your assessment.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedKeys(profileTargets.map((t) => t.key))}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedKeys([])}
                className="h-9 px-3 text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {groupedProfileTargets.map(({ meta, items }) => (
              <div key={meta.code} className="space-y-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-700 dark:text-slate-300">
                  <span
                    style={{ backgroundColor: meta.bgLight, color: meta.color }}
                    className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold"
                  >
                    {meta.code}
                  </span>
                  <span>{meta.name}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {items.map((target) => {
                    const isSelected = selectedKeys.includes(target.key);
                    const verified = findAssessedRecord(assessedSkills, target.key);
                    return (
                      <InteractiveChip
                        key={target.key}
                        selected={isSelected}
                        onClick={() => toggleSkillSelection(target.key)}
                        strikeUnselected
                        trailing={
                          verified ? (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold ${
                                isSelected
                                  ? "bg-white/20 text-white"
                                  : verified.status === "strong"
                                  ? "bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300"
                                  : "bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300"
                              }`}
                            >
                              L{verified.assessedLevel}
                            </span>
                          ) : undefined
                        }
                      >
                        {target.label}
                      </InteractiveChip>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {activeProfileTargets.length === 0 && (
            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[13px] text-amber-800 dark:text-amber-300">
              Select at least one skill chip above (or click &ldquo;Select All&rdquo;) to start your practical skill evaluation.
            </div>
          )}
        </section>
      )}

      {/* Mode B Controls: Active JD Selector + JD vs Profile Comparison */}
      {mainMode === "jd" && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-heading text-[18px] sm:text-[20px] font-bold text-slate-900 dark:text-white">
                Target Job Readiness Comparison
              </h2>
              <p className="text-[14px] text-slate-500 dark:text-slate-400 mt-0.5">
                Already-verified skills from your prior assessments are reused automatically unless you choose to re-assess.
              </p>
            </div>

            {savedJds.length > 0 && (
              <div className="flex items-center gap-2 shrink-0 min-w-[240px]">
                <Briefcase className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <select
                  value={activeJd?.id || ""}
                  onChange={(e) => {
                    const found = savedJds.find((j) => j.id === e.target.value);
                    if (found) {
                      setActiveJd(found);
                      setSearchParams({ mode: "jd", jdId: found.id }, { replace: true });
                    }
                    setSavedReportId(null);
                  }}
                  aria-label="Select analysed job"
                  className={`${SELECT_CLASS} h-10 text-[14px] font-medium`}
                >
                  {savedJds.map((j) => (
                    <option key={j.id} value={j.id} className="dark:bg-slate-900">
                      {j.jobTitle} — {j.companyName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {activeJd && jdBreakdown ? (
            <JobReadinessCategoryGrid
              presentInProfile={jdBreakdown.presentInProfile}
              needsImprovement={jdBreakdown.needsImprovement}
              missingSkills={jdBreakdown.missingSkills}
              needsAssessment={jdBreakdown.needsAssessment}
            />
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[14px] text-slate-600 dark:text-slate-300">
              <span>No job description analysed yet. Analyse a target JD first to run job-specific readiness checks.</span>
              <Link
                to="/candidate/jd"
                className="h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Open Job Intelligence</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Core Knowledge Check & Readiness Report Panel */}
      {(mainMode === "jd" || profileTargets.length === 0 || activeProfileTargets.length > 0) && (
        <SkillKnowledgeCheckPanel
          focus={mainMode === "jd" ? "jd" : "profile"}
          onChangeFocus={(next) => handleSwitchMainMode(next === "jd" ? "jd" : "skills")}
          candidate={candidate}
          activeJd={activeJd}
          assessedSkills={assessedSkills}
          selectedAssessmentTargets={activeProfileTargets}
          onSaveSkillAssessments={saveSkillAssessments}
          onSaveJobReadinessReport={saveJobReadinessReport}
          latestJdReport={
            activeJd
              ? jobReadinessReports.find((r) => r.jdId === activeJd.id)
              : undefined
          }
          hideFocusTabs
        />
      )}

      {/* Collapsible Industry & Company Competency Benchmark (12 Disciplines Radar) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <button
          type="button"
          onClick={() => setShowBenchmarkPanel((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="space-y-0.5">
            <div className="text-[13px] font-semibold text-teal-700 dark:text-teal-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              <span>Optional Discipline Benchmark</span>
            </div>
            <div className="font-heading text-[17px] sm:text-[18px] font-bold text-slate-900 dark:text-white">
              {useJdBenchmark
                ? `Saved Job Standard Radar — ${activeJd?.jobTitle}`
                : "12-Discipline Company Benchmark Radar"}
            </div>
            <p className="text-[14px] text-slate-500 dark:text-slate-400">
              Compare your calibrated L1–L10 discipline profile against 150 Supabase company benchmarks and save snapshots to Reports.
            </p>
          </div>
          <span className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[13px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0">
            <span>{showBenchmarkPanel ? "Hide Benchmark" : "Open Benchmark"}</span>
            {showBenchmarkPanel ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        <ExpandCollapse open={showBenchmarkPanel}>
          <div className="px-6 pb-6 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-6">
            {/* Benchmark Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                <SelectableWorkspaceCard
                  selected={benchmarkTab === "results"}
                  onClick={() => setBenchmarkTab("results")}
                  accent="teal"
                  backingLayoutId="skills-benchmark-view-backing"
                  className="p-3.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        benchmarkTab === "results"
                          ? "bg-teal-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        Benchmark Results
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Score, radar &amp; study topics
                      </div>
                    </div>
                  </div>
                </SelectableWorkspaceCard>

                <SelectableWorkspaceCard
                  selected={benchmarkTab === "calibrate"}
                  onClick={() => setBenchmarkTab("calibrate")}
                  accent="blue"
                  backingLayoutId="skills-benchmark-view-backing"
                  className="p-3.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        benchmarkTab === "calibrate"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        Calibrate Levels
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Adjust L1–L10 proficiency live
                      </div>
                    </div>
                  </div>
                </SelectableWorkspaceCard>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {!useJdBenchmark && (
                  <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                    <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <select
                      value={selectedCompanyId}
                      onChange={(e) => {
                        setSelectedCompanyId(parseInt(e.target.value, 10));
                        setSavedReportId(null);
                      }}
                      aria-label="Select company benchmark"
                      className="text-xs sm:text-sm font-semibold bg-transparent text-slate-900 dark:text-white focus:outline-none max-w-[240px]"
                    >
                      {companies.map((c) => (
                        <option key={c.company_id} value={c.company_id} className="dark:bg-slate-900">
                          {c.summary.name} ({c.summary.company_type})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!checkResult}
                  onClick={handleSaveAssessment}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <BookmarkCheck className="w-4 h-4" />
                  <span>{savedReportId ? "Saved to Reports" : "Save Snapshot"}</span>
                </button>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900 dark:text-white">Discipline Benchmark:</strong> Evaluates broad readiness across 12 engineering areas (L1–L10) against {targetLabel}.
                </span>
              </div>
              <Link
                to="/candidate/match"
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
              >
                Open Skill Matching →
              </Link>
            </div>

            {!useJdBenchmark && (isCompaniesError || isSkillsError) ? (
              <div className="p-6 rounded-xl border border-rose-200 dark:border-rose-800 text-center space-y-2.5">
                <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                  Unable to load company competency benchmark from Supabase
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {((companiesError || skillsError) as Error)?.message || "Supabase query failed."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    refetchCompanies();
                    refetchSkills();
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : !useJdBenchmark && (loadingCompanies || loadingSkills) ? (
              <div className="p-8 text-center space-y-2">
                <div className="w-7 h-7 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">Loading company skill benchmark...</p>
              </div>
            ) : !checkResult ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No competency mappings available for this selection
                </p>
              </div>
            ) : benchmarkTab === "calibrate" ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                      Calibrate Discipline Levels ({calibratedCount}/{evaluatedCategories.length})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Adjust your comfort level (L1–L10). Updates your profile and benchmark score live.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBenchmarkTab("results")}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>View Results</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {evaluatedCategories.map((item) => {
                    const meta = getRadixCategoryMeta(item.category);
                    const bloom = levelToBloomTaxonomy(item.candidateLevel);
                    const metTarget = item.candidateLevel >= item.companyRequiredLevel;
                    return (
                      <div
                        key={item.category}
                        className="px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 max-w-md">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              style={{ backgroundColor: meta.bgLight, color: meta.color }}
                              className="text-[11px] font-bold px-1.5 py-0.5 rounded font-mono"
                            >
                              {meta.code}
                            </span>
                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                              {item.categoryName}
                            </span>
                            <span
                              className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                                metTarget
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                                  : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                              }`}
                            >
                              {metTarget ? "Meets Benchmark" : `Target L${item.companyRequiredLevel}`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{meta.description}</p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <input
                            type="range"
                            min={1}
                            max={10}
                            value={item.candidateLevel}
                            onChange={(e) =>
                              handleCalibrateCategory(item.category, parseInt(e.target.value, 10))
                            }
                            aria-label={`Set proficiency level for ${item.categoryName}`}
                            className="w-40 sm:w-48 accent-blue-600 cursor-pointer"
                          />
                          <div className="w-20 text-right tabular-nums text-xs">
                            <div className="font-bold text-slate-900 dark:text-white">
                              L{item.candidateLevel}/10
                            </div>
                            <div className="text-slate-500 dark:text-slate-400">{bloom.code}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Score & Radar */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex items-center gap-5">
                    <AnimatedProgressRing
                      score={checkResult.overallReadinessScore}
                      size={120}
                      strokeWidth={10}
                      accentColor={accentHex}
                      sublabel="of 100"
                    />
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Benchmark Score
                      </div>
                      <div className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                        {checkResult.readinessTier}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Against <strong className="text-slate-900 dark:text-white">{targetLabel}</strong>
                      </p>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-1">
                        <AnimatedScore value={checkResult.strengths.length} /> strengths ·{" "}
                        <AnimatedScore value={checkResult.gaps.length} /> gaps
                      </div>
                    </div>
                  </div>

                  {radarChartData.length >= 3 && (
                    <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          <span>Readiness Radar</span>
                        </h3>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Blue: Yours · Slate: Target
                        </span>
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart data={radarChartData} outerRadius="70%">
                            <PolarGrid stroke={isDark ? "#334155" : "#e2e8f0"} />
                            <PolarAngleAxis
                              dataKey="subject"
                              tick={{ fill: isDark ? "#cbd5e1" : "#334155", fontSize: 10, fontWeight: 600 }}
                            />
                            <PolarRadiusAxis
                              angle={30}
                              domain={[0, 10]}
                              stroke={isDark ? "#475569" : "#cbd5e1"}
                              tick={{ fill: isDark ? "#94a3b8" : "#64748b", fontSize: 9 }}
                            />
                            <Radar
                              name="Target Benchmark"
                              dataKey="RequiredLevel"
                              stroke={isDark ? "#64748b" : "#94a3b8"}
                              fill={isDark ? "#475569" : "#cbd5e1"}
                              fillOpacity={0.35}
                            />
                            <Radar
                              name="Your Level"
                              dataKey="CandidateLevel"
                              stroke="#2563eb"
                              fill="#3b82f6"
                              fillOpacity={0.42}
                            />
                            <Tooltip content={<CustomRadarTooltip />} />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </div>

                {/* Study Topics */}
                {checkResult.gaps.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                        <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Topics to Level Up ({checkResult.gaps.length})</span>
                      </div>
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {checkResult.gaps.slice(0, 6).map((gapItem) => {
                        const meta = getRadixCategoryMeta(gapItem.category);
                        return (
                          <div key={gapItem.category} className="p-4 space-y-2">
                            <div className="flex items-center justify-between text-xs sm:text-sm">
                              <div className="flex items-center gap-2">
                                <span
                                  style={{ backgroundColor: meta.bgLight, color: meta.color }}
                                  className="text-[11px] font-bold px-1.5 py-0.5 rounded font-mono"
                                >
                                  {meta.code}
                                </span>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {gapItem.categoryName}
                                </span>
                              </div>
                              <span className="text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
                                L{gapItem.candidateLevel} / L{gapItem.companyRequiredLevel} (-{gapItem.gap})
                              </span>
                            </div>
                            {gapItem.recommendedTopics.length > 0 && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {gapItem.recommendedTopics.map((top) => (
                                  <div
                                    key={top.level}
                                    className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg flex items-start gap-2"
                                  >
                                    <span className="font-mono font-bold text-blue-700 dark:text-blue-300 shrink-0">
                                      L{top.level}
                                    </span>
                                    <span className="line-clamp-2">{top.topic}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </ExpandCollapse>
      </div>
    </PageTransition>
  );
};
