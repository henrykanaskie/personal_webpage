"use client";

import { useIsDark } from "@/hooks/useIsDark";
import { useEffect, useRef } from "react";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { GlassLayers } from "@/lib/glass";
import { spill } from "@/lib/spill";

/** A glass sheet over a blurred, dimmed page. Escape, or clicking outside the sheet, closes it. */
export default function Modal({
  label,
  onClose,
  className,
  head,
  children,
}: {
  /** What the pop-up is, for screen readers. */
  label: string;
  onClose: () => void;
  /** Sizing for the sheet, e.g. its max width. */
  className: string;
  /** A bar that stays put while the rest scrolls. */
  head?: React.ReactNode;
  children: React.ReactNode;
}) {
  const isDark = useIsDark();
  const sheet = useRef<HTMLDivElement>(null);
  useDialogFocus(sheet);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: isDark ? "rgba(0,0,0,0.7)" : "rgba(0,0,0,0.4)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
        }}
      />
      <div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`relative w-full ${className} outline-none flex flex-col max-h-[90vh] max-h-[90dvh] overflow-hidden rounded-3xl glass-panel`}
        style={{ backgroundColor: isDark ? "rgba(14,16,20,0.9)" : "rgba(252,251,248,0.9)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <GlassLayers />
        {head && <div className="relative z-[1]">{head}</div>}
        {/* the words scroll; the sheet's edge stays where it is */}
        <div className="relative z-[1] min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain">{children}</div>
      </div>
    </div>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`${spill("dot", 2)} w-10 h-10 flex items-center justify-center rounded-full cursor-pointer`}
      aria-label="Close"
    >
      ✕
    </button>
  );
}
