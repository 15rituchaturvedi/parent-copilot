"use client";

import { useEffect, useState } from "react";
import { Button } from "./ui";
import { canInstall, isAndroid, isInstalledApp, isIOS, onInstallChange, promptInstall } from "@/lib/install";


/** Where Bellara is running, read after the page loads (the server can't know). */
export function useShareSetup() {
  const [state, setState] = useState({ android: false, ios: false, installed: false, installable: false });
  useEffect(() => {
    const read = () => setState({ android: isAndroid(), ios: isIOS(), installed: isInstalledApp(), installable: canInstall() });
    read(); // the device can only be checked in the browser
    return onInstallChange(read);
  }, []);

  return state;
}

/**
 * Shown on Android when Bellara is open in Chrome, not as an installed app:
 * explains how to install it so WhatsApp can share chats straight to it.
 */
export function InstallCard() {
  const { android, ios, installed, installable } = useShareSetup();
  if (installed) return null; // already set up: nothing to explain
  if (ios) return <HomeScreenCard />;
  if (!android) return null;

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-brand bg-card p-4" aria-labelledby="install-card-title">
      <h2 id="install-card-title" className="text-heading text-brand">
        📲 Share chats straight from WhatsApp
      </h2>
      <p className="text-sm text-ink">Install Bellara on this phone and it appears in WhatsApp&apos;s Share menu. No saving or uploading files.</p>
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-muted">
        <li>
          {installable ? (
            <>
              Tap <b>Install Bellara</b> below.
            </>
          ) : (
            <>
              In Chrome, tap <b>⋮</b>, then <b>Install app</b>.
            </>
          )}{" "}
          If you added Bellara to your home screen before, remove that icon first.
        </li>
        <li>
          In WhatsApp, open the class group and tap <b>⋮</b>, <b>More</b>, <b>Export chat</b>, <b>Without media</b>.
        </li>
        <li>
          Pick <b>Bellara</b> in the Share menu (it may be under <b>More</b>), check the file and tap <b>Analyse</b>.
        </li>
      </ol>
      {installable && <Button onClick={() => promptInstall()}>Install Bellara</Button>}
    </section>
  );
}

/**
 * iPhone: web apps can't join the Share menu, but parents who like an app icon
 * can add Bellara to the Home Screen. Saved lists don't move between Safari and
 * the Home Screen app, so we say so.
 */
function HomeScreenCard() {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-brand bg-card p-4" aria-labelledby="home-card-title">
      <h2 id="home-card-title" className="text-heading text-brand">
        📲 Prefer an app icon?
      </h2>
      <p className="text-sm text-ink">You can add Bellara to your Home Screen. It opens full screen, just like an app. This is optional.</p>
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-muted">
        <li>
          In Safari, tap the <b>Share</b> button (the square with an arrow).
        </li>
        <li>
          Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.
        </li>
        <li>Open Bellara from the new icon from now on.</li>
      </ol>
      <p className="text-xs text-muted">
        Lists saved in Safari don&apos;t move to the Home Screen app, so it&apos;s best to do this before adding your chats.
      </p>
    </section>
  );
}
