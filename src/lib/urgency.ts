import { daysBetween, fromIsoDate } from "./dates";
import type { ActionItem, Urgency } from "./types";

/**
 * red:    happening or due in the next 2 days
 * orange: in 3 to 7 days
 * later:  further away, already passed, or no date given
 */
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
    const byUrgency = URGENCY_ORDER[getUrgency(a, asOf)] - URGENCY_ORDER[getUrgency(b, asOf)];
    if (byUrgency !== 0) return byUrgency;
    return (a.date ?? "9999").localeCompare(b.date ?? "9999");
  });
}
