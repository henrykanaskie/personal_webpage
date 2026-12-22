// The buttons are small spills of liquid chrome (.metal-surface): each shape is
// a rendered pool stretched over its button (scripts/liquid-titles, "controls").
// Pick the shape nearest the button's proportions, and give neighbours
// different variants.

/** How many variants of each shape exist: public/titles/<shape>-<n>.webp and .spill-<shape>-<n>. */
const VARIANTS = {
  /** about 2.6 times as wide as it's tall */
  pill: 5,
  /** about 1.9 times */
  short: 5,
  /** round */
  dot: 3,
  /** a full-width button */
  wide: 1,
} as const;

/** The classes for one spill; `i` can be any index. */
export function spill(shape: keyof typeof VARIANTS, i = 0): string {
  return `metal-surface spill-${shape} spill-${shape}-${(i % VARIANTS[shape]) + 1}`;
}

/** A steady number from a string, so a card's buttons keep their shapes. */
export function spillSeed(text: string): number {
  let n = 0;
  for (const c of text) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return n;
}
