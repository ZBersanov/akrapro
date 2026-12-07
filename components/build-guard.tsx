"use client";

import { useEffect } from "react";
import { BUILD_ID } from "@/lib/build";

/**
 * Detects a stale HTML snapshot (old server HTML + new client JS) and reloads
 * once with a cache-busting query. The CSS in globals.css also force-reveals
 * old hidden inline styles, so even a failed reload cannot leave a blank page.
 */
export function BuildGuard() {
  useEffect(() => {
    const htmlBuild = document.documentElement.getAttribute("data-build");

    if (htmlBuild === BUILD_ID) {
      // Clean the cache-busting marker after a successful reload.
      const current = new URL(window.location.href);
      if (current.searchParams.has("_build")) {
        current.searchParams.delete("_build");
        window.history.replaceState(null, "", current.toString());
      }
      return;
    }

    const storageKey = "akrapro:build-reload";
    try {
      if (window.sessionStorage.getItem(storageKey) === BUILD_ID) return;
      window.sessionStorage.setItem(storageKey, BUILD_ID);
    } catch {
      // Private mode: fall through and try a single reload.
    }

    const url = new URL(window.location.href);
    url.searchParams.set("_build", BUILD_ID);
    window.location.replace(url.toString());
  }, []);

  return null;
}
