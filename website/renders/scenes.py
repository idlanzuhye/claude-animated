"""The EYzii studio set: seven path-traced scenes sharing one light, one palette, one floor."""
import math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from geo import *

DEEP, OCEAN, SKY = "#071B35", "#1769AA", "#65A9E8"
FONT = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
tau = 2 * math.pi


def cam(o, t, fov, w, h, ap=0.0, focus=None, spp=64):
    o, t = np.array(o, float), np.array(t, float)
    f = np.linalg.norm(np.array(focus, float) - o) if focus is not None else np.linalg.norm(t - o)
    d = {"type": "thinlens" if ap else "perspective", "fov": fov, "fov_axis": "larger" if w >= h else "y",
         "to_world": T().look_at(origin=list(o), target=list(t), up=[0, 0, 1]),
         "film": {"type": "hdrfilm", "width": w, "height": h, "pixel_format": "rgb", "component_format": "float32",
                  "rfilter": {"type": "box"}},
         "sampler": {"type": "independent", "sample_count": spp}}
    if ap:
        d |= {"aperture_radius": ap, "focus_distance": float(f)}
    return d


def wash(pos, look, c, power, cut=60):
    """Invisible spot used to paint light on walls."""
    return {"type": "spot", "to_world": T().look_at(origin=pos, target=look, up=[0.01, 0.02, 1]),
            "intensity": rgb(c, power), "cutoff_angle": cut, "beam_width": cut * 0.15}


def base(depth=10, amb=0.02):
    return {"type": "scene",
            "integrator": {"type": "aov", "aovs": "alb:albedo,nn:sh_normal", "img": {"type": "path", "max_depth": depth}},
            "amb": {"type": "constant", "radiance": rgb(DEEP, amb * 10)}}


def stage(s, wall=6.0, rough=0.28, floor="#0c2a4d", wallc="#0f3a68"):
    """Polished floor and a curved cyclorama."""
    s["floor"] = {"type": "rectangle", "to_world": T().scale([60, 60, 1]), "bsdf": paint(floor, rough)}
    a = np.linspace(0, math.pi / 2, 24); R = 2.5
    V, N, F = [], [], []
    pts = [(wall - R + R * math.sin(x), R - R * math.cos(x), -math.sin(x), math.cos(x)) for x in a] + [(wall, 40, -1, 0)]
    for y, z, ny, nz in pts:
        for x in (-60, 60):
            V.append((x, y, z + 0.002)); N.append((0, ny, nz))
    for i in range(len(pts) - 1):
        F += [(2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2)]
    s["cyc"] = mesh(ply(V, N, np.zeros((len(V), 2)), F), paint(wallc, 0.7))
    return s


# ---------------------------------------------------------------- 1. lens (hero)
def lens_text():
    p = f"{CACHE}/ring.png"
    W, H = 6144, 160
    im = Image.new("RGB", (W, H), (9, 10, 12)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 104)
    for x, t in ((0.02, "EYzii FILM PRODUCTION"), (0.36, "YOUR BUSINESS"), (0.58, "OUR STORY"), (0.76, "YOUR GROWTH")):
        cx = int(x * W)
        for ch in t:                                   # tracked-out engraving
            d.text((cx, 14), ch, font=f, fill=(196, 214, 232)); cx += int(d.textlength(ch, font=f)) + 14
    im.transpose(Image.FLIP_LEFT_RIGHT).save(p)        # lens faces -Z in lathe space
    return p


def iris(open_, z, s, n=11):
    """Overlapping aperture blades leaving an n-sided opening of radius open_."""
    m = {"type": "twosided", "b": {"type": "principled", "base_color": rgb("#8b9cae"), "roughness": 0.38, "metallic": 0.55}}
    for i in range(n):
        L = 0.62
        P = [(open_, -L), (open_ + 0.7, -L), (open_ + 0.7, L), (open_, L)]
        tf = T().rotate([0, 0, 1], 360 * i / n) @ T().translate([0, 0, z]) @ T().rotate([0, 1, 0], 2) @ T().rotate([1, 0, 0], 3.2)
        s[f"bl{i}"] = mesh(prism(P, 0.004), m, LENS @ tf)


# lathe Z axis -> world -Y (towards camera)
LENS = T().rotate([1, 0, 0], 90)


