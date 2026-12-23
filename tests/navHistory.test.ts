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
