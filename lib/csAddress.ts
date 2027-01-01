import { sectionHref, type CsSection } from "./site";

// ─── Addresses inside /cs ───────────────────────────────────────────────────
// Each section, and each project, has its own address
// (/cs#experience, /cs#trashbot). Clicking adds a step to the back button;
// scrolling keeps the address on the section in view without adding steps.

/** Brings an element under the header. Smooth only when nobody asked for less motion. */
export function scrollToId(id: string, smooth = true) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = document.getElementById(id);
  // A project behind "Show more projects"
  const closed = el?.closest("details");
  if (closed) closed.open = true;
  el?.scrollIntoView({ behavior: smooth && !calm ? "smooth" : "instant" });
  return !!el;
}

/** A click on a section's link while already on /cs. */
export function goToCsSection(id: CsSection) {
  if (window.location.pathname + window.location.hash !== sectionHref(id)) window.history.pushState(null, "", sectionHref(id));
  scrollToId(id);
  // Keyboard and screen reader users go along with the scroll
  document.getElementById(id)?.focus({ preventScroll: true });
}

/** Keeps the address on the section being read. A project's address stays while its section is in view. */
export function keepAddress(active: CsSection) {
  const now = window.location.hash.slice(1);
  if (now && document.getElementById(active)?.contains(document.getElementById(now))) return;
  const href = sectionHref(active);
  if (window.location.pathname === "/cs" && window.location.pathname + window.location.hash !== href) {
    // Around Next's own version of replaceState, which also drops a navigation that is under way:
    // a link clicked just as the scroll crossed into another section did nothing
    History.prototype.replaceState.call(window.history, window.history.state, "", href);
  }
}
