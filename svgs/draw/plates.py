"""The drawings made from 3D models (plate.py), each one scene that shows what its
project does.

    python svgs/draw/plates.py trashBot       # writes svgs/svg_data/trashBot.svg
    python svgs/draw/plates.py --all

Then python svgs/convert.py <name>, like any other drawing.
"""

import math
import sys
from pathlib import Path

import numpy as np
from scipy.interpolate import CubicSpline
from shapely.geometry import LineString, Point, Polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
from plate import (Plate, along, ball, box, circle, dashes, fill, frame, lathe, loft, prism, rod, rows, rrect,  # noqa: E402
                   solid_of, surface, text, to3, tube, unit)

OUT = Path(__file__).resolve().parent.parent / "svg_data"
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)


def shift(x=0, y=0, z=0):
    return frame((x, y, z))


def smooth(pts, n):
    """A curve through the points."""
    p = np.asarray(pts, float)
    closed = np.allclose(p[0], p[-1])
    at = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    return CubicSpline(at, p, bc_type="periodic" if closed else "natural")(np.linspace(0, at[-1], n))


def screwheads(s, M, pts, r=0.7):
    for x, y in pts:
        s.mark([circle(r, x, y, 16), np.array([(x - r * 0.6, y - r * 0.6), (x + r * 0.6, y + r * 0.6)])], at=M)


def recycling(r):
    """The three chasing arrows, each folded over a corner of the triangle."""
    out = []
    for t in (90, 210, 330):
        a = math.radians(t)
        R = np.array([(math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))])     # out from the middle, and round
        flat = lambda *p: np.array(p) * r @ R
        # the band runs up one side, folds at the corner and ends in an arrowhead on the next
        out.append(flat((0.18, -0.50), (0.44, -0.66), (0.86, -0.16), (0.86, 0.16), (0.70, 0.35), (0.84, 0.47), (0.40, 0.58), (0.30, 0.10), (0.44, 0.20), (0.56, 0.05), (0.56, -0.04), (0.18, -0.50)))
        out.append(flat((0.56, -0.04), (0.86, -0.16)))
    return out


# ── TrashBot: the handover ───────────────────────────────────────────────────
# A person holds out a bottle. The arm's wrist camera has found it (the box
# round it), the gripper is open and closing in, and the two bins it will choose
# between are waiting.


def capsule(p, a, b, ra, rb):
    """Distance to a bone with a radius at each end."""
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    t = np.clip((p - a) @ d / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)


def blend(ds, k):
    """Distances joined softly, as skin joins fingers to a palm."""
    return -k * np.log(sum(np.exp(-np.clip(d / k, -60, 60)) for d in ds))


