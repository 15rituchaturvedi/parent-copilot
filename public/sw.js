/*
  Yaadly's service worker. It has ONE job: receive a WhatsApp export that a
  parent shares to Yaadly from Android's Share menu.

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
const MAX_TEXT_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_ZIP_SIZE = 200 * 1024 * 1024; // 200 MB
const ALLOWED_TYPES = ["", "text/plain", "application/zip", "application/x-zip-compressed"];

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
  if (files.length > 1) return openApp("error", "too-many");

  const file = files[0];
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").split(";")[0].trim().toLowerCase();
  const isTxt = name.endsWith(".txt");
  const isZip = name.endsWith(".zip");
  const typeOk = ALLOWED_TYPES.includes(type);
  // A known extension with an odd type, or a known type with an odd name, is refused.
  if (!typeOk || (!isTxt && !isZip && type === "")) return openApp("error", "unsupported");
  if (file.size === 0) return openApp("error", "empty");
  const looksZip = isZip || type.includes("zip");
  if (file.size > (looksZip ? MAX_ZIP_SIZE : MAX_TEXT_SIZE)) return openApp("error", "too-big");

  try {
    const cache = await caches.open(SHARE_CACHE);
    await cache.put(
      SHARED_FILE_URL,
      new Response(file, {
        headers: {
          "Content-Type": type || "application/octet-stream",
          "X-File-Name": encodeURIComponent(file.name || "WhatsApp chat"),
          "X-Shared-At": String(Date.now()),
        },
      }),
    );
  } catch {
    return openApp("error", "storage");
  }
  return openApp("1");
}

function openApp(shared, reason) {
  const query = reason ? `?shared=${shared}&reason=${reason}` : `?shared=${shared}`;
  return Response.redirect(`/${query}`, 303);
}
