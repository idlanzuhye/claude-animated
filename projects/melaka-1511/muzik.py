"""Muzik dan bunyi asli, disintesis ikut masa syot: gong, gendang, saron, rebab, bass trailer, api, laut, besi.
Guna: python muzik.py  (selepas voice + align). Menulis build/melaka-1511/music.wav dan bunyi.wav"""
import json, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
R = pathlib.Path(__file__).resolve().parents[2]; BD = R / "build/melaka-1511"; P = json.loads((R / "projects/melaka-1511/project.json").read_text()); W = {l["id"]: l for l in json.loads((BD / "words.json").read_text())}
SR = 48000; N = P["seconds"] * SR + SR * 4; B = .75; sh = [0] + P["shots"] + [P["seconds"]]; rg = np.random.default_rng(1511)
kata = lambda l, i: W[f"l{l:02}"]["words"][i]["s"]
tt = lambda d: np.arange(int(d * SR)) / SR
def filt(x, lo=None, hi=None, o=2):
    if lo and hi: return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x, axis=0)
    return sosfilt(butter(o, lo or hi, "high" if lo else "low", fs=SR, output="sos"), x, axis=0)
bus = {k: np.zeros((N, 2)) for k in ["kering", "gema", "bunyi", "bunyi_gema"]}
def put(b, x, t, g=1., pan=0.):
    i = int(t * SR)
    if i < 0 or i >= N: return
    x = x[:N - i]; bus[b][i:i + len(x)] += x[:, None] * g * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.41
def gong(f=62, d=7.):
    t = tt(d); x = 0
    for r, a, k in [(1, 1, .45), (1.007, .7, .5), (1.51, .5, .7), (2.02, .55, .8), (2.75, .32, 1.2), (3.01, .3, 1.3), (3.77, .2, 1.9), (4.9, .14, 2.6), (6.3, .08, 3.6)]: x = x + a * np.sin(2 * np.pi * f * r * t * (1 + .004 * np.exp(-t * 2)) + rg.random() * 6) * np.exp(-t * k) * (1 - np.exp(-t * (90 if r < 2 else 25)))
    return x * .3 * np.minimum(1, (d - t) * 2)
def dung(f=92, d=.7, slap=.3):
    t = tt(d); ph = 2 * np.pi * np.cumsum(f * (1 + .55 * np.exp(-t * 32))) / SR; x = np.sin(ph) * np.exp(-t * 6.5) + .35 * np.sin(ph * 1.59) * np.exp(-t * 12) + .2 * np.sin(ph * 2.14) * np.exp(-t * 18)
    return np.tanh(1.5 * (x + slap * filt(rg.normal(size=len(t)), 700, 3500) * np.exp(-t * 70))) * .6
def tak(d=.22):
    t = tt(d); return (filt(rg.normal(size=len(t)), 900, 4200) * np.exp(-t * 55) * .8 + np.sin(2 * np.pi * 385 * t) * np.exp(-t * 38) * .5 + np.sin(2 * np.pi * 610 * t) * np.exp(-t * 50) * .3) * .5
def boom(d=3.2, f=34):
    t = tt(d); ph = 2 * np.pi * np.cumsum(f + 75 * np.exp(-t * 14)) / SR
    return np.tanh(2.2 * np.sin(ph) * np.exp(-t * 1.5)) * .75 + filt(rg.normal(size=len(t)), hi=240) * np.exp(-t * 5) * 1.1 + filt(rg.normal(size=len(t)), 300, 2200) * np.exp(-t * 26) * .5
def saron(f, d=2.4):
    t = tt(d); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in [(1, 1, 2.2), (1.003, .5, 2.4), (2.76, .3, 5), (5.4, .13, 9), (8.9, .05, 16)]) * (1 - np.exp(-t * 900)) * .3
def saw(f, t, n=22): return sum(np.sin(2 * np.pi * f * k * t + k * 1.3) / k for k in range(1, max(2, min(n, int(5000 / f)))))
def pad(fs, d, bright=700, a=1.2, r=1.6):
    t = tt(d + r); x = np.zeros(len(t))
    for f in fs:
        for dt in (-.0035, 0, .004): x += saw(f * (1 + dt), t + rg.random() * .01)
    x = filt(x, hi=bright); return x / len(fs) * .16 * np.minimum(1, t / a) * np.clip((d + r - t) / r, 0, 1)
