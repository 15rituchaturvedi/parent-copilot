import { findDateInText, friendlyDate, toIsoDate } from "./dates";
import type { ActionItem, Category, ChatMessage } from "./types";

/*
  MOCK ANALYSIS: no AI is used here.

  This file stands in for the AI step. It uses simple keyword rules so the
  rest of the app (cards, sources, Confirm/Dismiss) can be built and tested
  with any uploaded chat. It returns exactly the shape the AI will return
  later, so swapping it out means changing only `analyzeChat` below.

  Rules, in short:
  1. Skip system lines, media, very short messages and questions.
  2. Match each message to the first topic whose keywords it contains.
  3. If a later message is about the same topic, merge them: the later date
     wins, and if the later message is a correction we remember the old date.
*/

type Topic = {
  keywords: RegExp;
  title: string;
  category: Category;
};

// Order matters: the first topic that matches a message is used.
const TOPICS: Topic[] = [
  { keywords: /costume|fancy dress/i, title: "Costume Day", category: "event" },
  { keywords: /permission|consent|slip/i, title: "Permission form", category: "form" },
  { keywords: /\b(trip|excursion|picnic|outing)\b/i, title: "Field trip", category: "event" },
  { keywords: /parent[- ]teacher|\bptm\b/i, title: "Parent-teacher meeting", category: "event" },
  { keywords: /close at|early pick|half[- ]day|holiday|school (is |will be )?closed/i, title: "School closing early", category: "schedule_change" },
  { keywords: /\b(test|exam|quiz)\b/i, title: "Test coming up", category: "event" },
  { keywords: /homework|worksheet|assignment|project/i, title: "Homework due", category: "homework" },
  { keywords: /library/i, title: "Library books due", category: "deadline" },
  { keywords: /\b(fee|fees|payment|pay|paid)\b|₹/i, title: "Fee payment", category: "payment" },
  { keywords: /\b(bring|pack|carry|wear)\b/i, title: "Things to bring", category: "bring" },
  { keywords: /\breminder\b/i, title: "Reminder", category: "reminder" },
];

// Words that usually start the sentence telling a parent what to do.
const ACTION_WORDS = /\b(bring|wear|sign|return|pay|paid|submit|submitted|pack|arrange|revise|come dressed|label|send)\b/i;

// Words that mean "this message changes an earlier one".
const CORRECTION_WORDS = /^(correction|update|change of plan|revised)\b|\b(moved to|postponed|rescheduled|instead of)\b/i;

const DUE_CATEGORIES: Category[] = ["form", "payment", "homework", "deadline"];

/** Picks the sentence that says what to do, or the first sentence. */
function pickActionSentence(text: string): string {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return (
    sentences.find((s) => /^please\b/i.test(s) && ACTION_WORDS.test(s)) ?? // "Please pack a water bottle..."
    sentences.find((s) => ACTION_WORDS.test(s)) ??
    sentences[0] ??
    text
  );
}

function isWorthChecking(message: ChatMessage): boolean {
  if (message.isSystem || message.isMedia) return false;
  if (message.text.length < 25) return false; // "Thank you ma'am", "👍"
  if (message.text.includes("?")) return false; // questions from parents
  return true;
}

export function findActionItems(messages: ChatMessage[]): ActionItem[] {
  const items: ActionItem[] = [];
  const topicOfItem = new Map<string, Topic>();

  for (const message of messages) {
    if (!isWorthChecking(message)) continue;

    const topic = TOPICS.find((t) => t.keywords.test(message.text));
    if (!topic) continue;

    const found = findDateInText(message.text, message.sentAt);
    const date = found ? toIsoDate(found) : null;
    const existing = items.find((item) => topicOfItem.get(item.id) === topic);

    if (existing) {
      // A later message about the same thing: it is the most important source.
      existing.sourceMessageIds.unshift(message.id);
      const isCorrection = CORRECTION_WORDS.test(message.text);
      if (date && existing.date && date !== existing.date && isCorrection) {
        existing.changedFrom = friendlyDate(existing.date, message.sentAt).replace(/^(Today|Tomorrow), /, "");
      }
      if (date) existing.date = date;
      continue;
    }

    const item: ActionItem = {
      id: `item-${message.id}`,
      title: topic.title,
      category: topic.category,
      date,
      isDueDate: DUE_CATEGORIES.includes(topic.category) || /\bby\b/i.test(message.text),
      action: pickActionSentence(message.text),
      changedFrom: null,
      sourceMessageIds: [message.id],
    };
    items.push(item);
    topicOfItem.set(item.id, topic);
  }

  return items;
}

/**
 * The analysis step the screens call.
 * Later, replace the body with a call to the AI that returns ActionItem[].
 */
export async function analyzeChat(messages: ChatMessage[]): Promise<ActionItem[]> {
  await new Promise((resolve) => setTimeout(resolve, 1200)); // pretend to think
  return findActionItems(messages);
}
