"use client";

import * as React from "react";

const PREFIX = "vf-erp:";
const VERSION = "v1";
const RESET_EVENT = "vf-erp-reset";

/** Clears every saved panel state in this browser (used by "Reset demo"). */
export function resetDemoState() {
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(PREFIX)) window.localStorage.removeItem(k);
    }
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(RESET_EVENT));
}

/**
 * useState that survives a page refresh, for the synthetic demo panels only.
 * It starts from the tested seed data and keeps the visitor's changes in this
 * browser. Never use it for real school data (CLAUDE.md section 6.4 #1).
 */
export function useDemoState<T>(key: string, seed: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const storageKey = `${PREFIX}${key}:${VERSION}`;
  const [value, setValue] = React.useState<T>(seed);
  const loaded = React.useRef(false);
  const seedRef = React.useRef(seed);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      /* corrupt or unavailable: keep seed */
    }
    loaded.current = true;
    const onReset = () => setValue(seedRef.current);
    window.addEventListener(RESET_EVENT, onReset);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== storageKey) return;
      try {
        setValue(e.newValue ? (JSON.parse(e.newValue) as T) : seedRef.current);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(RESET_EVENT, onReset);
      window.removeEventListener("storage", onStorage);
    };
  }, [storageKey]);

  React.useEffect(() => {
    if (!loaded.current) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* quota or private mode */
    }
  }, [storageKey, value]);

  return [value, setValue];
}
