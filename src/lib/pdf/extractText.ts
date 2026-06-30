import pdfParse from "pdf-parse";

export interface PdfExtractResult {
  text: string;
  pageCount: number;
  preview: string;
  characterCount: number;
}

export interface PdfExtractError {
  code: "EMPTY_FILE" | "INVALID_PDF" | "NO_TEXT" | "TOO_LARGE" | "PARSE_ERROR";
  message: string;
}

const MAX_CHARS_FOR_AI = 80_000;

/**
 * Extracts plain text from a PDF buffer on the server side.
 * Handles encrypted PDFs, image-only PDFs, and malformed files gracefully.
 */
export async function extractTextFromPdf(
  buffer: Buffer
): Promise<{ ok: true; result: PdfExtractResult } | { ok: false; error: PdfExtractError }> {
  if (!buffer || buffer.length === 0) {
    return {
      ok: false,
      error: { code: "EMPTY_FILE", message: "Plik jest pusty lub uszkodzony." },
    };
  }

  // Verify PDF magic bytes (%PDF-)
  const magic = buffer.subarray(0, 5).toString("ascii");
  if (!magic.startsWith("%PDF")) {
    return {
      ok: false,
      error: {
        code: "INVALID_PDF",
        message: "Przesłany plik nie jest prawidłowym dokumentem PDF.",
      },
    };
  }

  let parsed: Awaited<ReturnType<typeof pdfParse>>;

  try {
    parsed = await pdfParse(buffer, {
      // Disable rendering — we only need raw text
      max: 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    // Encrypted / password-protected PDF
    if (message.toLowerCase().includes("password") || message.toLowerCase().includes("encrypt")) {
      return {
        ok: false,
        error: {
          code: "INVALID_PDF",
          message:
            "Dokument PDF jest zaszyfrowany. Usuń hasło przed przesłaniem.",
        },
      };
    }

    return {
      ok: false,
      error: {
        code: "PARSE_ERROR",
        message: "Nie udało się odczytać pliku PDF. Upewnij się, że plik nie jest uszkodzony.",
      },
    };
  }

  const rawText = parsed.text ?? "";
  const cleaned = cleanExtractedText(rawText);

  if (cleaned.length < 50) {
    return {
      ok: false,
      error: {
        code: "NO_TEXT",
        message:
          "Dokument nie zawiera tekstu możliwego do odczytania. " +
          "Prawdopodobnie jest to skan — ClearSign AI wymaga PDF z warstwą tekstową (nie obraz).",
      },
    };
  }

  // Truncate if too large for the AI context window
  const textForAi =
    cleaned.length > MAX_CHARS_FOR_AI
      ? cleaned.slice(0, MAX_CHARS_FOR_AI) +
        "\n\n[UWAGA: Dokument został skrócony do pierwszych 80 000 znaków ze względu na ograniczenia modelu AI.]"
      : cleaned;

  return {
    ok: true,
    result: {
      text: textForAi,
      pageCount: parsed.numpages ?? 1,
      preview: cleaned.slice(0, 500),
      characterCount: cleaned.length,
    },
  };
}

/**
 * Normalises whitespace and removes common PDF extraction artefacts.
 */
function cleanExtractedText(raw: string): string {
  return raw
    // Collapse runs of 3+ blank lines into a single blank line
    .replace(/\n{3,}/g, "\n\n")
    // Remove null bytes and other control chars (except newlines and tabs)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    // Collapse runs of spaces/tabs within a line (preserve newlines)
    .replace(/[ \t]{2,}/g, " ")
    // Trim leading/trailing whitespace from each line
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}