def rebab(notes):  # [(f, saat)] satu gesekan bersambung
    f = np.concatenate([np.full(int(d * SR), a) for a, d in notes]); k = np.exp(-np.arange(int(.35 * SR)) / (.055 * SR)); f = fftconvolve(np.pad(f, (len(k), 0), mode="edge"), k / k.sum())[len(k):len(k) + len(f)]
    t = np.arange(len(f)) / SR; on = np.concatenate([np.minimum(1, np.arange(int(d * SR)) / SR / .25) * (1 - .25 * np.arange(int(d * SR)) / (d * SR)) for _, d in notes]); on = filt(on, hi=6, o=1)
    ph = 2 * np.pi * np.cumsum(f * (1 + .0075 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t))) / SR; x = sum(np.sin(ph * n) / n ** 1.15 for n in range(1, 16))
    x = filt(x, 280, 620) * 1.2 + filt(x, 900, 1500) * .6 + filt(x, hi=500) * .5 + filt(rg.normal(size=len(t)), 1500, 3500) * .025
    return x * on * np.clip((t[-1] - t) * 1.5, 0, 1) * .3
D2, F2, G2, A2, Bb2 = 73.42, 87.31, 98., 110., 116.54; D, Eb, F, G, A, Bb, C = 293.66, 311.13, 349.23, 392., 440., 466.16, 523.25
def dron(a, b, g=.3, f=D2 / 2):
    d = b - a; t = tt(d + 1.5); x = filt(saw(f, t) + saw(f * 1.004, t) + .6 * saw(f * 1.5, t), hi=190) * (1 + .25 * np.sin(2 * np.pi * .13 * t)); put("kering", x * np.minimum(1, t / 1.2) * np.clip((d + 1.5 - t) / 1.5, 0, 1) * .3, a, g)
def corak(a, b, pat, g=1., vary=True):  # pat: 16 aksara, langkah setengah rentak /2
    t, i = a, 0
    while t < b - .02:
        c = pat[i % len(pat)]; h = .92 + .16 * rg.random(); dt = rg.normal() * .004
        if c == "D": put("kering", dung(88), t + dt, .75 * g * h, -.15); put("gema", dung(88), t + dt, .16 * g)
        if c == "d": put("kering", dung(128, .45, .4), t + dt, .42 * g * h, .25)
        if c == "t": put("kering", tak(), t + dt, .42 * g * h, .35); put("gema", tak(), t + dt, .1 * g)
        if c == "x": put("kering", tak(), t + dt, .2 * g * h, -.35)
        t += B / 4; i += 1
def lagu(a, notes, g=.4, step=B / 2, o=1):
    for i, f in enumerate(notes):
        if f: put("kering", saron(f * o), a + i * step, g * .55, .3 * (-1) ** i); put("gema", saron(f * o), a + i * step, g * .4)
def riser(b, d, g=.4):
    t = tt(d); k = t / d; x = filt(rg.normal(size=len(t)), 300, 5000) * k ** 3 * .5; ph = 2 * np.pi * np.cumsum(60 + 260 * k ** 2) / SR; put("gema", (x + (np.sin(ph) + np.sin(ph * 1.007)) * k ** 2 * .3), b - d, g)
Go = lambda t, f=62, g=.9: (put("kering", gong(f), t, g * .7), put("gema", gong(f), t, g * .35))
BM = lambda t, g=.8: (put("kering", boom(), t, g), put("gema", boom(), t, g * .22))
Pd = lambda t, fs, d, g=.5, br=700, a=1.2: (put("kering", pad(fs, d, br, a), t, g * .5, -.2), put("gema", pad([f * 1.002 for f in fs], d, br, a), t, g * .6, .2))
gagal, jatuh, lemah2, pecah, kuning = kata(14, -1), kata(23, -1), kata(29, -1), kata(31, 8), kata(35, 1)
# --- 1-4 tuduhan
Go(.375); BM(.375, .7); dron(0, sh[5], .55); lagu(sh[2], [D, 0, 0, Eb, 0, 0, D, 0, 0, 0, A / 2, 0, D, 0, F, Eb] , .3); Go(sh[2], 82, .4)
corak(sh[2] + 3, sh[3], "D.......d.x....."); Pd(sh[3], [D2 * 2, A2 * 2, F], sh[4] - sh[3], .4); lagu(sh[3], [A, 0, F, 0, Eb, 0, D, 0], .35, o=2); corak(sh[3], sh[4], "D...x...d...x.x.", .8); corak(sh[4], sh[5], "D..xd.x.D.x.d.xx", 1); riser(sh[5], 3, .5); Pd(sh[4], [Bb2, D, F], sh[5] - sh[4], .5)
# --- 5-7 kegemilangan
Go(sh[5], 73.4, .9); BM(sh[5], .5); corak(sh[5], sh[8] - .4, "D.xdt.x.D.d.t.xx", 1.05); a = sh[5]
for i in range(int((sh[8] - sh[5]) / (4 * B)) + 1):
    c, m = [([F2, A2 * 2, C, F], [F, 0, A, C, 0, A, G, 0]), ([Bb2, D, F, Bb], [Bb, 0, A, F, 0, G, F, 0]), ([G2, D, G, Bb], [G, 0, Bb, D * 2, 0, C, Bb, 0]), ([A2, A2 * 2, D, A], [A, 0, G, F, 0, Eb, D, 0])][i % 4]
    if a < sh[8] - 1: Pd(a, c, min(4 * B, sh[8] - a), .62, 1100, .5); lagu(a, m, .5); a += 4 * B
