"""Song clip -> build/lukaku-berdarah/{mix.wav,music.json,words.json}. Usage: .venv/bin/python projects/lukaku-berdarah/audio.py <clip.mp4>

Run it before `npm run studio -- lukaku-berdarah sheet|draft|render`: the song is the user's own upload, so it is not in this public repo.
"""
import json, subprocess, sys
from pathlib import Path

import numpy as np

src, out = sys.argv[1], Path(__file__).resolve().parents[2] / "build/lukaku-berdarah"
out.mkdir(parents=True, exist_ok=True)
SECONDS, FPS, SR = 57, 30, 16000
af = lambda g: f"volume={g}dB,atrim=0:56.75,afade=t=out:st=55.9:d=0.85,apad=whole_dur={SECONDS}"
measure = lambda f: float(subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr.split("I:")[-1].split("LUFS")[0])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vn", "-af", af(-14 - measure(src)), "-ar", "48000", "-ac", "2", "-t", str(SECONDS), str(out / "mix.wav")], check=True)
print("LUFS:", measure(str(out / "mix.wav")))
x = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]), np.float32)
S = np.array([np.abs(np.fft.rfft(x[i:i + 512] * np.hanning(512))) for i in range(0, len(x) - 512, 160)])
f = np.maximum(0, np.diff(np.log1p(20 * S), axis=0)).sum(1); f = np.maximum(0, f - np.convolve(f, np.ones(50) / 50, "same"))
period, phase = max(((60 / b, p) for b in np.arange(60, 62.5, 0.05) for p in np.arange(0, 0.97, 0.02)),
                    key=lambda q: np.mean([f[max(0, int(100 * (q[1] + k * q[0])) - 2):int(100 * (q[1] + k * q[0])) + 3].max() for k in range(int(55 / q[0]))]))
# mouth: level of the 500-3000 Hz band, where the singing sits, against its own slow average
v = np.convolve(S[:, 16:96].mean(1), np.ones(6) / 6, "same"); lo, hi = np.percentile(v[:5600], [25, 92]); v = np.clip((v - lo) / (hi - lo), 0, 1)
energy = [round(float(v[min(len(v) - 1, int(i / FPS * 100))]), 3) if i / FPS < 55.5 else 0 for i in range(SECONDS * FPS)]
(out / "music.json").write_text(json.dumps({"period": float(period), "beats": [round(float(phase + k * period), 3) for k in range(58)], "energy": energy}))
if not (out / "words.json").exists():
    (out / "words.json").write_text("[]")  # lyric words with times: [{"id","start","end","words":[{"w","s","e"}]}], see src/lukaku-berdarah/lyrics.ts
print("BPM", round(60 / period, 2), "rentak pertama", phase)
