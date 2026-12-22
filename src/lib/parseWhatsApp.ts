import type { ChatMessage } from "./types";

/*
  Turns the text of an exported WhatsApp chat into a list of messages.

  WhatsApp writes one message per line, starting with a date and time:

    Android:  23/11/2026, 09:15 - Ms. Rao: Good morning parents
    iPhone:   [23/11/2026, 09:15:22] Ms. Rao: Good morning parents

  A line that does NOT start with a date is the next line of the message
  above it (people press Enter inside a message).

  Dates are read as DD/MM/YYYY, which is what this project's chats use.
  Phones set to US English write MM/DD/YY instead (12/22/26). If any line in
  the file has a second number above 12 and none has a first number above 12,
  the whole file is read month-first.
*/

// Android: "23/11/2026, 09:15 - rest"   (also "23/11/26, 9:15 am - rest")
const ANDROID_LINE =
  /^(\d{1,2})\/(\d{1,2})\/(\d{2,4}),? (\d{1,2}):(\d{2})(?::\d{2})?\s?([ap]\.?m\.?)? - (.*)$/i;

// iPhone: "[23/11/2026, 09:15:22] rest"
const IPHONE_LINE =
  /^\[(\d{1,2})\/(\d{1,2})\/(\d{2,4}),? (\d{1,2}):(\d{2})(?::\d{2})?\s?([ap]\.?m\.?)?\] (.*)$/i;

// Lines WhatsApp writes instead of a photo, video, sticker and so on.
const MEDIA_TEXT =
  /^(<media omitted>|<attached: .*>|(image|video|audio|sticker|gif|document) omitted|this message was deleted|you deleted this message)$/i;

/** Removes invisible characters that iPhone exports put around dates and names. */
function cleanInvisibleCharacters(text: string): string {
  return text
    .replace(/\r\n?/g, "\n") // Windows line endings
    .replace(/[‎‏‪-‮﻿]/g, "") // direction marks
    .replace(/[  ]/g, " "); // special spaces, e.g. "9:15 AM"
}

/** Builds a JavaScript Date from the pieces matched in a line. */
function toDate(day: string, month: string, year: string, hour: string, minute: string, amPm?: string): Date {
  let fullYear = Number(year);
  if (fullYear < 100) fullYear += 2000; // "26" means 2026

  let h = Number(hour);
  const ap = (amPm ?? "").toLowerCase().replace(/[^apm]/g, "");
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;

  return new Date(fullYear, Number(month) - 1, Number(day), h, Number(minute));
}

/** True when the file's dates are written month-first (12/22/26). */
export function isMonthFirst(lines: string[]): boolean {
  let firstOver12 = false;
  let secondOver12 = false;
  for (const line of lines) {
    const match = IPHONE_LINE.exec(line) ?? ANDROID_LINE.exec(line);
    if (!match) continue;
    if (Number(match[1]) > 12) firstOver12 = true;
    if (Number(match[2]) > 12) secondOver12 = true;
  }
  return secondOver12 && !firstOver12;
}

export function parseWhatsAppChat(rawText: string): ChatMessage[] {
  const lines = cleanInvisibleCharacters(rawText).split("\n");
  const messages: ChatMessage[] = [];
  const monthFirst = isMonthFirst(lines);

  for (const line of lines) {
    const match = IPHONE_LINE.exec(line) ?? ANDROID_LINE.exec(line);

    if (!match) {
      // Not a new message: add the line to the previous message, if there is one.
      const previous = messages[messages.length - 1];
      if (previous) previous.text += "\n" + line;
      continue;
    }

    const [, first, second, year, hour, minute, amPm, rest] = match;
    const [day, month] = monthFirst ? [second, first] : [first, second];

    // "Name: text". System lines ("Ms. Rao created group ...") have no "Name: ".
    const colon = rest.indexOf(": ");
    const hasSender = colon > 0 && colon < 60;

    messages.push({
      id: messages.length,
      sentAt: toDate(day, month, year, hour, minute, amPm),
      sender: hasSender ? rest.slice(0, colon).trim() : null,
      text: hasSender ? rest.slice(colon + 2) : rest,
      isSystem: !hasSender,
      isMedia: false, // filled in below, once the full text is known
    });
  }

  for (const message of messages) {
    message.text = message.text.trim();
    message.isMedia = MEDIA_TEXT.test(message.text);
  }

  return messages;
}
