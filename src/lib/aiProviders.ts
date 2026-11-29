import Anthropic from "@anthropic-ai/sdk";
import { ANSWER_SCHEMA, INSTRUCTIONS } from "./aiPrompt";

/*
  SERVER ONLY: this file reads secret API keys, so only the API route
  (src/app/api/analyze/route.ts) imports it. Never import it from a screen.

  Which AI is used is decided by settings (environment variables), not code:

    AI_PROVIDER        "claude" or "gemini". Optional: if left out, the
                       provider whose key is set is used.
    AI_MODEL           Which model of that provider to use. Optional for
                       Claude (default below), required for Gemini.
    ANTHROPIC_API_KEY  Key from console.anthropic.com (for Claude)
    GEMINI_API_KEY     Key from aistudio.google.com (for Gemini)

  With no key set, AI is off and the app uses the keyword demo.
*/

export type Provider = "claude" | "gemini";

/** A problem the phone can explain to the parent. */
export class AiError extends Error {
  constructor(
    public reason: "credits" | "key" | "busy" | "setup" | "other",
    message: string,
  ) {
    super(message);
  }
}

const DEFAULT_CLAUDE_MODEL = "claude-opus-5-5";

/** Which provider to use, or null when AI is switched off. */
export function chosenProvider(): Provider | null {
  const wanted = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (wanted === "claude" || wanted === "gemini") return wanted;
  if (process.env.ANTHROPIC_API_KEY) return "claude";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

/** Sends the chat to the chosen AI and returns its parsed JSON answer. */
export async function askAi(provider: Provider, chatText: string): Promise<unknown> {
  const model = process.env.AI_MODEL?.trim();
  return provider === "claude" ? askClaude(chatText, model || DEFAULT_CLAUDE_MODEL) : askGemini(chatText, model);
}

// ---------- Claude (Anthropic) ----------

async function askClaude(chatText: string, model: string): Promise<unknown> {
  if (!process.env.ANTHROPIC_API_KEY) throw new AiError("setup", "ANTHROPIC_API_KEY is not set.");
  const client = new Anthropic(); // reads ANTHROPIC_API_KEY

  try {
    const response = await client.messages
      .stream({
        model,
        max_tokens: 16000,
        system: INSTRUCTIONS,
        messages: [{ role: "user", content: `Here is the chat:\n\n${chatText}` }],
        output_config: { format: { type: "json_schema", schema: ANSWER_SCHEMA } },
      })
      .finalMessage();

    if (response.stop_reason === "refusal") throw new AiError("other", "The AI declined to analyse this chat.");
    if (response.stop_reason === "max_tokens") throw new AiError("other", "The AI's answer was cut off.");
    const text = response.content.map((block) => (block.type === "text" ? block.text : "")).join("");
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof AiError) throw error;
    if (error instanceof Anthropic.APIError) {
      if (error.status === 402 || /credit balance/i.test(error.message)) throw new AiError("credits", error.message);
      if (error.status === 401 || error.status === 403) throw new AiError("key", error.message);
      if (error.status === 429 || error.status === 529 || (error.status ?? 0) >= 500) throw new AiError("busy", error.message);
    }
    throw new AiError("other", error instanceof Error ? error.message : String(error));
  }
}

// ---------- Gemini (Google) ----------

async function askGemini(chatText: string, model: string | undefined): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiError("setup", "GEMINI_API_KEY is not set.");
  if (!model) throw new AiError("setup", "Set AI_MODEL to the Gemini model to use.");

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `${INSTRUCTIONS}\n\nAnswer with JSON matching this schema:\n${JSON.stringify(ANSWER_SCHEMA)}` }] },
      contents: [{ role: "user", parts: [{ text: `Here is the chat:\n\n${chatText}` }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    if (response.status === 401 || response.status === 403) throw new AiError("key", detail);
    if (response.status === 429 || response.status >= 500) throw new AiError("busy", detail);
    throw new AiError("other", detail);
  }

  const data = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError("other", "Gemini's answer wasn't valid JSON.");
  }
}
