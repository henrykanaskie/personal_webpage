"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import Lightbox, { type LightboxItem } from "@/components/photo/Lightbox";
import { aspect } from "@/components/photo/utils";
import { useIsDark } from "@/hooks/useIsDark";
import type { Section } from "../data";

/**
 * Every photo on one plain page, for anyone who'd rather look than fly. Rows
 * are justified in CSS alone (each frame grows by its own shape), so the page
 * is complete before any script runs.
 */
export default function AllPhotosClient({ sections }: { sections: Section[] }) {
  const isDark = useIsDark();
  const [open, setOpen] = useState<{ index: number; origin: DOMRect | null } | null>(null);
  const items = useMemo<LightboxItem[]>(
    () => sections.flatMap((s) => s.photos.map((photo) => ({ photo, sectionId: s.id, sectionTitle: s.title }))),
    [sections],
  );
  let index = 0;
  return (
    <div className="photo-ink" style={{ padding: "clamp(28px, 5vw, 56px) clamp(14px, 4vw, 56px) 96px" }}>
      <h1 style={{ margin: 0, fontFamily: "var(--font-elevated)", fontWeight: 300, fontSize: "clamp(2.2rem, 6vw, 4.5rem)", letterSpacing: "-0.03em", lineHeight: 1 }}>
        All photographs
      </h1>
      <nav aria-label="Jump to a chapter" style={{ display: "flex", flexWrap: "wrap", gap: "4px 22px", margin: "18px 0 0" }}>
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} style={{ fontSize: 16, padding: "10px 0", color: "inherit", textDecoration: "underline", textUnderlineOffset: 4 }}>
            {s.title}
          </a>
        ))}
      </nav>
      {sections.map((s) => (
        <section key={s.id} id={s.id} style={{ marginTop: 44, scrollMarginTop: 84 }}>
          <h2 style={{ margin: "0 0 14px", fontFamily: "var(--font-elevated)", fontWeight: 400, fontSize: "clamp(1.3rem, 2.4vw, 1.8rem)" }}>
            <Link href={`/photography/${s.id}`} style={{ color: "inherit", textDecoration: "none" }}>
              {s.title}
            </Link>
          </h2>
          <div className="photo-rows">
            {s.photos.map((photo) => {
              const i = index++;
              return (
                <button
                  key={photo.src}
                  type="button"
                  aria-label={`Open: ${photo.alt}`}
                  onClick={(e) => setOpen({ index: i, origin: e.currentTarget.getBoundingClientRect() })}
                  style={{ ["--a" as string]: aspect(photo), background: photo.color }}
                >
                  <Image src={photo.src} alt="" fill sizes="(min-width: 768px) 28vw, 50vw" style={{ objectFit: "cover" }} priority={i < 2} fetchPriority={i < 10 ? "high" : "low"} />
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <AnimatePresence>
        {open && (
          <Lightbox
            key="lightbox"
            items={items}
            index={open.index}
            origin={open.origin}
            isDark={isDark}
            onIndex={(i) => setOpen((o) => (o ? { ...o, index: i } : o))}
            onClose={() => setOpen(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