def lens(w, h, t=0.0, spp=64, portrait=False):
    th = tau * t
    s = base(14, 0.03)
    blk = {"type": "twosided", "b": {"type": "principled", "base_color": rgb("#0b0d11"), "roughness": 0.32, "specular": 0.6}}
    sat = {"type": "twosided", "b": {"type": "principled", "base_color": rgb("#0a0c10"), "roughness": 0.5, "specular": 0.4}}
    # outer barrel. z=0 is the front rim, negative z goes back to the camera body
    def L(name, prof, b, seg=256, smooth=False, tf=None):
        s[name] = mesh(lathe(prof, seg, smooth), b, LENS @ tf if tf is not None else LENS)
    L("rim", [(1.10, -0.42), (1.16, -0.40), (1.16, -0.03), (1.13, 0.0), (1.05, 0.0), (1.035, -0.015), (1.035, -0.10)], blk)
    s["ring"] = mesh(lathe([(1.035, -0.10), (0.865, -0.16)], 256),
                     {"type": "twosided", "b": {"type": "principled", "roughness": 0.35, "specular": 0.5,
                      "base_color": {"type": "bitmap", "filename": lens_text(), "to_uv": mi.ScalarTransform3f().scale([1, 1])}}},
                     LENS @ T().rotate([0, 0, 1], 200))
    L("lip", [(0.865, -0.16), (0.855, -0.15), (0.835, -0.15), (0.825, -0.17), (0.825, -0.30)], metal("#8fa6bd", 0.18))
    # ribbed inner baffles
    prof = [(0.825, -0.30)]
    for i in range(9):
        r = 0.82 - i * 0.022; z = -0.42 - i * 0.075
        prof += [(r, z), (r - 0.022, z)]
    L("baffle", prof, {"type": "twosided", "b": {"type": "principled", "base_color": rgb("#1b2530"), "roughness": 0.35, "specular": 0.4}})
    # barrel sections + geared focus ring
    L("b1", [(1.10, -0.95), (1.10, -0.42)], sat)
    s["gear"] = mesh(lathe([(1.12, -1.36), (1.17, -1.34), (1.17, -0.97), (1.12, -0.95)], 256), blk, LENS)
    foc = 16 * math.sin(th)
    for i in range(120):
        s[f"g{i}"] = mesh(rbox(0.032, 0.05, 0.34, 0.008, 2), blk,
                          LENS @ T().rotate([0, 0, 1], 3 * i + foc) @ T().translate([0, 1.185, -1.155]))
    L("b2", [(1.22, -2.3), (1.26, -2.27), (1.26, -1.45), (1.22, -1.40), (1.10, -1.40)], sat)
    L("blue", [(1.262, -1.62), (1.268, -1.615), (1.268, -1.565), (1.262, -1.56)], metal(OCEAN, 0.3, 1.4))
    for i in range(72):                                # distance scale
        big = i % 6 == 0
        s[f"k{i}"] = mesh(rbox(0.008 if not big else 0.014, 0.006, 0.12 if big else 0.06, 0.002, 1), matte("#dfe9f3"),
                          LENS @ T().rotate([0, 0, 1], 5 * i + foc) @ T().translate([0, 1.261, -1.78]))
    s["body"] = mesh(rbox(3.3, 2.6, 3.0, 0.16, 6), sat, T().translate([0.15, 3.6, 0.1]))
    # glass: convex front element, deeper coated elements, iris
    def element(name, R, r, z, tint, ior, bend=1.0, back=0.18):
        a = np.linspace(0, math.asin(r / R), 40)
        front = [(max(R * math.sin(x), 1e-4), z + bend * (R * math.cos(x) - R)) for x in a][::-1]
        edge = front[0][1]
        bk = [(1e-4, edge - back), (r, edge - back)]
        s[name] = mesh(lathe(front, 192, True), glass(tint, ior), LENS)
        s[name + "b"] = mesh(lathe(bk, 192), glass(tint, ior), LENS)
        s[name + "e"] = mesh(lathe([bk[1], front[0]], 192), blk, LENS)
    element("e1", 1.55, 0.825, -0.06, (0.42, 0.72, 1.0), 1.75)
    element("e2", 1.10, 0.60, -0.62, (0.55, 0.45, 1.0), 1.85, back=0.06)
    iris(0.25 + 0.07 * math.cos(th), -1.02, s)
    s["back"] = mesh(lathe([(1e-4, -1.5), (0.7, -1.5)], 64), matte("#02050a"), LENS)
    # light: moving key strip, broad blue fill, rim
    kx = -3.6 + 1.5 * math.sin(th)
    s["key"] = softbox([kx, -4.2, 3.1 + 0.5 * math.cos(th)], [0, 0, 0], 1.5, 3.4, "#dcecff", 7.5)
    s["fill"] = softbox([4.6, -3.6, 0.6], [0, 0, 0], 1.0, 5.0, SKY, 5.0)
    s["top"] = softbox([0.5, 1.2, 4.2], [0, 0.6, 0], 5.0, 0.8, "#bfe0ff", 9)
    s["rim"+"l"] = softbox([-4.8, 3.0, 0.4], [0, 1, 0], 0.7, 5.0, OCEAN, 26)
    s["wall"] = {"type": "rectangle", "to_world": T().look_at(origin=[0, 9, 0], target=[0, 0, 0], up=[0, 0, 1]) @ T().scale([30, 20, 1]),
                 "bsdf": matte("#0b2b52")}
    s["wl"] = wash([-1.0, 5.6, 0.6], [-2.2, 9, 0.4], "#6fb0ee", 30)
    s["in"] = wash([-1.6, -7.0, 1.6], [0, 0, -0.1], "#e3f0ff", 260, 14)
    sw, sv = 0.16 * math.sin(th), 0.09 * math.cos(th)
    if portrait:
        s["sensor"] = cam([-2.35 + sw, -5.2, 0.75 + sv], [-0.12, 0, -0.66], 37, w, h, 0.045, [-0.35, -0.02, 0.4], spp)
    else:
        s["sensor"] = cam([-2.9 + sw, -4.2, 0.62 + sv], [-0.92, 0, 0.0], 41, w, h, 0.05, [-0.4, -0.02, 0.3], spp)
    return s


