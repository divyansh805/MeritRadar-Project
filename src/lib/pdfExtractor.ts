// Polyfill Promise.try if not natively supported in runtime
if (typeof (Promise as any).try !== "function") {
  (Promise as any).try = function (fn: any, ...args: any[]) {
    return new Promise((resolve) => resolve(fn(...args)));
  };
}

import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// Initialize worker source for browser environment
if (typeof window !== "undefined" && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
  } catch (err) {
    // Fallback if URL import fails in specific build environment
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }
}

export const MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
}

/**
 * Extracts readable plain text from a PDF file's ArrayBuffer.
 * Handles page iteration, spacing, encrypted PDFs, corrupted files, and blank/scanned documents.
 */
export async function extractTextFromPdf(arrayBuffer: ArrayBuffer): Promise<PdfExtractionResult> {
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error("The uploaded PDF file is empty (0 bytes).");
  }

  if (arrayBuffer.byteLength > MAX_RESUME_FILE_SIZE) {
    throw new Error("PDF file exceeds the maximum 10MB limit. Please upload a smaller file.");
  }

  // Check PDF signature: must start with "%PDF"
  const headerCheck = new Uint8Array(arrayBuffer.slice(0, 4));
  const isPdfHeader =
    headerCheck.length >= 4 &&
    headerCheck[0] === 0x25 && // %
    headerCheck[1] === 0x50 && // P
    headerCheck[2] === 0x44 && // D
    headerCheck[3] === 0x46;   // F

  if (!isPdfHeader) {
    throw new Error(
      "The uploaded file is not a valid PDF document. Please verify the file or paste the resume text directly."
    );
  }

  // Ensure workerSrc is set
  if (typeof window !== "undefined" && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
  }

  let loadingTask;
  try {
    const uint8Array = new Uint8Array(arrayBuffer);
    loadingTask = pdfjsLib.getDocument({
      data: uint8Array,
      useSystemFonts: true,
      disableFontFace: true
    });
  } catch (initErr: any) {
    throw new Error("Failed to initialize PDF parser: " + (initErr?.message || "Invalid PDF format"));
  }

  let pdfDoc;
  try {
    pdfDoc = await loadingTask.promise;
  } catch (err: any) {
    const message = err?.message?.toLowerCase() || "";
    if (message.includes("password") || err?.name === "PasswordException") {
      throw new Error("This PDF file is password protected. Please remove the password or paste your resume text directly.");
    }
    if (message.includes("invalid") || message.includes("corrupt") || err?.name === "InvalidPDFException") {
      throw new Error("The PDF file appears corrupted or invalid. Please check the file and try again.");
    }
    throw new Error(`Unable to read PDF file: ${err?.message || "Unrecognized error"}`);
  }

  const pageCount = pdfDoc.numPages;
  if (pageCount === 0) {
    throw new Error("The PDF file does not contain any pages.");
  }

  const fullTextParts: string[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    try {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      let lastY: number | null = null;
      let pageText = "";

      for (const item of textContent.items as any[]) {
        if (!("str" in item)) continue;
        const currentY = item.transform ? item.transform[5] : null;

        // If Y changed significantly, add newline
        if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 5) {
          pageText += "\n";
        } else if (pageText.length > 0 && !pageText.endsWith(" ") && !pageText.endsWith("\n") && item.str.length > 0) {
          pageText += " ";
        }

        pageText += item.str;
        lastY = currentY;
      }

      if (pageText.trim()) {
        fullTextParts.push(pageText.trim());
      }
    } catch (pageErr: any) {
      console.warn(`[PdfExtractor] Warning reading page ${pageNum}:`, pageErr);
      // Continue reading other pages if one fails
    }
  }

  const extractedText = fullTextParts.join("\n\n").trim();

  if (!extractedText || extractedText.length < 15) {
    throw new Error(
      "No readable text could be extracted from this PDF. If this is a scanned document or image, please paste your resume text directly."
    );
  }

  return {
    text: extractedText,
    pageCount
  };
}
