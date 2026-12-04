import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import {
  CandidateProfile,
  CandidateSkill,
  CandidateProject,
  CandidateEducation,
  CandidateHackathon,
  CandidateInternship,
  CandidateCertification,
  CareerPreferences,
  JobDescriptionSkillResult,
  ResumeParseResult,
  SavedSkillMatchReport,
  SavedTalentAssessmentReport,
  TalentCheckResult,
  ResumeTestingTargetJd,
  ResumeTestingResult,
  SkillAssessmentRecord,
  SkillAssessmentTarget,
  JobReadinessReport,
  levelToBloomTaxonomy
} from "@/src/types/talentMatch";
import {
  getStoredCandidateProfile,
  saveCandidateProfile,
  getDemoCandidateProfile,
  saveDemoCandidateProfile,
  clearDemoAllStorage,
  DEMO_USER_NAMESPACE,
  BLANK_CANDIDATE_PROFILE,
  SAMPLE_CANDIDATE_PROFILE,
  SAMPLE_RESUME_DRAFT,
  calculateProfileCompleteness,
  isDemoProfilePayload,
  getDemoJds,
  saveDemoJd,
  deleteDemoJd,
  getDemoActiveJd,
  saveDemoActiveJd,
  getDemoMatchReports,
  getDefaultDemoMatchReports,
  getDemoAssessedSkills,
  getDefaultDemoAssessedSkills,
  getDemoAssessmentReports,
  getDefaultDemoAssessmentReports,
  getDemoJobReadinessReports,
  getDefaultDemoJobReadinessReports,
  getStoredJds,
  saveStoredJd,
  deleteStoredJd,
  getStoredActiveJd,
  saveStoredActiveJd,
  normalizeSkillName,
  getWorkflowProgressState,
  saveWorkflowProgressState,
  WorkflowProgressState,
  getStoredMatchReports,
  saveMatchReportSnapshot,
  deleteMatchReportSnapshot,
  getStoredAssessmentReports,
  saveAssessmentReportSnapshot,
  deleteAssessmentReportSnapshot,
  getStoredAssessedSkills,
  saveStoredAssessedSkills,
  clearStoredAssessedSkills,
  getStoredJobReadinessReports,
  saveStoredJobReadinessReport,
  evaluateSkillMatching
} from "@/src/lib/candidateApi";
import { useAuth } from "@/src/context/AuthContext";
import {
  supabase,
  isSupabaseConfigured,
  withTimeout
} from "@/src/lib/supabaseClient";
import {
  submitCandidateProfileToSupabase,
  syncPendingSubmissionsForUser,
  getLatestPendingDraftForUser,
  type CloudSyncStatus,
  type PendingSyncBatchResult
} from "@/src/lib/submissionSync";
import { listPendingSubmissions } from "@/src/lib/indexedDbCache";
import { toast } from "sonner";

const DEMO_SESSION_KEY = "meritradar_demo_mode_v1";
const LEGACY_DEMO_SESSION_KEY = "skillsync_demo_mode_v1";

function readDemoSessionFlag(): boolean {
  try {
    return (
      typeof sessionStorage !== "undefined" &&
      (sessionStorage.getItem(DEMO_SESSION_KEY) === "1" ||
        sessionStorage.getItem(LEGACY_DEMO_SESSION_KEY) === "1")
    );
  } catch {
    return false;
  }
}

