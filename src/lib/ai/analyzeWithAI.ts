"use server";

import { openrouter, OPENROUTER_MODEL } from "@/lib/openrouter";
import type { AnalysisResult } from "@/types/database";

interface AIAnalysisSuccess {
  ok: true;
  result: AnalysisResult;
}

interface AIAnalysisError {
  ok: false;
  error: string;
}

const SYSTEM_PROMPT = `Jesteś ekspertem prawnym specjalizującym się w analizie umów dla zwykłych ludzi.
Twoim zadaniem jest przeanalizować dostarczony tekst dokumentu prawnego i zwrócić wyniki WYŁĄCZNIE jako poprawny obiekt JSON.

Zasady:
- Pisz po polsku.
- Bądź konkretny, używaj prostego języka zrozumiałego dla osoby bez wykształcenia prawniczego.
- Cytaty z umowy przepisuj DOSŁOWNIE z oryginalnego tekstu (pole "quote").
- Dla każdego red flaga i ukrytego kosztu podaj KONKRETNY cytat z dokumentu.
- Pole "recommendation" powinno zawierać konkretne działanie, które użytkownik może podjąć.
- Oceniaj ryzyko uczciwie — nie dramatyzuj, ale nie bagatelizuj.
- Zwróć TYLKO JSON, bez żadnego tekstu przed ani po nim.`;

const USER_PROMPT_TEMPLATE = (documentText: string, fileName: string) => `
Przeanalizuj poniższy dokument prawny i zwróć wynik jako JSON zgodny z podanym schematem.

Nazwa pliku: ${fileName}

Tekst dokumentu:
---
${documentText}
---

Zwróć dokładnie taki JSON (bez żadnego tekstu poza nim):
{
  "summary": "string — podsumowanie dokumentu w 3-5 zdaniach prostym językiem",
  "document_type": "string — typ dokumentu, np. 'Umowa najmu lokalu mieszkalnego'",
  "overall_risk_level": "low | medium | high | critical",
  "pros": [
    {
      "title": "string — krótki tytuł zalety",
      "description": "string — wyjaśnienie prostym językiem"
    }
  ],
  "red_flags": [
    {
      "title": "string — krótki tytuł problemu",
      "description": "string — wyjaśnienie dlaczego to jest problemem",
      "severity": "low | medium | high | critical",
      "quote": "string — dosłowny cytat z dokumentu lub pusty string jeśli brak",
      "recommendation": "string — konkretne zalecenie dla użytkownika"
    }
  ],
  "hidden_costs": [
    {
      "title": "string — nazwa ukrytego kosztu",
      "description": "string — wyjaśnienie",
      "estimated_impact": "string — np. '2400 zł / rok' lub 'trudny do oszacowania'",
      "quote": "string — dosłowny cytat z dokumentu"
    }
  ],
  "recommended_actions": [
    "string — konkretne działanie dla użytkownika"
  ],
  "analyzed_at": "${new Date().toISOString()}"
}`;

/**
 * Sends extracted document text to OpenRouter and parses the structured JSON response.
 * All AI logic is server-side only.
 */
export async function analyzeWithAI(
  documentText: string,
  fileName: string
): Promise<AIAnalysisSuccess | AIAnalysisError> {
  if (!process.env.OPENROUTER_API_KEY) {
    return {
      ok: false,
      error:
        "Brak klucza API. Skonfiguruj zmienną OPENROUTER_API_KEY w pliku .env.local.",
    };
  }

  let rawContent: string;

  try {
    const completion = await openrouter.chat.completions.create({
      model: OPENROUTER_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: USER_PROMPT_TEMPLATE(documentText, fileName),
        },
      ],
      temperature: 0.2,
      max_tokens: 16000,
    });

    rawContent = completion.choices[0]?.message?.content ?? "";
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    if (message.includes("401") || message.includes("auth")) {
      return {
        ok: false,
        error: "Nieprawidłowy klucz API OpenRouter. Sprawdź wartość OPENROUTER_API_KEY.",
      };
    }
    if (message.includes("429") || message.includes("rate")) {
      return {
        ok: false,
        error: "Przekroczono limit zapytań do API. Poczekaj chwilę i spróbuj ponownie.",
      };
    }
    if (message.includes("context") || message.includes("token")) {
      return {
        ok: false,
        error:
          "Dokument jest zbyt długi dla wybranego modelu. Spróbuj z krótszym dokumentem.",
      };
    }

    return {
      ok: false,
      error: `Błąd połączenia z AI: ${message}`,
    };
  }

  // ── Parse and validate the JSON response ─────────────────────────────────
  if (!rawContent || rawContent.trim() === "") {
    return { ok: false, error: "Model AI zwrócił pustą odpowiedź. Spróbuj ponownie." };
  }

  // Log first 500 chars of raw response to help diagnose format issues
  console.log("[ClearSign AI] Raw model response (first 500 chars):", rawContent.slice(0, 500));

  let parsed: unknown;
  try {
    parsed = extractJson(rawContent);
  } catch {
    console.error("[ClearSign AI] Failed to parse JSON. Full raw response:\n", rawContent);
    return {
      ok: false,
      error:
        "Model AI zwrócił nieprawidłowy format JSON. Spróbuj ponownie lub zmień model w konfiguracji.",
    };
  }

  const validated = validateAnalysisResult(parsed);
  if (!validated) {
    return {
      ok: false,
      error: "Odpowiedź AI jest niekompletna. Spróbuj ponownie.",
    };
  }

  return { ok: true, result: validated };
}

