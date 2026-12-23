import type { ActionItem, ChatMessage, ChildBrief, ItemStatus } from "./types";
import { isCancellation } from "./urgency";

/*
  A child can be in more than one WhatsApp group (class group, sports, transport...).
  Each upload is kept per group: a fresh export of the SAME group replaces that
  group's items, and a chat from a DIFFERENT group is added alongside.
*/

const WHATSAPP_NAME = /^WhatsApp Chat (?:with|-)\s*(.+)$/i;
const baseName = (fileName: string) => fileName.replace(/^.*[\\/]/, "").replace(/\.(txt|zip)$/i, "").trim();

/**
  "WhatsApp Chat with LKG Sunflowers Parents.txt" (Android) or
  "WhatsApp Chat - LKG Class.zip" (iPhone) -> the group's name.
*/
export function groupNameFromFile(fileName: string): string {
  const base = baseName(fileName);
  const named = base.match(WHATSAPP_NAME);
  if (!named && base.toLowerCase() === "_chat") return "WhatsApp chat"; // iPhone's name for every chat
  return (named ? named[1] : base).replace(/\s*\(\d+\)$/, "").trim() || "Chat";
}

/**
  True if the file name says which WhatsApp group it is. iPhone's "_chat.txt"
  (the chat inside every iPhone zip) and renamed files don't.
*/
export function hasGroupName(fileName: string): boolean {
  return WHATSAPP_NAME.test(baseName(fileName));
}

