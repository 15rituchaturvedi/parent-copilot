"use client";

import { friendlyDate, messageTime } from "@/lib/dates";
import { CATEGORY_LABELS, URGENCY_LABELS, URGENCY_STYLES } from "@/lib/labels";
import type { ActionItem, ChatMessage, ItemStatus, Urgency } from "@/lib/types";

type Props = {
  item: ActionItem;
  source: ChatMessage;
  urgency: Urgency;
  status: ItemStatus;
  asOf: Date;
  onOpen: () => void;
  onSetStatus: (status: ItemStatus) => void;
};

/** One "Here's what matters" card. */
export default function ActionCard({ item, source, urgency, status, asOf, onOpen, onSetStatus }: Props) {
  const style = URGENCY_STYLES[urgency];

  // A dismissed card shrinks to one line with an Undo button.
  if (status === "dismissed") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-line px-4 py-3">
        <span className="truncate text-sm text-muted">Dismissed: {item.title}</span>
        <button type="button" onClick={() => onSetStatus("open")} className="text-sm font-medium text-brand underline">
          Undo
        </button>
      </div>
    );
  }

  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl border bg-card p-4 ${status === "confirmed" ? "border-done" : "border-line"}`}
    >
      <div className="grid grid-cols-[14px_1fr_auto] items-start gap-2.5">
        <span className={`mt-1.5 size-3.5 rounded-full ${style.dot}`} aria-hidden="true" />
        <div className="min-w-0">
          <h3 className="text-lg leading-snug font-bold">{item.title}</h3>
          <p className={`font-semibold ${style.text}`}>
            {item.date ? `${item.isDueDate ? "Due " : ""}${friendlyDate(item.date, asOf)}` : "No date given"}
          </p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap uppercase ${style.badge}`}>
          {URGENCY_LABELS[urgency]}
        </span>
      </div>

      <p className="text-[15px]">{item.action}</p>

      {item.changedFrom && (
        <p className="text-sm text-muted">
          Changed by a later message. Was <s>{item.changedFrom}</s>
        </p>
      )}

      {/* The source message. Tapping it opens the detail screen. */}
      <button
        type="button"
        onClick={onOpen}
        className="flex flex-col gap-1 rounded-xl bg-page px-3 py-2.5 text-left text-sm"
        aria-label={`See the source message for ${item.title}`}
      >
        <span className="line-clamp-3 break-words">“{source.text}”</span>
        <span className="flex justify-between gap-2 text-xs text-muted">
          <span className="truncate">
            {source.sender}, {messageTime(source.sentAt)}
          </span>
          <span className="shrink-0 font-medium text-brand">Details ›</span>
        </span>
      </button>

      <p className="text-xs tracking-wide text-muted uppercase">{CATEGORY_LABELS[item.category]}</p>

      {status === "confirmed" ? (
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-done">✓ Confirmed, on your list</span>
          <button type="button" onClick={() => onSetStatus("open")} className="text-sm font-medium text-brand underline">
            Undo
          </button>
        </div>
      ) : (
        <StatusButtons onSetStatus={onSetStatus} />
      )}
    </article>
  );
}

export function StatusButtons({ onSetStatus }: { onSetStatus: (status: ItemStatus) => void }) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => onSetStatus("confirmed")}
        className="flex-1 rounded-xl bg-brand px-4 py-2.5 font-semibold text-white"
      >
        Confirm
      </button>
      <button
        type="button"
        onClick={() => onSetStatus("dismissed")}
        className="flex-1 rounded-xl border border-line px-4 py-2.5 font-semibold text-brand"
      >
        Dismiss
      </button>
    </div>
  );
}
