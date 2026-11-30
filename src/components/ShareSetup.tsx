"use client";

import { useEffect, useState } from "react";
import { Button } from "./ui";
import { canInstall, isAndroid, isInstalledApp, onInstallChange, promptInstall } from "@/lib/install";

const DISMISS_KEY = "parent-copilot:install-card-dismissed";

/** Where Yaadly is running, read after the page loads (the server can't know). */
export function useShareSetup() {
  const [state, setState] = useState({ android: false, installed: false, installable: false, dismissed: true });
  useEffect(() => {
    const read = () => {
      let dismissed = false;
      try {
        dismissed = localStorage.getItem(DISMISS_KEY) === "1";
      } catch {
        // private browsing: just show the card
      }
      setState({ android: isAndroid(), installed: isInstalledApp(), installable: canInstall(), dismissed });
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
  const { android, installed, installable, dismissed, dismiss } = useShareSetup();
  if (!android || installed || dismissed) return null;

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
