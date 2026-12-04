import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApiApp } from "@/server/createApp";
import {
  __resetAiClientForTests,
  analyzeJdViaApi,
  MAX_AI_TEXT_LENGTH,
  MIN_JD_TEXT_LENGTH,
  MIN_RESUME_TEXT_LENGTH,
  testResumeViaApi,
  validateClientTextInput
} from "@/src/lib/aiClient";
import {
  extractJdSkillsFromText,
  getDemoCandidateProfile,
  getDemoJds
} from "@/src/lib/candidateApi";
import { classifyOpportunityUnlockRadar } from "@/src/lib/opportunityRadar";
import { parseDocumentFile } from "@/src/lib/documentParser";
import { evaluateResumeDeterministic } from "@/src/lib/resumeTesting";
import {
  analyzeJdSkillReadiness,
  buildJobReadinessReport,
  extractAssessableSkills
} from "@/src/lib/skillAssessmentQuestions";
import {
  clearLegacyStudentAuthStorage,
  getLocalStudentSession,
  loginLocalStudent,
  logoutLocalStudent,
  registerLocalStudentAccount
} from "@/src/lib/studentAuthService";
import type { CompanyRadarRecord } from "@/src/lib/companyApi";
import type { CandidateProfile } from "@/src/types/talentMatch";

async function startTestServer(app: ReturnType<typeof createApiApp>) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  return {
    baseUrl,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
  };
}

function installMockLocalStorage() {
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
  return store;
}

const VALID_JD_SAMPLE = `Backend Software Engineer — CloudScale Labs
Location: Bengaluru, India (Hybrid)
Requirements & Must-Have Skills:
- Strong proficiency in Python, TypeScript, and PostgreSQL databases.
- Experience building RESTful APIs and Docker containerized microservices.
- Bachelor's degree (B.Tech / B.E.) in Computer Science or related field with 1+ years experience.
Preferred Skills:
- Exposure to Redis caching and Kubernetes orchestration is a plus.
Responsibilities:
- Design and maintain scalable backend services and automated integration tests.
We collaborate closely across product and engineering teams to ship reliable releases.`;

const VALID_RESUME_SAMPLE = `Priya Nair
priya.nair@example.edu | +91 98765 00112 | Bengaluru
GitHub: https://github.com/priyanair-dev

SUMMARY:
Backend engineer focused on Python services, PostgreSQL tuning, and Docker deployments.

EDUCATION:
NIT Calicut — B.Tech in Computer Science (2022 - 2026) | CGPA: 8.7

SKILLS:
- Backend: Python, TypeScript, PostgreSQL, Redis, Docker

EXPERIENCE:
Software Engineering Intern @ CloudScale Labs (Summer 2025)
- Optimized PostgreSQL queries reducing API response latency by 35% across 10,000+ daily requests.

PROJECTS:
- TaskFlow API: Built REST service in Python, PostgreSQL, and Docker.`;

