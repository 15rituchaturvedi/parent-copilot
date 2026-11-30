import { describe, expect, it } from "vitest";
import { nextUpItem, weekDays } from "../src/lib/brief";
import type { ActionItem } from "../src/lib/types";

const asOf = new Date(2026, 10, 23); // Mon 23 Nov 2026
const make = (id: string, date: string | null): ActionItem => ({
  id, title: id, category: "event", date, isDueDate: false, action: "", changedFrom: null, sourceMessageIds: [0],
});

describe("nextUpItem", () => {
  it("picks the soonest item that hasn't passed", () => {
    const items = [make("later", "2026-12-05"), make("past", "2026-11-20"), make("soon", "2026-11-24"), make("none", null)];
    expect(nextUpItem(items, asOf)?.id).toBe("soon");
  });
  it("returns null when nothing is ahead", () => {
    expect(nextUpItem([make("past", "2026-11-20"), make("none", null)], asOf)).toBeNull();
  });
});

describe("weekDays", () => {
  it("gives 7 days from asOf with the items on each day", () => {
    const week = weekDays([make("a", "2026-11-24"), make("b", "2026-11-24"), make("c", "2026-12-05")], asOf);
    expect(week).toHaveLength(7);
    expect(week[0].iso).toBe("2026-11-23");
    expect(week[1].items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(week[6].iso).toBe("2026-11-29");
  });
});
