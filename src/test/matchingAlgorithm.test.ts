import { describe, it, expect } from "vitest";
import {
  evaluateSkillMatching,
  normalizeSkillName,
  getSkillAffinity,
  findSkillEvidenceInProfile,
  BLANK_CANDIDATE_PROFILE,
  SAMPLE_CANDIDATE_PROFILE
} from "../lib/candidateApi";
import { CandidateProfile, JobDescriptionSkillResult } from "../types/talentMatch";

describe("Deterministic Explainable Skill Matching Algorithm Audit & Verification", () => {
  // Base single-skill JD builder
  const makeJd = (
    skills: Array<{ name: string; norm: string; level: number; importance: "required" | "preferred" }>
  ): JobDescriptionSkillResult => ({
    id: "test-jd-1",
    jobTitle: "Software Engineer",
    companyName: "Acme Corp",
    rawDescription: "Test job description",
    extractedRoleSummary: "Test role",
    skills: skills.map((s, idx) => ({
      id: `jd-s-${idx}`,
      category: "COD",
      skillName: s.name,
      normalizedSkill: s.norm,
      requiredLevel: s.level,
      bloomLevel: "AS",
      importance: s.importance,
      criticality: s.importance === "required" ? "Critical" : "Medium"
    })),
    analyzedAt: new Date().toISOString()
  });

  it("TEST 1 — PERFECT MATCH: qualifies for 100 only if every requirement is verified with evidence", () => {
    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      id: "cand-perfect",
      fullName: "Perfect Candidate",
      skills: [
        { id: "s1", category: "COD", skillName: "Java", proficiencyLevel: 8, bloomLevel: "EV", evidence: "Built production microservices" },
        { id: "s2", category: "SQL", skillName: "PostgreSQL", proficiencyLevel: 8, bloomLevel: "EV", evidence: "Optimized schemas and indexing" }
      ],
      projects: [
        {
          id: "p1",
          projectName: "E-Commerce Backend",
          description: "Microservice platform",
          technologiesUsed: ["Java", "PostgreSQL"],
          personalContribution: "Implemented Java REST APIs and PostgreSQL database"
        }
      ]
    };

    const jd = makeJd([
      { name: "Java", norm: "java", level: 7, importance: "required" },
      { name: "PostgreSQL", norm: "postgresql", level: 7, importance: "required" }
    ]);

    const result = evaluateSkillMatching(candidate, jd);
    expect(result.status).toBe("COMPUTED");
    expect(result.overallMatchPercentage).toBe(100);
    expect(result.matchTier).toBe("Strong Fit");
    expect(result.matchedSkills.every((s) => s.matchStatus === "Strong Match")).toBe(true);
  });

  it("TEST 2 — PARTIAL MATCH: missing requirements reduce the score proportionally", () => {
    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "COD", skillName: "Java", proficiencyLevel: 8, bloomLevel: "EV", evidence: "Production work" }
      ],
      projects: [
        {
          id: "p1",
          projectName: "Java Service",
          description: "Built in Java",
          technologiesUsed: ["Java"]
        }
      ]
    };

    // 1 required Java (weight 3), 1 required Docker (weight 3) -> total weight 6
    // Java matches (3 * 1.0 = 3), Docker is missing (3 * 0.0 = 0) -> 3 / 6 = 50%
    const jd = makeJd([
      { name: "Java", norm: "java", level: 7, importance: "required" },
      { name: "Docker", norm: "docker", level: 6, importance: "required" }
    ]);

    const result = evaluateSkillMatching(candidate, jd);
    expect(result.overallMatchPercentage).toBe(50);
    expect(result.missingSkills.length).toBe(1);
    expect(result.missingSkills[0].normalizedSkill).toBe("docker");
  });

  it("TEST 3 — NO MATCH: candidate has none of the skills, score must be 0", () => {
    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "OTHER", skillName: "Figma UI Design", proficiencyLevel: 7, bloomLevel: "EV", evidence: "UI wireframes" }
      ]
    };

    const jd = makeJd([
      { name: "Java", norm: "java", level: 7, importance: "required" },
      { name: "Kubernetes", norm: "kubernetes", level: 6, importance: "required" }
    ]);

    const result = evaluateSkillMatching(candidate, jd);
    expect(result.overallMatchPercentage).toBe(0);
    expect(result.overallMatchPercentage).not.toBe(100);
    expect(result.matchTier).toBe("Skill Gaps Present");
  });

  it("TEST 4 — UNVERIFIED SKILLS: self-reported claims without project/work evidence receive lower factor", () => {
    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "SQL", skillName: "PostgreSQL", proficiencyLevel: 7, bloomLevel: "EV", evidence: "" } // No project, no text
      ],
      projects: []
    };

    const jd = makeJd([
      { name: "PostgreSQL", norm: "postgresql", level: 6, importance: "required" }
    ]);

    const result = evaluateSkillMatching(candidate, jd);
    expect(result.matchedSkills[0].matchStatus).toBe("Needs Verification");
    expect(result.matchedSkills[0].matchFactor).toBeLessThan(1.0);
    expect(result.matchedSkills[0].matchFactor).toBe(0.4);
    expect(result.overallMatchPercentage).toBe(40);
  });

  it("TEST 5 — DUPLICATE SKILLS: repeating the same skill does not inflate the score", () => {
    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "COD", skillName: "Python", proficiencyLevel: 8, bloomLevel: "EV" },
        { id: "s2", category: "COD", skillName: "Python 3", proficiencyLevel: 8, bloomLevel: "EV" }
      ],
      projects: [
        { id: "p1", projectName: "Py App", description: "Python project", technologiesUsed: ["Python"] }
      ]
    };

    // JD duplicates Python twice
    const jd = makeJd([
      { name: "Python", norm: "python", level: 7, importance: "required" },
      { name: "Python 3", norm: "python", level: 7, importance: "required" }
    ]);

    const result = evaluateSkillMatching(candidate, jd);
    // Deduplication should ensure single evaluation
    expect(result.overallMatchPercentage).toBe(100);
    expect(result.matchedSkills.length).toBe(1);
  });

  it("TEST 6 — RELATED BUT DIFFERENT SKILLS: related technology gets partial credit (0.5), unrelated gets 0", () => {
    // 1. MySQL vs PostgreSQL -> Related SQL affinity (0.5)
    const sqlAffinity = getSkillAffinity("MySQL", "PostgreSQL");
    expect(sqlAffinity.affinity).toBe(0.5);

    // 2. Python vs Java -> Completely distinct languages (0.0)
    const langAffinity = getSkillAffinity("Python", "Java");
    expect(langAffinity.affinity).toBe(0.0);

    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "SQL", skillName: "MySQL", proficiencyLevel: 7, bloomLevel: "EV", evidence: "Database queries" }
      ]
    };

    const jd = makeJd([
      { name: "PostgreSQL", norm: "postgresql", level: 7, importance: "required" }
    ]);

    const result = evaluateSkillMatching(candidate, jd);
    expect(result.matchedSkills[0].matchStatus).toBe("Partial Match");
    expect(result.matchedSkills[0].matchFactor).toBe(0.5);
    expect(result.overallMatchPercentage).toBe(50);
  });

  it("TEST 7 — REQUIRED VERSUS PREFERRED: missing required skills impact score 3x more than preferred", () => {
    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "COD", skillName: "Java", proficiencyLevel: 8, bloomLevel: "EV", evidence: "Verified Java" }
      ],
      projects: [{ id: "p1", projectName: "Java App", description: "Java", technologiesUsed: ["Java"] }]
    };

    // Scenario A: Candidate has Required (weight 3), missing Preferred (weight 1)
    // Score = (3 * 1.0 + 1 * 0.0) / (3 + 1) = 3 / 4 = 75%
    const jdA = makeJd([
      { name: "Java", norm: "java", level: 7, importance: "required" },
      { name: "Redis", norm: "redis", level: 5, importance: "preferred" }
    ]);
    const resA = evaluateSkillMatching(candidate, jdA);
    expect(resA.overallMatchPercentage).toBe(75);

    // Scenario B: Candidate has Preferred (weight 1), missing Required (weight 3)
    // Candidate with Redis only
    const candidateB: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s2", category: "SQL", skillName: "Redis", proficiencyLevel: 6, bloomLevel: "AS", evidence: "Caching" }
      ],
      projects: [{ id: "p2", projectName: "Redis App", description: "Caching", technologiesUsed: ["Redis"] }]
    };
    // Score = (3 * 0.0 + 1 * 1.0) / (3 + 1) = 1 / 4 = 25%
    const resB = evaluateSkillMatching(candidateB, jdA);
    expect(resB.overallMatchPercentage).toBe(25);
  });

  it("TEST 8 — EMPTY JOB DESCRIPTION: returns clear insufficient-data state, not 100/100", () => {
    const emptyJd: JobDescriptionSkillResult = {
      id: "empty-jd",
      jobTitle: "Vague Role",
      companyName: "Acme",
      rawDescription: "",
      extractedRoleSummary: "",
      skills: [],
      analyzedAt: new Date().toISOString()
    };

    const result = evaluateSkillMatching(SAMPLE_CANDIDATE_PROFILE, emptyJd);
    expect(result.status).toBe("INSUFFICIENT_JOB_DATA");
    expect(result.overallMatchPercentage).toBeNull();
    expect(result.matchTier).toBe("Insufficient Data");
  });

  it("TEST 9 — EMPTY CANDIDATE PROFILE: returns incomplete-profile state, not fabricated score", () => {
    const jd = makeJd([
      { name: "Java", norm: "java", level: 7, importance: "required" }
    ]);

    const result = evaluateSkillMatching(BLANK_CANDIDATE_PROFILE, jd);
    expect(result.status).toBe("INCOMPLETE_PROFILE");
    expect(result.overallMatchPercentage).toBeNull();
    expect(result.matchTier).toBe("Insufficient Data");
  });

  it("TEST 10 — DIFFERENT CANDIDATES: candidates with distinct skills receive appropriately different results", () => {
    const jd = makeJd([
      { name: "Java", norm: "java", level: 7, importance: "required" },
      { name: "AWS", norm: "aws", level: 6, importance: "required" }
    ]);

    const candidate1: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "COD", skillName: "Java", proficiencyLevel: 8, bloomLevel: "EV", evidence: "Work" },
        { id: "s2", category: "CLOUD", skillName: "AWS", proficiencyLevel: 7, bloomLevel: "EV", evidence: "Work" }
      ],
      projects: [
        { id: "p1", projectName: "Cloud App", description: "Java AWS", technologiesUsed: ["Java", "AWS"] }
      ]
    };

    const candidate2: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "COD", skillName: "Python", proficiencyLevel: 8, bloomLevel: "EV", evidence: "Work" }
      ],
      projects: [
        { id: "p2", projectName: "Py App", description: "Python", technologiesUsed: ["Python"] }
      ]
    };

    const res1 = evaluateSkillMatching(candidate1, jd);
    const res2 = evaluateSkillMatching(candidate2, jd);

    expect(res1.overallMatchPercentage).toBe(100);
    expect(res2.overallMatchPercentage).toBe(0);
    expect(res1.overallMatchPercentage).not.toBe(res2.overallMatchPercentage);
  });

  it("TEST 11 — DIFFERENT JOBS: same candidate matched against two different JDs receives different results", () => {
    const jdAccenture = makeJd([
      { name: "Java", norm: "java", level: 7, importance: "required" },
      { name: "AWS", norm: "aws", level: 6, importance: "required" }
    ]);

    const jdGoogle = makeJd([
      { name: "C++", norm: "cpp", level: 9, importance: "required" },
      { name: "Kernel OS", norm: "os", level: 8, importance: "required" }
    ]);

    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      skills: [
        { id: "s1", category: "COD", skillName: "Java", proficiencyLevel: 8, bloomLevel: "EV", evidence: "Verified" },
        { id: "s2", category: "CLOUD", skillName: "AWS", proficiencyLevel: 7, bloomLevel: "EV", evidence: "Verified" }
      ],
      projects: [
        { id: "p1", projectName: "Cloud App", description: "Java AWS", technologiesUsed: ["Java", "AWS"] }
      ]
    };

    const resAccenture = evaluateSkillMatching(candidate, jdAccenture);
    const resGoogle = evaluateSkillMatching(candidate, jdGoogle);

    expect(resAccenture.overallMatchPercentage).toBe(100);
    expect(resGoogle.overallMatchPercentage).toBe(0);
  });

  it("TEST 12 — REAL DATA FLOW: verifies input candidate and JD are the exact ones reflected in results", () => {
    const jd = makeJd([
      { name: "Docker", norm: "docker", level: 6, importance: "required" }
    ]);
    jd.id = "custom-jd-999";
    jd.jobTitle = "Container Specialist";
    jd.companyName = "CloudScale Inc";

    const candidate: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      id: "candidate-xyz-42",
      fullName: "Ananya Patel",
      skills: [
        { id: "s1", category: "CLOUD", skillName: "Docker", proficiencyLevel: 7, bloomLevel: "EV", evidence: "Containers" }
      ],
      projects: [
        { id: "p1", projectName: "K8s Cluster", description: "Dockerized services", technologiesUsed: ["Docker"] }
      ]
    };

    const result = evaluateSkillMatching(candidate, jd);
    expect(result.jdId).toBe("custom-jd-999");
    expect(result.jobTitle).toBe("Container Specialist");
    expect(result.companyName).toBe("CloudScale Inc");
    expect(result.matchedSkills[0].candidateLevel).toBe(7);
    expect(result.matchedSkills[0].jdRequiredLevel).toBe(6);
  });
});
