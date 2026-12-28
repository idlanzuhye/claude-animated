"""Voice > SFX > music. Beat-aligned music, ducked under the voice, mastered to -14 LUFS.

Writes build/<slug>/mix.wav, music.json (beat grid in video time, energy per frame) and CREDITS.md.
"""
import json, re, sys, urllib.request

import numpy as np
import soundfile as sf

from common import ROOT, SR, ffmpeg, load, project

SFX = ROOT / ".claude/skills/sound-effects/sfx"
TARGET, PEAK = -14.0, -1.5
db = lambda x: 10 ** (x / 20)


def put(bus, a, t):
    i = round(t * SR)
    if i < 0:
        a, i = a[-i:], 0
    n = min(len(a), len(bus) - i)
    if n > 0:
        bus[i:i + n] += a[:n]


def smooth(gate, attack, release):
    """One-pole follower at 200 Hz over a target curve."""
    out, y = np.empty_like(gate), gate[0]
    ka, kr = 1 - np.exp(-1 / (200 * attack)), 1 - np.exp(-1 / (200 * release))
    for i, g in enumerate(gate):
        y += (g - y) * (ka if g < y else kr)
        out[i] = y
    return out


def beat_grid(y, bpm):
    import librosa
    tempo, f = librosa.beat.beat_track(y=y, sr=SR, start_bpm=bpm, tightness=200)
    b = librosa.frames_to_time(f, sr=SR)
    period = 60 / float(np.atleast_1d(tempo)[0])
    # refine a constant grid against the detected beats
    k = np.round((b - b[0]) / period)
    period, phase = np.polyfit(k, b, 1)
    return float(period), float(phase)


def loudness(path):
    e = ffmpeg("-i", path, "-af", "ebur128=peak=true", "-f", "null", "-")
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1])


