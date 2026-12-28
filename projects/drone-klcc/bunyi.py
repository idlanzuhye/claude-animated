"""Wind on the drone and water on the lake, made from filtered noise: no samples, so no licence to clear.
.venv/bin/python projects/drone-klcc/bunyi.py  ->  projects/drone-klcc/angin.ogg
"""
import pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR, N = 48000, 480000
A, B, PASS = 3.4286, 6.8571, 5.93  # cuts, and the moment the drone crosses the skybridge
rng, t = np.random.default_rng(7), np.arange(N) / SR
band = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
curve = lambda *k: np.interp(t, *zip(*k))
out = []
for ch in range(2):
    w = rng.standard_normal(N)
    gust = 1 + 0.35 * np.interp(t, np.arange(0, 11, 0.4), rng.standard_normal(28))
    low, mid, air = (band(w, *b) for b in ((60, 260), (300, 1100), (1400, 5200)))
    low, mid, air = (x / x.std() for x in (low, mid, air))
    rush = np.exp(-((t - PASS) / np.where(t < PASS, 0.42, 0.30)) ** 2)  # past the bridge
    pan = 1 + (0.25 if ch else -0.25) * np.tanh((t - PASS) * 4)
    wind = low * curve((0, .20), (A, .26), (A + .1, .55), (B, .5), (B + .15, .28), (10, .24)) * gust
    wind += mid * (curve((0, .05), (A, .07), (A + .1, .28), (B, .22), (B + .15, .10), (10, .08)) * gust + .85 * rush * pan)
    wind += air * (curve((0, .01), (A, .02), (A + .1, .06), (B, .05), (B + .1, .02), (10, .02)) + .30 * rush * pan)
    drops = rng.standard_normal(N) * np.interp(t, np.arange(0, 11, 0.012), rng.random(917) ** 3)
    spray = band(drops, 900, 7000)
    out.append(wind + spray / spray.std() * curve((0, .10), (2.8, .17), (A, .17), (A + .05, 0), (10, 0)))
x = np.stack(out, 1) * curve((0, 0), (.25, 1), (8.9, 1), (10, 0))[:, None]
sf.write(pathlib.Path(__file__).with_name("angin.ogg"), x / np.abs(x).max() * .9, SR, format="OGG", subtype="VORBIS")
