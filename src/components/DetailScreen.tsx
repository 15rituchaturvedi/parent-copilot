"use client";

import { Badge, Button, Card, Label } from "./ui";
import { messageTime } from "@/lib/dates";
import { CATEGORY_LABELS, dueLabel, URGENCY_LABELS, URGENCY_STYLES } from "@/lib/labels";
import { getUrgency } from "@/lib/urgency";
import type { ActionItem, ChatMessage, ItemStatus } from "@/lib/types";

type Props = {
  item: ActionItem;
  messages: ChatMessage[]; // the saved messages; found by id
  status: ItemStatus;
  asOf: Date;
  onBack: () => void;
  onSetStatus: (status: ItemStatus) => void;
};

/** How many messages to show before and after the main source message. */
const CONTEXT_SIZE = 2;

/** One item in full, with every source message and the chat around it. */
export default function DetailScreen({ item, messages, status, asOf, onBack, onSetStatus }: Props) {
  const urgency = getUrgency(item, asOf);
  const style = URGENCY_STYLES[urgency];
  const mainSourceId = item.sourceMessageIds[0];
  const byId = new Map(messages.map((m) => [m.id, m]));
  const sources = item.sourceMessageIds.map((id) => byId.get(id)).filter((m): m is ChatMessage => Boolean(m));
  const nearby = messages.filter((m) => Math.abs(m.id - mainSourceId) <= CONTEXT_SIZE);

  return (
    <div className="flex flex-col gap-5">
      <Button variant="text" className="self-start" onClick={onBack}>
        ‹ Back to notifications
      </Button>

      {/* Wide screens: the item on the left, its messages on the right. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-10">
        <Card className="flex flex-col gap-4 lg:sticky lg:top-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={style.badge}>{URGENCY_LABELS[urgency]}</Badge>
            <Badge>{CATEGORY_LABELS[item.category]}</Badge>
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="text-title">{item.title}</h1>
            <p className={`font-semibold ${style.text}`}>{dueLabel(item, asOf)}</p>
            {item.changedFrom && (
              <p className="text-sm text-muted">
                Changed by a later message. Was <s>{item.changedFrom}</s>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <Label>What to do</Label>
            <p>{item.action}</p>
          </div>

          {status === "open" ? (
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => onSetStatus("confirmed")}>
                Confirm
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => onSetStatus("dismissed")}>
                Dismiss
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className={`text-sm font-semibold ${status === "confirmed" ? "text-done" : "text-muted"}`}>
                {status === "confirmed" ? "✓ Confirmed, on your list" : "Dismissed"}
              </span>
              <Button variant="link" className="text-sm" onClick={() => onSetStatus("open")}>
                Undo
              </Button>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3">
            <Label>{sources.length === 1 ? "Source message" : `Source messages (${sources.length})`}</Label>
            {sources.map((m, index) => (
              <MessageBubble key={m.id} message={m} label={sources.length > 1 ? (index === 0 ? "Latest" : "Earlier") : undefined} highlighted />
            ))}
          </section>

          <section className="flex flex-col gap-3">
            <Label>In the chat</Label>
            {nearby.map((m) => (
              <MessageBubble key={m.id} message={m} highlighted={m.id === mainSourceId} />
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message, label, highlighted }: { message: ChatMessage; label?: string; highlighted?: boolean }) {
  if (message.isSystem) {
    return <p className="text-center text-caption text-muted">{message.text}</p>;
  }
  return (
    <Card padding="md" as="div" highlighted={highlighted} className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-caption">
        <span className="truncate font-semibold">{message.sender}</span>
        <span className="shrink-0 text-muted">
          {label && <span className="mr-1 font-semibold text-brand">{label} ·</span>}
          {messageTime(message.sentAt)}
        </span>
      </div>
      <p className="break-words whitespace-pre-line">{message.isMedia ? "(photo or file, not included in export)" : message.text}</p>
    </Card>
  );
}