# ---------------------------------------------------------------- 2. clapper (promotional)
def slate_text():
    p = f"{CACHE}/slate.png"; W, H = 1800, 1180
    im = Image.new("RGB", (W, H), (10, 14, 20)); d = ImageDraw.Draw(im); c = (226, 236, 246)
    f = lambda z: ImageFont.truetype(FONT, z)
    d.rectangle((50, 50, W - 50, H - 50), outline=c, width=7)
    d.line((50, 400, W - 50, 400), fill=c, width=7); d.line((50, 760, W - 50, 760), fill=c, width=7)
    for x in (620, 1200): d.line((x, 400, x, 760), fill=c, width=7)
    d.line((900, 760, 900, H - 50), fill=c, width=7)
    d.text((100, 90), "PRODUCTION", font=f(46), fill=c); d.text((100, 170), "EYzii Film Production", font=f(142), fill=c)
    for x, a, b in ((100, "ROLL", "01"), (670, "SCENE", "01"), (1250, "TAKE", "01")):
        d.text((x, 430), a, font=f(46), fill=c); d.text((x, 500), b, font=f(200), fill=c)
    d.text((100, 795), "DIRECTOR", font=f(46), fill=c); d.text((950, 795), "CAMERA", font=f(46), fill=c)
    im.transpose(Image.FLIP_TOP_BOTTOM).save(p); return p


def clapper(w, h, t=0, spp=128, portrait=False):
    s = stage(base(8, 0.05))
    blk, wht = paint("#0b0f15", 0.4), paint("#e9f1f9", 0.4)
    R = T().translate([0, 0, 0.03]) @ T().rotate([0, 0, 1], -24) @ T().rotate([1, 0, 0], -12)
    s["slab"] = mesh(rbox(3.0, 0.12, 1.98, 0.03), blk, R @ T().translate([0, 0, 1.0]))
    s["face"] = {"type": "rectangle", "bsdf": tex(slate_text(), 0.35),
                 "to_world": R @ T().translate([0, -0.0615, 1.0]) @ T().rotate([1, 0, 0], 90) @ T().scale([1.46, 0.955, 1])}
    def stick(nm, M, flip):
        s[nm] = mesh(rbox(3.0, 0.16, 0.30, 0.025), blk, M @ T().translate([1.5, 0, 0.15]))
        for i in range(6):
            x = 0.10 + i * 0.5; k = 0.17 * flip
            P = [(x, 0.012), (x + 0.24, 0.012), (x + 0.24 + k, 0.288), (x + k, 0.288)]
            s[f"{nm}{i}"] = mesh(prism(P, 0.004), wht, M @ T().translate([0, -0.081, 0]) @ T().rotate([1, 0, 0], 90))
    stick("lo", R @ T().translate([-1.5, 0, 2.0]), 1)
    stick("hi", R @ T().translate([-1.5, 0, 2.33]) @ T().rotate([0, 1, 0], -24), -1)
    s["hinge"] = mesh(cyl(0.09, 0.22, 0.02), metal("#a9bccf", 0.25), R @ T().translate([-1.38, 0.11, 2.27]) @ T().rotate([1, 0, 0], 90))
    s["k"] = softbox([-4.5, -4.5, 5.0], [0, 0, 1.2], 3, 3, "#eaf4ff", 9)
    s["r"] = softbox([4.6, 1.8, 2.6], [0, 0, 1.4], 0.8, 4.5, SKY, 22)
    s["b"] = wash([-1, 1.5, 0.5], [-1.2, 6, 2.2], "#7fb6ea", 34)
    s["sensor"] = cam([1.6, -8.6, 1.5], [0.05, 0, 1.62], 32 if portrait else 34, w, h, 0.05, [0, -0.3, 1.4], spp)
    return s


