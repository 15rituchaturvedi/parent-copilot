/*
  "Add to calendar": builds a small calendar file (.ics) for one item.

  The phone's own calendar app opens the file, saves the event and shows the
  reminder, so Bellara needs no server and nothing installed. The event is
  all-day on the item's date, with an alert at 6 pm the evening before.
*/
import type { ActionItem } from "./types";

/** Calendar files need some characters escaped. */
function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

/** "2026-11-24" -> "20261124" */
function compactDate(iso: string): string {
  return iso.replace(/-/g, "");
}

/** The day after an ISO date, as "YYYYMMDD" (all-day events end the next day). */
function nextDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return next.toISOString().slice(0, 10).replace(/-/g, "");
}

/** The text of the .ics file for one item, or null if the item has no date. */
export function makeCalendarFile(item: ActionItem, childName: string, now = new Date()): string | null {
  if (!item.date) return null;
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const title = `${item.title} (${childName})`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bellara//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${item.id}-${compactDate(item.date)}@yaadly`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compactDate(item.date)}`,
    `DTEND;VALUE=DATE:${nextDay(item.date)}`,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(item.action + "\n\nFrom the class WhatsApp chat, via Bellara.")}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(title)}`,
    "TRIGGER:-PT6H", // 6 hours before midnight = 6 pm the evening before
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}

/** Hands the calendar file to the phone, which offers to add it to the calendar. */
export function addToCalendar(item: ActionItem, childName: string): void {
  const text = makeCalendarFile(item, childName);
  if (!text) return;
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${item.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "event"}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** The next Sunday on or after today, as "YYYYMMDD" (local date). */
function nextSunday(now: Date): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/**
  The .ics text for one repeating event: every Sunday at 6 pm, "Update Bellara".
  The time has no time zone, so the phone keeps it at 6 pm wherever the parent is.
*/
export function makeWeeklyReminderFile(now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = nextSunday(now);
  const title = "Update Bellara: add this week's class chat";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bellara//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:sunday-reminder@bellara",
    `DTSTAMP:${stamp}`,
    `DTSTART:${day}T180000`,
    `DTEND:${day}T181000`,
    "RRULE:FREQ=WEEKLY;BYDAY=SU",
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText("Export the class WhatsApp chat and share it to Bellara to see the week ahead.\n\nhttps://bellara-murex.vercel.app")}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(title)}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}

/** Hands the weekly reminder to the phone's calendar. */
export function addWeeklyReminder(): void {
  const url = URL.createObjectURL(new Blob([makeWeeklyReminderFile()], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "bellara-sunday-reminder.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
