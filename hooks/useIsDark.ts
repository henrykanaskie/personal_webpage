"use client";

import { useSyncExternalStore } from "react";

const subscribe = (changed: () => void) => {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const read = () => document.documentElement.classList.contains("dark");

/**
 * Whether <html> carries the `dark` class, kept in sync as the theme changes.
 * Call it in the component that needs the answer, not high up the page: every
 * caller renders again in the first frame of a theme change.
 */
export function useIsDark() {
  return useSyncExternalStore(subscribe, read, () => false);
}
