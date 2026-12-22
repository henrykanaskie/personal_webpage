"""Slims a drawing's paths without changing how it looks at the size the site
draws it. Used by convert.py on every drawing.

The site draws one unit at about half a CSS pixel (one device pixel on a
retina screen) with a stroke 0.8 of a unit wide, and repaints every segment on
every frame while a drawing draws itself. The tracer writes curves to 0.01 of
a unit, and outlines each region of ink on its own, so neighbouring regions
trace their shared edge twice. Three passes:

1. Curves become polylines, simplified to within TOLERANCE of the original.
2. A stretch of line that runs along a line already kept (within COVER) is
   dropped: it paints the same pixels again. Bigger outlines are kept first.
3. Points snap to 1/GRID of a unit and are written as relative moves.

Standard library only, and deterministic: the same input gives the same file.
"""

import math
import re

TOLERANCE = 0.3   # how far a simplified line may stray from the traced one
COVER = 0.45      # a line this close to a kept one is the same line
STEP = 0.3        # how finely lines are sampled for the overlap test
MIN_RUN = 1.5     # an uncovered stretch shorter than this isn't worth a stroke
MAX_GAP = 3.0     # a covered stretch shorter than this is kept, to avoid breaks
GRID = 2

TOKEN = re.compile(r"[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
ARGS = {"M": 2, "L": 2, "H": 1, "V": 1, "Q": 4, "C": 6, "A": 7, "Z": 0}


def _arc(p, rx, ry, rot, large, sweep, q):
    """An SVG arc as points after p (the spec's endpoint-to-centre conversion)."""
    if p == q:
        return []
    rx, ry = abs(rx), abs(ry)
    if rx < 1e-9 or ry < 1e-9:
        return [q]
    c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    dx, dy = (p[0] - q[0]) / 2, (p[1] - q[1]) / 2
    x, y = c * dx + s * dy, c * dy - s * dx
    k = (x / rx) ** 2 + (y / ry) ** 2
    if k > 1:
        rx, ry = rx * math.sqrt(k), ry * math.sqrt(k)
    d = (rx * y) ** 2 + (ry * x) ** 2
    f = math.sqrt(max(0.0, ((rx * ry) ** 2 - d) / d)) if d else 0.0
    if bool(large) == bool(sweep):
        f = -f
    cx, cy = f * rx * y / ry, -f * ry * x / rx
    ox, oy = c * cx - s * cy + (p[0] + q[0]) / 2, s * cx + c * cy + (p[1] + q[1]) / 2
    a = math.atan2((y - cy) / ry, (x - cx) / rx)
    b = math.atan2((-y - cy) / ry, (-x - cx) / rx) - a
    if sweep and b < 0:
        b += 2 * math.pi
    elif not sweep and b > 0:
        b -= 2 * math.pi
    # chords within 0.05 of the arc
    r = max(rx, ry)
    n = max(1, math.ceil(abs(b) / (2 * math.acos(max(0.0, 1 - 0.05 / max(r, 0.06))))))
    pts = []
    for i in range(1, n):
        t = a + b * i / n
        u, v = rx * math.cos(t), ry * math.sin(t)
        pts.append((c * u - s * v + ox, s * u + c * v + oy))
    return pts + [q]


def _bezier(ctrl):
    span = sum(math.dist(a, b) for a, b in zip(ctrl, ctrl[1:]))
    n = max(1, min(64, math.ceil(math.sqrt(span) * 1.5)))
    out = []
    for i in range(1, n + 1):
        pts, t = ctrl, i / n
        while len(pts) > 1:
            pts = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(pts, pts[1:])]
        out.append(pts[0])
    return out


def outlines(d):
    """A path as polylines. Reads absolute and relative commands."""
    toks, i, cmd = TOKEN.findall(d), 0, None
    out, cur, p, start = [], [], (0.0, 0.0), (0.0, 0.0)
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]
            i += 1
        op = cmd.upper()
        if op not in ARGS:
            raise ValueError(f"unsupported path command {cmd}")
        if op == "Z":
            if cur and p != start:
                cur.append(start)
            p, cmd = start, None
            if i < len(toks) and not toks[i].isalpha():
                raise ValueError("numbers after Z")
            continue
        a = [float(t) for t in toks[i:i + ARGS[op]]]
        if len(a) < ARGS[op]:
            raise ValueError(f"path ends inside {cmd}")
        i += ARGS[op]
        ox, oy = p if cmd.islower() else (0.0, 0.0)
        if op == "M":
            p = start = (a[0] + ox, a[1] + oy)
            cur = [p]
            out.append(cur)
            cmd = "l" if cmd == "m" else "L"
            continue
        if not cur or (cur[-1] != p):
            cur = [p]
            out.append(cur)
        if op == "L":
            pts = [(a[0] + ox, a[1] + oy)]
        elif op == "H":
            pts = [(a[0] + ox, p[1])]
        elif op == "V":
            pts = [(p[0], a[0] + oy)]
        elif op == "A":
            pts = _arc(p, *a[:5], (a[5] + ox, a[6] + oy))
        else:
            pts = _bezier([p] + [(a[j] + ox, a[j + 1] + oy) for j in range(0, len(a), 2)])
        if pts:
            cur += pts
            p = pts[-1]
    return [o for o in out if len(o) > 1]