# ---------------------------------------------------------------- 3. bottle (product)
def bottle(w, h, t=0, spp=160, portrait=False):
    s = stage(base(16, 0.05), wallc="#1b5b97")
    s["pl"] = mesh(cyl(1.25, 0.55, 0.03, 200), paint("#dbe8f5", 0.35))
    s["pl2"] = mesh(cyl(0.8, 1.05, 0.03, 160), paint(OCEAN, 0.35), T().translate([1.35, 1.2, 0]))
    z0 = 0.552
    body = [(1e-4, z0), (0.46, z0), (0.50, z0 + 0.04), (0.50, z0 + 1.38), (0.49, z0 + 1.46), (0.45, z0 + 1.52), (0.38, z0 + 1.55), (0.20, z0 + 1.57), (0.20, z0 + 1.7), (1e-4, z0 + 1.7)]
    s["gl"] = mesh(lathe(body, 200, True), {"type": "dielectric", "int_ior": 1.48, "ext_ior": 1.0})
    liq = [(1e-4, z0 + 0.12), (0.40, z0 + 0.12), (0.435, z0 + 0.155), (0.435, z0 + 1.12), (1e-4, z0 + 1.12)]
    s["lq"] = mesh(lathe(liq, 200), {"type": "roughplastic", "diffuse_reflectance": rgb(OCEAN, 1.5), "alpha": 0.05})
    s["cap"] = mesh(cyl(0.25, 0.52, 0.025, 160), paint("#f4f8fc", 0.25), T().translate([0, 0, z0 + 1.63]))
    s["band"] = mesh(lathe([(0.252, 0), (0.262, 0.01), (0.262, 0.06), (0.252, 0.07)], 160), metal("#cfe0f0", 0.15), T().translate([0, 0, z0 + 1.60]))
    s["ball"] = {"type": "sphere", "center": [-0.82, -0.42, z0 + 0.17], "radius": 0.17, "bsdf": metal("#dcebfa", 0.12)}
    s["k"] = softbox([-4.2, -2.6, 3.6], [0, 0, 1.4], 2.4, 4.0, "#f2f8ff", 11)
    s["r"] = softbox([3.4, -0.6, 2.2], [0, 0, 1.4], 0.7, 4.5, "#d6eaff", 15)
    s["b"] = wash([0, 2.2, 0.8], [0.5, 6, 2.0], "#a9d2f6", 34)
    s["sensor"] = cam([0.35, -7.2, 1.9], [0.12, 0, 1.42], 31 if portrait else 32, w, h, 0.05, [0, -0.45, 1.4], spp)
    return s


