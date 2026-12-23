"use client";

import { useState } from "react";

import FeedbackFooter from "./FeedbackFooter";
import { ExportHelp, UploadButton } from "./UploadPanel";
import { Badge, Button, Card, Label, Notice, SectionLabel } from "./ui";
import {
  countByDate,
  GROUP_ORDER,
  groupItems,
  groupOf,
  bagItems,
  nextUpItem,
  type BriefGroup,
} from "@/lib/brief";
import DatePicker from "./DatePicker";
import { addToCalendar, addWeeklyReminder } from "@/lib/calendar";
import { hasSundayReminder, saveSundayReminder } from "@/lib/storage";
import { RECENT_DAYS } from "@/lib/analyze";
import { daysAgo, fromIsoDate, shortDay } from "@/lib/dates";
import { briefGroups } from "@/lib/groups";
import { CATEGORY_ICONS, CATEGORY_LABELS, dueLabel } from "@/lib/labels";
import { isUrgentCancellation } from "@/lib/urgency";
import type { ActionItem, ChildBrief, ItemStatus } from "@/lib/types";

type Props = {
  childName: string;
  parentName: string;
  greeting: string; // "Good morning" etc., worked out by the page
  brief: ChildBrief;
  aiProblem: string | null; // why AI wasn't used for this chat, if it was tried
  keptNote?: string | null; // the last upload couldn't be analysed, so the earlier list was kept
  error: string | null;
  onOpenItem: (itemId: string) => void;
  onSetStatus: (itemId: string, status: ItemStatus) => void;
  onFileChosen: (file: File) => void;
  tab: BriefTab;
  onTabChange: (tab: BriefTab) => void;
};

/** The two tabs on the brief: things still to do, and things marked done or not relevant. */
export type BriefTab = "todo" | "done";

const GROUP_TITLES: Record<BriefGroup, { title: string; color: string }> = {
  needsAction: { title: "Needs action", color: "text-urgent" },
  upcoming: { title: "Upcoming", color: "text-soon" },
  remember: { title: "Remember", color: "text-brand" },
  fyi: { title: "FYI", color: "text-later" },
};

