import {
  extractJdSkillsFromText,
  normalizeSkillName
} from "@/src/lib/candidateApi";
import {
  evaluateResumeDeterministic,
  RESUME_HONESTY_DISCLAIMER
} from "@/src/lib/resumeTesting";
import {
  ExtractedJdSkill,
  JobDescriptionSkillResult,
  levelToBloomTaxonomy,
  RADIX_CATEGORIES,
  RadixSkillCategory,
  ResumeTestingResult,
  ResumeTestingTargetJd
} from "@/src/types/talentMatch";

export const MAX_AI_TEXT_LENGTH = 50000;
export const MIN_JD_TEXT_LENGTH = 20;
export const MIN_RESUME_TEXT_LENGTH = 30;

export interface AiHealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  checkedAt: number;
  unreachable?: boolean;
}

export interface ClientTextValidationResult {
  ok: boolean;
  text: string;
  error?: string;
}

const VALID_CATEGORY_SET = new Set<string>(RADIX_CATEGORIES.map((c) => c.code));

let cachedHealth: AiHealthStatus | null = null;
let inFlightHealth: Promise<AiHealthStatus> | null = null;
const HEALTH_CACHE_TTL_MS = 15000;

const inFlightJdRequests = new Map<string, Promise<JobDescriptionSkillResult>>();
const cachedJdResponses = new Map<string, { expiresAt: number; data: JobDescriptionSkillResult }>();
const inFlightResumeRequests = new Map<string, Promise<ResumeApiCallOutcome>>();
const RESPONSE_CACHE_TTL_MS = 30000;

export function __resetAiClientForTests() {
  cachedHealth = null;
  inFlightHealth = null;
  inFlightJdRequests.clear();
  cachedJdResponses.clear();
  inFlightResumeRequests.clear();
}

export function stripUnsafeControlChars(text: string): string {
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

export function hasMeaningfulClientText(text: string): boolean {
  const letters = (text.match(/[a-zA-Z]/g) || []).length;
  const words = text
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter((w) => w.length >= 2);
  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  return letters >= 5 && uniqueWords.size >= 3;
}

export function validateClientTextInput(
  rawText: string,
  label: string,
  minLength: number,
  maxLength = MAX_AI_TEXT_LENGTH
): ClientTextValidationResult {
  if (typeof rawText !== "string") {
    return { ok: false, text: "", error: `${label} must be provided as text.` };
  }
  const sanitized = stripUnsafeControlChars(rawText).trim();
  if (!sanitized) {
    return { ok: false, text: "", error: `${label} cannot be empty.` };
  }
  if (sanitized.length > maxLength) {
    return {
      ok: false,
      text: sanitized,
      error: `${label} exceeds the ${maxLength.toLocaleString()}-character maximum limit (${sanitized.length.toLocaleString()} characters provided).`
    };
  }
  if (sanitized.length < minLength) {
    return {
      ok: false,
      text: sanitized,
      error: `${label} must be at least ${minLength} characters long.`
    };
  }
  if (!hasMeaningfulClientText(sanitized)) {
    return {
      ok: false,
      text: sanitized,
      error: `${label} does not appear to contain readable text. Please paste complete text content.`
    };
  }
  return { ok: true, text: sanitized };
}

export async function checkAiServiceHealth(forceRefresh = false): Promise<AiHealthStatus> {
  const now = Date.now();
  if (!forceRefresh && cachedHealth && now - cachedHealth.checkedAt < HEALTH_CACHE_TTL_MS) {
    return cachedHealth;
  }
  if (inFlightHealth) {
    return inFlightHealth;
  }

  inFlightHealth = (async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    try {
      const response = await fetch("/api/health", {
        method: "GET",
        signal: controller.signal
      });
      if (!response.ok) {
        const status: AiHealthStatus = {
          ok: false,
          geminiConfigured: false,
          checkedAt: Date.now()
        };
        cachedHealth = status;
        return status;
      }
      const payload = await response.json().catch(() => null);
      const status: AiHealthStatus = {
        ok: Boolean(payload?.ok),
        geminiConfigured: Boolean(payload?.geminiConfigured),
        checkedAt: Date.now()
      };
      cachedHealth = status;
      return status;
    } catch {
      const status: AiHealthStatus = {
        ok: false,
        geminiConfigured: false,
        checkedAt: Date.now(),
        unreachable: true
      };
      cachedHealth = status;
      return status;
    } finally {
      clearTimeout(timeoutId);
      inFlightHealth = null;
    }
  })();

  return inFlightHealth;
}

