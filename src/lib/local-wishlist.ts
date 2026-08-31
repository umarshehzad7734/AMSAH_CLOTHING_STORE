"use client";

/**
 * The guest wishlist, held in localStorage and exposed as an external store so
 * components can read it with `useSyncExternalStore` instead of copying it
 * into state inside an effect.
 */

const KEY = "amsah_wishlist";
const EMPTY: string[] = [];

const listeners = new Set<() => void>();

// getSnapshot must return a stable reference between renders, so the parsed
// array is cached against the raw string it came from.
let cachedRaw: string | null = null;
let cachedValue: string[] = EMPTY;

function parse(raw: string | null): string[] {
  if (!raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function getLocalWishlist(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Storage can be unavailable (private mode); treat it as empty.
    return EMPTY;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parse(raw);
  }
  return cachedValue;
}

/** The server has no localStorage, so a guest wishlist starts empty there. */
export function getServerWishlistSnapshot(): string[] {
  return EMPTY;
}

export function subscribeLocalWishlist(onChange: () => void): () => void {
  listeners.add(onChange);
  // Keep other tabs in step.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setLocalWishlist(ids: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids.slice(0, 200)));
  } catch {
    // Nothing to do — the wishlist simply will not persist in this browser.
  }
  cachedRaw = null;
  for (const listener of listeners) listener();
}

export function clearLocalWishlist() {
  setLocalWishlist([]);
}