Go(sh[6], 98, .5); riser(sh[8], 2.4, .6)
# --- 8-9 perang
for t in (sh[8], sh[9]): BM(t, 1.); Go(t, 55, .8)
dron(sh[8], gagal - .1, .9); corak(sh[8], sh[9], "D..dD.t.D..dD.tt", 1.25); corak(sh[9], gagal - .35, "D.dtD.dtD.dtDdtt", 1.4)
for t in np.arange(sh[8], gagal - .5, 2 * B): put("kering", boom(1.2, 41), t, .42)
Pd(sh[8], [D2, D2 * 2, A2 * 2], sh[9] - sh[8], .6, 600, .3); Pd(sh[9], [Bb2 / 2, Bb2, D, F], gagal - sh[9] - .5, .7, 900, .3); riser(gagal - .05, 2., .7)
# --- 10 gagal: satu gong, kemudian sepi
Go(gagal, 62, 1.1); dron(gagal + 1, sh[15], .5, D2 / 2)
# --- 11-14 retak
for s in (11, 12, 13, 14): put("gema", saron([D, Eb, D, Bb / 2][s - 11] / 2, 4), sh[s] + .02, .55)
for t in np.arange(sh[11] + B, sh[15], 2 * B): put("kering", dung(56, .6, .02), t, .5); put("kering", dung(52, .6, .02), t + .24, .32)
Pd(sh[12], [D2, Eb / 2, A2], sh[13] - sh[12], .45, 420, 2); Pd(sh[13], [G2, Bb2, D], sh[14] - sh[13], .45, 520, 1.5); Pd(sh[14], [A2, Eb, G2 * 2], sh[15] - sh[14], .5, 600, 1.5); Go(kata(19, 5), 49, .7)
# --- 15 jatuh
corak(sh[15], jatuh - 1.2, "D.dtD.dtD.dtDdtt", 1.1); Pd(sh[15], [D2, D2 * 2, Eb], jatuh - sh[15] - .6, .6, 800, .5); riser(jatuh, 2.6, .85); BM(jatuh, 1.25); Go(jatuh, 46, 1.)
# --- 16-17 sebak
Pd(sh[16], [D2, A2, F2 * 2], 2.6, .5, 500, 1.5); Pd(sh[16] + 3, [Bb2 / 2, Bb2, D, F], 3, .6, 600, 1.2); Pd(sh[17] + 1.5, [G2 / 2, G2, Bb2, D], 3.6, .6, 600, 1.2)
r = rebab([(D, 1.5), (F, .75), (Eb, 1.5), (D, 1.5), (A / 2 * 1., 2.25), (Bb / 2, .75), (A / 2, 2.2)]); put("kering", r, sh[16] + .75, .42); put("gema", r, sh[16] + .75, .5); Go(sh[17] + .75, 55, .5)
# --- 18-19 bara
dron(sh[18], sh[20], .45); put("gema", saron(D / 2, 4), sh[18] + .1, .5); lagu(sh[18] + 3 * B, [D, 0, 0, Eb, 0, 0, F, 0], .3); corak(sh[19], sh[19] + 6 * B, "D.......d...x...", .8); corak(sh[19] + 6 * B, sh[20] - .3, "D..xd.x.D.x.d.xx", 1.05); Pd(sh[19], [D2 * 2, A2 * 2, D], 4.5, .45); Pd(sh[19] + 4.5, [Bb2, D, F], sh[20] - sh[19] - 4.9, .6, 1000, .6); riser(sh[20] + .05, 2, .5)
# --- 20-21 jawapan
Go(lemah2 + .3, 62, .55); Go(sh[21], 73.4, 1.); BM(sh[21], .8); a = sh[21]; corak(sh[21], sh[22] - .9, "D.xdt.x.D.d.t.xx", 1.1)
for i, c in enumerate([[D2, D2 * 2, A2 * 2, F], [Bb2 / 2, Bb2, D, F], [G2, G2 * 2, Bb, D], [A2, A2 * 2, D, A]]):
    if a < sh[22] - 1.4: Pd(a, c, min(3 * B, sh[22] - a), .85, 1300, .35); a += 3 * B
