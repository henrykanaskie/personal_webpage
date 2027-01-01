"""Line drawings from 3D models: the engraver behind plates.py.

A plate is a list of solid parts. It is ray cast once through a camera with
gentle perspective, and every line comes from that picture: each part's visible
outline, the edges and markings that aren't hidden behind something, and
engraved hatching that follows each surface, closer where less light reaches
it. Cast shadows are real. The result is plain polylines on the canvas the
traced drawings use, so it goes through convert.py like any other.

Needs numpy, trimesh, embreex, scikit-image, shapely, mapbox_earcut, matplotlib.
"""

import math

import numpy as np
import trimesh
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter, maximum_filter
from shapely.geometry import LineString, Polygon
from skimage.measure import find_contours
from skimage.morphology import skeletonize
from trimesh.ray.ray_pyembree import RayMeshIntersector

CANVAS = (568, 356)  # the middle of the canvas the site draws on
ROOM = (690, 530)    # as much of it as a drawing may fill, like the traced ones
PX = 2.6             # rays per canvas unit

unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)


class Part:
    """verts, faces; edges: polylines drawn where they can be seen; hatch: how its
    shading runs, ("dir", direction, spacing) or ("turn", centre, axis, count)."""

    def __init__(self, v, f, edges=(), hatch=None, tone=0.0, outline=True):
        self.v, self.f = np.asarray(v, float), np.asarray(f, int)
        self.edges = [np.asarray(e, float) for e in edges]
        self.hatch, self.tone, self.outline = hatch, tone, outline

    def moved(self, M):
        """Through a 4x4 transform."""
        go = lambda p: p @ M[:3, :3].T + M[:3, 3]
        h = self.hatch
        if h and h[0] == "dir":
            h = ("dir", M[:3, :3] @ np.asarray(h[1], float), h[2])
        elif h:
            h = ("turn", go(np.asarray(h[1], float)), M[:3, :3] @ np.asarray(h[2], float), h[3])
        return Part(go(self.v), self.f, [go(e) for e in self.edges], h, self.tone, self.outline)


def frame(o=(0, 0, 0), x=(1, 0, 0), y=(0, 1, 0)):
    """A transform: where x, y and z (their cross) go, and the origin."""
    x = unit(x)
    z = unit(np.cross(x, y))
    M = np.eye(4)
    M[:3, :3] = np.stack([x, np.cross(z, x), z], 1)
    M[:3, 3] = o
    return M


def along(a, b, up=(0, 0, 1)):
    """A frame at a whose z runs to b."""
    z = unit(np.subtract(b, a))
    if abs(np.dot(z, unit(up))) > 0.95:
        up = (0, 1, 0)
    x = unit(np.cross(up, z))
    return frame(a, x, np.cross(z, x))


# ── 2D outlines ──────────────────────────────────────────────────────────────


def rrect(w, h, r=0.0, cx=0.0, cy=0.0, n=7):
    r = min(r, w / 2 - 1e-6, h / 2 - 1e-6)
    if r <= 0:
        p = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    else:
        p = [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a))
             for sx, sy, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180))
             for a in np.radians(np.linspace(a0, a0 + 90, n))]
    return np.array(p + p[:1]) + (cx, cy)


def circle(r, cx=0.0, cy=0.0, n=48, a0=0.0, a1=360.0):
    t = np.radians(np.linspace(a0, a1, n + 1))
    return np.stack([cx + r * np.cos(t), cy + r * np.sin(t)], 1)


def fill(poly, angle, gap):
    """Hatching inside a 2D outline."""
    p = Polygon(poly).buffer(0)
    c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    far = max(abs(v) for v in p.bounds) * 2 + 1
    out = []
    for k in np.arange(-far, far, gap):
        g = LineString([(k * -s - far * c, k * c - far * s), (k * -s + far * c, k * c + far * s)]).intersection(p)
        out += [np.array(x.coords) for x in getattr(g, "geoms", [g]) if x.geom_type == "LineString" and x.length > gap * 0.3]
    return out


def dashes(line, on, off):
    g, out, at = LineString(line), [], 0.0
    while at < g.length:
        a, b = at, min(at + on, g.length)
        out.append(np.array([g.interpolate(t).coords[0] for t in np.linspace(a, b, 4)]))
        at += on + off
    return out


