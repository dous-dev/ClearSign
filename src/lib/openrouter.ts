import OpenAI from "openai";

/**
 * OpenRouter client — uses the OpenAI SDK with a custom baseURL.
 * OpenRouter is fully compatible with the OpenAI Chat Completions API.
 *
 * SECURITY: This file is imported ONLY in Server Actions / Route Handlers.
 * The API key is never exposed to the browser.
 *
 * Docs: https://openrouter.ai/docs
 */
export const openrouter = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY!,
  baseURL: process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
  defaultHeaders: {
    // Required by OpenRouter for model leaderboard attribution
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    "X-Title": "ClearSign AI",
  },
});

export const OPENROUTER_MODEL =
  process.env.OPENROUTER_MODEL ?? "google/gemini-2.5-pro";
