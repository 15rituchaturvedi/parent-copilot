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