def _length(pts):
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def _simplify(pts, tol):
    """Ramer-Douglas-Peucker; a closed outline is split at its farthest point."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        (ax, ay), (bx, by) = pts[i], pts[j]
        dx, dy = bx - ax, by - ay
        l2, far, at = dx * dx + dy * dy, tol, None
        for k in range(i + 1, j):
            x, y = pts[k][0] - ax, pts[k][1] - ay
            t = max(0.0, min(1.0, (x * dx + y * dy) / l2)) if l2 else 0.0
            e = math.hypot(x - t * dx, y - t * dy)
            if e > far:
                far, at = e, k
        if at is not None:
            keep[at] = True
            stack += [(i, at), (at, j)]
    return [q for q, k in zip(pts, keep) if k]


def _resample(pts):
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        n = max(1, math.ceil(math.dist(a, b) / STEP))
        out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out


class _Ink:
    """The lines kept so far, bucketed so a point can be tested for one nearby.
    Each sample carries its direction: a line crossing another isn't covered."""

    def __init__(self):
        self.cells = {}

    def add(self, pts):
        for a, b in zip(pts, pts[1:]):
            l = math.dist(a, b) or 1
            self.cells.setdefault((int(a[0] // COVER), int(a[1] // COVER)), []).append(
                (a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l))

    def covers(self, p, ux, uy):
        cx, cy = int(p[0] // COVER), int(p[1] // COVER)
        for i in (cx - 1, cx, cx + 1):
            for j in (cy - 1, cy, cy + 1):
                for x, y, vx, vy in self.cells.get((i, j), ()):
                    if (x - p[0]) ** 2 + (y - p[1]) ** 2 <= COVER * COVER and abs(ux * vx + uy * vy) > 0.8:
                        return True
        return False


def _fresh(pts, ink):
    """The stretches of a line that aren't already drawn."""
    s = _resample(pts)
    hit = []
    for a, b in zip(s, s[1:]):
        l = math.dist(a, b) or 1
        hit.append(ink.covers(a, (b[0] - a[0]) / l, (b[1] - a[1]) / l))
    if not any(hit):
        return [s]
    runs, i = [], 0
    while i < len(hit):
        if hit[i]:
            i += 1
            continue
        j = i
        while j < len(hit) and not hit[j]:
            j += 1
        if runs and _length(s[runs[-1][1]:i + 1]) < MAX_GAP:
            runs[-1][1] = j
        else:
            runs.append([i, j])
        i = j
    return [s[a:b + 1] for a, b in runs if _length(s[a:b + 1]) >= MIN_RUN]


def _num(n):
    """An integer count of grid steps, as short as SVG allows."""
    s = f"{n / GRID:g}"
    return s.replace("0.", ".", 1) if s.startswith(("0.", "-0.")) else s


def _write(lines):
    """Relative polylines; each path starts absolute, as its position does."""
    out, at = "", None
    for pts in lines:
        g = [(round(x * GRID), round(y * GRID)) for x, y in pts]
        g = [q for i, q in enumerate(g) if i == 0 or q != g[i - 1]]
        if len(g) < 2:
            continue
        closed = len(g) > 3 and g[0] == g[-1]
        if closed:
            g.pop()
        move = "M" if at is None else "m"
        nums, prev = [], at or (0, 0)
        for x, y in g:
            nums += [_num(x - prev[0]), _num(y - prev[1])]
            prev = (x, y)
            if move == "M" and len(nums) == 2:
                nums.append("l")
        body = ""
        for n in nums:
            body += n if not body or n == "l" or n[0] == "-" or body[-1] == "l" else " " + n
        out += move + body + ("z" if closed else "")
        at = g[0] if closed else prev
    return out


def slim(paths):
    """The drawing's paths, slimmed; still one path per path given."""
    flat = [(i, o) for i, d in enumerate(paths) for o in outlines(d)]
    order = sorted(range(len(flat)), key=lambda k: -_length(flat[k][1]))
    ink, kept = _Ink(), {}
    for k in order:
        fresh = _fresh(flat[k][1], ink)
        for run in fresh:
            ink.add(run)
        kept[k] = [_simplify(run, TOLERANCE) for run in fresh]
    grouped = [[] for _ in paths]
    for k, (i, _) in enumerate(flat):
        grouped[i] += kept[k]
    return [d for d in map(_write, grouped) if d]
