import { daysBetween, fromIsoDate, toIsoDate } from "./dates";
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

/** The 7 days starting at `asOf`, each with the items dated that day. */
export function weekDays(items: ActionItem[], asOf: Date): { date: Date; iso: string; items: ActionItem[] }[] {
  return Array.from({ length: 7 }, (_, n) => {
    const date = new Date(asOf.getFullYear(), asOf.getMonth(), asOf.getDate() + n);
    const iso = toIsoDate(date);
    return { date, iso, items: items.filter((i) => i.date === iso) };
  });
}
