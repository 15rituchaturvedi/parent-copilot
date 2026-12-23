import type { ChatMessage, ChildBrief, Profile } from "./types";

/*
  Saves the profile and each child's brief in the browser (localStorage).
  Nothing is saved online. Clearing the browser's site data wipes it.
  Every read and write is wrapped in try/catch because private browsing
  or a full storage can make localStorage throw.
*/

// Keys keep the old "parent-copilot" name so data saved before the rename to Yaadly isn't lost.
const PROFILE_KEY = "parent-copilot:profile";
const briefKey = (childId: string) => `parent-copilot:brief:${childId}`;

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadProfile(): Profile | null {
  return read<Profile>(PROFILE_KEY);
}

export function saveProfile(profile: Profile): boolean {
  return write(PROFILE_KEY, profile);
}

export function loadBrief(childId: string): ChildBrief | null {
  const brief = read<ChildBrief>(briefKey(childId));
  if (!brief) return null;
  // JSON turns dates into strings; turn them back into Dates.
  brief.messages = brief.messages.map((m) => ({ ...m, sentAt: new Date(m.sentAt) }));
  return brief;
}

export function saveBrief(childId: string, brief: ChildBrief): boolean {
  return write(briefKey(childId), brief);
}

export function deleteBrief(childId: string) {
  try {
    localStorage.removeItem(briefKey(childId));
  } catch {
    // nothing to do
  }
}

/** Keeps the messages the items point to, plus `around` messages either side. */
export function keepNeededMessages(messages: ChatMessage[], sourceIds: number[], around = 2): ChatMessage[] {
  const keep = new Set<number>();
  for (const id of sourceIds) {
    for (let i = id - around; i <= id + around; i++) keep.add(i);
  }
  return messages.filter((m) => keep.has(m.id));
}

// One Sunday reminder covers every child, so it's saved once, not per child.
const REMINDER_KEY = "parent-copilot:sunday-reminder";

/** True once the parent has added the weekly Sunday reminder to their calendar. */
export function hasSundayReminder(): boolean {
  return read<boolean>(REMINDER_KEY) === true;
}

export function saveSundayReminder(): boolean {
  return write(REMINDER_KEY, true);
}
