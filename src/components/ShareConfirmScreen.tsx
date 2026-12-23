"use client";

import { useState } from "react";
import { Button, Card, Label, Notice } from "./ui";
import { ExportHelp } from "./UploadPanel";
import { childColour, childEmoji } from "@/lib/avatars";
import { capitalise } from "@/lib/labels";
import { fileSize } from "@/lib/sharedFile";
import type { Child } from "@/lib/types";

type Props = {
  file: File | null; // null when the share couldn't be received
  error: string | null;
  kids: Child[];
  hasBrief: (childId: string) => boolean;
  onAnalyse: (childId: string) => void;
  onCancel: () => void;
  onUploadInstead: () => void;
};

/**
 * Shown when a WhatsApp export is shared to Bellara from Android's Share menu.
 * Nothing is sent to the AI until the parent checks the file and taps Analyse.
 */
export default function ShareConfirmScreen({ file, error, kids: children, hasBrief, onAnalyse, onCancel, onUploadInstead }: Props) {
  const [childId, setChildId] = useState<string | null>(children.length === 1 ? children[0].id : null);

  if (!file || error) {
    return (
      <Card className="flex flex-col gap-4 md:mx-auto md:w-full md:max-w-xl">
        <Label>Shared from WhatsApp</Label>
        <h1 className="text-title">Couldn&apos;t use that file</h1>
        <Notice tone="error">{error ?? "Something went wrong receiving the file. Please share it again."}</Notice>
        <ExportHelp title="How do I export the chat?" />
        <div className="grid gap-3 md:grid-cols-2">
          <Button variant="secondary" onClick={onUploadInstead}>
            Upload it in the app instead
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Back to overview
          </Button>
        </div>
      </Card>
    );
  }

  const picked = children.find((c) => c.id === childId);
  const shortName = file.name.length > 60 ? `${file.name.slice(0, 57)}…` : file.name;

  return (
    <Card className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-xl">
      <div className="flex flex-col gap-1">
        <Label>Shared from WhatsApp</Label>
        <h1 className="text-title">Analyse this chat?</h1>
      </div>

      <div className="flex items-center gap-3 rounded-xl bg-page px-4 py-3">
        <span className="text-2xl" aria-hidden="true">
          📄
        </span>
        <div className="min-w-0">
          <p className="font-semibold break-words">{shortName}</p>
          <p className="text-sm text-muted">{fileSize(file.size)}</p>
        </div>
      </div>

      {children.length > 1 && (
        <div className="flex flex-col gap-2">
          <p className="font-semibold" id="share-child-label">
            Which child is this chat for?
          </p>
          <div role="radiogroup" aria-labelledby="share-child-label" className="flex flex-wrap gap-2">
            {children.map((child, index) => {
              const selected = child.id === childId;
              const colour = childColour(child, index);
              return (
                <button
                  key={child.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setChildId(child.id)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3 pr-4 font-semibold ${
                    selected ? "border-brand bg-brand-soft text-brand" : "border-line bg-card"
                  }`}
                >
                  <span className={`grid size-8 place-items-center rounded-full ${colour.soft} ${colour.strong}`} aria-hidden="true">
                    {childEmoji(child) ?? (child.name.trim().charAt(0).toUpperCase() || "?")}
                  </span>
                  {capitalise(child.name)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {picked && hasBrief(picked.id) && <Notice tone="info">This adds to {capitalise(picked.name)}&apos;s list. If this group was added before, its old items are updated.</Notice>}

      <p className="text-sm text-muted">
        Nothing has been sent yet. When you tap Analyse, the chat text is sent to an AI service to find what matters. Results are saved on this
        device only.
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        <Button size="lg" onClick={() => childId && onAnalyse(childId)} disabled={!childId}>
          {picked ? `Analyse for ${capitalise(picked.name)}` : "Pick a child first"}
        </Button>
        <Button variant="secondary" size="lg" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </Card>
  );
}
