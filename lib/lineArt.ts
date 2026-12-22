// ─── Line art on a canvas ───────────────────────────────────────────────────
// The drawings' paths are plain polylines (svgs/slim.py), so a drawing can
// draw itself by adding to what's already on its canvas: each frame strokes
// only the stretch of every line that appeared since the last one. As SVG
// paths with a dash transition, the browser restyled every path and repainted
// the whole drawing each frame, about half the CS page's main-thread work.

export type Box = { x: number; y: number; w: number; h: number };

type Line = {
  /** x, y pairs. */
  pts: Float32Array;
  /** Length along the line at each point. */
  at: Float32Array;
  /** Length of the whole path it belongs to: lines of one path draw at one pace. */
  pace: number;
  closed: boolean;
};

export type LineArt = { paths: Line[][]; box: Box };

/** Reads the path data slim.py writes: M, m, l and z, with implicit repeats. */
export function parseLineArt(ds: string[]): LineArt {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const paths = ds.map((d) => {
    const raw: { pts: number[]; closed: boolean }[] = [];
    let x = 0, y = 0, cmd = "";
    const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [];
    for (let i = 0; i < tokens.length; ) {
      if (/[a-zA-Z]/.test(tokens[i])) {
        cmd = tokens[i++];
        const line = raw[raw.length - 1];
        if (cmd === "z" || cmd === "Z") {
          if (line) {
            line.closed = true;
            x = line.pts[0];
            y = line.pts[1];
          }
          continue;
        }
        if (!"MmLl".includes(cmd)) throw new Error(`Unexpected "${cmd}" in a line drawing`);
      }
      const px = Number(tokens[i++]), py = Number(tokens[i++]);
      const rel = cmd === "m" || cmd === "l";
      x = rel ? x + px : px;
      y = rel ? y + py : py;
      if (cmd === "M" || cmd === "m") {
        raw.push({ pts: [x, y], closed: false });
        cmd = cmd === "M" ? "L" : "l";
      } else raw[raw.length - 1].pts.push(x, y);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    let pace = 0;
    const lines = raw.map(({ pts, closed }) => {
      if (closed) pts.push(pts[0], pts[1]);
      const at = new Float32Array(pts.length / 2);
      for (let i = 1; i < at.length; i++) {
        at[i] = at[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
      }
      pace += at[at.length - 1];
      return { pts: Float32Array.from(pts), at, pace: 0, closed };
    });
    for (const l of lines) l.pace = pace;
    return lines;
  });
  return { paths, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

export type Pen = { ctx: CanvasRenderingContext2D; ink: CanvasPattern | string; width: number };

function take(ctx: CanvasRenderingContext2D, pen: Pen) {
  ctx.strokeStyle = pen.ink;
  ctx.lineWidth = pen.width;
  ctx.lineCap = ctx.lineJoin = "round";
}

/** Strokes the stretch of every line between two moments (0 to 1) of the draw-in. */
export function strokeBetween(pen: Pen, art: LineArt, from: number, to: number) {
  const { ctx } = pen;
  take(ctx, pen);
  ctx.beginPath();
  for (const lines of art.paths) {
    for (const { pts, at, pace } of lines) {
      const end = at[at.length - 1];
      const a = from * pace, b = Math.min(to * pace, end);
      if (a >= end || b <= a) continue;
      let i = 1;
      if (a > 0) {
        // the segment `a` falls in, by bisection
        let lo = 1, hi = at.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (at[mid] > a) hi = mid; else lo = mid + 1;
        }
        i = lo;
      }
      const point = (s: number, k: number) => {
        const t = (s - at[k - 1]) / (at[k] - at[k - 1] || 1);
        return [
          pts[k * 2 - 2] + (pts[k * 2] - pts[k * 2 - 2]) * t,
          pts[k * 2 - 1] + (pts[k * 2 + 1] - pts[k * 2 - 1]) * t,
        ] as const;
      };
      ctx.moveTo(...point(a, i));
      for (; i < at.length && at[i] < b; i++) ctx.lineTo(pts[i * 2], pts[i * 2 + 1]);
      if (i < at.length) ctx.lineTo(...point(b, i));
    }
  }
  ctx.stroke();
}

/** Strokes the finished drawing, path by path as an SVG would paint it. */
export function strokeAll(pen: Pen, art: LineArt) {
  const { ctx } = pen;
  take(ctx, pen);
  for (const lines of art.paths) {
    ctx.beginPath();
    for (const { pts, closed } of lines) {
      ctx.moveTo(pts[0], pts[1]);
      const n = pts.length - (closed ? 2 : 0);
      for (let i = 2; i < n; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      if (closed) ctx.closePath();
    }
    ctx.stroke();
  }
}

/** The draw-in's pace: CSS's cubic-bezier(0.45, 0, 0.25, 1), solved for x. */
export function drawEase(x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const curve = (t: number, p: number, q: number) => 3 * (1 - t) * (1 - t) * t * p + 3 * (1 - t) * t * t * q + t * t * t;
  let lo = 0, hi = 1;
  for (let k = 0; k < 20; k++) {
    const mid = (lo + hi) / 2;
    if (curve(mid, 0.45, 0.25) < x) lo = mid; else hi = mid;
  }
  return curve((lo + hi) / 2, 0, 1);
}