# ---------------------------------------------------------------- 4. shop (story / about)
def shop(w, h, t=0, spp=160, portrait=False, wide=False):
    s = stage(base(8, 0.05), wall=7.0)
    wallm, trim = paint("#c9dbec", 0.6), paint("#f3f8fd", 0.45)
    dark, wood = paint("#0b2444", 0.4), paint("#b98a5e", 0.5)
    def box(n, c, sz, m, r=0.02): s[n] = mesh(rbox(*sz, r, 3), m, T().translate(c))
    box("plinth", [0, 0.9, 0.06], [4.3, 3.0, 0.12], paint("#e4eef8", 0.5), 0.03)
    # shell with a window and a door opening
    box("w1", [-1.72, 0, 1.35], [0.26, 0.2, 2.5], wallm); box("w2", [0.52, 0, 1.35], [0.26, 0.2, 2.5], wallm)
    box("w3", [1.72, 0, 1.35], [0.26, 0.2, 2.5], wallm)
    box("w4", [-0.6, 0, 0.40], [2.0, 0.2, 0.56], dark); box("w5", [0, 0, 2.42], [3.7, 0.2, 0.7], wallm)
    box("wl", [-1.8, 1.0, 1.35], [0.1, 2.0, 2.5], wallm); box("wr", [1.8, 1.0, 1.35], [0.1, 2.0, 2.5], wallm)
    box("bk", [0, 2.0, 1.35], [3.7, 0.1, 2.5], paint("#e8d9c6", 0.7)); box("rf", [0, 0.95, 2.78], [3.95, 2.35, 0.12], trim)
    box("cor", [0, -0.03, 2.70], [3.95, 0.34, 0.10], trim); box("sill", [-0.6, -0.08, 0.70], [2.08, 0.34, 0.05], trim)
    for i, x in enumerate((-1.56, -0.6, 0.36)): box(f"m{i}", [x, 0, 1.4], [0.05, 0.08, 1.4], trim, 0.01)
    box("mt", [-0.6, 0, 2.05], [1.98, 0.08, 0.05], trim, 0.01)
    # door
    D = T().translate([0.68, 0.0, 0]) @ T().rotate([0, 0, 1], 52)
    for n, c, sz in (("d1", [0.05, 0, 1.08], [0.1, 0.06, 1.9]), ("d2", [0.83, 0, 1.08], [0.1, 0.06, 1.9]),
                     ("d3", [0.44, 0, 1.98], [0.88, 0.06, 0.1]), ("d4", [0.44, 0, 0.36], [0.88, 0.06, 0.46])):
        s[n] = mesh(rbox(*sz, 0.015, 3), paint(OCEAN, 0.4), D @ T().translate(c))
    s["knob"] = {"type": "sphere", "to_world": D @ T().translate([0.8, -0.06, 1.0]) @ T().scale(0.035), "bsdf": metal("#e2c58e", 0.2)}
    # striped awning
    n = 14
    for i in range(n):
        a = 3.56 / n; x = -1.78 + a * (i + 0.5)
        m = paint(OCEAN if i % 2 == 0 else "#f4f9fe", 0.55)
        s[f"a{i}"] = mesh(rbox(a, 1.02, 0.022, 0.005, 2), m, T().translate([x, -0.52, 2.20]) @ T().rotate([1, 0, 0], 27))
        s[f"v{i}"] = mesh(rbox(a, 0.02, 0.17, 0.005, 2), m, T().translate([x, -0.975, 1.89]))
        s[f"q{i}"] = mesh(cyl(a / 2, 0.02, 0.004, 32), m, T().translate([x, -0.965, 1.81]) @ T().rotate([1, 0, 0], 90))
    # stock on shelves, counter
    rng = np.random.default_rng(4)
    pal = ["#f4f8fc", OCEAN, SKY, "#e9c48f", "#0b2444", "#d98c5f"]
    for k, z in enumerate((0.95, 1.45, 1.95)):
        box(f"sh{k}", [-0.2, 1.75, z], [3.2, 0.36, 0.04], wood, 0.01)
        x = -1.7
        while x < 1.3:
            g, hh = rng.uniform(0.07, 0.13), rng.uniform(0.18, 0.36)
            m = paint(pal[rng.integers(6)], 0.4)
            s[f"i{k}{int(x*1000)}"] = (mesh(cyl(g * 0.8, hh, 0.015, 40), m, T().translate([x, 1.68, z + 0.02])) if rng.random() < .6
                                       else mesh(rbox(g * 1.7, g * 1.7, hh, 0.012, 3), m, T().translate([x, 1.68, z + 0.02 + hh / 2])))
            x += g * 2 + rng.uniform(0.03, 0.13)
    box("ct", [-0.7, 0.75, 0.55], [1.7, 0.5, 0.9], wood); box("ctt", [-0.7, 0.75, 1.02], [1.8, 0.6, 0.05], trim)
    for i, x in enumerate((-1.3, -0.95, -0.55, -0.15)):
        s[f"c{i}"] = mesh(cyl(0.09 + 0.02 * (i % 2), 0.2 + 0.06 * (i % 3), 0.02, 48), paint(pal[(i * 2 + 3) % 6], 0.35), T().translate([x, 0.62, 1.05]))
    for i, x in enumerate((-1.05, -0.15, 1.1)):
        s[f"bulb{i}"] = {"type": "sphere", "center": [x, 0.55, 2.02], "radius": 0.085,
                         "bsdf": matte("#000000"), "emitter": {"type": "area", "radiance": rgb("#ffc78a", 58)}}
        s[f"wire{i}"] = rod([x, 0.55, 2.1], [x, 0.55, 2.75], 0.008, dark)
    # plants
    for i, x in enumerate((1.98, -2.0)):
        s[f"pot{i}"] = mesh(lathe([(0.12, 0), (0.17, 0.28), (0.15, 0.28), (0.14, 0.22), (1e-4, 0.22)], 64), paint("#f1f6fb", 0.5), T().translate([x, -0.28, 0.12]))
        for j in range(26):
            ph, tl = rng.uniform(0, 360), rng.uniform(4, 48)
            s[f"lf{i}{j}"] = {"type": "sphere", "bsdf": paint("#3f7a63", 0.5),
                              "to_world": T().translate([x, -0.28, 0.32]) @ T().rotate([0, 0, 1], ph) @ T().rotate([0, 1, 0], tl) @ T().translate([0, 0, 0.26]) @ T().scale([0.05, 0.012, 0.25])}
    s["k"] = softbox([-5.0, -5.5, 6.0], [0, 0, 1.4], 3, 3, "#dcecff", 7.5)
    s["r"] = softbox([5.5, 1.0, 3.6], [0.5, 0, 1.4], 1.0, 4.0, SKY, 18)
    s["b"] = wash([-1.5, 2.6, 0.4], [-1.5, 7, 3.0], "#7fb6ea", 60)
    s["b2"] = wash([2.5, 2.6, 0.4], [3.0, 7, 2.6], "#5fa0dd", 36)
    if wide:   # the crew: a cinema camera on sticks and a softbox on a stand
        cx, cy = 3.0, -2.6
        blk = paint("#0d1218", 0.35)
        for i in range(3):
            a = math.radians(90 + 120 * i + 20)
            s[f"t{i}"] = rod([cx, cy, 1.28], [cx + 0.62 * math.cos(a), cy + 0.62 * math.sin(a), 0.02], 0.03, blk)
        H = T().translate([cx, cy, 1.52]) @ T().rotate([0, 0, 1], 42)
        s["hd"] = mesh(cyl(0.12, 0.14, 0.02), metal("#7d92a8", 0.3), T().translate([cx, cy, 1.24]))
        s["cb"] = mesh(rbox(0.36, 0.62, 0.36, 0.04), blk, H); s["ln"] = mesh(cyl(0.15, 0.5, 0.02), blk, H @ T().translate([0, 0.3, 0]) @ T().rotate([1, 0, 0], -90))
        s["mb"] = mesh(rbox(0.5, 0.16, 0.38, 0.03), blk, H @ T().translate([0, 0.82, 0])); s["hn"] = mesh(rbox(0.08, 0.5, 0.06, 0.02), blk, H @ T().translate([0, 0, 0.30]))
        for i, y in enumerate((-0.18, 0.18)): s[f"hp{i}"] = mesh(rbox(0.05, 0.05, 0.14, 0.01), blk, H @ T().translate([0, y, 0.24]))
        s["mon"] = mesh(rbox(0.05, 0.40, 0.26, 0.015), blk, H @ T().translate([-0.34, -0.1, 0.22]))
        s["tally"] = {"type": "sphere", "to_world": H @ T().translate([-0.1, -0.31, 0.12]) @ T().scale(0.022), "emitter": {"type": "area", "radiance": rgb("#ff3b30", 14)}}
        lx, ly, lz = -3.7, -1.7, 2.75
        s["ls"] = rod([lx, ly, 0.3], [lx, ly, lz], 0.03, blk)
        for i in range(3):
            a = math.radians(30 + 120 * i); s[f"lt{i}"] = rod([lx, ly, 0.5], [lx + 0.55 * math.cos(a), ly + 0.55 * math.sin(a), 0.02], 0.022, blk)
        B = T().look_at(origin=[lx, ly, lz], target=[0, 0, 1.2], up=[0, 0, 1])
        s["lb"] = mesh(rbox(1.0, 1.3, 0.14, 0.03), blk, B)
        s["lf"] = {"type": "rectangle", "to_world": B @ T().translate([0, 0, 0.075]) @ T().scale([0.46, 0.61, 1]), "bsdf": matte("#000000"),
                   "emitter": {"type": "area", "radiance": rgb("#eef6ff", 9)}}
        if portrait: s["sensor"] = cam([1.0, -12.5, 2.2], [0.1, 0, 1.45], 40, w, h, 0.05, [0, -0.5, 1.4], spp)
        else: s["sensor"] = cam([1.2, -11.5, 2.0], [0.0, 0, 1.75], 43, w, h, 0.05, [0, -0.5, 1.4], spp)
    else:
        s["sensor"] = cam([-1.9, -7.4, 1.5], [-0.1, 0, 1.42], 37 if portrait else 36, w, h, 0.05, [0, -0.6, 1.4], spp)
    return s


