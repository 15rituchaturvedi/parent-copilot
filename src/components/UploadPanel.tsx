"use client";

import { AUDIENCE_LINE } from "@/lib/grades";
import { EmptyBagDoodle } from "./Doodles";
import HowToVideo from "./HowToVideo";
import { useState } from "react";
import { buttonClasses, Button, Card, Label, Notice } from "./ui";
import { InstallCard, useShareSetup } from "./ShareSetup";

type Props = {
  childName: string;
  aiEnabled: boolean;
  error: string | null;
  onFileChosen: (file: File) => void;
  onTrySample: () => void;
};

/** A child's screen before any chat is saved: explains and offers the upload. */
export default function UploadPanel({ childName, aiEnabled, error, onFileChosen, onTrySample }: Props) {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <Card className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-2xl">
      <div className="flex flex-col gap-2">
        <Label className="text-brand">{childName} · Notifications</Label>
        <h1 className="text-display">No notifications yet.</h1>
        <p className="text-muted">
          There are no saved notifications for {childName} yet. Add the class WhatsApp chat and we&apos;ll pick out what matters.
        </p>
        <p className="text-sm font-semibold text-brand">🎒 {AUDIENCE_LINE}</p>
      </div>

      <div className="flex flex-col items-center gap-1 rounded-2xl bg-brand-soft px-4 py-6 text-center text-muted">
        <EmptyBagDoodle className="h-20 w-36 text-brand" />
        Nothing saved for {childName} yet
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) onFileChosen(file);
        }}
        className={`flex flex-col items-center gap-2 rounded-2xl text-center ${isDragging ? "bg-brand-soft" : ""}`}
      >
        <UploadButton label="Upload WhatsApp chat" onFileChosen={onFileChosen} />
        <p className="text-sm text-muted">The exported .zip or .txt file</p>
        <p className="text-xs text-muted">💡 Tip: add a fresh export every few days, so you never miss a new message.</p>
        <Button variant="text" onClick={onTrySample}>
          Or try it with a sample class chat
        </Button>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <HowToVideo />

      <ExportHelp />

      <InstallCard />

      <p className="text-center text-sm text-muted">
        {aiEnabled
          ? "The chat's text is sent to an AI service to find what matters. Results are saved on this device only, so clearing your browser data removes them."
          : "Your chat is read on your device only. Nothing is uploaded or saved online."}
      </p>
    </Card>
  );
}

/** The primary "upload" button. The real file input is hidden inside the label. */
export function UploadButton({ label, onFileChosen }: { label: string; onFileChosen: (file: File) => void }) {
  return (
    <label className={buttonClasses("primary", "w-full cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand", "lg")}>
      <span aria-hidden="true">↑</span>
      {label}
      <input
        type="file"
        accept=".txt,text/plain,.zip,application/zip"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileChosen(file);
          e.target.value = ""; // lets you pick the same file again
        }}
      />
    </label>
  );
}

/** The steps to export a WhatsApp chat, folded away until tapped. Also shown on the overview. */
export function ExportHelp({ title = "How do I export the chat?" }: { title?: string }) {
  const { android, installed } = useShareSetup();
  // In the installed app on Android, sharing straight to Bellara is quickest.
  const share = android && installed;
  return (
    <details className="rounded-xl border border-line bg-card px-4 py-3">
      <summary className="min-h-6 cursor-pointer font-semibold">{title}</summary>
      <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm text-muted">
        <li>Open the class group in WhatsApp.</li>
        {share ? (
          <>
            <li>
              Tap ⋮, then <b>More</b>, then <b>Export chat</b>.
            </li>
            <li>
              Choose <b>Without media</b>.
            </li>
            <li>
              In the Share menu, pick <b>Bellara</b> (it may be under <b>More</b>). Check the file and tap <b>Analyse</b>.
            </li>
          </>
        ) : (
          <>
            <li>
              <b>iPhone:</b> tap the group name, then <b>Export Chat</b>. <b>Android:</b> tap ⋮, then <b>More</b>, then <b>Export chat</b>.
            </li>
            <li>
              Choose <b>Without media</b> and save the file.
            </li>
            <li>Upload the .zip or .txt file WhatsApp gives you. No need to unzip it.</li>
          </>
        )}
      </ol>
    </details>
  );
}
