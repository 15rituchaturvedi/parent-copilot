/*
  Helps a parent install Bellara as an app on Android, so it shows up in
  WhatsApp's Share menu. Chrome fires "beforeinstallprompt" once, early, when
  the app can be installed; we keep that event so an "Install Bellara" button
  can show Chrome's install dialog later.
*/

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let savedPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // we show our own button instead of Chrome's mini bar
    savedPrompt = event as InstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    savedPrompt = null;
    listeners.forEach((l) => l());
  });
}

/** Calls back when installing becomes possible (or stops being possible). */
export function onInstallChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True if Chrome is ready to show its install dialog. */
export function canInstall(): boolean {
  return savedPrompt !== null;
}

/** Shows Chrome's install dialog. Returns true if the parent installed. */
export async function promptInstall(): Promise<boolean> {
  if (!savedPrompt) return false;
  const event = savedPrompt;
  savedPrompt = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  listeners.forEach((l) => l());
  return outcome === "accepted";
}

/** Android phone or tablet (the only place sharing to Bellara works today). */
export function isAndroid(): boolean {
  return /android/i.test(navigator.userAgent);
}

/** iPhone or iPad (iPads can report themselves as a Mac with a touch screen). */
export function isIOS(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

/** True when Bellara is running as an installed app rather than in a browser tab. */
export function isInstalledApp(): boolean {
  const iosHomeScreen = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosHomeScreen || window.matchMedia("(display-mode: standalone)").matches;
}
