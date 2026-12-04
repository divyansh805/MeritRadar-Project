import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileSpreadsheet,
  Upload,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Code2,
  AlertCircle,
  GraduationCap,
  Briefcase,
  FolderGit2,
  Award,
  Trophy,
  Plus,
  Trash2,
  Sparkles,
  User
} from "lucide-react";
import { useCandidate } from "@/src/context/CandidateContext";
import { extractResumeFromText } from "@/src/lib/candidateApi";
import { parseDocumentFile } from "@/src/lib/documentParser";
import { MAX_AI_TEXT_LENGTH, validateClientTextInput } from "@/src/lib/aiClient";
import {
  ResumeParseResult,
  levelToBloomTaxonomy,
  getRadixCategoryMeta,
  RADIX_CATEGORIES,
  RadixSkillCategory,
  SkillAssessmentTarget
} from "@/src/types/talentMatch";
import { YourSkillsAssessmentCard } from "@/src/components/candidate/YourSkillsAssessmentCard";
import {
  PageTransition,
  ParsingProgressOverlay
} from "@/src/components/ui/MotionPrimitives";
import { INPUT_CLASS, SELECT_CLASS, TEXTAREA_CLASS } from "@/src/components/ui/WorkspacePrimitives";
import { ScrollProgress } from "@/components/motion-primitives/scroll-progress";
import { toast } from "sonner";

const RESUME_PARSING_STAGES = [
  "Reading document text and formatting",
  "Extracting contact details and summary",
  "Identifying technical skills, soft skills, and Bloom levels",
  "Structuring education, projects, experience, and certifications"
];

const EXAMPLE_RESUME_TEXT = `Aarav Sharma
aarav.sharma@example.edu | +91 98765 43210 | Noida, India
GitHub: https://github.com/aaravsharma-dev | LinkedIn: https://linkedin.com/in/aarav-sharma-cs

SUMMARY:
Pre-final year Computer Science & Engineering undergraduate focused on backend microservices, cloud infrastructure, and distributed data systems.

EDUCATION:
JSS Academy of Technical Education, Noida
Bachelor of Technology in Computer Science & Engineering (2022 - 2026) | CGPA: 8.85

SKILLS & COMPETENCIES:
- Languages & Core: Java, Python, TypeScript, C++, OOP, Clean Code, Design Patterns
- Data Structures & Algorithms: Trees, Graphs, Dynamic Programming, LeetCode 450+ solved
- Cloud & DevOps: AWS (EC2, S3, Lambda), Docker containerization, Kubernetes, CI/CD GitHub Actions
- Databases: PostgreSQL, MongoDB, Redis caching, SQL query optimization & indexing
- Systems & Networking: Linux OS, Bash scripting, Multithreading, TCP/IP, RESTful microservices, WebSockets
- Soft Skills: Technical presentation, Agile Scrum, Sprint planning

EXPERIENCE:
Software Engineering Intern @ Novacorp Labs (Summer 2024)
- Architected Java Spring Boot and PostgreSQL backend services; reduced endpoint latency by 38%.

PROJECTS:
- AgroAssist AI Platform: Built full-stack crop advisory service with React, TypeScript, PostgreSQL, and Docker.
- CampusSync: Real-time peer study platform built with WebSockets, Redis Pub/Sub, and Docker.

HACKATHONS & ACHIEVEMENTS:
- Smart India Hackathon (SIH) 2024 Grand Finale 1st Runner Up

CERTIFICATIONS:
- AWS Certified Cloud Practitioner (Amazon Web Services, 2024)`;

