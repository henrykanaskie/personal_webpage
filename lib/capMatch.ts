// ─── Capacitor matching ─────────────────────────────────────────────────────
// The scoring from github.com/henrykanaskie/Cap_Match_Net (match.py), in the
// browser. The Python version hands the rules to Google's CP-SAT solver; a demo
// drawer is small enough to try every combination, so this does, and the two
// agree (test/capmatch.test.mjs, 200 random cases).
//
// Four capacitors: A beside C, B beside D, and the two pairs in series.
// All arithmetic is in whole hundredths of a picofarad, as in the original.

export interface Match {
  a: number;
  b: number;
  c: number;
  d: number;
  /** What the four make together, in pF */
  actual: number;
  /** actual - target, in pF */
  error: number;
  /** Whether it lands inside the allowed error */
  inRange: boolean;
  /** How unlike the parts within each pair are, as a percentage */
  mismatchAC: number;
  mismatchBD: number;
  /** The penalty being minimized */
  score: number;
}

const SCALE = 100;
const GUARD = 100;
const OUTSIDE = 1e12;
const LOPSIDED = 1e6;
const SPREAD = 1000;
/** match.py's integer ceiling, which quietly rules out the largest pairs */
const PUBLISHED_LIMIT = 1e12;

const scaled = (pf: number) => Math.trunc(pf * SCALE);

/** Scores one choice of four (scaled) values. Null where match.py's own limits exclude it. */
function rate(a: number, b: number, c: number, d: number, target: number, tolerance: number, ceiling: number | null): Match | null {
  const ac = a + c;
  const bd = b + d;
  const total = ac + bd;
  const top = ac * bd * GUARD;
  if (ceiling !== null && (total > ceiling || top > PUBLISHED_LIMIT)) return null;
  const made = Math.floor(top / total);
  const miss = Math.abs(made - target * GUARD);
  const outside = miss > tolerance * GUARD;
  const mismatchAC = Math.floor((Math.abs(a - c) * GUARD) / ac);
  const mismatchBD = Math.floor((Math.abs(b - d) * GUARD) / bd);
  const unbalance = Math.floor((Math.abs(ac - bd) * GUARD) / total);
  // A matched pair shouldn't be the larger half when the other pair is mismatched
  const lopsided = (a === c && b !== d && ac > bd) || (b === d && a !== c && bd > ac);
  const score =
    (outside ? OUTSIDE + miss * SCALE : miss) + (lopsided ? LOPSIDED : 0) + SPREAD * (mismatchAC + mismatchBD + unbalance);
  return {
    a: a / SCALE,
    b: b / SCALE,
    c: c / SCALE,
    d: d / SCALE,
    actual: made / (SCALE * GUARD),
    error: (made - target * GUARD) / (SCALE * GUARD),
    inRange: !outside,
    mismatchAC,
    mismatchBD,
    score,
  };
}

/** Scores four values chosen by hand. */
export function scoreChoice([a, b, c, d]: [number, number, number, number], target: number, tolerance: number): Match {
  return rate(scaled(a), scaled(b), scaled(c), scaled(d), scaled(target), scaled(tolerance), null)!;
}

/**
 * The best four parts from a drawer, each value usable more than once.
 * `published` keeps two limits match.py has by accident: the four can't add up
 * to more than one of everything in the drawer, and very large pairs are left
 * out. The demo lifts both.
 */
export function bestMatch(drawer: number[], target: number, tolerance: number, { published = false } = {}): Match | null {
  const values = [...new Set(drawer.map(scaled))].filter((v) => v > 0).sort((x, y) => x - y);
  const ceiling = published ? drawer.reduce((sum, v) => sum + scaled(v), 0) : null;
  const t = scaled(target);
  const tol = scaled(tolerance);
  const pairs: [number, number][] = [];
  for (let i = 0; i < values.length; i++) for (let j = i; j < values.length; j++) pairs.push([values[i], values[j]]);
  let best: Match | null = null;
  // Swapping the two pairs changes nothing, so each couple of pairs is tried once
  for (let p = 0; p < pairs.length; p++)
    for (let q = p; q < pairs.length; q++) {
      const m = rate(pairs[p][0], pairs[q][0], pairs[p][1], pairs[q][1], t, tol, ceiling);
      if (m && (!best || m.score < best.score)) best = m;
    }
  return best;
}
