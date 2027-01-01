// ─── Where the reader was ───────────────────────────────────────────────────
// The browser's own scroll restoration is off, because pages swap after a fade.
// This keeps each address's scroll position for the tab instead, for the back
// button (components/PageTransition.tsx) and for a reload. /cs rewrites its
// address as it scrolls, so it has one place whatever its hash, and it scrolls
// itself (app/cs/CSClient.tsx).

export interface Place {
  y: number;
  /** "Show more projects" was open, which changes how long /cs is. */
  more: boolean;
}

const KEY = "place";
const places = new Map<string, Place>();
/** Which page is on its way in or already open, as of the last navigation. */
let page = "";
let returning: Place | null = null;
let firstPage = true;

const addressOf = (at: { pathname: string; hash: string }) => (at.pathname === "/cs" ? "/cs" : at.pathname + at.hash);
export const currentAddress = () => addressOf(window.location);

const now = (): Place => ({ y: window.scrollY, more: !!document.querySelector("details.more-projects[open]") });

export const notePlace = (address: string) => places.set(address, now());
export const placeOf = (address: string) => places.get(address);
/** A link leads to its target, not to where the reader last was there. */
export const forgetPlace = (link: HTMLAnchorElement) => places.delete(addressOf(link));

/** The back button is on its way to this address. */
export function returnHere() {
  returning = places.get(currentAddress()) ?? null;
}

export function enterPage(pathname: string) {
  page = pathname;
}
/** In a popstate: whether the reader is coming back from another page, not moving within this one. */
export const isComingBack = () => page !== window.location.pathname;

/** Whether the reader began scrolling before the first page's scripts were in (set in app/layout.tsx). */
export const movedEarly = () => firstPage && !!(window as { readerMoved?: boolean }).readerMoved;

/** Before a reload, or leaving for another site. */
export function storePlace() {
  try {
    notePlace(currentAddress());
    sessionStorage.setItem(KEY, JSON.stringify([currentAddress(), [...places]]));
  } catch {
    // storage is off: it opens at the top
  }
}

/** Where a page that is opening should start: the place the reader left by Back or a reload, else null. */
export function arrivalPlace(): Place | null {
  if (returning) return returning;
  const [how] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (!firstPage || how?.type === "navigate") return null;
  try {
    const [address, kept] = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    for (const [at, place] of kept) if (!places.has(at)) places.set(at, place);
    const place = places.get(currentAddress());
    return address === currentAddress() && place && place.y > 0 && !movedEarly() ? place : null;
  } catch {
    return null;
  }
}

/** The page has opened; the next one starts afresh. */
export function arrived() {
  returning = null;
  firstPage = false;
}
