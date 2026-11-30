"use client";

import { Button } from "./ui";
import type { Profile } from "@/lib/types";

type Props = {
  profile: Profile;
  savedCounts: Record<string, number | null>; // open items per child, null if no chat yet
  onOpenChild: (childId: string) => void;
  onEditProfile: () => void;
};

/** The overview: one card per child. */
export default function WelcomeScreen({ profile, savedCounts, onOpenChild, onEditProfile }: Props) {
  return (
    <div className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-4xl">
      <div className="flex flex-col gap-1">
        <h1 className="text-display">Welcome {profile.parentName}</h1>
        <p className="text-muted">Here&apos;s your {profile.children.length > 1 ? "children's" : "child's"} overview for today.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {profile.children.map((child) => {
          const count = savedCounts[child.id];
          return (
            <button
              key={child.id}
              type="button"
              onClick={() => onOpenChild(child.id)}
              className="grid grid-cols-[72px_1fr_44px] items-center gap-4 rounded-2xl border-2 border-brand bg-card p-4 text-left"
              aria-label={`Open ${child.name}'s notifications`}
            >
              <span className="grid size-18 place-items-center rounded-full bg-brand-soft text-4xl" aria-hidden="true">
                🧒
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="truncate font-heading text-title font-bold">{child.name}</span>
                {child.grade && <span className="truncate text-sm">🎓 {/^grade/i.test(child.grade) ? child.grade : `Grade: ${child.grade}`}</span>}
                {child.school && <span className="truncate text-sm">🏫 {child.school}</span>}
                <span className={`text-sm font-semibold ${count ? "text-urgent" : "text-muted"}`}>
                  {count === null ? "No chat added yet" : count === 0 ? "All caught up" : `${count} to look at`}
                </span>
              </span>
              <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-xl font-bold text-brand" aria-hidden="true">
                ›
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center text-sm text-muted">
        Tap a child to open their notifications, or upload the school chat if none are saved yet.
      </p>

      <Button variant="link" className="self-center text-sm" onClick={onEditProfile}>
        Edit profile or add a child
      </Button>
    </div>
  );
}
