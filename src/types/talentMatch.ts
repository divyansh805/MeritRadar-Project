export type RadixSkillCategory =
  | "COD"    // Coding
  | "DSA"    // Data Structures & Algorithms
  | "OOD"    // Object-Oriented Design
  | "APTI"   // Aptitude & Reasoning
  | "COMM"   // Communication & Soft Skills
  | "AI"     // Artificial Intelligence & Machine Learning
  | "CLOUD"  // Cloud Computing & DevOps
  | "SQL"    // Databases & SQL
  | "SWE"    // Software Engineering Practices
  | "SYSD"   // System Design & Architecture
  | "NETW"   // Computer Networks
  | "OS"     // Operating Systems
  | "OTHER"; // Emerging & Domain Specific

export type BloomLevel = "CU" | "AP" | "AS" | "EV" | "CR";

export interface RadixCategoryMeta {
  code: RadixSkillCategory;
  id: number;
  name: string;
  shortLabel: string;
  description: string;
  color: string;
  bgLight: string;
}

export const RADIX_CATEGORIES: RadixCategoryMeta[] = [
  { code: "COD", id: 1, name: "Coding & Problem Solving", shortLabel: "Coding", description: "Syntax, idioms, polyglot coding, and core algorithmic implementation", color: "#2563EB", bgLight: "#EFF6FF" },
  { code: "DSA", id: 2, name: "Data Structures & Algorithms", shortLabel: "DSA", description: "Trees, graphs, DP, hashing, greedy methods, asymptotic complexity", color: "#7C3AED", bgLight: "#F5F3FF" },
  { code: "APTI", id: 3, name: "Aptitude & Quantitative Reasoning", shortLabel: "Aptitude", description: "Mathematical logic, data interpretation, probability, analytical deduction", color: "#059669", bgLight: "#ECFDF5" },
  { code: "COMM", id: 4, name: "Communication & Soft Skills", shortLabel: "Communication", description: "Technical articulation, stakeholder management, presentations, teamwork", color: "#D97706", bgLight: "#FFFBEB" },
  { code: "OOD", id: 5, name: "Object-Oriented Design", shortLabel: "OO Design", description: "SOLID principles, GoF design patterns, inheritance, polymorphism, clean code", color: "#DC2626", bgLight: "#FEF2F2" },
  { code: "AI", id: 6, name: "AI & Machine Learning", shortLabel: "AI / ML", description: "Deep learning, LLMs, prompt engineering, scikit-learn, NLP, data pipelines", color: "#DB2777", bgLight: "#FDF2F8" },
  { code: "SQL", id: 7, name: "Databases & SQL", shortLabel: "Databases", description: "Relational schemas, query optimization, indexing, ACID transactions, NoSQL", color: "#0891B2", bgLight: "#ECFEFF" },
  { code: "SYSD", id: 8, name: "System Design & Architecture", shortLabel: "System Design", description: "Distributed systems, caching, microservices, load balancing, CAP theorem", color: "#4F46E5", bgLight: "#EEF2FF" },
  { code: "CLOUD", id: 9, name: "Cloud Computing & DevOps", shortLabel: "Cloud / DevOps", description: "AWS/GCP/Azure, Docker, Kubernetes, CI/CD, Terraform, serverless architecture", color: "#0284C7", bgLight: "#F0F9FF" },
  { code: "SWE", id: 10, name: "Software Engineering Practices", shortLabel: "SWE Practices", description: "Git workflows, TDD, code review, agile methodologies, CI/CD observability", color: "#16A34A", bgLight: "#F0FDF4" },
  { code: "NETW", id: 11, name: "Computer Networks", shortLabel: "Networks", description: "TCP/IP, HTTP/3, DNS, socket programming, SSL/TLS, CDN topologies", color: "#EA580C", bgLight: "#FFF7ED" },
  { code: "OS", id: 12, name: "Operating Systems", shortLabel: "OS / Kernel", description: "Processes, threads, IPC, concurrency, virtual memory, POSIX, Linux systems", color: "#475569", bgLight: "#F8FAFC" },
  { code: "OTHER", id: 13, name: "Domain & Emerging Tech", shortLabel: "Other Tech", description: "Mobile dev, Web3, cybersecurity, UI/UX, hardware interfaces", color: "#64748B", bgLight: "#F1F5F9" }
];

export function getRadixCategoryMeta(category: RadixSkillCategory): RadixCategoryMeta {
  const found = RADIX_CATEGORIES.find((c) => c.code === category);
  return found || RADIX_CATEGORIES[12]; // fallback to OTHER
}

