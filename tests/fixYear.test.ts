import { describe, expect, it } from "vitest";
import { cleanAiItems, fixYear, sentDay } from "../src/lib/aiPrompt";

describe("fixYear (a day and month with no year)", () => {
  it("keeps a date that is close to the message", () => {
    expect(fixYear("2026-12-27", "2026-12-20")).toBe("2026-12-27");
    expect(fixYear("2026-12-01", "2026-12-20")).toBe("2026-12-01"); // a few weeks back is fine
  });
  it("moves a January date sent in December into the next year", () => {
    expect(fixYear("2026-01-05", "2026-12-20")).toBe("2027-01-05");
  });
  it("moves a date a year too far ahead back", () => {
    expect(fixYear("2027-12-24", "2026-12-18")).toBe("2026-12-24");
  });
  it("fixes a year the AI took from the past", () => {
    expect(fixYear("2024-12-05", "2026-11-28")).toBe("2026-12-05");
  });
});

describe("sentDay", () => {
  it("reads the day from the time sent to the AI", () => {
    expect(sentDay("Sun 22/11/2026 18:05")).toBe("2026-11-22");
    expect(sentDay("nonsense")).toBeNull();
  });
});

describe("cleanAiItems with message dates", () => {
  it("corrects the year using the source message's date", () => {
    const answer = {
      items: [
        { title: "Term starts", category: "event", date: "2026-01-04", isDueDate: false, action: "School reopens.", changedFrom: null, sourceMessageIds: [3] },
      ],
    };
    const items = cleanAiItems(answer, new Set([3]), new Map([[3, "2026-12-21"]]));
    expect(items[0].date).toBe("2027-01-04");
  });
});

import { findDateInText } from "../src/lib/dates";

describe("findDateInText with no year", () => {
  const sent = new Date(2026, 11, 20); // 20 Dec 2026
  it("reads 5th January sent in December as next year", () => {
    expect(findDateInText("School reopens on 5th January", sent)?.getFullYear()).toBe(2027);
    expect(findDateInText("Reopens 05/01", sent)?.getFullYear()).toBe(2027);
    expect(findDateInText("Reopens January 5", sent)?.getFullYear()).toBe(2027);
  });
  it("keeps a recent date in the same year", () => {
    expect(findDateInText("Fee due by 27 Dec", sent)?.getFullYear()).toBe(2026);
    expect(findDateInText("as discussed on 2 Dec", sent)?.getFullYear()).toBe(2026);
  });
});
