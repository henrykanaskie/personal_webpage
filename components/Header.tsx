"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { PhotographyFilmStripNav } from "./PhotographyFilmStripNav";
import FeedbackToggle from "./photo/FeedbackToggle";
import { photoTheme } from "./photo/utils";
import { runThemeTransition, warmTheme } from "@/lib/themeTransition";
import { whenIdle } from "@/lib/idle";
import { photo } from "@/lib/tokens";
import { rememberTheme, startsDark } from "@/lib/theme";
import { LINKS, CS_SECTIONS, sectionHref, sectionLabel, type CsSection } from "@/lib/site";
import { goToCsSection } from "@/lib/csAddress";
import { spill } from "@/lib/spill";

// ─── Navigation links ─────────────────────────────────────────────────────────

const csNavLinks: { name: string; href: string; sectionId: CsSection | null }[] = [
  ...CS_SECTIONS.map((id) => ({ name: sectionLabel(id), href: sectionHref(id), sectionId: id })),
  { name: "Resume", href: "/resume", sectionId: null },
  { name: "Email", href: LINKS.email, sectionId: null },
];

// ─── Split view icon ──────────────────────────────────────────────────────────
// Two panes side by side: the home page's split between photography and CS.

function SplitIcon({
  size = 20,
  fill = ["currentColor", "currentColor"],
  opacity,
}: {
  size?: number;
  fill?: [string, string];
  opacity?: [number, number];
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <rect x="2" y="3" width="7" height="14" rx="1.5" fill={fill[0]} opacity={opacity?.[0]} />
      <rect x="11" y="3" width="7" height="14" rx="1.5" fill={fill[1]} opacity={opacity?.[1]} />
    </svg>
  );
}

// ─── Theme toggle ─────────────────────────────────────────────────────────────

// On the CS side the toggle sits on chrome, so it takes the chrome's ink (--metal-ink).
const CS_TOGGLE_INK = "var(--metal-ink)";
const PHOTO_TOGGLE_HOVER = { light: "rgba(30,27,25,0.06)", dark: "rgba(255,255,255,0.08)" };

