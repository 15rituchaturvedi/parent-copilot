"use client";

import { UploadButton } from "./UploadPanel";
import { Badge, Button, Card, Label, Notice, SectionLabel } from "./ui";
import { GROUP_ORDER, groupItems, type BriefGroup } from "@/lib/brief";
import { RECENT_DAYS } from "@/lib/analyze";
import { fromIsoDate } from "@/lib/dates";
import { CATEGORY_LABELS, dueLabel } from "@/lib/labels";
import type { ActionItem, ChildBrief, ItemStatus } from "@/lib/types";

type Props = {
  childName: string;
  parentName: string;
  greeting: string; // "Good morning" etc., worked out by the page
  brief: ChildBrief;
  aiProblem: string | null; // why AI wasn't used for this chat, if it was tried
  error: string | null;
  onOpenItem: (itemId: string) => void;
  onSetStatus: (itemId: string, status: ItemStatus) => void;
  onFileChosen: (file: File) => void;
};

const GROUP_TITLES: Record<BriefGroup, { title: string; color: string }> = {
  needsAction: { title: "Needs action", color: "text-urgent" },
  upcoming: { title: "Upcoming", color: "text-soon" },
  remember: { title: "Remember", color: "text-brand" },
  fyi: { title: "FYI", color: "text-later" },
};

/** A child's brief: everything found in their class chat, in four groups. */
export default function BriefScreen({ childName, parentName, greeting, brief, aiProblem, error, onOpenItem, onSetStatus, onFileChosen }: Props) {
  const asOf = fromIsoDate(brief.asOf);
  const statusOf = (item: ActionItem) => brief.statuses[item.id] ?? "open";
  const visible = brief.items.filter((i) => statusOf(i) !== "dismissed");
  const dismissed = brief.items.filter((i) => statusOf(i) === "dismissed");
  const groups = groupItems(visible, asOf);

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Label className="text-brand">{childName} · Notifications</Label>
        <h1 className="text-title">
          {greeting}, {parentName} 👋
        </h1>
        <p className="text-muted">
          {visible.length > 0 ? "Here's what needs your attention." : "Nothing needs your attention in this chat."}
        </p>
        <p className="text-caption text-muted">
          {brief.items.length} found in {brief.messageCount} messages from the last {RECENT_DAYS} days · as of{" "}
          {asOf.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
        </p>
      </div>

      {brief.analysis === "ai" ? (
        <Notice tone="info">Found by AI. It can make mistakes, so check the source messages.</Notice>
      ) : (
        <Notice tone="warning">
          {aiProblem
            ? `${aiProblem} Showing keyword demo results instead, which can miss things.`
            : "Demo version: found with simple keyword rules, not AI. It can miss things."}
        </Notice>
      )}

      {/* On wide screens the four groups sit in two columns. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-10 lg:gap-y-8">
        {GROUP_ORDER.map((group) =>
          groups[group].length === 0 ? null : (
            <section key={group} className="flex flex-col gap-3">
              <SectionLabel className={GROUP_TITLES[group].color}>{GROUP_TITLES[group].title}</SectionLabel>
              {groups[group].map((item) => (
                <BriefRow key={item.id} group={group} item={item} asOf={asOf} confirmed={statusOf(item) === "confirmed"} onOpen={() => onOpenItem(item.id)} />
              ))}
            </section>
          ),
        )}
      </div>

      {dismissed.length > 0 && (
        <details className="rounded-xl border border-dashed border-line px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-muted">Dismissed ({dismissed.length})</summary>
          <ul className="mt-2 flex flex-col">
            {dismissed.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <span className="truncate text-sm text-muted">{item.title}</span>
                <Button variant="link" className="text-sm" onClick={() => onSetStatus(item.id, "open")}>
                  Undo
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      <div className="flex flex-col items-center gap-2 md:mx-auto md:w-full md:max-w-md">
        <UploadButton label="Add new WhatsApp chat" onFileChosen={onFileChosen} />
        <p className="text-center text-sm text-muted">Upload a new chat to refresh {childName}&apos;s notifications.</p>
      </div>
    </Card>
  );
}

type RowProps = { group: BriefGroup; item: ActionItem; asOf: Date; confirmed: boolean; onOpen: () => void };

/** One line on the brief. Each group has its own look, as in the design. Tapping opens the detail. */
function BriefRow({ group, item, asOf, confirmed, onOpen }: RowProps) {
  const date = item.date ? fromIsoDate(item.date) : null;
  const shortDate = date?.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const weekday = date?.toLocaleDateString("en-GB", { weekday: "long" });
  const done = confirmed && <Badge className="bg-done-soft text-done">✓ Done</Badge>;
  const base = "flex min-h-11 w-full items-center gap-3 text-left";

  if (group === "needsAction") {
    return (
      <button type="button" onClick={onOpen} className={`${base} rounded-2xl border border-urgent bg-card p-4`}>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-2 font-heading text-heading font-bold">
            <span className="truncate">{item.title}</span>
            {done}
          </span>
          <span className="truncate text-muted">{CATEGORY_LABELS[item.category]}</span>
          <span className="text-sm font-semibold text-urgent">{dueLabel(item, asOf)}</span>
        </span>
        <span className="text-xl text-urgent" aria-hidden="true">
          →
        </span>
      </button>
    );
  }

  if (group === "upcoming") {
    return (
      <button type="button" onClick={onOpen} className={`${base} border-l-4 border-soon py-1.5 pr-1 pl-4`}>
        <span className="flex min-w-0 flex-1 flex-col">
          {shortDate && <Label className="text-soon">{shortDate}</Label>}
          <span className="flex items-center gap-2 font-semibold">
            <span className="truncate">{item.title}</span>
            {done}
          </span>
        </span>
        <span className="shrink-0 text-sm text-muted">{weekday}</span>
      </button>
    );
  }

  if (group === "remember") {
    return (
      <button type="button" onClick={onOpen} className={`${base} rounded-xl bg-brand-soft px-4 py-3`}>
        <span aria-hidden="true">{item.category === "bring" ? "🎒" : "📌"}</span>
        <span className="flex min-w-0 flex-1 items-center gap-2 font-semibold">
          <span className="truncate">{item.title}</span>
          {done}
        </span>
        {weekday && <span className="shrink-0 text-sm font-semibold text-brand">{weekday}</span>}
      </button>
    );
  }

  return (
    <button type="button" onClick={onOpen} className={`${base} rounded-xl border border-line bg-card px-4 py-3`}>
      <span aria-hidden="true">💬</span>
      <span className="flex min-w-0 flex-1 items-center gap-2 font-semibold">
        <span className="truncate">{item.title}</span>
        {done}
      </span>
      <span className="shrink-0 text-sm text-muted">{date ? shortDate : "No date"}</span>
    </button>
  );
}
