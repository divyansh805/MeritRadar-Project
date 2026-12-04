import { describe, it, expect } from "vitest";
import {
  extractJdSkillsFromText,
  evaluateActiveJdAssessment,
  evaluateTalentCheck,
  evaluateSkillMatching,
  SAMPLE_CANDIDATE_PROFILE,
  BLANK_CANDIDATE_PROFILE
} from "../lib/candidateApi";
import { CandidateProfile, JobDescriptionSkillResult } from "../types/talentMatch";
import { DashboardSkill } from "../lib/companyData";

describe("Unified Job Description Central Source of Truth - Scenarios A to F", () => {
  // Test candidate with known profile:
  // Aarav has Java (8), DSA (7), PostgreSQL (7), AWS/Docker (6), OOD (6), Git (7), Comm (8), Apti (8), Networks (6), OS (6), SysD (5), AI (5)
  const candidate: CandidateProfile = { ...SAMPLE_CANDIDATE_PROFILE };

  // =========================================================================
  // SCENARIO A: ACCENTURE JD
  // =========================================================================
  describe("Scenario A: Accenture JD Input & Analysis", () => {
    const rawAccentureJd = `
Company: Accenture plc
Role: Cloud & Platform Software Engineer
Location: Bengaluru / Remote
Experience: 0-2 years

Key Responsibilities:
- Design high-performance RESTful APIs and microservices using Java and Node.js.
- Strong grounding in Data Structures and Algorithms with clean Object-Oriented Design principles.
- Automate CI/CD pipelines with GitHub Actions and containerize services with Docker and Kubernetes.
- Work closely with relational databases (PostgreSQL) ensuring high transactional integrity.
- Understand distributed system design patterns, caching mechanisms (Redis), and cloud security baselines.
- Good communication and collaboration skills to interact with cross-functional global engineering teams.

Required Qualifications:
- Proficiency in Java, Spring Boot, and Cloud computing (AWS/Azure).
- Solid Data Structures and Algorithms foundation.
- PostgreSQL database query optimization and schema design.
- Docker containerization and Git version control.
    `;

    let accentureJd: JobDescriptionSkillResult;

    it("extracts company name and role title correctly without manual field inputs", () => {
      accentureJd = extractJdSkillsFromText(rawAccentureJd);

      expect(accentureJd.companyName).toMatch(/Accenture/i);
      expect(accentureJd.jobTitle).toMatch(/Cloud.*Software Engineer/i);
      expect(accentureJd.location).toBe("Bengaluru / Remote");
      expect(accentureJd.skills.length).toBeGreaterThanOrEqual(4);
    });

    it("maps competencies to RADIX categories (COD, DSA, CLOUD, SQL, OOD, SWE)", () => {
      accentureJd = extractJdSkillsFromText(rawAccentureJd);
      const categories = accentureJd.skills.map((s) => s.category);

      expect(categories).toContain("COD");
      expect(categories).toContain("DSA");
      expect(categories).toContain("CLOUD");
      expect(categories).toContain("SQL");
    });

    it("evaluates Active-JD Skill Assessment using Accenture JD requirements", () => {
      accentureJd = extractJdSkillsFromText(rawAccentureJd);
      const activeAssessment = evaluateActiveJdAssessment(candidate, accentureJd);

      expect(activeAssessment.companyName).toMatch(/Accenture/i);
      expect(activeAssessment.jobTitle).toMatch(/Cloud.*Software Engineer/i);
      expect(activeAssessment.overallReadinessScore).toBeGreaterThanOrEqual(70);
      expect(activeAssessment.strengths.length).toBeGreaterThan(0);
    });

    it("evaluates Skill Matching using the same active Accenture JD", () => {
      accentureJd = extractJdSkillsFromText(rawAccentureJd);
      const match = evaluateSkillMatching(candidate, accentureJd);

      expect(match.companyName).toMatch(/Accenture/i);
      expect(match.jobTitle).toMatch(/Cloud.*Software Engineer/i);
      expect(match.status).toBe("COMPUTED");
      expect(match.overallMatchPercentage).toBeGreaterThanOrEqual(50);
    });
  });

  // =========================================================================
  // SCENARIO B: REPLACE WITH GOOGLE JD
  // =========================================================================
  describe("Scenario B: Replace with Google JD", () => {
    const rawGoogleJd = `
Role: Associate Software Engineer - Systems & Algorithms
Company: Google
Location: Mountain View / Bengaluru
Experience: 0-1 years

Minimum Qualifications:
- Solid foundation in Computer Science with deep expertise in Data Structures, Algorithms, and Space/Time Complexity.
- Exceptional coding proficiency in C++ or Go.
- Understanding of Operating Systems internals (threading, processes, virtual memory, POSIX synchronization) and Networking fundamentals (TCP/IP, sockets).
- Experience with System Design principles: scalability, reliability, load balancing, and fault tolerance.
- Strong analytical and problem-solving aptitude.
    `;

    it("dynamically updates company name and job title to Google", () => {
      const googleJd = extractJdSkillsFromText(rawGoogleJd);

      expect(googleJd.companyName).toBe("Google");
      expect(googleJd.jobTitle).toMatch(/Associate Software Engineer/i);
      expect(googleJd.skills.length).toBeGreaterThanOrEqual(3);

      const categories = googleJd.skills.map((s) => s.category);
      expect(categories).toContain("DSA");
      expect(categories).toContain("COD");
      expect(categories).toContain("OS");
      expect(categories).toContain("SYSD");
    });

    it("invalidates previous Accenture results and re-scores against Google criteria", () => {
      const googleJd = extractJdSkillsFromText(rawGoogleJd);
      const activeAssessment = evaluateActiveJdAssessment(candidate, googleJd);

      expect(activeAssessment.companyName).toBe("Google");
      expect(activeAssessment.companyName).not.toMatch(/Accenture/i);
      expect(activeAssessment.jobTitle).toMatch(/Systems & Algorithms|Associate Software Engineer/i);

      // Candidate has Java instead of C++ for systems, so match against Google differs from Accenture
      const googleMatch = evaluateSkillMatching(candidate, googleJd);
      expect(googleMatch.companyName).toBe("Google");
      expect(googleMatch.jobTitle).not.toMatch(/Cloud.*Accenture/i);
    });
  });

  // =========================================================================
  // SCENARIO C: REPLACE WITH DATA ANALYST JD
  // =========================================================================
  describe("Scenario C: Replace with Data Analyst JD", () => {
    const rawDataAnalystJd = `
Job Title: Data Analyst - Business & Product Analytics
Company: Target Analytics Corp
Location: Noida, India
Experience: 0-2 years

Key Responsibilities:
- Write optimized SQL queries, perform data cleaning, normalization, and aggregation across relational databases.
- Analyze key business metrics using statistical analysis, probability, and quantitative reasoning.
- Build interactive dashboards and reports using Excel spreadsheets, Power BI, and data visualization tools.
- Collaborate with engineering and product stakeholders to communicate findings and data-driven recommendations.
- Basic scripting in Python for automated data transformation and ETL tasks.

Requirements:
- Advanced SQL queries and data cleaning.
- Proficiency in Excel spreadsheets and statistical modeling.
- Hands-on experience with Data Visualization (Tableau/Power BI).
- Solid grounding in Statistics, probability, and analytical aptitude.
- Excellent communication and presentation skills.
    `;

    it("extracts Data Analyst role and Target Analytics Corp company name", () => {
      const analystJd = extractJdSkillsFromText(rawDataAnalystJd);

      expect(analystJd.companyName).toBe("Target Analytics Corp");
      expect(analystJd.jobTitle).toMatch(/Data Analyst/i);
    });

    it("maps data analyst skills to SQL, APTI (statistics), OTHER (Excel/Viz), COMM, COD", () => {
      const analystJd = extractJdSkillsFromText(rawDataAnalystJd);
      const categories = analystJd.skills.map((s) => s.category);

      expect(categories).toContain("SQL"); // SQL queries & data cleaning
      expect(categories).toContain("APTI"); // Statistics & quantitative
      expect(categories).toContain("OTHER"); // Excel & Data Visualization
      expect(categories).toContain("COMM"); // Communication & presentation

      // Software engineering requirements from Google/Accenture (Docker, C++) must NOT be present
      const skillNames = analystJd.skills.map((s) => s.normalizedSkill);
      expect(skillNames).not.toContain("docker");
      expect(skillNames).not.toContain("cpp");
    });

    it("evaluates candidate gaps against Data Analyst requirements", () => {
      const analystJd = extractJdSkillsFromText(rawDataAnalystJd);
      const match = evaluateSkillMatching(candidate, analystJd);

      expect(match.companyName).toBe("Target Analytics Corp");
      expect(match.jobTitle).toMatch(/Data Analyst/i);
      expect(match.status).toBe("COMPUTED");
      // Candidate has SQL and Aptitude, but lacks Excel/Tableau in skills
      expect(match.matchedSkills.some((s) => s.normalizedSkill === "sql")).toBe(true);
    });
  });

  // =========================================================================
  // SCENARIO D: RUN BOTH ASSESSMENTS (TALENT CHECK & SKILL MATCHING)
  // =========================================================================
  describe("Scenario D: Both Assessments Work and Remain Distinguishable", () => {
    const rawJd = `
Company: Google
Role: Associate Software Engineer
Requirements:
- Data Structures and Algorithms
- C++ programming
- Linux Operating Systems
    `;
    const activeJd = extractJdSkillsFromText(rawJd);

    const mockCompanySkills: DashboardSkill[] = [
      {
        skill_set_id: 1,
        skill_set_name: "Coding",
        required_level: 7,
        required_proficiency: "Evaluation & Optimization",
        bloom_level: "EV",
        bloom_name: "Evaluation",
        bloom_color: "#dc2626",
        bloom_bg: "#fef2f2",
        criticality: "Critical",
        difficulty: "ADVANCED"
      },
      {
        skill_set_id: 2,
        skill_set_name: "Data Structures",
        required_level: 8,
        required_proficiency: "Evaluation & Optimization",
        bloom_level: "EV",
        bloom_name: "Evaluation",
        bloom_color: "#dc2626",
        bloom_bg: "#fef2f2",
        criticality: "Critical",
        difficulty: "EXPERT"
      },
      {
        skill_set_id: 3,
        skill_set_name: "Aptitude",
        required_level: 6,
        required_proficiency: "Analysis & Synthesis",
        bloom_level: "AS",
        bloom_name: "Analysis",
        bloom_color: "#ca8a04",
        bloom_bg: "#fefce8",
        criticality: "Important",
        difficulty: "PRO"
      }
    ];

    it("General Talent Check evaluates candidate against configured company benchmark", () => {
      const generalResult = evaluateTalentCheck(candidate, 1, "Accenture plc", mockCompanySkills);

      expect(generalResult.companyName).toBe("Accenture plc");
      expect(generalResult.overallReadinessScore).toBeGreaterThan(0);
      expect(generalResult.gaps).toBeDefined();
    });

    it("Active-JD Skill Assessment evaluates candidate against active JD (Google)", () => {
      const activeResult = evaluateActiveJdAssessment(candidate, activeJd);

      expect(activeResult.companyName).toBe("Google");
      expect(activeResult.jobTitle).toMatch(/Software Engineer/i);
    });

    it("Skill Matching provides candidate-to-job matching with evidence and weights", () => {
      const matchResult = evaluateSkillMatching(candidate, activeJd);

      expect(matchResult.companyName).toBe("Google");
      expect(matchResult.totalRequiredCount).toBeGreaterThan(0);
      expect(matchResult.formulaExplanation).toBeDefined();
    });

    it("the three assessment outputs remain clearly distinguishable in data structure", () => {
      const generalResult = evaluateTalentCheck(candidate, 1, "Accenture plc", mockCompanySkills);
      const activeAssessment = evaluateActiveJdAssessment(candidate, activeJd);
      const matchResult = evaluateSkillMatching(candidate, activeJd);

      // Talent Check vs Active-JD Assessment: Different targets
      expect(generalResult.companyName).toBe("Accenture plc");
      expect(activeAssessment.companyName).toBe("Google");

      // Match Result has job-specific match percentage, formula explanation, evidence
      expect(matchResult.overallMatchPercentage).toBeDefined();
      expect(matchResult.matchedSkills).toBeDefined();
      expect((generalResult as any).overallMatchPercentage).toBeUndefined();
    });
  });

  // =========================================================================
  // SCENARIO E: INVALID JD
  // =========================================================================
  describe("Scenario E: Invalid JD Handling", () => {
    it("handles empty string gracefully without throwing or giving 100%", () => {
      const emptyJd = extractJdSkillsFromText("");
      expect(emptyJd.skills.length).toBe(0);

      const assessment = evaluateActiveJdAssessment(candidate, emptyJd);
      expect(assessment.overallReadinessScore).toBe(0);
      expect(assessment.overallReadinessScore).not.toBe(100);

      const match = evaluateSkillMatching(candidate, emptyJd);
      expect(match.status).toBe("INSUFFICIENT_JOB_DATA");
      expect(match.overallMatchPercentage).toBeNull();
    });

    it("handles unparseable text without giving artificial perfect scores", () => {
      const gibberishJd = extractJdSkillsFromText("xyz abc 12345");
      expect(gibberishJd.skills.length).toBe(0);

      const match = evaluateSkillMatching(candidate, gibberishJd);
      expect(match.overallMatchPercentage).toBeNull();
      expect(match.overallMatchPercentage).not.toBe(100);
    });
  });

  // =========================================================================
  // SCENARIO F: CANDIDATE PROFILE CHANGES
  // =========================================================================
  describe("Scenario F: Candidate Changes", () => {
    const rawGoogleJd = `
Company: Google
Role: Associate Software Engineer
Requirements:
- C++ programming (Level 8)
- Linux Operating Systems (Level 7)
    `;
    const googleJd = extractJdSkillsFromText(rawGoogleJd);

    it("updates assessment scores when candidate profile skills are modified", () => {
      // Baseline candidate: has Java, lacks C++
      const scoreBefore = evaluateSkillMatching(candidate, googleJd).overallMatchPercentage || 0;

      // Candidate learns C++ and adds it to their profile with evidence
      const updatedCandidate: CandidateProfile = {
        ...candidate,
        skills: [
          ...candidate.skills,
          {
            id: "sk-cpp-new",
            category: "COD",
            skillName: "C++ Systems Programming",
            proficiencyLevel: 8,
            bloomLevel: "EV",
            evidence: "Built memory allocator and network proxy in modern C++20"
          }
        ],
        projects: [
          ...(candidate.projects || []),
          {
            id: "proj-cpp",
            projectName: "High-Performance C++ Proxy",
            description: "Built in C++ with epoll and socket programming",
            technologiesUsed: ["C++", "Linux"]
          }
        ]
      };

      const scoreAfter = evaluateSkillMatching(updatedCandidate, googleJd).overallMatchPercentage || 0;

      // Active JD remained Google
      expect(googleJd.companyName).toBe("Google");
      // Score improved after adding C++
      expect(scoreAfter).toBeGreaterThan(scoreBefore);
    });
  });
});
