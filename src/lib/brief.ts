import { daysBetween, fromIsoDate } from "./dates";
import { getUrgency, sortByUrgency } from "./urgency";
import type { ActionItem } from "./types";

/*
  Splits items into the four groups on the brief screen:
    Needs action  due or happening in the next 2 days (red)
    Upcoming      in the next week (orange)
    Remember      things to bring and reminders that aren't urgent
    FYI           everything else: later, already passed, or no date
*/
export type BriefGroup = "needsAction" | "upcoming" | "remember" | "fyi";

export const GROUP_ORDER: BriefGroup[] = ["needsAction", "upcoming", "remember", "fyi"];

export function groupOf(item: ActionItem, asOf: Date): BriefGroup {
  const urgency = getUrgency(item, asOf);
  if (urgency === "red") return "needsAction";
  if (item.category === "bring" || item.category === "reminder") return "remember";
  if (urgency === "orange") return "upcoming";
  return "fyi";
}

export function groupItems(items: ActionItem[], asOf: Date): Record<BriefGroup, ActionItem[]> {
  const groups: Record<BriefGroup, ActionItem[]> = { needsAction: [], upcoming: [], remember: [], fyi: [] };
  for (const item of sortByUrgency(items, asOf)) groups[groupOf(item, asOf)].push(item);
  return groups;
}

/** The most urgent open item that hasn't passed yet, for the "Next up" card. Null if there isn't one. */
export function nextUpItem(items: ActionItem[], asOf: Date): ActionItem | null {
  const ahead = items.filter((i) => i.date !== null && daysBetween(asOf, fromIsoDate(i.date)) >= 0);
  return sortByUrgency(ahead, asOf)[0] ?? null;
}

/** How many items fall on each date, e.g. { "2026-11-27": 2 }. Items with no date are left out. */
export function countByDate(items: ActionItem[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) if (item.date) counts[item.date] = (counts[item.date] ?? 0) + 1;
  return counts;
}