export function levelToBloomTaxonomy(level: number): {
  code: BloomLevel;
  name: string;
  badgeColor: string;
  badgeBg: string;
  badgeBorder: string;
} {
  const clamped = Math.max(1, Math.min(10, Math.round(level)));
  if (clamped <= 2) {
    return {
      code: "CU",
      name: "Conceptual Understanding (L1-2)",
      badgeColor: "#0284c7",
      badgeBg: "#f0f9ff",
      badgeBorder: "#bae6fd"
    };
  }
  if (clamped <= 4) {
    return {
      code: "AP",
      name: "Application (L3-4)",
      badgeColor: "#16a34a",
      badgeBg: "#f0fdf4",
      badgeBorder: "#bbf7d0"
    };
  }
  if (clamped <= 6) {
    return {
      code: "AS",
      name: "Analysis & Synthesis (L5-6)",
      badgeColor: "#ca8a04",
      badgeBg: "#fefce8",
      badgeBorder: "#fef08a"
    };
  }
  if (clamped <= 8) {
    return {
      code: "EV",
      name: "Evaluation & Optimization (L7-8)",
      badgeColor: "#dc2626",
      badgeBg: "#fef2f2",
      badgeBorder: "#fecaca"
    };
  }
  return {
    code: "CR",
    name: "Creation & Architecture (L9-10)",
    badgeColor: "#9333ea",
    badgeBg: "#faf5ff",
    badgeBorder: "#e9d5ff"
  };
}

// === CANDIDATE PROFILE ENTITIES ===

export interface CandidateEducation {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: number;
  endYear: number | string;
  gradeOrCgpa?: string;
  current: boolean;
}

export interface CandidateSkill {
  id: string;
  category: RadixSkillCategory;
  skillName: string;
  proficiencyLevel: number; // 1 to 10
  bloomLevel: BloomLevel;
  yearsOfExp?: number;
  evidence?: string;
}

export interface CandidateProject {
  id: string;
  projectName: string;
  description: string;
  technologiesUsed: string[];
  personalContribution?: string;
  projectUrl?: string;
  resultsOrImpact?: string;
}

export interface CandidateHackathon {
  id: string;
  title: string;
  role: string;
  projectName: string;
  year: number | string;
  achievementOrRank: string;
  techStack: string[];
  projectUrl?: string;
  description?: string;
}

export interface CandidateInternship {
  id: string;
  companyName: string;
  role: string;
  durationMonths?: number;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  summary?: string;
  skillsUsed: string[];
  achievements?: string;
}

export interface CandidateCertification {
  id: string;
  title: string;
  issuingOrganization: string;
  issueDate?: string;
  credentialUrl?: string;
  credentialId?: string;
}

export interface CareerPreferences {
  preferredRoles: string[];
  preferredDomains: string[];
  targetCompanies?: string[];
  preferredLocation?: string;
}

export interface CandidateAttachment {
  fileName: string;
  fileType: string;
  fileSize?: number;
  uploadedAt: string;
  rawTextPreview?: string;
}

export interface CandidateProfile {
  id: string;
  userId?: string;
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  summaryHeadline?: string;
  preferredRoles: string[];
  careerPreferences?: CareerPreferences;
  education: CandidateEducation[];
  skills: CandidateSkill[];
  projects: CandidateProject[];
  hackathons: CandidateHackathon[];
  internships: CandidateInternship[];
  certifications: CandidateCertification[];
  additionalInfo?: string;
  attachment?: CandidateAttachment;
  isCompleted?: boolean;
  isDemoData?: boolean;
  createdAt: string;
  updatedAt: string;
}

// === ROLE 1: JD ANALYTICS CONTRACT ===

export interface ExtractedJdSkill {
  id: string;
  category: RadixSkillCategory;
  skillName: string; // original wording
  normalizedSkill: string; // standardized tool/language identifier
  requiredLevel: number; // 1-10
  bloomLevel: BloomLevel;
  importance: "required" | "preferred";
  criticality: "Critical" | "High" | "Medium" | "Low";
  quoteContext?: string;
}

export interface JobDescriptionSkillResult {
  id: string;
  jobTitle: string;
  companyName: string;
  rawDescription: string;
  extractedRoleSummary: string;
  location?: string;
  experienceLevel?: string;
  educationRequirements?: string[];
  eligibilityCriteria?: string[];
  importantKeywords?: string[];
  responsibilities?: string[];
  requiredExperienceYears?: number;
  skills: ExtractedJdSkill[];
  analysisSource?: "ai" | "deterministic";
  analysisStatusNote?: string;
  analyzedAt: string;
}

// === ROLE 2: RESUME PARSING CONTRACT ===

