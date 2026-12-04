import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Upload,
  FileCheck2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Target,
  Briefcase,
  ShieldAlert,
  FileText,
  UserCheck,
  RotateCcw,
  GraduationCap,
  Code2,
  Award
} from "lucide-react";
import { useCandidate } from "@/src/context/CandidateContext";
import { parseDocumentFile } from "@/src/lib/documentParser";
import { extractResumeFromText } from "@/src/lib/candidateApi";
import {
  profileToResumeText
} from "@/src/lib/resumeTesting";
import {
  MAX_AI_TEXT_LENGTH,
  MIN_JD_TEXT_LENGTH,
  MIN_RESUME_TEXT_LENGTH,
  testResumeViaApi,
  validateClientTextInput
} from "@/src/lib/aiClient";
import {
  ResumeTestingResult,
  ResumeTestingTargetJd
} from "@/src/types/talentMatch";
import { SelectableWorkspaceCard } from "@/src/components/ui/SelectableWorkspaceCard";
import { AnimatedProgressRing, AnimatedBarFill } from "@/src/components/ui/MotionPrimitives";
import { INPUT_CLASS, SELECT_CLASS, TEXTAREA_CLASS } from "@/src/components/ui/WorkspacePrimitives";
import { toast } from "sonner";

export const ResumeTestingPanel: React.FC = () => {
  const {
    candidate,
    savedJds,
    activeJd,
    testingTargetJd,
    setTestingTargetJd,
    latestResumeTestResult,
    setLatestResumeTestResult
  } = useCandidate();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resumeText, setResumeText] = useState<string>(() =>
    candidate.skills.length > 0 ? profileToResumeText(candidate) : ""
  );
  const [sourceFileName, setSourceFileName] = useState<string | undefined>(undefined);
  const [fileError, setFileError] = useState<string | null>(null);

  // Target JD selection for JD-Based Resume Testing
  const [enableJdTesting, setEnableJdTesting] = useState<boolean>(() =>
    Boolean(testingTargetJd || activeJd)
  );
  const [jdSourceMode, setJdSourceMode] = useState<"radar_or_saved" | "custom">("radar_or_saved");
  const [selectedSavedJdId, setSelectedSavedJdId] = useState<string>(() => {
    if (testingTargetJd?.id) return "__radar_target__";
    return activeJd?.id || savedJds[0]?.id || "";
  });
  const [customJdText, setCustomJdText] = useState("");
  const [customJdRole, setCustomJdRole] = useState("");
  const [customJdCompany, setCustomJdCompany] = useState("");

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [aiStatusNotice, setAiStatusNotice] = useState<string | null>(null);
  const [result, setResult] = useState<ResumeTestingResult | null>(
    () => latestResumeTestResult
  );

  // Sync if user navigated here from Opportunity Unlock Radar
  useEffect(() => {
    if (testingTargetJd) {
      setEnableJdTesting(true);
      setJdSourceMode("radar_or_saved");
      setSelectedSavedJdId("__radar_target__");
    }
  }, [testingTargetJd]);

  const parsedResumeOverview = useMemo(() => {
    if (resumeText.trim().length < 20) return null;
    return extractResumeFromText(resumeText);
  }, [resumeText]);

  const resolvedTargetJd: ResumeTestingTargetJd | null = useMemo(() => {
    if (!enableJdTesting) return null;
    if (jdSourceMode === "custom") {
      if (customJdText.trim().length < 20) return null;
      return {
        id: "custom-jd",
        jobTitle: customJdRole.trim() || "Target Role",
        companyName: customJdCompany.trim() || "Target Company",
        rawDescription: customJdText.trim()
      };
    }
    if (selectedSavedJdId === "__radar_target__" && testingTargetJd) {
      return testingTargetJd;
    }
    const found = savedJds.find((j) => j.id === selectedSavedJdId) || activeJd || savedJds[0];
    if (!found) return null;
    return {
      id: found.id,
      jobTitle: found.jobTitle,
      companyName: found.companyName,
      rawDescription: found.rawDescription,
      requiredSkills: found.skills.map((s) => s.skillName),
      experienceLevel: found.experienceLevel,
      educationRequirements: found.educationRequirements,
      eligibilityCriteria: found.eligibilityCriteria
    };
  }, [
    enableJdTesting,
    jdSourceMode,
    customJdText,
    customJdRole,
    customJdCompany,
    selectedSavedJdId,
    testingTargetJd,
    savedJds,
    activeJd
  ]);

  const handleUploadResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError(null);

    try {
      const parsed = await parseDocumentFile(file);
      setResumeText(parsed.text);
      setSourceFileName(parsed.fileName);
      if (parsed.wasTruncated) {
        toast.warning(
          `Loaded ${parsed.fileName}. Input was trimmed to ${MAX_AI_TEXT_LENGTH.toLocaleString()} characters for safe analysis.`
        );
      } else {
        toast.success(`Loaded ${parsed.fileName} (${parsed.text.length.toLocaleString()} characters).`);
      }
    } catch (err: any) {
      const msg = err?.message || "Failed to read uploaded resume file.";
      setFileError(msg);
      toast.error(msg);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleLoadFromProfile = () => {
    const serialized = profileToResumeText(candidate);
    if (serialized.trim().length < 20) {
      toast.error("Your profile is currently empty. Add skills, education, or projects first.");
      return;
    }
    setResumeText(serialized);
    setSourceFileName("Current Profile Draft");
    setFileError(null);
    toast.success("Loaded resume text from your built MeritRadar profile.");
  };

  const handleRunResumeTest = async () => {
    if (isEvaluating) return;

    const resumeValidation = validateClientTextInput(
      resumeText,
      "Resume text",
      MIN_RESUME_TEXT_LENGTH,
      MAX_AI_TEXT_LENGTH
    );
    if (!resumeValidation.ok) {
      toast.error(resumeValidation.error || "Upload or paste at least 30 characters of readable resume text.");
      return;
    }

    if (enableJdTesting && jdSourceMode === "custom") {
      const jdValidation = validateClientTextInput(
        customJdText,
        "Target Job Description",
        MIN_JD_TEXT_LENGTH,
        MAX_AI_TEXT_LENGTH
      );
      if (!jdValidation.ok) {
        toast.error(jdValidation.error || "Paste at least 20 characters for your custom target Job Description.");
        return;
      }
    }

    setIsEvaluating(true);
    setAiStatusNotice(null);

    try {
      const outcome = await testResumeViaApi({
        resumeText: resumeValidation.text,
        fileName: sourceFileName,
        targetJd: resolvedTargetJd
      });
      setAiStatusNotice(outcome.statusNotice);
      setResult(outcome.result);
      setLatestResumeTestResult(outcome.result);

      if (outcome.rateLimited) {
        toast.warning(
          "AI evaluation rate limit reached (10 requests/min). Showing transparent rule-based structural audit."
        );
      } else if (outcome.result.evaluationMode === "ai") {
        toast.success("AI Resume Evaluation complete.");
      } else {
        toast.info("Rule-based Resume Intelligence report generated.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to run Resume Test.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const strongDimensions = useMemo(() => {
    if (!result) return [];
    return result.dimensions.filter((d) => d.score >= 70 || d.status === "Strong");
  }, [result]);

  return (
    <div className="space-y-6">
      {/* Mode Selection Cards (SURAKSHA Layered Selection) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SelectableWorkspaceCard
          selected={!enableJdTesting}
          onClick={() => setEnableJdTesting(false)}
          backingLayoutId="resume-audit-mode"
          accent="teal"
          className="p-5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <FileCheck2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>Standalone Resume Audit</span>
            </div>
            <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
              7 Dimensions
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Evaluate general resume clarity, detected skills, projects, experience, education, and measurable impact.
          </p>
        </SelectableWorkspaceCard>

        <SelectableWorkspaceCard
          selected={enableJdTesting}
          onClick={() => setEnableJdTesting(true)}
          backingLayoutId="resume-audit-mode"
          accent="violet"
          className="p-5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Target className="w-4 h-4 text-violet-700 dark:text-violet-400" />
              <span>JD Fit Analysis</span>
            </div>
            <span className="text-[11px] font-semibold text-violet-700 dark:text-violet-400">
              Audit + Role Fit
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Benchmark your resume both on quality AND suitability against a saved JD, Opportunity Radar company, or custom role.
          </p>
        </SelectableWorkspaceCard>
      </div>

      {/* Input Card: Upload Resume + Optional Target JD */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
              Resume Intelligence
            </div>
            <h2 className="font-heading text-[20px] sm:text-[22px] font-bold text-slate-900 dark:text-white">
              Upload Resume or Load Profile
            </h2>
            <p className="text-[14px] text-slate-600 dark:text-slate-300">
              Supports PDF (.pdf), Word (.docx), and text resumes. Honest structural scoring never invents missing qualifications.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadFromProfile}
            className="h-10 px-4 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>Load From My Profile</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Resume File & Text */}
          <div className="lg:col-span-7 space-y-4">
            {fileError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{fileError}</span>
              </div>
            )}

            <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer bg-slate-50/50 dark:bg-slate-800/40 transition-colors text-center">
              <Upload className="w-7 h-7 text-slate-400 mb-1.5" />
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {sourceFileName ? sourceFileName : "Drop PDF or DOCX resume here or click to browse"}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Supports PDF (.pdf), Word (.docx), and Plain Text (.txt) up to 10MB
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={handleUploadResume}
                className="hidden"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="resume-testing-textarea" className="font-semibold text-slate-700 dark:text-slate-200">
                  Resume Content To Evaluate
                </label>
                <div className="flex items-center gap-3">
                  <span
                    className={`tabular-nums ${
                      resumeText.length > MAX_AI_TEXT_LENGTH
                        ? "text-amber-600 dark:text-amber-400 font-semibold"
                        : "text-slate-400"
                    }`}
                  >
                    {resumeText.length.toLocaleString()} / {MAX_AI_TEXT_LENGTH.toLocaleString()} chars
                  </span>
                  {resumeText && (
                    <button
                      type="button"
                      onClick={() => {
                        setResumeText("");
                        setSourceFileName(undefined);
                        setResult(null);
                      }}
                      className="text-slate-500 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Clear
                    </button>
                  )}
                </div>
              </div>
              <textarea
                id="resume-testing-textarea"
                rows={9}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Upload a PDF/DOCX file above, click 'Load From My Profile', or paste your complete resume text here..."
                className={`${TEXTAREA_CLASS} font-mono text-[13px]`}
              />
            </div>
          </div>

          {/* Right 5 cols: Target JD Selector & Action */}
          <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <span className="text-sm font-bold text-slate-900 dark:text-white font-heading">
                  Target Role Comparison
                </span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableJdTesting}
                  onChange={(e) => setEnableJdTesting(e.target.checked)}
                  className="accent-teal-600"
                />
                <span>Include JD</span>
              </label>
            </div>

            {enableJdTesting ? (
              <div className="space-y-3">
                <div className="inline-flex p-1 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 w-full">
                  <button
                    type="button"
                    onClick={() => setJdSourceMode("radar_or_saved")}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      jdSourceMode === "radar_or_saved"
                        ? "bg-slate-900 dark:bg-teal-600 text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Saved / Radar JD
                  </button>
                  <button
                    type="button"
                    onClick={() => setJdSourceMode("custom")}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      jdSourceMode === "custom"
                        ? "bg-slate-900 dark:bg-teal-600 text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Paste Custom JD
                  </button>
                </div>

                {jdSourceMode === "radar_or_saved" ? (
                  <div className="space-y-2.5">
                    <label className="block text-[13px] font-medium text-slate-600 dark:text-slate-300">
                      Select Target Role / Opportunity
                    </label>
                    <select
                      value={selectedSavedJdId}
                      onChange={(e) => setSelectedSavedJdId(e.target.value)}
                      className={SELECT_CLASS}
                    >
                      {testingTargetJd && (
                        <option value="__radar_target__">
                          [Radar] {testingTargetJd.companyName} — {testingTargetJd.jobTitle}
                        </option>
                      )}
                      {savedJds.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.companyName} — {j.jobTitle}
                        </option>
                      ))}
                    </select>

                    {resolvedTargetJd && (
                      <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {resolvedTargetJd.jobTitle}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {resolvedTargetJd.companyName}
                        </div>
                        {testingTargetJd && selectedSavedJdId === "__radar_target__" && (
                          <button
                            type="button"
                            onClick={() => setTestingTargetJd(null)}
                            className="text-[11px] text-slate-400 hover:text-rose-600 underline pt-1 cursor-pointer"
                          >
                            Clear Radar Selection
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={customJdRole}
                        onChange={(e) => setCustomJdRole(e.target.value)}
                        placeholder="Job Title"
                        className={INPUT_CLASS}
                      />
                      <input
                        type="text"
                        value={customJdCompany}
                        onChange={(e) => setCustomJdCompany(e.target.value)}
                        placeholder="Company"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <textarea
                      rows={5}
                      value={customJdText}
                      onChange={(e) => setCustomJdText(e.target.value)}
                      placeholder="Paste target job description requirements..."
                      className={`${TEXTAREA_CLASS} font-mono text-[13px]`}
                    />
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Running standalone Resume Audit across 7 quality areas. Switch to JD Fit Analysis above to test alignment against any saved job or Opportunity Radar target.
              </p>
            )}

            <button
              type="button"
              onClick={handleRunResumeTest}
              disabled={isEvaluating || resumeText.trim().length < 30}
              className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>{isEvaluating ? "Evaluating Resume..." : "Run Resume Test"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* AI Status Notice */}
      {aiStatusNotice && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Evaluation Notice:</strong> {aiStatusNotice}{" "}
            <span className="text-amber-800 dark:text-amber-300">
              Showing MeritRadar&apos;s transparent rule-based structural audit below.
            </span>
          </div>
        </div>
      )}

      {/* STRUCTURED 5-PART RESULTS VIEW */}
      {result && (
        <div className="space-y-6">
          {/* A. RESUME OVERVIEW (Readiness Score + Parsing Status + Detected Education/Experience/Skills) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="px-2.5 py-0.5 rounded-md font-semibold bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800">
                    A. Resume Overview
                  </span>
                  <span className="font-semibold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
                    {result.evaluationMode === "ai"
                      ? "AI-Powered Resume Evaluation"
                      : "Rule-Based Structural Audit"}
                  </span>
                  {result.sourceFileName && (
                    <>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{result.sourceFileName}</span>
                    </>
                  )}
                </div>
                <h3 className="font-heading text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Overall Resume Readiness Score
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {result.scoreExplanation}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl px-6 py-4">
                <AnimatedProgressRing
                  score={result.overallScore}
                  size={96}
                  strokeWidth={8}
                  accentColor={
                    result.overallScore >= 75
                      ? "#0f766e"
                      : result.overallScore >= 55
                      ? "#2563eb"
                      : "#d97706"
                  }
                  sublabel="/ 100"
                />
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {result.overallScore >= 78
                      ? "Strong Readiness"
                      : result.overallScore >= 55
                      ? "Moderate Readiness"
                      : "Needs Strengthening"}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    General presentation &amp; clarity
                  </div>
                </div>
              </div>
            </div>

            {/* Detected Education, Experience, Skills */}
            {parsedResumeOverview && (
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Detected Education</span>
                  </div>
                  {parsedResumeOverview.education.length > 0 ? (
                    <div className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                      {parsedResumeOverview.education.slice(0, 2).map((ed, idx) => (
                        <div key={idx}>
                          <div className="font-semibold">{ed.degree}</div>
                          <div className="text-slate-500 dark:text-slate-400">{ed.institution}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Not explicitly detected in resume text.
                    </p>
                  )}
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    <Briefcase className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>Detected Experience &amp; Projects</span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                    <div>
                      <strong>{parsedResumeOverview.internships.length}</strong> internship/work item(s) ·{" "}
                      <strong>{parsedResumeOverview.projects.length}</strong> project(s)
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 truncate">
                      {parsedResumeOverview.internships[0]?.role ||
                        parsedResumeOverview.projects[0]?.projectName ||
                        "Add structured bullets for clearer impact"}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Extracted Skills</span>
                    </span>
                    <span className="tabular-nums text-blue-700 dark:text-blue-400">
                      {parsedResumeOverview.skills.length}
                    </span>
                  </div>
                  {parsedResumeOverview.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {parsedResumeOverview.skills.slice(0, 8).map((sk, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200/70 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60 text-[11px] font-medium"
                        >
                          {sk.skillName}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      No explicit technical skills detected.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* B. QUALITY BREAKDOWN (7 Horizontal Progress Bars) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-0.5">
                  B. Quality Breakdown
                </div>
                <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                  7-Area Resume Evaluation
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Visual breakdown across skills, projects, experience, education, structure, and measurable impact.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.dimensions.map((dim) => {
                const barColor =
                  dim.score >= 75
                    ? "bg-teal-600"
                    : dim.score >= 55
                    ? "bg-blue-600"
                    : "bg-amber-600";
                const statusBadge =
                  dim.score >= 75
                    ? "text-teal-700 dark:text-teal-400"
                    : dim.score >= 55
                    ? "text-blue-700 dark:text-blue-400"
                    : "text-amber-700 dark:text-amber-400";
                return (
                  <div
                    key={dim.key}
                    className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {dim.label}
                      </span>
                      <span className={`text-xs font-bold tabular-nums ${statusBadge}`}>
                        {dim.score}/100 · {dim.status}
                      </span>
                    </div>
                    <AnimatedBarFill
                      percent={dim.score}
                      heightClass="h-2"
                      trackClassName="bg-slate-200 dark:bg-slate-700"
                      className={barColor}
                    />
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {dim.findings}
                    </p>
                    {dim.suggestions.length > 0 && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                        <strong className="text-slate-700 dark:text-slate-200">Tip:</strong>{" "}
                        {dim.suggestions[0]}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* C. STRENGTHS (Teal) & D. IMPROVEMENT AREAS (Amber) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* C. Strengths */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-teal-200/80 dark:border-teal-800/60 p-6 space-y-4">
              <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="text-xs font-semibold text-teal-700 dark:text-teal-400 uppercase tracking-wider">
                  C. Strengths
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Verified Resume Strengths</span>
                </h3>
              </div>

              {strongDimensions.length === 0 ? (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  No dimensions have reached strong readiness (70+) yet. Follow the improvement guidance on the right to lift key areas.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {strongDimensions.map((d) => (
                    <li
                      key={d.key}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/60 dark:border-teal-800/50"
                    >
                      <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {d.label} ({d.score}/100)
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {d.findings}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* D. Improvement Areas */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200/80 dark:border-amber-800/60 p-6 space-y-4">
              <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  D. Improvement Areas
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Weak Sections, Missing Info &amp; Actionable Fixes</span>
                </h3>
              </div>

              {(result.weakSections.length > 0 || result.missingInformation.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {result.weakSections.length > 0 && (
                    <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/50 space-y-1">
                      <div className="font-semibold text-amber-900 dark:text-amber-300 uppercase tracking-wider text-[11px]">
                        Needs Strengthening
                      </div>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        {result.weakSections.map((w, i) => (
                          <li key={i}>• {w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.missingInformation.length > 0 && (
                    <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/50 space-y-1">
                      <div className="font-semibold text-amber-900 dark:text-amber-300 uppercase tracking-wider text-[11px]">
                        Missing Information
                      </div>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        {result.missingInformation.map((m, i) => (
                          <li key={i}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {result.improvementSuggestions.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>

              {result.bulletRewriteSuggestions.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  {result.bulletRewriteSuggestions.map((b, i) => (
                    <div key={i} className="text-xs text-slate-600 dark:text-slate-400">
                      <strong className="text-slate-800 dark:text-slate-200">{b.section}:</strong>{" "}
                      {b.guidance}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* E. JD FIT ANALYSIS */}
          {result.jdComparison && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-violet-200/80 dark:border-violet-800/60 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <div className="text-xs font-semibold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
                    E. JD Fit Analysis · Role-Specific Suitability
                  </div>
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    {result.jdComparison.jdTitle} · {result.jdComparison.companyName}
                  </h3>
                </div>
                <div className="bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 rounded-xl px-5 py-3 text-right shrink-0">
                  <div className="text-2xl font-bold font-heading tabular-nums text-violet-700 dark:text-violet-300">
                    {result.jdComparison.overallJdMatchScore}%
                  </div>
                  <div className="text-[11px] text-violet-700 dark:text-violet-400">
                    JD-Resume Alignment
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm">
                <div className="space-y-2">
                  <div className="font-semibold text-teal-800 dark:text-teal-300 text-xs uppercase tracking-wider">
                    Matching Skills ({result.jdComparison.matchingSkills.length})
                  </div>
                  {result.jdComparison.matchingSkills.length === 0 ? (
                    <p className="text-slate-500 dark:text-slate-400">No direct skill matches detected.</p>
                  ) : (
                    <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                      {result.jdComparison.matchingSkills.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-amber-800 dark:text-amber-300 text-xs uppercase tracking-wider">
                    Missing / Unverified Skills ({result.jdComparison.missingSkills.length})
                  </div>
                  {result.jdComparison.missingSkills.length === 0 ? (
                    <p className="text-teal-700 dark:text-teal-400">No core JD skill gaps detected in resume text.</p>
                  ) : (
                    <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                      {result.jdComparison.missingSkills.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                    <span>Relevant Projects &amp; Experience</span>
                  </div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {result.jdComparison.relevantProjectsAndExperience.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-violet-600" />
                    <span>Eligibility Compatibility</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {result.jdComparison.eligibilityCompatibility}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider">
                  JD-Targeted Recommendations
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {result.jdComparison.targetedRecommendations.map((rec, i) => (
                    <li key={i}>• {rec}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                {result.jdComparison.suitabilityNote}
              </div>
            </div>
          )}

          {/* Bottom Honesty Disclaimer */}
          <div className="text-xs text-slate-500 dark:text-slate-400 px-1">
            {result.honestyDisclaimer}
          </div>
        </div>
      )}
    </div>
  );
};