function makeRequestKey(parts: Array<string | undefined>): string {
  return parts.map((p) => (p || "").trim()).join("::|::");
}

function mapAiJdPayloadToResult(
  aiData: Record<string, any>,
  fallback: JobDescriptionSkillResult,
  rawText: string,
  titleHint?: string,
  companyHint?: string
): JobDescriptionSkillResult {
  const seenSkills = new Set<string>();
  const normalizedSkills: ExtractedJdSkill[] = [];

  if (Array.isArray(aiData.skills)) {
    for (let idx = 0; idx < aiData.skills.length; idx++) {
      const rawSkill = aiData.skills[idx];
      if (!rawSkill || typeof rawSkill !== "object") continue;

      const skillName =
        typeof rawSkill.skillName === "string" ? rawSkill.skillName.trim() : "";
      if (!skillName) continue;

      const normalized = normalizeSkillName(
        typeof rawSkill.normalizedSkill === "string" && rawSkill.normalizedSkill.trim()
          ? rawSkill.normalizedSkill
          : skillName
      );
      if (!normalized || seenSkills.has(normalized)) continue;
      seenSkills.add(normalized);

      const rawCat =
        typeof rawSkill.category === "string" ? rawSkill.category.trim().toUpperCase() : "";
      const category: RadixSkillCategory = VALID_CATEGORY_SET.has(rawCat)
        ? (rawCat as RadixSkillCategory)
        : "OTHER";

      const importance: "required" | "preferred" =
        typeof rawSkill.importance === "string" &&
        rawSkill.importance.toLowerCase() === "preferred"
          ? "preferred"
          : "required";

      const requiredLevel =
        typeof rawSkill.requiredLevel === "number" && Number.isFinite(rawSkill.requiredLevel)
          ? Math.max(1, Math.min(10, Math.round(rawSkill.requiredLevel)))
          : 6;
      const bloom = levelToBloomTaxonomy(requiredLevel);

      normalizedSkills.push({
        id: `jd-ai-${normalized}-${Date.now()}-${idx}`,
        category,
        skillName,
        normalizedSkill: normalized,
        requiredLevel,
        bloomLevel: bloom.code,
        importance,
        criticality:
          importance === "required" && requiredLevel >= 7
            ? "Critical"
            : importance === "required"
            ? "High"
            : "Medium",
        quoteContext:
          typeof rawSkill.quoteContext === "string" && rawSkill.quoteContext.trim()
            ? rawSkill.quoteContext.trim()
            : undefined
      });
    }
  }

  const finalSkills = normalizedSkills.length > 0 ? normalizedSkills : fallback.skills;

  const uniqueStrings = (arr: unknown, fallbackArr?: string[]): string[] | undefined => {
    if (!Array.isArray(arr) || arr.length === 0) return fallbackArr;
    const seen = new Set<string>();
    const out: string[] = [];
    for (const entry of arr) {
      if (typeof entry !== "string") continue;
      const clean = entry.trim();
      const key = clean.toLowerCase();
      if (clean.length < 2 || seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
    }
    return out.length > 0 ? out : fallbackArr;
  };

  return {
    id: `jd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    jobTitle:
      (titleHint && titleHint.trim()) ||
      (typeof aiData.jobTitle === "string" && aiData.jobTitle.trim()) ||
      fallback.jobTitle,
    companyName:
      (companyHint && companyHint.trim()) ||
      (typeof aiData.companyName === "string" && aiData.companyName.trim()) ||
      fallback.companyName,
    rawDescription: rawText,
    extractedRoleSummary:
      (typeof aiData.extractedRoleSummary === "string" && aiData.extractedRoleSummary.trim()) ||
      fallback.extractedRoleSummary,
    location:
      (typeof aiData.location === "string" && aiData.location.trim()) || fallback.location,
    experienceLevel:
      (typeof aiData.experienceLevel === "string" && aiData.experienceLevel.trim()) ||
      fallback.experienceLevel,
    requiredExperienceYears:
      typeof aiData.requiredExperienceYears === "number" &&
      Number.isFinite(aiData.requiredExperienceYears)
        ? Math.max(0, Math.min(30, Math.round(aiData.requiredExperienceYears)))
        : fallback.requiredExperienceYears,
    educationRequirements: uniqueStrings(
      aiData.educationRequirements,
      fallback.educationRequirements
    ),
    eligibilityCriteria: uniqueStrings(
      aiData.eligibilityCriteria,
      fallback.eligibilityCriteria
    ),
    importantKeywords: uniqueStrings(aiData.importantKeywords, fallback.importantKeywords),
    responsibilities: uniqueStrings(aiData.responsibilities, fallback.responsibilities),
    skills: finalSkills,
    analysisSource: normalizedSkills.length > 0 ? "ai" : "deterministic",
    analysisStatusNote:
      normalizedSkills.length > 0
        ? undefined
        : "AI response returned no distinct competencies; showing rule-based local extraction.",
    analyzedAt: new Date().toISOString()
  };
}

export async function analyzeJdViaApi(params: {
  rawText: string;
  titleHint?: string;
  companyHint?: string;
}): Promise<{ result: JobDescriptionSkillResult; rateLimited: boolean }> {
  const cleanTitle = params.titleHint?.trim() || undefined;
  const cleanCompany = params.companyHint?.trim() || undefined;
  const cleanText = stripUnsafeControlChars(params.rawText).trim();
  const reqKey = makeRequestKey([cleanText, cleanTitle, cleanCompany]);

  const cached = cachedJdResponses.get(reqKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      result: { ...cached.data, id: `jd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
      rateLimited: false
    };
  }

  const existing = inFlightJdRequests.get(reqKey);
  if (existing) {
    const res = await existing;
    return { result: res, rateLimited: false };
  }

  let rateLimited = false;

  const task = (async (): Promise<JobDescriptionSkillResult> => {
    const deterministic = extractJdSkillsFromText(cleanText, cleanTitle, cleanCompany);
    const health = await checkAiServiceHealth();

    if (!health.geminiConfigured) {
      const note = health.unreachable
        ? "AI server health check was unreachable. Showing transparent rule-based local extraction."
        : "Server AI key is not configured. Showing transparent rule-based local extraction.";
      return {
        ...deterministic,
        analysisSource: "deterministic",
        analysisStatusNote: note
      };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/jd/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          rawText: cleanText,
          titleHint: cleanTitle,
          companyHint: cleanCompany
        })
      });

      const payload = await response.json().catch(() => null);
      if (response.ok && payload?.ok && payload.data) {
        const mapped = mapAiJdPayloadToResult(
          payload.data,
          deterministic,
          params.rawText,
          cleanTitle,
          cleanCompany
        );
        cachedJdResponses.set(reqKey, {
          expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS,
          data: mapped
        });
        return mapped;
      }

      if (response.status === 429) {
        rateLimited = true;
      } else if (response.status === 503 && payload?.code === "MISSING_API_KEY") {
        cachedHealth = { ok: true, geminiConfigured: false, checkedAt: Date.now() };
      }

      return {
        ...deterministic,
        analysisSource: "deterministic",
        analysisStatusNote:
          payload?.error ||
          "AI analysis is temporarily unavailable. Showing rule-based local extraction."
      };
    } catch (err: any) {
      const note =
        err?.name === "AbortError"
          ? "AI service timed out waiting on the model. Showing rule-based local extraction."
          : "Could not reach server AI endpoint. Showing rule-based local extraction.";
      return {
        ...deterministic,
        analysisSource: "deterministic",
        analysisStatusNote: note
      };
    } finally {
      clearTimeout(timeoutId);
    }
  })();

  inFlightJdRequests.set(reqKey, task);
  try {
    const result = await task;
    return { result, rateLimited };
  } finally {
    inFlightJdRequests.delete(reqKey);
  }
}

