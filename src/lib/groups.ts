import type { ChildBrief } from "./types";

/*
  A child can be in more than one WhatsApp group (class group, sports, transport...).
  Each upload is kept per group: a fresh export of the SAME group replaces that
  group's items, and a chat from a DIFFERENT group is added alongside.
*/

/** "WhatsApp Chat with LKG Sunflowers Parents.txt" -> "LKG Sunflowers Parents". */
export function groupNameFromFile(fileName: string): string {
  const base = fileName.replace(/^.*[\\/]/, "").replace(/\.(txt|zip)$/i, "").trim();
  const named = base.match(/^WhatsApp Chat (?:with|-)\s*(.+)$/i);
  return (named ? named[1] : base).replace(/\s*\(\d+\)$/, "").trim() || "Chat";
}

/** The chats a brief was built from. Older saved briefs have one, from their file name. */
export function briefGroups(brief: ChildBrief): NonNullable<ChildBrief["groups"]> {
  if (brief.groups?.length) return brief.groups;
  return [
    {
      name: groupNameFromFile(brief.fileName),
      fileName: brief.fileName,
      asOf: brief.asOf,
      addedOn: brief.addedOn,
      messageCount: brief.messageCount,
      peopleCount: brief.peopleCount,
    },
  ];
}

/**
  Adds a newly analysed chat to the child's saved brief.
  Message ids are renumbered so they can't clash with another group's,
  and item ids get the group's name in front so their Done / Not relevant
  marks stay separate.
*/
export function mergeChat(existing: ChildBrief | null, incoming: ChildBrief): ChildBrief {
  const name = groupNameFromFile(incoming.fileName);
  const prefix = (id: string) => `${name}::${id}`;
  const newGroup = {
    name,
    fileName: incoming.fileName,
    asOf: incoming.asOf,
    addedOn: incoming.addedOn,
    messageCount: incoming.messageCount,
    peopleCount: incoming.peopleCount,
  };

  // What we keep from before: every other group. Older saves have no group tags, so
  // untagged items and messages belong to the brief's first (only) group.
  const firstOld = existing ? briefGroups(existing)[0].name : "";
  const oldGroups = existing ? briefGroups(existing).filter((g) => g.name !== name) : [];
  const keptNames = new Set(oldGroups.map((g) => g.name));
  const keptItems = (existing?.items ?? [])
    .map((i) => ({ ...i, group: i.group ?? firstOld }))
    .filter((i) => keptNames.has(i.group));
  const keptMessages = (existing?.messages ?? [])
    .map((m) => ({ ...m, group: m.group ?? firstOld }))
    .filter((m) => keptNames.has(m.group));
  const keptIds = new Set(keptItems.map((i) => i.id));
  const keptStatuses = Object.fromEntries(Object.entries(existing?.statuses ?? {}).filter(([id]) => keptIds.has(id)));

  // New messages start well after the highest id already kept, so "messages around it"
  // on the detail screen never mixes two groups.
  const offset = keptMessages.reduce((max, m) => Math.max(max, m.id + 1000), 0);
  const newMessages = incoming.messages.map((m) => ({ ...m, id: m.id + offset, group: name }));
  const newItems = incoming.items.map((i) => ({
    ...i,
    id: prefix(i.id),
    group: name,
    sourceMessageIds: i.sourceMessageIds.map((id) => id + offset),
  }));

  const groups = [...oldGroups, newGroup];
  return {
    fileName: incoming.fileName,
    asOf: groups.map((g) => g.asOf).sort().at(-1) ?? incoming.asOf,
    addedOn: incoming.addedOn,
    messageCount: groups.reduce((n, g) => n + g.messageCount, 0),
    peopleCount: groups.reduce((n, g) => n + g.peopleCount, 0),
    items: [...keptItems, ...newItems],
    analysis: incoming.analysis,
    statuses: keptStatuses,
    messages: [...keptMessages, ...newMessages],
    groups,
  };
}
