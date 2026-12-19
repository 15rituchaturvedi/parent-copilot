import { describe, expect, it } from "vitest";
import { parseWhatsAppChat } from "../src/lib/parseWhatsApp";
import { sampleChat } from "../src/data/sampleChat";
import { bagItems } from "../src/lib/brief";
import { toIsoDate } from "../src/lib/dates";
import type { ActionItem } from "../src/lib/types";

describe("LKG sample chat", () => {
  it("always ends today, so its dates make sense whenever it's tried", () => {
    const today = new Date(2027, 0, 14, 21, 0);
    const messages = parseWhatsAppChat(sampleChat(today));
    expect(toIsoDate(messages[messages.length - 1].sentAt)).toBe("2027-01-14");
    expect(toIsoDate(messages[0].sentAt)).toBe("2027-01-08");
  });

  it("writes dates the teacher mentions as real days", () => {
    const text = sampleChat(new Date(2026, 11, 17));
    expect(text).toContain("Show and Tell is on Friday 18 December");
    expect(text).toContain("Fruit Day is moved to Monday 21 December, not Tuesday 22 December");
  });
});

describe("Tomorrow's bag", () => {
  const asOf = new Date(2026, 11, 17);
  const item = (over: Partial<ActionItem>): ActionItem => ({
    id: over.title ?? "x",
    title: "x",
    category: "event",
    date: "2026-12-18",
    isDueDate: false,
    action: "",
    changedFrom: null,
    sourceMessageIds: [0],
    ...over,
  });

  it("keeps tomorrow's things to bring, wear or hand in", () => {
    const items = [
      item({ title: "Toy", category: "bring" }),
      item({ title: "Uniform", action: "Dress your child in sports uniform." }),
      item({ title: "Form", category: "form" }),
      item({ title: "PTM", action: "Attend between 9 and 11 am." }),
      item({ title: "Later toy", category: "bring", date: "2026-12-19" }),
    ];
    expect(bagItems(items, asOf).map((i) => i.title)).toEqual(["Toy", "Uniform", "Form"]);
  });
});
