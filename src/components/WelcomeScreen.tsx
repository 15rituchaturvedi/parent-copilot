"use client";

import { Button, Card, Label } from "./ui";
import FeedbackFooter from "./FeedbackFooter";
import { InstallCard } from "./ShareSetup";
import { daysAgo, daysBetween, fromIsoDate, shortDay } from "@/lib/dates";
import { URGENCY_STYLES, capitalise, dueLabel, firstName } from "@/lib/labels";
import { getUrgency } from "@/lib/urgency";
import type { ComingUpEntry } from "@/lib/brief";
import { childColour, childEmoji } from "@/lib/avatars";
import { HappyDoodle, StepDoodle } from "./Doodles";
import HowToVideo from "./HowToVideo";
import type { Profile } from "@/lib/types";

/** Open items for one child, split the way the brief groups them, plus when the chat was added. */
export type ChildCounts = {
  needsAction: number;
  upcoming: number;
  total: number;
  addedOn?: string; // "YYYY-MM-DD" the chat was uploaded (missing for older saves)
  lastMessage: string; // "YYYY-MM-DD" of the chat's last message
  chatCount?: number; // how many WhatsApp groups the child has chats from
};

/** "💬 Chat added 2 days ago" or, for older saves, "💬 Chat up to Fri 27 Nov". */
function chatLine(counts: ChildCounts | null): string | null {
  if (!counts) return null;
  if (counts.addedOn && (counts.chatCount ?? 1) > 1)
    return `💬 ${counts.chatCount} chats · last added ${daysAgo(counts.addedOn, new Date())}`;
  if (counts.addedOn) return `💬 Chat added ${daysAgo(counts.addedOn, new Date())}`;
  return `💬 Chat up to ${shortDay(fromIsoDate(counts.lastMessage))}`;
}

/** True when the chat is a week old or more, so it's time for a fresh export. */
function chatIsStale(counts: ChildCounts | null, today: Date): boolean {
  const added = counts?.addedOn ?? counts?.lastMessage;
  return !!added && daysBetween(fromIsoDate(added), today) >= 7;
}

