/*
  Reads the chat out of a WhatsApp export .zip, right here on the phone.

  iPhone exports always come as a zip holding "_chat.txt". Android zips hold
  "WhatsApp Chat with <group>.txt". If the parent chose "Attach media", the zip
  also holds photos, PDFs and voice notes; we skip those without unpacking them.
*/
import { strFromU8, unzipSync } from "fflate";

/** True if these first bytes of a file are the start of a zip ("PK" then 3, 4). */
export function isZip(firstBytes: Uint8Array): boolean {
  return firstBytes[0] === 0x50 && firstBytes[1] === 0x4b && firstBytes[2] === 0x03 && firstBytes[3] === 0x04;
}

/** Picks the chat file from the names inside a zip, or null if there isn't one. */
export function pickChatFile(names: string[]): string | null {
  const texts = names.filter((n) => n.toLowerCase().endsWith(".txt") && !n.split("/").pop()!.startsWith("."));
  const baseName = (n: string) => n.split("/").pop()!.toLowerCase();
  return (
    texts.find((n) => baseName(n) === "_chat.txt") ??
    texts.find((n) => baseName(n).startsWith("whatsapp chat")) ??
    (texts.length === 1 ? texts[0] : null)
  );
}

/** Thrown when the chat inside a zip would unpack to more than the allowed size. */
export class ChatTooBigError extends Error {}

/**
 * Returns the chat's file name and text, or null if the zip has no chat file.
 * Throws ChatTooBigError if the chat would unpack to more than maxChatSize bytes
 * (a guard against "zip bombs": tiny zips that unpack to huge files).
 */
export function chatFromZip(zipBytes: Uint8Array, maxChatSize = Infinity): { name: string; text: string } | null {
  // First pass reads only the list of names and sizes (the filter unpacks nothing).
  const names: string[] = [];
  const sizes: Record<string, number> = {};
  unzipSync(zipBytes, { filter: (f) => (names.push(f.name), (sizes[f.name] = f.originalSize), false) });

  const chosen = pickChatFile(names);
  if (!chosen) return null;
  if (sizes[chosen] > maxChatSize) throw new ChatTooBigError();

  // Second pass unpacks just the chat file.
  const files = unzipSync(zipBytes, { filter: (f) => f.name === chosen });
  return { name: chosen.split("/").pop()!, text: strFromU8(files[chosen]) };
}
