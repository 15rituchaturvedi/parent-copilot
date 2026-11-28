"use client";

export type ProcessingStep = "parsing" | "analyzing";

type Props = {
  fileName: string;
  step: ProcessingStep;
  messageCount: number;
  peopleCount: number;
};

/** Screen 2: shows the three steps from the sketch while the chat is processed. */
export default function ProcessingScreen({ fileName, step, messageCount, peopleCount }: Props) {
  const steps = [
    { label: "Upload .txt file", detail: fileName, state: "done" },
    {
      label: "Read messages",
      detail: step === "parsing" ? "Reading…" : `${messageCount} messages from ${peopleCount} people`,
      state: step === "parsing" ? "running" : "done",
    },
    {
      label: "Find what matters",
      detail: step === "analyzing" ? "Looking for dates, forms and payments…" : "",
      state: step === "analyzing" ? "running" : "waiting",
    },
  ] as const;

  return (
    <section aria-live="polite" className="flex flex-col gap-5 rounded-2xl border border-line bg-card p-5">
      <h2 className="text-2xl font-bold">Reading your chat</h2>
      <ol className="flex flex-col gap-4">
        {steps.map((s) => (
          <li key={s.label} className="grid grid-cols-[26px_1fr] items-start gap-3">
            <StepDot state={s.state} />
            <div className="min-w-0">
              <p className="font-semibold">{s.label}</p>
              {s.detail && <p className="truncate text-sm text-muted">{s.detail}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function StepDot({ state }: { state: "done" | "running" | "waiting" }) {
  if (state === "done") {
    return (
      <span className="mt-0.5 grid size-6 place-items-center rounded-full bg-done text-xs font-bold text-white">✓</span>
    );
  }
  if (state === "running") {
    return (
      <span className="mt-0.5 size-6 animate-spin rounded-full border-2 border-brand border-t-transparent motion-reduce:animate-none" />
    );
  }
  return <span className="mt-0.5 size-6 rounded-full border-2 border-line" />;
}