def trashBot():
    s = Plate(azimuth=-62, elevation=17, distance=330, seed=3)
    # the table it all stands on
    s.add(box(118, 74, 4, r=7, chamfer=0.8, hatch=("dir", (1, 0.2, 1), 2.2)).moved(shift(36, -16, -4)))
    # the arm: seven joints, drums across each bend, one moulded link into the next
    s.add(box(30, 26, 2.4, r=3, chamfer=0.5).moved(shift(-4, 0, 0)))
    screwheads(s, shift(-4, 0, 2.42), [(-12, -10), (12, -10), (12, 10), (-12, 10)], 1.0)
    s.add(lathe([(10.5, 0), (10.5, 4), (9.4, 6.5), (8.8, 17), (9.2, 20), (9.2, 23), (8.6, 24)], count=52).moved(shift(0, 0, 2.4)))
    sh, el, wr = np.array((0, 0, 37.0)), np.array((9.0, 0, 73.0)), np.array((47.0, 0, 70.0))

    def drum(c, r, w):
        s.add(lathe([(r * 0.9, 0), (r, 1.0), (r, w - 1.0), (r * 0.9, w)], count=44).moved(frame(np.add(c, (0, w / 2, 0)), X, Z)))
        s.add(prism(circle(r * 0.84, n=40)[:-1], 0.9, chamfer=0.3, hatch=None).moved(frame(np.add(c, (0, -w / 2 - 0.02, 0)), X, Z)))
        face = frame(np.add(c, (0, -w / 2 - 0.95, 0)), X, Z)
        s.mark([circle(r * 0.7), circle(r * 0.62), circle(r * 0.24)], at=face)
        screwheads(s, face, [(r * 0.45 * math.cos(t), r * 0.45 * math.sin(t)) for t in np.arange(6) * math.pi / 3], r * 0.07)

    s.add(tube([(0, 0, 26), (0, 0, 31), sh], [8.4, 8.6, 8.4], n=40))
    drum(sh, 9.6, 21)
    s.add(tube([sh + (0.5, 0, 5), sh + (-1.5, 0, 16), el + (-5, 0, -10), el], [7.8, 7.4, 6.8, 7.0], n=40, smooth=26, gap=1.5))
    drum(el, 8.4, 19)
    s.add(tube([el + (3, 0, 0), el + (14, 0, 5.5), wr + (-11, 0, 4), wr], [6.6, 6.4, 5.4, 5.6], n=40, smooth=26, gap=1.5))
    drum(wr, 7.0, 16)
    # its cable, clipped along the back
    s.add(tube([(-9, 3, 8), (-13, 3, 26), (-12, 3, 44), (-6, 3, 64), (4, 3, 83), (18, 3, 87), (34, 3, 82), (45, 3, 78)], 1.1, n=12, smooth=70, hatch=False))
    for c in ((-12.4, 3, 42), (3.6, 3, 82.8), (30, 3, 83.6)):
        s.add(ball(1.9, c, n=14, gap=5))
    # flange, hand and its two fingers, open on either side of the bottle
    aim = unit((1, 0, -0.16))
    fl = wr + aim * 6
    s.add(rod(fl, fl + aim * 5, 5.0, count=36), rod(fl + aim * 5, fl + aim * 6.6, 6.2, count=40))
    M = along(fl + aim * 6.6, fl + aim * 20)
    s.add(box(8.5, 25, 8.5, r=2.2, chamfer=0.7, hatch=("dir", (0, 1, 0.5), 1.6)).moved(M))
    for side in (-1, 1):
        s.add(box(4.4, 3.2, 4.0, r=0.6).moved(M @ shift(0, side * 8.6, 8.5)))
        s.add(box(3.4, 2.0, 11, r=0.5, hatch=("dir", (0, 0, 1), 1.5)).moved(M @ shift(0, side * 8.0, 12)))
        s.mark([rrect(2.6, 0.9, 0.2)], at=M @ shift(0, side * 8.0, 23.02))
    # the wrist camera above the hand
    C = M @ shift(-7.4, 0, 2.0)
    s.add(box(5.6, 13, 5.6, r=1.4, chamfer=0.4, hatch=("dir", (0, 1, 1), 1.5)).moved(C))
    for y in (-3.6, 3.6):
        s.add(lathe([(1.9, 0), (1.9, 1.3), (1.2, 1.3), (1.2, 0.9), (0, 0.9)], n=40, count=18).moved(C @ shift(0, y, 5.6)))
    # the bottle
    bt = np.array((84.0, 0, 34.0))
    prof = [(0, 0), (4.6, 0), (5.4, 1.2), (5.4, 4), (5.0, 5), (5.4, 6), (5.4, 9), (5.0, 10), (5.4, 11), (5.4, 20), (5.0, 21), (5.4, 22), (5.2, 25), (4.2, 29), (2.4, 32.5), (2.1, 34), (2.6, 34.2), (2.6, 35)]
    s.add(lathe(prof, rings=[1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 15, 16, 17], count=30).moved(shift(*bt)))
    s.add(lathe([(2.7, 0), (2.7, 3.2), (2.3, 3.6)], count=34, n=60).moved(shift(*(bt + (0, 0, 35)))))
    # the hand holding it out: a palm behind, fingers round the front
    f = []
    palm = lambda p: blend([capsule(p, (96, 3, 41), (96, 3, 53), 4.4, 4.8), capsule(p, (92, 6.5, 42), (92, 6.5, 53), 3.0, 3.2)], 1.2)
    bones = []
    for k, z in enumerate((39.5, 44.0, 48.5, 53.0)):
        r = (1.75, 2.0, 2.05, 1.9)[k]
        bones.append([((93, 7.2, z), (85.5, 8.6, z + 0.2), r * 1.15, r), ((85.5, 8.6, z + 0.2), (78.0, 5.0, z), r, r * 0.95), ((78.0, 5.0, z), (77.0, -1.6, z - 0.2), r * 0.95, r * 0.82)])
    thumb = [((95, -0.5, 51), (89.5, -6.4, 54.5), 2.9, 2.5), ((89.5, -6.4, 54.5), (82.5, -7.6, 56.0), 2.4, 2.0)]
    fore = lambda p: capsule(p, (98, 3, 46), (116, 4, 41), 4.3, 5.2)
    field = lambda p: blend([palm(p), fore(p)] + [capsule(p, *b) for fin in bones for b in fin] + [capsule(p, *b) for b in thumb], 0.75)
    s.add(solid_of(field, (72, -12, 32), (118, 14, 62), 0.7, ("dir", (1, 0.25, 0.3), 1.5)))
    s.add(tube([(110, 3.7, 42.8), (122, 4.2, 39.5), (134, 5, 35)], [7.6, 8.6, 9.4], n=48, smooth=20, gap=1.7))
    s.add(tube([(108.6, 3.6, 43.2), (112.6, 3.8, 42.0)], [8.4, 8.5], n=48, gap=1.2))
    # what the camera sees: the box it puts round the bottle
    F = frame((84, -8.5, 53), X, Z)
    w, h = 11.5, 22.5
    for sx in (-1, 1):
        for sy in (-1, 1):
            for off in (0, 0.55):
                s.mark([np.array([(sx * (w + off), sy * (h + off - 7)), (sx * (w + off), sy * (h + off)), (sx * (w + off - 7), sy * (h + off))])], at=F, free=True)
    # the two bins, recycling and trash
    for x, kind in ((30, "recycle"), (66, "trash")):
        o = np.array((x, -34, 0.0))
        R = [to3(rrect(a, b, 3), z) for a, b, z in ((21, 17, 0), (26, 21, 30), (28.4, 23.4, 30), (28.4, 23.4, 32.6), (25.4, 20.4, 32.6), (24.6, 19.6, 27), (23.2, 18.4, 16))]
        bin_ = loft(R, edges=(0, 1, 2, 3, 4), hatch=("dir", (1, 0.35, 0.0), 1.9))
        s.add(bin_.moved(shift(*o)))
        up = unit((0, -2.0, 30))
        plate = frame(o + (0, -9.45, 15.5), X, up)
        s.add(prism(rrect(17.5, 17.5, 1.5), 0.5, hatch=None).moved(plate))
        face = plate @ shift(0, 0, 0.55)
        sign = []
        if kind == "recycle":
            sign = recycling(7.4)
        else:
            sign += [np.array([(-4, 3.4), (-3.2, -6), (3.2, -6), (4, 3.4), (-4, 3.4)]), rrect(10, 1.6, 0.4, 0, 4.4), rrect(3.6, 1.6, 0.4, 0, 6.0)]
            sign += [np.array([(v, 2), (v * 0.85, -4.6)]) for v in (-2, 0, 2)]
        s.mark(sign, at=face)
    # rubbish already sorted
    s.add(lathe([(0, 0), (2.6, 0), (3.1, 0.8), (3.1, 9.4), (2.5, 10.4), (2.5, 10.9), (0, 10.9)], count=26).moved(frame((25, -36, 26), (1, 0.2, 0.5), (0, 1, 0.1))))
    s.add(box(9, 7, 11, hatch=("dir", (1, 1, 0.3), 1.6)).moved(frame((64, -33, 25), (1, 0.4, 0.25), (-0.4, 1, 0.2))))
    return s


