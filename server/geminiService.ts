import { GoogleGenAI, Type } from "@google/genai";

export class GeminiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "GEMINI_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new GeminiServiceError(
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable AI-powered analysis.",
      503,
      "MISSING_API_KEY"
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 15000,
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}

function mapGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  const statusMatch = msg.match(/\b(400|401|403|404|429|500|502|503)\b/);
  const status = statusMatch ? parseInt(statusMatch[1], 10) : 502;

  if (status === 403 || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID")) {
    return new GeminiServiceError(
      "Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.",
      403,
      "API_KEY_INVALID"
    );
  }
  if (status === 429 || msg.includes("RESOURCE_EXHAUSTED")) {
    return new GeminiServiceError(
      "Gemini API quota limit reached. Please retry shortly or check your API billing tier in Settings > Secrets.",
      429,
      "RESOURCE_EXHAUSTED"
    );
  }
  if (/abort|timeout|timed out/i.test(msg)) {
    return new GeminiServiceError(
      "AI service request timed out. Falling back to deterministic analysis.",
      504,
      "GEMINI_TIMEOUT"
    );
  }
  return new GeminiServiceError(
    `Gemini service request failed: ${msg}`,
    status,
    "GEMINI_UPSTREAM_ERROR"
  );
}

function parseModelJsonResponse(rawText: string): Record<string, any> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new GeminiServiceError("Gemini returned an empty response.", 502, "EMPTY_AI_RESPONSE");
  }
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(unfenced);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Expected JSON object");
    }
    return parsed as Record<string, any>;
  } catch {
    throw new GeminiServiceError(
      "AI service returned malformed JSON output.",
      502,
      "MALFORMED_AI_OUTPUT"
    );
  }
}

async function generateJsonWithFallback(
  ai: GoogleGenAI,
  contents: string,
  config: Record<string, unknown>
): Promise<Record<string, any>> {
  const models = ["gemini-4-hydrogen", "gemini-3.1-flash-lite"] as const;
  let lastErr: unknown;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config
      });
      return parseModelJsonResponse(response.text ?? "");
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransientDemand = /\b503\b|UNAVAILABLE|high demand/i.test(msg);
      if (!isTransientDemand || model === models[models.length - 1]) {
        throw mapGeminiError(err);
      }
    }
  }
  throw mapGeminiError(lastErr);
}

const VALID_CATEGORIES = [
  "COD",
  "DSA",
  "APTI",
  "COMM",
  "OOD",
  "AI",
  "SQL",
  "SYSD",
  "CLOUD",
  "SWE",
  "NETW",
  "OS",
  "OTHER"
] as const;

const VALID_CATEGORY_SET = new Set<string>(VALID_CATEGORIES);

