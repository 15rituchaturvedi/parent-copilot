"use client";

import { buttonClasses } from "./ui";
import { FEEDBACK_URL } from "@/lib/feedback";
import { InstallCard } from "./ShareSetup";
import { daysAgo, fromIsoDate, shortDay } from "@/lib/dates";
import { capitalise, firstName } from "@/lib/labels";
import { childColour, childEmoji } from "@/lib/avatars";
import type { Profile } from "@/lib/types";

/** Open items for one child, split the way the brief groups them, plus when the chat was added. */
export type ChildCounts = {
  needsAction: number;
  upcoming: number;
  total: number;
  addedOn?: string; // "YYYY-MM-DD" the chat was uploaded (missing for older saves)
  lastMessage: string; // "YYYY-MM-DD" of the chat's last message
};

/** "💬 Chat added 2 days ago" or, for older saves, "💬 Chat up to Fri 27 Nov". */
function chatLine(counts: ChildCounts | null): string | null {
  if (!counts) return null;
  if (counts.addedOn) return `💬 Chat added ${daysAgo(counts.addedOn, new Date())}`;
  return `💬 Chat up to ${shortDay(fromIsoDate(counts.lastMessage))}`;
}

type Props = {
  profile: Profile;
  savedCounts: Record<string, ChildCounts | null>; // null if no chat yet
  onOpenChild: (childId: string) => void;
  onEditChild: (childId: string) => void;
  onAddChild: () => void;
  onEditParent: () => void;
};


/** "2 need action · 4 upcoming", "3 to look at", "All caught up" or "No chat added yet". */
function countsLine(counts: ChildCounts | null): { text: string; colour: string } {
  if (counts === null) return { text: "No chat added yet", colour: "text-muted" };
  if (counts.total === 0) return { text: "✓ All caught up", colour: "text-done" };
  const parts = [];
  if (counts.needsAction > 0) parts.push(`${counts.needsAction} need${counts.needsAction === 1 ? "s" : ""} action`);
  if (counts.upcoming > 0) parts.push(`${counts.upcoming} upcoming`);
  const rest = counts.total - counts.needsAction - counts.upcoming;
  if (rest > 0) parts.push(parts.length ? `${rest} more` : `${rest} to look at`);
  return { text: parts.join(" · "), colour: counts.needsAction > 0 ? "text-urgent" : "text-soon" };
}

/** The overview: one card per child. */
export default function WelcomeScreen({ profile, savedCounts, onOpenChild, onEditChild, onAddChild, onEditParent }: Props) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-display">Welcome {firstName(profile.parentName)} 👋</h1>
          <button
            type="button"
            onClick={onEditParent}
            aria-label="Edit your name"
            title="Edit your name"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-card text-lg"
          >
            ✏️
          </button>
        </div>
        <p className="text-muted">Here&apos;s your {profile.children.length > 1 ? "children's" : "child's"} overview for today.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {profile.children.map((child, index) => {
          const counts = countsLine(savedCounts[child.id]);
          const chat = chatLine(savedCounts[child.id]);
          const name = capitalise(child.name);
          return (
            // The whole card opens the child's notifications; the pencil sits on top and opens the editor.
            <div
              key={child.id}
              className="relative grid grid-cols-[56px_1fr_44px_44px] items-center gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm has-[>button:first-child:active]:scale-[0.99] has-[>button:first-child:hover]:brightness-[0.97] transition"
            >
              <button
                type="button"
                onClick={() => onOpenChild(child.id)}
                className="absolute inset-0 rounded-2xl"
                aria-label={`Open ${name}'s notifications`}
              />
              <span
                className={`pointer-events-none grid size-14 place-items-center rounded-full font-heading text-2xl font-bold ${childColour(child, index).soft} ${childColour(child, index).strong}`}
                aria-hidden="true"
              >
                {childEmoji(child) ?? (child.name.trim().charAt(0).toUpperCase() || "?")}
              </span>
              <span className="pointer-events-none flex min-w-0 flex-col gap-1">
                <span className="truncate font-heading text-title font-bold">{name}</span>
                {child.grade && <span className="truncate text-sm text-muted">🎓 {/^grade/i.test(child.grade) ? child.grade : `Grade: ${child.grade}`}</span>}
                {child.school && <span className="text-sm text-muted">🏫 {child.school}</span>}
                <span className={`text-sm font-semibold ${counts.colour}`}>{counts.text}</span>
                {chat && <span className="text-sm text-muted">{chat}</span>}
              </span>
              <button
                type="button"
                onClick={() => onEditChild(child.id)}
                aria-label={`Edit ${name}`}
                title={`Edit ${name}`}
                className="relative grid size-11 place-items-center rounded-xl border border-line bg-card text-lg"
              >
                ✏️
              </button>
              <span className="pointer-events-none grid size-11 place-items-center rounded-xl bg-brand-soft text-xl font-bold text-brand" aria-hidden="true">
                ›
              </span>
            </div>
          );
        })}
        <button
          type="button"
          onClick={onAddChild}
          className="flex min-h-24 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand/40 p-4 font-semibold text-brand"
        >
          <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-xl" aria-hidden="true">
            +
          </span>
          Add a child
        </button>
      </div>

      <InstallCard />


      {/* A quiet footer, so feedback doesn't compete with the children. The brief screen asks too, right after the results. */}
      <footer className="mt-4 flex flex-col items-center gap-3 border-t border-line pt-5 text-center sm:flex-row sm:justify-center">
        <p className="text-sm text-muted">Something missing or confusing? We&apos;d love to hear.</p>
        <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "text-sm")}>
          💬 Send feedback
        </a>
      </footer>
    </div>
  );
}
