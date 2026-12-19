import { describe, expect, it } from "vitest";
import { parseWhatsAppChat } from "../src/lib/parseWhatsApp";
import { findActionItems } from "../src/lib/mockAnalyze";
import { getUrgency } from "../src/lib/urgency";
import { GRADE2B_CHAT as SAMPLE_CHAT } from "./fixtures/grade2b";

const messages = parseWhatsAppChat(SAMPLE_CHAT);
const items = findActionItems(messages);
const asOf = messages[messages.length - 1].sentAt;
const byTitle = (title: string) => items.find((i) => i.title === title)!;

describe("mock analysis of the sample chat", () => {
  it("lets the correction override the costume day date", () => {
    const costume = byTitle("Costume Day");
    expect(costume.date).toBe("2026-11-24");
    expect(costume.changedFrom).toBe("Thu 26 Nov");
    expect(messages[costume.sourceMessageIds[0]].text).toMatch(/^Correction/);
    expect(getUrgency(costume, asOf)).toBe("red");
  });

  it("finds the permission form due Friday", () => {
    const form = byTitle("Permission form");
    expect(form.date).toBe("2026-11-27");
    expect(form.isDueDate).toBe(true);
    expect(getUrgency(form, asOf)).toBe("orange");
  });

  it("ignores chit-chat, questions and birthday wishes", () => {
    const sourceTexts = items.flatMap((i) => i.sourceMessageIds.map((id) => messages[id].text));
    expect(sourceTexts.some((t) => /birthday|chef hat|\?/i.test(t))).toBe(false);
  });

  it("links every item to a real message", () => {
    for (const item of items) {
      expect(item.sourceMessageIds.length).toBeGreaterThan(0);
      for (const id of item.sourceMessageIds) expect(messages[id]).toBeDefined();
    }
  });

  it("lists what it found", () => {
    expect(items.map((i) => `${i.title} ${i.date}`)).toMatchSnapshot();
  });
});
