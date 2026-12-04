import { describe, it, expect } from "vitest";
import { SEED_COMPANIES } from "../data/seedCompanies";
import { SKILL_TOPICS_ROADMAP } from "../data/skillTopics";
import { buildIntelligenceSections } from "../data/intelligenceData";
import {
  normalizeCompanySummary,
  normalizeCompanyProfile,
  normalizeDashboardSkills,
  buildCompanyJsonFromRow,
  mergeShortJsonWithCompanyRow
} from "../lib/companyData";
import { isSupabaseConfigured, normalizeSupabaseUrl } from "../lib/supabaseClient";

describe("MeritRadar Company Intelligence Smoke Tests", () => {
  it("loads the seed company dataset with Accenture successfully", () => {
    expect(SEED_COMPANIES).toBeDefined();
    expect(SEED_COMPANIES.length).toBeGreaterThanOrEqual(1);

    const accenture = SEED_COMPANIES[0];
    expect(accenture.short_json.name).toBe("Accenture plc");
    expect(accenture.short_json.company_type).toBe("Dream");
    expect(accenture.short_json.headquarters_address).toBe("Dublin, Ireland");
  });

  it("normalizes company summary and profile properly", () => {
    const seed = SEED_COMPANIES[0];
    const summary = normalizeCompanySummary(seed.short_json, seed.company_id);
    expect(summary.name).toBe("Accenture plc");
    expect(summary.short_name).toBe("Accenture");

    const profile = normalizeCompanyProfile(seed.full_json, seed.short_json);
    expect(profile.name).toBe("Accenture plc");
    expect(profile.ceo_name).toBe("Julie Sweet");
    // Verify strict constraint: NO CTC or stipend fields allowed
    expect((profile as any).ctc).toBeUndefined();
    expect((profile as any).stipend).toBeUndefined();
    expect((profile as any).selection_ratio).toBeUndefined();
  });

  it("normalizes 12 skills with accurate Bloom and Criticality mappings", () => {
    const seed = SEED_COMPANIES[0];
    const skills = normalizeDashboardSkills(seed.skill_levels);
    expect(skills.length).toBe(12);

    const dsa = skills.find(s => s.skill_set_name.includes("Data Structures"));
    expect(dsa).toBeDefined();
    expect(dsa?.required_level).toBe(8);
    expect(dsa?.bloom_level).toBe("EV");
    expect(dsa?.criticality).toBe("Critical");
  });

  it("has 10-level roadmaps for all 12 skills", () => {
    const skillIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    skillIds.forEach(id => {
      const roadmap = SKILL_TOPICS_ROADMAP[id];
      expect(roadmap).toBeDefined();
      expect(roadmap.levels.length).toBe(10);
      roadmap.levels.forEach(lvl => {
        expect(lvl.topic.length).toBeLessThanOrEqual(95);
        expect(lvl.topic.length).toBeGreaterThan(5);
      });
    });
  });

  it("generates exactly 22 intelligence sections in correct sequential order", () => {
    const seed = SEED_COMPANIES[0];
    const profile = normalizeCompanyProfile(seed.full_json, seed.short_json);
    const sections = buildIntelligenceSections(profile);

    expect(sections.length).toBe(22);
    expect(sections[0].title).toBe("Company Identity");
    expect(sections[1].title).toBe("Overview & Vision");
    expect(sections[2].title).toBe("Leadership");
    expect(sections[3].title).toBe("Funding & Financials");
    expect(sections[4].title).toBe("Global Presence");
    expect(sections[5].title).toBe("Products & Services");
    expect(sections[6].title).toBe("Technology Stack");
    expect(sections[7].title).toBe("Partnerships & Ecosystem");
    expect(sections[8].title).toBe("Competitive Landscape");
    expect(sections[9].title).toBe("Market Opportunity");
    expect(sections[10].title).toBe("Core Value Proposition & ESG");
    expect(sections[11].title).toBe("Culture & Work Life");
    expect(sections[12].title).toBe("Recent News & Milestones");
    expect(sections[13].title).toBe("Sales & Customer Metrics");
    expect(sections[14].title).toBe("Risk & Compliance");
    expect(sections[15].title).toBe("Work Location & Commute");
    expect(sections[16].title).toBe("Safety & Wellbeing");
    expect(sections[17].title).toBe("Career Growth & Learning");
    expect(sections[18].title).toBe("Brand & Reputation");
    expect(sections[19].title).toBe("Compensation & Benefits");
    expect(sections[20].title).toBe("Digital Presence & Ratings");
    expect(sections[21].title).toBe("Contact Information");
  });

  it("handles Supabase client environment state and URL normalization gracefully", () => {
    expect(typeof isSupabaseConfigured).toBe("boolean");
    expect(normalizeSupabaseUrl("jvxahjkvefekkvzhjfay")).toBe("https://jvxahjkvefekkvzhjfay.supabase.co");
    expect(normalizeSupabaseUrl("postgresql://postgres:[YOUR-PASSWORD]@db.jvxahjkvefekkvzhjfay.supabase.co:5432/postgres")).toBe("https://jvxahjkvefekkvzhjfay.supabase.co");
    expect(normalizeSupabaseUrl("")).toBeNull();
    expect(normalizeSupabaseUrl(undefined)).toBeNull();
  });

  it("parses string incorporation_year and never falls back to Accenture attributes for new companies", () => {
    const built = buildCompanyJsonFromRow({
      company_id: 117,
      name: "Zoho Corporation",
      short_name: "Zoho",
      category: "Product SaaS / Enterprise Software",
      incorporation_year: "1996",
      headquarters_address: "Chennai, Tamil Nadu, India",
      employee_size: null,
      website_url: "https://www.zoho.com"
    });

    const summary = normalizeCompanySummary(built.short_json, 117);
    expect(summary.id).toBe(117);
    expect(summary.name).toBe("Zoho Corporation");
    expect(summary.incorporation_year).toBe(1996);
    expect(summary.headquarters_address).toBe("Chennai, Tamil Nadu, India");
    expect(summary.website_url).toBe("https://www.zoho.com");
    expect(summary.employee_size).toBe("");
    expect(summary.yoy_growth_rate).toBe("");

    const emptySummary = normalizeCompanySummary({}, 148);
    expect(emptySummary.name).toBe("Company #148");
    expect(emptySummary.incorporation_year).toBeNull();
    expect(emptySummary.website_url).toBe("");
    expect(emptySummary.headquarters_address).toBe("");

    const merged = mergeShortJsonWithCompanyRow(
      { company_id: 1, name: "Accenture plc", employee_size: "740,000 employees" },
      { company_id: 1, website_url: "https://www.accenture.com", headquarters_address: "Dublin, Ireland" },
      1
    );
    expect(merged.employee_size).toBe("740,000 employees");
    expect(merged.website_url).toBe("https://www.accenture.com");
    expect(merged.headquarters_address).toBe("Dublin, Ireland");
  });
});

