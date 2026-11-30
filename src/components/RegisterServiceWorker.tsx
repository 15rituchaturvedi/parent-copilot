"use client";

import { useEffect } from "react";

/** Registers public/sw.js, which lets Android share a WhatsApp export straight to Yaadly. */
export default function RegisterServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Sharing to Yaadly won't work, but everything else still does.
      });
    }
  }, []);
  return null;
}
