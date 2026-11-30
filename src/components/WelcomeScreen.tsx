"use client";

import { Button, buttonClasses } from "./ui";
import { FEEDBACK_URL } from "@/lib/feedback";
import { ExportHelp } from "./UploadPanel";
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
  onEditProfile: () => void;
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
export default function WelcomeScreen({ profile, savedCounts, onOpenChild, onEditProfile }: Props) {
  return (
    <div className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-4xl">
      <div className="flex flex-col gap-1">
        <h1 className="text-display">Welcome {firstName(profile.parentName)} 👋</h1>
        <p className="text-muted">Here&apos;s your {profile.children.length > 1 ? "children's" : "child's"} overview for today.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {profile.children.map((child, index) => {
          const counts = countsLine(savedCounts[child.id]);
          const chat = chatLine(savedCounts[child.id]);
          const name = capitalise(child.name);
          return (
            <button
              key={child.id}
              type="button"
              onClick={() => onOpenChild(child.id)}
              className="grid grid-cols-[56px_1fr_44px] items-center gap-4 rounded-2xl border border-line bg-card p-4 text-left shadow-sm"
              aria-label={`Open ${name}'s notifications`}
            >
              <span
                className={`grid size-14 place-items-center rounded-full font-heading text-2xl font-bold ${childColour(child, index).soft} ${childColour(child, index).strong}`}
                aria-hidden="true"
              >
                {childEmoji(child) ?? (child.name.trim().charAt(0).toUpperCase() || "?")}
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="truncate font-heading text-title font-bold">{name}</span>
                {child.grade && <span className="truncate text-sm text-muted">🎓 {/^grade/i.test(child.grade) ? child.grade : `Grade: ${child.grade}`}</span>}
                {child.school && <span className="text-sm text-muted">🏫 {child.school}</span>}
                <span className={`text-sm font-semibold ${counts.colour}`}>{counts.text}</span>
                {chat && <span className="text-sm text-muted">{chat}</span>}
              </span>
              <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-xl font-bold text-brand" aria-hidden="true">
                ›
              </span>
            </button>
          );
        })}
      </div>

      <InstallCard />

      <section className="flex flex-col gap-3 rounded-2xl bg-brand-soft p-4">
        <h2 className="text-heading text-brand">💡 Tip: keep it fresh</h2>
        <p className="text-sm text-ink">
          Export the class chat every few days and add it here, so you never miss a new message. Tap a child, then
          <b> Add new WhatsApp chat</b>.
        </p>
        <ExportHelp title="How to export your class chat" />
      </section>

      {/* Two clear buttons: side by side on wider screens, stacked on a phone. */}
      <div className="grid gap-3 sm:grid-cols-2 md:mx-auto md:w-full md:max-w-xl">
        <Button variant="secondary" className="w-full" onClick={onEditProfile}>
          ✏️ Edit profile or add a child
        </Button>
        <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "w-full")}>
          💬 Send feedback
        </a>
      </div>
    </div>
  );
}
