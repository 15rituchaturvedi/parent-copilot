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

import { makeWeeklyReminderFile } from "../src/lib/calendar";

describe("weekly Sunday reminder", () => {
  it("starts on the next Sunday at 6 pm and repeats weekly", () => {
    const text = makeWeeklyReminderFile(new Date(2026, 11, 22, 14, 0)); // Tue 22 Dec 2026
    expect(text).toContain("DTSTART:20261227T180000");
    expect(text).toContain("RRULE:FREQ=WEEKLY;BYDAY=SU");
    expect(text).toContain("TRIGGER:PT0M");
  });

  it("starts today when today is Sunday", () => {
    const text = makeWeeklyReminderFile(new Date(2026, 11, 27, 9, 0));
    expect(text).toContain("DTSTART:20261227T180000");
  });
});

import { findClockTime, reminderMinute } from "../src/lib/calendar";

describe("last-minute calendar items", () => {
  const tomorrow = { ...item, title: "Early closing", action: "School closes early tomorrow.", date: "2026-12-23" };

  it("reminds at 7 am on the day when 6 pm the evening before has passed", () => {
    const ics = makeCalendarFile(tomorrow, "Atharv", new Date(2026, 11, 22, 19, 20))!;
    expect(ics).toContain("TRIGGER:PT7H");
  });

  it("still reminds at 6 pm the evening before when there's time", () => {
    const ics = makeCalendarFile(tomorrow, "Atharv", new Date(2026, 11, 22, 10, 0))!;
    expect(ics).toContain("TRIGGER:-PT6H");
  });

  it("puts a clock time from the teacher's message into the event", () => {
    const ics = makeCalendarFile(tomorrow, "Atharv", new Date(2026, 11, 22, 19, 20), "School will close at 11:30 am tomorrow.")!;
    expect(ics).toContain("DTSTART:20261223T113000");
    expect(ics).toContain("SUMMARY:11:30 am · Early closing (Atharv)");
    // 7 am is 4h30m before 11:30
    expect(ics).toContain("TRIGGER:-PT4H30M");
  });

  it("reads clock times in common forms", () => {
    expect(findClockTime("closes at 11:30 am")).toBe(690);
    expect(findClockTime("pick up by 2 pm")).toBe(840);
    expect(findClockTime("starts 9.15am")).toBe(555);
    expect(findClockTime("at 14:30")).toBe(870);
    expect(findClockTime("Class 2B")).toBeNull();
  });

  it("leaves out the alarm when every reminder time has passed", () => {
    expect(reminderMinute("2026-12-23", null, new Date(2026, 11, 23, 9, 0))).toBeNull();
  });
});
