import { describe, expect, it } from "vitest";
import { daysAgo } from "../src/lib/dates";
import { capitalise, firstName } from "../src/lib/labels";

describe("overview helpers", () => {
  const today = new Date(2026, 10, 30);
  it("says when the chat was added", () => {
    expect(daysAgo("2026-11-30", today)).toBe("today");
    expect(daysAgo("2026-11-29", today)).toBe("yesterday");
    expect(daysAgo("2026-11-27", today)).toBe("3 days ago");
    expect(daysAgo("2026-11-20", today)).toBe("on Fri 20 Nov");
  });
  it("capitalises names", () => {
    expect(capitalise("atharv")).toBe("Atharv");
    expect(capitalise(" gaurang chaturvedi ")).toBe("Gaurang Chaturvedi");
    expect(firstName("gaurang chaturvedi")).toBe("Gaurang");
  });
});
