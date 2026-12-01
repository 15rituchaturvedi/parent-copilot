/*
  Bellara's service worker. It has ONE job: receive a WhatsApp export that a
  parent shares to Bellara from Android's Share menu.

  Android sends the file as a POST to /share-target (see src/app/manifest.ts).
  We check it, keep it on this device in Cache Storage, and open the app at
  /?shared=1. The page then shows the file name and waits for the parent to
  tap Analyse. Nothing is sent anywhere until then.

  Every other request goes to the network as normal: there is no offline
  caching, so new versions of the app show up straight away.

  Keep these limits in step with src/lib/chatFile.ts.
*/

const SHARE_CACHE = "yaadly-share";
const SHARED_FILE_URL = "/shared-chat";
const MAX_ZIP_SIZE = 200 * 1024 * 1024; // 200 MB, for all shared files together
const MAX_FILES = 10;
const CHAT_TYPES = ["text/plain", "application/zip", "application/x-zip-compressed", "application/x-zip", "multipart/x-zip"];
const BLOCKED_TYPE = /^(image|video|audio)\/|^application\/pdf$/;

function isChatLike(file) {
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").split(";")[0].trim().toLowerCase();
  if (BLOCKED_TYPE.test(type)) return false;
  // No usable type (some apps send none): let the page look inside it.
  return name.endsWith(".txt") || name.endsWith(".zip") || CHAT_TYPES.includes(type) || type === "" || type === "application/octet-stream";
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === "POST" && url.pathname === "/share-target") {
    event.respondWith(receiveShare(event.request));
  }
  // Anything else: we don't call respondWith, so the browser fetches it normally.
});

async function receiveShare(request) {
  let files;
  try {
    const form = await request.formData();
    // An empty part with no name and no bytes means no file was attached.
    files = form.getAll("chat").filter((f) => typeof f !== "string" && (f.name || f.size > 0));
  } catch {
    return openApp("error", "unreadable");
  }

  if (files.length === 0) return openApp("error", "missing");

  // WhatsApp on Android can send several files for one export, labelled in
  // different ways. We keep every file that could be the chat (up to 10) and
  // let the page find the one that really reads as a WhatsApp chat.
  const usable = files.filter(isChatLike).filter((f) => f.size > 0).slice(0, MAX_FILES);
  if (usable.length === 0) {
    return openApp("error", files.some((f) => f.size === 0) ? "empty" : "unsupported");
  }
  const total = usable.reduce((sum, f) => sum + f.size, 0);
  if (total > MAX_ZIP_SIZE) return openApp("error", "too-big");

  try {
    await caches.delete(SHARE_CACHE); // forget anything shared earlier
    const cache = await caches.open(SHARE_CACHE);
    const sharedAt = String(Date.now());
    for (const [index, file] of usable.entries()) {
      await cache.put(
        `${SHARED_FILE_URL}/${index}`,
        new Response(file, {
          headers: {
            "Content-Type": (file.type || "").split(";")[0].trim().toLowerCase() || "application/octet-stream",
            "X-File-Name": encodeURIComponent(file.name || "WhatsApp chat"),
            "X-Shared-At": sharedAt,
          },
        }),
      );
    }
  } catch {
    return openApp("error", "storage");
  }
  return openApp("1");
}

function openApp(shared, reason) {
  const query = reason ? `?shared=${shared}&reason=${reason}` : `?shared=${shared}`;
  return Response.redirect(`/${query}`, 303);
}
