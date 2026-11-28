"use client";

import ActionCard from "./ActionCard";
import { getUrgency, sortByUrgency } from "@/lib/urgency";
import type { ActionItem, ChatMessage, ItemStatus } from "@/lib/types";

type Props = {
  items: ActionItem[];
  messages: ChatMessage[];
  statuses: Record<string, ItemStatus>;
  asOf: Date;
  onOpenItem: (itemId: string) => void;
  onSetStatus: (itemId: string, status: ItemStatus) => void;
  onStartOver: () => void;
};

/** Screen 3: "Here's what matters", the list of cards. */
export default function ResultsScreen({ items, messages, statuses, asOf, onOpenItem, onSetStatus, onStartOver }: Props) {
  const sorted = sortByUrgency(items, asOf);
  const statusOf = (item: ActionItem) => statuses[item.id] ?? "open";

  const open = sorted.filter((i) => statusOf(i) === "open");
  const confirmed = sorted.filter((i) => statusOf(i) === "confirmed");
  const dismissed = sorted.filter((i) => statusOf(i) === "dismissed");
  const peopleCount = new Set(messages.map((m) => m.sender).filter(Boolean)).size;

  function renderCard(item: ActionItem) {
    return (
      <ActionCard
        key={item.id}
        item={item}
        source={messages[item.sourceMessageIds[0]]}
        urgency={getUrgency(item, asOf)}
        status={statusOf(item)}
        asOf={asOf}
        onOpen={() => onOpenItem(item.id)}
        onSetStatus={(status) => onSetStatus(item.id, status)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold">Here&apos;s what matters</h2>
        <p className="text-sm text-muted tabular-nums">
          {items.length} {items.length === 1 ? "thing" : "things"} in {messages.length} messages from {peopleCount} people,
          as of {asOf.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </p>
      </header>

      <p className="rounded-xl bg-soon-soft px-4 py-3 text-sm">
        Demo version: these results come from simple keyword rules, not AI yet. They can miss things.
      </p>

      <div className="flex flex-col gap-3">
        {open.map(renderCard)}
        {items.length === 0 && <EmptyState text="Nothing to act on in this chat. Enjoy the quiet week." />}
        {items.length > 0 && open.length === 0 && <EmptyState text="You've gone through everything. Nice work." />}
      </div>

      {confirmed.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">On your list ({confirmed.length})</h3>
          {confirmed.map(renderCard)}
        </section>
      )}

      {dismissed.length > 0 && <section className="flex flex-col gap-2">{dismissed.map(renderCard)}</section>}

      <button
        type="button"
        onClick={onStartOver}
        className="self-start rounded-xl border border-line px-4 py-2.5 font-semibold text-brand"
      >
        Upload another chat
      </button>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-2xl border border-line bg-card px-4 py-8 text-center text-muted">{text}</p>;
}
