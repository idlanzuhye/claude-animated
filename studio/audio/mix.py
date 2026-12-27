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
           "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=1.5" + (",equalizer=f=2500:t=q:w=1.2:g=2,acompressor=threshold=-24dB:ratio=4:attack=4:release=90:knee=6:makeup=2,alimiter=limit=0.5:attack=2:release=50:level=false" if p["voice"].get("dense") else ""), "-ar", SR, build / "voice.wav")
    voice = load(build / "voice.wav")[:n]
    if p["voice"].get("dense"):  # same speech-band level on every line, so none drops behind the music
        from scipy.signal import butter, sosfilt
        band = sosfilt(butter(2, [250, 6000], "band", fs=SR, output="sos"), voice.mean(1))
        span = [(round(l["start"] * SR), round(l["end"] * SR)) for l in vo["lines"]]
        lv = np.array([20 * np.log10(np.sqrt((band[i:j] ** 2).mean())) for i, j in span])
        for (i, j), v in zip(span, lv):
            voice[max(0, i - 1200):j + 1200] *= db(float(np.clip(np.percentile(lv, 70) - v, -2, 5)))
        sf.write(build / "voice.wav", voice, SR)

    cache = ROOT / ".cache/music"
    cache.mkdir(parents=True, exist_ok=True)
    track = ROOT / m["file"] if "file" in m else cache / m["url"].rsplit("/", 1)[1]
    if not track.exists():
        req = urllib.request.Request(m["url"], headers={"user-agent": "animation-studio"})
        track.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    y = load(track)
    # "exact": the track was composed for this film, so t=0 and the tempo are already right
    period, phase = (60 / m["bpm"], 0.0) if m.get("exact") else beat_grid(y[:SR * 90].mean(1), m["bpm"])
    start = phase + round((m["start_near"] - phase) / period) * period  # video t=0 is on a beat
    credits = []
    lic = json.loads((SFX / "manifest.json").read_text())
    known = {e.get("file"): e for e in lic["bundled"] + lic["default_kit"] if e.get("file")}
    for c in p["cues"]:
        e = known.get(c["sfx"])
        if not e or "CC0" not in e.get("license", ""):
            sys.exit(f"SFX tanpa lesen CC0 yang direkodkan: {c['sfx']}")
        a = load(SFX / c["sfx"]) 
        a = a / max(1e-6, np.abs(a).max()) * db(c.get("db", -6))
        c["t"] = c["beat"] * period if "beat" in c else c["t"]  # beat numbers follow the music
        put(fx, a, c["t"] - (len(a) / SR if c.get("align") == "end" else 0))
        credits.append(f"- `{c['sfx']}` CC0, {e.get('source_url')}")

    for b in p.get("beds", []):  # original effects made for this film, already placed in time
        put(fx, load(ROOT / b["file"]) * db(b.get("db", 0)), 0)
        credits.append(f"- `{b['file']}` {b['credit']}")

    seg = y[round(start * SR):round(start * SR) + n]
    seg = seg / np.sqrt((seg ** 2).mean()) * db(-19 + m["db"] + 6)
    music[:len(seg)] = seg
    env = smooth(gate, 0.05, 0.35)
    fade = np.interp(np.arange(n), [0, 0.02 * SR, n - m["fade_out"] * SR, n - 1], [0, 1, 1, 0])
    music *= (np.interp(np.arange(n) / SR, np.arange(len(env)) / 200, env) * fade)[:, None].astype(np.float32)

    target = p.get("loudness", TARGET)  # LUFS; per project
    if "fx_duck_db" in p:  # effects also step back under the voice
        g = smooth(np.where(gate < 1, db(p["fx_duck_db"]), 1).astype(np.float32), 0.05, 0.3)
        fx *= np.interp(np.arange(n) / SR, np.arange(len(g)) / 200, g)[:, None].astype(np.float32)
    sf.write(build / "fxmuzik.wav", fx + music, SR, subtype="FLOAT")
    sf.write(build / "raw.wav", voice + fx + music, SR, subtype="FLOAT")
    gain = target - loudness(build / "raw.wav")[0]
    for _ in range(5):  # limiter lowers loudness a little, so converge
        ffmpeg("-i", build / "raw.wav", "-af",
               f"volume={gain:.2f}dB,aresample=192000,alimiter=limit={db(p.get("peak", PEAK) - 0.4):.4f}:attack=3:release=60:level=false,aresample={SR}",
               "-c:a", "pcm_s24le", build / "mix.wav")
        lufs, tp = loudness(build / "mix.wav")
        if abs(lufs - target) < 0.2:
            break
        gain += target - lufs

    mono, hop = music.mean(1), SR // p["fps"]
    e = np.sqrt((mono[:n // hop * hop].reshape(-1, hop) ** 2).mean(1))
    beats = [round(i * period, 3) for i in range(int(p["seconds"] / period) + 1)]
    (build / "music.json").write_text(json.dumps({"start": round(start, 3), "period": round(period, 4), "beats": beats,
                                                  "energy": [round(float(x), 3) for x in e / e.max()]}))
    (build / "CREDITS.md").write_text("\n".join(["# Kredit audio", "", f"Muzik: {m['credit']} ({m['license']})", "",
                                                 "SFX:", *sorted(set(credits)), "", f"Suara: {vo['engine']}", ""]))
    over = np.sqrt((voice[np.abs(voice) > .02] ** 2).mean()) / np.sqrt((music[round(1 * SR):] ** 2).mean())
    off = {round(c["t"], 2): round(min(abs(c["t"] - b) for b in beats) * 1000) for c in p["cues"]}
    print(f"rentak {60 / period:.1f} BPM, muzik bermula {start:.2f}s | suara {20 * np.log10(over):+.1f} dB atas muzik")
    print("jarak cue ke rentak (ms):", off)
    print(f"mix: {lufs:.1f} LUFS (gain {gain:+.1f} dB), true peak {tp:.1f} dBFS")


main(sys.argv[1])
