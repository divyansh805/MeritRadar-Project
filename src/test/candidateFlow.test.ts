import { describe, it, expect, beforeEach } from "vitest";
import {
  extractJdSkillsFromText,
  saveStoredJd,
  getStoredJds,
  deleteStoredJd,
  evaluateSkillMatching,
  saveMatchReportSnapshot,
  getStoredMatchReports,
  deleteMatchReportSnapshot,
  saveAssessmentReportSnapshot,
  getStoredAssessmentReports,
  BLANK_CANDIDATE_PROFILE
} from "../lib/candidateApi";
import {
  CandidateProfile,
  SavedSkillMatchReport,
  SavedTalentAssessmentReport
} from "../types/talentMatch";

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: mockStorage,
    configurable: true,
    writable: true
  });
}

describe("Open Career Intelligence Workflow & Immutable Snapshots", () => {
  beforeEach(() => {
    installMemoryLocalStorage();
    localStorage.clear();
  });

  it("extracts structured 8-section job intelligence including eligibilityCriteria and importantKeywords", () => {
    const jdText = `Senior Backend Engineer at CloudScale Labs
Location: Bengaluru (Hybrid)
Experience: 2-4 years of production backend experience
Education: B.Tech / B.E. in Computer Science or equivalent degree

Responsibilities:
- Design and maintain scalable REST APIs and event-driven microservices.
- Optimize PostgreSQL schemas and Redis caching layers.

Required Skills:
- Strong proficiency in Python, Java, Docker, Kubernetes, and PostgreSQL.
- Deep understanding of Data Structures, Algorithms, and System Design.

Preferred Skills:
- Experience with AWS serverless pipelines and GitHub Actions CI/CD.

Eligibility Criteria:
- Must hold an engineering degree with 7.0+ CGPA and valid work authorization in India.`;

    const result = extractJdSkillsFromText(jdText);
    expect(result.jobTitle).toContain("Backend Engineer");
    expect(result.companyName).toContain("CloudScale Labs");
    expect(result.skills.length).toBeGreaterThanOrEqual(4);
    expect(result.responsibilities?.length).toBeGreaterThanOrEqual(1);
    expect(result.educationRequirements?.length).toBeGreaterThanOrEqual(1);
    expect(result.eligibilityCriteria?.length).toBeGreaterThanOrEqual(1);
    expect(result.importantKeywords?.length).toBeGreaterThanOrEqual(3);
  });

  it("stores and manages multiple Job Intelligence analyses independently", () => {
    const jd1 = extractJdSkillsFromText(
      "Backend Developer at AlphaTech\nRequired Skills: Java, Spring Boot, PostgreSQL, Docker"
    );
    const jd2 = extractJdSkillsFromText(
      "Data Analyst at BetaMetrics\nRequired Skills: SQL, Python, Power BI, Statistics, Excel"
    );

    saveStoredJd(jd1);
    saveStoredJd(jd2);

    const list = getStoredJds();
    expect(list.some((j) => j.id === jd1.id)).toBe(true);
    expect(list.some((j) => j.id === jd2.id)).toBe(true);

    const afterDelete = deleteStoredJd(jd1.id);
    expect(afterDelete.some((j) => j.id === jd1.id)).toBe(false);
    expect(afterDelete.some((j) => j.id === jd2.id)).toBe(true);
  });

  it("preserves immutable Skill Matching snapshots even when live candidate profile is later updated", () => {
    const jd = extractJdSkillsFromText(
      "Cloud Engineer at Nimbus Systems\nRequired Skills: Docker, Kubernetes, AWS"
    );

    const initialProfile: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      id: "cand-1",
      fullName: "Meera Nair",
      skills: [
        {
          id: "s1",
          category: "CLOUD",
          skillName: "Docker",
          proficiencyLevel: 8,
          bloomLevel: "EV",
          evidence: "Containerized production APIs"
        }
      ],
      projects: [
        {
          id: "p1",
          projectName: "Container Pipeline",
          description: "Deployed services with Docker",
          technologiesUsed: ["Docker"]
        }
      ]
    };

    const initialMatch = evaluateSkillMatching(initialProfile, jd);
    const snapshot: SavedSkillMatchReport = {
      id: "mr-snapshot-1",
      jdId: jd.id,
      jobTitle: jd.jobTitle,
      companyName: jd.companyName,
      profileSnapshot: {
        fullName: initialProfile.fullName,
        skillCount: initialProfile.skills.length,
        experienceCount: initialProfile.internships.length,
        updatedAt: initialProfile.updatedAt
      },
      result: initialMatch,
      createdAt: new Date().toISOString()
    };

    saveMatchReportSnapshot(snapshot);

    // Mutate live profile afterwards (adding AWS & Kubernetes)
    const updatedProfile: CandidateProfile = {
      ...initialProfile,
      skills: [
        ...initialProfile.skills,
        {
          id: "s2",
          category: "CLOUD",
          skillName: "Kubernetes",
          proficiencyLevel: 8,
          bloomLevel: "EV",
          evidence: "Managed EKS clusters"
        },
        {
          id: "s3",
          category: "CLOUD",
          skillName: "AWS",
          proficiencyLevel: 8,
          bloomLevel: "EV",
          evidence: "AWS deployments"
        }
      ]
    };

    const newMatch = evaluateSkillMatching(updatedProfile, jd);
    expect(newMatch.overallMatchPercentage).toBeGreaterThan(
      initialMatch.overallMatchPercentage ?? 0
    );

    // Saved snapshot in storage must remain completely unchanged
    const storedReports = getStoredMatchReports();
    expect(storedReports.length).toBe(1);
    expect(storedReports[0].profileSnapshot.skillCount).toBe(1);
    expect(storedReports[0].result.overallMatchPercentage).toBe(
      initialMatch.overallMatchPercentage
    );

    const afterDelete = deleteMatchReportSnapshot("mr-snapshot-1");
    expect(afterDelete.length).toBe(0);
  });

  it("saves and retrieves Talent Assessment snapshots cleanly", () => {
    const assessment: SavedTalentAssessmentReport = {
      id: "ar-1",
      mode: "company-bar",
      targetLabel: "Accenture plc",
      result: {
        candidateId: "cand-1",
        companyId: 1,
        companyName: "Accenture plc",
        overallReadinessScore: 78,
        readinessTier: "Moderate Match",
        gaps: [],
        strengths: [],
        evaluatedAt: new Date().toISOString()
      },
      createdAt: new Date().toISOString()
    };

    saveAssessmentReportSnapshot(assessment);
    const saved = getStoredAssessmentReports();
    expect(saved.length).toBe(1);
    expect(saved[0].targetLabel).toBe("Accenture plc");
    expect(saved[0].result.overallReadinessScore).toBe(78);
  });
});
