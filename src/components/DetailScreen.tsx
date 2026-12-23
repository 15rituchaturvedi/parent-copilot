"use client";

import { Button, Card, Label } from "./ui";
import { addToCalendar } from "@/lib/calendar";
import { messageTime } from "@/lib/dates";
import { CATEGORY_LABELS, dueLabel, urgencyLabel, URGENCY_STYLES } from "@/lib/labels";
import { getUrgency } from "@/lib/urgency";
import type { ActionItem, ChatMessage, ItemStatus } from "@/lib/types";

type Props = {
  item: ActionItem;
  messages: ChatMessage[]; // the saved messages; found by id
  status: ItemStatus;
  asOf: Date;
  childName: string; // used in the calendar event title
  onSetStatus: (status: ItemStatus) => void;
};

/** How many messages to show before and after the main source message. */
const CONTEXT_SIZE = 2;

/** One item in full, with every source message and the chat around it. */
export default function DetailScreen({ item, messages, status, asOf, childName, onSetStatus }: Props) {
  const urgency = getUrgency(item, asOf);
  const style = URGENCY_STYLES[urgency];
  const mainSourceId = item.sourceMessageIds[0];
  const byId = new Map(messages.map((m) => [m.id, m]));
  const sources = item.sourceMessageIds.map((id) => byId.get(id)).filter((m): m is ChatMessage => Boolean(m));
  // The messages around the main one, leaving out the source messages already shown above.
  const sourceIds = new Set(item.sourceMessageIds);
  const nearby = messages.filter((m) => Math.abs(m.id - mainSourceId) <= CONTEXT_SIZE && !sourceIds.has(m.id));

  return (
    <div className="flex flex-col gap-5">
      {/* Wide screens: the item on the left, its messages on the right. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-10">
        <Card className="flex flex-col gap-4 lg:sticky lg:top-6">
          {/* Plain text, not pills, so it doesn't look like something to tap. */}
          <Label>
            <span className={style.text}>{urgencyLabel(item, asOf)}</span> · {CATEGORY_LABELS[item.category]}
          </Label>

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
                Mark as done
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => onSetStatus("dismissed")}>
                Not relevant
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className={`text-sm font-semibold ${status === "confirmed" ? "text-done" : "text-muted"}`}>
                {status === "confirmed" ? "✓ Done" : "Marked not relevant"}
              </span>
              <Button variant="link" className="text-sm" onClick={() => onSetStatus("open")}>
                Undo
              </Button>
            </div>
          )}

          {item.date && (
            <div className="flex flex-col gap-1">
              <Button variant="secondary" onClick={() => addToCalendar(item, childName, sources[0]?.text ?? "")}>
                📅 Add to calendar
              </Button>
              <p className="text-center text-caption text-muted">Your calendar will remind you at 6 pm the day before, or at 7 am on the day if it&apos;s already past 6 pm.</p>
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

          {nearby.length > 0 && (
            <section className="flex flex-col gap-3">
              <Label>Other messages around it</Label>
              {nearby.map((m) => (
                <MessageBubble key={m.id} message={m} />
              ))}
            </section>
          )}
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
