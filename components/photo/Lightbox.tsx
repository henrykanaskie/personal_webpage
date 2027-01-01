"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import type { PhotoEntry } from "@/app/photography/data";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { shutter } from "./feedback";
import FadeImage from "./FadeImage";
import {
  MONO,
  EASE_OUT,
  GRID_SIZES,
  aspect,
  cameraName,
  lensName,
  formatAperture,
  formatFocal,
  formatShutter,
  phoneSrc,
  pad2,
  photoTheme,
  rgbTriplet,
  signalLightbox,
} from "./utils";

export interface LightboxItem {
  photo: PhotoEntry;
  sectionId: string;
  sectionTitle: string;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const LOUPE_SIZE = 220;
const PANEL_W = 320;
const STRIP_H = 92;
const SHEET_VH = 0.44;

/** The details go beside the photo on a computer, and on a phone held sideways; otherwise below it. */
const detailsBeside = () => window.innerWidth >= 1024 || (window.innerWidth >= 640 && window.innerHeight < 560);

function fitBox(ratio: number, panelOpen: boolean): Box {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const desktop = vw >= 1024;
  const beside = detailsBeside();
  const panel = beside && panelOpen ? PANEL_W : 0;
  const margin = desktop ? 84 : 12;
  const top = desktop ? 40 : 64;
  const availW = vw - panel - margin * 2;
  // On phones the info sheet slides up from the bottom, so the photo moves up to sit above it
  // (on a very small one it covers the photo instead of squeezing it away)
  const sheet = !beside && panelOpen && vh >= 560 ? Math.round(vh * SHEET_VH) : 0;
  const availH = vh - top - STRIP_H - (desktop ? 12 : 8) - sheet;
  let width = availW;
  let height = width / ratio;
  if (height > availH) {
    height = availH;
    width = height * ratio;
  }
  return {
    left: margin + (availW - width) / 2,
    top: top + (availH - height) / 2,
    width,
    height,
  };
}

function toBox(r: DOMRect): Box {
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

/**
 * Full-screen viewer. Opens by morphing out of the clicked thumbnail, lights the
 * room with the photo's own colours, and exposes the build-time analysis:
 * camera settings and palette. Click the image for a magnifying loupe.
 */
export default function Lightbox({
  items,
  index,
  origin,
  isDark,
  onIndex,
  onClose: close,
  next,
}: {
  items: LightboxItem[];
  index: number;
  origin: DOMRect | null;
  isDark: boolean;
  onIndex: (i: number) => void;
  onClose: () => void;
  /** Where the last photo leads. */
  next?: { id: string; title: string } | null;
}) {
  const t = photoTheme(isDark);
  const pathname = usePathname();
  const item = items[index];
  const { photo } = item;
  const ratio = aspect(photo);
  const inChapter = items.filter((i) => i.sectionId === item.sectionId);
  const first = items.indexOf(inChapter[0]);

  // Photo details are opt-in: the photo gets the whole stage until the visitor asks for info
  const [panelOpen, setPanelOpen] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [loupe, setLoupe] = useState(false);
  const [zoom, setZoom] = useState(2.6);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [direction, setDirection] = useState(0);
  const [isDesktop, setIsDesktop] = useState(true);
  const [beside, setBeside] = useState(true);
  const short = beside && !isDesktop;
  // Decided once: turning the phone shouldn't fetch the photo again
  const [viewSrc] = useState(() => (Math.min(window.innerWidth, window.innerHeight) < 600 ? phoneSrc : (src: string) => src));
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);
  const stripRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // The back button closes the photo, not the page: opening it adds a step to
  // the history, and every way of closing it takes that step back.
  const closing = useRef(false);
  const closeRef = useRef(close);
  closeRef.current = close;
  const onClose = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    window.history.back();
  }, []);
  useEffect(() => {
    const here = window.location.href;
    if (!window.history.state?.photoOpen) window.history.pushState({ ...window.history.state, photoOpen: true }, "", here);
    const onPop = () => closeRef.current();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Start at the thumbnail's rect so the first animation grows out of it
  const initialBox = useRef<Box | null>(origin ? toBox(origin) : null);

  useLayoutEffect(() => {
    const update = () => {
      setIsDesktop(window.innerWidth >= 1024);
      setBeside(detailsBeside());
      setBox(fitBox(ratio, panelOpen));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [ratio, panelOpen]);

  // Shutter click on open and on every frame change (silent unless the visitor opted in)
  useEffect(() => {
    shutter();
  }, [index]);

  const go = useCallback(
    (delta: number) => {
      const next = index + delta;
      if (next < 0 || next >= items.length) return;
      setDirection(delta);
      setLoupe(false);
      onIndex(next);
    },
    [index, items.length, onIndex],
  );

  useEffect(() => {
    // On <html>, not <body>: with a clip of its own in globals.css, <html> is what scrolls
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    signalLightbox(true);
    return () => {
      root.style.overflow = before;
      signalLightbox(false);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "i" || e.key === "I") setPanelOpen((p) => !p);
      else if (e.key === "z" || e.key === "Z") setLoupe((l) => !l);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  // Keep the active thumbnail centred in the strip
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.children[index] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    strip.scrollTo({ left: thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2, behavior: "smooth" });
  }, [index]);

  const copy = (hex: string) => {
    const say = () => {
      setCopied(hex);
      setTimeout(() => setCopied((c) => (c === hex ? null : c)), 1200);
    };
    navigator.clipboard?.writeText(hex).then(say, () => {}); // nothing said if the browser refused
  };

  const glow = rgbTriplet(photo.palette[1] ?? photo.color);
  const glow2 = rgbTriplet(photo.palette[0] ?? photo.color);
  const exif = photo.exif;
  const stats: [string, string | undefined][] = [
    ["Focal", formatFocal(exif.focal)],
    ["Aperture", formatAperture(exif.aperture)],
    ["Shutter", formatShutter(exif)],
    ["ISO", exif.iso ? String(exif.iso) : undefined],
  ];

  const chapterName: React.CSSProperties = { color: t.ink, textDecoration: "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 };
  const roundBtn: React.CSSProperties = {
    width: 44,
    height: 44,
    borderRadius: 999,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: `1px solid ${t.rule}`,
    background: t.glass,
    backdropFilter: "blur(14px) saturate(1.4)",
    WebkitBackdropFilter: "blur(14px) saturate(1.4)",
    color: t.ink,
    cursor: "pointer",
  };

  return (
    <motion.div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      data-lightbox
      aria-modal="true"
      aria-label={`${item.sectionTitle} photo ${index - first + 1} of ${inChapter.length}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 0.4 }}
      style={{ position: "fixed", inset: 0, zIndex: 70, overflow: "hidden", outline: "none", touchAction: "none" }}
      onClick={onClose}
      onTouchStart={(e) => {
        // Gestures that begin on the filmstrip or the info sheet scroll those, not the viewer
        if ((e.target as Element).closest("[data-own-gestures]")) {
          touchStart.current = null;
          return;
        }
        touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const s = touchStart.current;
        touchStart.current = null;
        if (!s) return;
        const dx = e.changedTouches[0].clientX - s.x;
        const dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        else if (dy > 90) onClose();
      }}
    >
      {/* Room light: the photo's own colours bleed into the backdrop */}
      <div style={{ position: "absolute", inset: 0, background: isDark ? "rgba(4,4,7,0.94)" : "rgba(246,242,236,0.95)" }} />
      <AnimatePresence initial={false}>
        <motion.div
          key={photo.src}
          initial={{ opacity: 0 }}
          animate={{ opacity: isDark ? 0.26 : 0.4 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
          aria-hidden
          style={{
            position: "absolute",
            inset: "-10%",
            backgroundImage: photo.blur ? `url(${photo.blur})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "blur(70px) saturate(1.6)",
          }}
        />
      </AnimatePresence>
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(60% 50% at 40% 45%, rgba(${glow},${isDark ? 0.16 : 0.1}), transparent 70%), radial-gradient(40% 40% at 80% 90%, rgba(${glow2},${isDark ? 0.1 : 0.08}), transparent 70%), radial-gradient(120% 90% at 50% 50%, transparent 55%, ${isDark ? "rgba(0,0,0,0.65)" : "rgba(120,100,90,0.18)"} 100%)`,
          transition: "background 0.8s ease",
        }}
      />

      {/* The print */}
      {box && (
        <motion.div
          initial={initialBox.current ? { ...initialBox.current } : { ...box, opacity: 0, scale: 0.94 }}
          animate={{ ...box, opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 170, damping: 26, mass: 0.9 }}
          onClick={(e) => {
            e.stopPropagation();
            if (isDesktop) setLoupe((l) => !l);
          }}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setPointer({ x: e.clientX - r.left, y: e.clientY - r.top });
          }}
          onMouseLeave={() => setPointer(null)}
          onWheel={(e) => {
            if (!loupe) return;
            setZoom((z) => Math.min(6, Math.max(1.5, z - e.deltaY * 0.004)));
          }}
          style={{
            position: "absolute",
            cursor: isDesktop ? (loupe ? "none" : "zoom-in") : "default",
            boxShadow: isDark
              ? `0 40px 120px -20px rgba(${glow2},0.35), 0 0 0 1px rgba(255,255,255,0.06)`
              : `0 40px 100px -30px rgba(${glow2},0.45), 0 0 0 1px rgba(0,0,0,0.06)`,
            background: photo.color,
          }}
        >
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={photo.src}
              custom={direction}
              // Slide and fade only: animating a blur filter on a full-size photo repaints it every frame
              initial={{ opacity: 0, x: direction * 48, scale: 0.985 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction * -48, scale: 0.985 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              style={{ position: "absolute", inset: 0, overflow: "hidden" }}
            >
              {/* The grid's copy, already downloaded, until the full one is in */}
              <Image src={photo.src} alt="" fill sizes={GRID_SIZES} style={{ objectFit: "cover" }} />
              <FadeImage
                src={viewSrc(photo.src)}
                alt={photo.alt ?? `${item.sectionTitle} photograph ${index + 1}`}
                fill
                // The original file, not Next's optimizer: that re-encodes to WebP at quality 75
                // (90 isn't in Next 16's allowed qualities) and drops the colour profile, which
                // blocked up skies and shifted the colours. The originals are already capped at 2400px;
                // a phone gets a smaller copy made with the same care (app/photo-phone).
                unoptimized
                style={{ objectFit: "cover" }}
                priority
              />
            </motion.div>
          </AnimatePresence>

          {/* Magnifying loupe: samples the full-resolution original */}
          <AnimatePresence>
            {loupe && pointer && box && (
              <motion.div
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.2 }}
                style={{
                  position: "absolute",
                  left: pointer.x - LOUPE_SIZE / 2,
                  top: pointer.y - LOUPE_SIZE / 2,
                  width: LOUPE_SIZE,
                  height: LOUPE_SIZE,
                  borderRadius: "50%",
                  pointerEvents: "none",
                  backgroundImage: `url("${photo.src}")`,
                  backgroundRepeat: "no-repeat",
                  backgroundSize: `${box.width * zoom}px ${box.height * zoom}px`,
                  backgroundPosition: `${-(pointer.x * zoom - LOUPE_SIZE / 2)}px ${-(pointer.y * zoom - LOUPE_SIZE / 2)}px`,
                  boxShadow:
                    "0 0 0 1px rgba(255,255,255,0.5), 0 0 0 6px rgba(10,10,14,0.35), 0 18px 50px rgba(0,0,0,0.55), inset 0 0 30px rgba(0,0,0,0.35)",
                }}
              >
                <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ position: "absolute", inset: 0 }} aria-hidden>
                  <circle
                    cx="50"
                    cy="50"
                    r="48.5"
                    fill="none"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="0.4"
                    strokeDasharray="0.6 2.4"
                  />
                  <path d="M50 44v12M44 50h12" stroke="rgba(255,255,255,0.8)" strokeWidth="0.5" />
                </svg>
                <span
                  style={{
                    ...MONO,
                    position: "absolute",
                    bottom: 16,
                    left: "50%",
                    transform: "translateX(-50%)",
                    fontSize: 11,
                    color: "#fff",
                    textShadow: "0 1px 4px rgba(0,0,0,0.8)",
                  }}
                >
                  {zoom.toFixed(1)}×
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Warm the cache for the neighbours; unoptimized like the main image so the browser fetches the same file */}
      <div aria-hidden style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }}>
        {[index - 1, index + 1]
          .filter((i) => i >= 0 && i < items.length)
          .map((i) => (
            <Image
              key={items[i].photo.src}
              src={viewSrc(items[i].photo.src)}
              alt=""
              width={items[i].photo.width}
              height={items[i].photo.height}
              unoptimized
              loading="eager"
            />
          ))}
      </div>

      {/* Top bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "absolute",
          top: "max(12px, env(safe-area-inset-top))",
          left: 12,
          right: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            ...MONO,
            fontSize: 11,
            color: t.sub,
            display: "flex",
            gap: 12,
            alignItems: "center",
            pointerEvents: "auto",
            minWidth: 0,
            flex: "0 1 auto",
          }}
        >
          {/* on the chapter's own page it's only a name */}
          {pathname === `/photography/${item.sectionId}` ? (
            <span style={chapterName}>{item.sectionTitle}</span>
          ) : (
            <Link href={`/photography/${item.sectionId}`} style={chapterName}>
              {item.sectionTitle}
            </Link>
          )}
          <span style={{ width: 18, height: 1, background: t.rule, flexShrink: 0 }} />
          <span style={{ whiteSpace: "nowrap" }}>
            {/* counted within the chapter, whichever page it was opened from */}
            {pad2(index - first + 1)} / {pad2(inChapter.length)}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, pointerEvents: "auto", flexShrink: 0, marginLeft: 8 }}>
          <button
            type="button"
            aria-label="Toggle photo details"
            aria-pressed={panelOpen}
            onClick={() => setPanelOpen((p) => !p)}
            title={panelOpen ? "Hide photo info" : "Show photo info"}
            style={{
              ...roundBtn,
              width: 38,
              height: 38,
              background: panelOpen ? t.ink : t.glass,
              color: panelOpen ? t.bg : t.ink,
              transition: "background 0.25s ease, color 0.25s ease",
            }}
          >
            <span style={{ fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: 15 }}>i</span>
          </button>
          <button type="button" aria-label="Close photo" onClick={onClose} style={{ ...roundBtn, width: 38, height: 38 }}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </button>
        </div>
      </div>

      {/* Prev / next */}
      {isDesktop && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            disabled={index === 0}
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            style={{ ...roundBtn, position: "absolute", left: 20, top: "calc(50% - 46px)", opacity: index === 0 ? 0.25 : 1 }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.3" fill="none" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next photo"
            disabled={index === items.length - 1}
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            style={{
              ...roundBtn,
              position: "absolute",
              right: 20 + (panelOpen ? PANEL_W : 0),
              top: "calc(50% - 46px)",
              opacity: index === items.length - 1 ? 0.25 : 1,
              transition: "right 0.5s cubic-bezier(0.22,1,0.36,1)",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.3" fill="none" />
            </svg>
          </button>
        </>
      )}

      {/* Data panel: side sheet on desktop, bottom sheet on mobile */}
      <AnimatePresence>
        {panelOpen && (
          <motion.aside
            key="panel"
            data-own-gestures
            onClick={(e) => e.stopPropagation()}
            initial={beside ? { x: PANEL_W, opacity: 0 } : { y: 40, opacity: 0 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={beside ? { x: PANEL_W, opacity: 0 } : { y: 40, opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            style={{
              position: "absolute",
              ...(beside
                ? { top: 64, right: 12, bottom: STRIP_H + 12, width: PANEL_W - 24 }
                : { left: 10, right: 10, bottom: STRIP_H + 6, maxHeight: `${SHEET_VH * 100 - 1}vh`, overscrollBehavior: "contain" }),
              overflowY: "auto",
              padding: short ? "12px 14px" : "22px 20px",
              borderRadius: 18,
              border: `1px solid ${t.rule}`,
              background: t.glass,
              backdropFilter: "blur(24px) saturate(1.5)",
              WebkitBackdropFilter: "blur(24px) saturate(1.5)",
              boxShadow: isDark ? "inset 0 1px 0 rgba(255,255,255,0.06)" : "inset 0 1px 0 rgba(255,255,255,0.8)",
              color: t.ink,
              // Grid rather than flex: flex children would shrink to nothing inside the scrolling mobile sheet
              display: "grid",
              alignContent: "start",
              gridAutoRows: "max-content",
              gap: short ? 10 : 20,
            }}
          >
            {/* his words if there are any, or else what's in the frame; on a short screen the settings come first */}
            <p style={{ margin: 0, fontFamily: "var(--font-elevated)", fontSize: 16, lineHeight: 1.6, whiteSpace: "pre-line", order: short ? 1 : 0 }}>{photo.story ?? photo.alt}</p>

            <div>
              <div style={{ ...MONO, fontSize: 11, color: t.sub, marginBottom: 8 }}>Capture</div>
              <div style={{ fontFamily: "var(--font-elevated)", fontSize: 19, fontWeight: 400, letterSpacing: "0.01em" }}>
                {cameraName(exif) ?? "No camera details in this file"}
              </div>
              <div style={{ fontSize: 12, color: t.sub, marginTop: 4, lineHeight: 1.4 }}>{lensName(exif) ?? (exif.camera && !exif.focal ? "Lens not recorded" : "")}</div>
            </div>

            {/* Only what the file itself records */}
            {stats.some(([, v]) => v) && <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 1,
                background: t.rule,
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              {stats.filter(([, v]) => v).map(([label, value]) => (
                <div key={label} style={{ background: isDark ? "rgba(10,9,15,0.82)" : "rgba(252,250,246,0.9)", padding: short ? "5px 12px" : "12px 14px" }}>
                  <div style={{ ...MONO, fontSize: 11, color: t.sub }}>{label}</div>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={value}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.25 }}
                      style={{ fontFamily: "var(--font-elevated)", fontSize: short ? 16 : 20, marginTop: short ? 0 : 4, fontVariantNumeric: "tabular-nums" }}
                    >
                      {value}
                    </motion.div>
                  </AnimatePresence>
                </div>
              ))}
            </div>}

            {photo.palette.length > 0 && (
              <div>
                <div style={{ ...MONO, fontSize: 11, color: t.sub, marginBottom: 10 }}>Palette</div>
                <div style={{ display: "flex", gap: 6 }}>
                  {photo.palette.map((c, i) => (
                    <motion.button
                      type="button"
                      key={`${photo.src}-${c}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * i, duration: 0.4, ease: EASE_OUT }}
                      whileHover={{ y: -3 }}
                      onClick={() => copy(c)}
                      title={`Copy ${c}`}
                      aria-label={`Copy colour ${c}`}
                      style={{
                        flex: 1,
                        height: 44,
                        borderRadius: 8,
                        background: c,
                        border: `1px solid ${t.rule}`,
                        cursor: "pointer",
                        position: "relative",
                      }}
                    />
                  ))}
                </div>
                <div style={{ ...MONO, fontSize: 11, color: t.sub, marginTop: 8, height: 12 }}>
                  {copied ? `Copied ${copied}` : "Click a swatch to copy"}
                </div>
              </div>
            )}

            <div style={{ ...MONO, fontSize: 11, color: t.sub, display: "flex", justifyContent: "space-between", marginTop: "auto" }}>
              {/* the month only: a camera left on home time can be a day out */}
              <span>{exif.date ? new Date(`${exif.date.slice(0, 7)}-15`).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : ""}</span>
              <span>
                {photo.width} × {photo.height}
              </span>
            </div>
            {isDesktop && (
              <div style={{ ...MONO, fontSize: 11, color: t.sub, lineHeight: 1.9 }}>← → browse · Z loupe · I info · Esc close</div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* The chapter's last photo leads on to the next chapter */}
      {next && index === items.length - 1 && !(panelOpen && (!beside || short)) && (
        <Link
          href={`/photography/${next.id}`}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            right: beside && panelOpen ? PANEL_W + 8 : 20,
            bottom: STRIP_H + 12,
            padding: "12px 18px",
            borderRadius: 999,
            fontSize: 15,
            color: t.bg,
            background: t.ink,
            textDecoration: "none",
          }}
        >
          Next chapter: {next.title} →
        </Link>
      )}

      {/* Filmstrip */}
      <div
        data-own-gestures
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: STRIP_H,
          paddingBottom: "env(safe-area-inset-bottom)",
          display: "flex",
          alignItems: "center",
          maskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
          WebkitMaskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
        }}
      >
        <div
          ref={stripRef}
          style={{ display: "flex", gap: 6, overflowX: "auto", padding: "0 50vw", alignItems: "center", height: "100%", width: "100%" }}
        >
          {items.map((it, i) => {
            const active = i === index;
            const h = active ? 58 : 44;
            return (
              <button
                type="button"
                key={it.photo.src}
                aria-label={`Show photo ${i + 1}`}
                aria-current={active}
                onClick={() => {
                  setDirection(i > index ? 1 : -1);
                  setLoupe(false);
                  onIndex(i);
                }}
                style={{
                  flexShrink: 0,
                  position: "relative",
                  height: h,
                  width: Math.round(h * aspect(it.photo)),
                  padding: 0,
                  border: "none",
                  borderRadius: 3,
                  overflow: "hidden",
                  cursor: "pointer",
                  opacity: active ? 1 : 0.45,
                  outline: active ? `1px solid ${t.ink}` : "none",
                  outlineOffset: 3,
                  transition: "all 0.45s cubic-bezier(0.22,1,0.36,1)",
                  background: it.photo.color,
                }}
              >
                <Image src={it.photo.src} alt="" fill sizes="100px" style={{ objectFit: "cover" }} />
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