export interface ResumeParseResult {
  candidateName: string;
  email: string;
  phone: string;
  links: {
    github?: string;
    linkedin?: string;
    portfolio?: string;
  };
  summary: string;
  education: CandidateEducation[];
  skills: CandidateSkill[];
  projects: CandidateProject[];
  internships: CandidateInternship[];
  hackathons: CandidateHackathon[];
  certifications: CandidateCertification[];
  rawTextSnippet: string;
  parsedAt: string;
}

// === ROLE 4: TALENT CHECK CONTRACT ===

export interface SkillGapItem {
  category: RadixSkillCategory;
  categoryName: string;
  skillSetId: number;
  candidateLevel: number;
  companyRequiredLevel: number;
  gap: number; // positive = deficit, 0 = matched or exceeds
  status: "EXCEEDS" | "MET" | "MINOR_GAP" | "CRITICAL_GAP";
  criticality: "Critical" | "Important" | "Baseline";
  recommendedTopics: Array<{ level: number; topic: string }>;
}

export interface TalentCheckResult {
  candidateId: string;
  companyId: number;
  companyName: string;
  jobTitle?: string;
  overallReadinessScore: number; // 0 to 100
  readinessTier: "Ready for Interview" | "Moderate Match" | "Upskilling Needed";
  gaps: SkillGapItem[];
  strengths: SkillGapItem[];
  evaluatedAt: string;
}

// === ROLE 5: SKILL MATCHING CONTRACT ===

export type SkillMatchStatus =
  | "Strong Match"
  | "Partial Match"
  | "Needs Verification"
  | "Missing";

export interface SkillMatchComparison {
  skillName: string;
  normalizedSkill: string;
  category: RadixSkillCategory;
  importance: "required" | "preferred";
  weight: number; // 3 for required, 1 for preferred
  matchFactor: number; // 1.0 (strong), 0.5 (partial), 0.25-0.4 (unverified), 0.0 (missing)
  matchStatus: SkillMatchStatus;
  candidateLevel: number;
  jdRequiredLevel: number;
  criticality: "Critical" | "High" | "Medium" | "Low";
  evidenceDescription?: string;
  evidenceType?: "project" | "internship" | "certification" | "hackathon" | "self_assessed" | "none";
  rationale: string;
}

export interface SkillMatchingResult {
  jdId: string;
  jobTitle: string;
  companyName: string;
  overallMatchPercentage: number | null; // null if insufficient data
  status: "COMPUTED" | "INSUFFICIENT_JOB_DATA" | "INCOMPLETE_PROFILE";
  statusMessage?: string;
  matchTier: "Strong Fit" | "Good Potential" | "Skill Gaps Present" | "Insufficient Data";
  matchedSkills: SkillMatchComparison[];
  missingSkills: SkillMatchComparison[];
  surplusSkills: CandidateSkill[];
  totalRequiredCount: number;
  totalPreferredCount: number;
  requiredMatchedCount: number;
  preferredMatchedCount: number;
  formulaExplanation: string;
  recommendations: string[];
  matchedAt: string;
}

// === SAVED IMMUTABLE REPORT SNAPSHOTS ===

export interface SavedSkillMatchReport {
  id: string;
  userId?: string;
  jdId: string;
  jobTitle: string;
  companyName: string;
  profileSnapshot: {
    fullName: string;
    skillCount: number;
    educationLabel?: string;
    experienceCount: number;
    updatedAt: string;
  };
  jdSnapshot?: {
    location?: string;
    experienceLevel?: string;
    educationRequirements?: string[];
    eligibilityCriteria?: string[];
  };
  result: SkillMatchingResult;
  createdAt: string;
}

export interface SavedTalentAssessmentReport {
  id: string;
  userId?: string;
  mode: "active-jd" | "company-bar";
  targetLabel: string;
  result: TalentCheckResult;
  createdAt: string;
}

// === OPPORTUNITY UNLOCK RADAR CONTRACTS ===

export type OpportunityRadarCategory =
  | "direct_match"
  | "hidden_opportunity"
  | "almost_eligible";

export interface RadarRequiredSkill {
  skillSetId: number;
  code: RadixSkillCategory;
  name: string;
  requiredLevel: number;
  matchedByJd: boolean;
}

export interface RadarOpportunity {
  companyId: number;
  companyName: string;
  shortName: string;
  logoUrl?: string;
  companyCategory?: string;
  employeeSize?: string;
  focusSectors?: string;
  category: OpportunityRadarCategory;
  opportunityStatus: "potential_company_intelligence_match" | "verified_active_vacancy";
  derivedRoleTitle: string;
  requiredSkills: RadarRequiredSkill[];
  techStackTags: string[];
  experienceRequirements: string;
  eligibilitySummary: string;
  location: string | null;
  matchPercentage: number;
  reasonsForMatching: string[];
  missingRequirements: string[];
  improvementGuidance?: string;
  applicationLink: string | null;
  companyWebsiteUrl: string | null;
  lastVerifiedDate: string | null;
  syntheticJdText: string;
}

