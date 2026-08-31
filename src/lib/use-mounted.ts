"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * `true` only after hydration, without setting state inside an effect.
 *
 * Components that render into a portal need `document`, which does not exist
 * during server rendering. `useSyncExternalStore` gives a different value on
 * the server and the client by design, so this stays hydration-safe and does
 * not trigger the cascading render that a `useEffect(() => setMounted(true))`
 * would.
 */
export function useIsMounted(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
