"use client";

import { useState } from "react";
import { Button, Card, Label, Notice } from "./ui";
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

/** Registration: the parent's name and one or more children. */
export default function ProfileScreen({ initial, onSave }: Props) {
  const [parentName, setParentName] = useState(initial?.parentName ?? "");
  const [children, setChildren] = useState<Child[]>(() =>
    initial?.children.length ? initial.children : [emptyChild()],
  );
  const [error, setError] = useState<string | null>(null);

  function updateChild(
    index: number,
    field: Exclude<keyof Child, "id">,
    value: string,
  ) {
    setError(null);
    setChildren((list) =>
      list.map((c, i) => (i === index ? { ...c, [field]: value } : c)),
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = children
      .map((c) => ({
        ...c,
        name: c.name.trim(),
        grade: c.grade.trim(),
        school: c.school.trim(),
      }))
      .filter((c) => c.name);
    if (!parentName.trim()) return setError("Please enter your name.");
    if (cleaned.length === 0)
      return setError("Please add at least one child's name.");
    onSave({ parentName: parentName.trim(), children: cleaned });
  }

  return (
    <Card className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-3xl md:gap-4">
      <div className="flex flex-col gap-2 md:gap-1">
        <h1 className="text-display">
          {initial ? "Edit profile" : "Create Parent Profile"}
        </h1>
        <p className="text-muted">
          Add your details and each child&apos;s school info so we can
          personalise your daily brief.
        </p>
        <p className="text-sm font-semibold text-brand">🎒 {AUDIENCE_LINE}</p>
        <p className="text-sm text-muted">
          Fields marked <span className="text-urgent">*</span> are required.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 md:gap-4"
        noValidate
      >
        <Field
          id="parent-name"
          label="Parent Name"
          required
          value={parentName}
          placeholder="Enter your name"
          onChange={(v) => {
            setParentName(v);
            setError(null);
          }}
        />

        <div className="flex flex-col gap-3">
          <Label className="text-brand">Children</Label>
          <div
            className={`grid gap-3 ${children.length > 1 ? "md:grid-cols-2" : ""}`}
          >
            {children.map((child, index) => (
              <Card
                key={child.id}
                padding="md"
                as="div"
                className="flex flex-col gap-4 md:gap-3"
              >
                {/* With one child there is nothing to tell apart or remove, so the "Child 1" header is skipped. */}
                {children.length > 1 && (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 font-semibold">
                      <span className="grid size-8 place-items-center rounded-full bg-brand-soft text-sm text-brand">
                        {index + 1}
                      </span>
                      {child.name.trim() || `Child ${index + 1}`}
                    </div>
                    {children.length > 1 && (
                      <Button
                        variant="link"
                        className="text-sm"
                        onClick={() =>
                          setChildren((list) =>
                            list.filter((_, i) => i !== index),
                          )
                        }
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                )}
                {/* With one child on a wider screen, Name, Grade and School sit side by side, so the form fits without scrolling. */}
                <div
                  className={`grid gap-4 md:gap-3 ${children.length > 1 ? "" : "md:grid-cols-2"}`}
                >
                  <Field
                    id={`${child.id}-name`}
                    label="Child Name"
                    required
                    value={child.name}
                    placeholder="Enter your child's name"
                    onChange={(v) => updateChild(index, "name", v)}
                  />
                  <Field
                    id={`${child.id}-school`}
                    label="School"
                    optional
                    value={child.school}
                    placeholder="School name"
                    onChange={(v) => updateChild(index, "school", v)}
                  />
                </div>
                <GradePicker
                  id={`${child.id}-grade`}
                  value={child.grade}
                  onChange={(v) => updateChild(index, "grade", v)}
                />
                <AvatarPicker
                  child={child}
                  index={index}
                  onPick={(field, value) => updateChild(index, field, value)}
                />
              </Card>
            ))}
          </div>
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        {/* Side by side on wider screens; stacked on a phone. */}
        <div className="flex flex-col gap-3 md:flex-row">
          <Button
            variant="soft"
            size="lg"
            className="w-full md:flex-1"
            onClick={() => setChildren((list) => [...list, emptyChild()])}
          >
            + Add a child
          </Button>
          <Button type="submit" size="lg" className="w-full md:flex-1">
            Save profile
          </Button>
        </div>
        <p className="text-center text-caption text-muted">
          Saved on this device only. Clearing your browser data (history, cache
          or cookies) will remove it.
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
