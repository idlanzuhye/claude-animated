"""Mengukir subjek 3D daripada SDF (bentuk lembut bercantum) kepada mesh. Guna: python sculpt.py <folder keluar>
Setiap bahagian satu fail .bin: uint32 nv, nf, kemudian float32 posisi, float32 normal, uint32 indeks."""
import sys, pathlib, numpy as np
from skimage.measure import marching_cubes
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
v = lambda *a: np.array(a, np.float32)
ln = lambda p: np.sqrt((p ** 2).sum(-1))
def ell(p, c, r): q = (p - v(*c)) / v(*r); k = ln(q); k2 = ln(q / v(*r)); return k * (k - 1) / np.maximum(k2, 1e-6)
def cap(p, a, b, ra, rb=None):
    a, b = v(*a), v(*b); rb = ra if rb is None else rb; d = b - a
    h = np.clip(((p - a) @ d) / (d @ d), 0, 1); return ln(p - a - h[..., None] * d) - (ra + (rb - ra) * h)
def box(p, c, r, k=.03): q = np.abs(p - v(*c)) - v(*r) + k; return ln(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - k
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def U(*d): m = d[0]; [m := np.minimum(m, x) for x in d[1:]]; return m
def chain(p, pts, r0, r1, k=.05):
    pts = [np.array(x, float) for x in pts]; f = []; n = 7
    for i in range(len(pts) - 1):  # Catmull-Rom
        a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for j in range(n): t = j / n; f.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    f.append(pts[-1]); m = None; N = len(f) - 1
    for i in range(N): e = cap(p, f[i], f[i + 1], r0 + (r1 - r0) * i / N, r0 + (r1 - r0) * (i + 1) / N); m = e if m is None else smin(m, e, k * .3)
    return m
def rotz(p, c, a): q = p - v(*c); s, k = np.sin(a), np.cos(a); return np.stack([k * q[..., 0] + s * q[..., 1], -s * q[..., 0] + k * q[..., 1], q[..., 2]], -1)
def roty(p, c, a): q = p - v(*c); s, k = np.sin(a), np.cos(a); return np.stack([k * q[..., 0] + s * q[..., 2], q[..., 1], -s * q[..., 0] + k * q[..., 2]], -1)
def save(name, f, lo, hi, h):
    ax = [np.arange(a, b, h, np.float32) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    d = f(g); V, F, N, _ = marching_cubes(d, 0, spacing=(h,) * 3); V = V + v(*lo)
    assert not any((d[i] < 0).any() for i in [0, -1]), name + " terpotong"
    # winding: pastikan muka menghala ke luar
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    c = np.gradient(d, h); idx = tuple(np.clip(((V - v(*lo)) / h).round().astype(int), 0, np.array(d.shape) - 1).T); G = np.stack([x[idx] for x in c], -1); G /= np.maximum(ln(G), 1e-6)[:, None]
    if (n * G[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    with open(OUT / f"{name}.bin", "wb") as o: np.array([len(V), len(F)], "u4").tofile(o); V.astype("f4").tofile(o); G.astype("f4").tofile(o); F.astype("u4").tofile(o)
    print(name, len(V))
Z = lambda p: np.concatenate([p[..., :2], np.abs(p[..., 2:])], -1)

def body(p):
    q = Z(p); d = smin(ell(p, (-.35, 2.35, 0), (1.35, 1.08, .95)), ell(p, (.65, 2.45, 0), (1.0, 1.02, .88)), .35)
    for x, z, a in [(1.0, .5, 1.25), (-1.15, .5, .85)]: d = smin(d, chain(q, [(x, 2.0, z), (x + .06, 1.1, z), (x + (.02 if a > 1 else -.12), .22, z)], .43, .31), .28)
    d = smin(d, U(cap(q, (1.03, .12, .5), (1.05, .12, .5), .35), cap(q, (-1.27, .12, .5), (-1.25, .12, .5), .35)), .1)
    d = smin(d, chain(p, [(-1.6, 2.7, 0), (-1.95, 2.3, 0), (-1.95, 1.5, .1)], .09, .04), .12)
    return np.maximum(d, -p[..., 1])
def head(p):
    q = Z(p); d = smin(ell(p, (1.85, 3.05, 0), (.66, .74, .6)), ell(q, (1.8, 3.5, .22), (.36, .34, .3)), .22)
    d = smin(d, chain(p, [(2.2, 2.95, 0), (2.62, 2.45, 0), (2.95, 1.95, .02), (3.4, 1.9, .06), (3.68, 2.35, .08), (3.6, 2.85, .08)], .4, .13), .22)
    d = smin(d, cap(p, (1.9, 2.6, 0), (2.25, 2.35, 0), .26, .14), .16); d = smin(d, ell(p, (1.35, 2.75, 0), (.6, .75, .62)), .3)
    x = p[..., 0] + p[..., 1] * .4; d = d + .012 * np.sin(x * 26) * np.clip((p[..., 0] - 2.45) * 2, 0, 1)
    return smin(d, cap(q, (2.28, 3.12, .4), (2.34, 3.1, .42), .1), .08)
def ears(p):
    q = roty(Z(p), (1.5, 2.95, .55), -.62); e = ell(q, (-.42, -.12, .12), (.62, .78, .07)); e = smin(e, ell(q, (-.4, -.62, .1), (.32, .42, .06)), .2)
    return e + .012 * np.sin(q[..., 0] * 11)
tusk = lambda p: chain(Z(p), [(2.2, 2.55, .3), (2.6, 2.25, .42), (3.05, 2.25, .44), (3.35, 2.55, .38)], .1, .02)
eye = lambda p: ell(Z(p), (2.33, 3.12, .475), (.095, .085, .06))
def shell(p, o): return body(p) - o
def cloth(p): return np.maximum(np.maximum(np.maximum(shell(p, .06), -shell(p, .0)), box(p, (-.1, 2.9, 0), (.92, 1.25, 2))), -p[..., 1] + 1.72)
def trim(p):
    s = np.maximum(shell(p, .085), -shell(p, .01)); e = box(p, (-.1, 2.9, 0), (.95, 1.21, 2)); i = box(p, (-.1, 3.0, 0), (.83, 1.17, 2)); band = np.maximum(e, -i)
    dots = ln(np.stack([np.mod(p[..., 0] + .1 + .15, .3) - .15, np.mod(p[..., 1], .3) - .15], -1)) - .045
    dots = np.maximum(dots, i + .06); hd = np.maximum(np.abs(head(p)) - .03, np.abs(p[..., 0] * .45 + p[..., 1] - 4.02) - .06)
    return U(np.maximum(s, np.minimum(band, dots)), np.maximum(hd, -p[..., 1] + 2.9))
seat = lambda p: smin(box(p, (-.1, 3.56, 0), (.72, .14, .56), .1), box(p, (-.78, 3.8, 0), (.08, .34, .5), .07), .06)

def skin(p, up=True):
    h = ell(p, (.72, 5.36, .53), (.1, .1, .09)) if up else ell(p, (.6, 4.12, .36), (.1, .08, .09))
    return U(h, ell(p, (.5, 4.18, -.42), (.1, .08, .09)), ell(Z(p), (.72, 3.72, .27), (.18, .08, .1)))
skin2 = lambda p: skin(p, False)
def robe(p, up=True):
    d = smin(ell(p, (-.05, 4.6, 0), (.25, .4, .34)), ell(p, (-.02, 4.12, 0), (.34, .3, .38)), .15); d = smin(d, cap(p, (-.02, 4.8, -.27), (-.02, 4.8, .27), .14), .12)
    d = smin(d, chain(p, [(0, 4.82, .32), (.32, 4.85, .52), (.66, 5.22, .53)] if up else [(0, 4.8, .32), (.14, 4.42, .5), (.5, 4.14, .38)], .13, .1), .06); d = smin(d, chain(p, [(0, 4.8, -.32), (.12, 4.42, -.52), (.42, 4.2, -.44)], .13, .1), .06)
    q = Z(p); return smin(d, chain(q, [(0, 3.95, .2), (.5, 4.02, .32), (.66, 3.78, .28)], .2, .12), .1)
robe2 = lambda p: robe(p, False)
def gold(p, up=True):
    r = robe(p, up); d = np.maximum(np.abs(r) - .025, U(np.abs(p[..., 1] - 4.24) - .06, np.abs(ln(p - v(.05, 4.98, 0)) - .3) - .035))
    return U(d, np.maximum(np.abs(r) - .022, np.abs(ln(p - v(.72, 5.3, .53)) - .2) - .03)) if up else d
gold2 = lambda p: gold(p, False)
def umb(p):
    r = np.sqrt((p[..., 0] + .55) ** 2 + p[..., 2] ** 2); a = np.arctan2(p[..., 2], p[..., 0] + .55); y = p[..., 1] - 6.75
    top = np.abs(y + r * r * .28 + .02 * np.cos(a * 12) * r) - .03; d = np.maximum(top * .8, r - 1.12); fr = np.maximum(np.abs(r - 1.1) - .025, np.abs(y + .44) - .1 - .03 * np.cos(a * 36)); return U(d, fr, ell(p, (-.55, 6.86, 0), (.07, .16, .07)))
pole = lambda p: cap(p, (-.55, 3.6, 0), (-.55, 6.75, 0), .032)
def hilt(p): # hulu keris, ganja pada y=0, bilah ke bawah
    d = chain(p, [(0, .02, 0), (-.02, .42, 0), (.03, .8, 0), (.1, 1.12, 0), (.32, 1.2, 0), (.42, 1.02, 0)], .115, .1); d = smin(d, ell(p, (.12, 1.16, 0), (.2, .16, .14)), .12)
    t = p[..., 1] * 16 + np.arctan2(p[..., 2], p[..., 0]) * 2; return d + .012 * np.sin(t) * np.clip((p[..., 1] - .5) * 4, 0, 1)
def ganja(p):
    d = chain(p, [(-.62, .06, 0), (-.4, -.02, 0), (0, 0, 0), (.3, .02, 0), (.5, .1, 0)], .075, .05); r = np.sqrt((np.sqrt(p[..., 0] ** 2 + p[..., 2] ** 2) - .14) ** 2 + (p[..., 1] - .12) ** 2) - .06
    r2 = np.sqrt((np.sqrt(p[..., 0] ** 2 + p[..., 2] ** 2) - .13) ** 2 + (p[..., 1] - .24) ** 2) - .035; return U(smin(d, cap(p, (0, -.05, 0), (0, .1, 0), .13), .08), r, r2)

# ---- kepala patung kayu, tinggi ~1, muka ke +x. Ekspresi: kening dalam naik (sayu)
def face(p):
    q = Z(p); d = smin(ell(p, (-.02, .06, 0), (.42, .5, .37)), ell(p, (.1, -.24, 0), (.29, .3, .26)), .12); d = smin(d, ell(q, (.22, -.07, .21), (.13, .1, .1)), .09)
    d = smin(d, ell(p, (.3, -.45, 0), (.1, .08, .1)), .08); s_ = ell(q, (.42, .05, .15), (.12, .075, .1)); d = -smin(-d, s_, .05)
    d = smin(d, chain(q, [(.385, .235, .035), (.385, .205, .15), (.27, .1, .3)], .034, .026), .035)
    d = smin(d, chain(p, [(.375, .15, 0), (.45, .0, 0), (.5, -.1, 0)], .032, .062), .045); d = smin(d, ell(q, (.435, -.12, .062), (.055, .042, .042)), .025)
    e = ln((q - v(.3, .05, .155)) / v(1, 1, 1)); lid = np.abs(e - .098) - .014; sl = p[..., 1] - .05 + (q[..., 2] - .155) * .32
    d = smin(d, np.maximum(lid, -np.maximum(sl - .032, -sl - .042)), .012)
    d = smin(d, chain(q, [(.4, -.245, 0), (.375, -.25, .06), (.29, -.3, .135)], .03, .016), .02); d = smin(d, chain(q, [(.385, -.315, 0), (.36, -.318, .06), (.29, -.315, .12)], .034, .016), .02)
    d = np.maximum(d, -chain(q, [(.45, -.283, 0), (.41, -.286, .07), (.31, -.32, .15)], .011, .008)); d = np.maximum(d, -chain(q, [(.36, -.1, .15), (.33, -.2, .19), (.27, -.29, .2)], .012, .006))
    ear = np.maximum(ell(q, (-.03, 0, .37), (.1, .15, .05)), -ell(q, (0, .01, .42), (.055, .09, .04))); d = smin(d, ear, .03)
    return smin(d, cap(p, (-.08, -.35, 0), (-.12, -.78, 0), .19, .21), .1) + .0035 * np.sin(p[..., 1] * 34 + np.sin(p[..., 2] * 9) * 2 + p[..., 0] * 12)
eyew = lambda p: ln(Z(p) - v(.3, .05, .155)) - .09
iris = lambda p: ln(Z(p) - v(.352, .044, .155)) - .046
hair = lambda p: U(chain(Z(p), [(.475, -.185, .012), (.43, -.215, .09), (.34, -.3, .17)], .024, .007), ell(p, (.35, -.49, 0), (.055, .1, .05)), chain(Z(p), [(.412, .25, .05), (.405, .222, .15), (.295, .115, .295)], .017, .008))
def tengkolok(p):
    r = np.sqrt((p[..., 0] + .03) ** 2 + (p[..., 2] * 1.1) ** 2); y = p[..., 1] - .3 - p[..., 0] * .1
    b = np.sqrt((r - .4) ** 2 + (y * .62) ** 2) - .085; b = smin(b, np.sqrt((r - .36) ** 2 + ((y - .13 + p[..., 2] * .25) * .8) ** 2) - .075, .02); b = smin(b, ell(p, (-.04, .5, 0), (.36, .18, .33)), .05)
    t = rotz(p, (.02, .6, .1), .32); k = np.maximum(ell(t, (0, .16, 0), (.27, .42, .06)), -t[..., 1] - .1); t2 = rotz(p, (-.12, .56, -.06), -.25); k = smin(k, np.maximum(ell(t2, (0, .1, 0), (.2, .3, .06)), -t2[..., 1] - .1), .02)
    return smin(b, k, .03) + .006 * np.sin(p[..., 1] * 38 + p[..., 0] * 22 + p[..., 2] * 10)
def serban(p):
    r = np.sqrt((p[..., 0] + .03) ** 2 + (p[..., 2] * 1.08) ** 2); d = ell(p, (-.03, .5, 0), (.34, .24, .32))
    for i, (y, R, sl) in enumerate([(.28, .4, .12), (.38, .41, -.2), (.5, .36, .15), (.6, .26, -.1)]): d = smin(d, np.sqrt((r - R) ** 2 + (p[..., 1] - y - p[..., 2] * sl - p[..., 0] * .08) ** 2) - .1, .02)
    return d
def morion(p):
    r = np.sqrt(p[..., 0] ** 2 + (p[..., 2] * 1.25) ** 2); dome = np.maximum(ell(p, (-.02, .22, 0), (.46, .5, .42)), -p[..., 1] + .2); brim = np.maximum(np.abs(p[..., 1] - .2 - p[..., 0] ** 2 * .42) - .022, r - .76)
    return U(smin(dome, brim, .05), np.maximum(np.abs(p[..., 2]) - .022, np.abs(ln(p[..., :2] - np.array([-.02, .3], np.float32)) - .46) - .09 + np.minimum(p[..., 1] - .3, 0) * -2))
# ---- badan berdiri, tapak y=0, bahu y~3.1, leher y 3.35
POSE = {"diam": ((.12, 2.35, .72), (.45, 1.95, .5), (.12, 2.35, -.72), (.45, 1.95, -.5)), "hulur": ((.4, 2.75, .62), (1.2, 2.75, .4), (.1, 2.35, -.72), (.4, 1.95, -.5)), "bisik": ((.55, 2.7, .55), (.75, 3.35, .3), (.1, 2.35, -.72), (.4, 2.0, -.5)), "tunjuk": ((.55, 3.05, .6), (1.45, 3.3, .5), (.1, 2.35, -.72), (.4, 2.0, -.45))}
def fbody(k):
    e1, h1, e2, h2 = POSE[k]
    def f(p):
        q = Z(p); d = smin(ell(p, (0, 2.6, 0), (.42, .75, .56)), ell(p, (0, 1.85, 0), (.45, .6, .52)), .2); d = smin(d, cap(p, (-.02, 3.02, -.42), (-.02, 3.02, .42), .2), .15); d = smin(d, cap(p, (-.05, 3.1, 0), (-.05, 3.35, 0), .2), .1)
        d = smin(d, chain(p, [(-.02, 3.02, .45), e1, h1], .2, .14), .07); d = smin(d, chain(p, [(-.02, 3.02, -.45), e2, h2], .2, .14), .07)
        a = np.arctan2(p[..., 2], p[..., 0]); return d + .02 * np.sin(a * 9 + p[..., 1] * 3) * np.clip(2.2 - p[..., 1], 0, 1)
    return f
def flegs(p): q = Z(p); return smin(chain(q, [(0, 1.5, .22), (.03, .85, .25), (0, .18, .26)], .27, .17), cap(q, (0, .09, .26), (.3, .07, .3), .12, .1), .06)
def fsampin(p):
    a = np.arctan2(p[..., 2], p[..., 0]); r = np.sqrt(p[..., 0] ** 2 + (p[..., 2] * .88) ** 2); y = p[..., 1]; w = .47 + (2.1 - y) * .16 + .022 * np.sin(a * 14 + y * 4)
    return np.maximum(np.maximum(r - w, y - 2.12 - .03 * np.sin(a * 3)), .98 + .22 * np.cos(a - .5) - y) * .8
def fbelt(p): a = np.arctan2(p[..., 2], p[..., 0]); r = np.sqrt(p[..., 0] ** 2 + (p[..., 2] * .88) ** 2); return U(np.sqrt((r - .485) ** 2 + ((p[..., 1] - 2.12) * .6) ** 2) - .06, ell(p, (.54, 2.12, 0), (.07, .13, .16)))
def fhand(k):
    _, h1, _, h2 = POSE[k]
    def f(p):
        o = []
        for e, h in [(POSE[k][0], h1), (POSE[k][2], h2)]:
            e, h = np.array(e), np.array(h); u = (h - e) / np.linalg.norm(h - e); c = h + u * .13; d = ell(p, tuple(c), (.13, .12, .1)); sd = np.array([0, 0, 1.])
            for i in range(4): b = c + u * .06 + sd * (i - 1.5) * .05; d = smin(d, cap(p, tuple(b), tuple(b + u * .15 + np.array([0, -.04, 0])), .032, .024), .02)
            o.append(smin(d, cap(p, tuple(c), tuple(c + u * .08 + np.array([.02, .11, 0])), .035, .026), .02))
        return U(*o)
    return f
def tangan(p): # tangan gergasi mencengkam ke bawah
    d = smin(ell(p, (0, 2.1, 0), (.95, .8, .5)), cap(p, (0, 2.6, 0), (0, 4.6, 0), .52, .6), .3)
    for x, z, L in [(-.62, .3, .95), (-.22, .42, 1.1), (.2, .42, 1.08), (.6, .3, .9)]: d = smin(d, chain(p, [(x, 1.75, z * .6), (x * 1.35, 1.15, z + .55), (x * 1.2, .55, z + .45), (x * .9, .55 - L * .5, z + .05)], .235, .13), .1)
    d = smin(d, chain(p, [(-.7, 2.0, 0), (-1.35, 1.45, -.05), (-1.3, .8, .1), (-.95, .3, .15)], .28, .15), .14); return d
gelang = lambda p: np.minimum(np.sqrt((np.sqrt(p[..., 0] ** 2 + p[..., 2] ** 2) - .56) ** 2 + (p[..., 1] - 3.2) ** 2), np.sqrt((np.sqrt(p[..., 0] ** 2 + p[..., 2] ** 2) - .58) ** 2 + (p[..., 1] - 3.42) ** 2)) - .075
def hull(p): # badan kapal Portugis, haluan ke +x, garis air y=0
    x, y, z = p[..., 0], p[..., 1], np.abs(p[..., 2]); u = np.clip((x + 1.75) / 3.5, 0, 1); w = .56 * np.sin(np.pi * np.clip(u * .86 + .12, 0, 1)) ** .6 * np.clip(.55 + y * .55, .15, 1.0)
    deck = .5 + np.where(x < -.75, .62, 0) + np.where(x < -1.25, .32, 0) + np.where(x > .95, .5, 0) + x * x * .05; keel = -.5 + np.clip(x - .9, 0, 2) ** 2 * .9
    d = np.maximum(np.maximum(z - w, y - deck), np.maximum(keel - y, np.abs(x) - 1.78)); rail = np.abs(np.mod(y + .02, .2) - .1) - .02; return (d - .016 * (rail < 0)) * .6
def jhull(p):
    x, y, z = p[..., 0], p[..., 1], np.abs(p[..., 2]); w = .45 * np.sqrt(np.clip(1 - (x / 1.65) ** 2, 0, 1)) * np.clip(.7 + y * .6, .2, 1); return np.maximum(np.maximum(z - w, y - .22 - x * x * .2), np.maximum(-.3 + x * x * .15 - y, np.abs(x) - 1.6)) * .6
E1 = ((-2.4, -.05, -1.5), (4.1, 4.3, 1.5))
PARTS = [("gajah_badan", body, *E1, .036), ("gajah_kepala", head, (.5, 1.5, -1.1), (4.1, 4.2, 1.1), .03), ("gajah_telinga", ears, (.3, 1.2, -2.), (2.3, 4.3, 2.), .025), ("gajah_gading", tusk, (1.9, 2., -.7), (3.6, 2.9, .7), .02), ("gajah_mata", eye, (2.2, 3, -.6), (2.5, 3.3, .6), .012), ("gajah_kain", cloth, (-1.2, 1.6, -1.4), (1., 3.8, 1.4), .02), ("gajah_emas", trim, (-1.3, 1.6, -1.4), (3, 4.2, 1.4), .02), ("gajah_tempat", seat, (-1.1, 3.2, -.8), (.9, 4.4, .8), .02),
  ("sultan_kulit", skin, (-.5, 3.4, -.8), (1.2, 5.8, .9), .014), ("sultan_baju", robe, (-.7, 3.4, -.8), (1.1, 5.6, .9), .016), ("sultan_emas", gold, (-.7, 3.8, -.8), (1.1, 6.3, .9), .012), ("sultan2_kulit", skin2, (-.5, 3.4, -.8), (1.2, 5.8, .9), .014), ("sultan2_baju", robe2, (-.7, 3.4, -.8), (1.1, 5.6, .9), .016), ("sultan2_emas", gold2, (-.7, 3.8, -.8), (1.1, 6.3, .9), .012), ("payung", umb, (-1.9, 6.0, -1.35), (.8, 7.2, 1.35), .018), ("payung_tiang", pole, (-.7, 3.4, -.15), (-.4, 6.9, .15), .012), ("keris_hulu", hilt, (-.4, -.2, -.3), (.8, 1.6, .3), .011), ("keris_ganja", ganja, (-.8, -.3, -.35), (.7, .4, .35), .01),
  ("muka", face, (-.62, -.95, -.6), (.75, .75, .6), .0095), ("muka_mata", eyew, (.15, -.1, -.3), (.45, .2, .3), .009), ("muka_iris", iris, (.25, -.06, -.25), (.45, .15, .25), .006), ("muka_rambut", hair, (.1, -.65, -.4), (.55, .35, .4), .008),
  ("topi_tengkolok", tengkolok, (-.75, .0, -.7), (.75, 1.4, .7), .014), ("topi_serban", serban, (-.75, 0, -.7), (.75, 1., .7), .015), ("topi_morion", morion, (-.95, .05, -.75), (.95, 1.05, .75), .014),
  ("tokoh_kaki", flegs, (-.5, -.1, -.7), (.6, 1.95, .7), .025), ("tokoh_sampin", fsampin, (-.9, .6, -.95), (.9, 2.3, .95), .025), ("tokoh_tali", fbelt, (-.75, 1.85, -.8), (.8, 2.4, .8), .018),
  *[(f"tokoh_{k}_baju", fbody(k), (-.8, 1., -1.1), (1.9, 3.75, 1.1), .03) for k in POSE], *[(f"tokoh_{k}_tangan", fhand(k), (.1, 1.4, -.9), (2.1, 4., .8), .02) for k in POSE],
  ("tangan", tangan, (-2., -.4, -1.), (1.6, 5.4, 1.6), .035), ("tangan_gelang", gelang, (-.8, 3, -.8), (.8, 3.65, .8), .02), ("kapal", hull, (-2., -.7, -.8), (2., 1.9, .8), .025), ("jong", jhull, (-1.8, -.5, -.6), (1.8, 1., .6), .025)]
def one(i): save(*PARTS[i])
if __name__ == "__main__":  # python sculpt.py <folder> [nama bahagian ...]
    from multiprocessing import get_context
    with get_context("fork").Pool(4) as pool: pool.map(one, [i for i, a in enumerate(PARTS) if len(sys.argv) < 3 or a[0].startswith(tuple(sys.argv[2:]))], 1)