r = rebab([(A, 1.5), (Bb, .75), (A, 1.5), (F, .75), (G, 1.5), (D * 1., 2.4)]); put("kering", r, sh[21] + .75, .3); put("gema", r, sh[21] + .75, .4); BM(pecah, .7); Go(pecah, 55, .7)
# --- 22-23 buku
a, i = sh[22], 0
while a < sh[23] - .5:
    c, m = [([F2, A2 * 2, C], [F, 0, A, 0, G, 0, F, 0]), ([Bb2, D, F], [D, 0, F, 0, G, 0, F, 0]), ([G2, Bb, D], [G, 0, F, 0, D, 0, F, 0]), ([A2, D, A], [A, 0, G, 0, F, 0, D, 0])][i % 4]; Pd(a, c, 4 * B, .5, 750, .8); lagu(a, m, .3); a += 4 * B; i += 1
corak(sh[22] + 4 * B, sh[23], "D...x...d...x.x.", .7); Go(sh[23], 73.4, .8); Go(kuning + .05, 98, .35); Pd(sh[23], [D2, D2 * 2, A2 * 2, F], 2.6, .6, 900, .4)
# ================= BUNYI
def api(a, b, g=1., kecil=False):
    d = b - a; t = tt(d); n = len(t); e = np.minimum(1, np.minimum(t / .4, (d - t) / .5)).clip(0); slow = np.interp(t, np.arange(0, d + 1, .13), .6 + .8 * rg.random(len(np.arange(0, d + 1, .13))))
    base = filt(rg.normal(size=n), hi=420) * 1.4 * slow + filt(rg.normal(size=n), 500, 2500) * .12 * slow; x = np.zeros(n)
    for _ in range(int(d * (7 if kecil else 26))):
        i = rg.integers(0, max(1, n - 3000)); m = rg.integers(200, 1800); k = np.arange(m) / m; x[i:i + m] += rg.normal(size=m) * np.exp(-k * 9) * rg.random() ** 3 * 1.3
    x = filt(x, 900, 9000); y = (base * (.0 if kecil else .55) + x * .8) * e; put("bunyi", y, a, .5 * g, -.2); put("bunyi", np.roll(y, 700), a, .35 * g, .4)
def laut(a, b, g=1.):
    d = b - a; t = tt(d); e = np.minimum(1, np.minimum(t / .5, (d - t) / .6)).clip(0)
    for pan, f0, ph in ((-.6, .17, 0), (.6, .13, 2)): put("bunyi", filt(rg.normal(size=len(t)), 120, 1100) * (.35 + .65 * np.sin(np.pi * (t * f0) + ph) ** 2) * e, a, .4 * g, pan)
def angin(a, b, g=1.):
    d = b - a; t = tt(d); e = np.minimum(1, np.minimum(t / 1.2, (d - t) / 1.2)).clip(0); x = rg.normal(size=len(t)); put("bunyi", (filt(x, 180, 420, 1) * (.5 + .5 * np.sin(t * 1.3)) + filt(x, 480, 720) * (.4 + .4 * np.sin(t * .9 + 1))) * e, a, .3 * g)