function uniqueCleanStrings(items: unknown, maxItems = 25): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (typeof item !== "string") continue;
    const clean = item.trim();
    const key = clean.toLowerCase();
    if (clean.length < 2 || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeJdResponse(raw: Record<string, any>) {
  const skills: Array<{
    skillName: string;
    normalizedSkill: string;
    category: (typeof VALID_CATEGORIES)[number];
    importance: "required" | "preferred";
    requiredLevel: number;
    quoteContext?: string;
  }> = [];
  const seenSkills = new Set<string>();

  if (Array.isArray(raw.skills)) {
    for (const s of raw.skills) {
      if (!s || typeof s !== "object") continue;
      const skillName = typeof s.skillName === "string" ? s.skillName.trim() : "";
      const normRaw =
        typeof s.normalizedSkill === "string" && s.normalizedSkill.trim()
          ? s.normalizedSkill.trim().toLowerCase()
          : skillName.toLowerCase();
      const dedupeKey = normRaw.replace(/[^a-z0-9+]/g, "") || skillName.toLowerCase();
      if (!skillName || !dedupeKey || seenSkills.has(dedupeKey)) continue;
      seenSkills.add(dedupeKey);

      const catCandidate = typeof s.category === "string" ? s.category.trim().toUpperCase() : "OTHER";
      const category = VALID_CATEGORY_SET.has(catCandidate)
        ? (catCandidate as (typeof VALID_CATEGORIES)[number])
        : "OTHER";

      const importance: "required" | "preferred" =
        typeof s.importance === "string" && s.importance.toLowerCase() === "preferred"
          ? "preferred"
          : "required";

      const levelNum =
        typeof s.requiredLevel === "number" && Number.isFinite(s.requiredLevel)
          ? Math.max(1, Math.min(10, Math.round(s.requiredLevel)))
          : 6;

      skills.push({
        skillName,
        normalizedSkill: normRaw,
        category,
        importance,
        requiredLevel: levelNum,
        quoteContext:
          typeof s.quoteContext === "string" && s.quoteContext.trim()
            ? s.quoteContext.trim().slice(0, 180)
            : undefined
      });
    }
  }

  return {
    jobTitle: typeof raw.jobTitle === "string" ? raw.jobTitle.trim() : "",
    companyName: typeof raw.companyName === "string" ? raw.companyName.trim() : "",
    extractedRoleSummary:
      typeof raw.extractedRoleSummary === "string" ? raw.extractedRoleSummary.trim() : "",
    location: typeof raw.location === "string" && raw.location.trim() ? raw.location.trim() : undefined,
    experienceLevel:
      typeof raw.experienceLevel === "string" && raw.experienceLevel.trim()
        ? raw.experienceLevel.trim()
        : undefined,
    requiredExperienceYears:
      typeof raw.requiredExperienceYears === "number" && Number.isFinite(raw.requiredExperienceYears)
        ? Math.max(0, Math.min(30, Math.round(raw.requiredExperienceYears)))
        : undefined,
    educationRequirements: uniqueCleanStrings(raw.educationRequirements, 10),
    eligibilityCriteria: uniqueCleanStrings(raw.eligibilityCriteria, 10),
    responsibilities: uniqueCleanStrings(raw.responsibilities, 15),
    importantKeywords: uniqueCleanStrings(raw.importantKeywords, 20),
    skills
  };
}

const VALID_DIMENSION_KEYS = new Set([
  "technical_skills",
  "soft_skills",
  "projects",
  "experience",
  "education",
  "structure_readability",
  "achievements_impact"
]);

function sanitizeResumeTestResponse(raw: Record<string, any>) {
  const clampScore = (val: unknown, fallback = 50) =>
    typeof val === "number" && Number.isFinite(val)
      ? Math.max(0, Math.min(100, Math.round(val)))
      : fallback;

  const dimensions = Array.isArray(raw.dimensions)
    ? raw.dimensions
        .filter((d) => d && typeof d === "object" && VALID_DIMENSION_KEYS.has(String(d.key)))
        .map((d) => {
          const score = clampScore(d.score, 50);
          const status =
            score >= 78
              ? "Strong"
              : score >= 55
              ? "Adequate"
              : score >= 25
              ? "Needs Improvement"
              : "Missing";
          return {
            key: String(d.key),
            label: typeof d.label === "string" && d.label.trim() ? d.label.trim() : String(d.key),
            score,
            status,
            findings: typeof d.findings === "string" ? d.findings.trim() : "",
            suggestions: uniqueCleanStrings(d.suggestions, 5)
          };
        })
    : [];

  let jdComparison = undefined;
  if (raw.jdComparison && typeof raw.jdComparison === "object" && !Array.isArray(raw.jdComparison)) {
    const jc = raw.jdComparison;
    jdComparison = {
      jdTitle: typeof jc.jdTitle === "string" ? jc.jdTitle.trim() : "Target Role",
      companyName: typeof jc.companyName === "string" ? jc.companyName.trim() : "Target Company",
      overallJdMatchScore: clampScore(jc.overallJdMatchScore, 0),
      matchingSkills: uniqueCleanStrings(jc.matchingSkills, 20),
      missingSkills: uniqueCleanStrings(jc.missingSkills, 20),
      relevantProjectsAndExperience: uniqueCleanStrings(jc.relevantProjectsAndExperience, 10),
      eligibilityCompatibility:
        typeof jc.eligibilityCompatibility === "string" ? jc.eligibilityCompatibility.trim() : "",
      targetedRecommendations: uniqueCleanStrings(jc.targetedRecommendations, 10),
      suitabilityNote: typeof jc.suitabilityNote === "string" ? jc.suitabilityNote.trim() : ""
    };
  }

  return {
    overallScore: typeof raw.overallScore === "number" ? clampScore(raw.overallScore) : undefined,
    scoreExplanation:
      typeof raw.scoreExplanation === "string" ? raw.scoreExplanation.trim() : undefined,
    dimensions,
    weakSections: uniqueCleanStrings(raw.weakSections, 10),
    missingInformation: uniqueCleanStrings(raw.missingInformation, 10),
    improvementSuggestions: uniqueCleanStrings(raw.improvementSuggestions, 10),
    bulletRewriteSuggestions: Array.isArray(raw.bulletRewriteSuggestions)
      ? raw.bulletRewriteSuggestions
          .filter(
            (b) =>
              b &&
              typeof b === "object" &&
              typeof b.section === "string" &&
              typeof b.guidance === "string"
          )
          .slice(0, 6)
          .map((b) => ({ section: b.section.trim(), guidance: b.guidance.trim() }))
      : [],
    jdComparison
  };
}

export async function analyzeJobDescriptionWithGemini(params: {
  rawText: string;
  titleHint?: string;
  companyHint?: string;
}) {
  const ai = getGeminiClient();
  const prompt = [
    "Extract structured recruitment intelligence strictly from the provided Job Description.",
    "Never invent requirements, companies, locations, or eligibility criteria not supported by the text.",
    "Return unique, non-duplicate skills with canonical normalizedSkill identifiers.",
    params.titleHint ? `Optional title hint: ${params.titleHint}` : "",
    params.companyHint ? `Optional company hint: ${params.companyHint}` : "",
    "",
    "Map every technical and soft skill to the closest MeritRadar category code from:",
    VALID_CATEGORIES.join(", "),
    "",
    "Job Description Text:",
    params.rawText.slice(0, 30000)
  ]
    .filter(Boolean)
    .join("\n");

  const parsed = await generateJsonWithFallback(ai, prompt, {
    systemInstruction:
      "You are a precise technical recruitment parser. Extract factual role details, responsibilities, required technical and soft skills, experience, education, eligibility, and location strictly from the given text. Never fabricate or duplicate requirements.",
    responseMimeType: "application/json",
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        jobTitle: { type: Type.STRING },
        companyName: { type: Type.STRING },
        extractedRoleSummary: { type: Type.STRING },
        location: { type: Type.STRING },
        experienceLevel: { type: Type.STRING },
        requiredExperienceYears: { type: Type.INTEGER },
        educationRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
        eligibilityCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
        responsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
        importantKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        skills: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              skillName: { type: Type.STRING },
              normalizedSkill: { type: Type.STRING },
              category: { type: Type.STRING },
              importance: { type: Type.STRING },
              requiredLevel: { type: Type.INTEGER },
              quoteContext: { type: Type.STRING }
            }
          }
        }
      }
    }
  });

  return sanitizeJdResponse(parsed);
}

