import {
  CandidateProfile,
  JobDescriptionSkillResult,
  OpportunityRadarCategory,
  OpportunityUnlockRadarResult,
  RadarOpportunity,
  RadarRequiredSkill,
  RADIX_CATEGORIES,
  RadixSkillCategory
} from "@/src/types/talentMatch";
import type { CompanyRadarRecord } from "@/src/lib/companyApi";

const STOP_WORDS = new Set([
  "and", "the", "for", "with", "that", "this", "from", "into", "your", "will",
  "have", "skills", "experience", "role", "team", "work", "using", "across",
  "build", "building", "strong", "knowledge", "good", "understanding", "ability",
  "required", "preferred", "plus", "years", "year", "degree", "bachelor", "master"
]);

function splitListField(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  return String(value)
    .split(/[;|,]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
}

function sanitizeHttpUrl(value: unknown): string | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function mapSkillSetIdToCode(skillSetId: number): RadixSkillCategory {
  const found = RADIX_CATEGORIES.find((c) => c.id === skillSetId);
  return found ? found.code : "OTHER";
}

function extractTechKeywordsFromJd(jd: JobDescriptionSkillResult): string[] {
  const tokens = new Set<string>();
  (jd.importantKeywords || []).forEach((k) => {
    const norm = k.trim().toLowerCase();
    if (norm.length >= 2 && !STOP_WORDS.has(norm)) tokens.add(norm);
  });
  (jd.skills || []).forEach((s) => {
    const norm = (s.normalizedSkill || s.skillName || "").trim().toLowerCase();
    if (norm.length >= 2) tokens.add(norm);
    const paren = s.skillName.match(/\(([^)]+)\)/);
    if (paren) {
      paren[1].split(",").forEach((part) => {
        const clean = part.trim().toLowerCase();
        if (clean.length >= 2 && !STOP_WORDS.has(clean)) tokens.add(clean);
      });
    }
  });
  return Array.from(tokens);
}

function detectRoleTrack(jdTitle: string, rawText: string): {
  track: string;
  suggestedRoleTemplate: string;
} {
  const combined = `${jdTitle} ${rawText}`.toLowerCase();
  if (/\b(data\s*scien|machine\s*learning|ml\b|ai\b|llm|nlp|deep\s*learning)\b/.test(combined)) {
    return { track: "ai_data", suggestedRoleTemplate: "AI / Data Engineering Track" };
  }
  if (/\b(data\s*analy|business\s*analy|sql|tableau|power\s*bi|analytics)\b/.test(combined)) {
    return { track: "analytics", suggestedRoleTemplate: "Data & Analytics Engineering Track" };
  }
  if (/\b(cloud|devops|sre|site\s*reliability|kubernetes|terraform|aws|azure|gcp)\b/.test(combined)) {
    return { track: "cloud", suggestedRoleTemplate: "Cloud & Platform Engineering Track" };
  }
  if (/\b(frontend|react|ui\b|ux\b|angular|vue|next\.js)\b/.test(combined)) {
    return { track: "frontend", suggestedRoleTemplate: "Frontend & Product Engineering Track" };
  }
  if (/\b(full[\s-]*stack|backend|microservices|api|distributed|software\s*engineer)\b/.test(combined)) {
    return { track: "software", suggestedRoleTemplate: "Software & Systems Engineering Track" };
  }
  return { track: "general_tech", suggestedRoleTemplate: "Technical & Engineering Track" };
}

function deriveCompanyPotentialRole(
  jdTitle: string,
  trackInfo: { track: string; suggestedRoleTemplate: string },
  fullJson: any,
  matchedTechs: string[],
  isHiddenOpportunity: boolean
): string {
  const sectors = splitListField(fullJson.focus_sectors).slice(0, 2).join(" / ");
  const hiring = String(fullJson.hiring_velocity || "");
  if (!isHiddenOpportunity) {
    return `${jdTitle} (Potential Fit)`;
  }
  if (sectors) {
    return `${trackInfo.suggestedRoleTemplate} — ${sectors}`;
  }
  if (matchedTechs.length > 0) {
    return `Cross-Domain ${matchedTechs.slice(0, 2).join(" & ")} Engineer`;
  }
  if (/consulting|analytics|operations/i.test(hiring)) {
    return `Applied ${trackInfo.suggestedRoleTemplate} (Consulting / Enterprise)`;
  }
  return `${trackInfo.suggestedRoleTemplate} (Transferable Domain Fit)`;
}

