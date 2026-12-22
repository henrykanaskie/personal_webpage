"use client";

import { useIsDark } from "@/hooks/useIsDark";
import { GlassLayers } from "@/lib/glass";
import { spill } from "@/lib/spill";

/** A glass sheet over a blurred, dimmed page. Clicking outside the sheet closes it. */
export default function Modal({
  onClose,
  className,
  children,
}: {
  onClose: () => void;
  /** Sizing for the sheet, e.g. its max width. */
  className: string;
  children: React.ReactNode;
}) {
  const isDark = useIsDark();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: isDark ? "rgba(0,0,0,0.7)" : "rgba(0,0,0,0.4)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
        }}
      />
      <div
        className={`relative w-full ${className} max-h-[90vh] max-h-[90dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-3xl glass-panel`}
        style={{ backgroundColor: isDark ? "rgba(14,16,20,0.72)" : "rgba(255,255,255,0.55)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <GlassLayers />
        {children}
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