export async function testResumeWithGemini(params: {
  resumeText: string;
  fileName?: string;
  targetJd?: {
    jobTitle: string;
    companyName: string;
    rawDescription: string;
  };
}) {
  const ai = getGeminiClient();

  const jdBlock = params.targetJd
    ? [
        "",
        "TARGET JOB DESCRIPTION FOR JD-BASED RESUME TESTING:",
        `Job Role: ${params.targetJd.jobTitle}`,
        `Company: ${params.targetJd.companyName}`,
        params.targetJd.rawDescription.slice(0, 12000)
      ].join("\n")
    : "";

  const prompt = [
    "Evaluate the following candidate resume strictly and honestly.",
    "RULES:",
    "1. NEVER invent skills, projects, internships, degrees, or metrics the candidate did not write.",
    "2. Score out of 100 across these exact 7 dimension keys:",
    "   technical_skills, soft_skills, projects, experience, education, structure_readability, achievements_impact",
    "3. Suggest concrete phrasing or missing-detail improvements strictly anchored to the candidate's existing content.",
    "4. Distinguish overall resume presentation quality from job-specific suitability, and never guarantee ATS shortlisting or hiring.",
    params.fileName ? `Source File: ${params.fileName}` : "",
    "",
    "CANDIDATE RESUME TEXT:",
    params.resumeText.slice(0, 28000),
    jdBlock
  ]
    .filter(Boolean)
    .join("\n");

  const jdComparisonSchema = params.targetJd
    ? {
        jdComparison: {
          type: Type.OBJECT,
          properties: {
            jdTitle: { type: Type.STRING },
            companyName: { type: Type.STRING },
            overallJdMatchScore: { type: Type.INTEGER },
            matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            relevantProjectsAndExperience: { type: Type.ARRAY, items: { type: Type.STRING } },
            eligibilityCompatibility: { type: Type.STRING },
            targetedRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            suitabilityNote: { type: Type.STRING }
          }
        }
      }
    : {};

  const parsed = await generateJsonWithFallback(ai, prompt, {
    systemInstruction:
      "You are an honest, constructive career coach and resume evaluator. Base every finding strictly on the candidate's actual resume text. Never fabricate experience, achievements, or guaranteed hiring outcomes.",
    responseMimeType: "application/json",
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        overallScore: { type: Type.INTEGER },
        scoreExplanation: { type: Type.STRING },
        dimensions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              key: { type: Type.STRING },
              label: { type: Type.STRING },
              score: { type: Type.INTEGER },
              status: { type: Type.STRING },
              findings: { type: Type.STRING },
              suggestions: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          }
        },
        weakSections: { type: Type.ARRAY, items: { type: Type.STRING } },
        missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
        improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        bulletRewriteSuggestions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              section: { type: Type.STRING },
              guidance: { type: Type.STRING }
            }
          }
        },
        ...jdComparisonSchema
      }
    }
  });

  return sanitizeResumeTestResponse(parsed);
}