def text(s, size, x=0.0, y=0.0, family="DejaVu Sans Mono", weight="bold", centre=False):
    from matplotlib.font_manager import FontProperties
    from matplotlib.textpath import TextPath
    polys = [np.array(p) for p in TextPath((0, 0), s, size=size, prop=FontProperties(family=family, weight=weight)).to_polygons()]
    if centre:
        allp = np.concatenate(polys)
        x, y = x - (allp[:, 0].min() + allp[:, 0].max()) / 2, y - (allp[:, 1].min() + allp[:, 1].max()) / 2
    return [p + (x, y) for p in polys]


def rows(rng, x, y, width, n, gap, word=(1.5, 5.0), space=1.0, ragged=0.35):
    """Lines of writing, as dashes."""
    out = []
    for k in range(n):
        end, at = x + width * (1 - rng.uniform(0, ragged)), x
        while at < end:
            w = min(rng.uniform(*word), end - at)
            out.append(np.array([(at, y - k * gap), (at + w, y - k * gap)]))
            at += w + space
    return out


def to3(line, z=0.0):
    line = np.asarray(line, float)
    return np.column_stack([line, np.full(len(line), z)]) if line.shape[1] == 2 else line


# ── Solids ───────────────────────────────────────────────────────────────────


def loft(rings, caps=(True, True), edges=(), hatch=None, tone=0.0):
    """A skin over closed rings with the same number of points each."""
    n, m = len(rings[0]), len(rings)
    v = np.concatenate(rings)
    f = []
    for a in range(m - 1):
        for i in range(n):
            j = (i + 1) % n
            f += [(a * n + i, a * n + j, a * n + n + j), (a * n + i, a * n + n + j, a * n + n + i)]
    v = list(v)
    for end, on in ((0, caps[0]), (m - 1, caps[1])):
        if on:
            v.append(rings[end].mean(0))
            c = len(v) - 1
            for i in range(n):
                j = (i + 1) % n
                f.append((c, end * n + j, end * n + i) if end == 0 else (c, end * n + i, end * n + j))
    ring = lambda k: np.concatenate([rings[k], rings[k][:1]])
    return Part(v, f, [ring(k) for k in edges], hatch, tone)


def prism(outline, h, chamfer=0.0, hatch=("dir", (1, 1, 1), 2.0), corners=True, tone=0.0):
    """A flat outline raised along z from 0 to h (an outline that is star-shaped from its middle)."""
    p = np.asarray(outline, float)
    if np.allclose(p[0], p[-1]):
        p = p[:-1]
    c = p.mean(0)
    size = np.ptp(p, 0)
    inner = c + (p - c) * (1 - 2 * chamfer / size)
    z = [(p, 0)] + ([(p, h - chamfer), (inner, h)] if chamfer else [(p, h)])
    part = loft([to3(q, k) for q, k in z], edges=range(len(z)), hatch=hatch, tone=tone)
    if corners and len(p) <= 12:
        part.edges += [np.array([(*q, 0), (*q, h - chamfer)]) for q in p]
    return part


def box(w, d, h, r=0.0, chamfer=0.0, **k):
    return prism(rrect(w, d, r), h, chamfer, **k)


def lathe(profile, n=96, rings=None, hatch="turn", count=40, gap=1.4, tone=0.0):
    """(radius, height) pairs turned about z. Edges where the profile bends."""
    pr = np.array(profile, float)
    t = np.linspace(0, 2 * math.pi, n, endpoint=False)
    R = [np.stack([r * np.cos(t), r * np.sin(t), np.full(n, z)], 1) for r, z in np.maximum(pr, [1e-4, -1e9])]
    if rings is None:
        d = np.diff(pr, axis=0)
        a = np.arctan2(d[:, 1], d[:, 0])
        bend = np.abs((np.diff(a) + np.pi) % (2 * np.pi) - np.pi)
        rings = [0] + [i + 1 for i, b in enumerate(bend) if b > math.radians(26)] + [len(pr) - 1]
    h = ("turn", (0, 0, 0), (0, 0, 1), count) if hatch == "turn" else ("dir", (0, 0, 1), gap)
    return loft(R, edges=rings, hatch=h, tone=tone)


