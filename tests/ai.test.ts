import { describe, expect, it } from "vitest";
import { chatAsText, cleanAiItems } from "../src/lib/aiPrompt";
import { dropOldItems, messagesForAI, recentMessages } from "../src/lib/analyze";
import { parseWhatsAppChat } from "../src/lib/parseWhatsApp";
import { GRADE2B_CHAT as SAMPLE_CHAT } from "./fixtures/grade2b";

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

describe("recentMessages", () => {
  const at = (day: number) => new Date(2026, 10, day, 9, 0);
  const msg = (id: number, day: number) => ({ id, sentAt: at(day), sender: "T", text: "x", isSystem: false, isMedia: false });

  it("keeps only the last 30 days before the chat's last message", () => {
    const messages = [msg(0, -1), msg(1, 5), msg(2, 20), msg(3, 30)]; // 30 Oct .. 30 Nov
    expect(recentMessages(messages).map((m) => m.id)).toEqual([1, 2, 3]);
    expect(recentMessages(messages, 10).map((m) => m.id)).toEqual([2, 3]);
    expect(recentMessages([])).toEqual([]);
  });

  it("counts back from today when given, so an old chat brings back nothing", () => {
    const messages = [msg(0, -1), msg(1, 5), msg(2, 20), msg(3, 30)]; // 30 Oct .. 30 Nov
    expect(recentMessages(messages, 30, new Date(2026, 11, 20)).map((m) => m.id)).toEqual([2, 3]); // from 20 Nov
    expect(recentMessages(messages, 30, new Date(2027, 2, 1))).toEqual([]);
  });
});

describe("dropOldItems", () => {
  const item = (id: string, date: string | null) => ({ id, title: id, category: "event" as const, date, isDueDate: false, action: "", changedFrom: null, sourceMessageIds: [] });
  it("drops items dated before the 30-day window and keeps undated ones", () => {
    const items = [item("july", "2026-07-12"), item("oct31", "2026-10-31"), item("nov1", "2026-11-01"), item("none", null), item("dec", "2026-12-05")];
    expect(dropOldItems(items, new Date(2026, 11, 1)).map((i) => i.id)).toEqual(["nov1", "none", "dec"]);
  });
});

import { friendlyDate, shortDay } from "../src/lib/dates";
describe("date style", () => {
  const asOf = new Date(2026, 10, 23); // Mon 23 Nov 2026
  it("writes every date day-first as 'Fri 27 Nov'", () => {
    expect(shortDay(new Date(2026, 10, 27))).toBe("Fri 27 Nov");
    expect(friendlyDate("2026-11-23", asOf)).toBe("Today, Mon 23 Nov");
    expect(friendlyDate("2026-11-24", asOf)).toBe("Tomorrow, Tue 24 Nov");
    expect(friendlyDate("2026-12-02", asOf)).toBe("Wed 2 Dec");
    expect(friendlyDate("2026-11-20", asOf)).toBe("Fri 20 Nov (passed)");
  });
});
