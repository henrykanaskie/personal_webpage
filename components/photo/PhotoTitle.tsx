"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { chapterTitleStroke, preloadImage } from "./utils";

const HOLD = 6; // seconds each photograph fills the letters
const FADE = 1.8; // ... and to hand over to the next

/**
 * The home page's "Photography", its letters windows onto the photographs, one
 * chapter's cover after another: the chapter pages' own title treatment. Each
 * photograph is a copy of the word stacked on the last, so the change is an
 * opacity animation the compositor runs.
 */
export default function PhotoTitle({ text, covers, isDark, ink, fontSize }: { text: string; covers: string[]; isDark: boolean; ink: string; fontSize: string }) {
  const still = !!useReducedMotion();
  // The first photograph as soon as it can paint, the rest once they all can:
  // a layer turning up mid-fade would show as a hole in the letters.
  const [ready, setReady] = useState(0);
  useEffect(() => {
    let live = true;
    preloadImage(covers[0]).then(() => {
      if (!live) return;
      setReady(1);
      if (!still) Promise.all(covers.slice(1).map(preloadImage)).then(() => live && setReady(covers.length));
    });
    return () => {
      live = false;
    };
  }, [covers, still]);

  const cycle = covers.length * HOLD;
  const at = (s: number) => `${((100 * s) / cycle).toFixed(2)}%`;
  const all = ready > 1;

  return (
    <h1
      style={{
        position: "relative",
        margin: 0,
        fontFamily: "var(--font-elevated)",
        fontWeight: 700,
        fontSize,
        letterSpacing: "-0.05em",
        lineHeight: 1,
        whiteSpace: "nowrap",
        color: ready ? "transparent" : ink,
        transition: "color 0.8s ease",
      }}
    >
      {text}
      <style>{`@keyframes photo-title { 0% { opacity: 0 } ${at(FADE)}, ${at(HOLD + FADE)} { opacity: 1 } ${at(HOLD + 2 * FADE)}, 100% { opacity: 0 } }`}</style>
      {covers.slice(0, ready).map((src, i) => (
        <span
          key={src}
          aria-hidden
          className="photo-title-layer"
          style={{
            // the fill stops at the box, so the box reaches past the descenders
            position: "absolute",
            inset: "-0.1em -0.08em -0.24em",
            padding: "0.1em 0.08em 0.24em",
            color: "transparent",
            backgroundImage: `url("${src}")`,
            backgroundSize: "cover",
            backgroundPosition: "50% 45%",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextStroke: `1px ${chapterTitleStroke(isDark)}`,
            // the first is already in when the others arrive, so it starts from its hold
            animation: all ? `photo-title ${cycle}s linear ${i * HOLD - FADE}s infinite backwards` : undefined,
          }}
        >
          {text}
        </span>
      ))}
    </h1>
  );
}
