import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  extractAssessableSkills,
  selectQuestionsForAssessment,
  computeSkillAssessmentRecords,
  analyzeJdSkillReadiness,
  buildJobReadinessReport
} from "../lib/skillAssessmentQuestions";
import type {
  CandidateProfile,
  CandidateSkill,
  JobDescriptionSkillResult,
  SkillAssessmentRecord
} from "../types/talentMatch";

describe("Skills Assessment Engine (Resume/Profile & JD Readiness)", () => {
  const sampleProfileSkills: CandidateSkill[] = [
    {
      id: "s-1",
      skillName: "Programming Languages (Python, TypeScript)",
      category: "COD",
      proficiencyLevel: 6,
      bloomLevel: "AS",
      evidence: "Extracted from resume: Python, TypeScript"
    },
    {
      id: "s-2",
      skillName: "SQL",
      category: "SQL",
      proficiencyLevel: 5,
      bloomLevel: "AS",
      evidence: "Built analytics queries"
    }
  ];

  const baseProfile: CandidateProfile = {
    id: "cand-test-1",
    fullName: "Test Student",
    email: "",
    preferredRoles: ["Backend Engineer"],
    education: [
      {
        id: "edu-1",
        degree: "B.Tech",
        fieldOfStudy: "CSE",
        institution: "NIT",
        startYear: 2022,
        endYear: 2026,
        current: true
      }
    ],
    skills: sampleProfileSkills,
    projects: [],
    hackathons: [],
    internships: [],
    certifications: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const sampleJd: JobDescriptionSkillResult = {
    id: "jd-test-1",
    jobTitle: "Backend Software Engineer",
    companyName: "Acme Systems",
    rawDescription: "Looking for Python, SQL, and Docker skills.",
    extractedRoleSummary: "Backend role requiring Python, SQL, and Docker.",
    requiredExperienceYears: 1,
    skills: [
      {
        id: "jd-s-1",
        skillName: "Python",
        normalizedSkill: "python",
        category: "COD",
        importance: "required",
        requiredLevel: 7,
        bloomLevel: "EV",
        criticality: "Critical"
      },
      {
        id: "jd-s-2",
        skillName: "SQL",
        normalizedSkill: "sql",
        category: "SQL",
        importance: "required",
        requiredLevel: 6,
        bloomLevel: "AS",
        criticality: "High"
      },
      {
        id: "jd-s-3",
        skillName: "Docker",
        normalizedSkill: "docker",
        category: "CLOUD",
        importance: "preferred",
        requiredLevel: 5,
        bloomLevel: "AS",
        criticality: "Medium"
      }
    ],
    analyzedAt: new Date().toISOString()
  };

  it("extracts granular real skills from resume/profile without fabricating unmentioned skills", () => {
    const targets = extractAssessableSkills(sampleProfileSkills);
    const keys = targets.map((t) => t.key);

    expect(keys).toEqual(["python", "typescript", "sql"]);
    expect(keys).not.toContain("kubernetes");
    expect(keys).not.toContain("docker");
  });

  it("reuses prior assessed skills automatically unless re-assessment is explicitly requested", () => {
    const targets = extractAssessableSkills(sampleProfileSkills);
    const priorAssessed: SkillAssessmentRecord[] = [
      {
        normalizedSkill: "python",
        skillName: "Python",
        category: "COD",
        assessedLevel: 8,
        scorePercent: 100,
        correctCount: 2,
        totalQuestions: 2,
        source: "knowledge_check",
        status: "strong",
        assessedAt: new Date().toISOString()
      }
    ];

    const skippedSelection = selectQuestionsForAssessment(targets, priorAssessed, false);
    expect(skippedSelection.reusedRecords.map((r) => r.normalizedSkill)).toEqual(["python"]);
    expect(skippedSelection.questionsByTarget.map((g) => g.target.key)).toEqual([
      "typescript",
      "sql"
    ]);

    const forcedSelection = selectQuestionsForAssessment(targets, priorAssessed, true);
    expect(forcedSelection.reusedRecords).toHaveLength(0);
    expect(forcedSelection.questionsByTarget.map((g) => g.target.key)).toEqual([
      "python",
      "typescript",
      "sql"
    ]);
  });

  it("computes calibrated assessment records distinguishing strong vs needs_improvement", () => {
    const targets = extractAssessableSkills([
      {
        id: "s-py",
        skillName: "Python",
        category: "COD",
        proficiencyLevel: 5,
        bloomLevel: "AS"
      },
      {
        id: "s-sql",
        skillName: "SQL",
        category: "SQL",
        proficiencyLevel: 5,
        bloomLevel: "AS"
      }
    ]);

    const { questionsByTarget } = selectQuestionsForAssessment(targets, [], true, 2);
    const answers: Record<string, number> = {};

    // Answer Python 100% correctly, SQL 0% correctly
    for (const group of questionsByTarget) {
      for (const q of group.questions) {
        answers[q.id] =
          group.target.key === "python"
            ? q.correctIndex
            : (q.correctIndex + 1) % q.options.length;
      }
    }

    const records = computeSkillAssessmentRecords(questionsByTarget, answers);
    const pyRecord = records.find((r) => r.normalizedSkill === "python");
    const sqlRecord = records.find((r) => r.normalizedSkill === "sql");

    expect(pyRecord?.scorePercent).toBe(100);
    expect(pyRecord?.assessedLevel).toBeGreaterThanOrEqual(7);
    expect(pyRecord?.status).toBe("strong");

    expect(sqlRecord?.scorePercent).toBe(0);
    expect(sqlRecord?.assessedLevel).toBeLessThan(5);
    expect(sqlRecord?.status).toBe("needs_improvement");
  });

  it("gates JD readiness cleanly for empty profiles and categorizes profile vs assessed gaps", () => {
    const emptyProfile: CandidateProfile = { ...baseProfile, skills: [] };
    const emptyBreakdown = analyzeJdSkillReadiness(emptyProfile, sampleJd, []);
    expect(emptyBreakdown.hasProfileSkills).toBe(false);
    expect(emptyBreakdown.missingSkills.map((s) => s.normalizedSkill)).toEqual([
      "python",
      "sql",
      "docker"
    ]);

    const assessed: SkillAssessmentRecord[] = [
      {
        normalizedSkill: "python",
        skillName: "Python",
        category: "COD",
        assessedLevel: 8,
        scorePercent: 100,
        correctCount: 2,
        totalQuestions: 2,
        source: "knowledge_check",
        status: "strong",
        assessedAt: new Date().toISOString()
      },
      {
        normalizedSkill: "sql",
        skillName: "SQL",
        category: "SQL",
        assessedLevel: 4,
        scorePercent: 50,
        correctCount: 1,
        totalQuestions: 2,
        source: "knowledge_check",
        status: "needs_improvement",
        assessedAt: new Date().toISOString()
      }
    ];

    const breakdown = analyzeJdSkillReadiness(baseProfile, sampleJd, assessed);
    expect(breakdown.hasProfileSkills).toBe(true);
    expect(breakdown.reusedAssessedCount).toBe(2);
    expect(breakdown.presentInProfile.map((i) => i.normalizedSkill)).toEqual(["python"]);
    expect(breakdown.needsImprovement.map((i) => i.normalizedSkill)).toEqual(["sql"]);
    expect(breakdown.missingSkills.map((i) => i.normalizedSkill)).toEqual(["docker"]);
    expect(breakdown.needsAssessment.map((i) => i.normalizedSkill)).toEqual(["docker"]);
  });

  it("builds a structured Job Readiness Report combining reused and newly assessed skills", () => {
    const allAssessed: SkillAssessmentRecord[] = [
      {
        normalizedSkill: "python",
        skillName: "Python",
        category: "COD",
        assessedLevel: 8,
        scorePercent: 100,
        correctCount: 2,
        totalQuestions: 2,
        source: "knowledge_check",
        status: "strong",
        assessedAt: new Date().toISOString()
      },
      {
        normalizedSkill: "sql",
        skillName: "SQL",
        category: "SQL",
        assessedLevel: 7,
        scorePercent: 100,
        correctCount: 2,
        totalQuestions: 2,
        source: "knowledge_check",
        status: "strong",
        assessedAt: new Date().toISOString()
      },
      {
        normalizedSkill: "docker",
        skillName: "Docker",
        category: "CLOUD",
        assessedLevel: 4,
        scorePercent: 0,
        correctCount: 0,
        totalQuestions: 1,
        source: "knowledge_check",
        status: "needs_improvement",
        assessedAt: new Date().toISOString()
      }
    ];

    const report = buildJobReadinessReport(sampleJd, allAssessed, new Set(["python"]), 2);
    expect(report.overallReadinessScore).toBeGreaterThanOrEqual(75);
    expect(report.reusedAssessedCount).toBe(1);
    expect(report.newlyAssessedCount).toBe(2);
    expect(report.strengths.length).toBeGreaterThanOrEqual(2);
    expect(report.gaps).toHaveLength(1);
    expect(report.learningPriorities[0]?.skillName).toBe("Docker");
  });
});

describe("Opportunity Radar Redesign & Global Light/Dark Theme", () => {
  it("renders readable benchmark names, collapsible details, and avoids repetitive fallback spam", () => {
    const radarSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/candidate/OpportunityUnlockRadar.tsx"),
      "utf-8"
    );
    expect(radarSrc).toContain("{s.name}");
    expect(radarSrc).toContain("View Match Details");
    expect(radarSrc).toContain("Test Resume Against This Opportunity");
    expect(radarSrc).not.toContain("Not recorded in dataset");
  });

  it("applies light-default persisted global light/dark theme across all routes", () => {
    const themeCtxSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/context/ThemeContext.tsx"),
      "utf-8"
    );
    const landingSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/LandingPage.tsx"),
      "utf-8"
    );
    const contactSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/ContactPage.tsx"),
      "utf-8"
    );
    const legalSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/LegalPage.tsx"),
      "utf-8"
    );

    expect(themeCtxSrc).toContain("meritradar_theme");
    expect(themeCtxSrc).toContain('return "light"');
    expect(themeCtxSrc).not.toContain("isLandingPage");

    expect(landingSrc).toContain("ThemeToggle");
    expect(contactSrc).toContain("ThemeToggle");
    expect(legalSrc).toContain("ThemeToggle");
  });
});

