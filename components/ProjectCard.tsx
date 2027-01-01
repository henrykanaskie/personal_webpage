"use client";

import { useRef, useCallback, useState, useEffect, memo } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { useInViewFromBelow } from "@/hooks/useInViewFromBelow";
import { useDrawOnView } from "@/hooks/useDrawOnView";
import LiquidText from "./LiquidText";
import AnimatedSvg from "./AnimatedSvg";
import StackTags from "./StackTags";
import type { Project } from "@/lib/projects";
import {
  VaporCloud,
  BubbleLayer,
  DismissHint,
  BUBBLE_FROST,
  bubbleMotion,
  isTap,
  useBubblePop,
  useInfoBubble,
  type VaporOrigin,
} from "./InfoBubble";
import { useGlassLens, LiquidBud, useBud } from "@/lib/liquid";
import { GlassCard } from "@/lib/glass";
import { rise, settle, leave } from "@/lib/motion";
import { spill, spillSeed } from "@/lib/spill";

// ─── Dynamic bubble-mobile detection ───
// Switches to below-card layout when there isn't enough room on either side
// of the row for a side bubble (BUBBLE_WIDTH + gapFromCard 80).
//
// Uses offsetWidth (transform-agnostic) so it's never fooled by the card's
// entry animation.

const BUBBLE_WIDTH = 280;
const BUBBLE_EXTENSION = BUBBLE_WIDTH + 80; // and the gap from the card
const SECTION_PADDING_RATIO = 0.05; // matches md:px-[5%]
const ROW_GAP = 64; // matches md:gap-16

function useBubbleMobile(boxRef: React.RefObject<HTMLDivElement | null>, numCardsInRow: number): boolean | null {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const check = () => {
      const W = window.innerWidth;
      if (W < 768) {
        setIsMobile(true);
        return;
      }

      const cardWidth = boxRef.current?.offsetWidth ?? 0;
      if (cardWidth === 0) return;

      // How much space is left on each side of the row.
      const rowWidth = numCardsInRow * cardWidth + (numCardsInRow - 1) * ROW_GAP;
      const sectionPadding = SECTION_PADDING_RATIO * W;
      const availableWidth = W - 2 * sectionPadding;
      const spaceOnSide = (availableWidth - rowWidth) / 2 + sectionPadding;

      setIsMobile(spaceOnSide < BUBBLE_EXTENSION);
    };

    const ro = new ResizeObserver(check);
    if (boxRef.current) ro.observe(boxRef.current);
    window.addEventListener("resize", check);
    check();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", check);
    };
  }, [boxRef, numCardsInRow]);

  return isMobile;
}

// ─── Shared bubble shell ───

