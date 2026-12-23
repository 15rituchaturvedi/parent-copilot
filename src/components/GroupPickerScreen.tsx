"use client";

import { useState } from "react";
import { Button, Card, Notice } from "./ui";
import { Field } from "./ProfileScreen";

type Props = {
  childName: string;
  fileName: string;
  groups: string[]; // the child's saved groups
  onPick: (groupName: string) => void;
  onCancel: () => void;
};

/**
  Shown when a chat file doesn't say which WhatsApp group it's from (for example
  a renamed file), and the child already has saved groups. Asking stops it from
  quietly replacing the wrong group's list.
*/
export default function GroupPickerScreen({ childName, fileName, groups, onPick, onCancel }: Props) {
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function addNew(event: React.FormEvent) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return setError("Please type the group's name.");
    onPick(name);
  }

  return (
    <Card className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-2xl">
      <div className="flex flex-col gap-1">
        <h1 className="text-title">Which WhatsApp group is this?</h1>
        <p className="text-body text-muted">
          “{fileName}” doesn’t say which group it’s from. Pick one so the right part of {childName}’s list is updated.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {groups.map((name) => (
          <Button key={name} variant="secondary" className="w-full" onClick={() => onPick(name)}>
            Update “{name}”
          </Button>
        ))}
      </div>

      <form onSubmit={addNew} className="flex flex-col gap-3" noValidate>
        <Field id="new-group" label="Or add it as a new group" value={newName} placeholder="Group name, e.g. Swim Club" onChange={(v) => { setError(null); setNewName(v); }} />
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" className="w-full">
          Add as a new group
        </Button>
      </form>

      <Button variant="secondary" className="w-full" onClick={onCancel}>
        Cancel
      </Button>
    </Card>
  );
}