# ---------------------------------------------------------------- 5. phone (social)
def phone(w, h, t=0, spp=160, portrait=False, screen=None):
    s = stage(base(8, 0.05), wallc="#12467c")
    R = T().translate([0, 0, 1.78]) @ T().rotate([0, 0, 1], 20) @ T().rotate([1, 0, 0], -5)
    s["fr"] = mesh(rbox(1.32, 0.15, 2.72, 0.072, 8), metal("#9fb6cc", 0.22), R)
    s["gl"] = mesh(rbox(1.27, 0.02, 2.67, 0.009, 2), paint("#04070b", 0.06), R @ T().translate([0, -0.071, 0]))
    s["sc"] = {"type": "rectangle", "to_world": R @ T().translate([0, -0.0835, 0]) @ T().rotate([1, 0, 0], 90) @ T().scale([0.60, 1.0667 * 1.18, 1]),
               "bsdf": matte("#000000"), "emitter": {"type": "area", "radiance": {"type": "bitmap", "filename": screen}}}
    blk = paint("#0d1218", 0.3)
    s["cl"] = mesh(rbox(0.5, 0.34, 0.16, 0.03), blk, R @ T().translate([0, 0.02, -1.42])); s["nk"] = rod([0, 0, 0.12], [0, 0.04, 0.42], 0.05, metal("#8ba1b7", 0.25))
    s["bs"] = mesh(cyl(0.62, 0.12, 0.03, 160), blk)
    # ring light standing behind, facing the viewer
    V, N, F = [], [], []; m, k = 96, 20; Rr, rr = 1.62, 0.10
    for i in range(m + 1):
        a = tau * i / m
        for j in range(k + 1):
            b = tau * j / k; q = (math.cos(b) * math.cos(a), math.sin(b), math.cos(b) * math.sin(a))
            V.append((Rr * math.cos(a) + rr * q[0], rr * q[1], Rr * math.sin(a) + rr * q[2])); N.append(q)
    for i in range(m):
        for j in range(k):
            o = i * (k + 1) + j; F += [(o, o + k + 1, o + k + 2), (o, o + k + 2, o + 1)]
    s["rl"] = mesh(ply(V, N, np.zeros((len(V), 2)), F), matte("#000000"), T().translate([0.42, 1.9, 2.15]), emitter={"type": "area", "radiance": rgb("#d9ecff", 5.5)})
    s["rs"] = rod([0.42, 1.95, 0], [0.42, 1.95, 0.56], 0.035, blk)
    s["k"] = softbox([-4.5, -3.8, 4.2], [0, 0, 1.6], 2.4, 3.0, "#eaf4ff", 6)
    s["r"] = softbox([4.2, 0.2, 2.2], [0, 0, 1.6], 0.7, 4.5, SKY, 20)
    s["b"] = wash([0.4, 3.0, 0.6], [0.4, 6, 2.6], "#5fa0dd", 14)
    s["sensor"] = cam([-0.75, -8.2, 1.9], [0.12, 0, 1.78], 35 if portrait else 34, w, h, 0.06, [0, -0.1, 1.8], spp)
    return s


