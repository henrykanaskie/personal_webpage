// ─── Drawings on the paper ──────────────────────────────────────────────────
// The line drawings draw themselves on a canvas of their own (AnimatedSvg),
// then are handed to DotField: each one is rasterised, when
// it comes near the screen, into an image covering its paths, and DotField
// paints it into the paper as a texture, exactly where the SVG sits (its screen CTM, so
// rotations and flips come along). From then on the drawing is part of what
// the glass sees: a card's frost blurs it, a card's rim and a swell bend it,
// with the same lens as the dots. Its own canvas is emptied only while
// DotField is actually painting it, so without WebGL (or when there are more
// drawings on screen than it takes, or before its raster is ready) the DOM
// copy is what you see.

import { strokeAll, type LineArt } from "@/lib/lineArt";

export type Drawing = {
  svg: SVGSVGElement;
  /** User-space rect the rasters cover (the SVG's own units). */
  box: { x: number; y: number; w: number; h: number };
  /**
   * Rasterises the drawing in a theme. DotField asks for it only when the
   * drawing comes near the screen (or the theme changes while it's there),
   * uploads it, and lets the image go: a canvas per drawing per theme was
   * close to half a gigabyte on the CS page.
   */
  raster: (dark: boolean) => HTMLCanvasElement | null;
  /** DotField has started (or stopped) painting it in place of its own canvas. */
  handOver: (on: boolean) => void;
};

const drawings = new Set<Drawing>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());

export function registerDrawing(d: Drawing) {
  drawings.add(d);
  changed();
  return () => {
    drawings.delete(d);
    changed();
  };
}

export const allDrawings = () => drawings;

/** Called when the set changes (DotField wakes to draw it). */
export function onDrawingsChange(f: () => void) {
  listeners.add(f);
  return () => listeners.delete(f);
}

const pow2 = (n: number) => Math.pow(2, Math.ceil(Math.log2(Math.max(1, n))));

/**
 * Strokes a drawing into a power-of-two canvas covering `box`, at about
 * `pxPerUnit` pixels per unit.
 */
export function rasterDrawing(
  art: LineArt,
  box: Drawing["box"],
  pxPerUnit: number,
  strokeWidth: number,
  ink: (ctx: CanvasRenderingContext2D) => CanvasPattern | string,
): HTMLCanvasElement | null {
  const c = document.createElement("canvas");
  c.width = Math.min(2048, pow2(box.w * pxPerUnit));
  c.height = Math.min(2048, pow2(box.h * pxPerUnit));
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(c.width / box.w, 0, 0, c.height / box.h, (-box.x * c.width) / box.w, (-box.y * c.height) / box.h);
  strokeAll({ ctx, ink: ink(ctx), width: strokeWidth }, art);
  return c;
}