type Props = {
  profile: Profile;
  savedCounts: Record<string, ChildCounts | null>; // null if no chat yet
  onOpenChild: (childId: string) => void;
  onEditChild: (childId: string) => void;
  onAddChild: () => void;
  onEditParent: () => void;
  comingUp: { soon: ComingUpEntry[]; next: ComingUpEntry | null }; // today and tomorrow, and the first thing after
  today: Date;
  onOpenItem: (childId: string, itemId: string) => void;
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
export default function WelcomeScreen({ profile, savedCounts, onOpenChild, onEditChild, onAddChild, onEditParent, comingUp, today, onOpenItem }: Props) {
  const anyChat = profile.children.some((c) => savedCounts[c.id]);
  // The child whose chat was added longest ago: the one most likely to need a fresh export.
  const oldestChat = profile.children
    .filter((c) => savedCounts[c.id])
    .sort((a, b) => (savedCounts[a.id]?.addedOn ?? "").localeCompare(savedCounts[b.id]?.addedOn ?? ""))[0];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-display">{profile.parentName.trim() ? `Welcome ${firstName(profile.parentName)}` : "Welcome"} 👋</h1>
          <button
            type="button"
            onClick={onEditParent}
            aria-label={profile.parentName.trim() ? "Edit your name" : "Add your name"}
            title={profile.parentName.trim() ? "Edit your name" : "Add your name"}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-card text-lg"
          >
            ✏️
          </button>
        </div>
        <p className="text-muted">Here&apos;s your {profile.children.length > 1 ? "children's" : "child's"} overview for today.</p>
      </div>

      {/* On a laptop: children on the left, a helpful panel on the right. Stacked on smaller screens. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className="grid gap-3 md:grid-cols-2">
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
                {child.grade && <span className="truncate text-sm text-muted">🎓 {child.grade}</span>}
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
              {chatIsStale(savedCounts[child.id], today) && (
                <button
                  type="button"
                  onClick={() => onOpenChild(child.id)}
                  className="relative col-span-4 min-h-11 rounded-full bg-brand px-4 font-semibold text-on-brand shadow-sm"
                >
                  💬 Add this week&apos;s chat
                </button>
              )}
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

      {anyChat ? (
        <ComingUpPanel
          profile={profile}
          soon={comingUp.soon}
          next={comingUp.next}
          today={today}
          onOpenItem={onOpenItem}
          onAddChat={() => oldestChat && onOpenChild(oldestChat.id)}
        />
      ) : (
        <HowItWorksPanel />
      )}
      </div>

      <InstallCard />


      <FeedbackFooter />
    </div>
  );
}

/** Before any chat is added: three steps, so a new parent knows to tap a child's card. */
function HowItWorksPanel() {
  const steps = [
    { doodle: "plane" as const, title: "Export your class chat", text: "In WhatsApp, open the class group, then ⋮ › More › Export chat › Without media." },
    { doodle: "backpack" as const, title: "Tap your child's card", text: "Then upload the chat file. On Android you can also share it straight to Bellara from WhatsApp." },
    { doodle: "star" as const, title: "Get your to-do list", text: "Deadlines, events and things to bring, each with the message it came from." },
  ];
  return (
    <Card as="section" className="flex flex-col gap-4">
      <Label className="text-brand">How Bellara works</Label>
      <ol className="flex flex-col gap-4">
        {steps.map((step, i) => (
          <li key={step.title} className="grid grid-cols-[36px_1fr] gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand" aria-hidden="true">
              <StepDoodle which={step.doodle} />
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold">
                {i + 1}. {step.title}
              </span>
              <span className="text-sm text-muted">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <HowToVideo />
    </Card>
  );
}

type ComingUpProps = {
  profile: Profile;
  soon: ComingUpEntry[];
  next: ComingUpEntry | null;
  today: Date;
  onOpenItem: (childId: string, itemId: string) => void;
  onAddChat: () => void;
};

/**
 * Once chats are added: what's happening or due today and tomorrow, across all children.
 * When those two days are clear it shows the next thing after; when nothing is ahead, a nudge to add a fresh chat.
 */
function ComingUpPanel({ profile, soon, next, today, onOpenItem, onAddChat }: ComingUpProps) {
  const row = (entry: ComingUpEntry) => <ComingUpRow key={`${entry.childId}-${entry.item.id}`} profile={profile} entry={entry} today={today} onOpenItem={onOpenItem} />;
  return (
    <Card as="section" className="flex flex-col gap-3">
      <Label className="text-brand">Coming up · today and tomorrow</Label>
      {soon.length > 0 ? (
        <ul className="flex flex-col gap-2">{soon.map(row)}</ul>
      ) : next ? (
        <>
          <p className="font-semibold text-done">✓ Nothing for today or tomorrow.</p>
          <p className="text-sm text-muted">Next after that:</p>
          <ul className="flex flex-col gap-2">{row(next)}</ul>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <HappyDoodle className="h-10 w-16 shrink-0 text-soon" />
            <p className="font-semibold text-done">All caught up. Nothing coming up.</p>
          </div>
          <p className="text-sm text-muted">Class chats move fast. Add a fresh export every few days so you don&apos;t miss anything new.</p>
          <Button variant="secondary" onClick={onAddChat}>
            ➕ Add a new chat
          </Button>
        </>
      )}
    </Card>
  );
}

/** One item: the child's avatar, the title, and the child's name with the date. Tapping opens the item. */
function ComingUpRow({ profile, entry, today, onOpenItem }: { profile: Profile; entry: ComingUpEntry; today: Date; onOpenItem: (childId: string, itemId: string) => void }) {
  const { childId, item } = entry;
  const index = profile.children.findIndex((c) => c.id === childId);
  const child = profile.children[index];
  if (!child) return null;
  const colour = childColour(child, index);
  const urgency = URGENCY_STYLES[getUrgency(item, today)];
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpenItem(childId, item.id)}
        className="grid w-full grid-cols-[40px_1fr_auto] items-center gap-3 rounded-xl border border-line bg-card px-3 py-2.5 text-left"
      >
        <span className={`grid size-10 place-items-center rounded-full text-xl font-bold ${colour.soft} ${colour.strong}`} aria-hidden="true">
          {childEmoji(child) ?? (child.name.trim().charAt(0).toUpperCase() || "?")}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-semibold">{item.title}</span>
          <span className="truncate text-sm text-muted">
            {capitalise(child.name)} · <span className={`font-semibold ${urgency.text}`}>{dueLabel(item, today)}</span>
          </span>
        </span>
        <span className="text-xl text-muted" aria-hidden="true">
          ›
        </span>
      </button>
    </li>
  );
}