export interface ResumeApiCallOutcome {
  result: ResumeTestingResult;
  statusNotice: string | null;
  rateLimited: boolean;
}

export async function testResumeViaApi(params: {
  resumeText: string;
  fileName?: string;
  targetJd?: ResumeTestingTargetJd | null;
}): Promise<ResumeApiCallOutcome> {
  const cleanResume = stripUnsafeControlChars(params.resumeText).trim();
  const cleanJdText = params.targetJd?.rawDescription?.trim();
  const reqKey = makeRequestKey([
    cleanResume,
    params.fileName,
    params.targetJd?.jobTitle,
    params.targetJd?.companyName,
    cleanJdText
  ]);

  const existing = inFlightResumeRequests.get(reqKey);
  if (existing) {
    return existing;
  }

  const task = (async (): Promise<ResumeApiCallOutcome> => {
    const deterministicAudit = evaluateResumeDeterministic(
      cleanResume,
      params.targetJd,
      params.fileName
    );

    const health = await checkAiServiceHealth();
    if (!health.geminiConfigured) {
      const notice = health.unreachable
        ? "AI evaluation server was unreachable. Showing transparent rule-based structural audit."
        : "AI evaluation key is not configured on the server. Showing transparent rule-based structural audit.";
      return {
        result: { ...deterministicAudit, evaluationMode: "deterministic" },
        statusNotice: notice,
        rateLimited: false
      };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/resume/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          resumeText: cleanResume,
          fileName: params.fileName,
          targetJd: params.targetJd
            ? {
                jobTitle: params.targetJd.jobTitle,
                companyName: params.targetJd.companyName,
                rawDescription: params.targetJd.rawDescription
              }
            : undefined
        })
      });

      const payload = await response.json().catch(() => null);
      if (response.ok && payload?.ok && payload.data) {
        const aiData = payload.data;
        const mergedResult: ResumeTestingResult = {
          id: `rtest-ai-${Date.now()}`,
          sourceFileName: params.fileName,
          evaluationMode: "ai",
          overallScore:
            typeof aiData.overallScore === "number"
              ? Math.max(0, Math.min(100, Math.round(aiData.overallScore)))
              : deterministicAudit.overallScore,
          scoreExplanation:
            aiData.scoreExplanation || deterministicAudit.scoreExplanation,
          dimensions:
            Array.isArray(aiData.dimensions) && aiData.dimensions.length >= 5
              ? aiData.dimensions
              : deterministicAudit.dimensions,
          weakSections: Array.isArray(aiData.weakSections)
            ? aiData.weakSections
            : deterministicAudit.weakSections,
          missingInformation: Array.isArray(aiData.missingInformation)
            ? aiData.missingInformation
            : deterministicAudit.missingInformation,
          improvementSuggestions: Array.isArray(aiData.improvementSuggestions)
            ? aiData.improvementSuggestions
            : deterministicAudit.improvementSuggestions,
          bulletRewriteSuggestions: Array.isArray(aiData.bulletRewriteSuggestions)
            ? aiData.bulletRewriteSuggestions
            : deterministicAudit.bulletRewriteSuggestions,
          jdComparison: aiData.jdComparison || deterministicAudit.jdComparison,
          honestyDisclaimer: RESUME_HONESTY_DISCLAIMER,
          testedAt: new Date().toISOString()
        };
        return {
          result: mergedResult,
          statusNotice: null,
          rateLimited: false
        };
      }

      if (response.status === 503 && payload?.code === "MISSING_API_KEY") {
        cachedHealth = { ok: true, geminiConfigured: false, checkedAt: Date.now() };
      }

      return {
        result: { ...deterministicAudit, evaluationMode: "deterministic" },
        statusNotice:
          payload?.error ||
          "AI Resume Evaluation is currently unavailable; displaying transparent rule-based structural audit.",
        rateLimited: response.status === 429
      };
    } catch (err: any) {
      const msg =
        err?.name === "AbortError"
          ? "AI Resume Evaluation timed out waiting on the model service; displaying transparent rule-based structural audit."
          : err?.message ||
            "Could not reach server AI evaluation endpoint; displaying rule-based structural audit.";
      return {
        result: { ...deterministicAudit, evaluationMode: "deterministic" },
        statusNotice: msg,
        rateLimited: false
      };
    } finally {
      clearTimeout(timeoutId);
    }
  })();

  inFlightResumeRequests.set(reqKey, task);
  try {
    return await task;
  } finally {
    inFlightResumeRequests.delete(reqKey);
  }
}
