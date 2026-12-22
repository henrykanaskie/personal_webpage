"use client";

import { memo, useEffect, useRef, useState } from "react";
import { useIsDark } from "@/hooks/useIsDark";
import { rasterDrawing, registerDrawing } from "@/lib/drawings";
import { drawEase, parseLineArt, strokeAll, strokeBetween, type LineArt } from "@/lib/lineArt";
import { loadDrawing, type DrawingName } from "@/lib/drawingPaths";

interface AnimatedSvgProps {
  /** Which drawing: its paths are fetched as it comes near the screen. */
  drawing: DrawingName;
  size?: number | string;
  strokeWidth?: number;
  /** Drawing starts the first time this turns true, and never reverses. */
  drawn: boolean;
  rotate?: number;
  /** Seconds the line drawing takes. */
  duration?: number;
}

// ─── Iridescent chrome ──────────────────────────────────────────────────────
// The strokes are painted from a texture, not a gradient: steel with soft,
// drifting patches of thin-film colour (the glass edge's pink, violet, cyan
// and gold, in the order a thinning film throws them), like the sheen on
// heat-tinted or anodised metal. The patches come from low-frequency noise,
// so the colour has no direction to it: nothing reads as a band or a sweep.
// Built once per theme and shared by every drawing.

// The pattern covers the drawings' viewBox (500 300 136 112) with a margin, as
// paths run past it.
const TEX = { x: 440, y: 240, w: 256, h: 232, scale: 2 };
const FILM = [
  [255, 150, 205],
  [185, 160, 255],
  [120, 205, 255],
  [255, 220, 140],
];
const texCache: { light?: HTMLCanvasElement; dark?: HTMLCanvasElement } = {};

function wireTexture(dark: boolean): HTMLCanvasElement | null {
  const key = dark ? "dark" : "light";
  if (texCache[key]) return texCache[key];
  const W = TEX.w * TEX.scale, H = TEX.h * TEX.scale;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  // smooth value noise on a coarse lattice, fixed seed so it's the same on every load
  const N = 16;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lat = Array.from({ length: N * N }, rnd);
  const at = (i: number, j: number) => lat[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y);
    const fx = x - i, fy = y - j;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * ux;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * ux;
    return a + (b - a) * uy;
  };
  const img = ctx.createImageData(W, H);
  // steel the film sits on, and how much colour it throws
  const base = dark ? [226, 223, 217] : [58, 56, 52];
  const tint = dark ? 0.58 : 0.66;
  const shade = dark ? 1 : 0.56; // on the light sheet the colour is darkened to stay legible
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const x = px / TEX.scale, y = py / TEX.scale;
      // film thickness: two octaves, two or three broad patches across a drawing
      const t = noise(x / 52, y / 52) * 0.8 + noise(x / 21 + 5.3, y / 21 + 1.7) * 0.2;
      // polish: a slow brightness variation, the metal catching light unevenly
      const gloss = noise(x / 22 + 9.1, y / 22 + 3.4);
      const f = (t * 1.25) % 1 * FILM.length;
      const k = Math.floor(f), m = f - k;
      const p = FILM[k % FILM.length], q = FILM[(k + 1) % FILM.length];
      const e = m * m * (3 - 2 * m);
      const o = (py * W + px) * 4;
      for (let ch = 0; ch < 3; ch++) {
        const film = (p[ch] + (q[ch] - p[ch]) * e) * shade;
        const v = base[ch] + (film - base[ch]) * tint;
        img.data[o + ch] = Math.max(0, Math.min(255, v * (dark ? 0.86 + 0.18 * gloss : 0.8 + 0.45 * gloss)));
      }
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return (texCache[key] = c);
}

/** The theme's wire texture as a stroke, laid over the drawings' own units. */
function wireInk(ctx: CanvasRenderingContext2D, dark: boolean): CanvasPattern | string {
  const tex = wireTexture(dark);
  const ink = tex && ctx.createPattern(tex, "repeat");
  if (!ink) return dark ? "#e2dfd9" : "#3a3834";
  ink.setTransform(new DOMMatrix([1 / TEX.scale, 0, 0, 1 / TEX.scale, TEX.x, TEX.y]));
  return ink;
}

// The view the drawings are laid out in: 136 units across a square of `size`.
const VIEW = { x: 500, y: 300, w: 136, h: 112 };

