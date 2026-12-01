"use client";

import { useState } from "react";
import { Button, Card, Notice } from "./ui";
import { AvatarPicker, Field, emptyChild } from "./ProfileScreen";
import { capitalise } from "@/lib/labels";
import type { Child } from "@/lib/types";

type Props = {
  child: Child | null; // null when adding a new child
  index: number; // position in the list, for the default colour
  canRemove: boolean; // false for the only child: there must be at least one
  onSave: (child: Child) => void;
  onRemove: () => void;
  onCancel: () => void;
};

/** Edit one child (name, grade, school, avatar), add a new one, or remove one. */
export default function EditChildScreen({ child, index, canRemove, onSave, onRemove, onCancel }: Props) {
  const [draft, setDraft] = useState<Child>(() => child ?? emptyChild());
  const [error, setError] = useState<string | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const adding = child === null;
  const savedName = child ? capitalise(child.name) : "";

  function update(field: Exclude<keyof Child, "id">, value: string) {
    setError(null);
    setDraft((d) => ({ ...d, [field]: value }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = { ...draft, name: draft.name.trim(), grade: draft.grade.trim(), school: draft.school.trim() };
    if (!cleaned.name) return setError("Please enter your child's name.");
    onSave(cleaned);
  }

  return (
    <Card className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-2xl">
      <h1 className="text-title">{adding ? "Add a child" : `Edit ${savedName}`}</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Field id="child-name" label="Child Name" required value={draft.name} placeholder="Enter your child's name" onChange={(v) => update("name", v)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="child-grade" label="Grade" optional value={draft.grade} placeholder="e.g. Grade 4" onChange={(v) => update("grade", v)} />
          <Field id="child-school" label="School" optional value={draft.school} placeholder="School name" onChange={(v) => update("school", v)} />
        </div>
        <AvatarPicker child={draft} index={index} onPick={(field, value) => update(field, value)} />

        {error && <Notice tone="error">{error}</Notice>}

        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button type="submit" className="w-full sm:flex-1">
            {adding ? "Add child" : "Save changes"}
          </Button>
          <Button variant="secondary" className="w-full sm:flex-1" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>

      {/* Removing deletes the child's saved chat too, so it asks once before doing it. */}
      {!adding && canRemove && (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          {confirmingRemove ? (
            <div className="flex flex-col gap-3 rounded-xl bg-urgent-soft p-4" role="alert">
              <p className="text-sm text-ink">
                <b>Remove {savedName}?</b> This also deletes {savedName}&apos;s saved chat and to-dos on this device. It can&apos;t be undone.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={onRemove}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-urgent px-5 font-semibold text-on-brand sm:flex-1"
                >
                  Yes, remove {savedName}
                </button>
                <Button variant="secondary" className="sm:flex-1" onClick={() => setConfirmingRemove(false)}>
                  Keep {savedName}
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingRemove(true)}
              className="inline-flex min-h-11 items-center justify-center gap-2 self-center rounded-full border border-urgent/40 bg-card px-5 font-semibold text-urgent"
            >
              🗑️ Remove {savedName}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

/** Edit the parent's own name. */
export function EditParentScreen({ name, onSave, onCancel }: { name: string; onSave: (name: string) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return setError("Please enter your name.");
    onSave(draft.trim());
  }

  return (
    <Card className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-2xl">
      <h1 className="text-title">Edit your name</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Field
          id="parent-name"
          label="Parent Name"
          required
          value={draft}
          placeholder="Enter your name"
          onChange={(v) => {
            setDraft(v);
            setError(null);
          }}
        />
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button type="submit" className="w-full sm:flex-1">
            Save changes
          </Button>
          <Button variant="secondary" className="w-full sm:flex-1" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