# ---------------------------------------------------------------- 6. cinema (portfolio)
def cinema(w, h, t=0, spp=160, portrait=False):
    s = base(8, 0.03)
    s["floor"] = {"type": "rectangle", "to_world": T().scale([40, 40, 1]), "bsdf": paint("#0a1e38", 0.4)}
    sw, sh, sz, sy = (8.6, 4.5, 3.75, 9.0) if not portrait else (4.6, 5.6, 4.6, 9.0)
    g = np.zeros((256, 256, 3), np.float32)
    yy, xx = np.mgrid[-1:1:256j, -1:1:256j]
    g[:] = np.array(hexc("#bfdcf8")) * (1.15 * np.exp(-0.35 * (xx ** 2 + yy ** 2)))[..., None]
    mi.Bitmap(g).write(f"{CACHE}/screen.exr")
    s["screen"] = {"type": "rectangle", "to_world": T().translate([0, sy, sz]) @ T().rotate([1, 0, 0], 90) @ T().scale([sw / 2, sh / 2, 1]),
                   "bsdf": matte("#000000"), "emitter": {"type": "area", "radiance": {"type": "bitmap", "filename": f"{CACHE}/screen.exr", "raw": True}}}
    s["mask"] = mesh(rbox(sw + 0.4, 0.2, sh + 0.4, 0.03), paint("#03070d", 0.5), T().translate([0, sy + 0.13, sz]))
    s["wb"] = {"type": "rectangle", "to_world": T().translate([0, sy + 0.4, 5]) @ T().rotate([1, 0, 0], 90) @ T().scale([30, 12, 1]), "bsdf": paint("#0c2747", 0.7)}
    X = 5.3 if not portrait else 3.1
    for sd in (-1, 1):                                   # ribbed acoustic walls
        for i in range(30):
            y = -6 + i * 0.52
            s[f"p{sd}{i}"] = mesh(rbox(0.3, 0.34, 11, 0.05, 3), paint("#1d5b99", 0.55), T().translate([sd * X, y, 5]))
        s[f"pw{sd}"] = mesh(rbox(0.1, 40, 12, 0.02, 2), paint("#081a30", 0.7), T().translate([sd * (X + 0.2), 0, 5]))
    s["ceil"] = {"type": "rectangle", "to_world": T().translate([0, 0, 8.6]) @ T().rotate([1, 0, 0], 180) @ T().scale([40, 40, 1]), "bsdf": matte("#081a30")}
    seat, arm = paint(OCEAN, 0.6, 0.9), paint("#0a1524", 0.4)
    bk, st, am = rbox(0.86, 0.20, 1.0, 0.09, 6), rbox(0.84, 0.72, 0.22, 0.09, 5), rbox(0.12, 0.74, 0.10, 0.04, 4)
    for r in range(6):
        y, z, n = 5.4 - r * 1.62, r * 0.17, 13
        if r: s[f"st{r}"] = mesh(rbox(30, 1.62, 0.17 * r + 0.02, 0.01, 1), paint("#0a1e38", 0.6), T().translate([0, y, (0.17 * r) / 2]))
        for i in range(n):
            x = (i - (n - 1) / 2) * 1.0
            if abs(x) > X - 0.7: continue
            M = T().translate([x, y, z])
            s[f"b{r}_{i}"] = mesh(bk, seat, M @ T().translate([0, -0.32, 0.98]) @ T().rotate([1, 0, 0], 10))
            s[f"s{r}_{i}"] = mesh(st, seat, M @ T().translate([0, 0.05, 0.46]))
            s[f"m{r}_{i}"] = mesh(am, arm, M @ T().translate([-0.5, 0.05, 0.80]))
    for sd in (-1, 1):
        for i, y in enumerate((-3.0, 0.8, 4.6)):
            s[f"wash{sd}{i}"] = wash([sd * (X - 1.0), y, 8.2], [sd * X, y, 2.0], "#8cc0f0", 30, 50)
    s["bl"] = wash([0, -8.5, 8.0], [0, 1.0, 0.8], "#9cc8f2", 150, 48)
    if portrait: s["sensor"] = cam([0, -6.4, 3.1], [0, 9, 3.0], 37, w, h, 0.05, [0, 2, 2.0], spp)
    else: s["sensor"] = cam([0, -5.6, 2.9], [0, 9, 3.1], 54, w, h, 0.05, [0, 2, 2.0], spp)
    return s