function writeDemoSessionFlag(active: boolean): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    if (active) {
      sessionStorage.setItem(DEMO_SESSION_KEY, "1");
    } else {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
      sessionStorage.removeItem(LEGACY_DEMO_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

interface CandidateContextType {
  candidate: CandidateProfile;
  setCandidate: React.Dispatch<React.SetStateAction<CandidateProfile>>;
  updateCandidate: (partial: Partial<CandidateProfile>) => void;
  resetCandidate: () => void;
  enterDemoMode: () => void;
  exitDemoMode: (silent?: boolean) => void;
  resetDemoMode: () => void;
  loadDemoProfile: () => void;
  clearDemoProfile: () => void;
  isDemoMode: boolean;

  // Skills helpers
  addSkill: (skill: Omit<CandidateSkill, "id" | "bloomLevel">) => void;
  updateSkill: (id: string, updates: Partial<CandidateSkill>) => void;
  removeSkill: (id: string) => void;

  // Projects helpers
  addProject: (proj: Omit<CandidateProject, "id">) => void;
  updateProject: (id: string, updates: Partial<CandidateProject>) => void;
  removeProject: (id: string) => void;

  // Education helpers
  addEducation: (edu: Omit<CandidateEducation, "id">) => void;
  updateEducation: (id: string, updates: Partial<CandidateEducation>) => void;
  removeEducation: (id: string) => void;

  // Hackathons helpers
  addHackathon: (hack: Omit<CandidateHackathon, "id">) => void;
  updateHackathon: (id: string, updates: Partial<CandidateHackathon>) => void;
  removeHackathon: (id: string) => void;

  // Internships helpers
  addInternship: (intern: Omit<CandidateInternship, "id">) => void;
  updateInternship: (id: string, updates: Partial<CandidateInternship>) => void;
  removeInternship: (id: string) => void;

  // Certifications helpers
  addCertification: (cert: Omit<CandidateCertification, "id">) => void;
  updateCertification: (id: string, updates: Partial<CandidateCertification>) => void;
  removeCertification: (id: string) => void;

  // Career Preferences
  updateCareerPreferences: (prefs: Partial<CareerPreferences>) => void;

  // JD management
  savedJds: JobDescriptionSkillResult[];
  activeJd: JobDescriptionSkillResult | null;
  setActiveJd: (jd: JobDescriptionSkillResult | null) => void;
  saveNewJd: (jd: JobDescriptionSkillResult) => void;
  removeSavedJd: (jdId: string) => void;

  // Resume Draft Integration (Role 2 -> Role 3)
  resumeDraft: ResumeParseResult | null;
  setResumeDraft: (draft: ResumeParseResult | null) => void;
  applyResumeDraftToProfile: (draft: ResumeParseResult, mergeOnly?: boolean) => void;
  saveResumeDraftToProfile: (
    draft: ResumeParseResult,
    mergeOnly?: boolean
  ) => Promise<{
    success: boolean;
    pendingSync?: boolean;
    syncStatus?: CloudSyncStatus;
    error?: string;
    profile?: CandidateProfile;
  }>;

  // Immutable Reports Archive (Skill Matching & Talent Assessment)
  matchReports: SavedSkillMatchReport[];
  generateAndSaveMatchReport: (jdId?: string) => SavedSkillMatchReport | null;
  deleteMatchReport: (id: string) => void;

  assessmentReports: SavedTalentAssessmentReport[];
  saveAssessmentReport: (
    result: TalentCheckResult,
    mode: "active-jd" | "company-bar",
    targetLabel: string
  ) => SavedTalentAssessmentReport;
  deleteAssessmentReport: (id: string) => void;

  // Save to Supabase Cloud & Sync Reliability State
  saveProfileToCloud: () => Promise<boolean>;
  cloudSyncStatus: CloudSyncStatus;
  pendingSyncCount: number;
  syncPendingDrafts: () => Promise<PendingSyncBatchResult>;
  profileCompleteness: number;

  // Workflow Progress Tracking
  workflowState: WorkflowProgressState;
  updateWorkflowState: (partial: Partial<WorkflowProgressState>) => void;

  // Connected Radar -> Resume Testing State
  testingTargetJd: ResumeTestingTargetJd | null;
  setTestingTargetJd: (target: ResumeTestingTargetJd | null) => void;
  latestResumeTestResult: ResumeTestingResult | null;
  setLatestResumeTestResult: (res: ResumeTestingResult | null) => void;

  // Practical Skills Knowledge Assessment & Job Readiness
  assessedSkills: SkillAssessmentRecord[];
  saveSkillAssessments: (records: SkillAssessmentRecord[]) => SkillAssessmentRecord[];
  clearAssessedSkills: () => void;
  selectedAssessmentTargets: SkillAssessmentTarget[];
  setSelectedAssessmentTargets: (targets: SkillAssessmentTarget[]) => void;
  jobReadinessReports: JobReadinessReport[];
  saveJobReadinessReport: (report: JobReadinessReport) => JobReadinessReport[];
}

const CandidateContext = createContext<CandidateContextType | undefined>(undefined);

/**
 * Merges a parsed resume draft into an existing candidate profile with strict deduplication
 * and protection against overwriting valid fields with empty strings.
 */
export function mergeResumeDraftIntoCandidate(
  prev: CandidateProfile,
  draft: ResumeParseResult,
  mergeOnly = true
): CandidateProfile {
  // Deduplicate skills by category and normalized skill name or lowercase name
  const updatedSkills = mergeOnly
    ? [
        ...draft.skills.filter(
          (ds) =>
            !prev.skills.some(
              (ps) =>
                ps.category === ds.category &&
                (ps.skillName.toLowerCase() === ds.skillName.toLowerCase() ||
                  normalizeSkillName(ps.skillName) === normalizeSkillName(ds.skillName))
            )
        ),
        ...prev.skills
      ]
    : draft.skills;

  // Education deduplication
  const mergedEducation = mergeOnly
    ? [
        ...draft.education.filter(
          (de) =>
            !prev.education.some(
              (pe) =>
                pe.institution.toLowerCase().trim() === de.institution.toLowerCase().trim() &&
                pe.degree.toLowerCase().trim() === de.degree.toLowerCase().trim()
            )
        ),
        ...prev.education
      ]
    : draft.education.length > 0
    ? draft.education
    : prev.education;

  // Projects deduplication
  const mergedProjects = mergeOnly
    ? [
        ...(draft.projects || []).filter(
          (dp) =>
            !(prev.projects || []).some(
              (pp) => pp.projectName.toLowerCase().trim() === dp.projectName.toLowerCase().trim()
            )
        ),
        ...(prev.projects || [])
      ]
    : draft.projects && draft.projects.length > 0
    ? draft.projects
    : prev.projects || [];

  // Internships deduplication
  const mergedInternships = mergeOnly
    ? [
        ...(draft.internships || []).filter(
          (di) =>
            !(prev.internships || []).some(
              (pi) =>
                pi.companyName.toLowerCase().trim() === di.companyName.toLowerCase().trim() &&
                pi.role.toLowerCase().trim() === di.role.toLowerCase().trim()
            )
        ),
        ...(prev.internships || [])
      ]
    : draft.internships && draft.internships.length > 0
    ? draft.internships
    : prev.internships || [];

  // Hackathons deduplication
  const mergedHackathons = mergeOnly
    ? [
        ...(draft.hackathons || []).filter(
          (dh) =>
            !(prev.hackathons || []).some(
              (ph) => ph.title.toLowerCase().trim() === dh.title.toLowerCase().trim()
            )
        ),
        ...(prev.hackathons || [])
      ]
    : draft.hackathons && draft.hackathons.length > 0
    ? draft.hackathons
    : prev.hackathons || [];

  // Certifications deduplication
  const mergedCerts = mergeOnly
    ? [
        ...(draft.certifications || []).filter(
          (dc) =>
            !(prev.certifications || []).some(
              (pc) => pc.title.toLowerCase().trim() === dc.title.toLowerCase().trim()
            )
        ),
        ...(prev.certifications || [])
      ]
    : draft.certifications && draft.certifications.length > 0
    ? draft.certifications
    : prev.certifications || [];

  const hasNewName = Boolean(
    draft.candidateName &&
      draft.candidateName.trim() !== "" &&
      draft.candidateName !== "Candidate Name" &&
      draft.candidateName.length > 2
  );

  return {
    ...prev,
    fullName: hasNewName ? draft.candidateName.trim() : prev.fullName,
    email: (draft.email && draft.email.trim()) || prev.email,
    phone: (draft.phone && draft.phone.trim()) || prev.phone,
    githubUrl: (draft.links?.github && draft.links.github.trim()) || prev.githubUrl,
    linkedinUrl: (draft.links?.linkedin && draft.links.linkedin.trim()) || prev.linkedinUrl,
    portfolioUrl: (draft.links?.portfolio && draft.links.portfolio.trim()) || prev.portfolioUrl,
    summaryHeadline: (draft.summary && draft.summary.trim()) || prev.summaryHeadline,
    skills: updatedSkills,
    education: mergedEducation,
    projects: mergedProjects,
    internships: mergedInternships,
    hackathons: mergedHackathons,
    certifications: mergedCerts,
    isCompleted: true,
    updatedAt: new Date().toISOString()
  };
}

export const CandidateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, supabaseUser, setHasCompletedProfile } = useAuth();

  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => readDemoSessionFlag());
  const prevUserIdRef = useRef<string | undefined>(user?.id);
  const storageNamespace = isDemoMode ? DEMO_USER_NAMESPACE : user?.id;

  const [candidate, setCandidate] = useState<CandidateProfile>(() => {
    if (readDemoSessionFlag()) {
      return getDemoCandidateProfile();
    }
    const stored = getStoredCandidateProfile(user?.id);
    if (user && !user.isDemoUser && !stored.email && user.email) {
      return { ...stored, email: user.email, isDemoData: false };
    }
    return stored;
  });

  const [savedJds, setSavedJds] = useState<JobDescriptionSkillResult[]>(() =>
    readDemoSessionFlag() ? getDemoJds() : getStoredJds(user?.id)
  );
  const [activeJdState, setActiveJdState] = useState<JobDescriptionSkillResult | null>(() => {
    return readDemoSessionFlag() ? getDemoActiveJd() : getStoredActiveJd(user?.id);
  });

  const setActiveJd = (jd: JobDescriptionSkillResult | null) => {
    setActiveJdState(jd);
    if (isDemoMode) {
      saveDemoActiveJd(jd);
    } else {
      saveStoredActiveJd(jd, user?.id);
    }
  };
  const activeJd = activeJdState;
  const [resumeDraft, setResumeDraft] = useState<ResumeParseResult | null>(() =>
    readDemoSessionFlag() ? SAMPLE_RESUME_DRAFT : null
  );
  const [workflowState, setWorkflowState] = useState<WorkflowProgressState>(() => getWorkflowProgressState());
  const [matchReports, setMatchReports] = useState<SavedSkillMatchReport[]>(() =>
    readDemoSessionFlag() ? getDemoMatchReports() : getStoredMatchReports(user?.id)
  );
  const [assessmentReports, setAssessmentReports] = useState<SavedTalentAssessmentReport[]>(() =>
    readDemoSessionFlag() ? getDemoAssessmentReports() : getStoredAssessmentReports(user?.id)
  );
  const [testingTargetJd, setTestingTargetJd] = useState<ResumeTestingTargetJd | null>(null);
  const [latestResumeTestResult, setLatestResumeTestResult] = useState<ResumeTestingResult | null>(null);
  const [assessedSkills, setAssessedSkills] = useState<SkillAssessmentRecord[]>(() =>
    readDemoSessionFlag() ? getDemoAssessedSkills() : getStoredAssessedSkills(user?.id)
  );
  const [selectedAssessmentTargets, setSelectedAssessmentTargets] = useState<SkillAssessmentTarget[]>([]);
  const [jobReadinessReports, setJobReadinessReports] = useState<JobReadinessReport[]>(() =>
    readDemoSessionFlag() ? getDemoJobReadinessReports() : getStoredJobReadinessReports(user?.id)
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>("idle");
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);

  const updateWorkflowState = (partial: Partial<WorkflowProgressState>) => {
    if (isDemoMode) {
      setWorkflowState((prev) => ({ ...prev, ...partial }));
      return;
    }
    setWorkflowState((prev) => {
      const next = saveWorkflowProgressState({ ...prev, ...partial });
      return next;
    });
  };

  // Sync candidate state when user changes — preserving real user data across sessions
  // while keeping Live Demo completely isolated and never leaking sample data into normal accounts.
  useEffect(() => {
    let cancelled = false;
    const userChanged = prevUserIdRef.current !== user?.id;
    prevUserIdRef.current = user?.id;

    if (user?.isDemoUser) {
      writeDemoSessionFlag(true);
      setIsDemoMode(true);
      const demoProfile = getDemoCandidateProfile();
      setCandidate({ ...demoProfile, userId: user.id, isDemoData: true });
      setResumeDraft(SAMPLE_RESUME_DRAFT);
      const demoJds = getDemoJds();
      setSavedJds(demoJds);
      setActiveJdState(getDemoActiveJd() || demoJds[0] || null);
      setMatchReports(getDemoMatchReports());
      setAssessmentReports(getDemoAssessmentReports());
      setAssessedSkills(getDemoAssessedSkills());
      setJobReadinessReports(getDemoJobReadinessReports());
    } else if (user) {
      // Only auto-exit demo mode when user signs in / switches accounts, NOT when an
      // already-authenticated real user explicitly enters Live Demo via enterDemoMode().
      if (isDemoMode) {
        if (!userChanged) {
          return () => {
            cancelled = true;
          };
        }
        writeDemoSessionFlag(false);
        setIsDemoMode(false);
        setResumeDraft(null);
      }

      const stored = getStoredCandidateProfile(user.id);
      const guestCandidate = getStoredCandidateProfile(undefined);
      const safeCurrentCandidate =
        candidate && !isDemoProfilePayload(candidate) ? candidate : null;
      const safeGuestCandidate =
        guestCandidate && !isDemoProfilePayload(guestCandidate) ? guestCandidate : null;

      const hasCurrentGuestWork = Boolean(
        (safeCurrentCandidate &&
          !safeCurrentCandidate.userId &&
          (safeCurrentCandidate.skills.length > 0 ||
            safeCurrentCandidate.fullName.trim() ||
            safeCurrentCandidate.education.length > 0)) ||
          (safeGuestCandidate &&
            (safeGuestCandidate.skills.length > 0 ||
              safeGuestCandidate.fullName.trim() ||
              safeGuestCandidate.education.length > 0))
      );

      const hasStoredProfile = Boolean(
        stored &&
          !isDemoProfilePayload(stored) &&
          (stored.fullName.trim() ||
            stored.skills.length > 0 ||
            stored.education.length > 0 ||
            (stored.projects?.length || 0) > 0 ||
            stored.internships.length > 0 ||
            stored.certifications.length > 0)
      );

      if (hasStoredProfile) {
        const accountEmail = stored.email?.trim() || user.email || "";
        if (
          safeCurrentCandidate &&
          !safeCurrentCandidate.userId &&
          safeCurrentCandidate.skills.length > 0
        ) {
          const mergedSkills = [
            ...safeCurrentCandidate.skills.filter(
              (gs) => !stored.skills.some((ss) => ss.skillName.toLowerCase() === gs.skillName.toLowerCase())
            ),
            ...stored.skills
          ];
          const merged: CandidateProfile = {
            ...stored,
            email: accountEmail,
            skills: mergedSkills,
            isDemoData: false
          };
          setCandidate(merged);
          saveCandidateProfile(merged, user.id);
        } else {
          const normalizedStored: CandidateProfile = {
            ...stored,
            email: accountEmail,
            isDemoData: false
          };
          setCandidate(normalizedStored);
        }
        setHasCompletedProfile(Boolean(stored.isCompleted));
      } else if (hasCurrentGuestWork) {
        const metaProfile = supabaseUser?.user_metadata?.candidate_profile as CandidateProfile | undefined;
        const hasValidCloudMeta = Boolean(
          metaProfile &&
            !isDemoProfilePayload(metaProfile) &&
            (metaProfile.fullName ||
              (metaProfile.skills?.length || 0) > 0 ||
              (metaProfile.education?.length || 0) > 0)
        );
        const base =
          safeCurrentCandidate &&
          !safeCurrentCandidate.userId &&
          (safeCurrentCandidate.skills.length > 0 || safeCurrentCandidate.fullName.trim())
            ? safeCurrentCandidate
            : safeGuestCandidate || BLANK_CANDIDATE_PROFILE;

        if (hasValidCloudMeta && metaProfile) {
          const mergedSkills = [
            ...(base.skills || []).filter(
              (gs) =>
                !(metaProfile.skills || []).some(
                  (cs) => cs.skillName.toLowerCase() === gs.skillName.toLowerCase()
                )
            ),
            ...(metaProfile.skills || [])
          ];
          const mergedReturning: CandidateProfile = {
            ...BLANK_CANDIDATE_PROFILE,
            ...metaProfile,
            id: metaProfile.id || `cand-${user.id}`,
            userId: user.id,
            email: metaProfile.email?.trim() || user.email || base.email?.trim() || "",
            skills: mergedSkills,
            isDemoData: false
          };
          setCandidate(mergedReturning);
          saveCandidateProfile(mergedReturning, user.id);
          setHasCompletedProfile(Boolean(mergedReturning.isCompleted));
        } else {
          const migrated: CandidateProfile = {
            ...base,
            id: `cand-${user.id}`,
            userId: user.id,
            email: base.email?.trim() || user.email || "",
            isDemoData: false,
            updatedAt: new Date().toISOString()
          };
          setCandidate(migrated);
          saveCandidateProfile(migrated, user.id);
          setHasCompletedProfile(Boolean(migrated.isCompleted));
        }
      } else {
        // Brand-new real users start completely blank (with only their authenticated email);
        // returning users restore from Supabase user_metadata or candidate_profiles if present.
        const metaProfile = supabaseUser?.user_metadata?.candidate_profile as CandidateProfile | undefined;
        if (
          metaProfile &&
          !isDemoProfilePayload(metaProfile) &&
          (metaProfile.fullName || (metaProfile.skills?.length || 0) > 0 || (metaProfile.education?.length || 0) > 0)
        ) {
          const restored: CandidateProfile = {
            ...BLANK_CANDIDATE_PROFILE,
            ...metaProfile,
            id: metaProfile.id || `cand-${user.id}`,
            userId: user.id,
            email: metaProfile.email?.trim() || user.email || "",
            isDemoData: false
          };
          setCandidate(restored);
          saveCandidateProfile(restored, user.id);
          setHasCompletedProfile(Boolean(restored.isCompleted));
        } else {
          const blankUserProfile: CandidateProfile = {
            ...BLANK_CANDIDATE_PROFILE,
            id: `cand-${user.id}`,
            userId: user.id,
            email: user.email || "",
            fullName: "",
            isDemoData: false
          };
          setCandidate(blankUserProfile);
          setHasCompletedProfile(false);

          if (supabase && isSupabaseConfigured && supabaseUser) {
            withTimeout(
              Promise.resolve(
                supabase
                  .from("candidate_profiles")
                  .select("profile_data")
                  .eq("user_id", user.id)
                  .maybeSingle()
              ),
              8000
            )
              .then(({ data, error }) => {
                if (cancelled || error) return;
                const cloudProfile = data?.profile_data as CandidateProfile | undefined;
                if (
                  cloudProfile &&
                  !isDemoProfilePayload(cloudProfile) &&
                  (cloudProfile.fullName || (cloudProfile.skills?.length || 0) > 0 || (cloudProfile.education?.length || 0) > 0)
                ) {
                  const restored: CandidateProfile = {
                    ...BLANK_CANDIDATE_PROFILE,
                    ...cloudProfile,
                    userId: user.id,
                    email: cloudProfile.email?.trim() || user.email || "",
                    isDemoData: false
                  };
                  setCandidate(restored);
                  saveCandidateProfile(restored, user.id);
                  setHasCompletedProfile(Boolean(restored.isCompleted));
                }
              })
              .catch(() => {
                // Ignore transient outage or unprovisioned candidate_profiles table
              });
          }
        }
      }

      // Restore any unsynced pending IndexedDB draft newer than local cache & attempt background sync
      if (!user.isDemoUser && supabaseUser) {
        void (async () => {
          const latestPending = await getLatestPendingDraftForUser(user.id);
          if (cancelled) return;
          if (latestPending?.payload && !isDemoProfilePayload(latestPending.payload)) {
            const currentUpdated = Date.parse(stored?.updatedAt || "0") || 0;
            const pendingUpdated = Date.parse(latestPending.updatedAt || "0") || 0;
            if (pendingUpdated >= currentUpdated) {
              const restoredDraft: CandidateProfile = {
                ...BLANK_CANDIDATE_PROFILE,
                ...latestPending.payload,
                userId: user.id,
                email: latestPending.payload.email?.trim() || user.email || "",
                isDemoData: false
              };
              setCandidate(restoredDraft);
              saveCandidateProfile(restoredDraft, user.id);
              setHasCompletedProfile(Boolean(restoredDraft.isCompleted));
            }
            const remaining = await listPendingSubmissions(user.id);
            if (!cancelled) {
              setPendingSyncCount(remaining.length);
              if (remaining.length > 0) setCloudSyncStatus("pending");
            }
          }

          const batchResult = await syncPendingSubmissionsForUser(user.id);
          if (!cancelled) {
            setPendingSyncCount(batchResult.remainingCount);
            if (batchResult.syncedCount > 0 && batchResult.remainingCount === 0) {
              setCloudSyncStatus("synced");
            }
          }
        })();
      }

      // Scope JDs to authenticated real user (migrating non-demo guest JDs if user has none yet)
      const userJds = getStoredJds(user.id);
      const guestJds = getStoredJds(undefined);
      if (userJds.length > 0) {
        setSavedJds(userJds);
        setActiveJdState(getStoredActiveJd(user.id) || userJds[0]);
      } else if (guestJds.length > 0) {
        guestJds.forEach((gj) => saveStoredJd(gj, user.id));
        const migratedJds = getStoredJds(user.id);
        setSavedJds(migratedJds);
        const guestActive = getStoredActiveJd(undefined) || migratedJds[0] || null;
        if (guestActive) saveStoredActiveJd(guestActive, user.id);
        setActiveJdState(guestActive);
      } else {
        setSavedJds([]);
        setActiveJdState(null);
      }

      // Migrate non-demo guest reports & assessed skills into user namespace cleanly
      const existingUserMatches = getStoredMatchReports(user.id);
      const guestMatches = getStoredMatchReports(undefined);
      const mergedMatchIds = new Set(existingUserMatches.map((m) => m.id));
      let nextMatches = [...existingUserMatches];
      guestMatches.forEach((gm) => {
        if (!mergedMatchIds.has(gm.id)) {
          const migrated = { ...gm, userId: user.id };
          nextMatches = saveMatchReportSnapshot(migrated, user.id);
        }
      });
      setMatchReports(nextMatches);

      const existingUserAssess = getStoredAssessmentReports(user.id);
      const guestAssess = getStoredAssessmentReports(undefined);
      const mergedAssessIds = new Set(existingUserAssess.map((a) => a.id));
      let nextAssess = [...existingUserAssess];
      guestAssess.forEach((ga) => {
        if (!mergedAssessIds.has(ga.id)) {
          const migrated = { ...ga, userId: user.id };
          nextAssess = saveAssessmentReportSnapshot(migrated, user.id);
        }
      });
      setAssessmentReports(nextAssess);

      const userAssessed = getStoredAssessedSkills(user.id);
      const guestAssessed = getStoredAssessedSkills(undefined);
      const nextAssessed =
        guestAssessed.length > 0
          ? saveStoredAssessedSkills(guestAssessed, user.id)
          : userAssessed;
      setAssessedSkills(nextAssessed);

      const userJrr = getStoredJobReadinessReports(user.id);
      const guestJrr = getStoredJobReadinessReports(undefined);
      let nextJrr = [...userJrr];
      const existingJrrIds = new Set(userJrr.map((r) => r.id));
      guestJrr.forEach((gr) => {
        if (!existingJrrIds.has(gr.id)) {
          nextJrr = saveStoredJobReadinessReport(gr, user.id);
        }
      });
      setJobReadinessReports(nextJrr);
    } else if (!isDemoMode) {
      const guestProfile = getStoredCandidateProfile(undefined);
      setCandidate(isDemoProfilePayload(guestProfile) ? { ...BLANK_CANDIDATE_PROFILE } : guestProfile);
      setResumeDraft(null);
      setCloudSyncStatus("idle");
      setPendingSyncCount(0);
      setSavedJds(getStoredJds(undefined));
      setActiveJdState(getStoredActiveJd(undefined));
      setMatchReports(getStoredMatchReports(undefined));
      setAssessmentReports(getStoredAssessmentReports(undefined));
      setAssessedSkills(getStoredAssessedSkills(undefined));
      setJobReadinessReports(getStoredJobReadinessReports(undefined));
    }

    return () => {
      cancelled = true;
    };
  }, [user, isDemoMode, supabaseUser]);

  // Persist candidate to isolated demo OR normal user local storage
  useEffect(() => {
    if (!candidate) return;
    if (isDemoMode) {
      saveDemoCandidateProfile(candidate);
    } else if (!isDemoProfilePayload(candidate)) {
      saveCandidateProfile(candidate, user?.id);
      if (candidate.isCompleted) {
        setHasCompletedProfile(true);
      }
    }
  }, [candidate, isDemoMode, user]);

  // Automatically retry pending cloud sync when connectivity returns
  useEffect(() => {
    if (!user || user.isDemoUser || isDemoMode || typeof window === "undefined") {
      return;
    }

    const handleOnlineRecovery = async () => {
      const pendingBefore = await listPendingSubmissions(user.id);
      if (pendingBefore.length === 0) return;

      setCloudSyncStatus("syncing");
      const result = await syncPendingSubmissionsForUser(user.id, { resetAttemptLimit: true });
      setPendingSyncCount(result.remainingCount);
      if (result.syncedCount > 0 && result.remainingCount === 0) {
        setCloudSyncStatus("synced");
        toast.success("Pending profile changes synchronized with cloud.");
      } else if (result.remainingCount > 0) {
        setCloudSyncStatus("pending");
      }
    };

    window.addEventListener("online", handleOnlineRecovery);
    return () => window.removeEventListener("online", handleOnlineRecovery);
  }, [user, isDemoMode]);

  const updateCandidate = (partial: Partial<CandidateProfile>) => {
    setCandidate((prev) => ({
      ...prev,
      ...partial,
      updatedAt: new Date().toISOString()
    }));
  };

  const enterDemoMode = () => {
    writeDemoSessionFlag(true);
    setIsDemoMode(true);
    const demoProfile = getDemoCandidateProfile();
    const demoJds = getDemoJds();
    const demoActiveJd = getDemoActiveJd() || demoJds[0] || null;

    setCandidate({ ...demoProfile, isDemoData: true });
    setResumeDraft(SAMPLE_RESUME_DRAFT);
    setSavedJds(demoJds);
    setActiveJdState(demoActiveJd);
    setMatchReports(getDemoMatchReports());
    setAssessmentReports(getDemoAssessmentReports());
    setAssessedSkills(getDemoAssessedSkills());
    setJobReadinessReports(getDemoJobReadinessReports());
    setSelectedAssessmentTargets([]);
    setTestingTargetJd(null);
    setLatestResumeTestResult(null);
  };

  const exitDemoMode = (silent = false) => {
    clearDemoAllStorage();
    writeDemoSessionFlag(false);
    setIsDemoMode(false);
    const realProfile = getStoredCandidateProfile(user?.id);
    const safeRealProfile = isDemoProfilePayload(realProfile)
      ? { ...BLANK_CANDIDATE_PROFILE }
      : realProfile;
    const restoredEmail =
      safeRealProfile.email?.trim() || (user && !user.isDemoUser ? user.email || "" : "");
    setCandidate({
      ...safeRealProfile,
      email: restoredEmail,
      userId: user && !user.isDemoUser ? user.id : safeRealProfile.userId,
      isDemoData: false
    });
    setResumeDraft(null);
    setSavedJds(getStoredJds(user?.id));
    setActiveJdState(getStoredActiveJd(user?.id));
    setMatchReports(getStoredMatchReports(user?.id));
    setAssessmentReports(getStoredAssessmentReports(user?.id));
    setAssessedSkills(getStoredAssessedSkills(user?.id));
    setJobReadinessReports(getStoredJobReadinessReports(user?.id));
    setSelectedAssessmentTargets([]);
    setTestingTargetJd(null);
    setLatestResumeTestResult(null);
    if (!silent) {
      toast.info("Exited Live Demo. Your workspace data is intact.");
    }
  };

  const resetDemoMode = () => {
    clearDemoAllStorage();
    writeDemoSessionFlag(true);
    setIsDemoMode(true);
    const freshDemoJds = getDemoJds();
    setCandidate({ ...SAMPLE_CANDIDATE_PROFILE, isDemoData: true });
    setResumeDraft(SAMPLE_RESUME_DRAFT);
    setSavedJds(freshDemoJds);
    setActiveJdState(freshDemoJds[0] || null);
    setMatchReports(getDefaultDemoMatchReports());
    setAssessmentReports(getDefaultDemoAssessmentReports());
    setAssessedSkills(getDefaultDemoAssessedSkills());
    setJobReadinessReports(getDefaultDemoJobReadinessReports());
    setSelectedAssessmentTargets([]);
    setTestingTargetJd(null);
    setLatestResumeTestResult(null);
    toast.success("Live Demo reset to Aarav Sharma's sample profile.");
  };

  const resetCandidate = () => {
    if (isDemoMode) {
      resetDemoMode();
      return;
    }
    const fresh: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      id: user ? `cand-${user.id}` : `cand-new-${Date.now()}`,
      userId: user?.id,
      email: user && !user.isDemoUser ? user.email || "" : "",
      fullName: "",
      isDemoData: false
    };
    setCandidate(fresh);
    saveCandidateProfile(fresh, user?.id);
    clearStoredAssessedSkills(user?.id);
    setAssessedSkills([]);
    setSelectedAssessmentTargets([]);
  };

  const loadDemoProfile = () => {
    enterDemoMode();
    toast.success("Live Demo active with Aarav Sharma's sample profile.");
  };

  const clearDemoProfile = () => {
    exitDemoMode();
  };

  const saveSkillAssessments = (records: SkillAssessmentRecord[]): SkillAssessmentRecord[] => {
    const merged = saveStoredAssessedSkills(records, storageNamespace);
    setAssessedSkills(merged);
    return merged;
  };

  const clearAssessedSkills = () => {
    clearStoredAssessedSkills(storageNamespace);
    setAssessedSkills([]);
  };

  const saveJobReadinessReport = (report: JobReadinessReport): JobReadinessReport[] => {
    const updated = saveStoredJobReadinessReport(report, storageNamespace);
    setJobReadinessReports(updated);
    return updated;
  };

  const addSkill = (skill: Omit<CandidateSkill, "id" | "bloomLevel">) => {
    const bloom = levelToBloomTaxonomy(skill.proficiencyLevel);
    const newSkill: CandidateSkill = {
      ...skill,
      id: `sk-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      bloomLevel: bloom.code
    };
    setCandidate((prev) => ({
      ...prev,
      skills: [newSkill, ...prev.skills]
    }));
  };

  const updateSkill = (id: string, updates: Partial<CandidateSkill>) => {
    setCandidate((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => {
        if (s.id !== id) return s;
        const newLevel = updates.proficiencyLevel !== undefined ? updates.proficiencyLevel : s.proficiencyLevel;
        const bloom = levelToBloomTaxonomy(newLevel);
        return {
          ...s,
          ...updates,
          proficiencyLevel: newLevel,
          bloomLevel: bloom.code
        };
      })
    }));
  };

  const removeSkill = (id: string) => {
    setCandidate((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== id)
    }));
  };

  const addProject = (proj: Omit<CandidateProject, "id">) => {
    const newProj: CandidateProject = {
      ...proj,
      id: `proj-${Date.now()}`
    };
    setCandidate((prev) => ({
      ...prev,
      projects: [newProj, ...(prev.projects || [])]
    }));
  };

  const updateProject = (id: string, updates: Partial<CandidateProject>) => {
    setCandidate((prev) => ({
      ...prev,
      projects: (prev.projects || []).map((p) => (p.id === id ? { ...p, ...updates } : p))
    }));
  };

  const removeProject = (id: string) => {
    setCandidate((prev) => ({
      ...prev,
      projects: (prev.projects || []).filter((p) => p.id !== id)
    }));
  };

  const addEducation = (edu: Omit<CandidateEducation, "id">) => {
    const newEdu: CandidateEducation = {
      ...edu,
      id: `edu-${Date.now()}`
    };
    setCandidate((prev) => ({
      ...prev,
      education: [...prev.education, newEdu]
    }));
  };

  const updateEducation = (id: string, updates: Partial<CandidateEducation>) => {
    setCandidate((prev) => ({
      ...prev,
      education: prev.education.map((e) => (e.id === id ? { ...e, ...updates } : e))
    }));
  };

  const removeEducation = (id: string) => {
    setCandidate((prev) => ({
      ...prev,
      education: prev.education.filter((e) => e.id !== id)
    }));
  };

  const addHackathon = (hack: Omit<CandidateHackathon, "id">) => {
    const newHack: CandidateHackathon = {
      ...hack,
      id: `hack-${Date.now()}`
    };
    setCandidate((prev) => ({
      ...prev,
      hackathons: [newHack, ...prev.hackathons]
    }));
  };

  const updateHackathon = (id: string, updates: Partial<CandidateHackathon>) => {
    setCandidate((prev) => ({
      ...prev,
      hackathons: prev.hackathons.map((h) => (h.id === id ? { ...h, ...updates } : h))
    }));
  };

  const removeHackathon = (id: string) => {
    setCandidate((prev) => ({
      ...prev,
      hackathons: prev.hackathons.filter((h) => h.id !== id)
    }));
  };

  const addInternship = (intern: Omit<CandidateInternship, "id">) => {
    const newIntern: CandidateInternship = {
      ...intern,
      id: `intern-${Date.now()}`
    };
    setCandidate((prev) => ({
      ...prev,
      internships: [newIntern, ...prev.internships]
    }));
  };

  const updateInternship = (id: string, updates: Partial<CandidateInternship>) => {
    setCandidate((prev) => ({
      ...prev,
      internships: prev.internships.map((i) => (i.id === id ? { ...i, ...updates } : i))
    }));
  };

  const removeInternship = (id: string) => {
    setCandidate((prev) => ({
      ...prev,
      internships: prev.internships.filter((i) => i.id !== id)
    }));
  };

  const addCertification = (cert: Omit<CandidateCertification, "id">) => {
    const newCert: CandidateCertification = {
      ...cert,
      id: `cert-${Date.now()}`
    };
    setCandidate((prev) => ({
      ...prev,
      certifications: [newCert, ...prev.certifications]
    }));
  };

  const updateCertification = (id: string, updates: Partial<CandidateCertification>) => {
    setCandidate((prev) => ({
      ...prev,
      certifications: prev.certifications.map((c) => (c.id === id ? { ...c, ...updates } : c))
    }));
  };

  const removeCertification = (id: string) => {
    setCandidate((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((c) => c.id !== id)
    }));
  };

  const updateCareerPreferences = (prefs: Partial<CareerPreferences>) => {
    setCandidate((prev) => ({
      ...prev,
      careerPreferences: {
        preferredRoles: prev.careerPreferences?.preferredRoles || prev.preferredRoles || [],
        preferredDomains: prev.careerPreferences?.preferredDomains || [],
        targetCompanies: prev.careerPreferences?.targetCompanies || [],
        preferredLocation: prev.careerPreferences?.preferredLocation || "",
        ...prefs
      }
    }));
  };

  const saveNewJd = (jd: JobDescriptionSkillResult) => {
    if (isDemoMode) {
      saveDemoJd(jd);
    } else {
      saveStoredJd(jd, user?.id);
    }
    setSavedJds((prev) => {
      const idx = prev.findIndex((j) => j.id === jd.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = jd;
        return copy;
      }
      return [jd, ...prev];
    });
    setActiveJd(jd);
  };

  const removeSavedJd = (jdId: string) => {
    const remaining = isDemoMode ? deleteDemoJd(jdId) : deleteStoredJd(jdId, user?.id);
    setSavedJds(remaining);
    if (activeJd?.id === jdId) {
      setActiveJd(remaining[0] || null);
    }
  };

  const generateAndSaveMatchReport = (jdId?: string): SavedSkillMatchReport | null => {
    const targetJd =
      (jdId ? savedJds.find((j) => j.id === jdId) : null) || activeJd || savedJds[0] || null;
    if (!targetJd) return null;

    const evaluated = evaluateSkillMatching(candidate, targetJd);
    const snapshot: SavedSkillMatchReport = {
      id: `mr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: storageNamespace,
      jdId: targetJd.id,
      jobTitle: targetJd.jobTitle,
      companyName: targetJd.companyName,
      profileSnapshot: {
        fullName: candidate.fullName || user?.fullName || "Candidate Profile",
        skillCount: candidate.skills.length,
        educationLabel: candidate.education[0]?.degree,
        experienceCount: candidate.internships.length,
        updatedAt: candidate.updatedAt || new Date().toISOString()
      },
      jdSnapshot: {
        location: targetJd.location,
        experienceLevel: targetJd.experienceLevel,
        educationRequirements: targetJd.educationRequirements,
        eligibilityCriteria: targetJd.eligibilityCriteria
      },
      result: evaluated,
      createdAt: new Date().toISOString()
    };

    const updated = saveMatchReportSnapshot(snapshot, storageNamespace);
    setMatchReports(updated);
    return snapshot;
  };

  const deleteMatchReport = (id: string) => {
    const updated = deleteMatchReportSnapshot(id, storageNamespace);
    setMatchReports(updated);
  };

  const saveAssessmentReport = (
    result: TalentCheckResult,
    mode: "active-jd" | "company-bar",
    targetLabel: string
  ): SavedTalentAssessmentReport => {
    const snapshot: SavedTalentAssessmentReport = {
      id: `ar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: storageNamespace,
      mode,
      targetLabel,
      result,
      createdAt: new Date().toISOString()
    };
    const updated = saveAssessmentReportSnapshot(snapshot, storageNamespace);
    setAssessmentReports(updated);
    return snapshot;
  };

  const deleteAssessmentReport = (id: string) => {
    const updated = deleteAssessmentReportSnapshot(id, storageNamespace);
    setAssessmentReports(updated);
  };

  const applyResumeDraftToProfile = (draft: ResumeParseResult, mergeOnly = true) => {
    setCandidate((prev) => mergeResumeDraftIntoCandidate(prev, draft, mergeOnly));
  };

  const saveResumeDraftToProfile = async (
    draft: ResumeParseResult,
    mergeOnly = true
  ): Promise<{
    success: boolean;
    pendingSync?: boolean;
    syncStatus?: CloudSyncStatus;
    error?: string;
    profile?: CandidateProfile;
  }> => {
    try {
      const merged = mergeResumeDraftIntoCandidate(candidate, draft, mergeOnly);
      setCandidate(merged);

      if (isDemoMode) {
        saveDemoCandidateProfile(merged);
        return { success: true, pendingSync: false, syncStatus: "idle", profile: merged };
      }

      setHasCompletedProfile(true);

      // 1. Immediately persist locally so user data is never discarded
      saveCandidateProfile(merged, user?.id);

      // 2. If Supabase-authenticated user is active, submit idempotently to Supabase (or queue IndexedDB draft on failure)
      if (user && !user.isDemoUser && supabaseUser) {
        setCloudSyncStatus("syncing");
        const syncResult = await submitCandidateProfileToSupabase(merged, user.id, {
          kind: "resume_draft"
        });
        const remaining = await listPendingSubmissions(user.id);
        setPendingSyncCount(remaining.length);
        setCloudSyncStatus(syncResult.status);

        return {
          success: true,
          pendingSync: syncResult.pending,
          syncStatus: syncResult.status,
          error: syncResult.pending ? syncResult.error : undefined,
          profile: merged
        };
      }

      return { success: true, pendingSync: false, syncStatus: "idle", profile: merged };
    } catch (err: any) {
      console.error("[CandidateContext] Error saving resume draft:", err);
      return {
        success: false,
        syncStatus: "failed",
        error: err?.message || "Failed to persist profile to storage."
      };
    }
  };

  const syncPendingDrafts = async (): Promise<PendingSyncBatchResult> => {
    if (!user || user.isDemoUser || isDemoMode) {
      return { syncedCount: 0, remainingCount: 0 };
    }
    setCloudSyncStatus("syncing");
    const result = await syncPendingSubmissionsForUser(user.id, { resetAttemptLimit: true });
    setPendingSyncCount(result.remainingCount);
    setCloudSyncStatus(
      result.remainingCount === 0
        ? "synced"
        : result.lastError
        ? "pending"
        : "idle"
    );
    return result;
  };

  const saveProfileToCloud = async (): Promise<boolean> => {
    const updatedProfile = {
      ...candidate,
      isCompleted: true,
      updatedAt: new Date().toISOString()
    };
    setCandidate(updatedProfile);

    if (isDemoMode) {
      saveDemoCandidateProfile(updatedProfile);
      toast.success("Demo profile changes saved in isolated Live Demo session.");
      return true;
    }

    setHasCompletedProfile(true);

    // Always preserve locally first so entered information is never lost
    saveCandidateProfile(updatedProfile, user?.id);

    // For Supabase-authenticated accounts, perform idempotent cloud sync & distinguish pending drafts honestly
    if (user && !user.isDemoUser && supabaseUser) {
      setCloudSyncStatus("syncing");
      const syncResult = await submitCandidateProfileToSupabase(updatedProfile, user.id, {
        kind: "candidate_profile"
      });
      const remaining = await listPendingSubmissions(user.id);
      setPendingSyncCount(remaining.length);
      setCloudSyncStatus(syncResult.status);

      if (syncResult.synced) {
        toast.success("Candidate Profile successfully saved and synchronized!");
        return true;
      }

      toast.warning(
        "Profile saved locally as a pending draft. Cloud sync will retry automatically when connection returns."
      );
      return false;
    }

    toast.success("Candidate Profile saved to your local browser workspace.");
    return true;
  };

  // Profile completeness score (0-100)
  const profileCompleteness = calculateProfileCompleteness(candidate);

  return (
    <CandidateContext.Provider
      value={{
        candidate,
        setCandidate,
        updateCandidate,
        resetCandidate,
        enterDemoMode,
        exitDemoMode,
        resetDemoMode,
        loadDemoProfile,
        clearDemoProfile,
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
        addHackathon,
        updateHackathon,
        removeHackathon,
        addInternship,
        updateInternship,
        removeInternship,
        addCertification,
        updateCertification,
        removeCertification,
        updateCareerPreferences,
        savedJds,
        activeJd,
        setActiveJd,
        saveNewJd,
        removeSavedJd,
        resumeDraft,
        setResumeDraft,
        applyResumeDraftToProfile,
        saveResumeDraftToProfile,
        matchReports,
        generateAndSaveMatchReport,
        deleteMatchReport,
        assessmentReports,
        saveAssessmentReport,
        deleteAssessmentReport,
        saveProfileToCloud,
        cloudSyncStatus,
        pendingSyncCount,
        syncPendingDrafts,
        profileCompleteness,
        workflowState,
        updateWorkflowState,
        testingTargetJd,
        setTestingTargetJd,
        latestResumeTestResult,
        setLatestResumeTestResult,
        assessedSkills,
        saveSkillAssessments,
        clearAssessedSkills,
        selectedAssessmentTargets,
        setSelectedAssessmentTargets,
        jobReadinessReports,
        saveJobReadinessReport
      }}
    >
      {children}
    </CandidateContext.Provider>
  );
};

export const useCandidate = () => {
  const context = useContext(CandidateContext);
  if (!context) {
    throw new Error("useCandidate must be used within a CandidateProvider");
  }
  return context;
};
