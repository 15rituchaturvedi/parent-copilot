"use client";

import { useEffect } from "react";
import "@/lib/install"; // starts listening for Chrome's install prompt as early as possible

/** Registers public/sw.js, which lets Android share a WhatsApp export straight to Bellara. */
export default function RegisterServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Sharing to Bellara won't work, but everything else still does.
      });
    }
  }, []);
  return null;
}