# ---------------------------------------------------------------- 7. director's chair (booking)
def chair_text():
    p = f"{CACHE}/chair.png"; W, H = 1500, 440
    im = Image.new("RGB", (W, H), (14, 66, 116)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 150); tx = "YOUR STORY"
    d.text(((W - d.textlength(tx, font=f)) / 2, 125), tx, font=f, fill=(240, 246, 252)); im.transpose(Image.FLIP_TOP_BOTTOM).save(p); return p


def chair(w, h, t=0, spp=192, portrait=False):
    s = stage(base(8, 0.02), wall=8, floor="#0a2342", wallc="#0a2546", rough=0.22)
    wd, cl = paint("#c7a27a", 0.4), paint("#0f4a80", 0.75)
    M = T().rotate([0, 0, 1], -26)
    def B(n, c, sz, m, r=0.018, rot=None):
        tf = M @ T().translate(c)
        s[n] = mesh(rbox(*sz, r, 4), m, tf @ rot if rot is not None else tf)
    for i, x in enumerate((-0.72, 0.72)):
        B(f"rail{i}", [x, 0, 0.06], [0.09, 1.0, 0.09], wd); B(f"sr{i}", [x, 0, 1.12], [0.07, 0.95, 0.09], wd)
        B(f"arm{i}", [x, -0.02, 1.74], [0.15, 1.06, 0.06], wd, 0.025)
        B(f"p{i}", [x, 0.42, 1.80], [0.06, 0.07, 1.42], wd); B(f"pf{i}", [x, -0.36, 1.42], [0.06, 0.07, 0.62], wd)
    for i, y in enumerate((-0.32, 0.36)):
        L = math.hypot(1.44, 1.02); an = math.degrees(math.atan2(1.02, 1.44))
        B(f"x{i}", [0, y, 0.60], [L, 0.055, 0.075], wd, rot=T().rotate([0, 1, 0], -an)); B(f"y{i}", [0, y + 0.06, 0.60], [L, 0.055, 0.075], wd, rot=T().rotate([0, 1, 0], an))
    B("foot", [0, -0.44, 0.34], [1.4, 0.07, 0.05], wd)
    # sagging canvas seat
    n = 30; V, N, F = [], [], []
    for i in range(n + 1):
        u = i / n * 2 - 1; z = 1.18 - 0.10 * (1 - u * u); dz = 0.20 * u / 0.74; q = np.array([-dz, 0, 1]); q /= np.linalg.norm(q)
        for y in (-0.44, 0.44): V.append((u * 0.76, y, z)); N.append(q)
        if i < n: o = 2 * i; F += [(o, o + 2, o + 3), (o, o + 3, o + 1)]
    s["seat"] = mesh(ply(V, N, np.zeros((len(V), 2)), F), cl, M)
    V, N, U, F = [], [], [], []
    for i in range(n + 1):
        u = i / n * 2 - 1; y = 0.40 + 0.07 * (1 - u * u); q = np.array([-0.14 * u / 0.76, -1, 0]); q /= np.linalg.norm(q)
        for k, z in enumerate((2.05, 2.50)): V.append((u * 0.77, y - 0.03, z)); N.append(q); U.append(((u + 1) / 2, k))
        if i < n: o = 2 * i; F += [(o, o + 2, o + 3), (o, o + 3, o + 1)]
    s["bk"] = mesh(ply(V, N, U, F), tex(chair_text(), 0.8), M)
    s["spot"] = {"type": "spot", "to_world": T().look_at(origin=[-1.6, -1.2, 9.5], target=[0, 0, 0.6], up=[0, 1, 0]),
                 "intensity": rgb("#f2f8ff", 700), "cutoff_angle": 14, "beam_width": 11}
    s["r"] = softbox([4.6, 2.6, 3.0], [0, 0, 1.4], 0.7, 5, SKY, 17)
    s["k"] = softbox([-4.8, -4.6, 3.0], [0, 0, 1.6], 2.2, 3, "#dcecfb", 6.5)
    s["b"] = wash([1.0, 3.6, 0.3], [0.6, 8, 2.4], "#6fb0ee", 75)
    if portrait: s["sensor"] = cam([0.4, -10.2, 1.7], [0.0, 0, 2.55], 40, w, h, 0.06, [0, -0.3, 1.6], spp)
    else: s["sensor"] = cam([0.2, -10.4, 1.55], [-2.15, 0, 1.75], 44, w, h, 0.06, [0, -0.3, 1.6], spp)
    return s
