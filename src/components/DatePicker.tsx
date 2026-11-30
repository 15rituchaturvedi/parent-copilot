"use client";

import { useState } from "react";
import { toIsoDate } from "@/lib/dates";

type Props = {
  counts: Record<string, number>; // "YYYY-MM-DD" -> how many items fall on that day
  today: Date; // outlined, so parents can find their place
  selected: string | null;
  startMonth: Date; // the month shown first
  onPick: (isoDate: string) => void;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * A small month calendar. Days that have items show a dot and can be tapped;
 * the other days are greyed out, so parents only tap days with something on them.
 */
export default function DatePicker({
  counts,
  today,
  selected,
  startMonth,
  onPick,
}: Props) {
  const [month, setMonth] = useState(
    () => new Date(startMonth.getFullYear(), startMonth.getMonth(), 1),
  );
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const blanksBefore = (new Date(year, monthIndex, 1).getDay() + 6) % 7; // weeks start on Monday
  const todayIso = toIsoDate(today);

  // How many items in this month, so the header can say so.
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, "0")}-`;
  const inMonth = Object.entries(counts)
    .filter(([d]) => d.startsWith(prefix))
    .reduce((sum, [, n]) => sum + n, 0);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4 md:w-full md:max-w-sm">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
          className="grid size-11 place-items-center rounded-full text-xl text-brand"
        >
          ‹
        </button>
        <div className="text-center">
          <div className="font-heading font-bold">
            {MONTH_NAMES[monthIndex]} {year}
          </div>
          <div className="text-caption text-muted">
            {inMonth === 0
              ? "Nothing this month"
              : `${inMonth} item${inMonth === 1 ? "" : "s"} this month`}
          </div>
        </div>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
          className="grid size-11 place-items-center rounded-full text-xl text-brand"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-caption font-semibold text-muted">
            {d}
          </div>
        ))}
        {Array.from({ length: blanksBefore }, (_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const iso = `${prefix}${String(day).padStart(2, "0")}`;
          const count = counts[iso] ?? 0;
          const isSelected = iso === selected;
          const isToday = iso === todayIso;
          return (
            <button
              key={iso}
              type="button"
              disabled={count === 0}
              onClick={() => onPick(iso)}
              aria-label={`${day} ${MONTH_NAMES[monthIndex]}${count ? `, ${count} item${count === 1 ? "" : "s"}` : ", nothing on"}`}
              aria-pressed={isSelected}
              className={`flex h-11 flex-col items-center justify-center rounded-xl text-sm ${
                isSelected
                  ? "bg-brand font-bold text-on-brand"
                  : count > 0
                    ? "bg-brand-soft font-bold text-brand"
                    : "cursor-default text-muted/50"
              } ${isToday && !isSelected ? "ring-2 ring-ink/30" : ""}`}
            >
              {day}
              {count > 0 && (
                <span
                  className={`mt-0.5 size-1.5 rounded-full ${isSelected ? "bg-on-brand" : "bg-brand"}`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
      <p className="text-center text-caption text-muted">
        Tap a highlighted day to see what&apos;s on. The ring marks today.
      </p>
    </div>
  );
}
