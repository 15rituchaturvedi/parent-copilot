// Small date helpers. All dates are local dates; times are ignored.

const ONE_DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Date -> "2026-11-24" */
export function toIsoDate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

/** "2026-11-24" -> Date */
export function fromIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from `from` to `to`. Tomorrow is 1, yesterday is -1. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / ONE_DAY);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** A date with no year that is more than 60 days before the message ("5 Jan" sent in December) is next year's. */
function nextYearIfLongPast(date: Date, sentAt: Date): Date {
  return daysBetween(date, startOfDay(sentAt)) > 60 ? new Date(date.getFullYear() + 1, date.getMonth(), date.getDate()) : date;
}

/**
 * Finds the first date mentioned in a message, relative to when it was sent.
 * Understands: today, tomorrow, weekday names ("Friday" = the next Friday),
 * "27/11", "5th Dec", "Dec 5" and "the 12th". Returns null if there is none.
 */
export function findDateInText(text: string, sentAt: Date): Date | null {
  const t = text.toLowerCase();

  if (/\btomorrow\b/.test(t)) return addDays(sentAt, 1);
  if (/\b(today|tonight)\b/.test(t)) return startOfDay(sentAt);

  // A written date such as 27/11 or 27/11/2026 (day first).
  const numeric = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(t);
  if (numeric) {
    if (numeric[3]) return new Date(Number(numeric[3]) % 100 + 2000, Number(numeric[2]) - 1, Number(numeric[1]));
    return nextYearIfLongPast(new Date(sentAt.getFullYear(), Number(numeric[2]) - 1, Number(numeric[1])), sentAt);
  }

  // "5th December" or "5 Dec"
  const dayMonth = /\b(\d{1,2})(?:st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/.exec(t);
  if (dayMonth) return nextYearIfLongPast(new Date(sentAt.getFullYear(), MONTHS.indexOf(dayMonth[2]), Number(dayMonth[1])), sentAt);

  // "December 5"
  const monthDay = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})\b/.exec(t);
  if (monthDay) return nextYearIfLongPast(new Date(sentAt.getFullYear(), MONTHS.indexOf(monthDay[1]), Number(monthDay[2])), sentAt);

  // A weekday name means the next one after the message was sent.
  // If several are named ("Tuesday, not Thursday"), the first one wins.
  const weekday = /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.exec(t);
  if (weekday) {
    let ahead = (WEEKDAYS.indexOf(weekday[1]) - sentAt.getDay() + 7) % 7;
    if (ahead === 0) ahead = 7;
    return addDays(sentAt, ahead);
  }

  // "the 12th" means the 12th of this month, or next month if that has passed.
  const ordinal = /\bthe (\d{1,2})(?:st|nd|rd|th)\b/.exec(t);
  if (ordinal) {
    const day = Number(ordinal[1]);
    const thisMonth = new Date(sentAt.getFullYear(), sentAt.getMonth(), day);
    return thisMonth >= startOfDay(sentAt) ? thisMonth : new Date(sentAt.getFullYear(), sentAt.getMonth() + 1, day);
  }

  return null;
}

/** "Fri 27 Nov": the one date style used everywhere in the app (day first). */
export function shortDay(date: Date): string {
  const cap = (word: string) => word[0].toUpperCase() + word.slice(1, 3);
  return `${cap(WEEKDAYS[date.getDay()])} ${date.getDate()} ${cap(MONTHS[date.getMonth()])}`;
}

/** "Today, Mon 23 Nov" / "Tomorrow, Tue 24 Nov" / "Fri 27 Nov" / "Fri 20 Nov (passed)" */
export function friendlyDate(iso: string, asOf: Date): string {
  const date = fromIsoDate(iso);
  const days = daysBetween(asOf, date);
  if (days === 0) return `Today, ${shortDay(date)}`;
  if (days === 1) return `Tomorrow, ${shortDay(date)}`;
  if (days < 0) return `${shortDay(date)} (passed)`;
  return shortDay(date);
}

/** "Mon 23 Nov, 16:20" */
export function messageTime(date: Date): string {
  const day = shortDay(date);
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${day}, ${time}`;
}

/** "2026-11-28" seen on Mon 30 Nov -> "2 days ago" ("today", "yesterday", "Fri 6 Nov" after a week). */
export function daysAgo(iso: string, today: Date): string {
  const days = daysBetween(fromIsoDate(iso), today);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return `on ${shortDay(fromIsoDate(iso))}`;
}
