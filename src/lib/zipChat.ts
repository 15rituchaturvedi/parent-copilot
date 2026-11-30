/*
  Reads the chat out of a WhatsApp export .zip, right here on the phone.

  iPhone exports always come as a zip holding "_chat.txt". Android zips hold
  "WhatsApp Chat with <group>.txt". If the parent chose "Attach media", the zip
  also holds photos, PDFs and voice notes; we skip those without unpacking them.
*/
import { strFromU8, unzipSync } from "fflate";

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

/** Returns the chat's file name and text, or null if the zip has no chat file. */
export function chatFromZip(zipBytes: Uint8Array): { name: string; text: string } | null {
  // First pass reads only the list of names (the filter unpacks nothing).
  const names: string[] = [];
  unzipSync(zipBytes, { filter: (f) => (names.push(f.name), false) });

  const chosen = pickChatFile(names);
  if (!chosen) return null;

  // Second pass unpacks just the chat file.
  const files = unzipSync(zipBytes, { filter: (f) => f.name === chosen });
  return { name: chosen.split("/").pop()!, text: strFromU8(files[chosen]) };
}
