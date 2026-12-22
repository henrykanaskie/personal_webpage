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

/** An image of a drawing, the user-space rect it covers, and the same at half the size as frosted glass shows it. */
export type Raster = { canvas: HTMLCanvasElement; frost: HTMLCanvasElement; box: { x: number; y: number; w: number; h: number } };

export type Drawing = {
  svg: SVGSVGElement;
  /** User-space rect the drawing covers (the SVG's own units). */
  box: { x: number; y: number; w: number; h: number };
  /**
   * Rasterises the drawing in a theme. DotField asks for it only when the
   * drawing comes near the screen (or the theme changes while it's there),
   * uploads it, and lets the image go: a canvas per drawing per theme was
   * close to half a gigabyte on the CS page.
   */
  raster: (dark: boolean) => Raster | null;
  /**
   * DotField has started (or stopped) painting it in place of its own canvas,
   * which can fade out over it if no card's glass is in front.
   */
  handOver: (on: boolean, fade: boolean) => void;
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

/** A drawing's pixels: `w` by `h` of them, `k` to the unit and `css` to the CSS pixel, from (x, y). */
export type Grid = { x: number; y: number; w: number; h: number; k: number; css: number };

/**
 * The pixel grid a drawing is stroked on, the same for its own canvas and for
 * DotField's texture, so handing it over changes nothing on screen: stretched
 * to a power of two instead, the lines went soft at the handover. Its box is
 * whole CSS pixels, at a whole one, because the browser may round a canvas's
 * box to that, squashing or shifting it. Two pixels to a CSS pixel on any
 * screen (at one, a rotated drawing's thin lines broke into dots); a rotated
 * one, which the screen has to resample, gets as many more on a dense screen
 * as its power-of-two texture has room for.
 */
export function gridFor(svg: SVGSVGElement, box: Drawing["box"]): Grid {
  const m = svg.getScreenCTM();
  const unit = m ? Math.hypot(m.a, m.b) : 3; // CSS pixels to the unit
  const square = !!m && Math.abs(m.b) + Math.abs(m.c) < 1e-6 * unit;
  // Where a CSS pixel starts at or before `v`: of the page's, or of the
  // rotated box's own, whose origin is the SVG's (either axis may be flipped).
  const snap = (v: number, scale: number, at: number) => {
    const px = v * scale + at;
    return ((scale > 0 ? Math.floor(px + 1e-3) : Math.ceil(px - 1e-3)) - at) / scale;
  };
  const view = svg.viewBox.baseVal;
  const x = m && square ? snap(box.x, m.a, m.e) : snap(box.x, unit, -view.x * unit);
  const y = m && square ? snap(box.y, m.d, m.f) : snap(box.y, unit, -(view.y + (view.height - view.width) / 2) * unit);
  // Pixels to the CSS pixel in eighths, and lengths in eights of them, so both
  // come out whole.
  const eights = (v: number) => Math.ceil((v * unit) / 8 - 1e-6) * 8;
  const w = eights(box.x + box.w - x), h = eights(box.y + box.h - y);
  let css = Math.min(2, 2048 / w, 2048 / h);
  if (!square && window.devicePixelRatio > 1.5) css = Math.min(pow2(w * css) / w, pow2(h * css) / h);
  css = Math.floor(css * 8) / 8;
  return { x, y, css, k: css * unit, w: w * css, h: h * css };
}

/**
 * Strokes a drawing on its grid into the corner of a power-of-two canvas (what
 * WebGL needs to build mips), the rest left clear.
 */
export function rasterDrawing(
  art: LineArt,
  grid: Grid,
  strokeWidth: number,
  ink: (ctx: CanvasRenderingContext2D) => CanvasPattern | string,
): Raster | null {
  const c = document.createElement("canvas");
  c.width = pow2(grid.w);
  c.height = pow2(grid.h);
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  toGrid(ctx, grid);
  strokeAll({ ctx, ink: ink(ctx), width: strokeWidth }, art);
  return { canvas: c, frost: frosted(c, grid.css), box: { x: grid.x, y: grid.y, w: c.width / grid.k, h: c.height / grid.k } };
}

/**
 * The image at half its size, blurred by the glass's 1.6 CSS px: a Gaussian,
 * across then down, as copies laid over each other at its weights (each copy
 * between two pixels, so it counts for both). Not `ctx.filter`: Safari has none.
 */
function frosted(src: HTMLCanvasElement, pxPerCss: number): HTMLCanvasElement {
  const w = Math.max(1, src.width / 2), h = Math.max(1, src.height / 2);
  const pass = (from: HTMLCanvasElement, copies: { at: number; a: number }[], dx: number, dy: number) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    ctx.globalCompositeOperation = "lighter";
    for (const { at, a } of copies) {
      ctx.globalAlpha = a;
      ctx.drawImage(from, at * dx, at * dy, w, h);
    }
    return c;
  };
  // (less what halving it and reading it back between pixels already blur)
  const s2 = Math.max(0.1, ((1.6 * pxPerCss) / 2) ** 2 - 0.2);
  const g = (i: number) => Math.exp((-i * i) / (2 * s2));
  const copies = [{ at: 0, a: 1 }];
  for (let i = 1; i <= Math.ceil(Math.sqrt(s2) * 2.6); i += 2) {
    const a = g(i) + g(i + 1), at = i + g(i + 1) / a;
    copies.push({ at, a }, { at: -at, a });
  }
  const sum = copies.reduce((t, c) => t + c.a, 0);
  for (const c of copies) c.a /= sum;
  const half = pass(src, [{ at: 0, a: 1 }], 0, 0);
  return pass(pass(half, copies, 1, 0), copies, 0, 1);
}

/** Draws in the drawing's units, on its grid. */
export const toGrid = (ctx: CanvasRenderingContext2D, { x, y, k }: Grid) => ctx.setTransform(k, 0, 0, k, -x * k, -y * k);