const BubbleShell = memo(function BubbleShell({
  side,
  isMobile,
  onPop,
  popRequested,
  parentInView,
  desktopYOffset = 0,
  mobileYOffset = 0,
  onHeightChange,
  children,
}: {
  side: "left" | "right";
  isMobile: boolean | null;
  onPop: (origin: VaporOrigin) => void;
  popRequested?: boolean;
  parentInView?: boolean;
  desktopYOffset?: number;
  mobileYOffset?: number;
  onHeightChange?: (height: number) => void;
  children: React.ReactNode;
}) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const lens = useGlassLens(bubbleRef, { radius: 40, frost: BUBBLE_FROST });
  const isInView = useInView(bubbleRef, { once: false, amount: 0.4 });
  // Invisible at its resting spot until LiquidBud flies it there from the
  // card's side; then shown while it (or its card) is in view.
  const bud = useBud(isInView || !!parentInView);
  const showBelow = isMobile;

  useEffect(() => {
    if (!onHeightChange || !bubbleRef.current) return;
    const el = bubbleRef.current;
    const ro = new ResizeObserver(() => onHeightChange(el.offsetHeight));
    ro.observe(el);
    onHeightChange(el.offsetHeight);
    return () => ro.disconnect();
  }, [onHeightChange]);

  const isRight = side === "right";
  const [isPressed, setIsPressed] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const { isPopping, pop } = useBubblePop(bubbleRef, onPop, popRequested);
  const motionProps = bubbleMotion(isPopping || isPressed, isPopping);

  const rest = showBelow
    ? { top: "100%", x: "-50%", y: `${16 + mobileYOffset}px` }
    : {
        top: "50%",
        y: `calc(-50% + ${desktopYOffset}px)`,
        x: isRight ? "calc(100% + 80px)" : "calc(-100% - 80px)",
      };

  return (
    <>
      {lens.filter}
      <LiquidBud bubbleRef={bubbleRef} bubbleRadius={40} glass={bud.glass} content={bud.content} onDone={bud.onDone} />
      <motion.div
        ref={bubbleRef}
        style={{
          position: "absolute",
          ...(showBelow ? { left: "50%" } : isRight ? { right: 0 } : { left: 0 }),
          width: showBelow ? "min(340px, 88vw)" : BUBBLE_WIDTH,
          padding: "18px 22px",
          borderRadius: "40px",
          cursor: "pointer",
          pointerEvents: "auto",
          transformOrigin: showBelow ? "center top" : isRight ? "left center" : "right center",
          zIndex: 30,
          opacity: bud.glass,
          ...lens.style,
        }}
        className="glass-bubble"
        onClick={pop}
        onMouseDown={() => setIsPressed(true)}
        onMouseUp={() => setIsPressed(false)}
        onMouseLeave={() => setIsPressed(false)}
        onTouchStart={(e) => {
          setIsPressed(true);
          const t = e.touches[0];
          touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          setIsPressed(false);
          if (!touchStartRef.current) return;
          const start = touchStartRef.current;
          touchStartRef.current = null;
          if ((e.target as Element).closest("a")) return;
          if (isTap(start, e.changedTouches[0])) pop();
        }}
        initial={rest}
        animate={{ ...rest, ...motionProps.scale }}
        transition={motionProps.transition}
        exit={motionProps.exit}
        whileHover={motionProps.whileHover}
      >
        <motion.div style={{ opacity: bud.content }}>{children}</motion.div>
      </motion.div>
    </>
  );
});

// ─── Bubble contents ───

function BubbleHeading({ label }: { label: string }) {
  return (
    <>
      <span className="relative inline-block">
        <span
          style={{
            color: "var(--ink-2)",
            fontSize: 12,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
          }}
        >
          {label}
        </span>
      </span>
      <div className="bg-black/[0.12] dark:bg-white/[0.15]" style={{ height: 1, margin: "8px 0" }} />
    </>
  );
}

const DISMISS_STYLE: React.CSSProperties = { margin: "8px 0 0", fontSize: 12, pointerEvents: "none" };

const DescriptionBubbleContent = memo(function DescriptionBubbleContent({
  project,
}: {
  project: Project;
}) {
  return (
    <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
      <BubbleHeading label="About" />
      {[project.about, !project.repo && "The code is private."].filter(Boolean).map((text, i) => (
        <p
          key={i}
          className="font-[family-name:var(--font-elevated)]"
          style={{
            margin: i ? "8px 0 0" : 0,
            fontSize: 14.5,
            lineHeight: 1.55,
            textAlign: "left",
            color: "var(--body-ink)",
          }}
        >
          {text}
        </p>
      ))}
      <DismissHint style={DISMISS_STYLE} />
    </div>
  );
});

