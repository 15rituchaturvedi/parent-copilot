import { describe, expect, it } from "vitest";
import { goBack, pushScreen, replaceScreen, screenFromState, type HistoryLike, type NavScreen } from "../src/lib/navHistory";

/** A fake browser history. back() moves down the stack and reports the state it lands on, like popstate. */
function fakeHistory() {
  const stack: unknown[] = [null]; // the entry the app opened on
  let index = 0;
  const landed: unknown[] = [];
  const history: HistoryLike & { left: boolean } = {
    left: false,
    get state() {
      return stack[index];
    },
    pushState(data) {
      stack.splice(index + 1, stack.length, data);
      index++;
    },
    replaceState(data) {
      stack[index] = data;
    },
    back() {
      if (index === 0) history.left = true; // Back on the first entry leaves the app
      else landed.push(stack[--index]);
    },
  };
  return { history, landed, size: () => stack.length };
}

const exists = { child: (id: string) => id === "c1", item: (id: string, itemId: string) => id === "c1" && itemId === "i1" };
const screenAfterBack = (h: ReturnType<typeof fakeHistory>) => screenFromState(h.landed.at(-1), exists);

describe("phone Back button", () => {
  it("goes item -> list -> overview, then leaves the app", () => {
    const h = fakeHistory();
    pushScreen(h.history, { name: "child", childId: "c1" }); // tap a child card
    pushScreen(h.history, { name: "detail", childId: "c1", itemId: "i1" }); // tap an item

    h.history.back();
    expect(screenAfterBack(h)).toEqual({ name: "child", childId: "c1" });
    h.history.back();
    expect(screenAfterBack(h)).toEqual({ name: "welcome" });
    expect(h.history.left).toBe(false);
    h.history.back();
    expect(h.history.left).toBe(true);
    expect(h.size()).toBe(3); // Back itself never added an entry
  });

  it("an item opened from Coming up on the overview goes straight back to the overview", () => {
    const h = fakeHistory();
    pushScreen(h.history, { name: "detail", childId: "c1", itemId: "i1" });
    h.history.back();
    expect(screenAfterBack(h)).toEqual({ name: "welcome" });
  });

  it("processing -> list replaces the entry, so Back still goes to the overview", () => {
    const h = fakeHistory();
    pushScreen(h.history, { name: "child", childId: "c1" });
    replaceScreen(h.history, { name: "child", childId: "c1" }); // the finished list after an upload
    pushScreen(h.history, { name: "detail", childId: "c1", itemId: "i1" });
    h.history.back();
    h.history.back();
    expect(screenAfterBack(h)).toEqual({ name: "welcome" });
  });

  it("on-screen back buttons use the same history as the phone's Back", () => {
    const h = fakeHistory();
    pushScreen(h.history, { name: "child", childId: "c1" });
    pushScreen(h.history, { name: "detail", childId: "c1", itemId: "i1" });
    expect(goBack(h.history, { name: "child", childId: "c1" })).toBeNull(); // the popstate shows it
    expect(screenAfterBack(h)).toEqual({ name: "child", childId: "c1" });
    expect(goBack(h.history, { name: "welcome" })).toBeNull();
    expect(screenAfterBack(h)).toEqual({ name: "welcome" });
  });

  it("when the app opened on a list (a shared chat), the on-screen button shows the overview without leaving", () => {
    const h = fakeHistory();
    replaceScreen(h.history, { name: "child", childId: "c1" });
    const fallback: NavScreen = { name: "welcome" };
    expect(goBack(h.history, fallback)).toEqual(fallback);
    expect(h.history.left).toBe(false);
    expect(h.history.state).toBeNull();
  });

  it("shows the overview if the saved child or item no longer exists", () => {
    expect(screenFromState({ screen: "child", childId: "gone", depth: 1 }, exists)).toEqual({ name: "welcome" });
    expect(screenFromState({ screen: "detail", childId: "c1", itemId: "gone", depth: 2 }, exists)).toEqual({ name: "welcome" });
    expect(screenFromState(null, exists)).toEqual({ name: "welcome" });
    expect(screenFromState({ something: "else" }, exists)).toEqual({ name: "welcome" });
  });
});