describe("MeritRadar Career Intelligence Modules Smoke Tests", () => {
  it("exports all 12 canonical RADIX categories plus OTHER", async () => {
    const { RADIX_CATEGORIES, getRadixCategoryMeta } = await import("../types/talentMatch");
    expect(RADIX_CATEGORIES.length).toBe(13);
    const codes = RADIX_CATEGORIES.map(c => c.code);
    expect(codes).toContain("COD");
    expect(codes).toContain("DSA");
    expect(codes).toContain("OOD");
    expect(codes).toContain("APTI");
    expect(codes).toContain("COMM");
    expect(codes).toContain("AI");
    expect(codes).toContain("CLOUD");
    expect(codes).toContain("SQL");
    expect(codes).toContain("SWE");
    expect(codes).toContain("SYSD");
    expect(codes).toContain("NETW");
    expect(codes).toContain("OS");
    expect(codes).toContain("OTHER");

    expect(getRadixCategoryMeta("DSA").id).toBe(2);
    expect(getRadixCategoryMeta("CLOUD").id).toBe(9);
  });

  it("maps integer levels 1-10 to Bloom taxonomy correctly", async () => {
    const { levelToBloomTaxonomy } = await import("../types/talentMatch");
    expect(levelToBloomTaxonomy(1).code).toBe("CU");
    expect(levelToBloomTaxonomy(2).code).toBe("CU");
    expect(levelToBloomTaxonomy(3).code).toBe("AP");
    expect(levelToBloomTaxonomy(4).code).toBe("AP");
    expect(levelToBloomTaxonomy(5).code).toBe("AS");
    expect(levelToBloomTaxonomy(6).code).toBe("AS");
    expect(levelToBloomTaxonomy(7).code).toBe("EV");
    expect(levelToBloomTaxonomy(8).code).toBe("EV");
    expect(levelToBloomTaxonomy(9).code).toBe("CR");
    expect(levelToBloomTaxonomy(10).code).toBe("CR");
  });

  it("verifies sample candidate profile conforms to constraints (no CTC/stipend)", async () => {
    const { SAMPLE_CANDIDATE_PROFILE } = await import("../lib/candidateApi");
    expect(SAMPLE_CANDIDATE_PROFILE.fullName).toBe("Aarav Sharma");
    expect(SAMPLE_CANDIDATE_PROFILE.skills.length).toBeGreaterThanOrEqual(10);
    expect(SAMPLE_CANDIDATE_PROFILE.education.length).toBeGreaterThanOrEqual(1);

    expect((SAMPLE_CANDIDATE_PROFILE as any).ctc).toBeUndefined();
    expect((SAMPLE_CANDIDATE_PROFILE as any).stipend).toBeUndefined();
    expect((SAMPLE_CANDIDATE_PROFILE as any).selection_ratio).toBeUndefined();
  });

  it("executes Role 4 Talent Check scoring and generates gap roadmaps", async () => {
    const { evaluateTalentCheck, SAMPLE_CANDIDATE_PROFILE } = await import("../lib/candidateApi");
    const seed = SEED_COMPANIES[0];
    const companySkills = normalizeDashboardSkills(seed.skill_levels);

    const result = evaluateTalentCheck(SAMPLE_CANDIDATE_PROFILE, 1, "Accenture plc", companySkills);
    expect(result.overallReadinessScore).toBeGreaterThanOrEqual(50);
    expect(result.overallReadinessScore).toBeLessThanOrEqual(100);
    expect(["Ready for Interview", "Moderate Match", "Upskilling Needed"]).toContain(result.readinessTier);
    expect(result.strengths.length + result.gaps.length).toBe(12);

    // If any gap exists, verify recommended topics were extracted from SKILL_TOPICS_ROADMAP
    if (result.gaps.length > 0) {
      const gap = result.gaps[0];
      expect(gap.gap).toBeGreaterThan(0);
      expect(Array.isArray(gap.recommendedTopics)).toBe(true);
    }
  });

  it("executes Role 5 Skill Matching and identifies matched, missing and surplus skills", async () => {
    const { evaluateSkillMatching, SAMPLE_CANDIDATE_PROFILE, SAMPLE_JOB_DESCRIPTIONS } = await import("../lib/candidateApi");
    const jd = SAMPLE_JOB_DESCRIPTIONS[0];

    const matchResult = evaluateSkillMatching(SAMPLE_CANDIDATE_PROFILE, jd);
    expect(matchResult.overallMatchPercentage).toBeGreaterThanOrEqual(0);
    expect(matchResult.overallMatchPercentage).toBeLessThanOrEqual(100);
    expect(matchResult.matchedSkills.length).toBe(jd.skills.length);
    expect(Array.isArray(matchResult.missingSkills)).toBe(true);
    expect(Array.isArray(matchResult.surplusSkills)).toBe(true);
    expect(matchResult.recommendations.length).toBeGreaterThan(0);
  });

  it("extracts structured skills from resume text (Role 2 Ingestion)", async () => {
    const { extractResumeFromText } = await import("../lib/candidateApi");
    const resumeSnippet = `Rohan Verma
rohan.verma@gmail.com | 9876543210
Education: B.Tech Computer Science
Skills: Java, Python, Data Structures, Algorithms, Docker, AWS, PostgreSQL, Linux, Git, System Design`;

    const parsed = extractResumeFromText(resumeSnippet);
    expect(parsed.candidateName).toBe("Rohan Verma");
    expect(parsed.email).toBe("rohan.verma@gmail.com");
    expect(parsed.skills.length).toBeGreaterThanOrEqual(5);

    const categoriesFound = parsed.skills.map(s => s.category);
    expect(categoriesFound).toContain("COD");
    expect(categoriesFound).toContain("DSA");
    expect(categoriesFound).toContain("CLOUD");
    expect(categoriesFound).toContain("SQL");
  });

  it("extracts structured competencies from JD text (Role 1 JD Analytics)", async () => {
    const { extractJdSkillsFromText } = await import("../lib/candidateApi");
    const jdSnippet = `Backend Software Engineer
Target: Cloud applications
Requirements:
- Deep expertise in Data Structures, Algorithms and dynamic programming.
- Hands on microservices in Java / Python with Docker and Kubernetes on AWS.
- Strong knowledge of PostgreSQL databases, SQL query indexing, and caching with Redis.`;

    const result = extractJdSkillsFromText(jdSnippet, "Backend Engineer", "TechCorp");
    expect(result.skills.length).toBeGreaterThanOrEqual(3);
    const catList = result.skills.map(s => s.category);
    expect(catList).toContain("DSA");
    expect(catList).toContain("CLOUD");
    expect(catList).toContain("SQL");
  });
});