def besi(t0, f=420, d=1.6, g=.6):
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f * r * t + r) * np.exp(-t * k) for r, a, k in [(1, .5, 3), (2.71, .7, 4), (4.13, .6, 6), (5.93, .5, 8), (8.2, .35, 12), (11.3, .2, 18)]); x += filt(rg.normal(size=len(t)), 2500) * np.exp(-t * 90) * .8; put("bunyi", x * .4, t0, g); put("bunyi_gema", x * .4, t0, g * .4)
def derit(t0, d=.5, g=.4):  # besi/kayu berderik
    t = tt(d); f = 160 + 140 * np.interp(t, np.linspace(0, d, 7), rg.random(7)); x = np.zeros(len(t)); ph = np.cumsum(f) / SR; x = (np.diff(np.floor(ph), prepend=0) > 0) * 1.; put("bunyi", filt(x, 700, 5200) * 5 * np.sin(np.pi * t / d), t0, g, .2); put("bunyi_gema", filt(x, 700, 5200) * 4 * np.sin(np.pi * t / d), t0, g * .3)
def kertas(t0, d=.45, g=.4): t = tt(d); put("bunyi", filt(rg.normal(size=len(t)), 1800, 8500) * np.interp(t, np.linspace(0, d, 12), np.r_[0, rg.random(10) ** 2, 0]), t0, g)
def tapak(t0, g=.6): put("bunyi", dung(44, .5, .0) + filt(rg.normal(size=int(.5 * SR)), hi=300) * np.exp(-tt(.5) * 14), t0, g)
api(.0, sh[2], .3, True); besi(.36, 520, 2., .75); tapak(.36, .9); laut(sh[3], sh[4] + .3, .5); laut(sh[4], sh[5], .45); laut(sh[5], sh[6], .7); laut(sh[7], sh[8], .4); laut(sh[8], sh[9], 1.1); laut(sh[10], sh[11], .8)
for i in range(16): put("bunyi", saron(2300 + 1500 * rg.random(), .5), sh[3] + .15 + i * .2 + rg.random() * .1, .16, rg.random() * 1.4 - .7)
for i in range(8): derit(sh[8] + .8 + i * 1.1, .45, .1)
for t in np.arange(sh[9], gagal - .3, B): tapak(t, .75)
api(sh[9], sh[10], .5); besi(sh[9] + .3, 640, 1.4, .3)
for i in range(6): derit(sh[11] + .5 + i * 1.15 + rg.random() * .3, .3 + .35 * rg.random(), .3)
besi(kata(17, 2), 300, 1.2, .25); api(sh[12], kata(19, 5) + .1, .35, True); tapak(kata(19, 4) + .1, .35); kertas(kata(19, 5) + .08, .5, .25); kertas(sh[14] + .5, .6, .5); kertas(sh[14] + 1.5, .4, .35); api(sh[14], sh[15], .45, True)
api(sh[15], sh[16] + .3, 1.); besi(jatuh, 380, 2.4, 1.); besi(jatuh + .05, 610, 1.6, .6); api(sh[16], sh[18] + .3, .62); angin(sh[16], sh[18] + 1, .9); api(sh[18], sh[19], .5, True); api(sh[19], sh[20], .4)
for k in range(2): besi(sh[21] + .15 + .1 * k, 700 - 160 * k, 1.8, .4)
api(sh[21], sh[22], .5, True); api(sh[22], P["seconds"], .28, True); tapak(sh[22] + .32, .6); kertas(sh[22] + .1, .3, .3)
def gema(x, d=3.2, pre=.02):
    n = int(d * SR); t = np.arange(n) / SR; o = np.zeros_like(x)
    for c in (0, 1): ir = filt(filt(rg.normal(size=n), hi=5200, o=1), 160, None, 1) * np.exp(-t * 6.9 / d * 1.1); ir /= np.sqrt((ir ** 2).sum()); y = fftconvolve(x[:, c], ir)[:len(x)]; o[int(pre * SR):, c] = y[:len(x) - int(pre * SR)]
    return o
n = P["seconds"] * SR
m = (bus["kering"] + gema(bus["gema"]) * .9)[:n]; m = np.tanh(m / np.abs(m).max() * 1.7); m = m / np.abs(m).max() * .9
s = (bus["bunyi"] + gema(bus["bunyi_gema"], 2.2) * .8)[:n]; s = np.tanh(s * .8) * .55
sf.write(BD / "music.wav", m, SR); sf.write(BD / "bunyi.wav", s, SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print("syot: muzik dB / bunyi dB"); print(" ".join(f"{i}:{db(m[int(sh[i]*SR):int(sh[i+1]*SR)]):.0f}/{db(s[int(sh[i]*SR):int(sh[i+1]*SR)]):.0f}" for i in range(1, 24)))
