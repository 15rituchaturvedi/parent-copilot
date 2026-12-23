import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { readChatFile } from "../src/lib/chatFile";
import { groupNameFromFile, hasGroupName, keepSavedList, mergeChat } from "../src/lib/groups";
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
    expect(groupNameFromFile("WhatsApp Chat - LKG Class.zip")).toBe("LKG Class");
  });

  it("knows when a file doesn't say which group it is", () => {
    expect(hasGroupName("WhatsApp Chat - LKG Class.zip")).toBe(true);
    expect(hasGroupName("WhatsApp Chat with 2B.txt")).toBe(true);
    expect(hasGroupName("_chat.txt")).toBe(false);
    expect(hasGroupName("class.txt")).toBe(false);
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

  it("keeps Done and Not relevant when the same file is uploaded twice", () => {
    const file = "WhatsApp Chat with LKG Sunflowers.txt";
    const upload = (): ChildBrief => ({
      ...brief(file, "Fruit Day"),
      items: [
        { id: "item-1", title: "Fruit Day", category: "event", date: "2026-12-24", isDueDate: false, action: "Send fruit", changedFrom: null, sourceMessageIds: [2] },
        { id: "item-2", title: "Pay trip fee", category: "payment", date: "2026-12-26", isDueDate: true, action: "Pay", changedFrom: null, sourceMessageIds: [2] },
        { id: "item-3", title: "Library books", category: "bring", date: "2026-12-28", isDueDate: false, action: "Return", changedFrom: null, sourceMessageIds: [3] },
      ],
    });
    const a = mergeChat(null, upload());
    const marked = { ...a, statuses: { [a.items[0].id]: "confirmed" as const, [a.items[1].id]: "dismissed" as const } };
    // The AI renames and renumbers items on the second run; only the messages stay the same.
    const second = upload();
    second.items = [
      { ...second.items[1], id: "item-7", title: "Trip fee due" },
      { ...second.items[0], id: "item-9", title: "Fruit Day (bring a fruit)" },
      { ...second.items[2], id: "item-8" },
    ];
    const b = mergeChat(marked, second);
    const status = (title: string) => b.statuses[b.items.find((i) => i.title === title)!.id];
    expect(status("Fruit Day (bring a fruit)")).toBe("confirmed");
    expect(status("Trip fee due")).toBe("dismissed");
    expect(status("Library books")).toBeUndefined();
  });

  it("reopens an item when a new message changes its date", () => {
    const file = "WhatsApp Chat with LKG Sunflowers.txt";
    const a = mergeChat(null, brief(file, "Fruit Day"));
    const done = { ...a, statuses: { [a.items[0].id]: "confirmed" as const } };
    const later = brief(file, "Fruit Day");
    later.messages = [msg(1), msg(2), msg(3), { ...msg(4), text: "Fruit Day moved to Monday" }];
    later.items = [{ ...later.items[0], id: "item-4", date: "2026-12-28", changedFrom: "2026-12-24", sourceMessageIds: [2, 4] }];
    const b = mergeChat(done, later);
    expect(b.statuses[b.items[0].id]).toBeUndefined();

    // Same new message but no change to the date: the tick stays.
    const same = brief(file, "Fruit Day");
    same.messages = later.messages;
    same.items = [{ ...same.items[0], id: "item-5", sourceMessageIds: [2, 4] }];
    expect(mergeChat(done, same).statuses).toEqual({ [`LKG Sunflowers::item-5`]: "confirmed" });
  });

  it("keeps a tick on the right item when one message made several items", () => {
    const file = "WhatsApp Chat with LKG Sunflowers.txt";
    const picnic = (): ChildBrief => ({
      ...brief(file, "Drawing file"),
      items: [
        { id: "item-1", title: "Drawing file", category: "bring", date: "2026-12-24", isDueDate: false, action: "Send the drawing file", changedFrom: null, sourceMessageIds: [2] },
        { id: "item-2", title: "Picnic fee", category: "payment", date: "2026-12-24", isDueDate: true, action: "Pay ₹200", changedFrom: null, sourceMessageIds: [2] },
      ],
    });
    const a = mergeChat(null, picnic());
    const drawing = a.items.find((i) => i.category === "bring")!;
    const ticked = { ...a, statuses: { [drawing.id]: "confirmed" as const } };
    // Re-upload: the AI returns the same two items in the opposite order, with new ids.
    const again = picnic();
    again.items = [
      { ...again.items[1], id: "item-1" },
      { ...again.items[0], id: "item-2" },
    ];
    const b = mergeChat(ticked, again);
    const byCategory = (c: string) => b.statuses[b.items.find((i) => i.category === c)!.id];
    expect(byCategory("bring")).toBe("confirmed");
    expect(byCategory("payment")).toBeUndefined();
  });

  it("leaves items open when the match is unclear", () => {
    const file = "WhatsApp Chat with LKG Sunflowers.txt";
    const two = (): ChildBrief => ({
      ...brief(file, "Crayons"),
      items: [
        { id: "item-1", title: "Crayons", category: "bring", date: "2026-12-24", isDueDate: false, action: "Bring", changedFrom: null, sourceMessageIds: [2] },
        { id: "item-2", title: "Apron", category: "bring", date: "2026-12-24", isDueDate: false, action: "Bring", changedFrom: null, sourceMessageIds: [2] },
      ],
    });
    const a = mergeChat(null, two());
    const ticked = { ...a, statuses: { [a.items[0].id]: "confirmed" as const } };
    const again = two();
    again.items = again.items.map((i) => ({ ...i, title: "Art supplies" })); // titles can't tell them apart
    expect(mergeChat(ticked, again).statuses).toEqual({});
  });

  it("keeps two iPhone groups side by side, and a re-upload updates only its own group", async () => {
    const iphoneZip = async (group: string) => {
      const zip = zipSync({ "_chat.txt": strToU8("[20/12/2026, 09:00:00] Ms. Rao: hi") });
      const file = await readChatFile(new File([zip as BlobPart], `WhatsApp Chat - ${group}.zip`));
      if (!file.ok) throw new Error(file.message);
      return file.name;
    };
    const lkg = await iphoneZip("LKG Class");
    const swim = await iphoneZip("Swim Club");
    const a = mergeChat(null, brief(lkg, "Workbook fee"));
    const b = mergeChat(a, brief(swim, "Swim gala"));
    expect(b.groups?.map((g) => g.name)).toEqual(["LKG Class", "Swim Club"]);
    expect(b.items.map((i) => i.title)).toEqual(["Workbook fee", "Swim gala"]);
    const c = mergeChat(b, brief(swim, "Swim gala moved"));
    expect(c.items.map((i) => i.title).sort()).toEqual(["Swim gala moved", "Workbook fee"]);
  });

  it("keeps the saved AI list when the AI fails, and uses keyword results only when there is none", () => {
    const failed = { mode: "demo" as const, problem: "The AI service is busy right now." };
    const saved = mergeChat(null, brief("WhatsApp Chat with LKG Class.txt", "Winter Carnival"));
    expect(keepSavedList(saved, "LKG Class", failed)).toBe(true);
    expect(keepSavedList(saved, "Swim Club", failed)).toBe(false); // new group: nothing saved to keep
    expect(keepSavedList(null, "LKG Class", failed)).toBe(false);
    expect(keepSavedList(saved, "LKG Class", { mode: "ai", problem: null })).toBe(false);
    expect(keepSavedList(saved, "LKG Class", { mode: "demo", problem: null })).toBe(false); // no AI set up at all
    const demoSaved = mergeChat(null, { ...brief("WhatsApp Chat with LKG Class.txt", "Winter Carnival"), analysis: "demo" });
    expect(keepSavedList(demoSaved, "LKG Class", failed)).toBe(false);
  });
});
