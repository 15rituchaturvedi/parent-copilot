import { daysBetween, friendlyDate, fromIsoDate } from "./dates";
import { getUrgency } from "./urgency";
import type { ActionItem, Category, Urgency } from "./types";

export const CATEGORY_LABELS: Record<Category, string> = {
  deadline: "Deadline",
  event: "Event",
  bring: "Bring to school",
  form: "Form / permission",
  payment: "Payment",
  homework: "Homework",
  schedule_change: "Schedule change",
  reminder: "Reminder",
};

/** A small icon for each kind of item, so the list is quick to scan. */
export const CATEGORY_ICONS: Record<Category, string> = {
  deadline: "⏰",
  event: "🎭",
  bring: "🎒",
  form: "📝",
  payment: "💳",
  homework: "📚",
  schedule_change: "🔄",
  reminder: "📌",
};

export const URGENCY_LABELS: Record<Urgency, string> = {
  red: "Urgent",
  orange: "This week",
  later: "No rush",
};

/** "Urgent", "This week", "No rush", or "Passed" for a date that has gone by. */
export function urgencyLabel(item: ActionItem, asOf: Date): string {
  if (item.date && daysBetween(asOf, fromIsoDate(item.date)) < 0) return "Passed";
  return URGENCY_LABELS[getUrgency(item, asOf)];
}

/** Tailwind classes for each urgency: the dot, the date text and the badge. */
export const URGENCY_STYLES: Record<Urgency, { dot: string; text: string; badge: string }> = {
  red: { dot: "bg-urgent", text: "text-urgent", badge: "bg-urgent-soft text-urgent" },
  orange: { dot: "bg-soon", text: "text-soon", badge: "bg-soon-soft text-soon" },
  later: { dot: "bg-later", text: "text-later", badge: "bg-later-soft text-later" },
};

/** "Due Tomorrow, Tue 24 Nov", "Fri 27 Nov" or "No date given". */
export function dueLabel(item: ActionItem, asOf: Date): string {
  if (!item.date) return "No date given";
  return `${item.isDueDate ? "Due " : ""}${friendlyDate(item.date, asOf)}`;
}

/** "atharv sharma" -> "Atharv Sharma" */
export function capitalise(name: string): string {
  return name.trim().replace(/(^|\s)(\p{L})/gu, (_, space, letter) => space + letter.toUpperCase());
}

/** "Gaurang Chaturvedi" -> "Gaurang" */
export function firstName(name: string): string {
  return capitalise(name).split(/\s+/)[0] ?? "";
}
