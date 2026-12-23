import { describe, expect, it } from "vitest";
import { groupNameFromFile, mergeChat } from "../src/lib/groups";
import type { ChildBrief } from "../src/lib/types";

const msg = (id: number) => ({ id, sentAt: new Date(2026, 11, 20), sender: "Ms. Rao", text: `m${id}`, isSystem: false, isMedia: false });
const brief = (fileName: string, title: string, addedOn = "2026-12-22"): ChildBrief => ({
  fileName,
  asOf: "2026-12-21",
  addedOn,
  messageCount: 10,
  peopleCount: 3,
  items: [{ id: "item-1", title, category: "event", date: "2026-12-24", isDueDate: false, action: "Go", changedFrom: null, sourceMessageIds: [2] }],
  analysis: "ai",
  statuses: {},
  messages: [msg(1), msg(2), msg(3)],
});

describe("groupNameFromFile", () => {
  it("reads the group from WhatsApp's file name", () => {
    expect(groupNameFromFile("WhatsApp Chat with LKG Sunflowers Parents.txt")).toBe("LKG Sunflowers Parents");
    expect(groupNameFromFile("WhatsApp Chat - Bus Route 7.zip")).toBe("Bus Route 7");
    expect(groupNameFromFile("WhatsApp Chat with Bus Route 7 (2).zip")).toBe("Bus Route 7");
  });
});

describe("mergeChat", () => {
  it("keeps the first group's items when a different group is added", () => {
    const a = mergeChat(null, brief("WhatsApp Chat with LKG Sunflowers.txt", "Fruit Day"));
    const withDone = { ...a, statuses: { [a.items[0].id]: "confirmed" as const } };
    const b = mergeChat(withDone, brief("WhatsApp Chat with Bus Route 7.txt", "Bus late"));
    expect(b.items.map((i) => i.title)).toEqual(["Fruit Day", "Bus late"]);
    expect(b.groups?.map((g) => g.name)).toEqual(["LKG Sunflowers", "Bus Route 7"]);
    expect(b.statuses[a.items[0].id]).toBe("confirmed");
    expect(b.messageCount).toBe(20);
    // ids don't clash, and each item still finds its own source message
    expect(new Set(b.items.map((i) => i.id)).size).toBe(2);
    const bus = b.items[1];
    const source = b.messages.find((m) => m.id === bus.sourceMessageIds[0]);
    expect(source?.group).toBe("Bus Route 7");
    expect(source?.text).toBe("m2");
  });

  it("replaces a group's items when the same group is uploaded again", () => {
    const a = mergeChat(null, brief("WhatsApp Chat with LKG Sunflowers.txt", "Fruit Day"));
    const b = mergeChat(a, brief("WhatsApp Chat with Bus Route 7.txt", "Bus late"));
    const c = mergeChat(b, brief("WhatsApp Chat with LKG Sunflowers.zip", "Show and Tell"));
    expect(c.items.map((i) => i.title).sort()).toEqual(["Bus late", "Show and Tell"]);
    expect(c.groups).toHaveLength(2);
  });

  it("keeps an older saved brief (no group tags) when a new group is added", () => {
    const old = brief("WhatsApp Chat with LKG Sunflowers.txt", "Fruit Day");
    old.statuses = { "item-1": "dismissed" };
    const b = mergeChat(old, brief("WhatsApp Chat with Bus Route 7.txt", "Bus late"));
    expect(b.items.map((i) => i.title)).toEqual(["Fruit Day", "Bus late"]);
    expect(b.statuses["item-1"]).toBe("dismissed");
    expect(b.items[0].group).toBe("LKG Sunflowers");
  });
});