function ThemeToggleButton({
  isDark,
  mounted,
  maskId,
  onToggle,
  photoMode = false,
}: {
  isDark: boolean;
  mounted: boolean;
  maskId: string;
  onToggle: (e: React.MouseEvent<HTMLElement>) => void;
  photoMode?: boolean;
}) {
  if (!mounted) return null;

  const ink = photoMode ? (isDark ? photo.ink.dark : photo.ink.light) : CS_TOGGLE_INK;

  return (
    <button
      onClick={onToggle}
      className="w-8 h-8 flex items-center justify-center rounded-full transition-all duration-300"
      style={{ background: "transparent", color: ink }}
      aria-label="Toggle dark mode"
      onMouseEnter={(e) => {
        if (photoMode) e.currentTarget.style.background = isDark ? PHOTO_TOGGLE_HOVER.dark : PHOTO_TOGGLE_HOVER.light;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "transparent";
      }}
    >
      <motion.svg
        viewBox="0 0 24 24"
        className="w-5 h-5"
        style={{ overflow: "visible", color: "inherit" }}
        animate={{ rotate: isDark ? 0 : 40 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="24" height="24" fill="white" />
            <motion.circle
              fill="black"
              r="8"
              initial={false}
              animate={{ cx: isDark ? 32 : 18, cy: isDark ? -2 : 5 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            />
          </mask>
          {isDark && photoMode && (
            <linearGradient id={`${maskId}-grad`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgb(218, 198, 228)" />
              <stop offset="50%" stopColor="rgb(210, 188, 222)" />
              <stop offset="100%" stopColor="rgb(218, 198, 228)" />
            </linearGradient>
          )}
        </defs>
        <motion.circle
          cx="12"
          cy="12"
          fill={isDark && photoMode ? `url(#${maskId}-grad)` : ink}
          mask={`url(#${maskId})`}
          initial={false}
          animate={{ r: isDark ? 5 : 9 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        />
        <motion.g
          stroke={ink}
          strokeWidth="2"
          strokeLinecap="round"
          initial={false}
          animate={{ opacity: isDark ? 1 : 0, scale: isDark ? 1 : 0 }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
          style={{ transformOrigin: "12px 12px" }}
        >
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
            const rad = (angle * Math.PI) / 180;
            const x1 = 12 + 8 * Math.cos(rad);
            const y1 = 12 + 8 * Math.sin(rad);
            const x2 = 12 + 10.5 * Math.cos(rad);
            const y2 = 12 + 10.5 * Math.sin(rad);
            return <line key={angle} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </motion.g>
      </motion.svg>
    </button>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

export default function Header() {
  const pathname = usePathname();
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(true);
  const lastScrollY = useRef(0);
  const maskId = useId();
  const maskIdMobile = useId();

  const isHome = pathname === "/";
  const isPhotoSide = pathname?.startsWith("/photography");
  const isCSPage = pathname === "/cs";

  // Track which section is in view when on the single-page CS view
  const [activeSection, setActiveSection] = useState<CsSection | null>(null);
  useEffect(() => {
    if (!isCSPage) {
      setActiveSection(null);
      return;
    }
    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        let current: CsSection = CS_SECTIONS[0];
        for (const id of CS_SECTIONS) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= 100) current = id;
        }
        setActiveSection(current);
      });
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isCSPage]);

  // Hide the nav while a photo lightbox is open, and the CS nav links while a
  // CS modal (resume / email) is open
  const [csModalOpen, setCsModalOpen] = useState(false);
  const lightbox = useRef(false);
  useEffect(() => {
    const isOpen = (e: Event) => (e as CustomEvent<{ open: boolean }>).detail.open;
    const onLightbox = (e: Event) => {
      lightbox.current = isOpen(e);
      setVisible(!lightbox.current);
    };
    const onCsModal = (e: Event) => setCsModalOpen(isOpen(e));
    window.addEventListener("photoLightbox", onLightbox);
    window.addEventListener("csModal", onCsModal);
    return () => {
      window.removeEventListener("photoLightbox", onLightbox);
      window.removeEventListener("csModal", onCsModal);
    };
  }, []);

  // Smart navbar: show on scroll up, hide on scroll down
  useEffect(() => {
    const onScroll = () => {
      // Ignore scroll events while body is frozen during page transitions
      if (document.body.style.position === "fixed") return;
      // ... and the last of a scroll that was still running when a photo opened
      if (lightbox.current) return;
      const currentY = window.scrollY;
      if (currentY < 50 || currentY < lastScrollY.current) {
        setVisible(true);
      } else if (currentY > lastScrollY.current + 5) {
        setVisible(false);
      }
      lastScrollY.current = currentY;
    };
    // (and while the keyboard is in it, however far down the page)
    const onFocus = (e: FocusEvent) => !lightbox.current && (e.target as Element).closest?.("header") && setVisible(true);
    document.addEventListener("focusin", onFocus);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // The visitor's own choice, else the system theme (the boot script in app/layout.tsx applied it before paint)
  useEffect(() => {
    setMounted(true);
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const dark = startsDark();
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
    const handleChange = (e: MediaQueryListEvent) => {
      rememberTheme(e.matches);
      setIsDark(e.matches);
      document.documentElement.classList.toggle("dark", e.matches);
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // The other theme's pictures, once this page has gone quiet
  useEffect(() => whenIdle(warmTheme), [pathname, isDark]);

  // The switch itself is the plate assembly (lib/themeTransition),
  // which starts from the toggle that was pressed.
  const toggleDarkMode = (e: React.MouseEvent<HTMLElement>) => {
    const newDark = !isDark;
    rememberTheme(newDark);
    const r = e.currentTarget.getBoundingClientRect();
    runThemeTransition({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      toDark: newDark,
      photoSide: !!isPhotoSide,
      apply: () => {
        setIsDark(newDark);
        document.documentElement.classList.toggle("dark", newDark);
      },
    });
  };

  // On the home split-screen page the header is invisible, but we keep a
  // same-height placeholder in the DOM so CS pages don't shift during exit.
  if (isHome) {
    return (
      <header
        className="sticky top-2 z-50 mx-2 mt-2 p-3"
        aria-hidden="true"
        style={{ visibility: "hidden", pointerEvents: "none" }}
      >
        <nav className="h-12" />
      </header>
    );
  }

  // ── Photography side: the film strip nav ──
  if (isPhotoSide) {
    const pt = photoTheme(isDark);
    return (
      <PhotographyFilmStripNav
        isDark={isDark}
        visible={visible}
        pathname={pathname}
        leftControls={
          <Link
            href="/"
            scroll={false}
            title="Home"
            aria-label="Home"
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: pt.glass,
              border: `1px solid ${pt.rule}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textDecoration: "none",
            }}
          >
            <SplitIcon size={12} fill={[pt.ink, pt.faint]} />
          </Link>
        }
        rightControls={
          <>
            <FeedbackToggle isDark={isDark} />
            <ThemeToggleButton isDark={isDark} mounted={mounted} maskId={maskId} onToggle={toggleDarkMode} photoMode />
          </>
        }
      />
    );
  }

  // ── CS side: individual chrome bubbles ──
  const navShown = visible && !csModalOpen;
  return (
    <>
      {/* Mobile: just home and the theme toggle, pinned to the top corners */}
      {/* (out of the way of a pop-up, which reaches up under them on a phone) */}
      <div className={`${csModalOpen ? "hidden" : ""} md:hidden fixed top-3 left-3 right-3`} style={{ zIndex: 9999, pointerEvents: "none" }}>
        <nav aria-label="Page controls" className="flex items-center justify-between">
          <Link
            href="/"
            scroll={false}
            aria-label="Return to split view"
            title="Return to split view"
            className={`${spill("dot")} flex items-center justify-center w-12 h-12 rounded-full shrink-0`}
            style={{ pointerEvents: "auto" }}
          >
            <SplitIcon opacity={[0.9, 0.55]} />
          </Link>

          {/* Below the About card, whose own buttons are out of reach by then */}
          {isCSPage && activeSection && activeSection !== "about" && (
            <Link
              href={LINKS.email}
              className={`${spill("pill", 5)} px-5 py-2.5 rounded-full font-semibold text-base`}
              style={{
                opacity: navShown ? 1 : 0,
                pointerEvents: navShown ? "auto" : "none",
                visibility: navShown ? "visible" : "hidden",
                transition: "opacity 0.3s ease, visibility 0.3s",
              }}
            >
              <span>Email</span>
            </Link>
          )}

          <div
            className={`${spill("dot", 1)} flex items-center justify-center w-12 h-12 rounded-full shrink-0`}
            style={{ pointerEvents: "auto" }}
          >
            <ThemeToggleButton isDark={isDark} mounted={mounted} maskId={maskIdMobile} onToggle={toggleDarkMode} />
          </div>
        </nav>
      </div>

      {/* (under a pop-up while one is open: it used to take the clicks meant for the pop-up's buttons) */}
      <header className="sticky top-2 mx-2 mt-2 p-3 hidden md:block" style={{ zIndex: csModalOpen ? 40 : 9999 }}>
        <nav aria-label="Main" className="flex items-center gap-2">
          <Link
            href="/"
            scroll={false}
            aria-label="Home"
            title="Home"
            className={`${spill("dot")} flex items-center justify-center w-12 h-12 rounded-full shrink-0 transition-all duration-200`}
          >
            <SplitIcon opacity={[0.85, 0.55]} />
          </Link>

          {/* Section links, evenly spaced */}
          <div
            className="hidden md:flex flex-1 items-center justify-evenly"
            style={{
              opacity: navShown ? 1 : 0,
              transform: navShown ? "translateY(0)" : "translateY(-8px)",
              transition: "opacity 0.3s ease, transform 0.3s ease",
              pointerEvents: navShown ? "auto" : "none",
            }}
          >
            {csNavLinks.map((link, i) => {
              const active = link.sectionId ? isCSPage && activeSection === link.sectionId : pathname === link.href;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  scroll={false}
                  onClick={(e) => {
                    // On /cs the section is already here; from elsewhere the link opens /cs at it
                    if (!link.sectionId || !isCSPage || e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    goToCsSection(link.sectionId);
                  }}
                  className={`${spill("pill", i)}${active ? " is-current" : ""} px-3.5 min-[860px]:px-5 lg:px-7 py-3 rounded-full font-semibold text-base lg:text-lg transition-all duration-200`}
                  aria-current={active ? "page" : undefined}
                >
                  <span className="relative inline-block" style={{ letterSpacing: "-0.01em" }}>
                    {link.name}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className={`${spill("dot", 1)} hidden md:flex items-center justify-center w-12 h-12 rounded-full shrink-0`}>
            <ThemeToggleButton isDark={isDark} mounted={mounted} maskId={maskId} onToggle={toggleDarkMode} />
          </div>
        </nav>
      </header>
    </>
  );
}
