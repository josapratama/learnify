"use client";

import { useEffect } from "react";

/** Mendaftarkan service worker (hanya di production) agar materi bisa dibaca offline. */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

/** Hapus cache halaman pengguna (panggil saat logout). */
export function clearUserCache() {
  try {
    if ("caches" in window) {
      caches.delete("learnify-pages-v1");
    }
    navigator.serviceWorker?.controller?.postMessage({
      type: "CLEAR_USER_CACHE",
    });
  } catch {}
}