/** A child's brief: everything found in their class chat, in four groups. */
export default function BriefScreen({
  childName,
  parentName,
  greeting,
  brief,
  aiProblem,
  keptNote = null,
  error,
  onOpenItem,
  onSetStatus,
  onFileChosen,
  tab,
  onTabChange,
}: Props) {
  const asOf = fromIsoDate(brief.asOf);
  const chats = briefGroups(brief);
  const manyChats = chats.length > 1;
  const statusOf = (item: ActionItem) => brief.statuses[item.id] ?? "open";
  const toDo = brief.items.filter((i) => statusOf(i) === "open");
  const done = brief.items.filter((i) => statusOf(i) === "confirmed");
  const dismissed = brief.items.filter((i) => statusOf(i) === "dismissed");
  // Cancellations for the next 2 days: pinned above everything, so a last-minute change isn't missed.
  const cancelled = toDo.filter((i) => isUrgentCancellation(i, asOf));
  // Tomorrow's bag: what the child must take, wear or hand in tomorrow. Shown first, and not repeated below.
  const bag = bagItems(toDo, asOf).filter((i) => !cancelled.includes(i));
  const rest = toDo.filter((i) => !bag.includes(i) && !cancelled.includes(i));
  // The most urgent item gets its own card at the top, so it isn't repeated in the list below.
  const nextUp = nextUpItem(rest, asOf);
  const groups = groupItems(
    rest.filter((i) => i !== nextUp),
    asOf,
  );

  // The optional date picker: open or closed, and the day picked (null = show everything).
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const counts = countByDate(toDo);
  const onPickedDay = pickedDate
    ? toDo.filter((i) => i.date === pickedDate)
    : [];
  // Open the calendar on the month of the next dated item, or the chat's month if there are none.
  const firstDated = Object.keys(counts)
    .filter((d) => d >= brief.asOf)
    .sort()[0];
  const startMonth = firstDated ? fromIsoDate(firstDated) : asOf;

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Label className="text-brand">{childName} · Notifications</Label>
        <h1 className="text-title">
          {parentName ? `${greeting}, ${parentName}` : greeting} 👋
        </h1>
        <p className="text-muted">
          {toDo.length > 0
            ? "Here's what needs your attention."
            : brief.items.length > 0
              ? "You're all caught up. 🎉"
              : "Nothing needs your attention in this chat."}
        </p>
        <p className="text-caption text-muted">
          {brief.items.length} found in {brief.messageCount} messages
          {manyChats ? ` across ${chats.length} chats` : ""} from the last {RECENT_DAYS} days · as of {shortDay(asOf)}
        </p>
      </div>

      {keptNote && <Notice tone="warning">{keptNote}</Notice>}

      {brief.analysis === "ai" ? (
        <Notice tone="info">
          Found by AI. It can make mistakes, so check the source messages.
        </Notice>
      ) : (
        <Notice tone="warning">
          {aiProblem
            ? `${aiProblem} Showing keyword demo results instead, which can miss things.`
            : "Demo version: found with simple keyword rules, not AI. It can miss things."}
        </Notice>
      )}

      <div
        role="tablist"
        aria-label="Notifications"
        className="grid grid-cols-2 gap-1 rounded-xl bg-page p-1"
      >
        <TabButton
          selected={tab === "todo"}
          onClick={() => onTabChange("todo")}
        >
          To do ({toDo.length})
        </TabButton>
        <TabButton
          selected={tab === "done"}
          onClick={() => onTabChange("done")}
        >
          Done ({done.length + dismissed.length})
        </TabButton>
      </div>

      {tab === "todo" ? (
        toDo.length === 0 ? (
          <p className="py-6 text-center text-muted">
            Nothing left to do here. Items you mark as done move to the Done
            tab.
          </p>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Pick a date: hidden until tapped, so the list stays simple for most parents. */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setCalendarOpen((open) => !open)}
              >
                📅 {calendarOpen ? "Hide calendar" : "View by date"}
              </Button>
              {pickedDate && (
                <Button
                  variant="soft"
                  onClick={() => setPickedDate(null)}
                  ariaLabel="Show all items"
                >
                  {shortDay(fromIsoDate(pickedDate))} ✕
                </Button>
              )}
            </div>
            {calendarOpen && (
              <DatePicker
                counts={counts}
                today={asOf}
                selected={pickedDate}
                startMonth={startMonth}
                onPick={(iso) => {
                  setPickedDate(iso);
                  setCalendarOpen(false);
                }}
              />
            )}

            {pickedDate ? (
              <section className="flex flex-col gap-3">
                <SectionLabel className="text-brand">
                  On {shortDay(fromIsoDate(pickedDate))} ({onPickedDay.length})
                </SectionLabel>
                {onPickedDay.map((item) => (
                  <BriefRow
                    key={item.id}
                    group={groupOf(item, asOf)}
                    item={item}
                    chatName={manyChats ? item.group : undefined}
                    asOf={asOf}
                    confirmed={false}
                    onOpen={() => onOpenItem(item.id)}
                  />
                ))}
                {onPickedDay.length === 0 && (
                  <p className="text-center text-muted">
                    Nothing left to do on this day.
                  </p>
                )}
                <Button
                  variant="text"
                  className="self-center"
                  onClick={() => setPickedDate(null)}
                >
                  ← Show all items
                </Button>
              </section>
            ) : (
              <>
                {cancelled.length > 0 && (
                  <CancelledCard items={cancelled} asOf={asOf} onOpen={onOpenItem} />
                )}
                {bag.length > 0 && (
                  <TomorrowsBag
                    items={bag}
                    childName={childName}
                    onOpen={onOpenItem}
                    onTick={(id) => onSetStatus(id, "confirmed")}
                  />
                )}
                {nextUp && (
                  <NextUpCard
                    item={nextUp}
                    asOf={asOf}
                    onOpen={() => onOpenItem(nextUp.id)}
                    onDone={() => onSetStatus(nextUp.id, "confirmed")}
                    onCalendar={() =>
                      addToCalendar(nextUp, childName, brief.messages.find((m) => m.id === nextUp.sourceMessageIds[0])?.text ?? "")
                    }
                  />
                )}

                <SundayReminderCard />

                {/* On wide screens the four groups sit in two columns. */}
                <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-10 lg:gap-y-8">
                  {GROUP_ORDER.map((group) =>
                    groups[group].length === 0 ? null : (
                      <section key={group} className="flex flex-col gap-3">
                        <SectionLabel className={GROUP_TITLES[group].color}>
                          {GROUP_TITLES[group].title}
                        </SectionLabel>
                        {groups[group].map((item) => (
                          <BriefRow
                            key={item.id}
                            group={group}
                            item={item}
                            chatName={manyChats ? item.group : undefined}
                            asOf={asOf}
                            confirmed={false}
                            onOpen={() => onOpenItem(item.id)}
                          />
                        ))}
                      </section>
                    ),
                  )}
                </div>
              </>
            )}
          </div>
        )
      ) : (
        <div className="flex flex-col gap-3">
          {done.length === 0 && dismissed.length === 0 && (
            <p className="py-6 text-center text-muted">
              Nothing here yet. Open an item and tap “Mark as done”.
            </p>
          )}
          {done.map((item) => (
            <BriefRow
              key={item.id}
              group="done"
              item={item}
              chatName={manyChats ? item.group : undefined}
              asOf={asOf}
              confirmed={false}
              onOpen={() => onOpenItem(item.id)}
            />
          ))}
          {dismissed.length > 0 && (
            <details className="rounded-xl border border-dashed border-line px-4 py-3">
              <summary className="cursor-pointer text-sm font-semibold text-muted">
                Not relevant ({dismissed.length})
              </summary>
              <ul className="mt-2 flex flex-col">
                {dismissed.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate text-sm text-muted">
                      {item.title}
                    </span>
                    <Button
                      variant="link"
                      className="text-sm"
                      onClick={() => onSetStatus(item.id, "open")}
                    >
                      Undo
                    </Button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      <div className="flex flex-col items-center gap-2 md:mx-auto md:w-full md:max-w-md">
        <UploadButton
          label="Add new WhatsApp chat"
          onFileChosen={onFileChosen}
        />
        <p className="text-center text-sm text-muted">
          💡 Tip: add a fresh export every few days, so you never miss a new message for {childName}.
          Chats from other groups (sports, transport) are kept side by side.
        </p>
        <div className="w-full rounded-xl bg-page px-4 py-3 text-sm">
          <p className="font-semibold">Chats for {childName}</p>
          <ul className="mt-1 flex flex-col gap-1 text-muted">
            {chats.map((c) => (
              <li key={c.name}>
                💬 {c.name}
                {c.addedOn ? ` · added ${daysAgo(c.addedOn, new Date())}` : ""}
              </li>
            ))}
          </ul>
        </div>
        <div className="w-full">
          <ExportHelp title="How to export your class chat" />
        </div>
      </div>

      {/* Same quiet feedback line as the overview, after the parent has seen the results. */}
      <FeedbackFooter />
    </Card>
  );
}

/** One of the two tabs at the top of the brief. */
function TabButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${selected ? "bg-card text-brand shadow-sm" : "text-muted"}`}
    >
      {children}
    </button>
  );
}

type RowProps = {
  group: BriefGroup | "done";
  item: ActionItem;
  asOf: Date;
  confirmed: boolean;
  onOpen: () => void;
  chatName?: string; // which group it came from, shown when the child has several chats
};

/** The coloured left edge and date colour for each group. */
const GROUP_EDGE: Record<BriefGroup | "done", { edge: string; date: string }> =
  {
    done: { edge: "border-l-done", date: "text-muted" },
    needsAction: { edge: "border-l-urgent", date: "text-urgent" },
    upcoming: { edge: "border-l-soon", date: "text-soon" },
    remember: { edge: "border-l-brand", date: "text-brand" },
    fyi: { edge: "border-l-later", date: "text-muted" },
  };

/** One item on the brief. Every group uses the same card; only the colour of its left edge changes. */
function BriefRow({ group, item, asOf, confirmed, onOpen, chatName }: RowProps) {
  const style = GROUP_EDGE[group];
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex min-h-11 w-full items-center gap-3 rounded-xl border border-l-4 border-line ${style.edge} bg-card px-4 py-3 text-left`}
    >
      <span
        className="grid size-10 shrink-0 place-items-center rounded-full bg-page text-xl"
        aria-hidden="true"
      >
        {CATEGORY_ICONS[item.category]}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2 font-semibold">
          <span className="truncate">{item.title}</span>
          {confirmed && (
            <Badge className="bg-done-soft text-done">✓ Done</Badge>
          )}
        </span>
        <span className="text-sm text-muted">
          {CATEGORY_LABELS[item.category]} ·{" "}
          <span className={`font-semibold ${style.date}`}>
            {dueLabel(item, asOf)}
          </span>
        </span>
        {chatName && <span className="truncate text-caption text-muted">💬 {chatName}</span>}
      </span>
      <span className="text-lg text-muted" aria-hidden="true">
        ›
      </span>
    </button>
  );
}

