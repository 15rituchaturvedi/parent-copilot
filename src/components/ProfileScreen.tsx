"use client";

import { useState } from "react";
import { Button, Card, Notice } from "./ui";
import { AVATARS, COLOURS, childColour, childEmoji } from "@/lib/avatars";
import type { Child, Profile } from "@/lib/types";
import { AUDIENCE_LINE, GRADE_OPTIONS } from "@/lib/grades";

type Props = {
  initial: Profile | null; // null the first time; the saved profile when editing
  onSave: (profile: Profile) => void;
};

export const emptyChild = (): Child => ({
  id: `child-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
  name: "",
  grade: "",
  school: "",
});

/**
 * First visit: only the child's name (and class, if the parent wants), then straight to the upload screen.
 * The parent's name, more children, school and avatar can all be added later from the overview.
 */
export default function ProfileScreen({ initial, onSave }: Props) {
  const [child, setChild] = useState<Child>(() => initial?.children[0] ?? emptyChild());
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const name = child.name.trim();
    if (!name) return setError("Please enter your child's name.");
    onSave({
      parentName: initial?.parentName ?? "",
      children: [{ ...child, name, grade: child.grade.trim(), school: child.school.trim() }],
    });
  }

  return (
    <Card className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-xl md:gap-4">
      <div className="flex flex-col gap-2 md:gap-1">
        <h1 className="text-display">Let&apos;s get started</h1>
        <p className="text-muted">
          Tell us whose class chat this is. Next, you&apos;ll add the chat and see what matters.
        </p>
        <p className="text-sm font-semibold text-brand">🎒 {AUDIENCE_LINE}</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5 md:gap-4" noValidate>
        <Field
          id="child-name"
          label="Child's name"
          required
          value={child.name}
          placeholder="Enter your child's name"
          onChange={(v) => {
            setChild((c) => ({ ...c, name: v }));
            setError(null);
          }}
        />
        <GradePicker
          id="child-grade"
          value={child.grade}
          onChange={(v) => setChild((c) => ({ ...c, grade: v }))}
        />

        {error && <Notice tone="error">{error}</Notice>}

        <Button type="submit" size="lg" className="w-full">
          Continue
        </Button>
        <p className="text-center text-caption text-muted">
          You can add your name, more children and an avatar later. Saved on this device only:
          clearing your browser data (history, cache or cookies) will remove it.
        </p>
      </form>
    </Card>
  );
}

type FieldProps = {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  required?: boolean; // the parent must fill it in
  optional?: boolean; // shows "(optional)" after the label
};

export function Field({
  id,
  label,
  value,
  placeholder,
  onChange,
  required,
  optional,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {required && <span className="text-urgent"> *</span>}
        {optional && (
          <span className="font-normal text-muted"> (optional)</span>
        )}
      </label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-12 rounded-xl border border-line bg-card px-4 text-body placeholder:text-muted"
      />
    </div>
  );
}

type AvatarPickerProps = {
  child: Child;
  index: number;
  onPick: (field: "avatar" | "colour", value: string) => void;
};

/** A preview circle (wider screens only), then a row of animals and a row of colours to choose from. */
export function AvatarPicker({ child, index, onPick }: AvatarPickerProps) {
  const colour = childColour(child, index);
  const emoji = childEmoji(child);
  return (
    <div className="flex items-center gap-4">
      <span
        className={`hidden size-16 shrink-0 place-items-center rounded-full md:grid font-heading text-3xl font-bold ${colour.soft} ${colour.strong}`}
        aria-hidden="true"
      >
        {emoji ?? (child.name.trim().charAt(0).toUpperCase() || "?")}
      </span>
      <div className="flex min-w-0 flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-x-4">
        <span className="text-sm font-semibold md:basis-full">
          Avatar and colour{" "}
          <span className="font-normal text-muted">(optional)</span>
        </span>
        <div
          className="flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label="Avatar"
        >
          {AVATARS.map((a) => {
            const picked = child.avatar === a.id;
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={picked}
                aria-label={a.name}
                title={a.name}
                onClick={() => onPick("avatar", picked ? "" : a.id)}
                className={`grid size-11 place-items-center rounded-xl border-2 text-2xl ${
                  picked
                    ? `border-current ${colour.soft} ${colour.strong}`
                    : "border-line bg-card"
                }`}
              >
                {a.emoji}
              </button>
            );
          })}
        </div>
        <div
          className="flex flex-wrap gap-2"
          role="radiogroup"
          aria-label="Colour"
        >
          {COLOURS.map((c) => {
            const picked = colour.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={picked}
                aria-label={c.name}
                title={c.name}
                onClick={() => onPick("colour", c.id)}
                className={`grid size-8 place-items-center rounded-full text-sm font-bold text-white ${c.swatch} ${
                  picked ? "ring-2 ring-ink ring-offset-2" : ""
                }`}
              >
                {picked ? "✓" : ""}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type GradePickerProps = { id: string; value: string; onChange: (value: string) => void };

/** Quick-pick class buttons (Playgroup to Grade 5). A grade typed before this picker existed still shows as picked. */
export function GradePicker({ id, value, onChange }: GradePickerProps) {
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-labelledby={id}>
      <span id={id} className="text-sm font-semibold">
        Class <span className="font-normal text-muted">(optional)</span>
      </span>
      <div className="flex flex-wrap gap-1.5">
        {[...GRADE_OPTIONS, ...(value && !GRADE_OPTIONS.includes(value) ? [value] : [])].map((g) => {
          const picked = value === g;
          return (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={picked}
              onClick={() => onChange(picked ? "" : g)}
              className={`min-h-10 rounded-full border px-3.5 text-sm font-semibold ${
                picked ? "border-brand bg-brand text-on-brand" : "border-line bg-card text-ink"
              }`}
            >
              {g}
            </button>
          );
        })}
      </div>
    </div>
  );
}
