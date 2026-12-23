import { chatAsText, cleanAiItems, sentDay, type MessageForAI } from "@/lib/aiPrompt";
import { AiError, askAi, chosenProvider } from "@/lib/aiProviders";
import { allowVisit, visitorId } from "@/lib/rateLimit";

/*
  The AI step runs here, on the server, so the API key never reaches the phone.

  GET  /api/analyze   -> { enabled: boolean }  (is an AI key set up?)
  POST /api/analyze   -> { mode: "ai", items } on success
                         { mode: "off" }        when no AI is set up
                         { mode: "error", reason, message } when the AI call failed
                         (reason "limit": this visitor asked too often; see lib/rateLimit.ts)
  When it isn't "ai", the phone falls back to the keyword demo.
*/

export const maxDuration = 60; // seconds; a long chat can take a while

const MAX_CHARS = 400_000; // roughly 100K tokens; keeps one upload from costing much

export async function GET() {
  return Response.json({ enabled: chosenProvider() !== null });
}

export async function POST(request: Request) {
  const provider = chosenProvider();
  if (!provider) return Response.json({ mode: "off" });

  let messages: MessageForAI[];
  try {
    const body = (await request.json()) as { messages?: MessageForAI[] };
    messages = Array.isArray(body.messages) ? body.messages : [];
  } catch {
    return Response.json({ mode: "error", reason: "other", message: "Bad request." }, { status: 400 });
  }

  const chatText = chatAsText(messages);
  if (chatText.length > MAX_CHARS) {
    return Response.json({ mode: "error", reason: "other", message: "This chat is too long." }, { status: 413 });
  }
  if (messages.length === 0) return Response.json({ mode: "ai", items: [] });

  if (!allowVisit(visitorId(request))) {
    return Response.json({ mode: "error", reason: "limit" }, { status: 429 });
  }

  try {
    const answer = await askAi(provider, chatText);
    const sentOn = new Map<number, string>();
    for (const m of messages) {
      const d = typeof m.time === "string" ? sentDay(m.time) : null;
      if (d) sentOn.set(m.id, d);
    }
    const items = cleanAiItems(answer, new Set(messages.map((m) => m.id)), sentOn);
    return Response.json({ mode: "ai", items });
  } catch (error) {
    const reason = error instanceof AiError ? error.reason : "other";
    console.error(`AI analysis failed (${provider}, ${reason}):`, error instanceof Error ? error.message : error);
    return Response.json({ mode: "error", reason });
  }
}