type NextUpProps = {
  item: ActionItem;
  asOf: Date;
  onOpen: () => void;
  onDone: () => void;
  onCalendar: () => void;
};

/** The big card at the top: the one thing to deal with first, with its buttons right there. */
function NextUpCard({ item, asOf, onOpen, onDone, onCalendar }: NextUpProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-brand p-5 text-on-brand shadow-sm">
      <button
        type="button"
        onClick={onOpen}
        className="flex flex-col gap-2 text-left"
      >
        <span className="text-caption font-semibold tracking-wider uppercase opacity-80">
          Next up · {dueLabel(item, asOf)}
        </span>
        <span className="flex items-center gap-3">
          <span
            className="grid size-12 shrink-0 place-items-center rounded-full bg-white/15 text-2xl"
            aria-hidden="true"
          >
            {CATEGORY_ICONS[item.category]}
          </span>
          <span className="font-heading text-title font-bold">
            {item.title}
          </span>
        </span>
        <span className="opacity-90">{item.action}</span>
      </button>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onDone}
          className="min-h-11 flex-1 rounded-full bg-white px-4 font-semibold text-brand shadow-md"
        >
          Mark done
        </button>
        {item.date && (
          <button
            type="button"
            onClick={onCalendar}
            className="min-h-11 flex-1 rounded-full border border-white/60 px-4 font-semibold"
          >
            📅 Calendar
          </button>
        )}
      </div>
    </div>
  );
}