describe("1. API Rate Limiting & Backend Input Protection", () => {
  it("enforces 10 req/min rate limit on /api/jd/analyze and /api/resume/test while keeping /api/health unrestricted", async () => {
    const analyzeMock = vi.fn().mockResolvedValue({ jobTitle: "Engineer", skills: [] });
    const resumeMock = vi.fn().mockResolvedValue({ overallScore: 80, dimensions: [] });

    const app = createApiApp({
      analyzeJdFn: analyzeMock,
      testResumeFn: resumeMock,
      isGeminiConfiguredFn: () => true,
      rateLimitMax: 10,
      rateLimitWindowMs: 60000
    });
    const srv = await startTestServer(app);

    try {
      // First 10 requests across rate-limited endpoints succeed
      for (let i = 0; i < 6; i++) {
        const res = await fetch(`${srv.baseUrl}/api/jd/analyze`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rawText: VALID_JD_SAMPLE })
        });
        expect(res.status).toBe(200);
      }

      for (let i = 0; i < 4; i++) {
        const res = await fetch(`${srv.baseUrl}/api/resume/test`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeText: VALID_RESUME_SAMPLE })
        });
        expect(res.status).toBe(200);
      }

      // 11th request triggers clean HTTP 429 RATE_LIMIT_EXCEEDED
      const blockedJd = await fetch(`${srv.baseUrl}/api/jd/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: VALID_JD_SAMPLE })
      });
      expect(blockedJd.status).toBe(429);
      const blockedBody = await blockedJd.json();
      expect(blockedBody.code).toBe("RATE_LIMIT_EXCEEDED");
      expect(blockedBody.error).toMatch(/10 AI analysis requests/i);

      // /api/health stays completely unrestricted
      for (let i = 0; i < 5; i++) {
        const health = await fetch(`${srv.baseUrl}/api/health`);
        expect(health.status).toBe(200);
        const healthJson = await health.json();
        expect(healthJson.ok).toBe(true);
        expect(healthJson.geminiConfigured).toBe(true);
      }
    } finally {
      await srv.close();
    }
  });

  it("rejects empty, malformed, non-string, gibberish, and >50k inputs before invoking AI", async () => {
    const analyzeSpy = vi.fn().mockResolvedValue({});
    const resumeSpy = vi.fn().mockResolvedValue({});

    const app = createApiApp({
      analyzeJdFn: analyzeSpy,
      testResumeFn: resumeSpy,
      isGeminiConfiguredFn: () => true
    });
    const srv = await startTestServer(app);

    try {
      // Malformed JSON
      const badJson = await fetch(`${srv.baseUrl}/api/jd/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad-json"
      });
      expect(badJson.status).toBe(400);
      expect((await badJson.json()).code).toBe("INVALID_JSON");

      // Empty JD
      const emptyJd = await fetch(`${srv.baseUrl}/api/jd/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: "   " })
      });
      expect(emptyJd.status).toBe(400);

      // Non-string input
      const nonString = await fetch(`${srv.baseUrl}/api/resume/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText: 12345678 })
      });
      expect(nonString.status).toBe(400);

      // Unreadable symbols/numbers gibberish
      const gibberish = await fetch(`${srv.baseUrl}/api/jd/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: "1111111111 2222222222 !@#$%^&*()" })
      });
      expect(gibberish.status).toBe(400);

      // Exceeds 50,000-character limit -> 413 PAYLOAD_TOO_LARGE
      const hugeText = "Backend Python Engineer ".repeat(2600);
      expect(hugeText.length).toBeGreaterThan(50000);
      const hugeRes = await fetch(`${srv.baseUrl}/api/jd/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: hugeText })
      });
      expect(hugeRes.status).toBe(413);
      expect((await hugeRes.json()).code).toBe("PAYLOAD_TOO_LARGE");

      expect(analyzeSpy).not.toHaveBeenCalled();
      expect(resumeSpy).not.toHaveBeenCalled();
    } finally {
      await srv.close();
    }
  });
});

describe("2. JD Extraction & Client Validation Efficiency", () => {
  it("parses mixed bullets and paragraphs without duplicate normalized skills or fabrication", () => {
    const jd = extractJdSkillsFromText(VALID_JD_SAMPLE);
    const normKeys = jd.skills.map((s) => s.normalizedSkill);
    expect(new Set(normKeys).size).toBe(normKeys.length);
    expect(normKeys).toContain("python");
    expect(normKeys).toContain("typescript");
    expect(normKeys).toContain("postgresql");
    expect(normKeys).toContain("docker");
    expect(normKeys).toContain("kubernetes");
    expect(normKeys).not.toContain("flutter"); // never mentioned -> not fabricated

    const py = jd.skills.find((s) => s.normalizedSkill === "python");
    const kube = jd.skills.find((s) => s.normalizedSkill === "kubernetes");
    expect(py?.importance).toBe("required");
    expect(kube?.importance).toBe("preferred");
    expect(jd.responsibilities?.length).toBeGreaterThanOrEqual(2);
    expect(jd.educationRequirements?.length).toBeGreaterThanOrEqual(1);
  });

  it("handles empty, short, gibberish, and >50,000 char inputs cleanly on the client", () => {
    expect(extractJdSkillsFromText("").skills).toEqual([]);
    expect(validateClientTextInput("", "Job description", MIN_JD_TEXT_LENGTH).ok).toBe(false);
    expect(validateClientTextInput("abcd 1234 !@#", "Job description", MIN_JD_TEXT_LENGTH).ok).toBe(false);

    const tooLong = "Software Engineer Python SQL ".repeat(2200);
    const validation = validateClientTextInput(
      tooLong,
      "Job description",
      MIN_JD_TEXT_LENGTH,
      MAX_AI_TEXT_LENGTH
    );
    expect(validation.ok).toBe(false);
    expect(validation.error).toMatch(/50,000/);
  });
});

