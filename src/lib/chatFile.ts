/*
  Checks a chat file and reads its text. Used by both ways a chat arrives:
  the Upload button, and sharing from WhatsApp through Android's Share menu.

  The file is treated as untrusted: we look at what's inside it, not just
  its name or label, and we limit its size. It is only ever read as text.

  Keep the size limits in step with public/sw.js.
*/
import { ChatTooBigError, chatFromZip, isZip } from "./zipChat";
import { parseWhatsAppChat } from "./parseWhatsApp";
import { hasGroupName } from "./groups";

export const MAX_TEXT_SIZE = 10 * 1024 * 1024; // 10 MB is far bigger than a text-only export
export const MAX_ZIP_SIZE = 200 * 1024 * 1024; // a zip can include photos and voice notes, which we skip

export type ChatFileResult = { ok: true; name: string; text: string } | { ok: false; message: string };

const fail = (message: string): ChatFileResult => ({ ok: false, message });

/** Reads the chat text out of a .txt or .zip WhatsApp export, or says why it can't. */
export async function readChatFile(file: File): Promise<ChatFileResult> {
  if (file.size === 0) return fail("That file is empty. Export the chat again and try again.");

  // Phones don't always name or label a zip as ".zip", so we check the
  // file's first bytes instead: every zip file starts with "PK".
  const start = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (isZip(start)) {
    if (file.size > MAX_ZIP_SIZE) return fail("That zip is over 200 MB. Export the chat again with “Without media” and try again.");
    let chat: { name: string; text: string } | null = null;
    try {
      chat = chatFromZip(new Uint8Array(await file.arrayBuffer()), MAX_TEXT_SIZE);
    } catch (error) {
      if (error instanceof ChatTooBigError) return fail("The chat in that zip is over 10 MB. Export a smaller chat and try again.");
      return fail("Couldn't open that zip file. Try exporting the chat again.");
    }
    if (!chat) return fail("No chat file found in that zip. It should contain a .txt file from WhatsApp.");
    // iPhone zips always hold "_chat.txt"; the group's name is only in the zip's own name.
    const name = hasGroupName(chat.name) || !hasGroupName(file.name) ? chat.name : file.name;
    return { ok: true, name, text: chat.text };
  }

  if (/^(image|video|audio)\//.test(file.type) || file.type === "application/pdf") {
    return fail("Please upload the .zip or .txt file from a WhatsApp export. Photos, PDFs and audio aren't supported.");
  }
  if (file.name.toLowerCase().endsWith(".zip")) return fail("Couldn't open that zip file. Try exporting the chat again.");
  if (file.size > MAX_TEXT_SIZE) return fail("That file is over 10 MB. Export the chat “Without media” and try again.");

  const text = await file.text();
  // Text files never contain a "null" character; programs, images and other binary files do.
  if (text.includes("\u0000")) {
    return fail("Please upload the .zip or .txt file from a WhatsApp export. Photos, PDFs and audio aren't supported.");
  }
  return { ok: true, name: file.name, text };
}

/**
 * WhatsApp on Android can share several files for one export. Returns the one
 * that really reads as a WhatsApp chat (the export .zip first, opened to find
 * the chat .txt inside, then any loose .txt), or the reason
 * none of them does. Nothing leaves the device here.
 */
export async function pickSharedChat(files: File[]): Promise<{ ok: true; file: File } | { ok: false; message: string }> {
  // Chrome turns any text WhatsApp sends along with the export into a file
  // called "shared.txt"; it is never the chat, so it is tried last.
  const rank = (f: File) => {
    const name = f.name.toLowerCase();
    if (name === "shared.txt") return 3;
    return name.endsWith(".zip") ? 0 : name.endsWith(".txt") ? 1 : 2;
  };
  const ordered = [...files].sort((a, b) => rank(a) - rank(b));
  let firstProblem: string | null = null;
  for (const file of ordered) {
    const chat = await readChatFile(file);
    if (chat.ok && parseWhatsAppChat(chat.text).length > 0) return { ok: true, file };
    firstProblem ??= chat.ok ? null : chat.message;
  }
  return {
    ok: false,
    message: firstProblem ?? "This file doesn't look like a WhatsApp chat. Export the chat again with “Without media” and share it to Bellara.",
  };
}
