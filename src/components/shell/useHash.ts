"use client";

import * as React from "react";

/** Current URL hash (without "#"), kept in sync with navigation. */
export function useHash(fallback = ""): [string, (h: string) => void] {
  const [hash, setHash] = React.useState(fallback);
  React.useEffect(() => {
    const read = () => setHash(window.location.hash.slice(1) || fallback);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [fallback]);
  const set = React.useCallback((h: string) => {
    if (window.location.hash.slice(1) !== h) window.location.hash = h;
    else window.dispatchEvent(new HashChangeEvent("hashchange"));
  }, []);
  return [hash, set];
}

/** Scrolls to the element with id === hash whenever the hash changes. */
export function useScrollToHash() {
  const [hash] = useHash();
  React.useEffect(() => {
    if (!hash || hash === "overview") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);
}
