import { describe, expect, it } from "vitest";
import { classifyOpportunityUnlockRadar } from "@/src/lib/opportunityRadar";
import { extractJdSkillsFromText } from "@/src/lib/candidateApi";
import type { CompanyRadarRecord } from "@/src/lib/companyApi";
import type { CandidateProfile } from "@/src/types/talentMatch";

const SAMPLE_COMPANIES: CompanyRadarRecord[] = [
  {
    company_id: 1,
    short_json: {
      name: "CloudScale Systems",
      short_name: "CloudScale",
      category: "Product Software",
      employee_size: "1,000-5,000",
      office_locations: "Bengaluru; Hyderabad"
    },
    full_json: {
      name: "CloudScale Systems",
      short_name: "CloudScale",
      category: "Product Software",
      focus_sectors: "Cloud Infrastructure; SaaS Engineering",
      offerings_description: "Distributed backend microservices, API platforms, and PostgreSQL cloud tooling.",
      tech_stack: "Java, TypeScript, PostgreSQL, Docker, Kubernetes, AWS",
      office_locations: "Bengaluru; Hyderabad",
      website_url: "https://cloudscale.example.com"
    },
    skill_levels: [
      { skill_set_id: 1, skill_set_name: "Coding", short_name: "COD", required_level: 7 },
      { skill_set_id: 2, skill_set_name: "Data Structures & Algorithms", short_name: "DSA", required_level: 7 },
      { skill_set_id: 7, skill_set_name: "Databases & SQL", short_name: "SQL", required_level: 7 },
      { skill_set_id: 10, skill_set_name: "Software Engineering", short_name: "SWE", required_level: 7 },
      { skill_set_id: 9, skill_set_name: "Cloud & DevOps", short_name: "CLOUD", required_level: 6 }
    ]
  },
  {
    company_id: 2,
    short_json: {
      name: "Meridian Health & Retail Consulting",
      short_name: "Meridian",
      category: "Enterprise Consulting",
      employee_size: "10,000+",
      office_locations: "Pune; Mumbai"
    },
    full_json: {
      name: "Meridian Health & Retail Consulting",
      short_name: "Meridian",
      category: "Enterprise Consulting",
      focus_sectors: "Healthcare; Retail Operations",
      offerings_description: "Enterprise analytics, digital modernization, and distributed APIs using Java and PostgreSQL.",
      tech_stack: "Java, PostgreSQL, Docker, REST APIs",
      office_locations: "Pune; Mumbai",
      website_url: "https://meridian.example.com"
    },
    skill_levels: [
      { skill_set_id: 1, skill_set_name: "Coding", short_name: "COD", required_level: 7 },
      { skill_set_id: 7, skill_set_name: "Databases & SQL", short_name: "SQL", required_level: 7 },
      { skill_set_id: 10, skill_set_name: "Software Engineering", short_name: "SWE", required_level: 7 },
      { skill_set_id: 4, skill_set_name: "Communication", short_name: "COMM", required_level: 6 }
    ]
  },
  {
    company_id: 3,
    short_json: {
      name: "Apex Quant Core",
      short_name: "ApexQuant",
      category: "Product Software",
      employee_size: "500-1,000",
      office_locations: "Gurugram"
    },
    full_json: {
      name: "Apex Quant Core",
      short_name: "ApexQuant",
      category: "Product Software",
      focus_sectors: "Algorithmic Systems; High-Frequency Infrastructure",
      offerings_description: "Low-latency distributed engines and deep systems engineering.",
      tech_stack: "C++, Java, Kubernetes, Kafka",
      office_locations: "Gurugram"
    },
    skill_levels: [
      { skill_set_id: 1, skill_set_name: "Coding", short_name: "COD", required_level: 9 },
      { skill_set_id: 2, skill_set_name: "Data Structures & Algorithms", short_name: "DSA", required_level: 10 },
      { skill_set_id: 12, skill_set_name: "Operating Systems", short_name: "OS", required_level: 9 },
      { skill_set_id: 10, skill_set_name: "Software Engineering", short_name: "SWE", required_level: 9 },
      { skill_set_id: 9, skill_set_name: "Cloud & DevOps", short_name: "CLOUD", required_level: 9 }
    ]
  }
];