/**
 * Extracts and parses a JSON object from a model response that may contain
 * markdown code fences, explanatory text, or other noise before/after the JSON.
 * Strategy: try in order —
 *   1. Strip ```json … ``` fences and parse directly
 *   2. Find the first { and last } and parse the substring
 *   3. Throw if nothing works
 */
function extractJson(raw: string): unknown {
  // 1. Strip markdown code fences (handle optional leading whitespace/newline before ```)
  const stripped = raw
    .replace(/^\s*```json\s*/i, "")
    .replace(/^\s*```\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    // 2. Fallback: find the outermost { … } object in the raw string
    const firstBrace = raw.indexOf("{");
    const lastBrace = raw.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const jsonSubstring = raw.slice(firstBrace, lastBrace + 1);
      return JSON.parse(jsonSubstring);
    }
    throw new Error("No JSON object found in response");
  }
}

/**
 * Runtime type guard — ensures the AI response matches our AnalysisResult shape.
 * Fills in sensible defaults for optional/missing fields.
 */
function validateAnalysisResult(raw: unknown): AnalysisResult | null {
  if (typeof raw !== "object" || raw === null) return null;

  const obj = raw as Record<string, unknown>;

  if (typeof obj.summary !== "string" || obj.summary.trim() === "") return null;
  if (typeof obj.document_type !== "string") obj.document_type = "Dokument prawny";

  const validRiskLevels = ["low", "medium", "high", "critical"];
  if (!validRiskLevels.includes(obj.overall_risk_level as string)) {
    obj.overall_risk_level = "medium";
  }

  return {
    summary: String(obj.summary),
    document_type: String(obj.document_type),
    overall_risk_level: obj.overall_risk_level as AnalysisResult["overall_risk_level"],
    pros: Array.isArray(obj.pros) ? obj.pros.map(normalizePro) : [],
    red_flags: Array.isArray(obj.red_flags) ? obj.red_flags.map(normalizeRedFlag) : [],
    hidden_costs: Array.isArray(obj.hidden_costs)
      ? obj.hidden_costs.map(normalizeHiddenCost)
      : [],
    recommended_actions: Array.isArray(obj.recommended_actions)
      ? obj.recommended_actions.map(String)
      : [],
    analyzed_at: typeof obj.analyzed_at === "string" ? obj.analyzed_at : new Date().toISOString(),
  };
}

function normalizePro(raw: unknown) {
  const o = (raw ?? {}) as Record<string, unknown>;
  return {
    title: String(o.title ?? ""),
    description: String(o.description ?? ""),
  };
}

function normalizeRedFlag(raw: unknown) {
  const o = (raw ?? {}) as Record<string, unknown>;
  const validSeverities = ["low", "medium", "high", "critical"];
  return {
    title: String(o.title ?? ""),
    description: String(o.description ?? ""),
    severity: validSeverities.includes(o.severity as string)
      ? (o.severity as "low" | "medium" | "high" | "critical")
      : "medium",
    quote: String(o.quote ?? ""),
    recommendation: String(o.recommendation ?? ""),
  };
}

function normalizeHiddenCost(raw: unknown) {
  const o = (raw ?? {}) as Record<string, unknown>;
  return {
    title: String(o.title ?? ""),
    description: String(o.description ?? ""),
    estimated_impact: String(o.estimated_impact ?? "Brak danych"),
    quote: String(o.quote ?? ""),
  };
}
