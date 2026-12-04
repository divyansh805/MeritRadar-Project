import express from "express";
import type { NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import {
  analyzeJobDescriptionWithGemini,
  GeminiServiceError,
  testResumeWithGemini
} from "./geminiService.ts";

export const MAX_AI_TEXT_LENGTH = 50000;
export const MIN_JD_TEXT_LENGTH = 20;
export const MIN_RESUME_TEXT_LENGTH = 30;
export const AI_RATE_LIMIT_MAX = 10;
export const AI_RATE_LIMIT_WINDOW_MS = 60 * 1000;

export interface ApiAppDependencies {
  analyzeJdFn?: typeof analyzeJobDescriptionWithGemini;
  testResumeFn?: typeof testResumeWithGemini;
  isGeminiConfiguredFn?: () => boolean;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function stripUnsafeControlChars(text: string): string {
  // Keep standard whitespace (\t, \n, \r) while removing null bytes / control noise
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function hasMeaningfulTextContent(text: string): boolean {
  const letters = (text.match(/[a-zA-Z]/g) || []).length;
  const words = text
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter((w) => w.length >= 2);
  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  return letters >= 5 && uniqueWords.size >= 3;
}

export function validateTextInput(
  rawValue: unknown,
  fieldLabel: string,
  minLength: number,
  maxLength = MAX_AI_TEXT_LENGTH
): { ok: true; text: string } | { ok: false; status: number; code: string; error: string } {
  if (typeof rawValue !== "string") {
    return {
      ok: false,
      status: 400,
      code: "INVALID_INPUT",
      error: `${fieldLabel} must be provided as plain text.`
    };
  }

  const sanitized = stripUnsafeControlChars(rawValue).trim();
  if (sanitized.length === 0) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_INPUT",
      error: `${fieldLabel} cannot be empty.`
    };
  }

  if (sanitized.length > maxLength) {
    return {
      ok: false,
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      error: `${fieldLabel} exceeds maximum allowed length (${maxLength.toLocaleString()} characters).`
    };
  }

  if (sanitized.length < minLength) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_INPUT",
      error: `${fieldLabel} must be at least ${minLength} characters.`
    };
  }

  if (!hasMeaningfulTextContent(sanitized)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_INPUT",
      error: `${fieldLabel} does not appear to contain readable text. Please provide meaningful content.`
    };
  }

  return { ok: true, text: sanitized };
}

function defaultIsGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "MY_GEMINI_API_KEY");
}

