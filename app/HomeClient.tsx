"use client";

import { useState, Fragment, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useIsDark } from "@/hooks/useIsDark";
import { useIsMobile } from "@/hooks/useIsMobile";
import GlassTitle from "@/components/GlassTitle";
import { CS_SECTIONS, sectionHref, sectionLabel, type CsSection, LINKS } from "@/lib/site";
import MiniFlight, { type MiniPrint } from "@/components/photo/MiniFlight";
import PhotoTitle from "@/components/photo/PhotoTitle";
import { photoTheme } from "@/components/photo/utils";
import { GRAIN } from "@/components/PhotographyBackground";
import { ROLE_LINE } from "@/lib/profile";
import { spill } from "@/lib/spill";

// ─── Divider: slow breathing pulse on hover ─────────────────────────────────

function AnimatedDivider({
  hovered,
  dividerRef,
}: {
  hovered: "left" | "right" | null;
  dividerRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const active = hovered !== null;
  const mid =
    hovered === "left"
      ? "rgba(200,185,155,0.65)"
      : hovered === "right"
        ? "rgba(165,185,220,0.6)"
        : "rgba(180,175,160,0.5)";

  return (
    <div
      ref={dividerRef}
      className="w-full h-px md:w-px md:h-auto"
      style={{
        position: "relative",
        flexShrink: 0,
        zIndex: 2,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(var(--split-way), transparent 3%, ${mid} 20%, ${mid} 80%, transparent 97%)`,
          opacity: 0.4,
          animation: active ? "dividerPulse 3s ease-in-out infinite" : "none",
          transition: active ? "none" : "opacity 0.8s ease",
        }}
      />
    </div>
  );
}

// ─── Photography panel ───────────────────────────────────────────────────────
// A small live version of the photography flight, in the photography palette.

function PhotoSide({
  active,
  isDark,
  isMobile,
  prints,
  chapters,
  covers,
  onGo,
}: {
  active: boolean;
  isDark: boolean;
  isMobile: boolean;
  prints: MiniPrint[];
  chapters: { id: string; title: string }[];
  covers: string[];
  onGo: (chapter?: string) => void;
}) {
  const t = photoTheme(isDark);
  const halo = `0 0 28px ${t.bg}, 0 0 10px ${t.bg}`;

  return (
    <motion.div
      className="relative w-full h-full"
      animate={{ scale: active ? 1.018 : 1 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      style={{ userSelect: "none", background: t.bg }}
    >
      <MiniFlight prints={prints} active={active} isDark={isDark} isMobile={isMobile} />

      {/* Film grain, the same cached tile the photography pages use */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: GRAIN, backgroundSize: "180px 180px", opacity: isDark ? 0.07 : 0.05 }}
      />

      {/* Name */}
      <div className="top-[calc(50%-min(15vw,18vh))] md:top-[calc(50%-max(70px,6.2vw))]" style={{ position: "absolute", left: "50%", transform: "translate(-50%,-50%)", whiteSpace: "nowrap" }}>
        <p
          style={{
            color: t.sub,
            fontFamily: "var(--font-elevated)",
            fontSize: "clamp(1rem, 1.8vw, 1.4rem)",
            letterSpacing: "0.5em",
            textTransform: "uppercase",
            fontWeight: 500,
            margin: 0,
            textShadow: halo,
          }}
        >
          Henry Kanaskie
        </p>
      </div>

      {/* Title */}
      <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)" }}>
        <Link
          href="/photography"
          scroll={false}
          draggable={false}
          onClick={(e) => {
            e.stopPropagation();
            if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab
            e.preventDefault();
            onGo();
          }}
          style={{ display: "block", textDecoration: "none" }}
        >
          <PhotoTitle text="Photography" covers={covers} isDark={isDark} ink={t.ink} fontSize="var(--photo-title)" />
        </Link>
      </div>

      {/* Chapters, mirroring the CS half's sections: only where half the screen has room */}
      <div
        className="hidden lg:flex"
        style={{
          position: "absolute",
          top: "calc(50% + max(72px, 6.4vw))",
          left: "50%",
          transform: "translate(-50%,-50%)",
          alignItems: "center",
          gap: 4,
          whiteSpace: "nowrap",
        }}
      >
        {chapters.map((c, i) => (
          <Fragment key={c.id}>
            <Link
              href={`/photography/${c.id}`}
              scroll={false}
              onClick={(e) => {
                e.stopPropagation();
                if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab
                e.preventDefault();
                onGo(c.id);
              }}
              className="photo-split-link"
              style={{
                fontFamily: "var(--font-elevated)",
                fontSize: 15,
                color: t.sub,
                textDecoration: "none",
                padding: "4px 8px",
                textShadow: halo,
                ["--photo-ink" as string]: t.ink,
              }}
            >
              {c.title}
            </Link>
            {i < chapters.length - 1 && <span style={{ color: t.faint, fontSize: 9, lineHeight: 1 }}>·</span>}
          </Fragment>
        ))}
      </div>
    </motion.div>
  );
}

// ─── CS / Tech panel ─────────────────────────────────────────────────────────

function CSSide({
  active,
  isDark,
  onGo,
}: {
  active: boolean;
  isDark: boolean;
  onGo: (section?: CsSection) => void;
}) {
  const dotColor = isDark ? "rgba(180,200,255,0.2)" : "rgba(80,100,140,0.22)";

  return (
    <motion.div
      className="relative w-full h-full"
      animate={{ scale: active ? 1.018 : 1 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Name, title and sections, centred as one block: the title takes two lines and most of the panel */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p
          style={{
            color: "var(--ink-2)",
            fontFamily: "var(--font-elevated)",
            fontSize: "clamp(1rem, 1.8vw, 1.4rem)",
            letterSpacing: "0.5em",
            textIndent: "0.5em",
            textTransform: "uppercase",
            fontWeight: 500,
            margin: 0,
            whiteSpace: "nowrap",
          }}
        >
          Henry Kanaskie
        </p>
        <p className="sheet-text m-0 mt-2 text-center" style={{ color: "var(--ink)", fontFamily: "var(--font-elevated)", fontSize: "clamp(0.95rem, 1.3vw, 1.15rem)", fontWeight: 500 }}>
          {ROLE_LINE}
        </p>
        <h2 className="m-0" style={{ fontSize: "var(--cs-title)", marginTop: "0.22em" }}>
          <Link
            href="/cs"
            scroll={false}
            draggable={false}
            aria-label="Computer Science"
            onClick={(e) => {
              e.stopPropagation();
              if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab
              e.preventDefault();
              onGo();
            }}
            className="flex flex-col items-center"
          >
            {["Computer", "Science"].map((word) => (
              <GlassTitle key={word} as="span" text={word} fontSize="1em" containerClassName="!pt-0 !pb-0 h-[0.86em]" disableEntrance noWrap />
            ))}
          </Link>
        </h2>
        {/* Horizontal nav: only where half the screen has room */}
        <div
          className="hidden lg:flex"
          style={{
            marginTop: "clamp(1.6rem, 4vh, 3rem)",
            alignItems: "center",
            gap: 9,
            whiteSpace: "nowrap",
          }}
        >
          {CS_SECTIONS.map((id, i) => (
            <Fragment key={id}>
              <Link
                href={sectionHref(id)}
                scroll={false}
                onClick={(e) => {
                  e.stopPropagation();
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab
                  e.preventDefault();
                  onGo(id);
                }}
                className={`${spill("pill", i)} px-5 py-1.5 rounded-full font-semibold tracking-wide transition-transform duration-200 hover:-translate-y-px`}
                style={{ fontSize: "15px" }}
              >
                <span>{sectionLabel(id)}</span>
              </Link>
              {i < CS_SECTIONS.length - 1 && (
                <span
                  style={{
                    color: dotColor,
                    fontSize: "9px",
                    lineHeight: 1,
                    userSelect: "none",
                  }}
                >
                  ·
                </span>
              )}
            </Fragment>
          ))}
        </div>
        <a
          href={LINKS.email}
          onClick={(e) => e.stopPropagation()}
          className="sheet-text mt-5 lg:mt-4 px-3 py-2 underline underline-offset-4 decoration-1"
          style={{ color: "var(--ink)", fontFamily: "var(--font-elevated)", fontSize: 15, fontWeight: 500 }}
        >
          Email
        </a>
      </div>
    </motion.div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function HomeClient({ prints, chapters, covers }: { prints: MiniPrint[]; chapters: { id: string; title: string }[]; covers: string[] }) {
  const [hovered, setHovered] = useState<"left" | "right" | null>(null);
  const isMobile = !!useIsMobile();
  const isDark = useIsDark();
  const router = useRouter();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  // Choosing a side expands it to fill the screen first, then navigates. The CS
  // half is already drawn on the dot paper the CS pages use, so its handoff has
  // no seam at all; the photography half fills with its own darkroom first.
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const go = (side: "left" | "right", section?: string) => {
    if (leaving) return;
    setLeaving(side);
    // A photography chapter link goes straight into that chapter
    const href = side === "left" ? (section ? `/photography/${section}` : "/photography") : section ? sectionHref(section as CsSection) : "/cs";
    window.setTimeout(() => router.push(href), 420);
  };
  const flexFor = (side: "left" | "right") => {
    if (leaving) return leaving === side ? 1 : 0.0001;
    if (isMobile || !hovered) return 1;
    return hovered === side ? 1.6 : 0.5;
  };
  const panelTransition = leaving
    ? { duration: 0.42, ease: [0.65, 0, 0.35, 1] as const }
    : { duration: 0.75, ease: [0.22, 1, 0.36, 1] as const };

  const inactiveDim = "brightness(0.62)";
  const dividerRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef<"left" | "right" | null>(null);

  return (
    // Laid out in CSS alone (stacked on a phone, side by side from there up), so
    // the page is right from its first paint, before any script measures it
    <div
      className="home-split flex-col md:flex-row"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 0,
        display: "flex",
      }}
      onMouseMove={(e) => {
        if (isMobile) return;
        const dividerEl = dividerRef.current;
        if (!dividerEl) return;
        const dividerRect = dividerEl.getBoundingClientRect();
        const side: "left" | "right" = e.clientX < dividerRect.left ? "left" : "right";
        if (side !== hoveredRef.current) {
          hoveredRef.current = side;
          setHovered(side);
        }
      }}
      onMouseLeave={() => {
        hoveredRef.current = null;
        setHovered(null);
      }}
    >
      {/* Photography */}
      <motion.div
        animate={{
          flex: flexFor("left"),
          filter: hovered === "right" && !leaving ? inactiveDim : "brightness(1)",
        }}
        transition={panelTransition}
        style={{
          flex: 1, // from the first paint: animate only arrives with the scripts
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
          cursor: "pointer",
        }}
        onClick={() => go("left")}
      >
        <PhotoSide
          active={hovered === "left"}
          isDark={isDark}
          isMobile={isMobile}
          prints={prints}
          chapters={chapters}
          covers={covers}
          onGo={(chapter) => go("left", chapter)}
        />
      </motion.div>

      <motion.div animate={{ opacity: leaving ? 0 : 1 }} transition={{ duration: 0.2 }} className="flex w-full md:w-auto">
        <AnimatedDivider hovered={hovered} dividerRef={dividerRef} />
      </motion.div>

      {/* CS */}
      <motion.div
        animate={{
          flex: flexFor("right"),
          filter: hovered === "left" && !leaving ? inactiveDim : "brightness(1)",
        }}
        transition={panelTransition}
        style={{
          flex: 1, // from the first paint: animate only arrives with the scripts
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
          cursor: "pointer",
        }}
        onClick={() => go("right")}
      >
        <CSSide
          active={hovered === "right"}
          isDark={isDark}
          onGo={(section) => go("right", section)}
        />
      </motion.div>
    </div>
  );
}