// Line drawings draw themselves once, the first time they're asked to, and stay
// drawn. A canvas carries the ink, adding only the new stretch of each line
// every frame (lib/lineArt); the empty SVG over it is where the drawing sits:
// DotField reads its screen CTM and opacity.
function AnimatedSvg({ drawing, size = 240, strokeWidth = 0.8, drawn, rotate = 0, duration = 3 }: AnimatedSvgProps) {
  // The paths arrive when the drawing comes within about a screen of view,
  // never with the page; one that isn't displayed (the titles' on a phone)
  // never does, and is never fetched.
  const boxRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = boxRef.current;
    if (near || !el) return;
    if (typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), {
      rootMargin: "100% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  const [art, setArt] = useState<LineArt | null>(null);
  useEffect(() => {
    if (art || !near) return;
    let live = true;
    loadDrawing(drawing).then(
      (p) => live && setArt(parseLineArt(p)),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [drawing, near, art]);

  const dark = useIsDark();
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** How much is on the canvas, 0 to 1, and whether DotField has it instead. */
  const ink = useRef({ done: 0, handed: false });

  // Sizes the canvas to the drawing on screen (which clears it) and strokes
  // what has been drawn so far. Returns the pen, ready to add to it.
  const repaint = useRef<() => Parameters<typeof strokeAll>[0] | null>(() => null);
  repaint.current = () => {
    const c = canvasRef.current, ctx = c?.getContext("2d");
    if (!c || !ctx || !art) return null;
    const b = padded(art, strokeWidth);
    // two pixels per CSS pixel on any screen: the browser resamples a rotated
    // canvas, and at one the thin lines broke into dots
    const k = Math.min(cssPerUnit(svgRef.current) * 2, 2048 / b.w, 2048 / b.h);
    c.width = Math.ceil(b.w * k);
    c.height = Math.ceil(b.h * k);
    ctx.setTransform(c.width / b.w, 0, 0, c.height / b.h, (-b.x * c.width) / b.w, (-b.y * c.height) / b.h);
    const pen = { ctx, ink: wireInk(ctx, dark), width: strokeWidth };
    if (ink.current.done >= 1) strokeAll(pen, art);
    else if (ink.current.done > 0) strokeBetween(pen, art, 0, ink.current.done);
    return pen;
  };

  // Draws itself in, then is handed to the paper (lib/drawings), so DotField's
  // glass can frost and bend it. The canvas stays until DotField paints it. A
  // theme change midway repaints what's there in the new ink and carries on.
  const start = useRef<number | null>(null);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!drawn || !art || ink.current.handed) return;
    let pen = repaint.current();
    if (ink.current.done >= 1) return;
    let raf = requestAnimationFrame(function step(now) {
      start.current ??= now;
      const to = drawEase((now - start.current) / (duration * 1000));
      if (to >= 1) {
        // once more in one pass, clean where the stretches met
        ink.current.done = 1;
        repaint.current();
        setSettled(true);
        return;
      }
      pen ??= repaint.current();
      if (pen) strokeBetween(pen, art, ink.current.done, to);
      ink.current.done = to;
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [drawn, art, dark, duration]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!settled || !svg || !art) return;
    const box = padded(art, strokeWidth);
    return registerDrawing({
      svg,
      box,
      // about one texel per device pixel
      raster: (dark) =>
        rasterDrawing(art, box, cssPerUnit(svg) * Math.min(window.devicePixelRatio || 1, 2), strokeWidth, (ctx) => wireInk(ctx, dark)),
      handOver: (on) => {
        ink.current.handed = on;
        const c = canvasRef.current;
        if (!on) repaint.current();
        else if (c) c.width = c.height = 0; // let its memory go
      },
    });
  }, [settled, art, strokeWidth]);

  const b = art && padded(art, strokeWidth);
  const pct = (units: number) => `${(units / VIEW.w) * 100}%`;
  return (
    <div
      ref={boxRef}
      style={{
        width: size,
        height: size,
        position: "relative",
        transform: rotate ? `rotate(${rotate}deg)` : undefined,
      }}
    >
      {b && (
        <canvas
          ref={canvasRef}
          width={0}
          height={0}
          aria-hidden
          style={{
            position: "absolute",
            left: pct(b.x - VIEW.x),
            top: pct(b.y - VIEW.y + (VIEW.w - VIEW.h) / 2),
            width: pct(b.w),
            height: pct(b.h),
            maxWidth: "none",
            pointerEvents: "none",
          }}
        />
      )}
      <svg
        ref={svgRef}
        className="line-drawing"
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        aria-hidden
        style={{ width: "100%", height: "100%", overflow: "visible" }}
      />
    </div>
  );
}

/** The drawing's box, with room past the last stroke for the glass's blur and lens to fade into. */
function padded({ box }: LineArt, strokeWidth: number) {
  const pad = strokeWidth * 2 + 6;
  return { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 };
}

/** CSS pixels per drawing unit at its size right now. */
function cssPerUnit(svg: SVGSVGElement | null) {
  const m = svg?.getScreenCTM();
  return m ? Math.hypot(m.a, m.b) : 3;
}

export default memo(AnimatedSvg);
