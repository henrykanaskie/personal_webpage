"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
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
  useLayoutEffect(() => {
    going.current = pathname;
  }, [pathname]);
  useEffect(() => {
    const keep = () => {
      if (shown.current === going.current) places.current.set(shown.current, window.scrollY);
    };
    const onPop = () => (back.current = window.location.pathname !== shown.current);
    window.addEventListener("scroll", keep, { passive: true });
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("scroll", keep);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  const onExitComplete = useCallback(() => {
    shown.current = going.current;
    const y = back.current && shown.current !== "/cs" ? (places.current.get(shown.current) ?? 0) : 0;
    back.current = false;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    // once the page is tall enough to go there
    let tries = 0;
    const go = () => {
      if (document.documentElement.scrollHeight >= y + window.innerHeight || ++tries > 30) window.scrollTo({ top: y, behavior: "instant" });
      else requestAnimationFrame(go);
    };
    if (y > 0) requestAnimationFrame(go);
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
          <FrozenRouter>{children}</FrozenRouter>
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}
