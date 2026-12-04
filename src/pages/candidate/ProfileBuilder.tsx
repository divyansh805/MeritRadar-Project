import React, { useState, useMemo, useRef, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  User,
  Code2,
  FolderGit2,
  Briefcase,
  Award,
  FileSpreadsheet,
  Upload,
  PenLine,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Sparkles,
  RotateCcw,
  Edit3,
  Eye,
  FileText,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Trophy,
  X
} from "lucide-react";
import mammoth from "mammoth";
import { useCandidate } from "@/src/context/CandidateContext";
import { useAuth } from "@/src/context/AuthContext";
import { extractResumeFromText, normalizeSkillName } from "@/src/lib/candidateApi";
import { extractTextFromPdf, MAX_RESUME_FILE_SIZE } from "@/src/lib/pdfExtractor";
import {
  RADIX_CATEGORIES,
  RadixSkillCategory,
  SkillAssessmentTarget,
  levelToBloomTaxonomy,
  getRadixCategoryMeta
} from "@/src/types/talentMatch";
import {
  AnimatedBarFill,
  PageTransition,
  ParsingProgressOverlay
} from "@/src/components/ui/MotionPrimitives";
import {
  FormField,
  INPUT_CLASS,
  InteractiveChip,
  SELECT_CLASS,
  TEXTAREA_CLASS,
  WorkspaceSectionCard
} from "@/src/components/ui/WorkspacePrimitives";
import { SaveProgressModal } from "@/src/components/candidate/SaveProgressModal";
import { ResumeTestingPanel } from "@/src/components/candidate/ResumeTestingPanel";
import { YourSkillsAssessmentCard } from "@/src/components/candidate/YourSkillsAssessmentCard";
import { toast } from "sonner";

type BuilderViewMode = "overview" | "upload" | "manual" | "review" | "testing";
type GuidedStepKey =
  | "personal_education"
  | "skills"
  | "projects"
  | "experience"
  | "certifications_achievements"
  | "additional";

type LegacyOrStepKey =
  | GuidedStepKey
  | "basic"
  | "education"
  | "certifications"
  | "achievements";

