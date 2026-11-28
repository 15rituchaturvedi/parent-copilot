"use client";

import { useState } from "react";

type Props = {
  error: string | null;
  onFileChosen: (file: File) => void;
  onTrySample: () => void;
};

/** Screen 1: the welcome screen with the upload button. */
export default function HomeScreen({ error, onFileChosen, onTrySample }: Props) {
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFileChosen(file);
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-5 rounded-2xl border border-line bg-card px-5 py-7">
        <div className="flex flex-col gap-2">
          <h1 className="text-[2rem] font-bold leading-tight tracking-tight">Stay on top of school.</h1>
          <p className="text-muted">
            Upload your class WhatsApp group. We pick out the dates, forms, payments and things to bring, so you
            don&apos;t have to scroll through 200 messages.
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-4 py-6 text-center ${
            isDragging ? "border-brand bg-brand-soft" : "border-line"
          }`}
        >
          {/* The real file input is hidden inside the label, so the whole button opens the file picker. */}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-base font-semibold text-white focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
            <UploadIcon />
            Upload WhatsApp chat
            <input
              type="file"
              accept=".txt,text/plain"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onFileChosen(file);
                e.target.value = ""; // lets you pick the same file again
              }}
            />
          </label>
          <p className="text-sm text-muted">
            The exported <b>.txt</b> file
          </p>
          <button type="button" onClick={onTrySample} className="text-sm font-medium text-brand underline underline-offset-4">
            Or try it with a sample class chat
          </button>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-urgent-soft px-4 py-3 text-sm text-ink">
            {error}
          </p>
        )}

        <details className="rounded-xl border border-line px-4 py-3">
          <summary className="cursor-pointer font-semibold">How do I export the chat?</summary>
          <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm text-muted">
            <li>Open the class group in WhatsApp.</li>
            <li>
              <b>iPhone:</b> tap the group name, then <b>Export Chat</b>. <b>Android:</b> tap ⋮, then <b>More</b>,
              then <b>Export chat</b>.
            </li>
            <li>
              Choose <b>Without media</b> and save the file.
            </li>
            <li>
              If you get a .zip file, open it and upload the <b>_chat.txt</b> inside.
            </li>
          </ol>
        </details>

        <p className="text-xs text-muted">Your chat is read on this phone only. Nothing is uploaded or saved.</p>
      </section>
    </div>
  );
}

function UploadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 16V4m0 0-5 5m5-5 5 5M5 20h14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
