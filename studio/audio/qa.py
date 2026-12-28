"""Checks build/<slug>/final.mp4 the way a phone will see it. Exit code 1 when anything required fails.

Writes qa.json, QA.md, cover.jpg and qa-sheet.jpg.
"""
import difflib, json, re, subprocess, sys

from common import MODELS, ffmpeg, load, project


def main(slug):
    p, build = project(slug)
    f = build / "final.mp4"
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", f]))
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur, want = float(info["format"]["duration"]), p["seconds"]
    rows = []
    add = lambda name, ok, got, need: rows.append({"check": name, "ok": bool(ok), "got": str(got), "need": need})

    add("Codec video", v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p", f"{v['codec_name']} {v['profile']} {v['pix_fmt']}", "h264 yuv420p")
    add("Saiz", (v["width"], v["height"]) == (p["width"], p["height"]), f"{v['width']}x{v['height']}", f"{p['width']}x{p['height']}")
    add("Kadar bingkai", v["avg_frame_rate"] == f"{p['fps']}/1", v["avg_frame_rate"], f"{p['fps']} fps")
    add("Bingkai dinyahkod", int(v["nb_read_frames"]) == want * p["fps"], v["nb_read_frames"], want * p["fps"])
    add("Tempoh", abs(dur - want) < 0.1, f"{dur:.2f}s", f"{want}s")
    add("Audio", a and a["codec_name"] == "aac" and int(a["channels"]) == 2, f"{a['codec_name']} {a['sample_rate']} Hz" if a else "tiada", "aac stereo")
    head = f.read_bytes()[:200000]
    add("Boleh distrim (faststart)", head.find(b"moov") > 0, "moov di depan" if b"moov" in head else "moov di belakang", "moov di depan")
    err = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "null", "-"], capture_output=True, text=True).stderr
    add("Nyahkod penuh tanpa ralat", not err, "bersih" if not err else err[:120], "bersih")

    hush = p.get("qa", {}).get("jeda_maks", 0.7)  # a speech may pause longer on purpose
    e = ffmpeg("-i", f, "-vf", "blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.0004:d=1", "-af", f"ebur128=peak=true,silencedetect=n=-45dB:d={hush}", "-f", "null", "-")
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])
    tp = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1])
    add("Kelantangan", abs(lufs + 14) <= 1, f"{lufs} LUFS", "-14 ±1 LUFS")
    add("True peak", tp <= -1, f"{tp} dBFS", "≤ -1 dBFS")
    black, freeze = e.count("black_start"), re.findall(r"freeze_start: ([\d.]+)", e)
    quiet = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", e) if float(x) < want - 1.5]
    add("Bingkai hitam", not black, black, "0")
    add("Imej beku > 1s", not freeze, freeze or 0, "0")
    add(f"Senyap > {hush}s", not quiet, quiet or 0, "0")

    # captions: on screen in time, inside the frame, readable speed
    words = json.loads((build / "words.json").read_text())
    order = [w for l in words for w in l["words"]]
    add("Masa sari kata", all(w["s"] <= w["e"] for w in order) and all(x["s"] <= y["s"] for x, y in zip(order, order[1:])) and order[-1]["e"] <= want,
        f"{len(order)} perkataan", "tersusun, dalam tempoh")
    # a card stays up 0.2 s after its last word, or until the next line starts
    until = [min(l["end"] + 0.2, max(l["end"], n)) for l, n in zip(words, [x["start"] for x in words[1:]] + [want])]
    cps = max(len(" ".join(w["w"] for w in l["words"])) / (u - l["start"]) for l, u in zip(words, until))
    add("Kelajuan baca", cps <= 21, f"maks {cps:.1f} aksara/s", "≤ 21")

    # can a listener still make out the voice under the music? ask Whisper, on the finished file
    from faster_whisper import WhisperModel
    m = WhisperModel(str(MODELS / "whisper-base"), device="cpu", compute_type="int8")
    segs, _ = m.transcribe(load(f, 16000, False), language=p["language"], beam_size=5)
    norm = lambda s: re.sub(r"[^a-z]", "", s.lower())
    heard = " ".join(s.text.strip() for s in segs)
    ratio = difflib.SequenceMatcher(None, norm(" ".join(l["text"] for l in p["lines"])), norm(heard), autojunk=False).ratio()
    add("Suara jelas dalam mix akhir", ratio >= 0.8, f"{ratio:.0%}", "≥ 80% padanan Whisper")

    ffmpeg("-ss", p.get("cover_at", want - 3), "-i", f, "-frames:v", 1, "-q:v", 2, build / "cover.jpg")
    ffmpeg("-i", f, "-vf", f"fps=18/{want},scale=300:-2,tile=6x3:padding=4", "-frames:v", 1, "-q:v", 3, build / "qa-sheet.jpg")
    passed = all(r["ok"] for r in rows)
    (build / "qa.json").write_text(json.dumps({"passed": passed, "checks": rows, "heard": heard}, ensure_ascii=False, indent=1))
    table = "\n".join(f"| {'LULUS' if r['ok'] else '**GAGAL**'} | {r['check']} | {r['got']} | {r['need']} |" for r in rows)
    (build / "QA.md").write_text(f"# QA: {p['title']}\n\n{'LULUS' if passed else 'GAGAL'}, {f.stat().st_size / 1e6:.1f} MB\n\n"
                                 f"| | Semakan | Dapat | Perlu |\n|---|---|---|---|\n{table}\n\nWhisper mendengar: {heard}\n")
    print((build / "QA.md").read_text())
    sys.exit(0 if passed else 1)


main(sys.argv[1])