def rod(a, b, r, r1=None, **k):
    return lathe([(r, 0), (r if r1 is None else r1, float(np.linalg.norm(np.subtract(b, a))))], **k).moved(along(a, b))


def ball(r, c=(0, 0, 0), n=48, gap=None, edges=(), axis=(0.4, 0.3, 1), tone=0.0):
    m = trimesh.creation.uv_sphere(radius=r, count=[n, n * 2])
    return Part(m.vertices + np.asarray(c, float), m.faces, [np.asarray(e) + np.asarray(c, float) for e in edges], ("dir", unit(axis), gap or r / 5), tone)


def tube(path, r, n=20, hatch=True, gap=1.4, tone=0.0, smooth=0):
    """A round bar along a path; r is one radius, or one for each point."""
    p = np.asarray(path, float)
    r = np.broadcast_to(r, len(p)).astype(float)
    if smooth:
        from scipy.interpolate import make_interp_spline
        t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        s = np.linspace(0, t[-1], smooth)
        k = min(3, len(p) - 1)
        r = np.interp(s, t, r)
        p = make_interp_spline(t, p, k=k)(s)
    d = np.gradient(p, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    u = unit(np.cross(d[0], (0.123, 0.31, 1) if abs(d[0][2]) < 0.9 else (1, 0.1, 0)))
    t = np.linspace(0, 2 * math.pi, n, endpoint=False)
    R = []
    for q, e, rad in zip(p, d, r):
        u = unit(u - e * np.dot(u, e))
        w = np.cross(e, u)
        R.append(q + rad * (np.outer(np.cos(t), u) + np.outer(np.sin(t), w)))
    return loft(R, edges=(0, len(R) - 1), hatch=("dir", unit(p[-1] - p[0]) if np.linalg.norm(p[-1] - p[0]) > 1e-6 else (0, 0, 1), gap) if hatch else None, tone=tone)


def surface(fn, us, vs, edges=(), hatch=None, tone=0.0):
    """fn(u, v) -> point, over a grid."""
    g = np.array([[fn(u, v) for v in vs] for u in us], float)
    a, b = len(us), len(vs)
    f = []
    for i in range(a - 1):
        for j in range(b - 1):
            k = i * b + j
            f += [(k, k + b, k + b + 1), (k, k + b + 1, k + 1)]
    return Part(g.reshape(-1, 3), f, edges, hatch, tone)


def solid_of(field, lo, hi, step, hatch):
    """The surface where field(points) crosses zero, negative inside."""
    from skimage.measure import marching_cubes
    ax = [np.arange(l, h + step, step) for l, h in zip(lo, hi)]
    G = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    v, f, *_ = marching_cubes(field(G.reshape(-1, 3)).reshape(G.shape[:3]), 0.0)
    return Part(v * step + np.array(lo), f[:, ::-1], hatch=hatch)


# ── The engraver ─────────────────────────────────────────────────────────────


class Plate:
    def __init__(self, azimuth=-50, elevation=24, distance=420, light=(-0.45, -0.35, 0.85), seed=1):
        a, e = math.radians(azimuth), math.radians(elevation)
        self.back = np.array([math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)])
        self.right = np.array([-math.sin(a), math.cos(a), 0.0])
        self.up = np.cross(self.back, self.right)
        self.dist, self.light = distance, light
        self.rng = np.random.default_rng(seed)
        self.parts, self.marks = [], []

    def add(self, *parts, at=None):
        for p in parts:
            self.parts.append(p if at is None else p.moved(at))
        return self

    def mark(self, lines, at=None, free=False):
        """Lines on a surface (2D lines lie in the frame's xy plane). free: drawn through anything."""
        for l in lines:
            l = to3(l, 0.0)
            self.marks.append((l if at is None else l @ at[:3, :3].T + at[:3, 3], free))
        return self

    def view(self, p):
        q = np.asarray(p, float) - self.centre
        w = self.dist - q @ self.back
        k = self.dist / w
        return np.stack([q @ self.right * k, -(q @ self.up) * k], -1), w

    def draw(self):
        V, F, ID = [], [], []
        n = 0
        for i, p in enumerate(self.parts):
            V.append(p.v), F.append(p.f + n), ID.append(np.full(len(p.f), i))
            n += len(p.v)
        V, F, ID = map(np.concatenate, (V, F, ID))
        self.centre = (V.min(0) + V.max(0)) / 2
        pts = [self.view(V)[0]] + [self.view(m)[0] for m, _ in self.marks]
        lo, hi = np.concatenate(pts).min(0), np.concatenate(pts).max(0)
        k = min(ROOM[0] / (hi[0] - lo[0]), ROOM[1] / (hi[1] - lo[1]))
        mid = (lo + hi) / 2
        canvas = lambda s: (s - mid) * k + CANVAS
        W, H = (np.ceil((hi - lo) * k) + 12).astype(int)
        org = np.array(CANVAS) - (W / 2, H / 2)
        w, h = int(W * PX), int(H * PX)
        pix = lambda c: (c - org) * PX - 0.5          # canvas -> pixel centres

        xs, ys = np.meshgrid((np.arange(w) + 0.5) / PX + org[0], (np.arange(h) + 0.5) / PX + org[1])
        sx, sy = (xs - CANVAS[0]) / k + mid[0], (ys - CANVAS[1]) / k + mid[1]
        eye = self.centre + self.back * self.dist
        D = (sx[..., None] * self.right - sy[..., None] * self.up - self.back * self.dist).reshape(-1, 3)
        D /= np.linalg.norm(D, axis=1)[:, None]
        mesh = trimesh.Trimesh(V, F, process=False)
        rays = RayMeshIntersector(mesh, scale_to_box=False)
        O = np.broadcast_to(eye, D.shape)
        tri = rays.intersects_first(O, D)
        hit = tri >= 0
        N = mesh.face_normals
        P = np.full(D.shape, np.nan)
        nn = N[tri[hit]]
        t = ((mesh.triangles[tri[hit], 0] - eye) * nn).sum(1) / (D[hit] * nn).sum(1)
        P[hit] = eye + D[hit] * t[:, None]
        nn = nn * -np.sign((nn * D[hit]).sum(1))[:, None]
        L = unit(self.light)
        L = unit(L[0] * self.right - L[1] * self.back + L[2] * self.up)
        dark = rays.intersects_any(P[hit] + nn * 0.05, np.broadcast_to(L, nn.shape))
        lit = np.clip(nn @ L, 0, 1) * np.where(dark, 0.12, 1.0)
        bias = np.array([p.tone for p in self.parts])
        tone = np.full(len(D), 1.0)
        tone[hit] = 0.16 + 0.14 * (0.5 + 0.5 * nn[:, 2]) + 0.85 * lit + bias[ID[tri[hit]]]
        ids = np.full(len(D), -1)
        ids[hit] = ID[tri[hit]]
        depth = np.full(len(D), np.inf)
        depth[hit] = self.dist - (P[hit] - self.centre) @ self.back
        ids, tone, depth, P = ids.reshape(h, w), tone.reshape(h, w), depth.reshape(h, w), P.reshape(h, w, 3)

        out = []
        back = lambda c, r0, c0: (np.stack([c[:, 1] + c0, c[:, 0] + r0], 1) + 0.5) / PX + org

        def keep(line, tol=0.22, least=3.0):
            if len(line) < 2:
                return
            g = LineString(line)
            if g.length >= least:
                out.append(np.array(g.simplify(tol).coords))

        # a heavier line round the whole thing
        solid = np.pad(ids >= 0, 20)
        far = distance_transform_edt(~solid)
        for c in find_contours(gaussian_filter(far, 1.5), 2.3 * PX):
            keep(back(c - 20, 0, 0), least=40)

        zfar = maximum_filter(np.where(np.isfinite(depth), depth, 1e9), 3)
        for i, p in enumerate(self.parts):
            m = ids == i
            if not m.any():
                continue
            r, c = np.nonzero(m.any(1))[0], np.nonzero(m.any(0))[0]
            r0, r1, c0, c1 = max(r[0] - 6, 0), r[-1] + 7, max(c[0] - 6, 0), c[-1] + 7
            sub = np.pad(m[r0:r1, c0:c1], 6)
            if p.outline:
                for q in find_contours(gaussian_filter(sub.astype(float), 1.1), 0.5):
                    keep(back(q - 6, r0, c0), least=5)
            sub = m[r0:r1, c0:c1]
            # where a part passes in front of itself
            z = np.where(sub, depth[r0:r1, c0:c1], np.nan)
            jump = np.zeros_like(sub)
            size = np.ptp(p.v, 0).max()
            for ax in (0, 1):
                g = np.abs(np.diff(z, axis=ax)) > max(0.05 * size, 0.6)
                jump[(slice(0, g.shape[0]), slice(0, g.shape[1]))] |= np.nan_to_num(g).astype(bool)
            if jump.sum() > 12:
                for line in strokes(jump):
                    keep(back(line, r0, c0), tol=0.5, least=8)
            if not p.hatch:
                continue
            soft = gaussian_filter(np.where(sub, tone[r0:r1, c0:c1], 0), 2.2) / np.maximum(gaussian_filter(sub.astype(float), 2.2), 1e-3)
            inside = binary_erosion(sub, iterations=3)
            with np.errstate(invalid="ignore"):
                X = P[r0:r1, c0:c1]
                if p.hatch[0] == "dir":
                    fld = X @ unit(p.hatch[1]) / p.hatch[2] * math.pi
                else:
                    _, o, ax, cnt = p.hatch
                    ax = unit(ax)
                    u = unit(np.cross(ax, (0.3, 0.7, 0.1)))
                    q = X - o
                    fld = np.arctan2(q @ np.cross(ax, u), q @ u) * cnt / 2
                fld = np.nan_to_num(fld)
                for s, limit in ((np.sin(fld), 0.66), (np.cos(fld), 0.40)):
                    ok = inside & (soft < limit)
                    if ok.sum() > 20:
                        for q in find_contours(s, 0.0, mask=ok):
                            keep(back(q, r0, c0), tol=0.3, least=5)

        for line, free in [(e, False) for p in self.parts for e in p.edges] + self.marks:
            scr, z = self.view(line)
            c = canvas(scr)
            step = np.linalg.norm(np.diff(c, axis=0), axis=1)
            s = np.concatenate([[0], np.cumsum(step)])
            if s[-1] < 0.5:
                continue
            at = np.unique(np.concatenate([s, np.arange(0, s[-1], 0.7)]))
            c = np.stack([np.interp(at, s, c[:, j]) for j in (0, 1)], 1)
            z = np.interp(at, s, z)
            if not free:
                q = np.clip(np.round(pix(c)).astype(int), 0, (w - 1, h - 1))
                seen = z <= zfar[q[:, 1], q[:, 0]] + 0.35
            else:
                seen = np.ones(len(c), bool)
            for run in np.split(np.arange(len(c)), np.nonzero(np.diff(seen.astype(int)))[0] + 1):
                if seen[run[0]] and len(run) > 1:
                    keep(c[run], tol=0.15, least=1.2)
        return out

    def svg(self, path):
        d = []
        for l in self.draw():
            d.append("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in l))
        path.write_text(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1136 712">\n<g fill="none" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">\n'
            + "\n".join(f'<path stroke="#000000" d="{x}"/>' for x in d) + "\n</g></svg>\n")


def strokes(mask):
    """The pixels of a thin mask as lines."""
    sk = skeletonize(mask)
    left = {tuple(p) for p in np.argwhere(sk)}
    near = lambda p: [q for q in ((p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b) if q in left]
    out = []
    for start in sorted(left, key=lambda p: len(near(p))):
        if start not in left:
            continue
        line, p = [start], start
        left.discard(p)
        while True:
            q = near(p)
            if not q:
                break
            p = min(q, key=lambda v: abs(v[0] - p[0]) + abs(v[1] - p[1]))
            left.discard(p)
            line.append(p)
        if len(line) > 8:
            a = np.array(line, float)
            out.append(np.stack([gaussian_filter(a[:, j], 2, mode="nearest") for j in (0, 1)], 1))
    return out
