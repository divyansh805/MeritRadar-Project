import { describe, it, expect } from "vitest";
import {
  extractResumeFromText,
  extractJdSkillsFromText,
  evaluateActiveJdAssessment,
  BLANK_CANDIDATE_PROFILE
} from "@/src/lib/candidateApi";
import { mergeResumeDraftIntoCandidate } from "@/src/context/CandidateContext";

describe("Resume Extraction & Workflow Integrity", () => {
  it("extracts education, projects, experience, hackathons, and certifications accurately without fabricating JSSATEN", () => {
    const sampleResume = `Priya Nair
priya.nair@stanford-alumni.org | +1 415 555 0199
GitHub: https://github.com/priyanair | LinkedIn: https://linkedin.com/in/priyanair

SUMMARY:
Backend engineer focused on distributed storage and Kubernetes microservices.

EDUCATION:
University of California, Berkeley
Bachelor of Science in Computer Science (2020 - 2024) | GPA: 3.85

SKILLS:
Java, Python, PostgreSQL, Docker, Kubernetes, AWS, System Design, Agile

EXPERIENCE:
Backend Software Intern @ Stripe (Summer 2023)
- Built high-throughput ledger reconciliation pipelines in Java and PostgreSQL.

PROJECTS:
- QueryMesh: Distributed SQL router built with Go, Docker, and Redis.

HACKATHONS:
- CalHacks 2023 Winner: Best Infrastructure Project

CERTIFICATIONS:
- AWS Certified Solutions Architect Associate (Amazon Web Services, 2024)`;

    const parsed = extractResumeFromText(sampleResume);

    expect(parsed.candidateName).toBe("Priya Nair");
    expect(parsed.email).toBe("priya.nair@stanford-alumni.org");
    expect(parsed.education.length).toBeGreaterThan(0);
    expect(parsed.education[0].institution).not.toContain("JSSATEN");
    expect(parsed.education.some((e) => e.institution.includes("Berkeley") || e.degree.includes("Bachelor"))).toBe(true);
    expect(parsed.internships.length).toBeGreaterThan(0);
    expect(parsed.projects.length).toBeGreaterThan(0);
    expect(parsed.certifications.length).toBeGreaterThan(0);
    expect(parsed.hackathons.length).toBeGreaterThan(0);
    expect(parsed.skills.some((s) => s.skillName.toLowerCase().includes("docker"))).toBe(true);
  });

  it("merges parsed resume cleanly into guest profile and evaluates against analysed JD", () => {
    const jdText = `Company: CloudScale Systems
Role: Backend Cloud Engineer
Required Skills: Java, PostgreSQL, Docker, Kubernetes, REST APIs, Communication`;
    const activeJd = extractJdSkillsFromText(jdText);

    const parsedResume = extractResumeFromText(`Rohan Verma
rohan@example.com
EDUCATION:
National Institute of Technology
B.Tech in Information Technology (2021 - 2025)
SKILLS:
Java, PostgreSQL, Docker, Communication
PROJECTS:
- FleetAPI: Built Java microservices with PostgreSQL and Docker.`);

    const profile = mergeResumeDraftIntoCandidate(BLANK_CANDIDATE_PROFILE, parsedResume, true);
    expect(profile.fullName).toBe("Rohan Verma");
    expect(profile.skills.length).toBeGreaterThan(0);

    const check = evaluateActiveJdAssessment(profile, activeJd);
    expect(check.companyName).toBe("CloudScale Systems");
    expect(check.overallReadinessScore).toBeGreaterThan(0);
  });
});
