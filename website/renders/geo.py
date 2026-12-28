"""Small mesh + material kit for the EYzii studio set (Mitsuba 3)."""
import os, hashlib, math
import numpy as np
import mitsuba as mi

CACHE = os.environ.get("EYZII_CACHE", "/tmp/eyzii-render-cache")
os.makedirs(CACHE, exist_ok=True)
T = mi.ScalarTransform4f


def hexc(h, k=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [k * (x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c]


def rgb(c, k=1.0):
    return {"type": "rgb", "value": hexc(c, k) if isinstance(c, str) else [x * k for x in c]}


def ply(v, n, uv, f):
    v, n, uv = (np.asarray(a, np.float32) for a in (v, n, uv))
    f = np.asarray(f, np.int32)
    key = hashlib.md5(v.tobytes() + n.tobytes() + uv.tobytes() + f.tobytes()).hexdigest()
    p = f"{CACHE}/{key}.ply"
    if not os.path.exists(p):
        hd = ("ply\nformat binary_little_endian 1.0\nelement vertex %d\n" % len(v)
              + "".join(f"property float {a}\n" for a in ("x", "y", "z", "nx", "ny", "nz", "u", "v"))
              + "element face %d\nproperty list uchar int vertex_indices\nend_header\n" % len(f))
        fa = np.zeros(len(f), dtype=[("c", "u1"), ("i", "<i4", 3)])
        fa["c"], fa["i"] = 3, f
        with open(p, "wb") as o:
            o.write(hd.encode()); o.write(np.hstack([v, n, uv]).astype("<f4").tobytes()); o.write(fa.tobytes())
    return p


def mesh(path, bsdf, tf=None, **k):
    d = {"type": "ply", "filename": path, "bsdf": bsdf, **k}
    if tf is not None:
        d["to_world"] = tf
    return d


def lathe(profile, seg=160, smooth=False):
    """Revolve (r, z) points about Z. Order so the outside is on the right-hand side of travel."""
    P = np.asarray(profile, float)
    V, N, U, F = [], [], [], []
    a = np.linspace(0, 2 * np.pi, seg + 1)
    ca, sa = np.cos(a), np.sin(a)
    d = np.diff(P, axis=0)
    ln = np.maximum(np.linalg.norm(d, axis=1), 1e-9)
    fn = np.c_[d[:, 1], -d[:, 0]] / ln[:, None]
    acc = np.r_[0, np.cumsum(ln)] / ln.sum()
    for i in range(len(d)):
        n0 = n1 = fn[i]
        if smooth:
            if i > 0: n0 = fn[i] + fn[i - 1]
            if i < len(d) - 1: n1 = fn[i] + fn[i + 1]
            n0, n1 = n0 / np.linalg.norm(n0), n1 / np.linalg.norm(n1)
        b = sum(len(x) for x in V)
        for (r, z), nn, vv in ((P[i], n0, acc[i]), (P[i + 1], n1, acc[i + 1])):
            V.append(np.c_[r * ca, r * sa, np.full(seg + 1, z)])
            N.append(np.c_[nn[0] * ca, nn[0] * sa, np.full(seg + 1, nn[1])])
            U.append(np.c_[a / (2 * np.pi), np.full(seg + 1, vv)])
        j = np.arange(seg); m = seg + 1
        F += [np.c_[b + j, b + j + 1, b + m + j + 1], np.c_[b + j, b + m + j + 1, b + m + j]]
    return ply(np.vstack(V), np.vstack(N), np.vstack(U), np.vstack(F))


def cyl(r, h, b=0.03, seg=96):
    """Bevelled solid cylinder, base at z=0."""
    return lathe([(1e-4, 0), (r - b, 0), (r, b), (r, h - b), (r - b, h), (1e-4, h)], seg)


def rbox(sx, sy, sz, r=0.05, k=5):
    """Rounded box centred at the origin with full sizes sx, sy, sz."""
    h = np.array([sx, sy, sz]) / 2
    r = min(r, h.min() * 0.999)
    V, N, U, F = [], [], [], []
    def line(a):
        e = np.linspace(0, r, k + 1)
        return np.unique(np.round(np.r_[-h[a] + e, h[a] - e], 9))
    for ax in range(3):
        b, c = (ax + 1) % 3, (ax + 2) % 3
        lb, lc = line(b), line(c)
        for s in (-1, 1):
            B, C = np.meshgrid(lb, lc, indexing="ij")
            p = np.zeros(B.shape + (3,)); p[..., ax] = s * h[ax]; p[..., b] = B; p[..., c] = C
            p = p.reshape(-1, 3)
            q = np.clip(p, -(h - r), h - r)
            n = p - q; n /= np.linalg.norm(n, axis=1, keepdims=True)
            o = sum(len(x) for x in V)
            V.append(q + r * n); N.append(n)
            U.append(np.c_[(B.ravel() + h[b]) / (2 * h[b]), (C.ravel() + h[c]) / (2 * h[c])])
            nb, nc = B.shape
            i, j = np.meshgrid(np.arange(nb - 1), np.arange(nc - 1), indexing="ij")
            a0 = (o + i * nc + j).ravel(); a1 = a0 + nc
            f = np.r_[np.c_[a0, a1, a1 + 1], np.c_[a0, a1 + 1, a0 + 1]]
            F.append(f if s > 0 else f[:, ::-1])
    return ply(np.vstack(V), np.vstack(N), np.vstack(U), np.vstack(F))


def prism(poly, h):
    """Extrude a convex 2D polygon (CCW) from z=0 to z=h, flat shaded."""
    P = np.asarray(poly, float); m = len(P)
    V, N, F = [], [], []
    def add(vs, n):
        o = len(V)
        V.extend(vs); N.extend([n] * len(vs))
        F.extend([(o, o + i, o + i + 1) for i in range(1, len(vs) - 1)])
    add([(x, y, h) for x, y in P], (0, 0, 1))
    add([(x, y, 0) for x, y in P[::-1]], (0, 0, -1))
    for i in range(m):
        a, b = P[i], P[(i + 1) % m]
        d = b - a; n = np.array([d[1], -d[0]]) / np.linalg.norm(d)
        add([(*a, 0), (*b, 0), (*b, h), (*a, h)], (*n, 0))
    V = np.array(V)
    return ply(V, N, V[:, :2], F)


def rod(a, b, r, bsdf, bev=None):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a; L = np.linalg.norm(d); d /= L
    ax = np.cross([0, 0, 1], d); s = np.linalg.norm(ax)
    tf = T().translate(list(a))
    if s > 1e-6:
        tf = tf @ T().rotate(list(ax / s), math.degrees(math.atan2(s, d[2])))
    elif d[2] < 0:
        tf = tf @ T().rotate([1, 0, 0], 180)
    return mesh(cyl(r, L, bev or r * 0.25, 32), bsdf, tf)


# ---- materials -------------------------------------------------------------
def paint(c, rough=0.35, k=1.0):
    return {"type": "twosided", "b": {"type": "principled", "base_color": rgb(c, k), "roughness": rough, "specular": 0.5}}

def metal(c, rough=0.25, k=1.0):
    return {"type": "twosided", "b": {"type": "principled", "base_color": rgb(c, k), "roughness": rough, "metallic": 1.0, "specular": 0.5}}

def matte(c, k=1.0):
    return {"type": "twosided", "b": {"type": "diffuse", "reflectance": rgb(c, k)}}

def tex(path, rough=0.4):
    return {"type": "twosided", "b": {"type": "principled", "roughness": rough, "specular": 0.4,
            "base_color": {"type": "bitmap", "filename": path}}}

def glass(tint=(1, 1, 1), ior=1.5):
    return {"type": "dielectric", "int_ior": ior, "ext_ior": 1.0,
            "specular_reflectance": {"type": "rgb", "value": list(tint)}}

def softbox(pos, look, w, h, c, power):
    """Rectangular area light facing `look`. Black on the back."""
    return {"type": "rectangle",
            "to_world": T().look_at(origin=pos, target=look, up=[0.01, 0.02, 1]) @ T().scale([w / 2, h / 2, 1]),
            "bsdf": {"type": "diffuse", "reflectance": {"type": "rgb", "value": 0.0}},
            "emitter": {"type": "area", "radiance": rgb(c, power)}}