export interface OpportunityUnlockRadarResult {
  jdId: string;
  jdTitle: string;
  totalCompaniesScanned: number;
  directMatches: RadarOpportunity[];
  hiddenOpportunities: RadarOpportunity[];
  almostEligible: RadarOpportunity[];
  generatedAt: string;
  dataSourceNote: string;
}

// === RESUME TESTING CONTRACTS ===

export type ResumeDimensionKey =
  | "technical_skills"
  | "soft_skills"
  | "projects"
  | "experience"
  | "education"
  | "structure_readability"
  | "achievements_impact";

export interface ResumeDimensionEvaluation {
  key: ResumeDimensionKey;
  label: string;
  score: number;
  status: "Strong" | "Adequate" | "Needs Improvement" | "Missing";
  findings: string;
  suggestions: string[];
}

export interface ResumeTestingTargetJd {
  id?: string;
  jobTitle: string;
  companyName: string;
  rawDescription: string;
  sourceLabel?: string;
  requiredSkills?: string[];
  experienceLevel?: string;
  educationRequirements?: string[];
  eligibilityCriteria?: string[];
}

export interface JdResumeComparisonResult {
  jdTitle: string;
  companyName: string;
  overallJdMatchScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  relevantProjectsAndExperience: string[];
  eligibilityCompatibility: string;
  targetedRecommendations: string[];
  suitabilityNote: string;
}

export interface ResumeTestingResult {
  id: string;
  sourceFileName?: string;
  evaluationMode: "ai" | "deterministic";
  overallScore: number;
  scoreExplanation: string;
  dimensions: ResumeDimensionEvaluation[];
  weakSections: string[];
  missingInformation: string[];
  improvementSuggestions: string[];
  bulletRewriteSuggestions: Array<{
    section: string;
    guidance: string;
  }>;
  jdComparison?: JdResumeComparisonResult;
  honestyDisclaimer: string;
  testedAt: string;
}

// === SKILLS ASSESSMENT & JOB READINESS CONTRACTS ===

export interface SkillAssessmentTarget {
  key: string; // canonical normalizeSkillName
  label: string; // clean readable skill label
  category: RadixSkillCategory;
  sourceSkillName?: string;
}

export interface SkillAssessmentQuestion {
  id: string;
  category: RadixSkillCategory;
  skillKeys: string[]; // canonical skill keys this practical question evaluates
  skillLabel: string;
  difficulty: "Core" | "Applied" | "Advanced";
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface SkillAssessmentRecord {
  normalizedSkill: string;
  skillName: string;
  category: RadixSkillCategory;
  assessedLevel: number; // 1 to 10
  scorePercent: number; // 0 to 100
  correctCount: number;
  totalQuestions: number;
  source: "practical_evaluation" | "knowledge_check";
  status: "strong" | "needs_improvement";
  evidenceNote?: string;
  rubricResults?: Array<{
    label: string;
    passed: boolean;
    feedback: string;
  }>;
  assessedAt: string;
}

export interface JdSkillReadinessItem {
  skillName: string;
  normalizedSkill: string;
  category: RadixSkillCategory;
  importance: "required" | "preferred";
  requiredLevel: number;
  inProfile: boolean;
  profileSkillName?: string;
  assessedRecord?: SkillAssessmentRecord;
  bucket: "present_verified" | "needs_assessment" | "needs_improvement" | "missing";
  reason: string;
}

export interface JdReadinessBreakdown {
  jdId: string;
  jobTitle: string;
  companyName: string;
  hasProfileSkills: boolean;
  presentInProfile: JdSkillReadinessItem[];
  needsImprovement: JdSkillReadinessItem[];
  missingSkills: JdSkillReadinessItem[];
  needsAssessment: JdSkillReadinessItem[];
  reusedAssessedCount: number;
}

export interface JobReadinessReport {
  id: string;
  jdId: string;
  jobTitle: string;
  companyName: string;
  overallReadinessScore: number; // 0 to 100
  readinessTier: "Job Ready" | "Moderate Readiness" | "Needs Upskilling";
  skillResults: Array<{
    skillName: string;
    normalizedSkill: string;
    category: RadixSkillCategory;
    assessedLevel: number;
    requiredLevel: number;
    scorePercent: number;
    status: "strong" | "needs_improvement" | "missing";
    reusedPrevious: boolean;
  }>;
  strengths: string[];
  gaps: string[];
  learningPriorities: Array<{
    skillName: string;
    category: RadixSkillCategory;
    currentLevel: number;
    targetLevel: number;
    topics: string[];
  }>;
  reusedAssessedCount: number;
  newlyAssessedCount: number;
  generatedAt: string;
}

