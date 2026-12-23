/*
  "Add to calendar": builds a small calendar file (.ics) for one item.

  The phone's own calendar app opens the file, saves the event and shows the
  reminder, so Bellara needs no server and nothing installed. The event is
  all-day on the item's date (or at its clock time, if the message gives one),
  with an alert at 6 pm the evening before, or 7 am on the day if that has passed.
*/
import { fromIsoDate } from "./dates";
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

/** "11:30 am", "2 pm", "9.15am" -> minutes after midnight; also "14:30". Null if no clock time. */
export function findClockTime(text: string): number | null {
  const ampm = text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?\s?m\b/i);
  if (ampm) {
    let h = Number(ampm[1]) % 12;
    if (ampm[3].toLowerCase() === "p") h += 12;
    const m = Number(ampm[2] ?? 0);
    if (h < 24 && m < 60) return h * 60 + m;
  }
  const h24 = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (h24 && Number(h24[1]) >= 13) return Number(h24[1]) * 60 + Number(h24[2]);
  return null;
}

/** 690 -> "11:30 am" */
function clockLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

/** "20261130T113000" (a local time with no time zone, so the phone keeps it as written). */
function localStamp(iso: string, minutes: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${compactDate(iso)}T${pad(Math.floor(minutes / 60))}${pad(minutes % 60)}00`;
}

/** "-PT6H" / "PT7H" / "-PT45M": an alarm offset from the event's start, in minutes. */
function trigger(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? "-" : "";
  const abs = Math.abs(offsetMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}PT${h ? `${h}H` : ""}${m || !h ? `${m}M` : ""}`;
}

/**
  When to remind, as minutes after midnight on the item's date (negative = the day before):
  6 pm the evening before, or 7 am on the day if that has passed, or an hour before a
  clock time later that day. Null when every option has already passed.
*/
export function reminderMinute(isoDate: string, startMinute: number | null, now: Date): number | null {
  const day = fromIsoDate(isoDate);
  const minutesFromNow = (minute: number) => {
    const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute);
    return (at.getTime() - now.getTime()) / 60000;
  };
  const options = [-6 * 60, 7 * 60];
  if (startMinute !== null) options.push(startMinute - 60);
  for (const minute of options) {
    if (startMinute !== null && minute >= startMinute) continue;
    if (minutesFromNow(minute) > 0) return minute;
  }
  return null;
}

/**
  The text of the .ics file for one item, or null if the item has no date.
  sourceText (the teacher's message) is searched for a clock time, such as "closes at 11:30 am".
*/
export function makeCalendarFile(item: ActionItem, childName: string, now = new Date(), sourceText = ""): string | null {
  if (!item.date) return null;
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const start = findClockTime(`${item.title} ${item.action}`) ?? findClockTime(sourceText);
  const title = `${start !== null ? `${clockLabel(start)} · ` : ""}${item.title} (${childName})`;
  const alarmAt = reminderMinute(item.date, start, now);
  const when =
    start !== null
      ? [`DTSTART:${localStamp(item.date, start)}`, `DTEND:${localStamp(item.date, Math.min(start + 60, 23 * 60 + 59))}`]
      : [`DTSTART;VALUE=DATE:${compactDate(item.date)}`, `DTEND;VALUE=DATE:${nextDay(item.date)}`];
  const alarm =
    alarmAt === null
      ? []
      : ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(title)}`, `TRIGGER:${trigger(alarmAt - (start ?? 0))}`, "END:VALARM"];
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bellara//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${item.id}-${compactDate(item.date)}@yaadly`,
    `DTSTAMP:${stamp}`,
    ...when,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(item.action + "\n\nFrom the class WhatsApp chat, via Bellara.")}`,
    ...alarm,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}

/** Hands the calendar file to the phone, which offers to add it to the calendar. */
export function addToCalendar(item: ActionItem, childName: string, sourceText = ""): void {
  const text = makeCalendarFile(item, childName, new Date(), sourceText);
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