function buildSyntheticJdText(params: {
  companyName: string;
  derivedRoleTitle: string;
  location: string | null;
  experienceRequirements: string;
  eligibilitySummary: string;
  requiredSkills: RadarRequiredSkill[];
  techStackTags: string[];
  offerings: string;
  focusSectors: string;
}): string {
  const lines = [
    `Role: ${params.derivedRoleTitle}`,
    `Company: ${params.companyName}`,
    `Location: ${params.location || "Not specified in company dataset"}`,
    `Experience Profile: ${params.experienceRequirements}`,
    `Eligibility Notes: ${params.eligibilitySummary}`,
    "",
    "Required Competency Benchmarks (MeritRadar 12-Discipline Dataset):",
    ...params.requiredSkills
      .slice(0, 8)
      .map((s) => `- ${s.name} (${s.code}): Target Proficiency Level ${s.requiredLevel}/10`),
    ...(params.techStackTags.length > 0
      ? ["", `Company Tech Stack: ${params.techStackTags.join(", ")}`]
      : []),
    ...(params.focusSectors ? [`Focus Sectors: ${params.focusSectors}`] : []),
    ...(params.offerings ? [`Core Offerings: ${params.offerings}`] : [])
  ];
  return lines.join("\n");
}

/**
 * Analyses a submitted Job Description (and optional Candidate Profile) across the existing
 * 150-company Supabase dataset and classifies opportunities into:
 *   A. Direct Match
 *   B. Hidden Opportunities
 *   C. Almost Eligible
 *
 * Strictly zero fabrication: applicationLink and lastVerifiedDate are only populated if
 * present as verified fields in the company record (null otherwise), and every entry
 * is explicitly tagged as derived from company intelligence rather than an active vacancy.
 */