def main(slug):
    p, build = project(slug)
    n = round(p["seconds"] * SR)
    voice, fx, music = (np.zeros((n, 2), np.float32) for _ in range(3))

    vo = json.loads((build / "vo.json").read_text())
    gate = np.ones(p["seconds"] * 200 + 1, np.float32)
    m = p["music"]
    for l in vo["lines"]:
        a = load(build / "vo" / l["file"])[round(l["head"] * SR):]
        a = a[:round((l["end"] - l["start"]) * SR)]
        rms = np.sqrt((a[np.abs(a) > 0.02] ** 2).mean())
        a *= db(-19) / rms
        put(voice, a, l["start"])
        gate[max(0, round((l["start"] - 0.12) * 200)):round((l["end"] + 0.1) * 200)] = db(m["duck_db"])
    sf.write(build / "voice_raw.wav", voice, SR)
    ffmpeg("-i", build / "voice_raw.wav", "-af",
           "highpass=f=85,equalizer=f=3200:t=q:w=1:g=2.5,equalizer=f=300:t=q:w=1:g=-1.5,"
           "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=1.5", "-ar", SR, build / "voice.wav")
    voice = load(build / "voice.wav")[:n]

    cache = ROOT / ".cache/music"
    cache.mkdir(parents=True, exist_ok=True)
    track = ROOT / m["file"] if "file" in m else cache / m["url"].rsplit("/", 1)[1]
    if not track.exists():
        req = urllib.request.Request(m["url"], headers={"user-agent": "animation-studio"})
        track.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    y = load(track)
    if "start" in m:  # measured by hand: exact start and tempo
        period, start = 60 / m["bpm"], m["start"]
    else:
        period, phase = beat_grid(y[:SR * 90].mean(1), m["bpm"])
        start = phase + round((m["start_near"] - phase) / period) * period  # video t=0 is on a beat
    if "scenes" in p:  # timeline.py places the sounds; project.json may add more
        p["cues"] = p.get("cues", []) + json.loads((build / "cues.json").read_text())
    credits = []
    lic = json.loads((SFX / "manifest.json").read_text())
    known = {e.get("file"): e for e in lic["bundled"] + lic["default_kit"] if e.get("file")}
    for c in p["cues"]:
        if "file" in c:  # generated (ElevenLabs) or recorded: path from the repo root, origin always on record
            if not c.get("credit") or not c.get("license"):
                sys.exit(f"SFX {c['file']}: isi credit dan license")
            a, line = load(ROOT / c["file"]), f"- `{c['file'].rsplit('/', 1)[-1]}` {c['license']}, {c['credit']}"
        else:
            e = known.get(c["sfx"])
            if not e or "CC0" not in e.get("license", ""):
                sys.exit(f"SFX tanpa lesen CC0 yang direkodkan: {c['sfx']}")
            a, line = load(SFX / c["sfx"]), f"- `{c['sfx']}` CC0, {e.get('source_url')}"
        a = a / max(1e-6, np.abs(a).max()) * db(c.get("db", -6))
        c["t"] = c["beat"] * period if "beat" in c else c["t"]  # beat numbers follow the music
        put(fx, a, c["t"] - (len(a) / SR if c.get("align") == "end" else 0))
        credits.append(line)

    seg = y[round(start * SR):round(start * SR) + n]
    seg = seg / np.sqrt((seg ** 2).mean()) * db(-19 + m["db"] + 6)
    if not m.get("tiada"):  # "tiada": true = voice only; the beat grid above still exists for the film
        music[:len(seg)] = seg
    env = smooth(gate, 0.05, 0.35)
    fade = np.interp(np.arange(n), [0, 0.02 * SR, n - m["fade_out"] * SR, n - 1], [0, 1, 1, 0])
    music *= (np.interp(np.arange(n) / SR, np.arange(len(env)) / 200, env) * fade)[:, None].astype(np.float32)

    sf.write(build / "raw.wav", voice + fx + music, SR, subtype="FLOAT")
    gain = TARGET - loudness(build / "raw.wav")[0]
    for _ in range(5):  # limiter lowers loudness a little, so converge
        ffmpeg("-i", build / "raw.wav", "-af",
               f"volume={gain:.2f}dB,aresample=192000,alimiter=limit={db(PEAK - 0.4):.4f}:attack=3:release=60:level=false,aresample={SR}",
               "-c:a", "pcm_s24le", build / "mix.wav")
        lufs, tp = loudness(build / "mix.wav")
        if abs(lufs - TARGET) < 0.2:
            break
        gain += TARGET - lufs

    mono, hop = music.mean(1), SR // p["fps"]
    e = np.sqrt((mono[:n // hop * hop].reshape(-1, hop) ** 2).mean(1))
    beats = [round(i * period, 3) for i in range(int(p["seconds"] / period) + 1)]
    (build / "music.json").write_text(json.dumps({"start": round(start, 3), "period": round(period, 4), "beats": beats,
                                                  "energy": [round(float(x), 3) for x in e / max(1e-6, e.max())]}))
    (build / "CREDITS.md").write_text("\n".join(["# Kredit audio", "", "Muzik: tiada" if m.get("tiada") else f"Muzik: {m['credit']} ({m['license']})", "",
                                                 "SFX:" if credits else "SFX: tiada", *sorted(set(credits)), "", f"Suara: {vo['engine']}", ""]))
    if (build / "image-credits.json").exists():
        rows = [f"- {a['title']}: {a['by']}, {a['license']}, {a['page']}" + (" (diubah suai: dipotong)" if a["cut"] else "")
                for a in json.loads((build / "image-credits.json").read_text())]
        with open(build / "CREDITS.md", "a") as f:
            f.write("\n".join(["", "# Kredit gambar", "", *rows, ""]))
    over = 1 if not p["lines"] else np.sqrt((voice[np.abs(voice) > .02] ** 2).mean()) / max(1e-6, np.sqrt((music[round(1 * SR):] ** 2).mean()))
    off = {round(c["t"], 2): round(min(abs(c["t"] - b) for b in beats) * 1000) for c in p["cues"]}
    print("tanpa muzik" if m.get("tiada") else f"rentak {60 / period:.1f} BPM, muzik bermula {start:.2f}s | " + (f"suara {20 * np.log10(over):+.1f} dB atas muzik" if p["lines"] else "tiada suara"))
    print("jarak cue ke rentak (ms):", off)
    print(f"mix: {lufs:.1f} LUFS, true peak {tp:.1f} dBFS")


main(sys.argv[1])