function BubbleLink({ url, label, about }: { url: string; label: string; about: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}: ${about}`}
      onClick={(e) => e.stopPropagation()}
      style={{ pointerEvents: "auto", fontSize: 14, fontWeight: 600 }}
      className={`${spill("short", spillSeed(label))} rounded-full px-4 py-2 transition-transform duration-200 hover:-translate-y-px`}
    >
      <span className="relative z-10">{label}</span>
    </a>
  );
}

const LinksBubbleContent = memo(function LinksBubbleContent({
  project,
}: {
  project: Project;
}) {
  return (
    <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
      <BubbleHeading label="Links" />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          marginTop: 14,
          pointerEvents: "auto",
        }}
      >
        {project.repo && <BubbleLink url={project.repo} label="GitHub" about={project.title} />}
        {project.site && <BubbleLink url={project.site} label="Live Site" about={project.title} />}
      </div>
      <DismissHint style={DISMISS_STYLE} />
    </div>
  );
});

// ─── Project Card ───

const BUBBLE_STACK_OFFSET = 125; // px each bubble shifts from centre when both are open
const BUBBLE_STACK_GAP = 12; // px between the two stacked mobile bubbles
const FALLBACK_STACK_OFFSET = 320; // used until the first bubble has been measured
const BUBBLE_TOP_GAP = 16;
const BUBBLE_BOTTOM_GAP = 20;

const toggleClass =
  "group px-4 py-2 rounded-full text-[13px] font-semibold cursor-pointer transition-transform duration-200 hover:-translate-y-px";

/** One project: what it is at a glance, more in its About bubble, and where to find it. */
export default function ProjectCard({
  project,
  bubbleSide = "right",
  numCardsInRow = 2,
  onDemo,
}: {
  project: Project;
  bubbleSide?: "left" | "right";
  numCardsInRow?: number;
  /** Opens the project's demo, if it has one. */
  onDemo?: () => void;
}) {
  const { title, drawing } = project;
  const boxRef = useRef<HTMLDivElement>(null);
  const isMobile = useBubbleMobile(boxRef, numCardsInRow);
  const isInView = useInViewFromBelow(boxRef, isMobile ? 0.2 : 0.15);
  const { drawn, onViewportEnter, onViewportLeave } = useDrawOnView();

  const seed = spillSeed(title);

  const about = useInfoBubble(false);
  const linksBubble = useInfoBubble(false);

  // Track which bubble opened first so the second one pushes the first down
  const firstOpenedRef = useRef<"about" | "links" | null>(null);
  useEffect(() => {
    if (!about.isBubbleOpen && !linksBubble.isBubbleOpen) firstOpenedRef.current = null;
    else if (about.isBubbleOpen && !linksBubble.isBubbleOpen) firstOpenedRef.current = "about";
    else if (linksBubble.isBubbleOpen && !about.isBubbleOpen) firstOpenedRef.current = "links";
  }, [about.isBubbleOpen, linksBubble.isBubbleOpen]);

  const linksToggle = useRef<HTMLButtonElement>(null);
  const anyBubbleOpen = about.isBubbleOpen || linksBubble.isBubbleOpen;
  // Escape puts them away (a pop-up over the page takes Escape first)
  const { requestPop: popAbout, isBubbleOpen: aboutOpen } = about;
  const { requestPop: popLinks, isBubbleOpen: linksOpen } = linksBubble;
  useEffect(() => {
    if (!aboutOpen && !linksOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector('[role="dialog"]')) return;
      if (aboutOpen) popAbout();
      if (linksOpen) popLinks();
      // the link that had focus goes with its bubble
      if (linksOpen && boxRef.current?.contains(document.activeElement) && document.activeElement?.tagName === "A") linksToggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aboutOpen, linksOpen, popAbout, popLinks]);
  const bothBubblesOpen = about.isBubbleOpen && linksBubble.isBubbleOpen;

  // Desktop: when both are open the first-opened shifts down and the newer one up
  const aboutShift = !bothBubblesOpen ? 0 : firstOpenedRef.current === "about" ? BUBBLE_STACK_OFFSET : -BUBBLE_STACK_OFFSET;

  // Measure bubble heights so both the stacked layout and the spacer follow
  // the real content instead of a fixed guess that longer copy overflows.
  const [aboutHeight, setAboutHeight] = useState(0);
  const [linksHeight, setLinksHeight] = useState(0);
  const onAboutHeight = useCallback((h: number) => setAboutHeight(h), []);
  const onLinksHeight = useCallback((h: number) => setLinksHeight(h), []);

  // Mobile: the bubbles stack below the card, About on top
  const stackedOffset = aboutHeight ? aboutHeight + BUBBLE_STACK_GAP : FALLBACK_STACK_OFFSET;
  const spacerHeight = (() => {
    if (!isMobile || !anyBubbleOpen) return 0;
    if (bothBubblesOpen) return stackedOffset + BUBBLE_TOP_GAP + linksHeight + BUBBLE_BOTTOM_GAP;
    return BUBBLE_TOP_GAP + (about.isBubbleOpen ? aboutHeight : linksHeight) + BUBBLE_BOTTOM_GAP;
  })();

  // Bubbles below this card make its row taller; the card beside it keeps the
  // height it had instead of stretching to match, with a gap above its buttons.
  const makingRoom = spacerHeight > 0;
  useEffect(() => {
    const column = boxRef.current?.parentElement;
    if (!makingRoom || !column?.parentElement) return;
    const held = Array.from(column.parentElement.children)
      .filter((c): c is HTMLElement => c !== column)
      .map((c) => ({ c, box: c.querySelector<HTMLElement>("[data-card]") }));
    for (const { c, box } of held) {
      if (box) box.style.minHeight = `${box.offsetHeight}px`;
      c.style.alignSelf = "start";
    }
    // and if they open below the screen, the page moves up to them
    const scroll = window.setTimeout(() => {
      const r = column.getBoundingClientRect();
      const by = Math.min(r.bottom + 16 - window.innerHeight, r.top - 90);
      if (by > 0) window.scrollBy({ top: by, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }, 800);
    return () => {
      window.clearTimeout(scroll);
      for (const { c, box } of held) {
        if (box) box.style.minHeight = "";
        c.style.alignSelf = "";
      }
    };
  }, [makingRoom]);

  return (
    <div id={project.id} className="flex flex-col items-center w-full md:w-auto scroll-mt-[50px] md:scroll-mt-[90px]">
      {about.vaporOrigin && <VaporCloud origin={about.vaporOrigin} onComplete={about.handleVaporDone} />}
      {linksBubble.vaporOrigin && <VaporCloud origin={linksBubble.vaporOrigin} onComplete={linksBubble.handleVaporDone} />}

      <motion.div
        ref={boxRef}
        data-card
        initial={rise.hidden}
        animate={isInView ? rise.shown : rise.hidden}
        exit={leave}
        onViewportEnter={onViewportEnter}
        onViewportLeave={onViewportLeave}
        // the right-hand card of a pair arrives a beat after the left
        transition={{ ...settle, delay: !isMobile && bubbleSide === "right" ? 0.08 : 0 }}
        style={{
          position: "relative",
          zIndex: anyBubbleOpen ? 10 : "auto",
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          willChange: "transform",
        }}
        className="w-[calc(100%-2rem)] mx-auto md:mx-0 md:w-[min(420px,calc((90vw-4rem)/2))] lg:w-[min(460px,calc((90vw-4rem)/2))] min-h-[280px] md:min-h-[320px]"
      >
        {/* Its drawing, centred a little up and out from the card's outer corner so it clears the title */}
        <div
          aria-hidden
          data-furniture
          className="hidden min-[1180px]:block"
          style={{
            position: "absolute",
            top: -28,
            [bubbleSide]: "clamp(-76px, (1090px - 100vw) / 5, -20px)",
            transformOrigin: `top ${bubbleSide}`,
            pointerEvents: "none",
            zIndex: 0,
          }}
        >
          <AnimatedSvg drawing={drawing} size={project.drawingSize ?? 62} drawn={drawn} duration={4} />
        </div>

        <GlassCard className="p-5 md:p-8 flex flex-col" contentClassName="flex grow flex-col" style={{ flex: 1 }}>
          {/* two lines of room from tablets up, so pictures side by side line up */}
          <h3
            className="md:flex md:min-h-[2lh] md:items-center md:justify-center"
            style={{
              marginTop: 0,
              marginBottom: "4px",
              fontSize: "clamp(1.25rem, 2vw, 1.625rem)",
              fontWeight: 700,
              textAlign: "center",
              textWrap: "balance",
            }}
          >
            <span className="relative inline-block">
              <LiquidText text={title} />
            </span>
          </h3>

          <div className="flex justify-center mb-3">
            <StackTags stack={project.stack} />
          </div>

          <Thumbnail project={project} />

          {project.context && (
            <p className="m-0 mb-1" style={{ fontSize: 13.5, fontWeight: 600, textAlign: "center", textWrap: "balance", color: "var(--ink-2)" }}>
              {project.context}
            </p>
          )}
          <p
            className="m-0 font-[family-name:var(--font-elevated)]"
            style={{ fontSize: 15.5, lineHeight: 1.5, textAlign: "center", textWrap: "pretty", color: "var(--body-ink)" }}
          >
            {project.line}
          </p>

          {/* Bubble toggles */}
          <div className="mt-auto pt-5 mb-1 flex flex-wrap justify-center gap-x-8 gap-y-3">
            <button aria-label={`${about.isBubbleOpen ? "Close: " : ""}About ${title}`} aria-expanded={about.isBubbleOpen} onClick={about.isBubbleOpen ? about.requestPop : about.openBubble} className={`${spill("short", seed)} ${toggleClass}`}>
              <span className="relative z-10">{about.isBubbleOpen ? "Close" : "About"}</span>
            </button>
            {/* one place to go: straight there */}
            {project.repo && !project.site && (
              <a href={project.repo} target="_blank" rel="noopener noreferrer" aria-label={`GitHub: ${title}`} className={`${spill("short", seed + 1)} ${toggleClass}`}>
                <span className="relative z-10">GitHub</span>
              </a>
            )}
            {project.site && (
              <button ref={linksToggle} aria-label={`${linksBubble.isBubbleOpen ? "Close: " : ""}Links for ${title}`} aria-expanded={linksBubble.isBubbleOpen} onClick={linksBubble.isBubbleOpen ? linksBubble.requestPop : linksBubble.openBubble} className={`${spill("short", seed + 1)} ${toggleClass}`}>
                <span className="relative z-10">{linksBubble.isBubbleOpen ? "Close" : "Links"}</span>
              </button>
            )}
            {project.demo && (
              <button onClick={onDemo} aria-haspopup="dialog" className={`${spill("short", seed + 2)} ${toggleClass}`}>
                <span className="relative z-10">Try it</span>
              </button>
            )}
          </div>
        </GlassCard>

        <BubbleLayer>
          <AnimatePresence>
            {about.isBubbleOpen && (
              <BubbleShell
                key="about"
                side={bubbleSide}
                isMobile={isMobile}
                onPop={about.handlePop}
                popRequested={about.popRequested}
                parentInView={isInView}
                desktopYOffset={aboutShift}
                onHeightChange={onAboutHeight}
              >
                <DescriptionBubbleContent project={project} />
              </BubbleShell>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {linksBubble.isBubbleOpen && (
              <BubbleShell
                key="links"
                side={bubbleSide}
                isMobile={isMobile}
                onPop={linksBubble.handlePop}
                popRequested={linksBubble.popRequested}
                parentInView={isInView}
                desktopYOffset={-aboutShift}
                mobileYOffset={bothBubblesOpen ? stackedOffset : 0}
                onHeightChange={onLinksHeight}
              >
                <LinksBubbleContent project={project} />
              </BubbleShell>
            )}
          </AnimatePresence>
        </BubbleLayer>
      </motion.div>

      {/* Spacer reserving room for the below-card bubbles: height driven by
          actual bubble measurements. It lives inside this column (rather than
          beside the card as a row-level flex item) so that on a multi-row grid
          it pushes the following row down instead of only growing the row. */}
      <motion.div
        className="w-full"
        animate={{ height: spacerHeight }}
        transition={{ duration: 0.75, ease: [0.25, 1, 0.5, 1] }}
        style={{ overflow: "hidden" }}
      />
    </div>
  );
}

// The picture sits behind the same glass as the card, so it reads as embedded
// rather than pasted on. Static, no hover state.
function Thumbnail({ project }: { project: Project }) {
  return (
    <div
      className="relative shrink-0 bg-black/[0.03] dark:bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(20,30,60,0.10)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]"
      style={{
        borderRadius: 12,
        overflow: "hidden",
        width: "100%",
        aspectRatio: "16 / 9",
        marginBottom: 14,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={project.picture}
        alt={project.pictureAlt}
        loading="lazy"
        decoding="async"
        width={1600}
        height={900}
        className="h-full w-full object-cover block saturate-[0.82] contrast-[1.02]"
      />
      {/* specular sheen, matching the glass surfaces around it */}
      <span
        aria-hidden
        className="picture-sheen pointer-events-none absolute inset-0 opacity-70 bg-[linear-gradient(180deg,rgba(255,255,255,0.28)_0%,rgba(255,255,255,0)_42%,rgba(20,30,60,0.10)_100%)] dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.10)_0%,rgba(255,255,255,0)_38%,rgba(6,8,14,0.22)_100%)]"
      />
      {project.pictureNote && (
        <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-[12px] leading-[1.5] text-white">{project.pictureNote}</span>
      )}
    </div>
  );
}
