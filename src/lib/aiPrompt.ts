import type { ActionItem, Category } from "./types";

/*
  Everything the AI step needs that doesn't depend on which AI model is used:
  the instructions, the shape of the answer, and a check of what comes back.
  The code that calls a specific model is in aiProviders.ts.
*/

/** One chat message, as the phone sends it to the server. */
export type MessageForAI = {
  id: number;
  time: string; // e.g. "Sun 22/11/2026 18:05"
  sender: string;
  text: string;
};

export const CATEGORIES: Category[] = ["deadline", "event", "bring", "form", "payment", "homework", "schedule_change", "reminder"];

export const INSTRUCTIONS = `You help a busy parent keep up with their child's school WhatsApp group.
Read the chat and answer one question: "Is there anything in this chat I need to know or do?"

Return only things that matter to a parent: deadlines, events, things to bring or wear,
forms or permission slips, payments, homework, schedule changes, and important reminders.
Leave out greetings, thank-yous, chit-chat, jokes, and questions that nobody answered with an instruction.

Rules:
- Dates in this chat are written day first (DD/MM/YYYY).
- Work out real dates. "Tomorrow" or "on Thursday" means relative to the day that message was sent.
- If a message gives a day and month but no year (for example "5th January"), use the year that makes
  it the next such date after the message was sent. Never use a year from your own knowledge.
- If a later message changes an earlier one (for example the day moves), return ONE item with the
  new date, and put the old day or date in "changedFrom" (for example "Thursday" or "5 Dec").
- A cancellation or postponement ("Tomorrow's sports day is cancelled") is its own item, with the
  date of the event it cancels and the word "cancelled" or "postponed" in the title.
- "isDueDate" is true when the parent must do something BY the date (pay, submit, return),
  and false when something happens ON the date (an event, a holiday).
- "action" is one short, plain sentence telling the parent what to do.
- "title" is 2 to 4 words, like "Costume Day" or "Library books due".
- "sourceMessageIds" lists the ids of the messages the item comes from, most recent first. Use only ids from the chat.
- If nothing matters, return an empty list.`;

/** The answer shape, as JSON Schema. Both Claude and Gemini are asked for this. */
export const ANSWER_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          category: { type: "string", enum: CATEGORIES },
          date: { anyOf: [{ type: "string", format: "date" }, { type: "null" }] },
          isDueDate: { type: "boolean" },
          action: { type: "string" },
          changedFrom: { anyOf: [{ type: "string" }, { type: "null" }] },
          sourceMessageIds: { type: "array", items: { type: "integer" } },
        },
        required: ["title", "category", "date", "isDueDate", "action", "changedFrom", "sourceMessageIds"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
};

/** Turns the messages into plain text lines, like "[12] Sun 22/11/2026 18:05 Ms Rao: Costume day is on Thursday". */
export function chatAsText(messages: MessageForAI[]): string {
  return messages.map((m) => `[${m.id}] ${m.time} ${m.sender}: ${m.text}`).join("\n");
}

/**
 * Checks the AI's answer and turns it into ActionItems.
 * Anything malformed is dropped instead of breaking the app.
 */
export function cleanAiItems(answer: unknown, knownIds: Set<number>, sentOn?: Map<number, string>): ActionItem[] {
  const list = (answer as { items?: unknown })?.items;
  if (!Array.isArray(list)) return [];

  const items: ActionItem[] = [];
  for (const raw of list) {
    const r = raw as Record<string, unknown>;
    const ids = Array.isArray(r.sourceMessageIds)
      ? [...new Set(r.sourceMessageIds.filter((id): id is number => typeof id === "number" && knownIds.has(id)))]
      : [];
    const title = typeof r.title === "string" ? r.title.trim() : "";
    const action = typeof r.action === "string" ? r.action.trim() : "";
    if (ids.length === 0 || !title || !action) continue; // every item must point to a real message

    const category = CATEGORIES.includes(r.category as Category) ? (r.category as Category) : "reminder";
    const rawDate = typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : null;
    const sent = sentOn?.get(ids[0]); // the most recent source message
    const date = rawDate && sent ? fixYear(rawDate, sent) : rawDate;
    const changedFrom = typeof r.changedFrom === "string" && r.changedFrom.trim() ? r.changedFrom.trim() : null;

    items.push({
      id: `ai-${items.length}-${ids[0]}`,
      title: title.slice(0, 60),
      category,
      date,
      isDueDate: r.isDueDate === true,
      action: action.slice(0, 300),
      changedFrom,
      sourceMessageIds: ids,
    });
  }
  return items;
}

/**
 * A tester saw a wrong year on an item whose message gave only a day and month.
 * School dates are close to the message that mentions them, so if the AI's date is
 * more than 60 days before, or about a year after, the day the message was sent,
 * the same day and month in the year before or after is used instead.
 * isoDate and sentOn are "YYYY-MM-DD".
 */
export function fixYear(isoDate: string, sentOn: string): string {
  const day = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000;
  const sent = day(sentOn);
  const fits = (iso: string) => day(iso) - sent >= -60 && day(iso) - sent <= 305;
  if (fits(isoDate)) return isoDate;
  const year = +isoDate.slice(0, 4);
  for (const y of [year - 1, year + 1, +sentOn.slice(0, 4), +sentOn.slice(0, 4) + 1]) {
    const candidate = `${y}${isoDate.slice(4)}`;
    if (fits(candidate)) return candidate;
  }
  return isoDate;
}

/** "Sun 22/11/2026 18:05" -> "2026-11-22" (the time format messagesForAI sends). */
export function sentDay(time: string): string | null {
  const m = time.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}