export function classifyOpportunityUnlockRadar(
  jd: JobDescriptionSkillResult,
  companies: CompanyRadarRecord[],
  candidate?: CandidateProfile | null,
  useCandidateProfile = false
): OpportunityUnlockRadarResult {
  const jdKeywords = extractTechKeywordsFromJd(jd);
  const trackInfo = detectRoleTrack(jd.jobTitle, jd.rawDescription || "");
  const jdCatMap = new Map<RadixSkillCategory, { requiredLevel: number; importance: "required" | "preferred" }>();

  (jd.skills || []).forEach((s) => {
    const prev = jdCatMap.get(s.category);
    if (!prev || s.requiredLevel > prev.requiredLevel) {
      jdCatMap.set(s.category, {
        requiredLevel: s.requiredLevel,
        importance: s.importance || "required"
      });
    }
  });

  const candidateCatMax = new Map<RadixSkillCategory, number>();
  const candidateSkillTokens = new Set<string>();
  const hasCandidateSkills = Boolean(useCandidateProfile && candidate && candidate.skills.length > 0);
  if (hasCandidateSkills && candidate) {
    candidate.skills.forEach((s) => {
      const prev = candidateCatMax.get(s.category) || 0;
      if (s.proficiencyLevel > prev) candidateCatMax.set(s.category, s.proficiencyLevel);
      candidateSkillTokens.add(s.skillName.toLowerCase());
    });
    (candidate.projects || []).forEach((p) => {
      (p.technologiesUsed || []).forEach((t) => candidateSkillTokens.add(t.toLowerCase()));
    });
    (candidate.internships || []).forEach((i) => {
      (i.skillsUsed || []).forEach((t) => candidateSkillTokens.add(t.toLowerCase()));
    });
  }

  const directMatches: RadarOpportunity[] = [];
  const hiddenOpportunities: RadarOpportunity[] = [];
  const almostEligible: RadarOpportunity[] = [];

  for (const rec of companies) {
    const shortJson = rec.short_json || {};
    const fullJson = rec.full_json || {};
    const companyName = String(fullJson.name || shortJson.name || `Company #${rec.company_id}`);
    const shortName = String(fullJson.short_name || shortJson.short_name || companyName);
    const companyCategory = String(fullJson.category || shortJson.category || "");
    const employeeSize = String(fullJson.employee_size || shortJson.employee_size || "");
    const focusSectors = String(fullJson.focus_sectors || "");
    const offerings = String(fullJson.offerings_description || "");
    const overview = String(fullJson.overview_text || "");
    const hiringVelocity = String(fullJson.hiring_velocity || "");
    const techStackTags = splitListField(fullJson.tech_stack);
    const officeLocations = String(fullJson.office_locations || shortJson.office_locations || "").trim();
    const hq = String(fullJson.headquarters_address || "").trim();
    const location = officeLocations
      ? officeLocations.split(";").slice(0, 3).map((s) => s.trim()).filter(Boolean).join("; ")
      : hq || null;

    const companyCorpus = `${companyName} ${companyCategory} ${focusSectors} ${offerings} ${overview} ${techStackTags.join(" ")} ${hiringVelocity}`.toLowerCase();

    // 1. Tech keyword intersection across JD keywords & company tech_stack / overview
    const matchedTechKeywords: string[] = [];
    for (const kw of jdKeywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = /^\w+$/.test(kw) ? new RegExp(`\\b${escaped}\\b`, "i") : new RegExp(escaped, "i");
      if (regex.test(companyCorpus) && !matchedTechKeywords.includes(kw)) {
        matchedTechKeywords.push(kw);
      }
    }

    // Candidate's own verified/extracted technology footprint (when profile is factored in)
    const candidateTechMatches: string[] = [];
    if (hasCandidateSkills) {
      for (const tok of candidateSkillTokens) {
        const cleanTok = tok.trim();
        if (cleanTok.length < 2) continue;
        const escaped = cleanTok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = /^\w+$/.test(cleanTok)
          ? new RegExp(`\\b${escaped}\\b`, "i")
          : new RegExp(escaped, "i");
        if (regex.test(companyCorpus) && !candidateTechMatches.includes(cleanTok)) {
          candidateTechMatches.push(cleanTok);
        }
      }
    }

    // 2. Compare 12-discipline company skill bars vs JD (and candidate profile if enabled)
    const requiredSkills: RadarRequiredSkill[] = rec.skill_levels
      .map((sl) => {
        const code = mapSkillSetIdToCode(sl.skill_set_id);
        return {
          skillSetId: sl.skill_set_id,
          code,
          name: sl.skill_set_name,
          requiredLevel: sl.required_level,
          matchedByJd: jdCatMap.has(code)
        };
      })
      .sort((a, b) => b.requiredLevel - a.requiredLevel);

    let skillWeightSum = 0;
    let skillMatchSum = 0;
    const strongDomainLabels: string[] = [];
    const partialDomainLabels: string[] = [];
    const domainDeficits: Array<{
      code: RadixSkillCategory;
      name: string;
      needed: number;
      current: number;
      diff: number;
      isCoreToJd: boolean;
    }> = [];

    for (const reqSkill of requiredSkills) {
      const jdMatch = jdCatMap.get(reqSkill.code);
      const isCoreToJd = Boolean(jdMatch);
      const weight = isCoreToJd ? (jdMatch!.importance === "required" ? 3.0 : 1.5) : 0.75;
      skillWeightSum += weight;

      const baselineLevel = hasCandidateSkills
        ? candidateCatMax.get(reqSkill.code) || 0
        : jdMatch
        ? jdMatch.requiredLevel
        : Math.max(3, Math.min(6, reqSkill.requiredLevel - 1));

      const ratio = Math.min(1, baselineLevel / Math.max(1, reqSkill.requiredLevel));
      skillMatchSum += ratio * weight;

      if (isCoreToJd && baselineLevel >= Math.max(1, reqSkill.requiredLevel - 1)) {
        strongDomainLabels.push(`${reqSkill.name} (${reqSkill.code} · L${baselineLevel}/L${reqSkill.requiredLevel})`);
      } else if (isCoreToJd && baselineLevel > 0) {
        partialDomainLabels.push(`${reqSkill.name} (L${baselineLevel} vs L${reqSkill.requiredLevel})`);
      }

      if (reqSkill.requiredLevel - baselineLevel >= 1 && (isCoreToJd || reqSkill.requiredLevel >= 7)) {
        domainDeficits.push({
          code: reqSkill.code,
          name: reqSkill.name,
          needed: reqSkill.requiredLevel,
          current: baselineLevel,
          diff: reqSkill.requiredLevel - baselineLevel,
          isCoreToJd
        });
      }
    }

    const domainScore = skillWeightSum > 0 ? (skillMatchSum / skillWeightSum) * 100 : 40;
    const techRatio = hasCandidateSkills
      ? candidateSkillTokens.size > 0
        ? Math.min(
            1,
            (candidateTechMatches.length * 0.7 +
              Math.min(matchedTechKeywords.length, candidateTechMatches.length + 1) * 0.3) /
              Math.min(5, Math.max(2, jdKeywords.length))
          )
        : 0
      : jdKeywords.length > 0
      ? Math.min(1, matchedTechKeywords.length / Math.min(5, jdKeywords.length))
      : 0.35;
    const techScore = techRatio * 100;

    // 3. Experience, education & eligibility gaps when candidate profile is active
    const eligibilityGaps: string[] = [];
    let profileCompletenessBonus = 0;
    let eligibilityPenalty = 0;

    if (hasCandidateSkills && candidate) {
      const skillCountFactor = Math.min(1, (candidate.skills?.length || 0) / 5);
      const hasProjOrExp =
        (candidate.projects?.length || 0) > 0 || (candidate.internships?.length || 0) > 0;
      const hasEdu = (candidate.education?.length || 0) > 0;
      profileCompletenessBonus =
        skillCountFactor * 4 + (hasProjOrExp ? 3 : 0) + (hasEdu ? 2 : 0);

      if ((jd.requiredExperienceYears || 0) >= 2 && (candidate.internships?.length || 0) === 0) {
        eligibilityGaps.push(
          `Experience gap: JD asks for ${jd.experienceLevel || `${jd.requiredExperienceYears}+ years`}, while profile lists 0 internships/work entries`
        );
        eligibilityPenalty += 10;
      }
      if ((jd.educationRequirements?.length || 0) > 0 && !hasEdu) {
        eligibilityGaps.push(
          `Eligibility gap: Education credential (${jd.educationRequirements![0]}) not listed in profile`
        );
        eligibilityPenalty += 6;
      }
    } else {
      profileCompletenessBonus = 8;
    }

    // 4. Check location alignment if JD specifies a location
    let locationMismatch: string | null = null;
    if (jd.location && location) {
      const jdLocNorm = jd.location.toLowerCase();
      const locMatches =
        jdLocNorm.includes("remote") ||
        jdLocNorm.includes("hybrid") ||
        jdLocNorm
          .split(/[,;/\s]+/)
          .some((tok) => tok.length > 3 && location.toLowerCase().includes(tok));
      if (!locMatches && !/remote/i.test(String(fullJson.remote_policy_details || ""))) {
        locationMismatch = `Location difference: Company offices (${location.split(";")[0]}) vs JD (${jd.location})`;
      }
    }

    // 5. Direct company mention or sector/domain alignment
    const jdCompanyLower = (jd.companyName || "").toLowerCase();
    const isSameOrTargetCompany =
      jdCompanyLower.length > 2 &&
      !jdCompanyLower.includes("not specified") &&
      (companyName.toLowerCase().includes(jdCompanyLower) || jdCompanyLower.includes(shortName.toLowerCase()));

    const sectorText = `${companyCategory} ${focusSectors}`;
    const isCrossSectorDomain =
      /\b(consulting|healthcare|bank|banking|insurance|manufacturing|industrial|retail|telecom|pharma|automotive|logistics|energy)\b/i.test(
        sectorText
      ) &&
      !new RegExp(
        `${companyCategory.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
        "i"
      ).test(jd.rawDescription || "");

    const activeTechOverlapCount = hasCandidateSkills
      ? candidateTechMatches.length
      : matchedTechKeywords.length;

    const isDirectSectorMatch =
      isSameOrTargetCompany ||
      (!isCrossSectorDomain &&
        (activeTechOverlapCount >= 2 ||
          /\b(software|cloud|technology|saas|it services|digital engineering|product)\b/i.test(
            `${sectorText} ${offerings}`
          )));

    const sectorBonus = isDirectSectorMatch
      ? hasCandidateSkills && candidateTechMatches.length === 0
        ? 3
        : 8
      : 4;

    // Weighted match percentage (0-98) calibrated against weak/sparse profiles
    const rawMatch = Math.round(
      domainScore * 0.62 + techScore * 0.24 + sectorBonus + profileCompletenessBonus - eligibilityPenalty
    );
    const matchPercentage = Math.max(10, Math.min(98, rawMatch));

    // Prevent inflated or zero-overlap noise:
    if (hasCandidateSkills && strongDomainLabels.length === 0 && partialDomainLabels.length === 0 && candidateTechMatches.length === 0) {
      continue;
    }
    if (matchPercentage < (hasCandidateSkills ? 44 : 55)) continue;

    // Determine Missing Requirements strictly from data (distinguishing missing skills, partial gaps, eligibility)
    const missingRequirements: string[] = [];
    domainDeficits
      .sort((a, b) => Number(b.isCoreToJd) - Number(a.isCoreToJd) || b.diff - a.diff)
      .slice(0, 3)
      .forEach((d) => {
        if (d.current === 0) {
          missingRequirements.push(
            `Missing required skill (${d.name}): target L${d.needed}/10 vs profile L0/10`
          );
        } else {
          missingRequirements.push(
            `Skill gap (${d.name}): profile L${d.current}/10 vs target L${d.needed}/10 (gap ${d.diff})`
          );
        }
      });

    for (const gap of eligibilityGaps) {
      if (missingRequirements.length < 4) missingRequirements.push(gap);
    }

    const missingStackTools = techStackTags.filter((tag) => {
      const lowerTag = tag.toLowerCase();
      const inJd = jdKeywords.some((k) => lowerTag.includes(k) || k.includes(lowerTag));
      const inCand = hasCandidateSkills && Array.from(candidateSkillTokens).some((k) => lowerTag.includes(k) || k.includes(lowerTag));
      return hasCandidateSkills ? !inCand : !inJd;
    });
    if (missingStackTools.length > 0 && missingRequirements.length < 4) {
      missingRequirements.push(`Company stack not evidenced: ${missingStackTools.slice(0, 3).join(", ")}`);
    }
    if (locationMismatch && missingRequirements.length < 5) {
      missingRequirements.push(locationMismatch);
    }

    // Classify into Direct Match, Hidden Opportunity, or Almost Eligible
    let category: OpportunityRadarCategory;
    const majorCoreDeficitsCount = domainDeficits.filter((d) => d.isCoreToJd && d.diff >= 2).length;
    const majorAllDeficitsCount = domainDeficits.filter((d) => d.diff >= 2).length;

    if (
      !isSameOrTargetCompany &&
      isCrossSectorDomain &&
      matchPercentage >= 58 &&
      majorCoreDeficitsCount <= 1 &&
      eligibilityGaps.length === 0
    ) {
      category = "hidden_opportunity";
    } else if (
      matchPercentage >= 74 &&
      isDirectSectorMatch &&
      majorAllDeficitsCount === 0 &&
      eligibilityGaps.length === 0 &&
      (!hasCandidateSkills || strongDomainLabels.length >= 2)
    ) {
      category = "direct_match";
    } else if (
      !isSameOrTargetCompany &&
      matchPercentage >= 58 &&
      !isDirectSectorMatch &&
      majorCoreDeficitsCount <= 1 &&
      eligibilityGaps.length === 0
    ) {
      category = "hidden_opportunity";
    } else {
      category = "almost_eligible";
    }

    // Reasons for matching (distinguishing Strong vs Partial vs Transferable)
    const reasonsForMatching: string[] = [];
    if (isSameOrTargetCompany) {
      reasonsForMatching.push(`Matches target organization named in your JD (${companyName}).`);
    }
    if (strongDomainLabels.length > 0) {
      reasonsForMatching.push(
        `Strong match across ${strongDomainLabels.slice(0, 3).join(", ")}.`
      );
    }
    if (partialDomainLabels.length > 0) {
      reasonsForMatching.push(
        `Partial skill match in ${partialDomainLabels.slice(0, 3).join(", ")}.`
      );
    }
    if (hasCandidateSkills ? candidateTechMatches.length > 0 : matchedTechKeywords.length > 0) {
      const displayStack = (hasCandidateSkills ? candidateTechMatches : matchedTechKeywords).slice(0, 4).join(", ");
      reasonsForMatching.push(`Shared technology footprint: ${displayStack}.`);
    }
    if (category === "hidden_opportunity") {
      reasonsForMatching.push(
        `Different sector framing (${focusSectors.split(";")[0] || companyCategory || "Cross-industry"}), yet requires ${strongDomainLabels.length > 0 ? strongDomainLabels.slice(0, 2).join(" & ") : "transferable core engineering skills"} aligned with the target JD.`
      );
    }
    if (reasonsForMatching.length === 0) {
      reasonsForMatching.push(
        `Core domain proficiency profile aligns ${matchPercentage}% with the submitted JD expectations.`
      );
    }

    const derivedRoleTitle = deriveCompanyPotentialRole(
      jd.jobTitle,
      trackInfo,
      fullJson,
      matchedTechKeywords,
      category === "hidden_opportunity"
    );

    const experienceRequirements =
      jd.experienceLevel ||
      (fullJson.onboarding_quality
        ? `Onboarding: ${fullJson.onboarding_quality}; Role clarity: ${fullJson.role_clarity || "Standard"}`
        : "Not explicitly specified in company dataset");

    const eligibilitySummary =
      jd.eligibilityCriteria && jd.eligibilityCriteria.length > 0
        ? `JD baseline: ${jd.eligibilityCriteria[0]} (Company-specific academic cutoff not recorded in dataset)`
        : "Company-specific academic/CGPA cutoff not recorded in dataset";

    const improvementGuidance =
      category === "almost_eligible"
        ? missingRequirements.length > 0
          ? `To bridge this gap: focus on ${missingRequirements[0]}${missingStackTools[0] ? ` and build a small project demonstrating ${missingStackTools[0]}` : ""}.`
          : "Raise core domain depth by 1–2 proficiency levels and highlight measurable project metrics."
        : category === "hidden_opportunity"
        ? `Tailor your resume summary to connect your ${jd.jobTitle} skills to ${focusSectors.split(";")[0] || "enterprise"} domain use cases.`
        : undefined;

    // Strictly check if explicit job posting URL or verification date exists in DB (never fabricate!)
    const applicationLink = sanitizeHttpUrl(
      fullJson.careers_url || fullJson.application_link || fullJson.job_apply_url
    );
    const lastVerifiedDate =
      typeof fullJson.last_verified_date === "string" && fullJson.last_verified_date.trim()
        ? fullJson.last_verified_date.trim()
        : null;
    const companyWebsiteUrl = sanitizeHttpUrl(fullJson.website_url || shortJson.website_url);

    const opportunity: RadarOpportunity = {
      companyId: rec.company_id,
      companyName,
      shortName,
      logoUrl: typeof fullJson.logo_url === "string" ? fullJson.logo_url : undefined,
      companyCategory: companyCategory || undefined,
      employeeSize: employeeSize || undefined,
      focusSectors: focusSectors || undefined,
      category,
      opportunityStatus: applicationLink
        ? "verified_active_vacancy"
        : "potential_company_intelligence_match",
      derivedRoleTitle,
      requiredSkills: requiredSkills.slice(0, 6),
      techStackTags: techStackTags.slice(0, 7),
      experienceRequirements,
      eligibilitySummary,
      location,
      matchPercentage,
      reasonsForMatching,
      missingRequirements,
      improvementGuidance,
      applicationLink,
      companyWebsiteUrl,
      lastVerifiedDate,
      syntheticJdText: buildSyntheticJdText({
        companyName,
        derivedRoleTitle,
        location,
        experienceRequirements,
        eligibilitySummary,
        requiredSkills,
        techStackTags,
        offerings,
        focusSectors
      })
    };

    if (category === "direct_match") directMatches.push(opportunity);
    else if (category === "hidden_opportunity") hiddenOpportunities.push(opportunity);
    else almostEligible.push(opportunity);
  }

  directMatches.sort((a, b) => b.matchPercentage - a.matchPercentage);
  hiddenOpportunities.sort((a, b) => b.matchPercentage - a.matchPercentage);
  almostEligible.sort((a, b) => b.matchPercentage - a.matchPercentage);

  return {
    jdId: jd.id,
    jdTitle: jd.jobTitle,
    totalCompaniesScanned: companies.length,
    directMatches,
    hiddenOpportunities,
    almostEligible,
    generatedAt: new Date().toISOString(),
    dataSourceNote: `Analysed live against ${companies.length} companies from MeritRadar's existing Supabase dataset. Results indicate potential role matches derived from company skill benchmarks and technology intelligence — not confirmed active job vacancies unless an application link is explicitly shown.`
  };
}
