import { describe, it, expect } from "vitest";
import * as pdfjsLib from "pdfjs-dist";
import { extractTextFromPdf, MAX_RESUME_FILE_SIZE } from "@/src/lib/pdfExtractor";
import { mergeResumeDraftIntoCandidate } from "@/src/context/CandidateContext";
import { BLANK_CANDIDATE_PROFILE } from "@/src/lib/candidateApi";
import { CandidateProfile, ResumeParseResult } from "@/src/types/talentMatch";

describe("PDF Extractor & Resume Ingestion Tests", () => {
  it("loads pdfjs-dist getDocument function", () => {
    expect(pdfjsLib.getDocument).toBeDefined();
    expect(typeof pdfjsLib.getDocument).toBe("function");
  });

  it("rejects empty buffer (0 bytes)", async () => {
    const emptyBuffer = new ArrayBuffer(0);
    await expect(extractTextFromPdf(emptyBuffer)).rejects.toThrow(
      "The uploaded PDF file is empty (0 bytes)."
    );
  });

  it("rejects files exceeding 10MB limit", async () => {
    // Construct a buffer exceeding 10MB
    const oversizedBuffer = new ArrayBuffer(MAX_RESUME_FILE_SIZE + 1024);
    await expect(extractTextFromPdf(oversizedBuffer)).rejects.toThrow(
      "PDF file exceeds the maximum 10MB limit"
    );
  });

  it("handles corrupted or invalid PDF data with clear error message", async () => {
    // Random non-PDF bytes
    const corruptData = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).buffer;
    await expect(extractTextFromPdf(corruptData)).rejects.toThrow();
  });
});

