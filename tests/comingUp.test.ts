import { describe, expect, it } from "vitest";
import { comingUp } from "../src/lib/brief";
import { fromIsoDate } from "../src/lib/dates";
import type { ActionItem } from "../src/lib/types";

const item = (id: string, date: string | null, isDueDate = false): ActionItem => ({
  id,
  title: id,
  category: "event",
  date,
  isDueDate,
  action: "",
  changedFrom: null,
  sourceMessageIds: [],
});
const today = fromIsoDate("2026-11-30");

describe("comingUp", () => {
  it("keeps today and tomorrow across children, soonest first, and finds what's next", () => {
    const { soon, next } = comingUp(
      [
        { childId: "a", items: [item("a-fri", "2026-12-04"), item("a-past", "2026-11-28"), item("a-none", null)] },
        { childId: "b", items: [item("b-tomorrow", "2026-12-01"), item("b-today", "2026-11-30"), item("b-wed", "2026-12-02")] },
      ],
      today,
    );
    expect(soon.map((e) => e.item.id)).toEqual(["b-today", "b-tomorrow"]);
    expect(next?.item.id).toBe("b-wed");
    expect(next?.childId).toBe("b");
  });

  it("returns nothing when every item has passed", () => {
    const { soon, next } = comingUp([{ childId: "a", items: [item("old", "2026-11-23")] }], today);
    expect(soon).toEqual([]);
    expect(next).toBeNull();
  });
});
