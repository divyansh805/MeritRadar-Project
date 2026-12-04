import mammoth from "mammoth";
import { extractTextFromPdf, MAX_RESUME_FILE_SIZE } from "@/src/lib/pdfExtractor";
import { MAX_AI_TEXT_LENGTH } from "@/src/lib/aiClient";

export interface ParsedDocumentResult {
  text: string;
  fileName: string;
  fileType: "pdf" | "docx" | "txt";
  pageCount?: number;
  wasTruncated?: boolean;
  originalLength?: number;
}

function finalizeDocumentText(rawText: string, emptyMessage: string): {
  text: string;
  wasTruncated: boolean;
  originalLength: number;
} {
  const cleaned = (rawText || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .trim();
  const alphaNumCount = (cleaned.match(/[A-Za-z0-9]/g) || []).length;
  if (cleaned.length < 20 || alphaNumCount < 10) {
    throw new Error(emptyMessage);
  }
  const originalLength = cleaned.length;
  const wasTruncated = originalLength > MAX_AI_TEXT_LENGTH;
  return {
    text: wasTruncated ? cleaned.slice(0, MAX_AI_TEXT_LENGTH).trimEnd() : cleaned,
    wasTruncated,
    originalLength
  };
}

/**
 * Validates and extracts plain text from an uploaded PDF, DOCX, or TXT/MD file.
 * Enforces file size limits, magic byte verification, 50,000-char caps, and minimum readable text checks.
 */
export async function parseDocumentFile(file: File): Promise<ParsedDocumentResult> {
  if (!file) {
    throw new Error("No file selected.");
  }

  if (file.size === 0) {
    throw new Error("The selected file is empty (0 bytes).");
  }

  if (file.size > MAX_RESUME_FILE_SIZE) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`File size (${sizeMb} MB) exceeds the 10MB upload limit.`);
  }

  const lower = (file.name || "").toLowerCase();
  const isPdf = lower.endsWith(".pdf") || file.type === "application/pdf";
  const isDocx =
    lower.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const isTxt =
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    file.type === "text/plain" ||
    file.type === "text/markdown";

  if (!isPdf && !isDocx && !isTxt) {
    throw new Error(
      "Unsupported file format. Upload a PDF (.pdf), Word (.docx), or Plain Text (.txt) file."
    );
  }

  if (isPdf) {
    const buffer = await file.arrayBuffer();
    const res = await extractTextFromPdf(buffer);
    const finalized = finalizeDocumentText(
      res.text,
      "No readable text was found inside this PDF document. Please paste your text directly."
    );
    return {
      text: finalized.text,
      fileName: file.name,
      fileType: "pdf",
      pageCount: res.pageCount,
      wasTruncated: finalized.wasTruncated,
      originalLength: finalized.originalLength
    };
  }

  if (isDocx) {
    const buffer = await file.arrayBuffer();
    const header = new Uint8Array(buffer.slice(0, 4));
    const isZipHeader =
      header.length >= 4 && header[0] === 0x50 && header[1] === 0x4b; // "PK"
    if (!isZipHeader) {
      throw new Error(
        "The uploaded .docx file appears invalid or corrupted. Please upload a valid Word (.docx) document."
      );
    }
    try {
      const result = await mammoth.extractRawText({ arrayBuffer: buffer });
      const finalized = finalizeDocumentText(
        result.value || "",
        "No readable text was found inside this Word document. Please paste your text directly."
      );
      return {
        text: finalized.text,
        fileName: file.name,
        fileType: "docx",
        wasTruncated: finalized.wasTruncated,
        originalLength: finalized.originalLength
      };
    } catch (err: any) {
      throw new Error(
        err?.message || "Could not read this Word (.docx) file. Please verify it is not corrupted."
      );
    }
  }

  const rawText = await file.text();
  const finalized = finalizeDocumentText(
    rawText,
    "The uploaded text file is empty or does not contain enough readable content."
  );

  return {
    text: finalized.text,
    fileName: file.name,
    fileType: "txt",
    wasTruncated: finalized.wasTruncated,
    originalLength: finalized.originalLength
  };
}