/** The saved analysis ("ai" or "demo") of one of the brief's groups, or null if it has no such group. */
export function groupAnalysis(brief: ChildBrief | null, name: string): "ai" | "demo" | null {
  if (!brief) return null;
  const group = briefGroups(brief).find((g) => g.name === name);
  if (!group) return null;
  return group.analysis ?? brief.analysis ?? null;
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
  True when the AI failed for a group that already has a saved AI list. The app then
  keeps that list and its ticks instead of replacing it with weaker keyword results.
*/
export function keepSavedList(existing: ChildBrief | null, group: string, result: { mode: "ai" | "demo"; problem: string | null }): boolean {
  return result.mode === "demo" && result.problem !== null && groupAnalysis(existing, group) === "ai";
}

/**
  Adds a newly analysed chat to the child's saved brief.
  Message ids are renumbered so they can't clash with another group's,
  and item ids get the group's name in front so their Done / Not relevant
  marks stay separate.
*/
export function mergeChat(existing: ChildBrief | null, incoming: ChildBrief, groupName?: string): ChildBrief {
  const name = groupName ?? groupNameFromFile(incoming.fileName);
  const prefix = (id: string) => `${name}::${id}`;
  const newGroup = {
    name,
    fileName: incoming.fileName,
    asOf: incoming.asOf,
    addedOn: incoming.addedOn,
    messageCount: incoming.messageCount,
    peopleCount: incoming.peopleCount,
    analysis: incoming.analysis,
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
  const keptStatuses: Record<string, ItemStatus> = Object.fromEntries(
    Object.entries(existing?.statuses ?? {}).filter(([id]) => keptIds.has(id)),
  );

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

  // The same group uploaded again: carry over Done / Not relevant from its old items.
  const carried = existing
    ? carryStatuses(
        (existing.items ?? []).filter((i) => (i.group ?? firstOld) === name),
        (existing.messages ?? []).filter((m) => (m.group ?? firstOld) === name),
        existing.statuses ?? {},
        newItems,
        newMessages,
      )
    : {};

  const groups = [...oldGroups, newGroup];
  return {
    fileName: incoming.fileName,
    asOf: groups.map((g) => g.asOf).sort().at(-1) ?? incoming.asOf,
    addedOn: incoming.addedOn,
    messageCount: groups.reduce((n, g) => n + g.messageCount, 0),
    peopleCount: groups.reduce((n, g) => n + g.peopleCount, 0),
    items: [...keptItems, ...newItems],
    analysis: incoming.analysis,
    statuses: { ...keptStatuses, ...carried },
    messages: [...keptMessages, ...newMessages],
    groups,
  };
}

/** A message's fingerprint: who sent it, when, and what it said. Ids change between uploads; these don't. */
function messageKey(m: ChatMessage): string {
  return `${m.sender}|${new Date(m.sentAt).getTime()}|${m.text}`;
}

/**
  Matches each new item to an old item of the same group, so a re-upload keeps the
  parent's Done / Not relevant marks.

  Every old item takes part, open ones too, so a tick can't jump to a neighbour.
  A pair must share a source message (same sender, time and text) and have the
  same category; ids and titles are ignored because the AI rewords and renumbers
  them. When one message produced several items, a matching date ranks a pair
  higher. If two pairs are equally good for the same item, the match is unclear
  and the item is left open: a missed tick is better than a wrong one.

  A mark is dropped (the item reopens) when the item has a new source message and
  its date changed or it became a cancellation.
*/
export function carryStatuses(
  oldItems: ActionItem[],
  oldMessages: ChatMessage[],
  oldStatuses: Record<string, ItemStatus>,
  newItems: ActionItem[],
  newMessages: ChatMessage[],
): Record<string, ItemStatus> {
  const oldKeyById = new Map(oldMessages.map((m) => [m.id, messageKey(m)]));
  const newKeyById = new Map(newMessages.map((m) => [m.id, messageKey(m)]));
  const keysOf = (item: ActionItem, byId: Map<number, string>) =>
    new Set(item.sourceMessageIds.map((id) => byId.get(id)).filter((k): k is string => !!k));
  const oldKeys = new Map(oldItems.map((o) => [o.id, keysOf(o, oldKeyById)]));
  const newKeys = new Map(newItems.map((n) => [n.id, keysOf(n, newKeyById)]));

  // Every possible pair, before anything is copied.
  type Pair = { n: ActionItem; o: ActionItem; score: number };
  const pairs: Pair[] = [];
  for (const n of newItems) {
    const nk = newKeys.get(n.id)!;
    for (const o of oldItems) {
      if (o.category !== n.category) continue;
      if (![...oldKeys.get(o.id)!].some((k) => nk.has(k))) continue;
      pairs.push({ n, o, score: o.date === n.date ? 1 : 0 });
    }
  }

  // Best pairs first. At each score, a pair counts only if it is the one free
  // choice for both of its items; otherwise those items are left unmatched.
  const usedNew = new Set<string>();
  const usedOld = new Set<string>();
  const matches: Pair[] = [];
  for (const score of [1, 0]) {
    const level = pairs.filter((p) => p.score === score && !usedNew.has(p.n.id) && !usedOld.has(p.o.id));
    const countNew = new Map<string, number>();
    const countOld = new Map<string, number>();
    for (const p of level) {
      countNew.set(p.n.id, (countNew.get(p.n.id) ?? 0) + 1);
      countOld.set(p.o.id, (countOld.get(p.o.id) ?? 0) + 1);
    }
    for (const p of level) {
      if (countNew.get(p.n.id) === 1 && countOld.get(p.o.id) === 1) matches.push(p);
    }
    // Items seen at this score are settled: matched, or unclear and left open.
    for (const p of level) {
      usedNew.add(p.n.id);
      usedOld.add(p.o.id);
    }
  }

  const result: Record<string, ItemStatus> = {};
  for (const { n, o } of matches) {
    const status = oldStatuses[o.id];
    if (!status || status === "open") continue;
    const hasNewSource = [...newKeys.get(n.id)!].some((k) => !oldKeys.get(o.id)!.has(k));
    const changed = o.date !== n.date || (isCancellation(n) && !isCancellation(o));
    if (hasNewSource && changed) continue; // news since the parent marked it: show it again
    result[n.id] = status;
  }
  return result;
}
