import { describe, expect, it } from "vitest";
import { chatAsText, cleanAiItems } from "../src/lib/aiPrompt";
import { messagesForAI } from "../src/lib/analyze";
import { parseWhatsAppChat } from "../src/lib/parseWhatsApp";
import { SAMPLE_CHAT } from "../src/data/sampleChat";

describe("messagesForAI", () => {
  const messages = parseWhatsAppChat(SAMPLE_CHAT);

  it("keeps real messages with their ids and a day-first time", () => {
    const forAI = messagesForAI(messages);
    expect(forAI.length).toBeGreaterThan(0);
    expect(forAI.every((m) => m.sender && m.text)).toBe(true);
    expect(forAI[0].time).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{2}\/11\/2026 \d{2}:\d{2}$/);
    expect(chatAsText(forAI).split("\n")[0]).toMatch(/^\[\d+\] /);
  });
});

describe("cleanAiItems", () => {
  const known = new Set([1, 2, 3]);

  it("turns a good answer into action items", () => {
    const items = cleanAiItems(
      {
        items: [
          {
            title: "Costume Day",
            category: "event",
            date: "2026-11-24",
            isDueDate: false,
            action: "Send your child dressed as a community helper.",
            changedFrom: "Thursday",
            sourceMessageIds: [3, 1],
          },
        ],
      },
      known,
    );
    expect(items).toEqual([
      {
        id: "ai-0-3",
        title: "Costume Day",
        category: "event",
        date: "2026-11-24",
        isDueDate: false,
        action: "Send your child dressed as a community helper.",
        changedFrom: "Thursday",
        sourceMessageIds: [3, 1],
      },
    ]);
  });

  it("drops items without a real source and fixes bad fields", () => {
    const items = cleanAiItems(
      {
        items: [
          { title: "Made up", category: "event", date: null, isDueDate: false, action: "x", changedFrom: null, sourceMessageIds: [99] },
          { title: "Fees", category: "nonsense", date: "next week", action: "Pay the fee.", changedFrom: "", sourceMessageIds: [2, 2, 42] },
        ],
      },
      known,
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ title: "Fees", category: "reminder", date: null, changedFrom: null, sourceMessageIds: [2] });
  });

  it("returns nothing for a broken answer", () => {
    expect(cleanAiItems(null, known)).toEqual([]);
    expect(cleanAiItems({ items: "no" }, known)).toEqual([]);
  });
});
