import { describe, expect, it } from "vitest";
import { evaluateResumeDeterministic, profileToResumeText } from "@/src/lib/resumeTesting";
import type { CandidateProfile } from "@/src/types/talentMatch";

const STRONG_RESUME = `Aarav Sharma
aarav.sharma@example.edu | +91 98765 43210 | Bengaluru, India
GitHub: https://github.com/aaravsharma-dev | LinkedIn: https://linkedin.com/in/aarav-sharma-cs

SUMMARY:
Computer Science undergraduate focused on backend microservices, PostgreSQL performance optimization, and cloud engineering.

EDUCATION:
NIT Surathkal
B.Tech in Computer Science and Engineering (2022 - 2026) | CGPA: 8.9

SKILLS:
- Programming & Backend: Java, Python, TypeScript, Spring Boot, Node.js, REST APIs
- Databases & Cloud: PostgreSQL, Redis, Docker, Kubernetes, AWS
- Collaboration: Agile Scrum, technical documentation, cross-functional code reviews

EXPERIENCE:
Software Engineering Intern @ CloudScale (Summer 2025)
- Optimized PostgreSQL indexing and Spring Boot endpoints, reducing p95 API latency by 42% for 12,000+ daily requests.

PROJECTS:
- Distributed Task Queue: Built resilient job scheduler using Java, Redis, and Docker Compose.
- Telemetry Dashboard: Created full-stack analytics UI with TypeScript, React, and PostgreSQL.

CERTIFICATIONS & ACHIEVEMENTS:
- AWS Certified Cloud Practitioner (2025)
- Smart India Hackathon 2024 National Finalist`;

const WEAK_RESUME = `Student Resume
Hardworking graduate looking for an opportunity.
Knows some programming.`;

describe("Resume Testing & 7-Dimension Evaluation", () => {
  it("evaluates all 7 required resume dimensions cleanly on a strong resume", () => {
    const result = evaluateResumeDeterministic(STRONG_RESUME, null, "Aarav_Resume.pdf");

    expect(result.evaluationMode).toBe("deterministic");
    expect(result.sourceFileName).toBe("Aarav_Resume.pdf");
    expect(result.dimensions).toHaveLength(7);
    expect(result.dimensions.map((d) => d.key)).toEqual([
      "technical_skills",
      "soft_skills",
      "projects",
      "experience",
      "education",
      "structure_readability",
      "achievements_impact"
    ]);
    expect(result.overallScore).toBeGreaterThanOrEqual(70);
    expect(result.honestyDisclaimer).toMatch(/never guarantee|never fabricates/i);
  });

  it("honestly flags weak sections and missing details on sparse resumes without fabricating", () => {
    const result = evaluateResumeDeterministic(WEAK_RESUME);

    expect(result.overallScore).toBeLessThan(45);
    expect(result.weakSections.length).toBeGreaterThanOrEqual(4);
    expect(result.missingInformation).toContain("Contact email address");
    expect(result.missingInformation).toContain("Structured Education details");
    expect(result.improvementSuggestions.length).toBeGreaterThan(0);
  });

  it("performs JD-based Resume Testing with matching skills, missing skills, and compatibility notes", () => {
    const result = evaluateResumeDeterministic(STRONG_RESUME, {
      sourceLabel: "Opportunity Radar",
      jobTitle: "Backend & Cloud Engineer",
      companyName: "FinTech Labs",
      rawDescription: `Backend & Cloud Engineer at FinTech Labs
Required Skills:
- Java, PostgreSQL, Docker, Kubernetes, AWS
- Terraform infrastructure automation and GraphQL APIs
Eligibility:
- B.Tech / B.E. in Computer Science; 0-2 years experience`
    });

    expect(result.jdComparison).toBeDefined();
    expect(result.jdComparison?.jdTitle).toBe("Backend & Cloud Engineer");
    expect(result.jdComparison?.overallJdMatchScore).toBeGreaterThan(40);
    expect(result.jdComparison?.matchingSkills.length).toBeGreaterThan(0);
    expect(result.jdComparison?.relevantProjectsAndExperience.length).toBeGreaterThan(0);
    expect(result.jdComparison?.suitabilityNote).toMatch(/guarantees ATS shortlisting/i);
  });

  it("serializes a built CandidateProfile into clean testable resume text", () => {
    const profile: CandidateProfile = {
      id: "cand-test",
      fullName: "Neha Kulkarni",
      email: "neha@example.edu",
      location: "Pune, India",
      summaryHeadline: "Final-year CS student specializing in cloud APIs.",
      preferredRoles: ["Backend Engineer"],
      education: [
        {
          id: "edu-1",
          institution: "COEP Pune",
          degree: "B.Tech",
          fieldOfStudy: "Computer Science",
          startYear: 2022,
          endYear: "2026",
          gradeOrCgpa: "8.7 CGPA",
          current: false
        }
      ],
      skills: [
        {
          id: "s1",
          category: "COD",
          skillName: "Python",
          proficiencyLevel: 8,
          bloomLevel: "EV"
        }
      ],
      projects: [
        {
          id: "p1",
          projectName: "LogStream",
          description: "High-throughput log ingestion pipeline.",
          technologiesUsed: ["Python", "Docker", "PostgreSQL"]
        }
      ],
      hackathons: [],
      internships: [],
      certifications: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const text = profileToResumeText(profile);
    expect(text).toContain("Neha Kulkarni");
    expect(text).toContain("COEP Pune");
    expect(text).toContain("LogStream");
    expect(text).toContain("Python");
  });
});