/**
  A fake history that behaves like Chrome on Android. If a page adds an entry without
  a tap, Back skips the entry it was added on top of. tap() marks code as running in a tap.
*/
function chromeHistory() {
  const stack: { state: unknown; byTap: boolean }[] = [{ state: null, byTap: true }];
  let index = 0;
  let inTap = false;
  const landed: unknown[] = [];
  const history = {
    left: false,
    pushesWithoutTap: 0,
    get state() {
      return stack[index].state;
    },
    pushState(data: unknown) {
      if (!inTap) history.pushesWithoutTap++;
      stack.splice(index + 1, stack.length, { state: data, byTap: inTap });
      index++;
    },
    replaceState(data: unknown) {
      stack[index] = { ...stack[index], state: data };
    },
    back() {
      let target = index - 1;
      while (target >= 0 && !stack[target + 1].byTap) target--; // skip entries a no-tap push sat on
      if (target < 0) {
        history.left = true;
        return;
      }
      index = target;
      landed.push(stack[index].state);
    },
  };
  const tap = (fn: () => void) => {
    inTap = true;
    fn();
    inTap = false;
  };
  return { history: history as HistoryLike & { left: boolean; pushesWithoutTap: number }, landed, tap, phoneBack: () => history.back() };
}

describe("phone Back after a chat is analysed (Chrome skips entries added without a tap)", () => {
  const where = (c: ReturnType<typeof chromeHistory>) => screenFromState(c.landed.at(-1), exists);

  it("shared from WhatsApp: Analyse adds the list's entry in the tap, so Back goes to the overview", () => {
    const c = chromeHistory();
    // The app opens on the shared-chat screen (no entry of its own), the parent taps Analyse.
    c.tap(() => pushScreen(c.history, { name: "child", childId: "c1" }));
    replaceScreen(c.history, { name: "child", childId: "c1" }); // processing finished, no tap
    c.tap(() => pushScreen(c.history, { name: "detail", childId: "c1", itemId: "i1" }));
    c.phoneBack();
    expect(where(c)).toEqual({ name: "child", childId: "c1" });
    c.phoneBack();
    expect(where(c)).toEqual({ name: "welcome" });
    expect(c.history.left).toBe(false);
    expect(c.history.pushesWithoutTap).toBe(0);
  });

  it("edit screens: Back returns to the overview, and save or cancel leaves no extra entry", () => {
    const c = chromeHistory();
    c.tap(() => pushScreen(c.history, { name: "edit" })); // tap the pencil
    c.phoneBack();
    expect(where(c)).toEqual({ name: "welcome" });
    expect(c.history.left).toBe(false);

    c.tap(() => pushScreen(c.history, { name: "edit" })); // open it again, then Save
    c.tap(() => expect(goBack(c.history, { name: "welcome" })).toBeNull());
    expect(where(c)).toEqual({ name: "welcome" });
    expect(c.history.state).toBeNull(); // back on the first entry: nothing left behind
    c.phoneBack();
    expect(c.history.left).toBe(true); // the next Back leaves, as it should from the overview
    expect(c.history.pushesWithoutTap).toBe(0);
  });

  it("upload button: Back from the finished list goes to the overview (first visit and returning parent)", () => {
    for (const firstVisit of [true, false]) {
      const c = chromeHistory();
      // First visit: tapping Save on the profile opens the child's list. Returning: tapping the child's card.
      c.tap(() => pushScreen(c.history, { name: "child", childId: "c1" }));
      // The parent taps Upload; the file picker and the AI call take a while, then the list replaces the entry.
      replaceScreen(c.history, { name: "child", childId: "c1" });
      c.phoneBack();
      expect(where(c), firstVisit ? "first visit" : "returning").toEqual({ name: "welcome" });
      expect(c.history.left).toBe(false);
      expect(c.history.pushesWithoutTap).toBe(0);
    }
  });

  it("an entry added without a tap is skipped by Chrome (why Back used to leave the app)", () => {
    const c = chromeHistory();
    pushScreen(c.history, { name: "child", childId: "c1" }); // the old bug: pushed after an await
    c.phoneBack();
    expect(c.history.pushesWithoutTap).toBe(1);
    expect(c.history.left).toBe(true);
  });
});
