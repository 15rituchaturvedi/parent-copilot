import { findActionItems } from "./mockAnalyze";
import type { MessageForAI } from "./aiPrompt";
import type { ActionItem, ChatMessage } from "./types";
import { startOfDay, toIsoDate } from "./dates";

/*
  The analysis step the screens call.

  It asks the server's AI (src/app/api/analyze/route.ts). If no AI is set up,
  or the AI call fails (for example the credits ran out), it falls back to the
  keyword demo in mockAnalyze.ts, so the app always shows something.
*/

export type AnalysisResult = {
  items: ActionItem[];
  mode: "ai" | "demo";
  problem: string | null; // why AI wasn't used, in words for the parent
};

const MAX_CHARS = 380_000; // stay under the server's limit; the newest messages are kept

const PROBLEMS: Record<string, string> = {
  credits: "AI analysis is paused because the AI credits have run out.",
  key: "AI analysis isn't set up correctly (the API key was refused).",
  busy: "The AI service is busy right now. Try again in a few minutes.",
  setup: "AI analysis isn't fully set up yet.",
  limit: "You've analysed a lot of chats in the last hour. Try again in an hour.",
  other: "AI analysis didn't work for this chat.",
};

/** Asks the server whether an AI key is set up. */
export async function isAiEnabled(): Promise<boolean> {
  try {
    const response = await fetch("/api/analyze");
    return ((await response.json()) as { enabled?: boolean }).enabled === true;
  } catch {
    return false;
  }
}

/** Only the most recent days of the chat are analysed: faster, cheaper, and old news rarely matters. */
export const RECENT_DAYS = 30;

/**
 * Messages from the last `days` days, counted back from `until`: today for a parent's
 * own chat, or the chat's last message for the built-in sample (its dates are fixed).
 */
export function recentMessages(messages: ChatMessage[], days = RECENT_DAYS, until?: Date): ChatMessage[] {
  if (messages.length === 0) return messages;
  const end = until ?? messages[messages.length - 1].sentAt;
  const cutoff = startOfDay(end).getTime() - days * 24 * 60 * 60 * 1000;
  return messages.filter((m) => m.sentAt.getTime() >= cutoff);
}

/**
 * Leaves out items dated before the window, e.g. a message this month that mentions
 * an old trip. Items with no date are kept.
 */
export function dropOldItems(items: ActionItem[], until: Date, days = RECENT_DAYS): ActionItem[] {
  const cutoff = toIsoDate(new Date(until.getFullYear(), until.getMonth(), until.getDate() - days));
  return items.filter((i) => !i.date || i.date >= cutoff);
}

export async function analyzeChat(messages: ChatMessage[]): Promise<AnalysisResult> {
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: messagesForAI(messages) }),
    });
    const data = (await response.json()) as { mode?: string; items?: ActionItem[]; reason?: string };
    if (data.mode === "ai" && Array.isArray(data.items)) return { items: data.items, mode: "ai", problem: null };
    if (data.mode === "off") return demo(messages, null);
    return demo(messages, PROBLEMS[data.reason ?? "other"] ?? PROBLEMS.other);
  } catch {
    return demo(messages, "Couldn't reach the AI service. Check your internet connection.");
  }
}

async function demo(messages: ChatMessage[], problem: string | null): Promise<AnalysisResult> {
  await new Promise((resolve) => setTimeout(resolve, 800)); // so the "Find what matters" step is visible
  return { items: findActionItems(messages), mode: "demo", problem };
}

/** Keeps real messages only, newest last, and trims the oldest if the chat is very long. */
export function messagesForAI(messages: ChatMessage[]): MessageForAI[] {
  const result: MessageForAI[] = [];
  let chars = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.isSystem || m.isMedia || !m.sender) continue;
    const item = { id: m.id, time: formatTime(m.sentAt), sender: m.sender, text: m.text };
    chars += item.time.length + item.sender.length + item.text.length + 12;
    if (chars > MAX_CHARS) break;
    result.unshift(item);
  }
  return result;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n: number) => String(n).padStart(2, "0");

/** "Sun 22/11/2026 18:05": weekday included so the AI can work out "on Thursday". */
function formatTime(d: Date): string {
  return `${WEEKDAYS[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