const RESUME_PARSING_STAGES = [
  "Reading resume document structure",
  "Extracting contact details and academic history",
  "Identifying technical skills and supporting evidence",
  "Organizing projects, experience, and certifications"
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

const GUIDED_STEPS: Array<{
  key: GuidedStepKey;
  stepNumber: number;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
  explanation: string;
  exampleTip: string;
}> = [
  {
    key: "personal_education",
    stepNumber: 1,
    label: "Personal & Education",
    shortLabel: "Personal & Edu",
    icon: User,
    explanation: "Add your core identity, contact details, links, and academic degrees.",
    exampleTip: "Example: B.Tech in Computer Science (2022–2026), GitHub & LinkedIn links."
  },
  {
    key: "skills",
    stepNumber: 2,
    label: "Skills",
    shortLabel: "Skills",
    icon: Code2,
    explanation: "Record your technical and core skills with honest self-assessed proficiency (L1–L10).",
    exampleTip: "Example: PostgreSQL (L7) — Evidence: Indexed production analytics queries."
  },
  {
    key: "projects",
    stepNumber: 3,
    label: "Projects",
    shortLabel: "Projects",
    icon: FolderGit2,
    explanation: "Document real projects to substantiate your claimed technical skills during matching.",
    exampleTip: "Example: Distributed Task Queue using Java, Redis, and Docker Compose."
  },
  {
    key: "experience",
    stepNumber: 4,
    label: "Experience & Internships",
    shortLabel: "Experience",
    icon: Briefcase,
    explanation: "Include internships, part-time roles, research assistantships, or open-source work.",
    exampleTip: "Example: Backend Intern · Reduced API p95 latency by 38% using caching."
  },
  {
    key: "certifications_achievements",
    stepNumber: 5,
    label: "Certifications & Achievements",
    shortLabel: "Certs & Awards",
    icon: Award,
    explanation: "List verified certifications, hackathon placements, or competitive recognitions.",
    exampleTip: "Example: AWS Certified Cloud Practitioner · SIH 2024 National Finalist."
  },
  {
    key: "additional",
    stepNumber: 6,
    label: "Additional Information",
    shortLabel: "Preferences",
    icon: FileText,
    explanation: "Set target roles, preferred locations, availability, and open-source notes.",
    exampleTip: "Example: Target Roles: Backend Systems Engineer · Preferred Location: Bengaluru / Remote."
  }
];

function mapLegacyToGuidedStep(key: LegacyOrStepKey): GuidedStepKey {
  if (key === "basic" || key === "education") return "personal_education";
  if (key === "certifications" || key === "achievements") return "certifications_achievements";
  return key;
}

export const ProfileBuilder: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const {
    candidate,
    activeJd,
    updateCandidate,
    resetCandidate,
    loadDemoProfile,
    isDemoMode,
    addSkill,
    updateSkill,
    removeSkill,
    addProject,
    updateProject,
    removeProject,
    addEducation,
    updateEducation,
    removeEducation,
    addInternship,
    updateInternship,
    removeInternship,
    addHackathon,
    updateHackathon,
    removeHackathon,
    addCertification,
    updateCertification,
    removeCertification,
    updateCareerPreferences,
    saveResumeDraftToProfile,
    saveProfileToCloud,
    profileCompleteness,
    setResumeDraft,
    updateWorkflowState,
    assessedSkills,
    setSelectedAssessmentTargets
  } = useCandidate();

  const hasPopulatedProfile = Boolean(
    candidate.isCompleted ||
      candidate.skills.length > 0 ||
      candidate.education.length > 0 ||
      candidate.fullName.trim()
  );

  const initialModeParam = searchParams.get("mode");
  const [viewMode, setViewMode] = useState<BuilderViewMode>(() => {
    if (initialModeParam === "upload") return "upload";
    if (initialModeParam === "manual") return "manual";
    if (initialModeParam === "review") return "review";
    if (initialModeParam === "testing") return "testing";
    return hasPopulatedProfile ? "overview" : "manual";
  });

  useEffect(() => {
    const modeParam = searchParams.get("mode");
    if (
      modeParam === "upload" ||
      modeParam === "manual" ||
      modeParam === "review" ||
      modeParam === "overview" ||
      modeParam === "testing"
    ) {
      setViewMode(modeParam);
    } else if (!modeParam) {
      setViewMode(hasPopulatedProfile ? "overview" : "manual");
    }
  }, [searchParams]);

  const switchViewMode = (mode: BuilderViewMode) => {
    setViewMode(mode);
    setSearchParams({ mode }, { replace: true });
  };

  const [activeStep, setActiveStep] = useState<GuidedStepKey>("personal_education");
  const [isSaving, setIsSaving] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [profileJustCreated, setProfileJustCreated] = useState(false);
  const profileSummaryRef = useRef<HTMLDivElement>(null);

  // Resume Upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resumeText, setResumeText] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parsingStageIdx, setParsingStageIdx] = useState(0);
  const [mergeMode, setMergeMode] = useState<"replace" | "merge">("replace");

  // Manual Section Form States (Add + Inline Edit)
  const [skillCat, setSkillCat] = useState<RadixSkillCategory>("COD");
  const [skillName, setSkillName] = useState("");
  const [skillLevel, setSkillLevel] = useState(7);
  const [skillEvidence, setSkillEvidence] = useState("");
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);

  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projTech, setProjTech] = useState("");
  const [projUrl, setProjUrl] = useState("");
  const [editingProjId, setEditingProjId] = useState<string | null>(null);

  const [internCompany, setInternCompany] = useState("");
  const [internRole, setInternRole] = useState("");
  const [internPeriod, setInternPeriod] = useState("");
  const [internSummary, setInternSummary] = useState("");
  const [internSkills, setInternSkills] = useState("");
  const [editingInternId, setEditingInternId] = useState<string | null>(null);

  const [eduInst, setEduInst] = useState("");
  const [eduDeg, setEduDeg] = useState("");
  const [eduField, setEduField] = useState("");
  const [eduStart, setEduStart] = useState("2022");
  const [eduEnd, setEduEnd] = useState("2026");
  const [eduGrade, setEduGrade] = useState("");
  const [editingEduId, setEditingEduId] = useState<string | null>(null);

  const [certTitle, setCertTitle] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certYear, setCertYear] = useState("");
  const [editingCertId, setEditingCertId] = useState<string | null>(null);

  const [hackTitle, setHackTitle] = useState("");
  const [hackRank, setHackRank] = useState("");
  const [hackProject, setHackProject] = useState("");
  const [editingHackId, setEditingHackId] = useState<string | null>(null);

  const targetSkillSet = useMemo(() => {
    const set = new Set<string>();
    if (!activeJd) return set;
    activeJd.skills.forEach((s) => set.add(normalizeSkillName(s.normalizedSkill || s.skillName)));
    return set;
  }, [activeJd]);

  const stepCompletion = useMemo<Record<GuidedStepKey, boolean>>(() => {
    return {
      personal_education: Boolean(
        candidate.fullName.trim() && candidate.email.trim() && candidate.education.length > 0
      ),
      skills: candidate.skills.length > 0,
      projects: (candidate.projects?.length || 0) > 0,
      experience: candidate.internships.length > 0,
      certifications_achievements:
        candidate.certifications.length > 0 || candidate.hackathons.length > 0,
      additional: Boolean(
        candidate.preferredRoles?.length ||
          candidate.careerPreferences?.preferredLocation?.trim() ||
          candidate.additionalInfo?.trim()
      )
    };
  }, [candidate]);

  const activeStepIndex = GUIDED_STEPS.findIndex((s) => s.key === activeStep);
  const activeStepMeta = GUIDED_STEPS[activeStepIndex] || GUIDED_STEPS[0];

  const reviewAudit = useMemo(() => {
    const unverifiedSkills = candidate.skills.filter(
      (s) => !s.evidence || s.evidence.trim().length < 10
    );
    const hasBasic = Boolean(candidate.fullName.trim() && candidate.email.trim());

    return [
      {
        key: "basic" as LegacyOrStepKey,
        title: "Basic Information",
        status: hasBasic
          ? candidate.phone || candidate.location
            ? "Extracted"
            : "Needs Confirmation"
          : "Missing",
        summary: hasBasic
          ? `${candidate.fullName} · ${candidate.email}`
          : "Full name and email address have not been added yet."
      },
      {
        key: "education" as LegacyOrStepKey,
        title: "Education",
        status: candidate.education.length > 0 ? "Extracted" : "Missing",
        summary:
          candidate.education.length > 0
            ? `${candidate.education.length} degree record${candidate.education.length > 1 ? "s" : ""} (${candidate.education[0].degree})`
            : "No education history recorded."
      },
      {
        key: "skills" as LegacyOrStepKey,
        title: "Technical Skills",
        status:
          candidate.skills.length === 0
            ? "Missing"
            : unverifiedSkills.length > 0
            ? "Needs Confirmation"
            : "Extracted",
        summary:
          candidate.skills.length > 0
            ? `${candidate.skills.length} skill${candidate.skills.length === 1 ? "" : "s"} (${unverifiedSkills.length} without project/work evidence)`
            : "No technical or soft skills added."
      },
      {
        key: "projects" as LegacyOrStepKey,
        title: "Projects",
        status: (candidate.projects?.length || 0) > 0 ? "Extracted" : "Missing",
        summary:
          (candidate.projects?.length || 0) > 0
            ? `${candidate.projects.length} project${candidate.projects.length > 1 ? "s" : ""} documented`
            : "No projects documented yet."
      },
      {
        key: "experience" as LegacyOrStepKey,
        title: "Experience / Internships",
        status: candidate.internships.length > 0 ? "Extracted" : "Missing",
        summary:
          candidate.internships.length > 0
            ? `${candidate.internships.length} experience record${candidate.internships.length > 1 ? "s" : ""}`
            : "No internships or work experience added."
      },
      {
        key: "certifications" as LegacyOrStepKey,
        title: "Certifications",
        status: candidate.certifications.length > 0 ? "Extracted" : "Missing",
        summary:
          candidate.certifications.length > 0
            ? `${candidate.certifications.length} certification${candidate.certifications.length > 1 ? "s" : ""}`
            : "No certifications added."
      },
      {
        key: "achievements" as LegacyOrStepKey,
        title: "Achievements & Hackathons",
        status: candidate.hackathons.length > 0 ? "Extracted" : "Missing",
        summary:
          candidate.hackathons.length > 0
            ? `${candidate.hackathons.length} achievement${candidate.hackathons.length > 1 ? "s" : ""}`
            : "No competitions or awards added."
      },
      {
        key: "additional" as LegacyOrStepKey,
        title: "Additional Information & Preferences",
        status:
          candidate.additionalInfo?.trim() || candidate.preferredRoles?.length
            ? "Extracted"
            : "Missing",
        summary:
          candidate.additionalInfo?.trim() || candidate.preferredRoles?.length
            ? `${candidate.preferredRoles?.length || 0} preferred roles set`
            : "Optional target roles, location, and notes."
      }
    ];
  }, [candidate]);

  const runResumeParse = (text: string, sourceName?: string) => {
    if (!text.trim() || text.trim().length < 15) {
      toast.error("Please provide resume content (minimum 15 characters).");
      return;
    }

    setIsParsing(true);
    setParsingStageIdx(0);
    setUploadError(null);

    setTimeout(() => setParsingStageIdx(1), 150);
    setTimeout(() => setParsingStageIdx(2), 320);
    setTimeout(() => setParsingStageIdx(3), 490);
    setTimeout(async () => {
      const parsed = extractResumeFromText(text);
      setResumeDraft(parsed);
      await saveResumeDraftToProfile(parsed, mergeMode === "merge");
      updateWorkflowState({ resumeParsed: true });
      setIsParsing(false);
      toast.success(
        sourceName
          ? `Parsed ${sourceName}: ${parsed.skills.length} skills extracted for review.`
          : `Resume parsed: ${parsed.skills.length} skills extracted for review.`
      );
      switchViewMode("review");
    }, 680);
  };

  const handleResumeFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_RESUME_FILE_SIZE) {
      const msg = `File exceeds 10MB limit.`;
      setUploadError(msg);
      toast.error(msg);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const lower = file.name.toLowerCase();
    const isPdf = lower.endsWith(".pdf") || file.type === "application/pdf";
    const isDocx =
      lower.endsWith(".docx") ||
      file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    const isTxt =
      lower.endsWith(".txt") ||
      lower.endsWith(".md") ||
      file.type === "text/plain" ||
      file.type === "text/markdown";

    if (!isPdf && !isDocx && !isTxt) {
      const msg = "Unsupported format. Upload a PDF (.pdf), Word (.docx), or Text (.txt) resume.";
      setUploadError(msg);
      toast.error(msg);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploadError(null);
    setIsParsing(true);
    setParsingStageIdx(0);

    try {
      let extractedText = "";
      if (isPdf) {
        const buf = await file.arrayBuffer();
        const res = await extractTextFromPdf(buf);
        extractedText = res.text;
      } else if (isDocx) {
        const buf = await file.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer: buf });
        extractedText = res.value;
      } else {
        extractedText = await file.text();
      }

      if (!extractedText.trim() || extractedText.trim().length < 15) {
        throw new Error(
          "No readable text found in this document. Try pasting your resume text below."
        );
      }

      setUploadedFileName(file.name);
      setResumeText(extractedText);
      runResumeParse(extractedText, file.name);
    } catch (err: any) {
      setIsParsing(false);
      const msg = err?.message || "Failed to read resume document.";
      setUploadError(msg);
      toast.error(msg);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCreateProfile = async () => {
    setIsSaving(true);
    const synced = await saveProfileToCloud();
    updateWorkflowState({ profileConfirmed: true });
    setIsSaving(false);
    setProfileJustCreated(true);
    if (synced) {
      toast.success("Your professional profile is ready!");
    }
    switchViewMode("overview");
  };

  const handleJumpToEditSection = (section: LegacyOrStepKey) => {
    setActiveStep(mapLegacyToGuidedStep(section));
    switchViewMode("manual");
  };

  const handleSaveAndContinue = async () => {
    const synced = await saveProfileToCloud();
    if (activeStepIndex < GUIDED_STEPS.length - 1) {
      setActiveStep(GUIDED_STEPS[activeStepIndex + 1].key);
      if (synced) {
        toast.success("Progress saved.");
      }
    } else {
      switchViewMode("review");
    }
  };

  const handleStartSkillsAssessment = (targets: SkillAssessmentTarget[]) => {
    setSelectedAssessmentTargets(targets);
    navigate("/candidate/skills-assessment?mode=skills");
  };

  return (
    <PageTransition className="space-y-6 pb-16">
      {/* Header Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="space-y-1.5">
          <div className="text-[13px] font-semibold text-teal-700 dark:text-teal-400">
            {viewMode === "testing" ? "Resume Intelligence" : "Profile Builder"}
          </div>
          <h1 className="font-heading text-[26px] sm:text-[32px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            {viewMode === "testing"
              ? "Resume Audit & JD Fit Intelligence"
              : "Professional Candidate Profile"}
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            {viewMode === "testing"
              ? "Run a 7-dimension resume readiness check and benchmark suitability against real job descriptions."
              : "Upload a resume or complete the 6-step guided builder. Every detail comes strictly from your entries."}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex flex-wrap p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 gap-1">
            <button
              type="button"
              onClick={() => switchViewMode("overview")}
              className={`h-9 px-3.5 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === "overview"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => switchViewMode("upload")}
              className={`h-9 px-3.5 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === "upload"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Resume</span>
            </button>
            <button
              type="button"
              onClick={() => switchViewMode("manual")}
              className={`h-9 px-3.5 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === "manual"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>6-Step Builder</span>
            </button>
            <button
              type="button"
              onClick={() => switchViewMode("review")}
              className={`h-9 px-3.5 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === "review"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Review</span>
            </button>
            <button
              type="button"
              onClick={() => switchViewMode("testing")}
              className={`h-9 px-3.5 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === "testing"
                  ? "bg-teal-700 text-white shadow-xs"
                  : "text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40"
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Resume Intelligence</span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: UPLOAD RESUME */}
      {viewMode === "upload" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                  Upload Your Resume
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Supports PDF (.pdf), Word (.docx), and Plain Text (.txt).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isDemoMode) {
                    loadDemoProfile();
                  }
                  setUploadedFileName("Example_Resume.txt");
                  setResumeText(EXAMPLE_RESUME_TEXT);
                  runResumeParse(EXAMPLE_RESUME_TEXT, "Example_Resume.txt");
                }}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isDemoMode ? "Load Demo Resume" : "Try in Live Demo"}</span>
              </button>
            </div>

            {uploadError && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer bg-slate-50/50 dark:bg-slate-800/40 hover:bg-teal-50/20 dark:hover:bg-teal-950/20 transition-colors text-center">
              <FileSpreadsheet className="w-9 h-9 text-slate-400 mb-2.5" />
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {uploadedFileName ? uploadedFileName : "Drop resume file or click to browse"}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                PDF, DOCX, or TXT up to 10MB
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={handleResumeFileUpload}
                disabled={isParsing}
                className="hidden"
              />
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-slate-700 dark:text-slate-300">Or paste resume text</label>
                <span className="text-slate-400 tabular-nums">
                  {resumeText.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                rows={10}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste resume sections (Contact, Education, Skills, Experience, Projects, Certifications)..."
                className="w-full p-3.5 text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/40 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="mergeMode"
                    checked={mergeMode === "replace"}
                    onChange={() => setMergeMode("replace")}
                    className="accent-teal-600"
                  />
                  <span>Populate fresh draft</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="mergeMode"
                    checked={mergeMode === "merge"}
                    onChange={() => setMergeMode("merge")}
                    className="accent-teal-600"
                  />
                  <span>Merge with existing</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => runResumeParse(resumeText)}
                disabled={isParsing || !resumeText.trim()}
                className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isParsing ? "Extracting..." : "Extract & Review"}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {isParsing ? (
              <ParsingProgressOverlay
                title="Extracting Resume Details..."
                stages={RESUME_PARSING_STAGES}
                activeStageIndex={parsingStageIdx}
              />
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-4">
                <h2 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                  How Resume Extraction Works
                </h2>
                <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>
                      Extracts only verified contact details, education, skills, projects, internships, certifications, and achievements found in your document.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Missing or unconfirmed details stay clearly flagged during Profile Review so you can complete or refine them manually.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <span>
                      Resume parsing builds your profile only — your job match percentage is calculated after you pair your profile with a job description.
                    </span>
                  </li>
                </ul>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => switchViewMode("manual")}
                    className="text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PenLine className="w-4 h-4" />
                    <span>Prefer to enter details manually? Switch to 6-Step Builder →</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: 6-STEP GUIDED PROFILE BUILDER */}
      {viewMode === "manual" && (
        <div className="space-y-5">
          {/* Top Progress Bar & Utilities */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-teal-700 dark:text-teal-400">
                  Step {activeStepMeta.stepNumber} of {GUIDED_STEPS.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Profile Completeness:{" "}
                  <strong className="text-slate-900 dark:text-white tabular-nums">{profileCompleteness}%</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Skills: <strong className="text-slate-900 dark:text-white tabular-nums">{candidate.skills.length}</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={loadDemoProfile}
                  className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{isDemoMode ? "Reset Demo Data" : "Open Live Demo"}</span>
                </button>
                {hasPopulatedProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      resetCandidate();
                      toast.info("Profile cleared.");
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => switchViewMode("review")}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-slate-900 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Review &amp; Create Profile</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 6-Step Progress Track */}
            <AnimatedBarFill
              percent={Math.round(((activeStepIndex + 1) / GUIDED_STEPS.length) * 100)}
              heightClass="h-1.5"
            />

            {/* 6 Clickable Step Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {GUIDED_STEPS.map((step) => {
                const Icon = step.icon;
                const isActive = activeStep === step.key;
                const isDone = stepCompletion[step.key];

                return (
                  <button
                    key={step.key}
                    type="button"
                    onClick={() => setActiveStep(step.key)}
                    className={`px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      isActive
                        ? "bg-teal-700 border-teal-700 text-white shadow-xs dark:bg-teal-600 dark:border-teal-500"
                        : "bg-slate-50/80 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-teal-50/50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? "text-white"
                          : isDone
                          ? "text-teal-700 dark:text-teal-400"
                          : "text-slate-400"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`flex items-center justify-between gap-1 text-[11px] font-mono ${
                          isActive ? "text-teal-100" : "text-slate-400"
                        }`}
                      >
                        <span>0{step.stepNumber}</span>
                        {isDone ? (
                          <CheckCircle2
                            className={`w-3.5 h-3.5 ${
                              isActive ? "text-white" : "text-teal-600 dark:text-teal-400"
                            }`}
                          />
                        ) : (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? "bg-amber-300" : "bg-amber-500/80"
                            }`}
                            title="Needs details"
                          />
                        )}
                      </div>
                      <div className="text-[13px] font-semibold truncate">{step.shortLabel}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Step Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            {/* Step Banner with Explanation & Helpful Example */}
            <div className="border-b border-slate-100 dark:border-slate-800 pb-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-[20px] sm:text-[22px] font-bold text-slate-900 dark:text-white tracking-tight">
                  Step {activeStepMeta.stepNumber}: {activeStepMeta.label}
                </h2>
                {!stepCompletion[activeStep] && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Incomplete section</span>
                  </span>
                )}
              </div>
              <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeStepMeta.explanation}
              </p>
              <div className="text-[13px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-xl px-3.5 py-2.5 border border-slate-200/70 dark:border-slate-700/60">
                {activeStepMeta.exampleTip}
              </div>
            </div>

            {/* STEP 1: PERSONAL & EDUCATION */}
            {activeStep === "personal_education" && (
              <div className="space-y-8">
                {/* Basic Info */}
                <div className="space-y-4">
                  <h3 className="font-heading text-[16px] font-bold text-slate-900 dark:text-white">
                    Personal Identity &amp; Contact
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Full Name" required>
                      <input
                        type="text"
                        value={candidate.fullName}
                        onChange={(e) => updateCandidate({ fullName: e.target.value })}
                        placeholder="Enter full name"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Email Address" required>
                      <input
                        type="email"
                        value={candidate.email}
                        onChange={(e) => updateCandidate({ email: e.target.value })}
                        placeholder="you@domain.com"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Phone Number">
                      <input
                        type="tel"
                        value={candidate.phone || ""}
                        onChange={(e) => updateCandidate({ phone: e.target.value })}
                        placeholder="Optional phone"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Location">
                      <input
                        type="text"
                        value={candidate.location || ""}
                        onChange={(e) => updateCandidate({ location: e.target.value })}
                        placeholder="City / Region"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="GitHub URL">
                      <input
                        type="url"
                        value={candidate.githubUrl || ""}
                        onChange={(e) => updateCandidate({ githubUrl: e.target.value })}
                        placeholder="https://github.com/username"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="LinkedIn URL">
                      <input
                        type="url"
                        value={candidate.linkedinUrl || ""}
                        onChange={(e) => updateCandidate({ linkedinUrl: e.target.value })}
                        placeholder="https://linkedin.com/in/username"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                  </div>
                  <FormField label="Professional Summary / Headline">
                    <textarea
                      rows={3}
                      value={candidate.summaryHeadline || ""}
                      onChange={(e) => updateCandidate({ summaryHeadline: e.target.value })}
                      placeholder="Summarize your core engineering focus, domain strengths, and target roles..."
                      className={TEXTAREA_CLASS}
                    />
                  </FormField>
                </div>

                {/* Education */}
                <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-[16px] font-bold text-slate-900 dark:text-white">
                      Education ({candidate.education.length})
                    </h3>
                    {editingEduId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEduId(null);
                          setEduInst("");
                          setEduDeg("");
                          setEduField("");
                          setEduGrade("");
                        }}
                        className="text-[13px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField label="Institution / University" required>
                        <input
                          type="text"
                          value={eduInst}
                          onChange={(e) => setEduInst(e.target.value)}
                          placeholder="e.g. JSS Academy of Technical Education"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                      <FormField label="Degree" required>
                        <input
                          type="text"
                          value={eduDeg}
                          onChange={(e) => setEduDeg(e.target.value)}
                          placeholder="e.g. B.Tech, B.S."
                          className={INPUT_CLASS}
                        />
                      </FormField>
                      <FormField label="Field of Study">
                        <input
                          type="text"
                          value={eduField}
                          onChange={(e) => setEduField(e.target.value)}
                          placeholder="e.g. Computer Science"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                      <FormField label="CGPA / Grade">
                        <input
                          type="text"
                          value={eduGrade}
                          onChange={(e) => setEduGrade(e.target.value)}
                          placeholder="e.g. 8.85 CGPA"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                      <FormField label="Start Year">
                        <input
                          type="number"
                          value={eduStart}
                          onChange={(e) => setEduStart(e.target.value)}
                          placeholder="2022"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                      <FormField label="Graduation Year">
                        <input
                          type="text"
                          value={eduEnd}
                          onChange={(e) => setEduEnd(e.target.value)}
                          placeholder="2026"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (!eduInst.trim() || !eduDeg.trim()) {
                            toast.error("Please enter institution and degree.");
                            return;
                          }
                          const payload = {
                            institution: eduInst.trim(),
                            degree: eduDeg.trim(),
                            fieldOfStudy: eduField.trim() || "Computer Science",
                            startYear: parseInt(eduStart, 10) || 2022,
                            endYear: eduEnd.trim() || 2026,
                            gradeOrCgpa: eduGrade.trim() || undefined,
                            current: false
                          };
                          if (editingEduId) {
                            updateEducation(editingEduId, payload);
                            setEditingEduId(null);
                            toast.success("Education updated.");
                          } else {
                            addEducation(payload);
                            toast.success("Education added.");
                          }
                          setEduInst("");
                          setEduDeg("");
                          setEduField("");
                          setEduGrade("");
                        }}
                        className="h-10 px-5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingEduId ? "Save Changes" : "Add Education"}</span>
                      </button>
                    </div>
                  </div>

                  {candidate.education.length === 0 ? (
                    <p className="text-[14px] text-slate-500 dark:text-slate-400">No education records added yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {candidate.education.map((edu) => (
                        <div key={edu.id} className="py-3.5 flex items-start justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                              {edu.degree} {edu.fieldOfStudy ? `— ${edu.fieldOfStudy}` : ""}
                            </div>
                            <div className="text-[14px] text-slate-600 dark:text-slate-300">{edu.institution}</div>
                            <div className="text-[13px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {edu.startYear} – {edu.endYear}
                              {edu.gradeOrCgpa ? ` · ${edu.gradeOrCgpa}` : ""}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEduId(edu.id);
                                setEduInst(edu.institution);
                                setEduDeg(edu.degree);
                                setEduField(edu.fieldOfStudy || "");
                                setEduStart(String(edu.startYear));
                                setEduEnd(String(edu.endYear));
                                setEduGrade(edu.gradeOrCgpa || "");
                              }}
                              title="Edit education"
                              className="text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 p-1.5 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeEducation(edu.id)}
                              title="Remove education"
                              className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: SKILLS */}
            {activeStep === "skills" && (
              <div className="space-y-5">
                <div className="bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                      {editingSkillId ? "Edit Skill" : "Add Skill"}
                    </h3>
                    {editingSkillId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSkillId(null);
                          setSkillName("");
                          setSkillEvidence("");
                        }}
                        className="text-[13px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Skill Category">
                      <select
                        value={skillCat}
                        onChange={(e) => setSkillCat(e.target.value as RadixSkillCategory)}
                        className={SELECT_CLASS}
                      >
                        {RADIX_CATEGORIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} — {c.shortLabel}
                          </option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label="Skill Name" required>
                      <input
                        type="text"
                        value={skillName}
                        onChange={(e) => setSkillName(e.target.value)}
                        placeholder="e.g. Docker, SQL, Python"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label={`Self-Assessed Level (${skillLevel}/10)`}>
                      <div className="h-11 flex items-center gap-3 px-3.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl">
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={skillLevel}
                          onChange={(e) => setSkillLevel(parseInt(e.target.value, 10))}
                          className="w-full accent-teal-600 cursor-pointer"
                        />
                        <span className="text-[13px] font-bold text-slate-900 dark:text-white tabular-nums w-10 text-right">
                          L{skillLevel}
                        </span>
                      </div>
                    </FormField>
                    <FormField label="Supporting Evidence (optional)">
                      <input
                        type="text"
                        value={skillEvidence}
                        onChange={(e) => setSkillEvidence(e.target.value)}
                        placeholder="e.g. Used in capstone REST API project"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!skillName.trim()) {
                          toast.error("Enter a skill name.");
                          return;
                        }
                        if (editingSkillId) {
                          updateSkill(editingSkillId, {
                            category: skillCat,
                            skillName: skillName.trim(),
                            proficiencyLevel: skillLevel,
                            evidence: skillEvidence.trim() || undefined
                          });
                          setEditingSkillId(null);
                          toast.success("Skill updated.");
                        } else {
                          addSkill({
                            category: skillCat,
                            skillName: skillName.trim(),
                            proficiencyLevel: skillLevel,
                            evidence: skillEvidence.trim() || undefined
                          });
                          toast.success("Skill added.");
                        }
                        setSkillName("");
                        setSkillEvidence("");
                      }}
                      className="h-10 px-5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{editingSkillId ? "Save Skill" : "Add Skill"}</span>
                    </button>
                  </div>
                </div>
                {candidate.skills.length === 0 ? (
                  <p className="text-[14px] text-slate-500 dark:text-slate-400">No skills added yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {candidate.skills.map((s) => {
                      const meta = getRadixCategoryMeta(s.category);
                      const bloom = levelToBloomTaxonomy(s.proficiencyLevel);
                      const matchesJd = targetSkillSet.has(normalizeSkillName(s.skillName));
                      return (
                        <div
                          key={s.id}
                          className={`p-4 rounded-xl flex items-start justify-between gap-2 border ${
                            matchesJd
                              ? "bg-teal-50/70 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800/70"
                              : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/60"
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
                                {meta.code}
                              </span>
                              <span className="text-[15px] font-semibold text-slate-900 dark:text-white">
                                {s.skillName}
                              </span>
                              {matchesJd && (
                                <span className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                                  · Matches active JD
                                </span>
                              )}
                            </div>
                            <div className="text-[13px] text-slate-500 dark:text-slate-400 tabular-nums">
                              Level {s.proficiencyLevel}/10 · {bloom.code}
                            </div>
                            {s.evidence && (
                              <div className="text-[13px] text-slate-600 dark:text-slate-300">
                                {s.evidence}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSkillId(s.id);
                                setSkillCat(s.category);
                                setSkillName(s.skillName);
                                setSkillLevel(s.proficiencyLevel);
                                setSkillEvidence(s.evidence || "");
                              }}
                              title="Edit skill"
                              className="text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 p-1.5 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSkill(s.id)}
                              title="Remove skill"
                              className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: PROJECTS */}
            {activeStep === "projects" && (
              <div className="space-y-5">
                <div className="bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                      {editingProjId ? "Edit Project" : "Add Project"}
                    </h3>
                    {editingProjId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProjId(null);
                          setProjName("");
                          setProjDesc("");
                          setProjTech("");
                          setProjUrl("");
                        }}
                        className="text-[13px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Project Title" required>
                      <input
                        type="text"
                        value={projName}
                        onChange={(e) => setProjName(e.target.value)}
                        placeholder="e.g. Distributed Task Queue"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Technologies Used (comma-separated)">
                      <input
                        type="text"
                        value={projTech}
                        onChange={(e) => setProjTech(e.target.value)}
                        placeholder="e.g. React, TypeScript, PostgreSQL"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                  </div>
                  <FormField label="Project Summary & Measurable Impact">
                    <textarea
                      rows={3}
                      value={projDesc}
                      onChange={(e) => setProjDesc(e.target.value)}
                      placeholder="Describe architecture, personal contribution, and measurable results..."
                      className={TEXTAREA_CLASS}
                    />
                  </FormField>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                    <div className="sm:col-span-9">
                      <FormField label="Repository or Live URL (optional)">
                        <input
                          type="url"
                          value={projUrl}
                          onChange={(e) => setProjUrl(e.target.value)}
                          placeholder="https://github.com/..."
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!projName.trim()) {
                            toast.error("Enter a project title.");
                            return;
                          }
                          const payload = {
                            projectName: projName.trim(),
                            description: projDesc.trim(),
                            technologiesUsed: projTech
                              .split(",")
                              .map((t) => t.trim())
                              .filter(Boolean),
                            projectUrl: projUrl.trim() || undefined
                          };
                          if (editingProjId) {
                            updateProject(editingProjId, payload);
                            setEditingProjId(null);
                            toast.success("Project updated.");
                          } else {
                            addProject(payload);
                            toast.success("Project added.");
                          }
                          setProjName("");
                          setProjDesc("");
                          setProjTech("");
                          setProjUrl("");
                        }}
                        className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-[13px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingProjId ? "Save Project" : "Add Project"}</span>
                      </button>
                    </div>
                  </div>
                </div>
                {(candidate.projects || []).map((p) => (
                  <div key={p.id} className="py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[15px] font-semibold text-slate-900 dark:text-white">{p.projectName}</div>
                      {p.description && <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">{p.description}</p>}
                      {p.technologiesUsed?.length > 0 && (
                        <div className="text-[12px] font-mono text-slate-500 dark:text-slate-400">
                          {p.technologiesUsed.join(" · ")}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProjId(p.id);
                          setProjName(p.projectName);
                          setProjDesc(p.description || "");
                          setProjTech((p.technologiesUsed || []).join(", "));
                          setProjUrl(p.projectUrl || "");
                        }}
                        title="Edit project"
                        className="text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 p-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeProject(p.id)}
                        title="Remove project"
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* STEP 4: EXPERIENCE & INTERNSHIPS */}
            {activeStep === "experience" && (
              <div className="space-y-5">
                <div className="bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                      {editingInternId ? "Edit Experience" : "Add Experience / Internship"}
                    </h3>
                    {editingInternId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingInternId(null);
                          setInternRole("");
                          setInternCompany("");
                          setInternPeriod("");
                          setInternSummary("");
                          setInternSkills("");
                        }}
                        className="text-[13px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField label="Role Title" required>
                      <input
                        type="text"
                        value={internRole}
                        onChange={(e) => setInternRole(e.target.value)}
                        placeholder="e.g. Software Engineering Intern"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Company Name" required>
                      <input
                        type="text"
                        value={internCompany}
                        onChange={(e) => setInternCompany(e.target.value)}
                        placeholder="e.g. Novacorp Labs"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Duration">
                      <input
                        type="text"
                        value={internPeriod}
                        onChange={(e) => setInternPeriod(e.target.value)}
                        placeholder="e.g. Summer 2024"
                        className={INPUT_CLASS}
                      />
                    </FormField>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                    <div className="sm:col-span-6">
                      <FormField label="Key Responsibilities & Measurable Impact">
                        <input
                          type="text"
                          value={internSummary}
                          onChange={(e) => setInternSummary(e.target.value)}
                          placeholder="e.g. Reduced endpoint latency by 38%"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-4">
                      <FormField label="Skills Used">
                        <input
                          type="text"
                          value={internSkills}
                          onChange={(e) => setInternSkills(e.target.value)}
                          placeholder="e.g. Java, Spring Boot, PostgreSQL"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!internRole.trim() || !internCompany.trim()) {
                            toast.error("Provide role and company name.");
                            return;
                          }
                          const payload = {
                            role: internRole.trim(),
                            companyName: internCompany.trim(),
                            startDate: internPeriod.trim() || undefined,
                            summary: internSummary.trim() || undefined,
                            skillsUsed: internSkills
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean)
                          };
                          if (editingInternId) {
                            updateInternship(editingInternId, payload);
                            setEditingInternId(null);
                            toast.success("Experience updated.");
                          } else {
                            addInternship(payload);
                            toast.success("Experience added.");
                          }
                          setInternRole("");
                          setInternCompany("");
                          setInternPeriod("");
                          setInternSummary("");
                          setInternSkills("");
                        }}
                        className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-[13px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingInternId ? "Save" : "Add"}</span>
                      </button>
                    </div>
                  </div>
                </div>
                {candidate.internships.map((intern) => (
                  <div key={intern.id} className="py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                        {intern.role} · {intern.companyName}
                      </div>
                      {intern.startDate && (
                        <div className="text-[13px] text-slate-500 dark:text-slate-400">{intern.startDate}</div>
                      )}
                      {intern.summary && <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">{intern.summary}</p>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingInternId(intern.id);
                          setInternRole(intern.role);
                          setInternCompany(intern.companyName);
                          setInternPeriod(intern.startDate || "");
                          setInternSummary(intern.summary || "");
                          setInternSkills((intern.skillsUsed || []).join(", "));
                        }}
                        title="Edit experience"
                        className="text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 p-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeInternship(intern.id)}
                        title="Remove experience"
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* STEP 5: CERTIFICATIONS & ACHIEVEMENTS */}
            {activeStep === "certifications_achievements" && (
              <div className="space-y-8">
                {/* Certifications */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-[16px] font-bold text-slate-900 dark:text-white">
                      Certifications ({candidate.certifications.length})
                    </h3>
                    {editingCertId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCertId(null);
                          setCertTitle("");
                          setCertIssuer("");
                          setCertYear("");
                        }}
                        className="text-[13px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                  <div className="bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                    <div className="sm:col-span-5">
                      <FormField label="Certification Title" required>
                        <input
                          type="text"
                          value={certTitle}
                          onChange={(e) => setCertTitle(e.target.value)}
                          placeholder="e.g. AWS Certified Cloud Practitioner"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-3">
                      <FormField label="Issuing Organization">
                        <input
                          type="text"
                          value={certIssuer}
                          onChange={(e) => setCertIssuer(e.target.value)}
                          placeholder="e.g. Amazon Web Services"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-2">
                      <FormField label="Year">
                        <input
                          type="text"
                          value={certYear}
                          onChange={(e) => setCertYear(e.target.value)}
                          placeholder="2024"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!certTitle.trim()) {
                            toast.error("Enter a certification title.");
                            return;
                          }
                          const payload = {
                            title: certTitle.trim(),
                            issuingOrganization: certIssuer.trim() || "Verified Issuer",
                            issueDate: certYear.trim() || undefined
                          };
                          if (editingCertId) {
                            updateCertification(editingCertId, payload);
                            setEditingCertId(null);
                            toast.success("Certification updated.");
                          } else {
                            addCertification(payload);
                            toast.success("Certification added.");
                          }
                          setCertTitle("");
                          setCertIssuer("");
                          setCertYear("");
                        }}
                        className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingCertId ? "Save" : "Add"}</span>
                      </button>
                    </div>
                  </div>
                  {candidate.certifications.map((c) => (
                    <div key={c.id} className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="text-[15px] font-semibold text-slate-900 dark:text-white">{c.title}</div>
                        <div className="text-[13px] text-slate-500 dark:text-slate-400">
                          {c.issuingOrganization} {c.issueDate ? `· ${c.issueDate}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCertId(c.id);
                            setCertTitle(c.title);
                            setCertIssuer(c.issuingOrganization || "");
                            setCertYear(c.issueDate || "");
                          }}
                          title="Edit certification"
                          className="text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 p-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCertification(c.id)}
                          title="Remove certification"
                          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Achievements */}
                <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-[16px] font-bold text-slate-900 dark:text-white">
                      Achievements &amp; Hackathons ({candidate.hackathons.length})
                    </h3>
                    {editingHackId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHackId(null);
                          setHackTitle("");
                          setHackRank("");
                          setHackProject("");
                        }}
                        className="text-[13px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                  <div className="bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                    <div className="sm:col-span-5">
                      <FormField label="Hackathon or Award Title" required>
                        <input
                          type="text"
                          value={hackTitle}
                          onChange={(e) => setHackTitle(e.target.value)}
                          placeholder="e.g. Smart India Hackathon (SIH)"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-3">
                      <FormField label="Rank / Recognition">
                        <input
                          type="text"
                          value={hackRank}
                          onChange={(e) => setHackRank(e.target.value)}
                          placeholder="e.g. 1st Runner Up"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-2">
                      <FormField label="Project">
                        <input
                          type="text"
                          value={hackProject}
                          onChange={(e) => setHackProject(e.target.value)}
                          placeholder="Optional"
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!hackTitle.trim()) {
                            toast.error("Enter an achievement title.");
                            return;
                          }
                          const payload = {
                            title: hackTitle.trim(),
                            role: "Participant",
                            projectName: hackProject.trim() || "Team Project",
                            year: new Date().getFullYear(),
                            achievementOrRank: hackRank.trim() || "Finalist",
                            techStack: []
                          };
                          if (editingHackId) {
                            updateHackathon(editingHackId, payload);
                            setEditingHackId(null);
                            toast.success("Achievement updated.");
                          } else {
                            addHackathon(payload);
                            toast.success("Achievement added.");
                          }
                          setHackTitle("");
                          setHackRank("");
                          setHackProject("");
                        }}
                        className="w-full h-11 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingHackId ? "Save" : "Add"}</span>
                      </button>
                    </div>
                  </div>
                  {candidate.hackathons.map((h) => (
                    <div key={h.id} className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="text-[15px] font-semibold text-slate-900 dark:text-white">{h.title}</div>
                        <div className="text-[13px] text-slate-500 dark:text-slate-400">
                          {h.achievementOrRank} {h.projectName ? `· ${h.projectName}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHackId(h.id);
                            setHackTitle(h.title);
                            setHackRank(h.achievementOrRank || "");
                            setHackProject(h.projectName || "");
                          }}
                          title="Edit achievement"
                          className="text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 p-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHackathon(h.id)}
                          title="Remove achievement"
                          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 6: ADDITIONAL INFORMATION */}
            {activeStep === "additional" && (
              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="block text-[13px] font-medium text-slate-700 dark:text-slate-300">
                    Target Roles
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Full Stack Software Engineer",
                      "Backend Systems Engineer",
                      "Cloud & DevOps Engineer",
                      "Data Analyst / Engineer",
                      "Site Reliability Engineer",
                      "AI / ML Engineer"
                    ].map((role) => {
                      const selected = (candidate.preferredRoles || []).includes(role);
                      return (
                        <InteractiveChip
                          key={role}
                          selected={selected}
                          onClick={() => {
                            const current = candidate.preferredRoles || [];
                            const updated = selected
                              ? current.filter((r) => r !== role)
                              : [...current, role];
                            updateCandidate({ preferredRoles: updated });
                          }}
                        >
                          {role}
                        </InteractiveChip>
                      );
                    })}
                  </div>
                </div>
                <FormField label="Preferred Location" className="max-w-md">
                  <input
                    type="text"
                    value={candidate.careerPreferences?.preferredLocation || ""}
                    onChange={(e) =>
                      updateCareerPreferences({ preferredLocation: e.target.value })
                    }
                    placeholder="e.g. Bengaluru / Delhi NCR / Remote"
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField label="Additional Notes (Languages, Publications, Availability, Open Source)">
                  <textarea
                    rows={3}
                    value={candidate.additionalInfo || ""}
                    onChange={(e) => updateCandidate({ additionalInfo: e.target.value })}
                    placeholder="Add notice period, graduation availability, open-source contributions, or extra details..."
                    className={TEXTAREA_CLASS}
                  />
                </FormField>
              </div>
            )}

            {/* Step Footer Controls: Previous, Save Progress, Save & Continue */}
            <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={activeStepIndex === 0}
                  onClick={() => {
                    if (activeStepIndex > 0) {
                      setActiveStep(GUIDED_STEPS[activeStepIndex - 1].key);
                    }
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    saveProfileToCloud();
                    if (!isAuthenticated) {
                      setSaveModalOpen(true);
                    }
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>Save Progress</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveAndContinue}
                className="px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span>
                  {activeStepIndex < GUIDED_STEPS.length - 1
                    ? "Save & Continue"
                    : "Save & Review Profile"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: PROFILE REVIEW */}
      {viewMode === "review" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
                  Profile Review &amp; Verification
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  Verify extracted details below. Missing or unconfirmed sections remain transparent so you can refine them anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreateProfile}
                disabled={isSaving}
                className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSaving ? "Creating Profile..." : "Create My Profile"}</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {reviewAudit.map((row) => (
                <div
                  key={row.key}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{row.title}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                          row.status === "Extracted"
                            ? "bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
                            : row.status === "Needs Confirmation"
                            ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{row.summary}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleJumpToEditSection(row.key)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Edit</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="p-6 bg-slate-50/70 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => switchViewMode("manual")}
                className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                ← Back to 6-Step Builder
              </button>
              <button
                type="button"
                onClick={handleCreateProfile}
                disabled={isSaving}
                className="w-full sm:w-auto px-6 py-2.5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Create My Profile</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {candidate.skills.length > 0 && (
            <YourSkillsAssessmentCard
              skills={candidate.skills}
              assessedSkills={assessedSkills}
              onStartAssessment={handleStartSkillsAssessment}
              contextLabel="Extracted Profile Skills Verification"
            />
          )}
        </div>
      )}

      {/* VIEW 4: PROFILE OVERVIEW */}
      {viewMode === "overview" && (
        <div className="space-y-6">
          {(profileJustCreated || candidate.isCompleted) && (
            <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300 uppercase tracking-wider">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Profile Saved</span>
                </div>
                <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight">
                  Your professional profile is ready!
                </h2>
                <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-2xl">
                  Explore how your skills align with real job opportunities or run Resume Intelligence.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to="/candidate/jd"
                  className="px-5 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Analyse a Job Description</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {activeJd && candidate.skills.length > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate("/candidate/match")}
                    className="px-4 py-3 bg-white text-slate-900 hover:bg-slate-100 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Match with {activeJd.jobTitle}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setProfileJustCreated(false);
                    profileSummaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                >
                  View My Profile
                </button>
              </div>
            </div>
          )}

          {/* Identity & Completeness Summary */}
          <div
            ref={profileSummaryRef}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-5"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-900 dark:bg-teal-600 text-white font-bold text-lg flex items-center justify-center shrink-0 font-heading shadow-xs">
                  {(candidate.fullName || "S").charAt(0).toUpperCase()}
                </div>
                <div className="space-y-1">
                  <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    {candidate.fullName || "Profile Draft (Name Not Added)"}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                    {candidate.summaryHeadline || "No headline added yet."}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span>{candidate.email || "Email not specified"}</span>
                    {candidate.phone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{candidate.phone}</span>
                      </>
                    )}
                    {candidate.location && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{candidate.location}</span>
                      </>
                    )}
                    {candidate.githubUrl && (
                      <>
                        <span aria-hidden="true">·</span>
                        <a
                          href={candidate.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1"
                        >
                          GitHub <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    )}
                    {candidate.linkedinUrl && (
                      <>
                        <span aria-hidden="true">·</span>
                        <a
                          href={candidate.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1"
                        >
                          LinkedIn <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => switchViewMode("manual")}
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchViewMode("testing")}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Run Resume Intelligence</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Profile Completeness</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">{profileCompleteness}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full"
                    style={{ width: `${profileCompleteness}%` }}
                  />
                </div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl px-4 py-2.5 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Technical Skills:</span>{" "}
                <strong className="text-slate-900 dark:text-white tabular-nums">{candidate.skills.length}</strong>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl px-4 py-2.5 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Projects:</span>{" "}
                <strong className="text-slate-900 dark:text-white tabular-nums">{candidate.projects?.length || 0}</strong>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl px-4 py-2.5 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Experience:</span>{" "}
                <strong className="text-slate-900 dark:text-white tabular-nums">{candidate.internships.length}</strong>
              </div>
            </div>
          </div>

          {/* Skills Grid */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                Technical Skills ({candidate.skills.length})
              </h3>
              <button
                type="button"
                onClick={() => handleJumpToEditSection("skills")}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                Edit Skills
              </button>
            </div>
            {candidate.skills.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No skills added yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {candidate.skills.map((skill) => {
                  const meta = getRadixCategoryMeta(skill.category);
                  const bloom = levelToBloomTaxonomy(skill.proficiencyLevel);
                  return (
                    <div key={skill.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="font-semibold text-slate-500 dark:text-slate-400">{meta.code}</span>
                        <span className="font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                          L{skill.proficiencyLevel} · {bloom.code}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {skill.skillName}
                      </div>
                      {skill.evidence && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">{skill.evidence}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <YourSkillsAssessmentCard
            skills={candidate.skills}
            assessedSkills={assessedSkills}
            onStartAssessment={handleStartSkillsAssessment}
            contextLabel="Profile Skills Assessment"
          />

          {/* Education, Projects, Experience, Certifications Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <WorkspaceSectionCard
              title="Education"
              subtitle={`${candidate.education.length} academic record${candidate.education.length === 1 ? "" : "s"}`}
              icon={<GraduationCap className="w-4 h-4" />}
              action={
                <button
                  type="button"
                  onClick={() => handleJumpToEditSection("personal_education")}
                  className="text-[13px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Edit
                </button>
              }
            >
              {candidate.education.length === 0 ? (
                <p className="text-[14px] text-slate-500 dark:text-slate-400">No education records listed.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/90 -my-1">
                  {candidate.education.map((edu) => (
                    <div key={edu.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                      <div className="text-[15px] font-semibold text-slate-900 dark:text-white leading-snug">
                        {edu.degree}
                        {edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ""}
                      </div>
                      <div className="text-[14px] text-slate-600 dark:text-slate-300">
                        {edu.institution}
                      </div>
                      <div className="text-[13px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {edu.startYear} – {edu.endYear}
                        {edu.gradeOrCgpa ? ` · ${edu.gradeOrCgpa}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </WorkspaceSectionCard>

            <WorkspaceSectionCard
              title={`Projects (${candidate.projects?.length || 0})`}
              subtitle="Documented engineering & academic builds"
              icon={<FolderGit2 className="w-4 h-4" />}
              action={
                <button
                  type="button"
                  onClick={() => handleJumpToEditSection("projects")}
                  className="text-[13px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Edit
                </button>
              }
            >
              {(candidate.projects || []).length === 0 ? (
                <p className="text-[14px] text-slate-500 dark:text-slate-400">No projects documented.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/90 -my-1">
                  {(candidate.projects || []).map((p) => (
                    <div key={p.id} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                          {p.projectName}
                        </div>
                        {p.projectUrl && (
                          <a
                            href={p.projectUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[12px] font-medium text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 shrink-0"
                          >
                            Link <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {p.description && (
                        <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {p.description}
                        </p>
                      )}
                      {p.technologiesUsed && p.technologiesUsed.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {p.technologiesUsed.map((tech) => (
                            <span
                              key={tech}
                              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </WorkspaceSectionCard>

            <WorkspaceSectionCard
              title={`Experience (${candidate.internships.length})`}
              subtitle="Internships & applied engineering roles"
              icon={<Briefcase className="w-4 h-4" />}
              action={
                <button
                  type="button"
                  onClick={() => handleJumpToEditSection("experience")}
                  className="text-[13px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Edit
                </button>
              }
            >
              {candidate.internships.length === 0 ? (
                <p className="text-[14px] text-slate-500 dark:text-slate-400">
                  No work experience or internships recorded.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/90 -my-1">
                  {candidate.internships.map((intern) => (
                    <div key={intern.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                      <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                        {intern.role} · {intern.companyName}
                      </div>
                      {intern.startDate && (
                        <div className="text-[13px] text-slate-500 dark:text-slate-400">
                          {intern.startDate}
                        </div>
                      )}
                      {intern.summary && (
                        <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {intern.summary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </WorkspaceSectionCard>

            <WorkspaceSectionCard
              title="Certifications & Achievements"
              subtitle={`${candidate.certifications.length} certification${candidate.certifications.length === 1 ? "" : "s"} · ${candidate.hackathons.length} achievement${candidate.hackathons.length === 1 ? "" : "s"}`}
              icon={<Trophy className="w-4 h-4" />}
              action={
                <button
                  type="button"
                  onClick={() => handleJumpToEditSection("certifications_achievements")}
                  className="text-[13px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Edit
                </button>
              }
            >
              {candidate.certifications.length === 0 && candidate.hackathons.length === 0 ? (
                <p className="text-[14px] text-slate-500 dark:text-slate-400">
                  No certifications or achievements recorded.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/90 -my-1">
                  {candidate.certifications.map((c) => (
                    <div key={c.id} className="py-3 first:pt-1 last:pb-1 space-y-0.5">
                      <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                        {c.title}
                      </div>
                      <div className="text-[13px] text-slate-500 dark:text-slate-400">
                        {c.issuingOrganization}
                        {c.issueDate ? ` · ${c.issueDate}` : ""}
                      </div>
                    </div>
                  ))}
                  {candidate.hackathons.map((h) => (
                    <div key={h.id} className="py-3 first:pt-1 last:pb-1 space-y-0.5">
                      <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                        {h.title}
                      </div>
                      <div className="text-[13px] font-medium text-amber-700 dark:text-amber-400">
                        {h.achievementOrRank}
                        {h.projectName ? ` · ${h.projectName}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </WorkspaceSectionCard>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {activeJd ? (
                <span>
                  Ready to evaluate against <strong className="text-slate-900 dark:text-white">{activeJd.jobTitle}</strong> ({activeJd.companyName})
                </span>
              ) : (
                <span>Next: Analyse a job description to see how well your profile matches.</span>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                to="/candidate/jd"
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <span>Analyse a Job Description</span>
              </Link>
              {activeJd && candidate.skills.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigate("/candidate/match")}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Run Skill Matching</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 5: RESUME INTELLIGENCE */}
      {viewMode === "testing" && (
        <div className="space-y-6">
          <ResumeTestingPanel />
          {candidate.skills.length > 0 && (
            <YourSkillsAssessmentCard
              skills={candidate.skills}
              assessedSkills={assessedSkills}
              onStartAssessment={handleStartSkillsAssessment}
              contextLabel="Resume Audit Skills Assessment"
            />
          )}
        </div>
      )}

      <SaveProgressModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onSuccess={() => saveProfileToCloud()}
      />
    </PageTransition>
  );
};
