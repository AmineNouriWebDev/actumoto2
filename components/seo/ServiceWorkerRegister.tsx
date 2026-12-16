"use client";

import { useEffect } from "react";

/**
 * Ensures the Service Worker is always registered across public routes,
 * independent of push notification opt-in status, so installed PWAs have
 * a navigation fallback on intermittent mobile connections.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  return null;
}
