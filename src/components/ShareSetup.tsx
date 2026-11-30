"use client";

import { useEffect, useState } from "react";
import { Button } from "./ui";
import { canInstall, isAndroid, isInstalledApp, isIOS, onInstallChange, promptInstall } from "@/lib/install";

const DISMISS_KEY = "parent-copilot:install-card-dismissed";

/** Where Yaadly is running, read after the page loads (the server can't know). */
export function useShareSetup() {
  const [state, setState] = useState({ android: false, ios: false, installed: false, installable: false, dismissed: true });
  useEffect(() => {
    const read = () => {
      let dismissed = false;
      try {
        dismissed = localStorage.getItem(DISMISS_KEY) === "1";
      } catch {
        // private browsing: just show the card
      }
      setState({ android: isAndroid(), ios: isIOS(), installed: isInstalledApp(), installable: canInstall(), dismissed });
    };
    read(); // the device can only be checked in the browser
    return onInstallChange(read);
  }, []);

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    setState((s) => ({ ...s, dismissed: true }));
  }
  return { ...state, dismiss };
}

/**
 * Shown on Android when Yaadly is open in Chrome, not as an installed app:
 * explains how to install it so WhatsApp can share chats straight to it.
 */
export function InstallCard() {
  const { android, ios, installed, installable, dismissed, dismiss } = useShareSetup();
  if (installed || dismissed) return null;
  if (ios) return <HomeScreenCard onDismiss={dismiss} />;
  if (!android) return null;

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-brand bg-card p-4" aria-labelledby="install-card-title">
      <h2 id="install-card-title" className="text-heading text-brand">
        📲 Share chats straight from WhatsApp
      </h2>
      <p className="text-sm text-ink">Install Yaadly on this phone and it appears in WhatsApp&apos;s Share menu. No saving or uploading files.</p>
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-muted">
        <li>
          {installable ? (
            <>
              Tap <b>Install Yaadly</b> below.
            </>
          ) : (
            <>
              In Chrome, tap <b>⋮</b>, then <b>Install app</b>.
            </>
          )}{" "}
          If you added Yaadly to your home screen before, remove that icon first.
        </li>
        <li>
          In WhatsApp, open the class group and tap <b>⋮</b>, <b>More</b>, <b>Export chat</b>, <b>Without media</b>.
        </li>
        <li>
          Pick <b>Yaadly</b> in the Share menu (it may be under <b>More</b>), check the file and tap <b>Analyse</b>.
        </li>
      </ol>
      <div className="grid gap-2 sm:grid-cols-2">
        {installable && <Button onClick={() => promptInstall()}>Install Yaadly</Button>}
        <Button variant="secondary" onClick={dismiss}>
          Not now
        </Button>
      </div>
    </section>
  );
}

/**
 * iPhone: web apps can't join the Share menu, but parents who like an app icon
 * can add Yaadly to the Home Screen. Saved lists don't move between Safari and
 * the Home Screen app, so we say so.
 */
function HomeScreenCard({ onDismiss }: { onDismiss: () => void }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-brand bg-card p-4" aria-labelledby="home-card-title">
      <h2 id="home-card-title" className="text-heading text-brand">
        📲 Prefer an app icon?
      </h2>
      <p className="text-sm text-ink">You can add Yaadly to your Home Screen. It opens full screen, just like an app. This is optional.</p>
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-muted">
        <li>
          In Safari, tap the <b>Share</b> button (the square with an arrow).
        </li>
        <li>
          Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.
        </li>
        <li>Open Yaadly from the new icon from now on.</li>
      </ol>
      <p className="text-xs text-muted">
        Lists saved in Safari don&apos;t move to the Home Screen app, so it&apos;s best to do this before adding your chats.
      </p>
      <Button variant="secondary" onClick={onDismiss}>
        Not now
      </Button>
    </section>
  );
}