describe("Unified Skills Assessment & Isolated Live Demo Workflow", () => {
  it("consolidates sidebar and routes under one Skills Assessment feature with query-preserving redirects", () => {
    const layoutSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/candidate/CandidateLayout.tsx"),
      "utf-8"
    );
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), "src/App.tsx"), "utf-8");
    const assessmentSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/candidate/SkillsAssessment.tsx"),
      "utf-8"
    );

    expect(layoutSrc).toContain('label: "Skills Assessment"');
    expect(layoutSrc).toContain('to: "/candidate/skills-assessment"');
    expect(layoutSrc).not.toContain("Talent Assessment");
    expect(layoutSrc).toContain("Live Demo — Sample Profile (Aarav Sharma)");

    expect(appSrc).toContain('path="skills-assessment"');
    expect(appSrc).toContain("RedirectToSkillsAssessment");
    expect(appSrc).toContain("/candidate/skills-assessment${search}");

    expect(assessmentSrc).toContain("My Skills Assessment");
    expect(assessmentSrc).toContain("Job-Specific Skills Assessment");
    expect(assessmentSrc).toContain("12-Discipline Company Benchmark Radar");
  });

  it("routes Landing Page Getting Started to /get-started and Live Demo to /candidate/dashboard?demo=aarav", () => {
    const landingSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/LandingPage.tsx"),
      "utf-8"
    );
    const matchingSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/candidate/SkillMatching.tsx"),
      "utf-8"
    );
    const dashboardSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/candidate/CandidateDashboard.tsx"),
      "utf-8"
    );
    const panelSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/candidate/SkillKnowledgeCheckPanel.tsx"),
      "utf-8"
    );

    expect(landingSrc).toContain("Getting Started");
    expect(landingSrc).not.toContain("Explore the Platform");
    expect(landingSrc).not.toContain("Open Opportunities");
    expect(landingSrc).toContain('navigate("/get-started")');
    expect(landingSrc).toContain('navigate("/candidate/dashboard?demo=aarav")');
    expect(landingSrc).toContain('to="/candidate/dashboard?demo=aarav"');

    expect(dashboardSrc).toContain("Complete your profile to unlock personalized opportunities");

    expect(matchingSrc).toContain("Assess Your Skills →");
    expect(matchingSrc).toContain(
      "/candidate/skills-assessment?mode=jd&jdId=${encodeURIComponent(currentJd.id)}"
    );

    // Ensure old MCQ trivia quiz UI is completely removed and Not assessed honesty rule is enforced
    expect(panelSrc).not.toContain("Next Question");
    expect(panelSrc).not.toContain("Question Explanations &amp; Takeaways");
    expect(panelSrc).toContain("Not assessed");
    expect(panelSrc).toContain("Run Practical Evaluation");
  });

  it("evaluates practical skill submissions deterministically and rejects unmodified starter templates", async () => {
    const prac = await import("../lib/skillPracticalEvaluator");
    const pyTarget = { key: "python", label: "Python", category: "COD" as const };
    const task = prac.getPracticalTaskForSkill(pyTarget);

    // Unmodified scaffold must not pass
    const emptyEval = prac.evaluatePracticalSubmission({
      target: pyTarget,
      task,
      submissionText: task.starterTemplate
    });
    expect(emptyEval.record.scorePercent).toBe(0);
    expect(emptyEval.record.status).toBe("needs_improvement");
    expect(emptyEval.record.source).toBe("practical_evaluation");

    // Substantive implementation passes rubric checks
    const goodSubmission = `def process_events(events: list[dict], seen_ids: set[str]) -> list[str]:
    processed = []
    for event in events:
        event_id = event.get("id")
        if not event_id:
            continue
        if event_id not in seen_ids:
            seen_ids.add(event_id)
            processed.append(event_id)
    return processed`;

    const validEval = prac.evaluatePracticalSubmission({
      target: pyTarget,
      task,
      submissionText: goodSubmission,
      portfolioEvidenceNote: "Built webhook deduplicator in backend project"
    });
    expect(validEval.record.scorePercent).toBe(100);
    expect(validEval.record.status).toBe("strong");
    expect(validEval.record.assessedLevel).toBeGreaterThanOrEqual(7);
    expect(validEval.record.evidenceNote).toContain("webhook deduplicator");
  });

  it("isolates Aarav Sharma Live Demo state cleanly without overwriting normal user data", async () => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      value: {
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
      },
      configurable: true,
      writable: true
    });

    const api = await import("../lib/candidateApi");

    // 1. Fresh normal student starts clean without pre-loaded Aarav Sharma or sample JDs
    expect(api.getStoredJds()).toEqual([]);
    const blankNormal = api.getStoredCandidateProfile("user-real-1");
    expect(blankNormal.fullName).toBe("");
    expect(blankNormal.skills).toEqual([]);

    // 2. Real user saves their own profile & JD
    const realProfile = {
      ...blankNormal,
      fullName: "Priya Menon",
      email: "priya@example.com",
      skills: [
        {
          id: "real-sk-1",
          category: "COD" as const,
          skillName: "Go",
          proficiencyLevel: 8,
          bloomLevel: "EV" as const
        }
      ]
    };
    api.saveCandidateProfile(realProfile, "user-real-1");
    const realJd = api.extractJdSkillsFromText(
      "Backend Developer at RealCorp\nRequired Skills: Go, PostgreSQL, Docker"
    );
    api.saveStoredJd(realJd);

    // 3. Enter Demo Mode & mutate demo data
    const demoProfile = api.getDemoCandidateProfile();
    expect(demoProfile.fullName).toBe("Aarav Sharma");
    expect(api.getDemoJds().length).toBeGreaterThan(0);
    expect(api.SAMPLE_RESUME_DRAFT.candidateName).toBe("Aarav Sharma");

    api.saveDemoCandidateProfile({ ...demoProfile, fullName: "Aarav Edited" });
    api.saveStoredAssessedSkills(
      [
        {
          normalizedSkill: "java",
          skillName: "Java",
          category: "COD",
          assessedLevel: 9,
          scorePercent: 100,
          correctCount: 2,
          totalQuestions: 2,
          source: "knowledge_check",
          status: "strong",
          assessedAt: new Date().toISOString()
        }
      ],
      api.DEMO_USER_NAMESPACE
    );

    // 4. Exit / Clear Demo -> Real user profile, JDs, and assessed skills remain completely untouched
    api.clearDemoAllStorage();
    const restoredReal = api.getStoredCandidateProfile("user-real-1");
    expect(restoredReal.fullName).toBe("Priya Menon");
    expect(restoredReal.skills.map((s) => s.skillName)).toEqual(["Go"]);
    expect(api.getStoredJds().map((j) => j.id)).toEqual([realJd.id]);
    expect(api.getStoredAssessedSkills("user-real-1")).toEqual([]);
  });
});