type BagProps = {
  items: ActionItem[];
  childName: string;
  onOpen: (itemId: string) => void;
  onTick: (itemId: string) => void;
};

/** A tick list for packing the bag tonight. Ticking an item marks it done. */
function TomorrowsBag({ items, childName, onOpen, onTick }: BagProps) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border-2 border-soon bg-soon-soft p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-card text-2xl" aria-hidden="true">
          🎒
        </span>
        <div className="flex flex-col">
          <span className="font-heading text-lg font-bold">Tomorrow&apos;s bag</span>
          <span className="text-sm text-muted">Pack tonight for {childName}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 rounded-xl bg-card px-3 py-2">
            <button
              type="button"
              onClick={() => onTick(item.id)}
              aria-label={`Packed: ${item.title}`}
              className="grid size-8 shrink-0 place-items-center rounded-lg border-2 border-soon text-soon"
            />
            <button type="button" onClick={() => onOpen(item.id)} className="flex min-w-0 flex-1 flex-col text-left">
              <span className="font-semibold">
                {CATEGORY_ICONS[item.category]} {item.title}
              </span>
              <span className="text-sm text-muted">{item.action}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
  Asks once for a weekly Sunday reminder in the phone's calendar. After the tap it
  says "added" until the parent leaves the brief, then never shows again.
*/
function SundayReminderCard() {
  // The brief only renders in the browser (it comes from saved data), so reading storage here is safe.
  const [state, setState] = useState<"hidden" | "ask" | "added">(() => (hasSundayReminder() ? "hidden" : "ask"));
  if (state === "hidden") return null;

  if (state === "added") {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-done/40 bg-done-soft p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-card text-xl text-done" aria-hidden="true">
          ✓
        </span>
        <div className="flex flex-col">
          <span className="font-semibold">Sunday reminder added</span>
          <span className="text-sm text-muted">Your calendar will remind you every Sunday at 6 pm.</span>
        </div>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-2xl" aria-hidden="true">
          📅
        </span>
        <div className="flex flex-col">
          <span className="font-heading text-lg font-bold">Never miss next week&apos;s news</span>
          <span className="text-sm text-muted">Get a reminder every Sunday at 6 pm to add the latest class chat.</span>
        </div>
      </div>
      <Button
        variant="secondary"
        onClick={() => {
          addWeeklyReminder();
          saveSundayReminder();
          setState("added");
        }}
      >
        Remind me every Sunday
      </Button>
    </section>
  );
}

type CancelledProps = { items: ActionItem[]; asOf: Date; onOpen: (itemId: string) => void };

/** Last-minute cancellations (today to the day after tomorrow), pinned at the very top. */
function CancelledCard({ items, asOf, onOpen }: CancelledProps) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border-2 border-urgent bg-urgent-soft p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-card text-2xl" aria-hidden="true">
          🚫
        </span>
        <div className="flex flex-col">
          <span className="font-heading text-lg font-bold text-urgent">Cancelled or called off</span>
          <span className="text-sm text-muted">Last-minute changes in the next 2 days</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onOpen(item.id)}
              className="flex w-full items-center gap-3 rounded-xl bg-card px-3 py-2 text-left"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">{item.title}</span>
                <span className="text-sm text-muted">
                  <span className="font-semibold text-urgent">{dueLabel(item, asOf)}</span> · {item.action}
                </span>
              </span>
              <span className="text-lg text-muted" aria-hidden="true">›</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
