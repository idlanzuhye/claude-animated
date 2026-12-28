"""Render one still or a frame range.
  python render.py lens out.png 1920 1080 --spp 128 [--portrait] [--wide] [--frames 0:192/192]
Needs: pip install mitsuba oidn numpy scipy pillow, plus an LLVM shared library (DRJIT_LIBLLVM_PATH)."""
import argparse, ctypes, glob, os, sys, site, time
import numpy as np, mitsuba as mi
mi.set_variant("llvm_ad_rgb")
for d in site.getsitepackages():
    for f in glob.glob(f"{d}/oidn/lib.linux.x64/libtbb.so*"): ctypes.CDLL(f, mode=ctypes.RTLD_GLOBAL)
import oidn
from PIL import Image
from scipy.ndimage import gaussian_filter
import scenes

_lib = ctypes.CDLL(glob.glob(os.path.join(os.path.dirname(oidn.__file__), "lib.linux.x64/libOpenImageDenoise.so*"))[0])
_lib.oidnSetFilter1b.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_bool]   # not wrapped by the package
dev = oidn.NewDevice(); oidn.CommitDevice(dev)

def denoise(c, a, n):
    h, w, _ = c.shape; out = np.zeros_like(c)
    f = oidn.NewFilter(dev, "RT")
    for k, im in (("color", c), ("albedo", a), ("normal", n), ("output", out)):
        oidn.SetSharedFilterImage(f, k, im, oidn.FORMAT_FLOAT3, w, h)
    _lib.oidnSetFilter1b(f, b"hdr", True)
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); oidn.ReleaseFilter(f)
    return out

def grade(x, exposure=1.0, bloom=0.05, grain=0.0, seed=0):
    x = np.maximum(x, 0) * exposure
    m = np.array([[0.88, 0.02, 0.10], [0.0, 0.72, 0.28], [0.0, 0.04, 0.96]], np.float32)   # pull pure blue towards ocean blue
    x = x @ m.T
    s = x.shape[0] / 1080
    hi = np.minimum(np.maximum(x - 0.9, 0), 6)
    x = x + bloom * sum(gaussian_filter(hi, (r * s, r * s, 0)) for r in (6, 26, 90))
    a, b, c, d, e = 2.51, 0.03, 2.43, 0.59, 0.14           # filmic curve
    x = np.clip((x * 0.8 * (a * x * 0.8 + b)) / (x * 0.8 * (c * x * 0.8 + d) + e), 0, 1)
    x = np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055)
    if grain: x = x + np.random.default_rng(seed).normal(0, grain, x.shape[:2])[..., None]
    x = x + (np.random.default_rng(1).random(x.shape) - 0.5) / 255   # dither against banding
    return (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)

p = argparse.ArgumentParser()
p.add_argument("scene"); p.add_argument("out"); p.add_argument("w", type=int); p.add_argument("h", type=int)
p.add_argument("--spp", type=int, default=64); p.add_argument("--portrait", action="store_true"); p.add_argument("--wide", action="store_true")
p.add_argument("--exposure", type=float, default=1.0); p.add_argument("--frames"); p.add_argument("--screen"); p.add_argument("--t", type=float, default=0.0)
A = p.parse_args()

def go(t, out, seed):
    k = dict(portrait=A.portrait, spp=A.spp)
    if A.wide: k["wide"] = True
    if A.screen:
        Image.open(A.screen).convert("RGB").transpose(Image.FLIP_TOP_BOTTOM).save(A.screen + ".flip.png"); k["screen"] = A.screen + ".flip.png"
    sc = mi.load_dict(getattr(scenes, A.scene)(A.w, A.h, t, **k))
    r = np.ascontiguousarray(np.array(mi.render(sc, spp=A.spp, seed=seed)), dtype=np.float32)
    c, a, n = (np.ascontiguousarray(r[..., i:i + 3]) for i in (0, 3, 6))
    Image.fromarray(grade(denoise(c, np.clip(a, 0, 1), n), A.exposure)).save(out)

if A.frames:
    rng, tot = A.frames.split("/"); a, b = map(int, rng.split(":"))
    for i in range(a, b):
        o = A.out % i
        if os.path.exists(o): continue
        s = time.time(); go(i / int(tot), o, 0); print(i, round(time.time() - s, 1), flush=True)
else:
    s = time.time(); go(A.t, A.out, 0); print(A.out, round(time.time() - s, 1))
