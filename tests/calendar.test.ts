import { describe, expect, it } from "vitest";
import { makeCalendarFile } from "../src/lib/calendar";
import type { ActionItem } from "../src/lib/types";

const item: ActionItem = {
  id: "ai-1-12",
  title: "Costume Day",
  category: "event",
  date: "2026-11-30",
  isDueDate: false,
  action: "Send a home-made costume; no toy weapons, please.",
  changedFrom: null,
  sourceMessageIds: [12],
};

describe("makeCalendarFile", () => {
  const ics = makeCalendarFile(item, "Myra", new Date("2026-11-23T10:00:00Z"))!;
  it("makes an all-day event on the item's date, ending the next day", () => {
    expect(ics).toContain("DTSTART;VALUE=DATE:20261130");
    expect(ics).toContain("DTEND;VALUE=DATE:20261201");
    expect(ics).toContain("SUMMARY:Costume Day (Myra)");
  });
  it("reminds at 6 pm the evening before", () => {
    expect(ics).toContain("TRIGGER:-PT6H");
  });
  it("escapes commas and semicolons", () => {
    expect(ics).toContain("costume\\; no toy weapons\\, please.");
  });
  it("returns null for an item with no date", () => {
    expect(makeCalendarFile({ ...item, date: null }, "Myra")).toBeNull();
  });
});
