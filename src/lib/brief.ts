import { daysBetween, fromIsoDate, toIsoDate } from "./dates";
import { getUrgency, isCancellation, sortByUrgency } from "./urgency";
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

/** One row of the overview's "Coming up" panel: an open item and the child it belongs to. */
export type ComingUpEntry = { childId: string; item: ActionItem };

/**
 * For the overview: open items happening or due today or tomorrow (by the device's
 * date), across all children, soonest first. Also the first item after that, so the
 * panel can say what's next when the two days are clear.
 */
export function comingUp(
  children: { childId: string; items: ActionItem[] }[],
  today: Date,
  withinDays = 1,
): { soon: ComingUpEntry[]; next: ComingUpEntry | null } {
  const ahead: (ComingUpEntry & { days: number })[] = [];
  for (const { childId, items } of children) {
    for (const item of items) {
      if (!item.date) continue;
      const days = daysBetween(today, fromIsoDate(item.date));
      if (days >= 0) ahead.push({ childId, item, days });
    }
  }
  ahead.sort((a, b) => a.days - b.days || Number(b.item.isDueDate) - Number(a.item.isDueDate));
  const strip = ({ childId, item }: ComingUpEntry) => ({ childId, item });
  return {
    soon: ahead.filter((e) => e.days <= withinDays).map(strip),
    next: ahead.find((e) => e.days > withinDays) ? strip(ahead.find((e) => e.days > withinDays)!) : null,
  };
}

/** Kinds of items that end up in the school bag (or on the child) the next morning. */
const BAG_WORDS = /\b(wear|dress|costume|bring|carry|pack|send|tiffin|snack|bottle|return|submit|hand in)\b/i;

/** Open items for tomorrow that the parent packs or hands over the night before. */
export function bagItems(items: ActionItem[], asOf: Date): ActionItem[] {
  const tomorrow = new Date(asOf);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const iso = toIsoDate(tomorrow);
  return items.filter(
    (i) =>
      i.date === iso &&
      !isCancellation(i) && // "Sports practice cancelled" is nothing to pack
      (i.category === "bring" || i.category === "homework" || i.category === "form" || BAG_WORDS.test(i.action)),
  );
}