# ── Research Brain: a page that joins the map ───────────────────────────────
# An open paper with a passage highlighted and a note beside it. The passage
# lifts off as a strand into the library above, where each paper is a point near
# the ones it is about the same thing as, and the whole map has the folds of a
# brain.


def researchBrain():
    s = Plate(azimuth=-76, elevation=17, distance=330, seed=5)
    rng = np.random.default_rng(11)
    # the open journal: two pages that rise from the spine and fall to the edge
    W, D = 50.0, 62.0
    lift = lambda u: 7.5 * (1 - math.exp(-u * 9)) * (1 - 0.72 * u ** 1.5) + 1.2

    def page(side, dz=0.0, shrink=0.0):
        fn = lambda u, v: np.array((side * (u * (W - shrink)), (v - 0.5) * (D - shrink), lift(u) + dz))
        us, vs = np.linspace(0, 1, 40), np.linspace(0, 1, 30)
        rim = [[fn(u, 0) for u in us], [fn(u, 1) for u in us], [fn(1, v) for v in vs]]
        return surface(fn, us, vs, edges=[np.array(r) for r in rim], hatch=("dir", (1, 0, 0.0), 1.9)), fn

    for side in (-1, 1):
        # the block of pages under the top one
        prof = [(side * u * W, lift(u) - 0.12) for u in np.linspace(0, 1, 30)] + [(side * (W + 0.8), 0.2), (0, 0.2)]
        ring = np.array(prof if side < 0 else prof[::-1])
        a = [np.array((x, -D / 2, z)) for x, z in ring]
        b = [np.array((x, D / 2, z)) for x, z in ring]
        block = loft([np.array(a), np.array(b)], edges=(0, 1), hatch=None)
        s.add(block)
        for k in range(1, 6):
            s.mark([np.array([(side * u * (W + 0.8 * k / 6), -D / 2 - 0.05, 0.2 + (lift(u) - 0.3) * (1 - k / 6)) for u in np.linspace(0.06, 1, 24)])])
        top, fn = page(side)
        s.add(top)
        s.add(box(W + 2.2, D + 3.4, 0.9, r=1, hatch=None).moved(shift(side * (W / 2 + 0.9), 0, -0.8)))

    def on(side, x, y):
        """A point of the page from its column coordinates: x 0..1 from the outer or inner edge, y 0..1 from the top."""
        u = x if side > 0 else 1 - x
        return np.array((side * u * W, D / 2 - y * D, lift(u) + 0.16))

    def line(side, x0, x1, y, n=14):
        return np.array([on(side, x, y) for x in np.linspace(x0, x1, n)])

    # left page: title, authors, a figure, two columns; right page: text with a highlight, a chart, notes
    for k, (x0, x1) in enumerate(((0.10, 0.84), (0.10, 0.62))):
        for d in (0, 0.010, 0.020):
            s.mark([line(-1, x0, x1, 0.085 + k * 0.05 + d)])
    s.mark([line(-1, 0.10, 0.50, 0.215), line(-1, 0.10, 0.84, 0.245)])
    hi = (0.36, 0.52)
    for side, cols, y0, y1, skip in ((-1, ((0.10, 0.44), (0.50, 0.84)), 0.29, 0.94, (1, 0.29, 0.60)), (1, ((0.14, 0.50), (0.56, 0.92)), 0.08, 0.94, (1, 0.56, 0.95))):
        for c, (x0, x1) in enumerate(cols):
            y = y0
            while y < y1:
                if not (c == skip[0] and skip[1] - 0.01 < y < skip[2]):
                    x = x0
                    end = x1 if rng.random() > 0.16 else x0 + (x1 - x0) * rng.uniform(0.4, 0.8)
                    while x < end - 0.02:
                        w = min(rng.uniform(0.05, 0.13), end - x)
                        s.mark([line(side, x, x + w, y, 5)])
                        x += w + 0.018
                y += 0.0335
    # figure on the left page: axes and a falling curve; on the right: a small network
    q = lambda fx, fy, side=-1, x0=0.50, x1=0.84, yt=0.30, yb=0.585: on(side, x0 + (x1 - x0) * fx, yb + (yt - yb) * fy)
    s.mark([np.array([q(0.06, 0.96), q(0.06, 0.08), q(0.98, 0.08)])])
    s.mark([np.array([q(0.1 + 0.85 * t, 0.16 + 0.72 * math.exp(-t * k)) for t in np.linspace(0, 1, 24)]) for k in (4.2, 1.9)])
    net = [(0.1, 0.25), (0.1, 0.75), (0.45, 0.12), (0.45, 0.5), (0.45, 0.88), (0.85, 0.34), (0.85, 0.66)]
    r = lambda p: q(*p, side=1, x0=0.57, x1=0.91, yt=0.60, yb=0.90)
    for a in range(7):
        for b in range(a + 1, 7):
            if net[a][0] < net[b][0] and net[b][0] - net[a][0] < 0.5:
                s.mark([np.array([r(net[a]), r(net[b])])])
    for p in net:
        s.add(ball(1.0, r(p) + (0, 0, 0.4), n=12, gap=5))
    # the highlight: a band over four lines, drawn as a marker leaves it
    for k in range(13):
        y = hi[0] - 0.012 + (hi[1] - hi[0]) * k / 12
        s.mark([line(1, 0.135, 0.505, y, 8)])
    s.mark([np.array([on(1, 0.13, hi[0] - 0.02), on(1, 0.51, hi[0] - 0.02), on(1, 0.51, hi[1]), on(1, 0.13, hi[1]), on(1, 0.13, hi[0] - 0.02)])])
    # a pen and a sticky note
    nib = on(1, 0.515, hi[1] + 0.02) + (0, 0, 0.5)
    ax = unit((0.62, -0.42, 0.62))
    s.add(lathe([(0.25, 0), (1.5, 4.5), (1.9, 5), (1.9, 30), (1.6, 31), (1.6, 33), (0.6, 34)], rings=[1, 2, 3, 4, 5], count=22).moved(along(nib, nib + ax)))
    s.add(box(1.0, 0.5, 11, hatch=None).moved(along(nib + ax * 20, nib + ax * 30) @ shift(0, -2.2, 0)))
    N = frame(on(-1, 0.20, 0.74) + (0, 0, 0.5), (1, 0.12, 0.10), (-0.12, 1, 0.0))
    s.add(box(15, 14, 0.25, hatch=None).moved(N))
    for k in range(4):
        w = (11, 10, 11, 6)[k]
        t = np.linspace(0, 1, 26)
        s.mark([np.stack([-5.5 + w * t, 4 - 2.7 * k + 0.45 * np.sin(t * (17 + 3 * k))], 1)], at=N @ shift(0, 0, 0.3))

    # the map above, in a brain's outline seen from its left side
    C = np.array((2.0, 0.0, 66.0))
    face = frame(C, s.right, np.cross(s.back, s.right))
    lobe = smooth([(-38, -2), (-39, 7), (-35.5, 16.5), (-28, 23.5), (-16, 28.5), (-3, 30), (11, 29), (23, 24.5), (32, 16.5), (36.5, 6), (35, -5), (28, -11), (17, -12), (7, -13), (-3, -16), (-14, -19), (-24, -17.5), (-29.5, -12), (-32, -8), (-38, -2)], 240)
    folds = [
        ([(1.5, 31), (3.5, 22), (-1, 16), (1.5, 9), (-2, 2.5)], 0.75),                                 # the central fold
        ([(-33, -8.5), (-24, -7.5), (-13, -5.5), (-3, -3), (7, 1), (15, 2.5)], 0.95),                    # the side fold
        ([(-10.5, 30), (-8.5, 22), (-12.5, 15), (-10, 8), (-13.5, 1)], 0.6),
        ([(-22, 27), (-20.5, 19.5), (-25, 13.5), (-22, 6), (-25, 0)], 0.6),
        ([(-39, 12), (-32.5, 11), (-30, 5), (-33, -1)], 0.6),
        ([(13, 30), (13, 22), (9, 16), (12.5, 9)], 0.6),
        ([(25, 25), (21.5, 17), (25, 10.5), (20.5, 4), (24, -3)], 0.6),
        ([(36, 12), (30.5, 9), (31.5, 1), (28, -5)], 0.6),
        ([(-23, -19), (-20, -13.5), (-9, -11.5), (2, -8), (12, -6), (21, -7.5)], 0.6),
    ]
    grooves = [LineString(smooth(f, 70)) for f, _ in folds]
    # each fold cut out as a groove, so the edge dips where one runs over it
    region = Polygon(lobe)
    for g, (_, w) in zip(grooves, folds):
        region = region.difference(g.buffer(w))
    region = region.buffer(-0.8).buffer(0.8)
    leaf = Polygon(smooth([(8, -14.5), (17, -13.6), (27, -12.6), (30.5, -16), (28, -21.5), (20, -24.5), (12, -22.5), (8.5, -18.5), (8, -14.5)], 90))
    shapes = [np.array(r.coords) for g in (region.geoms if region.geom_type == "MultiPolygon" else [region]) for r in [g.exterior, *g.interiors]] + [np.array(leaf.exterior.coords)]
    for k in range(1, 7):                                                                   # the leaves of the cerebellum
        cut = LineString(smooth([(6, -13.2 - 1.5 * k), (16, -14.4 - 1.72 * k), (26, -12.9 - 1.5 * k), (33, -10.8 - 1.2 * k)], 40)).intersection(leaf.buffer(-0.7))
        shapes += [np.array(g.coords) for g in getattr(cut, "geoms", [cut]) if g.length > 2]
    # papers, spread evenly inside but leaving the folds clear
    pts = []
    tries = 0
    while len(pts) < 105 and tries < 60000:
        tries += 1
        p = rng.uniform((-38, -22), (37, 30))
        P = Point(p)
        if region.contains(P) and region.boundary.distance(P) > 1.75 and all(np.hypot(*(p - o)) > 4.1 for o in pts):
            pts.append(p)
    pts = np.array(pts)
    dome = lambda p: 7.0 * math.sqrt(max(0.0, 1 - (p[0] / 42) ** 2 - ((p[1] - 4) / 33) ** 2))          # it bulges toward the reader
    at3 = lambda p, up=0.0: (face @ np.array((p[0], p[1], dome(p) + up, 1)))[:3]
    big = set(rng.choice(len(pts), 15, replace=False).tolist())
    size = [1.35 if i in big else 0.8 for i in range(len(pts))]
    for i, p in enumerate(pts):
        s.add(ball(size[i], at3(p), n=16, gap=size[i] / 2.2))
    for i in range(len(pts)):
        d = np.hypot(*(pts - pts[i]).T)
        for j in np.argsort(d)[1:5]:
            seg = LineString([pts[i], pts[j]])
            if i < j and d[j] < 11 and region.buffer(-0.4).contains(seg):
                s.mark([np.array([at3(pts[i]), at3(pts[j])])])
    s.mark([np.array([at3(p, 0.3) for p in c]) for c in shapes], free=True)
    # the passage's strand, where the brain stem would be, up into one of the papers, with its two nearest
    target = min(range(len(pts)), key=lambda i: np.hypot(*(pts[i] - (5, -9))))
    a, b = on(1, 0.32, hi[0]) + (0, 0, 0.5), at3(pts[target])
    t = np.linspace(0, 1, 60)[:, None]
    for off in (-0.28, 0.28):
        c1, c2 = a + (0, 0, 24), b + (3, 0, -20)
        curve = (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t ** 2 * c2 + t ** 3 * b
        s.mark([curve + s.right * off])
    for u in (0.22, 0.45, 0.68):
        k = int(u * 59)
        s.add(ball(1.1, curve[k], n=16, gap=0.6))
    s.add(ball(1.9, b, n=24, gap=0.7))
    s.mark([np.array([(face @ np.array((pts[target][0] + 3.1 * math.cos(v), pts[target][1] + 3.1 * math.sin(v), 12, 1)))[:3] for v in np.linspace(0, 2 * math.pi, 40)])], free=True)
    return s


# ── Idella: from someone's own words to one page ─────────────────────────────
# Talking into a phone; the words settle as cards, each a fact of its own; the
# ones that fit the job are pulled across on threads into a resume, and every
# line of it is ticked back to where it came from.


def idella():
    s = Plate(azimuth=-64, elevation=22, distance=360, seed=8)
    rng = np.random.default_rng(4)
    # three things standing in a row: phone, fan of cards, page
    lean = unit((0, 0.24, 1))
    # the phone, upright on a small stand
    P = frame((-58, 0, 30), X, lean)
    s.add(prism(rrect(33, 62, 5), 3.4, chamfer=0.6, hatch=None).moved(P))
    top = P @ shift(0, 0, 3.45)
    s.mark([rrect(29.6, 58.4, 3.8), rrect(8.4, 2.2, 1.1, 0, 26.4)], at=top)
    # on it, speech: a wave, and what was said in a bubble
    bub = rrect(22.5, 15.5, 2.6, 1.6, 14.0)
    s.mark([bub, np.array([(-6.5, 6.3), (-10.4, 3.8), (-8.0, 7.4)])], at=top)
    for k, w in enumerate((17, 18, 15.5, 10)):
        x = -7.4
        while x < -7.4 + w - 1:
            l = min(rng.uniform(1.8, 4.6), -7.4 + w - x)
            s.mark([np.array([(x, 19 - 3.1 * k), (x + l, 19 - 3.1 * k)])], at=top)
            x += l + 0.9
    hs = np.abs(np.sin(np.arange(17) * 0.9)) * np.exp(-((np.arange(17) - 8) / 6.0) ** 2) * 9 + 1.4
    s.mark([rrect(0.9, h, 0.4, -11.2 + 1.4 * i, -4.5) for i, h in enumerate(hs)], at=top)
    # the microphone it is listening with
    s.mark([circle(5.6, 0, -18.5), circle(6.4, 0, -18.5), rrect(2.8, 5.2, 1.4, 0, -17.3), circle(2.5, 0, -17.9, 20, 180, 360), np.array([(0, -20.4), (0, -21.8)]), np.array([(-1.5, -21.8), (1.5, -21.8)])], at=top)
    s.add(box(26, 12, 2.4, r=2.5, chamfer=0.4, hatch=("dir", (1, 0, 1), 1.9)).moved(shift(-58, -1.5, -2.4)))
    # the cards: a fan of them rising from a small tray, one fact each
    def card(M, kind, chosen):
        s.add(prism(rrect(25, 16, 1.6), 1.2, chamfer=0.2, hatch=None).moved(M))
        f = M @ shift(0, 0, 1.25)
        s.mark([rrect(6.2, 6.2, 1.2, -7.6, 2.8)], at=f)
        icon = {
            "tool": [circle(1.9, -7.6, 2.8, 24), circle(0.75, -7.6, 2.8, 14)] + [np.array([(-7.6 + 1.9 * math.cos(a), 2.8 + 1.9 * math.sin(a)), (-7.6 + 2.6 * math.cos(a), 2.8 + 2.6 * math.sin(a))]) for a in np.arange(8) * math.pi / 4],
            "count": [rrect(1.1, h, 0.1, -9.3 + 1.7 * i, 0.9 + h / 2) for i, h in enumerate((1.5, 2.6, 3.8))],
            "date": [rrect(4.2, 3.8, 0.4, -7.6, 2.6), np.array([(-9.7, 3.4), (-5.5, 3.4)]), np.array([(-8.6, 4.1), (-8.6, 5.2)]), np.array([(-6.6, 4.1), (-6.6, 5.2)])],
            "who": [circle(1.1, -7.6, 4.1, 18), circle(2.2, -7.6, 0.6, 18, 0, 180)],
            "what": [np.array([(-9.4, 2.6), (-8.2, 1.3), (-5.8, 4.4)])],
        }[kind]
        s.mark(icon, at=f)
        for k, w in enumerate((12.5, 9.5)):
            for d in ((0, 0.45) if k == 0 else (0,)):
                s.mark([np.array([(-2.4, 4.3 - 2.8 * k - d), (-2.4 + w, 4.3 - 2.8 * k - d)])], at=f)
        s.mark([np.array([(-10.4, -3.4), (10.2, -3.4)]), np.array([(-10.4, -5.6), (4.5, -5.6)])], at=f)
        if chosen:
            s.mark([rrect(23.4, 14.4, 1.1)], at=f)

    spots = [(-18, 8, 50, "tool", True), (-19, 2, 29.5, "who", False), (-17, -4, 9, "date", True), (11, 8, 57, "what", True), (10, 2, 36.5, "count", True), (12, -4, 16, "tool", False)]
    frames = []
    for x, y, z, kind, chosen in spots:
        M = frame((x, y, z), unit((1, 0.05, rng.uniform(-0.05, 0.05))), lean)
        card(M, kind, chosen)
        frames.append((M, chosen))
    # the resume
    R = frame((62, 2, 35), X, lean)
    s.add(prism(rrect(50, 66, 1.2), 0.9, chamfer=0.15, hatch=None).moved(R))
    f = R @ shift(0, 0, 0.95)
    for d in np.arange(0, 2.0, 0.5):
        s.mark([np.array([(-11, 28.2 - d), (11, 28.2 - d)])], at=f)
    s.mark([np.array([(-16, 24.0), (-5, 24.0)]), np.array([(-3.4, 24.0), (4, 24.0)]), np.array([(5.6, 24.0), (16, 24.0)]), np.array([(-21, 21.4), (21, 21.4)])], at=f)
    y, landing = 18.4, []
    for sec, n in enumerate((3, 3, 2)):
        for d in (0, 0.5, 1.0):
            s.mark([np.array([(-21, y - d), (-9 + 2 * sec, y - d)])], at=f)
        s.mark([np.array([(13, y - 0.5), (21, y - 0.5)])], at=f)
        y -= 3.8
        for k in range(n):
            s.mark([circle(0.5, -19.6, y, 10)], at=f)
            x, end = -17.4, 12.5 - (4.5 if k == n - 1 else 0) + rng.uniform(-1.5, 0.5)
            while x < end - 1:
                l = min(rng.uniform(1.8, 5), end - x)
                s.mark([np.array([(x, y), (x + l, y)])], at=f)
                x += l + 0.9
            s.mark([np.array([(16.6, y + 0.1), (17.8, y - 1.1), (20.4, y + 1.9)])], at=f)       # checked against what was said
            landing.append((f @ np.array((-22.2, y, 0.2, 1)))[:3])
            y -= 3.35
        y -= 2.0
    # threads: from what was said to each card, and from the chosen cards to their lines
    start = (top @ np.array((14.8, 12, 0.5, 1)))[:3]
    bez = lambda a, b, p, q: np.array([(1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t ** 2 * q + t ** 3 * b for t in np.linspace(0, 1, 40)])
    for i in (0, 1, 2):
        b = (frames[i][0] @ np.array((-12.7, 0, 0.5, 1)))[:3]
        s.mark([bez(start, b, start + (9, 0, 0), b - (9, 0, 0))])
        s.add(ball(0.9, b, n=12, gap=3))
    for i, j in ((3, 1), (4, 4), (0, 0), (2, 6)):
        M = frames[i][0]
        a = (M @ np.array((12.7, 0, 0.5, 1)))[:3]
        b = landing[j]
        s.mark([bez(a, b, a + (11, 0, 0), b - (11, 0, 0))])
        s.add(ball(0.9, a, n=12, gap=3), ball(0.9, b, n=12, gap=3))
    s.add(box(160, 34, 3.4, r=6, chamfer=0.7, hatch=("dir", (1, 0.3, 1), 2.4)).moved(shift(4, 0, -5.9)))
    return s


# ── Orchestrate: a team at work ──────────────────────────────────────────────
# Agents as terminals on a floor, wired as a graph. The first has finished, the
# three that waited for it are working, and the last ones are still dark: a
# finished report, a sheet of paper, rides each wire to whoever needs it next.


def orchestrate():
    s = Plate(azimuth=-74, elevation=36, distance=420, seed=2)
    rng = np.random.default_rng(7)
    s.add(box(222, 142, 4, r=10, chamfer=0.8, hatch=("dir", (1, 0.2, 1), 2.6)).moved(shift(0, 7, -4)))
    Wd, Hd, T = 37.0, 27.0, 5.0

    def agent(x, y, state):
        """A screen on a foot. Its picture faces -y."""
        s.add(box(23, 13, 1.6, r=3, chamfer=0.4, hatch=None).moved(shift(x, y, 0)))
        s.add(rod((x, y + 1, 1.6), (x, y + 1, 9), 1.9, count=18))
        M = frame((x, y + T / 2, 8 + Hd / 2), X, unit((0, 0.10, 1)))
        s.add(prism(rrect(Wd, Hd, 2.4), T, chamfer=0.7, hatch=None).moved(M))
        f = M @ shift(0, 0, T + 0.05)
        s.mark([rrect(Wd - 4, Hd - 4, 1.2)], at=f)
        if state == "done":                                                                  # a full report, and ticked
            s.mark([circle(7.4), circle(6.7), np.array([(-3.0, 0.2), (-0.8, -2.2), (3.4, 2.6)]), np.array([(-2.5, 0.7), (-0.8, -1.2), (2.9, 3.0)])], at=f)
        elif state == "work":                                                                # code being written, cursor at the end
            y0 = Hd / 2 - 4.6
            for k in range(5):
                ind = (0, 2.2, 4.4, 4.4, 2.2)[k]
                xx, end = -Wd / 2 + 4 + ind, (11, 8, 10.5, 5, 1.5)[k]
                while xx < end - 0.8:
                    l = min(rng.uniform(2.2, 5), end - xx)
                    s.mark([np.array([(xx, y0 - 3.05 * k + d), (xx + l, y0 - 3.05 * k + d)]) for d in (0, 0.5)], at=f)
                    xx += l + 1.0
            s.mark(fill(rrect(1.6, 2.4, 0.1, 3.6, y0 - 12.0), 90, 0.4) + [rrect(1.6, 2.4, 0.1, 3.6, y0 - 12.0)], at=f)
        else:                                                                               # waiting for its turn
            s.mark([circle(0.95, -4.2, 0), circle(0.95, 0, 0), circle(0.95, 4.2, 0)], at=f)
        # two lamps and a name plate under the glass
        s.mark([circle(0.55, Wd / 2 - 3.4, -Hd / 2 + 1.05, 12), circle(0.55, Wd / 2 - 5.2, -Hd / 2 + 1.05, 12), np.array([(-5, -Hd / 2 + 1.05), (5, -Hd / 2 + 1.05)])], at=f)

    at = {"a": (-88, 4), "b": (-30, 62), "c": (-30, 4), "d": (-30, -54), "e": (32, 33), "f": (32, -25), "g": (88, 4)}
    state = {"a": "done", "b": "done", "c": "work", "d": "work", "e": "wait", "f": "wait", "g": "wait"}
    wires = [("a", "b"), ("a", "c"), ("a", "d"), ("b", "e"), ("c", "e"), ("c", "f"), ("d", "f"), ("e", "g"), ("f", "g")]
    for u, v in wires:
        (x0, y0), (x1, y1) = at[u], at[v]
        x0, x1 = x0 + 13, x1 - 13
        m = (x0 + x1) / 2
        r = min(5.0, abs(y1 - y0) / 2)
        if r < 0.5:
            path = np.array([(x0, y0), (x1, y1)], float)
        else:
            k = np.sign(y1 - y0)
            path = np.concatenate([[(x0, y0)], [(m - r + r * math.sin(t), y0 + k * (r - r * math.cos(t))) for t in np.linspace(0, math.pi / 2, 9)], [(m + r - r * math.cos(t), y1 - k * (r - r * math.sin(t))) for t in np.linspace(0, math.pi / 2, 9)], [(x1, y1)]])
        # the wire is a channel let into the floor
        g = LineString(path)
        for side in (1.1, -1.1):
            o = g.offset_curve(side)
            s.mark([to3(np.array(o.coords), 0.06)])
        end = np.array(g.coords[-1])
        s.mark([to3(np.array([(end[0] - 3.4, end[1] - 2.4), (end[0], end[1]), (end[0] - 3.4, end[1] + 2.4)]), 0.06)])

    def report(x, y, turn=0.0):
        """A finished report standing on its wire."""
        M = frame((x, y, 7.6), (math.cos(turn), math.sin(turn), 0), unit((0, 0.25, 1)))
        out = np.array([(-5, -7), (5, -7), (5, 3.8), (1.8, 7), (-5, 7)], float)
        s.add(prism(out, 0.6, hatch=None).moved(M))
        f = M @ shift(0, 0, 0.65)
        s.mark([np.array([(1.8, 7), (1.8, 3.8), (5, 3.8)])] + [np.array([(-3.4, 2.4 - 2.1 * k), ((3.2, 2.4, 3.2, 0.6)[k], 2.4 - 2.1 * k)]) for k in range(4)] + [np.array([(-3.4, 4.8), (0, 4.8)]), np.array([(-3.4, 4.4), (0, 4.4)])], at=f)

    report(-59, 4)
    report(-59, -32)
    report(1, 47)
    for k, (x, y) in at.items():
        agent(x, y, state[k])
    return s


# ── GrowthApp: a record that grows ───────────────────────────────────────────
# The phone lies on its back and the home screen stands up out of it: one strand
# for each habit from the middle outward, a bead for every day it was kept, the
# newest at the tip.


def growthApp():
    s = Plate(azimuth=-66, elevation=27, distance=330, seed=6)
    rng = np.random.default_rng(21)
    s.add(prism(rrect(62, 122, 10), 6.5, chamfer=1.0, hatch=("dir", (1, 1, 0), 1.9), corners=False).moved(shift(0, 0, -6.5)))
    g = shift(0, 0, 0.06)
    s.add(prism(rrect(56.5, 116.5, 7.6), 0.05, hatch=None).moved(shift(0, 0, 0)))
    s.mark([rrect(56.5, 116.5, 7.6), rrect(17, 4.6, 2.3, 0, 51.5), circle(1.3, 5.6, 51.5, 20)], at=g)
    # buttons on its side, the port below
    for y, l in ((24, 11), (9, 11)):
        s.add(box(1.0, l, 2.0, hatch=None).moved(shift(31.1, y, -4.2)))
    # the board under the orb: habits with their weeks, days kept filled in
    for r in range(3):
        y = -25.0 - 9.6 * r
        s.mark([rrect(50, 8.2, 2.2, 0, y), circle(2.3, -20.6, y, 24)], at=g)
        s.mark([np.array([(-16.4, y + d), ((-5, -7.5, -4)[r], y + d)]) for d in (0.35, -0.35)], at=g)
        for d in range(7):
            x = 0.8 + 3.55 * d
            kept = d < (6, 7, 4)[r] and (r, d) != (0, 3)
            s.mark([rrect(2.7, 2.7, 0.6, x, y)], at=g)
            if kept:
                s.mark([np.array([(x - 0.85, y), (x - 0.2, y - 0.75), (x + 0.95, y + 0.85)])], at=g)
    s.mark([rrect(20, 1.1, 0.55, 0, -55.3)], at=g)
    # the orb
    C, Rm = np.array((0, 12.0, 52.0)), 39.0
    s.mark([to3(circle(r, 0, 12, 60), 0.08) for r in (8, 13.5, 19.5)])
    n, golden = 20, (1 + 5 ** 0.5) / 2
    beads = []
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        az = 2 * math.pi * i / golden + 0.5
        d = np.array((math.sqrt(1 - z * z) * math.cos(az), math.sqrt(1 - z * z) * math.sin(az), z))
        e1 = unit(np.cross(d, (0.3, 0.5, 0.8)))
        e2 = np.cross(d, e1)
        days = int(rng.integers(4, 8))
        L = Rm * (0.66 + 0.34 * days / 7)
        ph, amp = rng.uniform(0, 6), rng.uniform(3.0, 6.5)
        fn = lambda t: C + d * (3.6 + (L - 3.6) * t) + (e1 * math.sin(ph + 3.4 * t) + e2 * math.cos(ph + 2.7 * t)) * amp * t
        s.mark([np.array([fn(t) for t in np.linspace(0, 1, 30)])])
        own = []
        for k in range(1, days + 1):
            t = (k / days) ** 0.7
            own.append(fn(t))
            s.add(ball(1.75 if k == days else 0.72 + 0.35 * t, fn(t), n=14, gap=0.85 if k == days else 5))
        s.mark([np.array([own[-1] + 2.7 * (s.right * math.cos(v) + np.cross(s.back, s.right) * math.sin(v)) for v in np.linspace(0, 2 * math.pi, 24)])])
        beads.append(own)
    s.add(ball(3.4, C, n=28, gap=0.95))
    # near days of neighbouring habits, stitched together
    for a in range(n):
        for b in range(a + 1, n):
            near = sorted(((np.linalg.norm(p - q), i, j) for i, p in enumerate(beads[a]) for j, q in enumerate(beads[b]) if min(i, j) > 0))[:3]
            s.mark([np.array([beads[a][i], beads[b][j]]) for d, i, j in near if d < 15])
    return s


# ── smallsh: a terminal and its jobs ─────────────────────────────────────────
# A 1970s video terminal at the shell's own prompt, a colon: a command with its
# output sent to a file, and one left running behind with an ampersand. The file
# comes out at the side and the background job waits its turn behind.


def smallsh():
    s = Plate(azimuth=-62, elevation=21, distance=330, seed=9)
    X0 = -4
    # the cabinet: a wedge with a deep hood, lofted front to back
    def ring(w0, w1, z0, z1, y, r=3.0):
        q = rrect(w0, z1 - z0, r, 0, (z0 + z1) / 2)
        return np.array([(px * (1 + (w1 / w0 - 1) * (pz - z0) / (z1 - z0)) + X0, y, pz) for px, pz in q])
    R = [ring(78, 76, 9, 66, -14), ring(80, 78, 8, 67.5, -12), ring(80, 78, 8, 67.5, 2), ring(66, 62, 9, 62, 20), ring(50, 46, 12, 54, 36), ring(47, 43, 13, 52.5, 37.5)]
    s.add(loft([r[::-1] for r in R], edges=(0, 1, 2, 4, 5), hatch=("dir", (0.15, 1, 0.35), 2.0)))
    for k in range(9):                                                                     # cooling slots on its side
        y = 5.5 + 2.6 * k
        w = 78 - (y - 2) * 0.80
        s.mark([np.array([(X0 + w / 2 + 0.9 - 0.02 * z, y, z) for z in np.linspace(38, 54 - k * 0.7, 8)])])
    face = frame((X0, -14.05, 38.5), X, Z)
    s.add(prism(rrect(66, 47, 4), 0.8, chamfer=0.3, hatch=None).moved(face))
    glass = face @ shift(-3.5, 1.5, 0.85)
    s.mark([rrect(53, 38.5, 5.5), rrect(51, 36.5, 5)], at=glass)
    lines = [(": ls > files.txt", 14.0), (": sleep 60 &", 7.2), ("background pid 4127", 0.4), (": status", -6.4), ("exit value 0", -13.2)]
    for t, y in lines:
        s.mark(text(t, 4.15 if len(t) < 18 else 3.9, -22.6, y - 1.5), at=glass)
    # knobs and a badge beside the glass
    for y in (12, 3):
        s.add(lathe([(2.3, 0), (2.3, 1.6), (1.8, 2.2), (0, 2.2)], count=22).moved(face @ shift(28.3, y, 0.8)))
        s.mark([np.array([(28.3, y), (28.3, y + 1.7)])], at=face @ shift(0, 0, 3.1))
    s.mark([rrect(4.6, 1.7, 0.4, 28.3, -15), circle(0.7, 28.3, -9, 14)], at=face @ shift(0, 0, 0.85))
    s.mark([rrect(12, 2.2, 0.5, -24, -21.3)], at=face @ shift(0, 0, 0.85))
    # the keyboard shelf
    shelf = loft([np.array([(x, y, z) for x, y, z in r]) for r in (
        [(X0 - 41, -52, 0), (X0 + 41, -52, 0), (X0 + 41, 30, 0), (X0 - 41, 30, 0)],
        [(X0 - 41, -52, 3.4), (X0 + 41, -52, 3.4), (X0 + 41, 30, 8.6), (X0 - 41, 30, 8.6)])], edges=(0, 1), hatch=("dir", (1, 0.1, 1), 2.1))
    for x in (-41, 41):
        for y, z in ((-52, 3.4), (30, 8.6)):
            shelf.edges.append(np.array([(X0 + x, y, 0), (X0 + x, y, z)], float))
    s.add(shelf)
    slope = unit((0, 82, 5.2))
    K = frame((X0, -33.5, 4.65), X, slope)
    s.add(prism(rrect(75, 30, 2), 0.5, hatch=None).moved(K))
    u = 4.72
    for r, (n, off, y) in enumerate(((14, 0, 10.4), (13, 0.5, 5.4), (12, 0.8, 0.4), (11, 1.2, -4.6))):
        x = -35.0 + off * u
        for k in range(n + 1):
            w = u - 0.75
            if k == n:
                w = 35.0 - x + 0.0
                if w < 2.5:
                    continue
            s.add(prism(rrect(w, 3.9, 0.7), 2.3, chamfer=0.55, hatch=None).moved(K @ shift(x + w / 2, y, 0.5)))
            x += w + 0.75
    s.add(prism(rrect(41, 3.9, 0.7), 2.3, chamfer=0.55, hatch=None).moved(K @ shift(-2, -9.8, 0.5)))
    # the file its output went to
    F = frame((X0 + 64, -18, 21), unit((1, 0.28, 0)), unit((-0.03, 0.16, 1)))
    out = np.array([(-14, -19), (14, -19), (14, 12), (7, 19), (-14, 19)], float)
    s.add(prism(out, 0.9, hatch=None).moved(F))
    f = F @ shift(0, 0, 0.95)
    s.mark([np.array([(7, 19), (7, 12), (14, 12)])], at=f)
    for k, t in enumerate(("main.c", "Makefile", "notes")):
        s.mark(text(t, 4.0, -11, 7 - 6.6 * k), at=f)
    s.mark([np.array([(-11, -12.6), (2, -12.6)]), np.array([(-11, -15.4), (-3, -15.4)])], at=f)
    a, b = np.array((X0 + 41.4, -14, 44.0)), (F @ np.array((-9, 20.5, 0.4, 1)))[:3]
    bez = np.array([(1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * (a + (9, -2, 3)) + 3 * (1 - t) * t ** 2 * (b + (-1, 0, 13)) + t ** 3 * b for t in np.linspace(0, 1, 40)])
    for o in (-0.45, 0.45):
        s.mark([bez + s.right * o], free=True)
    s.mark([np.array([b + (-2.3, 0, 3.4), b, b + (2.7, 0, 3.2)])], free=True)
    return s


PLATES = {k: v for k, v in globals().items() if k in ("trashBot", "researchBrain", "idella", "orchestrate", "growthApp", "smallsh")}

if __name__ == "__main__":
    for name in list(PLATES) if "--all" in sys.argv else sys.argv[1:]:
        PLATES[name]().svg(OUT / f"{name}.svg")
        print(f"wrote svgs/svg_data/{name}.svg")
