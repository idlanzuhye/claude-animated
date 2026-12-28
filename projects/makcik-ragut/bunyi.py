"""Cuts the approved voice-over into lines and makes the engine, horn, siren and spark sounds from maths (free, own work, CC0)."""
import subprocess
from pathlib import Path
import numpy as np
import soundfile as sf

A = Path(__file__).parent / "audio"
SR = 44100
CUT = [0, 2.38, 5.03, 6.985, 9.63, 11.95, 16.79, 19.35, 22.98]
for i, (a, b) in enumerate(zip(CUT, CUT[1:]), 1):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", A / "vo-penuh.mp3", "-af", f"atrim={a}:{b},asetpts=N/SR/TB,afade=t=in:d=0.008,afade=t=out:st={b - a - 0.012}:d=0.012", "-c:a", "flac", A / f"l{i}.flac"], check=True)

rng = np.random.default_rng(4)
def low(x, hz):
    f = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(f / (1 + (w / hz) ** 4), len(x))
def save(n, x, fade=0.03):
    k = int(fade * SR); x = x.copy(); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)
    sf.write(A / f"{n}.ogg", x / np.abs(x).max() * 0.8, SR)
def engine(sec, hz, noise=0.35):
    t = np.arange(int(sec * SR)) / SR; f = np.interp(t / sec, np.linspace(0, 1, len(hz)), hz)
    ph = 2 * np.pi * np.cumsum(f) / SR
    pulse = sum(np.sin(ph * k + k * k) / k ** 0.8 for k in range(1, 15))
    return low(np.tanh(pulse * 0.9) * (1 + noise * low(rng.normal(size=len(t)), 900) * 3), 2600)

t = lambda s: np.arange(int(s * SR)) / SR
x = engine(2.5, [75, 150, 120, 215, 170, 240]); save("motor", x * np.interp(np.arange(len(x)), [0, len(x) * .55, len(x)], [.35, 1, .25]), 0.08)
x = engine(2.0, [38, 46, 40, 34], 0.8); save("lori", x * np.interp(np.arange(len(x)), [0, len(x) * .6, len(x)], [.3, 1, .4]), 0.1)
def horn(on):
    s = t(sum(a + b for a, b in on)); g = np.zeros_like(s); p = 0
    for a, b in on: g[(s >= p) & (s < p + a)] = 1; p += a + b
    return np.tanh(2 * (sum(np.sin(2 * np.pi * f * k * s) / k for f in (415, 522) for k in range(1, 7)))) * np.convolve(g, np.ones(300) / 300, "same")
save("hon", low(horn([(.12, .07), (.12, .07), (.55, .05)]), 4500))
s = t(1.7); f = 820 + 420 * np.sin(2 * np.pi * 1.6 * s - 1.5); save("siren", low(np.tanh(1.5 * np.sin(2 * np.pi * np.cumsum(f) / SR)), 3000), 0.15)
s = t(1.5); g = (rng.random(len(s) // 900 + 1) > .55).repeat(900)[:len(s)] * np.exp(-s * 1.1)
save("elektrik", np.tanh(3 * (rng.normal(size=len(s)) * .6 + np.sign(np.sin(2 * np.pi * 100 * s)))) * g)
s = t(.9); save("kaca", sum(np.sin(2 * np.pi * f * s) * np.exp(-s * d) * (s > o) for f, d, o in zip(rng.uniform(2500, 9000, 40), rng.uniform(8, 30, 40), rng.uniform(0, .3, 40))) + .6 * rng.normal(size=len(s)) * np.exp(-s * 22))
