"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, PresenceContext, motion } from "framer-motion";
import { useContext, useEffect, useRef, useCallback, useLayoutEffect } from "react";
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { settle } from "@/lib/motion";

function FrozenRouter({ children }: { children: React.ReactNode }) {
  const context = useContext(LayoutRouterContext);
  const frozen = useRef(context).current;
  return (
    <LayoutRouterContext.Provider value={frozen}>
      {children}
    </LayoutRouterContext.Provider>
  );
}

const PLACE_KEY = "place";

/** Scrolls there once the page is tall enough. */
function goTo(y: number) {
  let tries = 0;
  const go = () => {
    if (document.documentElement.scrollHeight >= y + window.innerHeight || ++tries > 30) window.scrollTo({ top: y, behavior: "instant" });
    else requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
}

export default function PageTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // A new page opens at its top; the back button returns to where the reader
  // was. /cs opens at its own address instead (CSClient.tsx).
  const shown = useRef(pathname);
  const going = useRef(pathname);
  const back = useRef(false);
  const places = useRef(new Map<string, number>());
  const here = () => window.location.pathname + window.location.hash;
  const at = useRef("");
  useLayoutEffect(() => {
    // Read on the way out, not from scroll events: those are missed when someone scrolls before the scripts are in
    if (pathname !== shown.current) places.current.set(at.current, window.scrollY);
    going.current = pathname;
    at.current = here();
  }, [pathname]);
  useEffect(() => {
    // An entry left by an enlarged photo that is no longer open (after a reload) isn't a stop of its own
    const skipPhoto = () => {
      if (window.history.state?.photoOpen && !document.querySelector("[data-lightbox]")) window.history.back();
    };
    const onPop = () => {
      back.current = window.location.pathname !== shown.current;
      skipPhoto();
    };
    // Links within a page (/photography/all#astro) change the address only: note the place
    // while it still says where the reader is, and return to it on the way back
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a");
      if (!link) return;
      at.current = here();
      places.current.set(at.current, window.scrollY);
      if (link.hash) places.current.delete(link.pathname + link.hash); // the link leads to its target, not to an old place
    };
    const onHash = () => {
      if (window.location.pathname !== shown.current || shown.current === "/cs") return;
      at.current = here();
      const y = places.current.get(at.current);
      const target = document.getElementById(window.location.hash.slice(1));
      if (y === undefined && target) target.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: y ?? 0, behavior: "instant" });
    };
    // A reload, or coming back from another site, opens where the reader was
    const onHide = () => {
      try {
        sessionStorage.setItem(PLACE_KEY, JSON.stringify([here(), window.scrollY]));
      } catch {
        // storage is off: it opens at the top
      }
    };
    const [arrival] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (arrival?.type !== "navigate" && window.location.pathname !== "/cs") {
      try {
        const [address, y] = JSON.parse(sessionStorage.getItem(PLACE_KEY) ?? "[]");
        if (address === here() && y > 0) goTo(y);
      } catch {
        // nothing readable was kept
      }
    }
    skipPhoto();
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("pagehide", onHide);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  const onExitComplete = useCallback(() => {
    shown.current = going.current;
    const y = back.current && shown.current !== "/cs" ? (places.current.get(at.current) ?? 0) : 0;
    back.current = false;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (y > 0) goTo(y);
  }, []);

  // Single AnimatePresence for all routes.
  //   - Photography: the old page dissolves into the darkroom and the new one
  //     fades up out of it. (It used to vanish in a single frame, which read as
  //     a jump; the new page's mount work now lands on a quiet, empty screen.)
  //   - Everything else: the page lifts and fades quickly while the dot field
  //     (a separate, persistent layer) stays put and replays its configure wave
  //     from the click, so the paper never blinks between pages. The new page
  //     then rises into place on a critically damped spring.
  const photo = !!pathname?.startsWith("/photography");
  // With reduced motion asked for, pages and cards fade without travelling.
  return (
    <MotionConfig reducedMotion="user">
      {/* initial={false}: the first page is simply there, not faded in, so it shows before (or without) scripts */}
      <AnimatePresence mode="wait" initial={false} onExitComplete={onExitComplete}>
        <motion.div
          key={pathname}
          initial={photo ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: photo
              ? { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
              : { opacity: { duration: 0.35, ease: [0.22, 1, 0.36, 1] }, y: settle },
          }}
          exit={
            photo
              ? { opacity: 0, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }
              : { opacity: 0, y: -10, transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } }
          }
        >
          {/* Only the page's own fade decides when it has left. A card caught mid-animation
              used to be waited for too, and could leave the next page blank for good. */}
          <PresenceContext.Provider value={null}>
            <FrozenRouter>{children}</FrozenRouter>
          </PresenceContext.Provider>
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}
