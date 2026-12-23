import { describe, expect, it } from "vitest";
import { allowVisit, LIMIT, WINDOW_MS } from "../src/lib/rateLimit";

describe("allowVisit", () => {
  it("allows LIMIT (60) analyses an hour per visitor, then refuses until the hour has passed", () => {
    const store = new Map<string, number[]>();
    const start = 1_000_000;
    for (let i = 0; i < LIMIT; i++) expect(allowVisit("1.2.3.4", start + i, store)).toBe(true);
    expect(allowVisit("1.2.3.4", start + 100, store)).toBe(false);
    expect(allowVisit("5.6.7.8", start + 100, store)).toBe(true); // other visitors aren't affected
    expect(allowVisit("1.2.3.4", start + WINDOW_MS + 1, store)).toBe(true);
  });
});
