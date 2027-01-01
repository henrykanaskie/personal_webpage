"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, PresenceContext, motion } from "framer-motion";
import { useContext, useEffect, useRef, useCallback, useLayoutEffect } from "react";
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { settle } from "@/lib/motion";
import { arrivalPlace, arrived, currentAddress, enterPage, forgetPlace, notePlace, placeOf, returnHere, storePlace } from "@/lib/place";

function FrozenRouter({ children }: { children: React.ReactNode }) {
  const context = useContext(LayoutRouterContext);
  const frozen = useRef(context).current;
  return (
    <LayoutRouterContext.Provider value={frozen}>
      {children}
    </LayoutRouterContext.Provider>
  );
}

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
  // was. /cs places itself (CSClient.tsx).
  const shown = useRef(pathname);
  const going = useRef(pathname);
  const back = useRef(false);
  const at = useRef("");
  useLayoutEffect(() => {
    // Read on the way out, not from scroll events: those are missed when someone scrolls before the scripts are in
    if (pathname !== shown.current) notePlace(at.current);
    going.current = pathname;
    enterPage(pathname);
    at.current = currentAddress();
  }, [pathname]);
  useEffect(() => {
    // An entry left by an enlarged photo that is no longer open (after a reload) isn't a stop of its own
    // (carrying on in the direction the reader was going, where the browser can say which)
    const entry = () => (window as { navigation?: { currentEntry?: { index: number } } }).navigation?.currentEntry?.index ?? 0;
    let last = entry();
    // A new page or an opened photo is an entry of its own; going back or on is counted in skipPhoto
    const onEntry = (e: Event) => {
      if ((e as Event & { navigationType: string | null }).navigationType !== "traverse") last = entry();
    };
    const nav = (window as { navigation?: EventTarget }).navigation;
    nav?.addEventListener("currententrychange", onEntry);
    const skipPhoto = () => {
      const forward = entry() > last;
      last = entry();
      if (window.history.state?.photoOpen && !document.querySelector("[data-lightbox]")) window.history.go(forward ? 1 : -1);
    };
    const onPop = () => {
      back.current = window.location.pathname !== shown.current;
      if (back.current) returnHere();
      skipPhoto();
    };
    // Links within a page (/photography/all#astro) change the address only: note the place
    // while it still says where the reader is, and return to it on the way back
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a");
      if (!link) return;
      at.current = currentAddress();
      notePlace(at.current);
      if (link.hash) forgetPlace(link);
    };
    const onHash = () => {
      if (window.location.pathname !== shown.current || shown.current === "/cs") return;
      at.current = currentAddress();
      const y = placeOf(at.current)?.y;
      const target = document.getElementById(window.location.hash.slice(1));
      if (y === undefined && target) target.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: y ?? 0, behavior: "instant" });
    };
    // A reload, or coming back from another site, opens where the reader was
    const place = arrivalPlace(); // (also brings back the other pages' places after a reload)
    if (window.location.pathname !== "/cs") {
      if (place) goTo(place.y);
      arrived();
    }
    skipPhoto();
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("pagehide", storePlace);
    document.addEventListener("click", onClick, true);
    return () => {
      nav?.removeEventListener("currententrychange", onEntry);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("pagehide", storePlace);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  const onExitComplete = useCallback(() => {
    shown.current = going.current;
    const y = back.current && shown.current !== "/cs" ? (placeOf(at.current)?.y ?? 0) : 0;
    back.current = false;
    if (shown.current === "/cs") return; // it has already gone to its own place
    arrived();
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
