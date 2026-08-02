"use client";

import { useEffect } from "react";

/**
 * Registered only in production — a dev-registered service worker fights
 * Next's own dev-server HMR and can silently serve stale JS/CSS after a
 * hot-reload, which looks like a bug in the app itself.
 */
export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Installability/offline support degrades silently — the app works fully online without it.
    });
  }, []);

  return null;
}
