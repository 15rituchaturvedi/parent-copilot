import { describe, expect, it } from "vitest";
import { parseWhatsAppChat } from "../src/lib/parseWhatsApp";
import { findActionItems } from "../src/lib/mockAnalyze";
import { groupItems } from "../src/lib/brief";
import { keepNeededMessages } from "../src/lib/storage";
import { GRADE2B_CHAT as SAMPLE_CHAT } from "./fixtures/grade2b";

const messages = parseWhatsAppChat(SAMPLE_CHAT);
const items = findActionItems(messages);
const asOf = messages[messages.length - 1].sentAt;

describe("brief groups for the sample chat", () => {
  it("puts each item in the right group", () => {
    const groups = groupItems(items, asOf);
    const titles = (list: typeof items) => list.map((i) => i.title);
    expect(titles(groups.needsAction)).toEqual(["Costume Day", "Homework due"]);
    expect(titles(groups.upcoming)).toEqual(["Permission form", "Timing change", "Parent-teacher meeting", "Library books due"]);
    expect(titles(groups.fyi)).toEqual(["Field trip", "Test coming up", "Payment"]);
  });
});

describe("keepNeededMessages", () => {
  it("keeps source messages and two either side", () => {
    expect(keepNeededMessages(messages, [10]).map((m) => m.id)).toEqual([8, 9, 10, 11, 12]);
  });
});

import { groupItems as groupForPin } from "../src/lib/brief";

describe("last-minute cancellations", () => {
  it("pins a cancellation for tomorrow to the top of Needs action", () => {
    const asOf = new Date(2026, 11, 22);
    const base = { category: "event" as const, isDueDate: false, changedFrom: null, sourceMessageIds: [1] };
    const groups = groupForPin(
      [
        { ...base, id: "a", title: "Fruit Day", action: "Send a fruit.", date: "2026-12-22" },
        { ...base, id: "b", title: "Sports day cancelled", action: "No sports day tomorrow.", date: "2026-12-23", category: "schedule_change" as const },
      ],
      asOf,
    );
    expect(groups.needsAction.map((i) => i.id)).toEqual(["b", "a"]);
  });
});