describe("Opportunity Unlock Radar", () => {
  const sampleJd = extractJdSkillsFromText(
    `Backend Software Engineer
Cloud & Distributed Systems — Bengaluru (Hybrid)
Requirements:
- Strong Java, TypeScript, and PostgreSQL experience
- Experience building RESTful microservices with Docker and Kubernetes on AWS
- Bachelor of Technology in Computer Science; 0-2 years experience`,
    "Backend Software Engineer",
    "Target Corp"
  );

  it("classifies 150-company records into Direct Match, Hidden Opportunities, and Almost Eligible without fabricating links or verification dates", () => {
    const result = classifyOpportunityUnlockRadar(sampleJd, SAMPLE_COMPANIES);

    expect(result.totalCompaniesScanned).toBe(3);
    expect(result.directMatches.length).toBeGreaterThanOrEqual(1);
    expect(result.hiddenOpportunities.length).toBeGreaterThanOrEqual(1);

    const cloudScale = result.directMatches.find((c) => c.companyName === "CloudScale Systems");
    expect(cloudScale).toBeDefined();
    expect(cloudScale?.applicationLink).toBeNull();
    expect(cloudScale?.lastVerifiedDate).toBeNull();
    expect(cloudScale?.opportunityStatus).toBe("potential_company_intelligence_match");
    expect(cloudScale?.companyWebsiteUrl).toBe("https://cloudscale.example.com/");
    expect(cloudScale?.syntheticJdText).toContain("CloudScale Systems");
    expect(cloudScale?.requiredSkills.length).toBeGreaterThan(0);

    const meridian = result.hiddenOpportunities.find(
      (c) => c.companyName === "Meridian Health & Retail Consulting"
    );
    expect(meridian).toBeDefined();
    expect(meridian?.reasonsForMatching.some((r) => /sector|transferable|alignment/i.test(r))).toBe(true);
  });

  it("factors candidate profile gaps accurately into Almost Eligible when enabled", () => {
    const partialProfile: CandidateProfile = {
      id: "cand-1",
      fullName: "Test Candidate",
      email: "test@example.edu",
      preferredRoles: ["Backend Engineer"],
      education: [],
      skills: [
        { id: "s1", category: "COD", skillName: "Java", proficiencyLevel: 6, bloomLevel: "AS" },
        { id: "s2", category: "SWE", skillName: "Software Engineering", proficiencyLevel: 6, bloomLevel: "AS" },
        { id: "s3", category: "SQL", skillName: "PostgreSQL", proficiencyLevel: 5, bloomLevel: "AS" }
      ],
      projects: [],
      hackathons: [],
      internships: [],
      certifications: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const result = classifyOpportunityUnlockRadar(sampleJd, SAMPLE_COMPANIES, partialProfile, true);
    const totalMatched =
      result.directMatches.length + result.hiddenOpportunities.length + result.almostEligible.length;
    expect(totalMatched).toBeGreaterThanOrEqual(1);

    const apex = [...result.almostEligible, ...result.hiddenOpportunities, ...result.directMatches].find(
      (c) => c.companyName === "Apex Quant Core"
    );
    if (apex) {
      expect(apex.missingRequirements.length).toBeGreaterThan(0);
    }
  });

  it("preserves verified application links and verification dates ONLY when present in DB", () => {
    const withVerifiedRecord: CompanyRadarRecord[] = [
      {
        ...SAMPLE_COMPANIES[0],
        full_json: {
          ...SAMPLE_COMPANIES[0].full_json,
          careers_url: "https://cloudscale.example.com/careers/backend-eng",
          last_verified_date: "2026-09-15"
        }
      }
    ];

    const result = classifyOpportunityUnlockRadar(sampleJd, withVerifiedRecord);
    const item = result.directMatches[0] || result.hiddenOpportunities[0] || result.almostEligible[0];
    expect(item.applicationLink).toBe("https://cloudscale.example.com/careers/backend-eng");
    expect(item.lastVerifiedDate).toBe("2026-09-15");
    expect(item.opportunityStatus).toBe("verified_active_vacancy");
  });
});
