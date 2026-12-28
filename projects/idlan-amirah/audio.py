"""User's own voice-over -> build/idlan-amirah/{mix.wav,words.json,music.json,captions.srt}.

Usage: .venv/bin/python projects/idlan-amirah/audio.py <vo.mp3>
Word times come from Whisper; the text always comes from project.json. The level of the voice drives the mouth.
"""
import json, re, subprocess, sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "studio/audio"))
from common import MODELS, SR, ffmpeg, load, project  # noqa: E402

src = sys.argv[1]
p, out = project("idlan-amirah")
sec, fps = p["seconds"], p["fps"]
norm = lambda s: re.sub(r"[^a-z]", "", s.lower())


def level(f):
    e = ffmpeg("-i", f, "-af", "ebur128=peak=true", "-f", "null", "-")
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1])


gain = -14 - level(src)[0]
for _ in range(5):
    ffmpeg("-i", src, "-af", f"highpass=f=70,volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=3:release=80:level=false,aresample={SR},apad=whole_dur={sec}",
           "-t", sec, "-ac", 2, "-c:a", "pcm_s24le", out / "mix.wav")
    lufs, tp = level(out / "mix.wav")
    if abs(lufs + 14) < 0.2:
        break
    gain += -14 - lufs
print(f"mix {lufs} LUFS, true peak {tp} dBFS")

heardf = out / "heard.json"
if not heardf.exists():
    from faster_whisper import WhisperModel
    m = WhisperModel(str(MODELS / "whisper-base"), device="cpu", compute_type="int8", cpu_threads=4)
    segs, _ = m.transcribe(load(src, 16000, False), language="ms", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    heardf.write_text(json.dumps([[w.word, w.start, w.end] for s in segs for w in s.words]))
heard = json.loads(heardf.read_text())

# global alignment, character by character
import difflib
script = [(l["id"], w) for l in p["lines"] for w in l["text"].split()]
A, owner = "", []
for i, (_, w) in enumerate(script):
    A += norm(w); owner += [i] * len(norm(w))
Bs, T = "", []
for w, a, b in heard:
    n = norm(w)
    Bs += n; T += [(a + (b - a) * k / len(n), a + (b - a) * (k + 1) / len(n)) for k in range(len(n))]
sm = difflib.SequenceMatcher(None, A, Bs, autojunk=False)
print(f"padanan skrip: {sm.ratio():.0%}")
xs, s, e = [], [], []
for i, j, n in sm.get_matching_blocks():
    if n >= 3:
        for k in range(n):
            xs.append(i + k); s.append(T[j + k][0]); e.append(T[j + k][1])
first = {}; last = {}
for c, o in enumerate(owner):
    first.setdefault(o, c); last[o] = c
W = [[w, float(np.interp(first[i], xs, s)), float(np.interp(last[i], xs, e))] for i, (_, w) in enumerate(script)]
# Whisper starts a word too early after a pause: move it to where the sound returns
quiet = re.findall(r"silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)", ffmpeg("-i", out / "mix.wav", "-af", "silencedetect=n=-36dB:d=0.22", "-f", "null", "-"))
for k, w in enumerate(W):
    lead = 0.12 if k and script[k][0] == script[k - 1][0] else 0.5  # the first word of a line may swallow the end of the line before
    for q0, q1 in quiet:
        q0, q1 = float(q0), float(q1)
        if q0 - lead <= w[1] < q1 - 0.05 and w[2] > q1:
            print(f"  {w[0]}: {w[1]:.2f} -> {q1:.2f}"); w[1] = q1
for a, b in zip(W, W[1:]):
    b[1] = max(b[1], a[1] + 0.05); a[2] = min(a[2], b[1])
lines, k = [], 0
for l in p["lines"]:
    n = len(l["text"].split()); ws = W[k:k + n]; k += n
    lines.append({"id": l["id"], "text": l["text"], "start": round(ws[0][1], 3), "end": round(ws[-1][2], 3), "words": [{"w": a, "s": round(b, 3), "e": round(c, 3)} for a, b, c in ws]})
(out / "words.json").write_text(json.dumps(lines, ensure_ascii=False, indent=1))
st = lambda t: f"{int(t // 3600):02}:{int(t // 60 % 60):02}:{int(t % 60):02},{int(t % 1 * 1000):03}"
(out / "captions.srt").write_text("\n".join(f"{i + 1}\n{st(l['start'])} --> {st(l['end'] + .15)}\n{l['text']}\n" for i, l in enumerate(lines)))

a = load(out / "mix.wav", SR, False); hop = SR // fps
r = np.sqrt((a[:len(a) // hop * hop].reshape(-1, hop) ** 2).mean(1))
r = np.clip(r / np.percentile(r, 95), 0, 1)
(out / "music.json").write_text(json.dumps({"period": 1, "beats": [], "energy": [round(float(x), 3) for x in r]}))
(out / "CREDITS.md").write_text("# Kredit audio\n\nSuara: rakaman dibekalkan pengguna\nMuzik: tiada\nSFX: tiada\n")
for l in lines:
    print(f"{l['start']:7.2f} {l['end']:7.2f} {l['id']} {l['text']}")
