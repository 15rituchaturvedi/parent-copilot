import { findDateInText, friendlyDate, toIsoDate } from "./dates";
import type { ActionItem, Category, ChatMessage } from "./types";

/*
  MOCK ANALYSIS: no AI is used here.

  This file stands in for the AI step. It uses simple keyword rules so the
  rest of the app (cards, sources, Confirm/Dismiss) can be built and tested
  with any uploaded chat. It returns exactly the shape the AI will return
  later, so swapping it out means changing only `analyzeChat` below.

  Rules, in short:
  1. Skip system lines, media, and short replies like "Thank you ma'am".
  2. Look at each LINE of a message on its own, so a message with two
     reminders ("...books due Monday.\nAlso, please label bottles.") gives two items.
  3. Match each line to the first topic whose keywords it contains.
  4. Skip questions from parents, unless they ask parents to do something ("please").
  5. A later message only replaces an earlier item if it is a correction
     ("Correction: ... moved to Tuesday") or about the same topic on the same date.
     A short follow-up with no date and nothing to do is added as an extra source.
*/

type Topic = {
  keywords: RegExp;
  title: string;
  category: Category;
};

// Order matters: the first topic that matches a line is used.
const TOPICS: Topic[] = [
  { keywords: /costume|fancy dress/i, title: "Costume Day", category: "event" },
  { keywords: /permission|consent|slip/i, title: "Permission form", category: "form" },
  { keywords: /\b(trip|excursion|picnic|outing|field visit)\b/i, title: "Field trip", category: "event" },
  { keywords: /parent[- ]teacher|\bptm\b|\bpta\b|open house/i, title: "Parent-teacher meeting", category: "event" },
  { keywords: /holiday|no school|school (is |will be |will remain )?closed|remain closed/i, title: "School holiday", category: "schedule_change" },
  { keywords: /close at|closes at|early (pick|dismissal|release)|half[- ]day|timings? (changed|change)|reporting time/i, title: "Timing change", category: "schedule_change" },
  { keywords: /\b(test|tests|exam|exams|quiz|assessment|olympiad|dictation)\b/i, title: "Test coming up", category: "event" },
  { keywords: /homework|home work|worksheet|assignment|project|\bh\.?w\b|notebook|revise|revision/i, title: "Homework due", category: "homework" },
  { keywords: /library/i, title: "Library books due", category: "deadline" },
  { keywords: /\b(fee|fees|payment|pay|paid|contribution|amount)\b|₹|\brs\.? ?\d/i, title: "Payment", category: "payment" },
  { keywords: /\b(form|forms|submit|fill|document|documents|photo(graph)?s?|id card)\b/i, title: "Form to return", category: "form" },
  { keywords: /uniform|dress code|wear|colou?r day|civil dress/i, title: "What to wear", category: "bring" },
  { keywords: /\b(bring|pack|carry|tiffins?|lunch ?box(es)?|water bottles?|stationery)\b|\b(please|kindly) send\b/i, title: "Things to bring", category: "bring" },
  { keywords: /sports day|annual day|assembly|celebration|competition|function|concert|performance|rehearsal|workshop|orientation|meeting|event/i, title: "School event", category: "event" },
  { keywords: /last date|deadline|\bdue\b|on or before/i, title: "Deadline", category: "deadline" },
  { keywords: /remind|reminder|don'?t forget|do not forget|kindly|make sure|ensure|note that|please note|mandatory|compulsory/i, title: "Reminder", category: "reminder" },
];

// Words that usually start the sentence telling a parent what to do.
const ACTION_WORDS =
  /\b(bring|wear|sign|return|pay|paid|submit|submitted|pack|arrange|revise|come dressed|label|send|fill|carry|complete|attend|collect|update|ensure|make sure)\b/i;

// Words that mean "this message changes an earlier one".
const CORRECTION_WORDS =
  /^(correction|update|updated|change of plan|revised|sorry)\b|\b(moved to|postponed|preponed|rescheduled|instead of|changed to|now on)\b/i;

const DUE_CATEGORIES: Category[] = ["form", "payment", "homework", "deadline"];

/** Splits text into sentences. */
function sentencesOf(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Picks the sentence that says what to do, or the first sentence. */
function pickActionSentence(text: string): string {
  const sentences = sentencesOf(text);
  return (
    sentences.find((s) => /^(please|kindly)\b/i.test(s) && ACTION_WORDS.test(s)) ?? // "Please pack a water bottle..."
    sentences.find((s) => ACTION_WORDS.test(s)) ??
    sentences[0] ??
    text
  );
}

/** A parent asking something ("Can they bring props?") is not a reminder. */
function isQuestionFromParent(text: string): boolean {
  return text.trim().endsWith("?") && !/\b(please|kindly)\b/i.test(text);
}

/**
 * Breaks a message into parts to check. Each line is a part, but lines with
 * no topic of their own (like "Good evening parents 🙏") are joined to the
 * next line, so a greeting doesn't hide the reminder under it.
 */
function partsOf(message: ChatMessage): string[] {
  const lines = message.text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) return [message.text];

  const parts: string[] = [];
  let carry = "";
  for (const line of lines) {
    const text = carry ? `${carry}\n${line}` : line;
    if (TOPICS.some((t) => t.keywords.test(line))) {
      parts.push(text);
      carry = "";
    } else {
      carry = text;
    }
  }
  if (carry) {
    if (parts.length > 0) parts[parts.length - 1] += "\n" + carry;
    else parts.push(carry);
  }
  return parts;
}

export function findActionItems(messages: ChatMessage[]): ActionItem[] {
  const items: ActionItem[] = [];
  const topicOfItem = new Map<string, Topic>();

  for (const message of messages) {
    if (message.isSystem || message.isMedia) continue;
    if (message.text.length < 15) continue; // "Thank you ma'am", "👍"

    const parts = partsOf(message);
    const topicsInThisMessage = new Set<Topic>();

    parts.forEach((part, partIndex) => {
      if (isQuestionFromParent(part)) return;

      const topic = TOPICS.find((t) => t.keywords.test(part));
      if (!topic || topicsInThisMessage.has(topic)) return;
      topicsInThisMessage.add(topic);

      // Use the date in this part. If the message is one part, that is the whole message.
      const found = findDateInText(part, message.sentAt);
      const date = found ? toIsoDate(found) : null;
      const isCorrection = CORRECTION_WORDS.test(part);

      // Does this update something we already found?
      const earlier = [...items].reverse().find((item) => topicOfItem.get(item.id) === topic);
      // A short follow-up with no date and nothing to do ("Yes, online payment is also fine")
      // is kept as an extra source on the earlier item.
      if (earlier && date === null && !isCorrection && !ACTION_WORDS.test(part)) {
        earlier.sourceMessageIds.push(message.id);
        return;
      }

      if (earlier && (isCorrection || (date !== null && date === earlier.date))) {
        earlier.sourceMessageIds.unshift(message.id); // the newest message is the main source
        if (isCorrection && date && earlier.date && date !== earlier.date) {
          earlier.changedFrom = friendlyDate(earlier.date, message.sentAt).replace(/^(Today|Tomorrow), /, "");
        }
        if (date) earlier.date = date;
        return;
      }

      const item: ActionItem = {
        id: `item-${message.id}-${partIndex}`,
        title: topic.title,
        category: topic.category,
        date,
        isDueDate: DUE_CATEGORIES.includes(topic.category) || /\b(by|before|due)\b/i.test(part),
        action: pickActionSentence(part),
        changedFrom: null,
        sourceMessageIds: [message.id],
      };
      items.push(item);
      topicOfItem.set(item.id, topic);
    });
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