describe("3. Opportunity Unlock Radar Accuracy (Strong vs Partial vs Weak Profiles)", () => {
  const sampleCompanies: CompanyRadarRecord[] = [
    {
      company_id: 101,
      short_json: { name: "NovaCloud Platform", short_name: "NovaCloud", category: "Cloud Software" },
      full_json: {
        name: "NovaCloud Platform",
        short_name: "NovaCloud",
        category: "Cloud Software",
        focus_sectors: "SaaS; Distributed Systems",
        offerings_description: "Scalable microservices & PostgreSQL data backends",
        tech_stack: "Python; TypeScript; PostgreSQL; Docker; Redis; Kubernetes",
        office_locations: "Bengaluru, India"
      },
      skill_levels: [
        { skill_set_id: 1, skill_set_name: "Coding & Programming", short_name: "COD", required_level: 7 },
        { skill_set_id: 7, skill_set_name: "SQL & Database Engineering", short_name: "SQL", required_level: 7 },
        { skill_set_id: 9, skill_set_name: "Cloud, DevOps & Infrastructure", short_name: "CLOUD", required_level: 6 },
        { skill_set_id: 10, skill_set_name: "Software Engineering & Web Systems", short_name: "SWE", required_level: 7 }
      ]
    }
  ];

  const jd = extractJdSkillsFromText(VALID_JD_SAMPLE);

  const strongProfile: CandidateProfile = {
    id: "cand-strong",
    fullName: "Strong Candidate",
    email: "strong@example.edu",
    preferredRoles: ["Backend Engineer"],
    education: [
      {
        id: "e1",
        degree: "B.Tech",
        fieldOfStudy: "Computer Science",
        institution: "NIT",
        startYear: 2022,
        endYear: "2026",
        current: false
      }
    ],
    skills: [
      { id: "s1", category: "COD", skillName: "Python", proficiencyLevel: 8, bloomLevel: "EV" },
      { id: "s2", category: "SWE", skillName: "TypeScript", proficiencyLevel: 8, bloomLevel: "EV" },
      { id: "s3", category: "SQL", skillName: "PostgreSQL", proficiencyLevel: 8, bloomLevel: "EV" },
      { id: "s4", category: "CLOUD", skillName: "Docker", proficiencyLevel: 7, bloomLevel: "EV" }
    ],
    projects: [
      {
        id: "p1",
        projectName: "Cloud API",
        description: "Microservices",
        technologiesUsed: ["Python", "PostgreSQL", "Docker", "Redis"]
      }
    ],
    hackathons: [],
    internships: [
      {
        id: "i1",
        companyName: "TechCorp",
        role: "Backend Intern",
        startDate: "2025-05",
        summary: "Built distributed APIs",
        skillsUsed: ["Python", "PostgreSQL"]
      }
    ],
    certifications: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const partialProfile: CandidateProfile = {
    ...strongProfile,
    id: "cand-partial",
    skills: [
      { id: "s1", category: "COD", skillName: "Python", proficiencyLevel: 6, bloomLevel: "AS" },
      { id: "s2", category: "SQL", skillName: "SQL", proficiencyLevel: 5, bloomLevel: "AS" }
    ],
    projects: [],
    internships: []
  };

  const weakSparseProfile: CandidateProfile = {
    ...strongProfile,
    id: "cand-weak",
    education: [],
    skills: [
      { id: "s1", category: "COD", skillName: "Python", proficiencyLevel: 2, bloomLevel: "CU" }
    ],
    projects: [],
    internships: []
  };

  it("ranks strong > partial > weak and prevents inflated scores on weak sparse profiles", () => {
    const strongRadar = classifyOpportunityUnlockRadar(jd, sampleCompanies, strongProfile, true);
    const partialRadar = classifyOpportunityUnlockRadar(jd, sampleCompanies, partialProfile, true);
    const weakRadar = classifyOpportunityUnlockRadar(jd, sampleCompanies, weakSparseProfile, true);

    expect(strongRadar.directMatches).toHaveLength(1);
    const strongOpp = strongRadar.directMatches[0];
    expect(strongOpp.applicationLink).toBeNull();
    expect(strongOpp.lastVerifiedDate).toBeNull();
    expect(strongOpp.reasonsForMatching.some((r) => /Strong match/i.test(r))).toBe(true);

    const partialAll = [
      ...partialRadar.directMatches,
      ...partialRadar.hiddenOpportunities,
      ...partialRadar.almostEligible
    ];
    if (partialAll.length > 0) {
      expect(strongOpp.matchPercentage).toBeGreaterThan(partialAll[0].matchPercentage);
    }

    // Weak profile must never receive direct_match or high inflated percentage
    expect(weakRadar.directMatches).toHaveLength(0);
    const weakAll = [
      ...weakRadar.hiddenOpportunities,
      ...weakRadar.almostEligible
    ];
    weakAll.forEach((opp) => {
      expect(opp.matchPercentage).toBeLessThan(65);
    });
  });
});

describe("4. Resume Testing, Document Parser & Skills Assessment Deduplication", () => {
  it("evaluates valid, empty, and >50k resume inputs cleanly without inventing details", () => {
    const valid = evaluateResumeDeterministic(VALID_RESUME_SAMPLE);
    expect(valid.overallScore).toBeGreaterThan(60);
    expect(valid.dimensions).toHaveLength(7);

    const empty = evaluateResumeDeterministic("   ");
    expect(empty.overallScore).toBe(0);
    expect(empty.dimensions.every((d) => d.status === "Missing")).toBe(true);

    const oversized = `${VALID_RESUME_SAMPLE}\n${"Experience building backend services. ".repeat(1800)}`;
    expect(oversized.length).toBeGreaterThan(50000);
    const handledLong = evaluateResumeDeterministic(oversized);
    expect(handledLong.scoreExplanation).toContain("50,000");
    expect(validateClientTextInput(oversized, "Resume text", MIN_RESUME_TEXT_LENGTH).ok).toBe(false);
  });

  it("handles empty files, unsupported formats, and truncates oversized .txt files safely at 50k", async () => {
    const emptyFile = new File([], "empty.txt", { type: "text/plain" });
    await expect(parseDocumentFile(emptyFile)).rejects.toThrow(/empty/i);

    const badExt = new File(["binary payload"], "malware.exe", {
      type: "application/octet-stream"
    });
    await expect(parseDocumentFile(badExt)).rejects.toThrow(/Unsupported file format/i);

    const longBody = "Python PostgreSQL Backend Engineering experience. ".repeat(1200);
    const longTxt = new File([longBody], "long_resume.txt", { type: "text/plain" });
    const parsed = await parseDocumentFile(longTxt);
    expect(parsed.wasTruncated).toBe(true);
    expect(parsed.originalLength).toBeGreaterThan(50000);
    expect(parsed.text.length).toBeLessThanOrEqual(50000);
    expect(parsed.text.length).toBeGreaterThanOrEqual(49900);
  });

  it("deduplicates repeated/versioned/compound skills and never marks missing skills as verified", () => {
    const targets = extractAssessableSkills([
      { id: "1", skillName: "Python", category: "COD", proficiencyLevel: 7, bloomLevel: "EV" },
      { id: "2", skillName: "Python 3", category: "COD", proficiencyLevel: 6, bloomLevel: "AS" },
      {
        id: "3",
        skillName: "Coding (Python, Java)",
        category: "COD",
        proficiencyLevel: 6,
        bloomLevel: "AS",
        evidence: "Extracted from resume: Python, Java"
      },
      { id: "4", skillName: "Python, SQL", category: "SQL", proficiencyLevel: 5, bloomLevel: "AS" }
    ]);

    expect(targets.map((t) => t.key)).toEqual(["python", "java", "sql"]);

    const jd = extractJdSkillsFromText(VALID_JD_SAMPLE);
    const profileMissingDocker: CandidateProfile = {
      id: "cand-1",
      fullName: "Test User",
      email: "t@example.edu",
      preferredRoles: [],
      education: [],
      skills: [{ id: "s1", category: "COD", skillName: "Python", proficiencyLevel: 7, bloomLevel: "EV" }],
      projects: [],
      hackathons: [],
      internships: [],
      certifications: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const readiness = analyzeJdSkillReadiness(profileMissingDocker, jd, []);
    const missingNorms = readiness.missingSkills.map((m) => m.normalizedSkill);
    expect(missingNorms).toContain("docker");

    const report = buildJobReadinessReport(jd, [], new Set(), 0);
    expect(report.overallReadinessScore).toBe(0);
    expect(report.skillResults.every((r) => r.status === "missing")).toBe(true);
  });
});

describe("5. AI Fallback Labeling, Deduplication & Preserved Existing Workflows", () => {
  beforeEach(() => {
    __resetAiClientForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("clearly distinguishes deterministic fallback vs genuine AI responses and deduplicates concurrent requests", async () => {
    // Case A: Gemini not configured on server -> falls back cleanly with deterministic label
    const fetchMockNoKey = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === "/api/health") {
        return new Response(JSON.stringify({ ok: true, geminiConfigured: false }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      throw new Error("Should not call AI endpoint when geminiConfigured=false");
    });
    vi.stubGlobal("fetch", fetchMockNoKey);

    const jdFallback = await analyzeJdViaApi({ rawText: VALID_JD_SAMPLE });
    expect(jdFallback.result.analysisSource).toBe("deterministic");
    expect(jdFallback.result.analysisStatusNote).toMatch(/rule-based/i);

    const resumeFallback = await testResumeViaApi({ resumeText: VALID_RESUME_SAMPLE });
    expect(resumeFallback.result.evaluationMode).toBe("deterministic");
    expect(resumeFallback.statusNotice).toMatch(/rule-based/i);

    // Case B: Gemini configured -> genuine AI source + concurrent identical calls deduplicated to 1 POST
    __resetAiClientForTests();
    let analyzeCalls = 0;
    const fetchMockAi = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === "/api/health") {
        return new Response(JSON.stringify({ ok: true, geminiConfigured: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (String(input) === "/api/jd/analyze") {
        analyzeCalls += 1;
        await new Promise((r) => setTimeout(r, 25));
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              jobTitle: "Backend Software Engineer",
              companyName: "CloudScale Labs",
              extractedRoleSummary: "Build Python & PostgreSQL services.",
              skills: [
                {
                  skillName: "Python",
                  normalizedSkill: "python",
                  category: "COD",
                  importance: "required",
                  requiredLevel: 8
                }
              ]
            }
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("Not found", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMockAi);

    const [r1, r2] = await Promise.all([
      analyzeJdViaApi({ rawText: VALID_JD_SAMPLE }),
      analyzeJdViaApi({ rawText: VALID_JD_SAMPLE })
    ]);
    expect(analyzeCalls).toBe(1);
    expect(r1.result.analysisSource).toBe("ai");
    expect(r2.result.analysisSource).toBe("ai");
    expect(r1.result.analysisStatusNote).toBeUndefined();
  });

  it("preserves Live Demo (Aarav Sharma) and local Student Auth signup/login workflows", () => {
    installMockLocalStorage();
    clearLegacyStudentAuthStorage();

    // Demo workflow intact
    const demo = getDemoCandidateProfile();
    expect(demo.fullName).toBe("Aarav Sharma");
    expect(getDemoJds().length).toBeGreaterThan(0);

    // Local student signup + login + session + logout intact
    const signup = registerLocalStudentAccount({
      name: "Meera Rao",
      email: "meera@example.edu",
      password: "password123",
      confirmPassword: "password123"
    });
    expect(signup.success).toBe(true);

    const login = loginLocalStudent({
      email: "meera@example.edu",
      password: "password123"
    });
    expect(login.success).toBe(true);
    expect(getLocalStudentSession()?.email).toBe("meera@example.edu");

    logoutLocalStudent();
    expect(getLocalStudentSession()).toBeNull();
  });
});
