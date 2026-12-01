/*
  Picks up a chat file that was shared to Bellara from Android's Share menu.

  public/sw.js receives the share and keeps the file in this browser's
  Cache Storage until the parent taps Analyse or Cancel. These helpers read
  it back and delete it. Nothing here sends the file anywhere.
*/

// The same names as in public/sw.js.
const SHARE_CACHE = "yaadly-share"; // old name kept so it matches public/sw.js on phones that still run the old worker
const SHARED_FILE_URL = "/shared-chat";
const MAX_AGE_MS = 60 * 60 * 1000; // a file left unconfirmed for an hour is thrown away

/** Why a share couldn't be received, as sent by public/sw.js or the fallback route. */
export function shareErrorMessage(reason: string | null): string {
  switch (reason) {
    case "missing":
      return "Bellara needs the exported chat file. In WhatsApp, open the group, tap ⋮ › More › Export chat › Without media, then pick Bellara.";
    case "too-many":
      return "Please share one chat at a time.";
    case "unsupported":
      return "That isn't a WhatsApp chat export. Choose “Without media” and share the .txt or .zip file.";
    case "empty":
      return "That file is empty. Export the chat again and try again.";
    case "too-big":
      return "That file is too big. Export the chat again with “Without media”.";
    case "storage":
      return "Couldn't receive the file on this device. Open Bellara and use Upload instead.";
    default:
      return "Something went wrong receiving the file. Please share it again.";
  }
}

/** The shared files waiting for the parent to confirm (WhatsApp can send several), or [] if none. */
export async function loadSharedFiles(): Promise<File[]> {
  try {
    if (!("caches" in window)) return [];
    const cache = await caches.open(SHARE_CACHE);
    const files: File[] = [];
    for (const request of await cache.keys()) {
      if (!new URL(request.url).pathname.startsWith(SHARED_FILE_URL)) continue;
      const response = await cache.match(request);
      if (!response) continue;
      const sharedAt = Number(response.headers.get("X-Shared-At"));
      if (!sharedAt || Date.now() - sharedAt > MAX_AGE_MS) continue; // too old: ignored, and cleared below
      const name = safeName(response.headers.get("X-File-Name"));
      const type = response.headers.get("Content-Type") ?? "";
      files.push(new File([await response.blob()], name, { type: type === "application/octet-stream" ? "" : type }));
    }
    if (files.length === 0) await caches.delete(SHARE_CACHE);
    return files;
  } catch {
    return [];
  }
}

/** Deletes the shared files from this device. */
export async function clearSharedFile(): Promise<void> {
  try {
    if ("caches" in window) await caches.delete(SHARE_CACHE);
  } catch {
    // nothing to clean up
  }
}

function safeName(encoded: string | null): string {
  let name = "WhatsApp chat";
  try {
    if (encoded) name = decodeURIComponent(encoded);
  } catch {
    // keep the default
  }
  // Only the last part of a path, no control characters.
  return name.split(/[\\/]/).pop()!.replace(/[\u0000-\u001f\u007f]/g, "").trim() || "WhatsApp chat";
}

/** "2.4 MB" or "180 KB". */
export function fileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
