import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseWhatsAppChat } from "../src/lib/parseWhatsApp";
import { findActionItems } from "../src/lib/mockAnalyze";

// samples/test-all-categories.txt covers every category plus tricky wording.
const messages = parseWhatsAppChat(readFileSync("samples/test-all-categories.txt", "utf8"));
const items = findActionItems(messages);
const summary = items.map((i) => `${i.category} | ${i.title} | ${i.date}${i.changedFrom ? ` (was ${i.changedFrom})` : ""}`);

describe("the all-categories test file", () => {
  it("finds every expected item and nothing else", () => {
    expect(summary).toEqual([
      "form | Form to return | 2026-12-04",
      "bring | What to wear | 2026-11-27",
      "homework | Homework due | 2026-11-30",
      "schedule_change | School holiday | 2026-12-01",
      "payment | Payment | 2026-11-28",
      "event | Test coming up | 2026-12-03",
      "bring | Things to bring | 2026-11-30",
      "event | School event | 2026-12-03 (was Wednesday, 2 Dec)",
      "form | Form to return | 2026-12-05",
      "deadline | Library books due | 2026-11-30",
      "bring | Things to bring | null",
      "reminder | Reminder | null",
    ]);
  });

  it("keeps the follow-up about online payment as an extra source", () => {
    const payment = items.find((i) => i.category === "payment")!;
    expect(payment.sourceMessageIds.map((id) => messages[id].text)).toEqual([
      "Please pay the ₹200 art and craft contribution by Saturday in an envelope.",
      "Yes, online payment is also fine.",
    ]);
  });
});
