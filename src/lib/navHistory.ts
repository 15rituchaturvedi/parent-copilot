/*
  The phone's Back button and the on-screen back buttons share the browser's history.

  Only a tap that goes deeper adds a history entry: overview -> a child's list, and
  list (or the overview's "Coming up") -> an item, overview -> an edit screen, and
  Analyse on a chat shared from WhatsApp. Chrome on Android skips entries
  added without a tap, so Back never adds one: it only shows the screen saved in the
  entry it lands on, or the overview if there is none. Changes without a tap (such as
  processing -> the finished list) replace the current entry instead.
*/

/** What a history entry remembers. No entry (null) means the overview. */
export type NavEntry =
  | { screen: "child"; childId: string; depth: number }
  | { screen: "detail"; childId: string; itemId: string; depth: number }
  | { screen: "edit"; depth: number }; // edit parent, add or edit a child: Back returns to the overview

export type NavScreen =
  | { name: "welcome" }
  | { name: "child"; childId: string }
  | { name: "detail"; childId: string; itemId: string }
  | { name: "edit" };

/** The parts of window.history we use, so tests can pass a fake one. */
export type HistoryLike = {
  state: unknown;
  pushState(data: unknown, unused: string): void;
  replaceState(data: unknown, unused: string): void;
  back(): void;
};

function asEntry(state: unknown): NavEntry | null {
  if (!state || typeof state !== "object") return null;
  const s = state as Partial<NavEntry> & { screen?: string };
  if (s.screen === "edit") return s as NavEntry;
  if (s.screen === "child" && typeof s.childId === "string") return s as NavEntry;
  if (s.screen === "detail" && typeof s.childId === "string" && typeof (s as { itemId?: unknown }).itemId === "string") return s as NavEntry;
  return null;
}

/** How many taps deep the current entry is (0 = the entry the app opened on). */
export function currentDepth(history: HistoryLike): number {
  return asEntry(history.state)?.depth ?? 0;
}

/** A tap that goes deeper: a new history entry. */
export function pushScreen(history: HistoryLike, screen: Exclude<NavScreen, { name: "welcome" }>): void {
  history.pushState(toEntry(screen, currentDepth(history) + 1), "");
}

/** A change without a tap (e.g. processing -> list): replace the current entry. */
export function replaceScreen(history: HistoryLike, screen: NavScreen): void {
  history.replaceState(screen.name === "welcome" ? null : toEntry(screen, currentDepth(history)), "");
}

/**
  An on-screen back button. If the app added the current entry, go back in history,
  so the phone's Back and the button always agree. Otherwise (the app opened here)
  show the fallback screen in place. Returns the screen to show now, or null when
  the popstate event will show it.
*/
export function goBack<T extends NavScreen>(history: HistoryLike, fallback: T): T | null {
  if (currentDepth(history) > 0) {
    history.back();
    return null;
  }
  replaceScreen(history, fallback);
  return fallback;
}

/**
  The screen to show for a history entry the browser landed on (after Back or Forward).
  A child or item that no longer exists falls back to the overview. An edit screen
  isn't reopened from history (its form would be empty): it shows the overview.
*/
export function screenFromState(
  state: unknown,
  exists: { child: (childId: string) => boolean; item: (childId: string, itemId: string) => boolean },
): Exclude<NavScreen, { name: "edit" }> {
  const entry = asEntry(state);
  if (!entry || entry.screen === "edit" || !exists.child(entry.childId)) return { name: "welcome" };
  if (entry.screen === "child") return { name: "child", childId: entry.childId };
  if (!exists.item(entry.childId, entry.itemId)) return { name: "welcome" };
  return { name: "detail", childId: entry.childId, itemId: entry.itemId };
}

function toEntry(screen: Exclude<NavScreen, { name: "welcome" }>, depth: number): NavEntry {
  if (screen.name === "edit") return { screen: "edit", depth };
  return screen.name === "child"
    ? { screen: "child", childId: screen.childId, depth }
    : { screen: "detail", childId: screen.childId, itemId: screen.itemId, depth };
}