export const ResumeParser: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeJd,
    resumeDraft,
    setResumeDraft,
    saveResumeDraftToProfile,
    updateWorkflowState,
    assessedSkills,
    setSelectedAssessmentTargets,
    isDemoMode,
    enterDemoMode
  } = useCandidate();

  const [rawText, setRawText] = useState(() => resumeDraft?.rawTextSnippet || "");
  const [fileName, setFileName] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsingStageIdx, setParsingStageIdx] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ResumeParseResult | null>(() => resumeDraft);

  // Quick-add skill inside review
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCat, setNewSkillCat] = useState<RadixSkillCategory>("COD");
  const [newSkillLevel, setNewSkillLevel] = useState(6);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const runExtractionPipeline = (text: string, sourceFileName?: string) => {
    setIsProcessing(true);
    setParsingStageIdx(0);
    setUploadError(null);

    setTimeout(() => setParsingStageIdx(1), 160);
    setTimeout(() => setParsingStageIdx(2), 340);
    setTimeout(() => setParsingStageIdx(3), 520);
    setTimeout(() => {
      const parsed = extractResumeFromText(text);
      setParsedResult(parsed);
      setResumeDraft(parsed);
      updateWorkflowState({ resumeParsed: true });
      setIsProcessing(false);
      toast.success(
        sourceFileName
          ? `Parsed ${sourceFileName}: extracted ${parsed.skills.length} skills.`
          : `Resume parsed: extracted ${parsed.skills.length} skills.`
      );
    }, 720);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    try {
      const parsed = await parseDocumentFile(file);
      setFileName(parsed.fileName);
      setRawText(parsed.text);
      if (parsed.wasTruncated) {
        toast.warning(
          `${parsed.fileName} exceeded ${MAX_AI_TEXT_LENGTH.toLocaleString()} characters and was trimmed to safe limits.`
        );
      }
      runExtractionPipeline(parsed.text, parsed.fileName);
    } catch (err: any) {
      const errorMsg =
        err?.message || "Failed to read resume file. Try pasting your resume text directly.";
      setUploadError(errorMsg);
      toast.error(errorMsg);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAnalyzeText = () => {
    const validation = validateClientTextInput(
      rawText,
      "Resume text",
      15,
      MAX_AI_TEXT_LENGTH
    );
    if (!validation.ok) {
      toast.error(validation.error || "Please upload a resume file or paste resume text first.");
      return;
    }
    runExtractionPipeline(validation.text);
  };

  const handleLoadExample = () => {
    if (!isDemoMode) {
      enterDemoMode();
    }
    setFileName("Aarav_Sharma_Resume.txt");
    setRawText(EXAMPLE_RESUME_TEXT);
    runExtractionPipeline(EXAMPLE_RESUME_TEXT, "Aarav_Sharma_Resume.txt");
  };

  const updateParsed = (updater: (prev: ResumeParseResult) => ResumeParseResult) => {
    setParsedResult((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      setResumeDraft(next);
      return next;
    });
  };

  const handleAddExtractedSkill = () => {
    if (!newSkillName.trim() || !parsedResult) return;
    const bloom = levelToBloomTaxonomy(newSkillLevel);
    updateParsed((prev) => ({
      ...prev,
      skills: [
        {
          id: `res-man-${Date.now()}`,
          category: newSkillCat,
          skillName: newSkillName.trim(),
          proficiencyLevel: newSkillLevel,
          bloomLevel: bloom.code,
          evidence: "Added during resume review"
        },
        ...prev.skills
      ]
    }));
    setNewSkillName("");
    toast.success("Skill added to extracted resume.");
  };

  const handleContinueToProfile = async (mergeOnly = true) => {
    if (!parsedResult) {
      navigate("/candidate/profile-builder");
      return;
    }
    setIsSaving(true);
    try {
      const result = await saveResumeDraftToProfile(parsedResult, mergeOnly);
      if (result.success) {
        updateWorkflowState({ resumeParsed: true });
        if (result.pendingSync) {
          toast.warning(
            "Resume data saved locally as a pending draft. Cloud sync will retry automatically when connection returns."
          );
        } else {
          toast.success("Resume data populated into your Candidate Profile.");
        }
        navigate("/candidate/profile-builder");
      } else {
        toast.error(result.error || "Could not sync resume to profile.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleStartSkillsAssessment = async (targets: SkillAssessmentTarget[]) => {
    if (!parsedResult) return;
    setSelectedAssessmentTargets(targets);
    await saveResumeDraftToProfile(parsedResult, true);
    updateWorkflowState({ resumeParsed: true });
    navigate("/candidate/skills-assessment?mode=skills");
  };

  return (
    <PageTransition className="space-y-6 pb-16">
      <ScrollProgress className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-gradient-to-r from-teal-700 via-teal-500 to-blue-600 no-print" />

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div>
          <div className="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-1">
            Resume Extraction
          </div>
          <h1 className="font-heading text-[26px] sm:text-[30px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            Upload &amp; Extract Candidate Resume
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
            Upload a PDF, Word (.docx), or plain text resume. Extracted skills, education, experience, projects, and certifications can be reviewed and edited before creating your profile.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadExample}
          className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
          <span>{isDemoMode ? "Reload Demo Resume" : "Try in Live Demo"}</span>
        </button>
      </div>

      {/* Active Job Target Context Strip */}
      {activeJd && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-[13px] text-slate-600 dark:text-slate-300">
            Active Job Target:{" "}
            <strong className="text-slate-900 dark:text-white">{activeJd.jobTitle}</strong> at{" "}
            <strong className="text-slate-900 dark:text-white">{activeJd.companyName}</strong> ({activeJd.skills.length} requirements)
          </div>
          <Link
            to="/candidate/jd"
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline shrink-0"
          >
            Change Job Description
          </Link>
        </div>
      )}

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload & Raw Resume Text (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="font-heading text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Upload className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>Resume Document</span>
          </h2>

          {uploadError && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Drag & Drop File Zone */}
          <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer bg-slate-50/50 dark:bg-slate-800/40 hover:bg-teal-50/30 dark:hover:bg-teal-950/20 transition-colors text-center">
            <FileSpreadsheet className="w-9 h-9 text-slate-400 mb-2" />
            <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
              Click to browse or drop resume file
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              PDF (.pdf), Word (.docx), or Text (.txt) up to 10MB
            </span>
            {fileName && (
              <div className="mt-2.5 text-xs font-medium text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-lg border border-teal-200 dark:border-teal-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{fileName}</span>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={handleFileUpload}
              disabled={isProcessing || isSaving}
              className="hidden"
            />
          </label>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[13px]">
              <label htmlFor="resume-raw-textarea" className="font-medium text-slate-700 dark:text-slate-300">
                Or paste resume text
              </label>
              <span className="text-xs text-slate-400 tabular-nums">
                {rawText.length.toLocaleString()} chars
              </span>
            </div>
            <textarea
              id="resume-raw-textarea"
              rows={11}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your resume sections (Contact, Education, Skills, Experience, Projects, Certifications)..."
              disabled={isProcessing || isSaving}
              className={`${TEXTAREA_CLASS} font-mono text-[13px]`}
            />
          </div>

          <button
            type="button"
            onClick={handleAnalyzeText}
            disabled={isProcessing || isSaving || !rawText.trim()}
            className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isProcessing ? "Parsing Resume..." : "Parse Resume Content"}</span>
          </button>
        </div>

        {/* Right: Organized Editable Extraction Output (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {isProcessing ? (
            <ParsingProgressOverlay
              title="Extracting Candidate Resume..."
              stages={RESUME_PARSING_STAGES}
              activeStageIndex={parsingStageIdx}
            />
          ) : parsedResult ? (
            <>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              {/* Contact & Summary Editable Block */}
              <div className="p-6 border-b border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <h2 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                      Candidate Details &amp; Summary
                    </h2>
                  </div>
                  <span className="text-xs text-teal-700 dark:text-teal-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Extracted
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={parsedResult.candidateName}
                      onChange={(e) =>
                        updateParsed((prev) => ({ ...prev, candidateName: e.target.value }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={parsedResult.email}
                      placeholder="Not detected"
                      onChange={(e) =>
                        updateParsed((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={parsedResult.phone}
                      placeholder="Not detected"
                      onChange={(e) =>
                        updateParsed((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    Profile Summary
                  </label>
                  <textarea
                    rows={2}
                    value={parsedResult.summary}
                    onChange={(e) =>
                      updateParsed((prev) => ({ ...prev, summary: e.target.value }))
                    }
                    className={TEXTAREA_CLASS}
                  />
                </div>
              </div>

              {/* Extracted Skills (Editable + Add) */}
              <div className="p-6 border-b border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Code2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>Extracted Competencies ({parsedResult.skills.length})</span>
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Edit or remove unconfirmed items before saving
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {parsedResult.skills.map((skill) => {
                    const meta = getRadixCategoryMeta(skill.category);
                    const bloom = levelToBloomTaxonomy(skill.proficiencyLevel);

                    return (
                      <div
                        key={skill.id}
                        className="p-3 rounded-lg bg-slate-50/80 dark:bg-slate-800/70 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              style={{ backgroundColor: meta.bgLight, color: meta.color }}
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded font-mono"
                            >
                              {meta.code}
                            </span>
                            <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {skill.skillName}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            Level {skill.proficiencyLevel}/10 · {bloom.code}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateParsed((prev) => ({
                              ...prev,
                              skills: prev.skills.filter((s) => s.id !== skill.id)
                            }))
                          }
                          className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-1 cursor-pointer shrink-0"
                          title="Remove skill"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Inline Add Missing Skill */}
                <div className="pt-2 flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="Add a missed skill..."
                    className={`${INPUT_CLASS} flex-1 min-w-[140px]`}
                  />
                  <select
                    value={newSkillCat}
                    onChange={(e) => setNewSkillCat(e.target.value as RadixSkillCategory)}
                    className={`${SELECT_CLASS} sm:w-48`}
                  >
                    {RADIX_CATEGORIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.shortLabel}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(parseInt(e.target.value, 10))}
                    className={`${SELECT_CLASS} sm:w-20 tabular-nums`}
                  >
                    {[3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                      <option key={lvl} value={lvl}>
                        L{lvl}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddExtractedSkill}
                    className="h-11 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Structured Sections Summary: Education, Experience, Projects, Certs/Achievements */}
              <div className="p-6 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Education */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>Education ({parsedResult.education.length})</span>
                  </div>
                  {parsedResult.education.length === 0 ? (
                    <p className="text-xs text-slate-400">No education records detected.</p>
                  ) : (
                    <div className="space-y-2">
                      {parsedResult.education.map((edu) => (
                        <div key={edu.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs">
                          <div className="font-semibold text-slate-900 dark:text-white">{edu.degree}</div>
                          <div className="text-slate-600 dark:text-slate-300">{edu.institution}</div>
                          {edu.gradeOrCgpa && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{edu.gradeOrCgpa}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Experience */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>Experience &amp; Internships ({parsedResult.internships.length})</span>
                  </div>
                  {parsedResult.internships.length === 0 ? (
                    <p className="text-xs text-slate-400">No work experience or internships detected.</p>
                  ) : (
                    <div className="space-y-2">
                      {parsedResult.internships.map((intern) => (
                        <div key={intern.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs">
                          <div className="font-semibold text-slate-900 dark:text-white">{intern.role}</div>
                          <div className="text-slate-600 dark:text-slate-300">{intern.companyName}</div>
                          {intern.summary && (
                            <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                              {intern.summary}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Projects */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FolderGit2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>Projects ({parsedResult.projects.length})</span>
                  </div>
                  {parsedResult.projects.length === 0 ? (
                    <p className="text-xs text-slate-400">No projects detected.</p>
                  ) : (
                    <div className="space-y-2">
                      {parsedResult.projects.map((proj) => (
                        <div key={proj.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs">
                          <div className="font-semibold text-slate-900 dark:text-white">{proj.projectName}</div>
                          {proj.description && (
                            <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                              {proj.description}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Certifications & Achievements */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>
                      Certifications &amp; Hackathons (
                      {parsedResult.certifications.length + parsedResult.hackathons.length})
                    </span>
                  </div>
                  {parsedResult.certifications.length === 0 && parsedResult.hackathons.length === 0 ? (
                    <p className="text-xs text-slate-400">No certifications or hackathons detected.</p>
                  ) : (
                    <div className="space-y-2">
                      {parsedResult.hackathons.map((h) => (
                        <div key={h.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs flex items-start gap-2">
                          <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">{h.title}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{h.achievementOrRank}</div>
                          </div>
                        </div>
                      ))}
                      {parsedResult.certifications.map((c) => (
                        <div key={c.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs">
                          <div className="font-semibold text-slate-900 dark:text-white">{c.title}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.issuingOrganization}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Stepper Actions */}
              <div className="p-5 bg-slate-50/60 dark:bg-slate-800/50 flex flex-col sm:flex-row items-center justify-between gap-3">
                <Link
                  to="/candidate/jd"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Job Description</span>
                </Link>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleContinueToProfile(false)}
                    disabled={isSaving}
                    className="h-10 px-4 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                  >
                    Replace Existing Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleContinueToProfile(true)}
                    disabled={isSaving}
                    className="flex-1 sm:flex-initial h-10 px-5 text-xs font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <span>{isSaving ? "Syncing..." : "Continue to Candidate Profile"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              </div>

              <YourSkillsAssessmentCard
                skills={parsedResult.skills}
                assessedSkills={assessedSkills}
                onStartAssessment={handleStartSkillsAssessment}
                contextLabel="Extracted Resume Skills Assessment"
              />
            </>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 mx-auto flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading font-bold text-slate-900 dark:text-white text-lg">
                  Upload or Paste Your Resume
                </h3>
                <p className="text-[14px] text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Drop a PDF, DOCX, or TXT file on the left — or load the example resume — to extract verified technical skills, education, work experience, and project evidence.
                </p>
              </div>
              <div className="pt-2 flex items-center justify-center gap-3">
                <Link
                  to="/candidate/jd"
                  className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Job Description</span>
                </Link>
                <button
                  type="button"
                  onClick={() => navigate("/candidate/profile-builder")}
                  className="h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Build Profile Manually</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};
