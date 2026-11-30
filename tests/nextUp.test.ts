import { describe, expect, it } from "vitest";
import { nextUpItem } from "../src/lib/brief";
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

import { countByDate } from "../src/lib/brief";

describe("countByDate", () => {
  it("counts items per day and skips undated ones", () => {
    const base = { title: "x", action: "", category: "event", urgency: "later", isDueDate: false, sourceMessageIds: [] };
    const items = [
      { ...base, id: "a", date: "2026-11-27" },
      { ...base, id: "b", date: "2026-11-27" },
      { ...base, id: "c", date: "2026-12-02" },
      { ...base, id: "d", date: null },
    ] as unknown as ActionItem[];
    expect(countByDate(items)).toEqual({ "2026-11-27": 2, "2026-12-02": 1 });
  });
});
