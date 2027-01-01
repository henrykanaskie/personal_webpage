"use client";

import { useEffect } from "react";

const FOCUSABLE = "a[href], button:not(:disabled), input, textarea, select, iframe, [tabindex]";

/**
 * Keyboard focus for a pop-up: moves into it when it opens, stays inside it
 * while it's open, and goes back to whatever opened it when it closes. The
 * element needs tabIndex={-1}: it takes the focus itself rather than handing it
 * to a field, which would bring up a phone's keyboard.
 */
export function useDialogFocus(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.focus({ preventScroll: true });

    const stops = () => [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const all = stops();
      const at = document.activeElement;
      const from = e.shiftKey ? all[0] : all[all.length - 1];
      if (all.length && at !== from && !(e.shiftKey && at === dialog)) return;
      e.preventDefault();
      (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
    };
    // Focus can still get out past a PDF viewer, which keeps its own key presses
    const onFocusIn = (e: FocusEvent) => {
      if (!dialog.contains(e.target as Node)) (stops()[0] ?? dialog).focus();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocusIn);
      // (or the page, if what opened it has gone)
      if (opener?.isConnected && opener !== document.body) return opener.focus({ preventScroll: true });
      const main = document.querySelector("main");
      if (main) main.tabIndex = -1;
      main?.focus({ preventScroll: true });
    };
  }, [ref]);
}
