"use client";

import { StatusButtons } from "./ActionCard";
import { friendlyDate, messageTime } from "@/lib/dates";
import { CATEGORY_LABELS, URGENCY_LABELS, URGENCY_STYLES } from "@/lib/labels";
import { getUrgency } from "@/lib/urgency";
import type { ActionItem, ChatMessage, ItemStatus } from "@/lib/types";

type Props = {
  item: ActionItem;
  messages: ChatMessage[];
  status: ItemStatus;
  asOf: Date;
  onBack: () => void;
  onSetStatus: (status: ItemStatus) => void;
};

/** How many messages to show before and after the main source message. */
const CONTEXT_SIZE = 2;

/** Screen 4: one item in full, with every source message and the chat around it. */
export default function DetailScreen({ item, messages, status, asOf, onBack, onSetStatus }: Props) {
  const urgency = getUrgency(item, asOf);
  const style = URGENCY_STYLES[urgency];
  const mainSourceId = item.sourceMessageIds[0];
  const nearby = messages.slice(Math.max(0, mainSourceId - CONTEXT_SIZE), mainSourceId + CONTEXT_SIZE + 1);

  return (
    <div className="flex flex-col gap-5">
      <button type="button" onClick={onBack} className="self-start font-medium text-brand">
        ‹ Back to results
      </button>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tracking-wide uppercase ${style.badge}`}>
            {URGENCY_LABELS[urgency]}
          </span>
          <span className="text-xs tracking-wide text-muted uppercase">{CATEGORY_LABELS[item.category]}</span>
        </div>

        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold">{item.title}</h2>
          <p className={`font-semibold ${style.text}`}>
            {item.date ? `${item.isDueDate ? "Due " : ""}${friendlyDate(item.date, asOf)}` : "No date given"}
          </p>
          {item.changedFrom && (
            <p className="text-sm text-muted">
              Changed by a later message. Was <s>{item.changedFrom}</s>
            </p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">What to do</p>
          <p className="mt-1">{item.action}</p>
        </div>

        {status === "open" ? (
          <StatusButtons onSetStatus={onSetStatus} />
        ) : (
          <div className="flex items-center justify-between">
            <span className={`text-sm font-semibold ${status === "confirmed" ? "text-done" : "text-muted"}`}>
              {status === "confirmed" ? "✓ Confirmed, on your list" : "Dismissed"}
            </span>
            <button type="button" onClick={() => onSetStatus("open")} className="text-sm font-medium text-brand underline">
              Undo
            </button>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">
          Source {item.sourceMessageIds.length === 1 ? "message" : `messages (${item.sourceMessageIds.length})`}
        </h3>
        {item.sourceMessageIds.map((id, index) => (
          <MessageBubble
            key={id}
            message={messages[id]}
            label={item.sourceMessageIds.length > 1 ? (index === 0 ? "Latest" : "Earlier") : undefined}
            highlighted
          />
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">In the chat</h3>
        {nearby.map((m) => (
          <MessageBubble key={m.id} message={m} highlighted={m.id === mainSourceId} />
        ))}
      </section>
    </div>
  );
}

function MessageBubble({ message, label, highlighted }: { message: ChatMessage; label?: string; highlighted?: boolean }) {
  if (message.isSystem) {
    return <p className="text-center text-xs text-muted">{message.text}</p>;
  }
  return (
    <div
      className={`flex flex-col gap-1 rounded-2xl border px-4 py-3 ${
        highlighted ? "border-brand bg-brand-soft" : "border-line bg-card"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="truncate font-semibold">{message.sender}</span>
        <span className="shrink-0 text-muted">
          {label && <span className="mr-1 font-semibold text-brand">{label} ·</span>}
          {messageTime(message.sentAt)}
        </span>
      </div>
      <p className="text-[15px] break-words whitespace-pre-line">{message.isMedia ? "(photo or file, not included in export)" : message.text}</p>
    </div>
  );
}