describe("Resume Draft Merge & Data Integrity Tests", () => {
  const initialProfile: CandidateProfile = {
    ...BLANK_CANDIDATE_PROFILE,
    id: "cand-test-1",
    fullName: "Aarav Sharma",
    email: "aarav.sharma@jssaten.ac.in",
    phone: "+91 98765 43210",
    githubUrl: "https://github.com/aaravsharma-dev",
    linkedinUrl: "https://linkedin.com/in/aarav-sharma-cs",
    summaryHeadline: "Pre-Final Year CSE @ JSSATEN | SIH '24 Finalist",
    skills: [
      {
        id: "sk-1",
        category: "COD",
        skillName: "Java & Modern Python",
        proficiencyLevel: 8,
        bloomLevel: "EV",
        yearsOfExp: 3,
        evidence: "Solved 450+ problems on LeetCode/CodeChef"
      },
      {
        id: "sk-2",
        category: "SQL",
        skillName: "PostgreSQL & Query Optimization",
        proficiencyLevel: 7,
        bloomLevel: "EV",
        yearsOfExp: 2,
        evidence: "Schema normalization, indexing strategy"
      }
    ],
    education: [
      {
        id: "edu-1",
        institution: "JSS Academy of Technical Education, Noida",
        degree: "Bachelor of Technology",
        fieldOfStudy: "Computer Science",
        startYear: 2022,
        endYear: 2026,
        current: true
      }
    ]
  };

  it("preserves candidate contact details when resume has no new info or empty values", () => {
    const emptyDraft: ResumeParseResult = {
      candidateName: "Candidate Name", // Default fallback placeholder from parser
      email: "",
      phone: "",
      links: {},
      summary: "",
      education: [],
      skills: [],
      projects: [],
      internships: [],
      hackathons: [],
      certifications: [],
      rawTextSnippet: "Snippet",
      parsedAt: new Date().toISOString()
    };

    const merged = mergeResumeDraftIntoCandidate(initialProfile, emptyDraft, true);

    expect(merged.fullName).toBe("Aarav Sharma");
    expect(merged.email).toBe("aarav.sharma@jssaten.ac.in");
    expect(merged.phone).toBe("+91 98765 43210");
    expect(merged.githubUrl).toBe("https://github.com/aaravsharma-dev");
    expect(merged.linkedinUrl).toBe("https://linkedin.com/in/aarav-sharma-cs");
    expect(merged.summaryHeadline).toBe("Pre-Final Year CSE @ JSSATEN | SIH '24 Finalist");
    expect(merged.skills).toHaveLength(2);
  });

  it("updates candidate name only if real non-default name is extracted", () => {
    const draftWithName: ResumeParseResult = {
      candidateName: "Aarav S. Sharma",
      email: "new.aarav@jssaten.ac.in",
      phone: "+91 99999 11111",
      links: { github: "https://github.com/aarav-updated" },
      summary: "Updated software engineering candidate.",
      education: [],
      skills: [],
      projects: [],
      internships: [],
      hackathons: [],
      certifications: [],
      rawTextSnippet: "Text",
      parsedAt: new Date().toISOString()
    };

    const merged = mergeResumeDraftIntoCandidate(initialProfile, draftWithName, true);

    expect(merged.fullName).toBe("Aarav S. Sharma");
    expect(merged.email).toBe("new.aarav@jssaten.ac.in");
    expect(merged.phone).toBe("+91 99999 11111");
    expect(merged.githubUrl).toBe("https://github.com/aarav-updated");
  });

  it("deduplicates skills and merges new distinct skills seamlessly", () => {
    const draftWithSkills: ResumeParseResult = {
      candidateName: "Aarav Sharma",
      email: "aarav.sharma@jssaten.ac.in",
      phone: "+91 98765 43210",
      links: {},
      summary: "Summary",
      education: [],
      projects: [],
      internships: [],
      hackathons: [],
      certifications: [],
      rawTextSnippet: "Text",
      parsedAt: new Date().toISOString(),
      skills: [
        // Duplicate skill (Java / Python in COD)
        {
          id: "parsed-sk-cod",
          category: "COD",
          skillName: "Java & Modern Python",
          proficiencyLevel: 7,
          bloomLevel: "EV"
        },
        // Duplicate skill (PostgreSQL in SQL)
        {
          id: "parsed-sk-sql",
          category: "SQL",
          skillName: "PostgreSQL & Query Optimization",
          proficiencyLevel: 6,
          bloomLevel: "AS"
        },
        // New skill (Docker / AWS in CLOUD)
        {
          id: "parsed-sk-cloud",
          category: "CLOUD",
          skillName: "Cloud & DevOps (aws, docker)",
          proficiencyLevel: 7,
          bloomLevel: "EV"
        }
      ]
    };

    const merged = mergeResumeDraftIntoCandidate(initialProfile, draftWithSkills, true);

    // Initial had 2 skills. The draft has 2 duplicates and 1 new skill.
    // Total should be 3 skills.
    expect(merged.skills).toHaveLength(3);
    const cloudSkill = merged.skills.find((s) => s.category === "CLOUD");
    expect(cloudSkill).toBeDefined();
    expect(cloudSkill?.skillName).toContain("Cloud & DevOps");

    // Existing skills should preserve their original proficiency level (8)
    const existingJava = merged.skills.find((s) => s.category === "COD");
    expect(existingJava?.proficiencyLevel).toBe(8);
  });

  it("deduplicates education without adding duplicate institution/degree pairs", () => {
    const draftWithEdu: ResumeParseResult = {
      candidateName: "Aarav Sharma",
      email: "aarav.sharma@jssaten.ac.in",
      phone: "+91 98765 43210",
      links: {},
      summary: "Summary",
      skills: [],
      projects: [],
      internships: [],
      hackathons: [],
      certifications: [],
      rawTextSnippet: "Text",
      parsedAt: new Date().toISOString(),
      education: [
        // Duplicate entry
        {
          id: "parsed-edu-dup",
          institution: "JSS Academy of Technical Education, Noida",
          degree: "Bachelor of Technology",
          fieldOfStudy: "Computer Science",
          startYear: 2022,
          endYear: 2026,
          current: true
        },
        // New entry
        {
          id: "parsed-edu-new",
          institution: "Delhi Public School, Noida",
          degree: "High School Diploma",
          fieldOfStudy: "PCM Science",
          startYear: 2020,
          endYear: 2022,
          current: false
        }
      ]
    };

    const merged = mergeResumeDraftIntoCandidate(initialProfile, draftWithEdu, true);
    // Initial had 1 edu. 1 duplicate + 1 new = 2 total
    expect(merged.education).toHaveLength(2);
  });
});