export function createApiApp(deps: ApiAppDependencies = {}) {
  const app = express();
  const isProduction = process.env.NODE_ENV === "production";
  const analyzeJdFn = deps.analyzeJdFn || analyzeJobDescriptionWithGemini;
  const testResumeFn = deps.testResumeFn || testResumeWithGemini;
  const isGeminiConfiguredFn = deps.isGeminiConfiguredFn || defaultIsGeminiConfigured;

  app.use(express.json({ limit: "2mb" }));

  // Return clean JSON on malformed JSON or oversized HTTP bodies
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({
        error: "Malformed JSON request payload.",
        code: "INVALID_JSON"
      });
    }
    if (
      typeof err === "object" &&
      err !== null &&
      "type" in err &&
      (err as { type?: string }).type === "entity.too.large"
    ) {
      return res.status(413).json({
        error: "Request payload exceeds the maximum allowed size.",
        code: "PAYLOAD_TOO_LARGE"
      });
    }
    return next(err);
  });

  // Rate limiting applied specifically to AI analysis endpoints (10 req / minute per IP)
  const aiRateLimiter = rateLimit({
    windowMs: deps.rateLimitWindowMs ?? AI_RATE_LIMIT_WINDOW_MS,
    limit: deps.rateLimitMax ?? AI_RATE_LIMIT_MAX,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error:
        "Rate limit exceeded: maximum 10 AI analysis requests per minute per IP. Please try again shortly.",
      code: "RATE_LIMIT_EXCEEDED"
    }
  });

  // Health & AI capability check (unrestricted)
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: isGeminiConfiguredFn(),
      environment: isProduction ? "production" : "development"
    });
  });

  // Server-side JD intelligence extraction via Gemini API
  app.post("/api/jd/analyze", aiRateLimiter, async (req: Request, res: Response) => {
    try {
      if (!isPlainObject(req.body)) {
        return res.status(400).json({
          error: "Malformed request body. Expected a JSON object.",
          code: "INVALID_INPUT"
        });
      }

      const jdValidation = validateTextInput(
        req.body.rawText,
        "Job description text",
        MIN_JD_TEXT_LENGTH,
        MAX_AI_TEXT_LENGTH
      );
      if (!jdValidation.ok) {
        return res.status(jdValidation.status).json({
          error: jdValidation.error,
          code: jdValidation.code
        });
      }

      if (req.body.titleHint !== undefined && typeof req.body.titleHint !== "string") {
        return res.status(400).json({
          error: "Optional titleHint must be a string.",
          code: "INVALID_INPUT"
        });
      }
      if (req.body.companyHint !== undefined && typeof req.body.companyHint !== "string") {
        return res.status(400).json({
          error: "Optional companyHint must be a string.",
          code: "INVALID_INPUT"
        });
      }

      const titleHint =
        typeof req.body.titleHint === "string"
          ? stripUnsafeControlChars(req.body.titleHint).trim().slice(0, 160) || undefined
          : undefined;
      const companyHint =
        typeof req.body.companyHint === "string"
          ? stripUnsafeControlChars(req.body.companyHint).trim().slice(0, 160) || undefined
          : undefined;

      const result = await analyzeJdFn({
        rawText: jdValidation.text,
        titleHint,
        companyHint
      });
      return res.json({ ok: true, data: result });
    } catch (err: unknown) {
      if (err instanceof GeminiServiceError) {
        return res.status(err.status).json({ error: err.message, code: err.code });
      }
      const message = err instanceof Error ? err.message : "Failed to analyse job description.";
      return res.status(500).json({ error: message, code: "INTERNAL_ERROR" });
    }
  });

  // Server-side Resume Testing & JD-Based Resume Testing via Gemini API
  app.post("/api/resume/test", aiRateLimiter, async (req: Request, res: Response) => {
    try {
      if (!isPlainObject(req.body)) {
        return res.status(400).json({
          error: "Malformed request body. Expected a JSON object.",
          code: "INVALID_INPUT"
        });
      }

      const resumeValidation = validateTextInput(
        req.body.resumeText,
        "Resume text",
        MIN_RESUME_TEXT_LENGTH,
        MAX_AI_TEXT_LENGTH
      );
      if (!resumeValidation.ok) {
        return res.status(resumeValidation.status).json({
          error: resumeValidation.error,
          code: resumeValidation.code
        });
      }

      if (req.body.fileName !== undefined && typeof req.body.fileName !== "string") {
        return res.status(400).json({
          error: "Optional fileName must be a string.",
          code: "INVALID_INPUT"
        });
      }

      const fileName =
        typeof req.body.fileName === "string"
          ? stripUnsafeControlChars(req.body.fileName).trim().slice(0, 200) || undefined
          : undefined;

      let targetJd:
        | {
            jobTitle: string;
            companyName: string;
            rawDescription: string;
          }
        | undefined;

      if (req.body.targetJd !== undefined && req.body.targetJd !== null) {
        if (!isPlainObject(req.body.targetJd)) {
          return res.status(400).json({
            error: "Malformed targetJd object in request payload.",
            code: "INVALID_INPUT"
          });
        }
        const targetJdValidation = validateTextInput(
          req.body.targetJd.rawDescription,
          "Target job description",
          MIN_JD_TEXT_LENGTH,
          MAX_AI_TEXT_LENGTH
        );
        if (!targetJdValidation.ok) {
          return res.status(targetJdValidation.status).json({
            error: targetJdValidation.error,
            code: targetJdValidation.code
          });
        }

        targetJd = {
          jobTitle:
            typeof req.body.targetJd.jobTitle === "string" && req.body.targetJd.jobTitle.trim()
              ? stripUnsafeControlChars(req.body.targetJd.jobTitle).trim().slice(0, 160)
              : "Target Role",
          companyName:
            typeof req.body.targetJd.companyName === "string" &&
            req.body.targetJd.companyName.trim()
              ? stripUnsafeControlChars(req.body.targetJd.companyName).trim().slice(0, 160)
              : "Target Company",
          rawDescription: targetJdValidation.text.slice(0, 20000)
        };
      }

      const result = await testResumeFn({
        resumeText: resumeValidation.text,
        fileName,
        targetJd
      });
      return res.json({ ok: true, data: result });
    } catch (err: unknown) {
      if (err instanceof GeminiServiceError) {
        return res.status(err.status).json({ error: err.message, code: err.code });
      }
      const message = err instanceof Error ? err.message : "Failed to evaluate resume.";
      return res.status(500).json({ error: message, code: "INTERNAL_ERROR" });
    }
  });

  return app;
}
