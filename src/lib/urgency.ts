import { daysBetween, fromIsoDate } from "./dates";
import type { ActionItem, Urgency } from "./types";

/**
 * red:    happening or due in the next 2 days
 * orange: in 3 to 7 days
 * later:  further away, already passed, or no date given
 */
/** "Sports day cancelled", "No school tomorrow", "Postponed": news that undoes a plan. */
export function isCancellation(item: ActionItem): boolean {
  return /\b(cancel+(ed|led)?|call(ed)? off|postponed|no school|school (is )?closed|holiday declared)\b/i.test(
    `${item.title} ${item.action}`,
  );
}

/** A cancellation for today, tomorrow or the day after: shown first, above everything else. */
export function isUrgentCancellation(item: ActionItem, asOf: Date): boolean {
  if (!item.date || !isCancellation(item)) return false;
  const days = daysBetween(asOf, fromIsoDate(item.date));
  return days >= 0 && days <= 2;
}

export function getUrgency(item: ActionItem, asOf: Date): Urgency {
  if (!item.date) return "later";
  const days = daysBetween(asOf, fromIsoDate(item.date));
  if (days < 0) return "later";
  if (days <= 2) return "red";
  if (days <= 7) return "orange";
  return "later";
}

const URGENCY_ORDER: Record<Urgency, number> = { red: 0, orange: 1, later: 2 };

/** Most urgent first; within the same urgency, the soonest date first. */
export function sortByUrgency(items: ActionItem[], asOf: Date): ActionItem[] {
  return [...items].sort((a, b) => {
    // Last-minute cancellations go to the very top.
    const pinned = Number(isUrgentCancellation(b, asOf)) - Number(isUrgentCancellation(a, asOf));
    if (pinned !== 0) return pinned;
    const byUrgency = URGENCY_ORDER[getUrgency(a, asOf)] - URGENCY_ORDER[getUrgency(b, asOf)];
    if (byUrgency !== 0) return byUrgency;
    return (a.date ?? "9999").localeCompare(b.date ?? "9999");
  });
}
