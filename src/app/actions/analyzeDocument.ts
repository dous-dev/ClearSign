"use server";

import type { AnalysisResult } from "@/types/database";
import { validatePdfFile } from "@/lib/pdf/validateFile";
import { extractTextFromPdf } from "@/lib/pdf/extractText";
import { analyzeWithAI } from "@/lib/ai/analyzeWithAI";

export interface AnalyzeDocumentResult {
  data?: AnalysisResult;
  error?: string;
  rawText?: string;
  debug?: {
    pageCount: number;
    characterCount: number;
    preview: string;
  };
}

/**
 * Server Action: receives a PDF FormData, extracts text, calls AI, returns structured result.
 * Runs exclusively on the server — API keys are never exposed to the client.
 */
export async function analyzeDocument(
  formData: FormData
): Promise<AnalyzeDocumentResult> {
  // ── 1. Validate the uploaded file ────────────────────────────────────────
  const file = formData.get("pdf") as File | null;
  const validationError = validatePdfFile(file);

  if (validationError || !file) {
    return { error: validationError?.message ?? "Nieprawidłowy plik." };
  }

  // ── 2. Convert File → Buffer ──────────────────────────────────────────────
  let buffer: Buffer;
  try {
    const arrayBuffer = await file.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
  } catch {
    return { error: "Nie udało się odczytać przesłanego pliku. Spróbuj ponownie." };
  }

  // ── 3. Extract text from PDF ──────────────────────────────────────────────
  const extraction = await extractTextFromPdf(buffer);

  if (!extraction.ok) {
    return { error: extraction.error.message };
  }

  const { text, pageCount, characterCount, preview } = extraction.result;

  // ── 4. Analyse with AI ────────────────────────────────────────────────────
  const aiResult = await analyzeWithAI(text, file.name);

  if (!aiResult.ok) {
    return { error: aiResult.error };
  }

  return {
    data: aiResult.result,
    rawText: text,
    debug: { pageCount, characterCount, preview },
  };
}
