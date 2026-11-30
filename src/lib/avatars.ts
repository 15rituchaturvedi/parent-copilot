/*
  The animal avatars and colours a parent can pick for each child.
  They are plain emoji, so there are no image files to load.
*/
import type { Child } from "./types";

export const AVATARS = [
  { id: "fox", emoji: "🦊", name: "Fox" },
  { id: "panda", emoji: "🐼", name: "Panda" },
  { id: "koala", emoji: "🐨", name: "Koala" },
  { id: "rabbit", emoji: "🐰", name: "Rabbit" },
  { id: "tiger", emoji: "🐯", name: "Tiger" },
  { id: "owl", emoji: "🦉", name: "Owl" },
  { id: "bear", emoji: "🐻", name: "Bear" },
  { id: "penguin", emoji: "🐧", name: "Penguin" },
];

/** Each colour: the soft background, the strong text/ring colour, and the swatch shown in the picker. */
export const COLOURS = [
  {
    id: "teal",
    name: "Teal",
    soft: "bg-brand-soft",
    strong: "text-brand",
    swatch: "bg-brand",
  },
  {
    id: "orange",
    name: "Orange",
    soft: "bg-soon-soft",
    strong: "text-soon",
    swatch: "bg-soon",
  },
  {
    id: "blue",
    name: "Blue",
    soft: "bg-later-soft",
    strong: "text-later",
    swatch: "bg-later",
  },
  {
    id: "green",
    name: "Green",
    soft: "bg-done-soft",
    strong: "text-done",
    swatch: "bg-done",
  },
  {
    id: "plum",
    name: "Plum",
    soft: "bg-plum-soft",
    strong: "text-plum",
    swatch: "bg-plum",
  },
  {
    id: "red",
    name: "Red",
    soft: "bg-urgent-soft",
    strong: "text-urgent",
    swatch: "bg-urgent",
  },
];

/** The child's chosen colour, or one picked by their place in the list if they haven't chosen. */
export function childColour(child: Child, index: number) {
  return (
    COLOURS.find((c) => c.id === child.colour) ??
    COLOURS[index % COLOURS.length]
  );
}

/** The child's emoji, or null if none was picked (then the first letter of their name is shown). */
export function childEmoji(child: Child): string | null {
  return AVATARS.find((a) => a.id === child.avatar)?.emoji ?? null;
}
