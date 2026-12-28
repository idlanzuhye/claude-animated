"""Whisper: word timings for the subtitles, and a check that the voice is intelligible.

The subtitle text is always the script. Whisper only supplies the timing, so its
spelling mistakes never reach the screen.
Writes build/<slug>/words.json, captions.srt and align.json.
"""
import difflib, json, re, sys

import numpy as np

from common import MODELS, load, project

norm = lambda s: re.sub(r"[^a-z]", "", s.lower())


def script_words(text, heard, t0, t1):
    """Map each script word to a time by its place in the characters that were heard."""
    words = text.split()
    chars, xs, ts = 0, [0], [t0]
    for w, a, b in heard:
        n = len(norm(w))
        if not n:
            continue
        xs += [chars + 0.02, chars + n]
        ts += [max(a, ts[-1]), max(b, a)]
        chars += n
    total = sum(len(norm(w)) for w in words)
    if not chars:
        xs, ts, chars = [0, 1], [t0, t1], 1
    at = lambda c: float(np.interp(c / total * chars, xs, ts))
    out, c = [], 0
    for w in words:
        n = len(norm(w))
        out.append([w, at(c + 0.03), at(c + n)])
        c += n
    out[0][1] = t0
    for a, b in zip(out, out[1:]):
        a[2] = min(a[2], b[1])
    out[-1][2] = t1
    return out


def stamp(t):
    ms = round(t * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def main(slug):
    p, build = project(slug)
    if not p["lines"]:
        (build / "words.json").write_text("[]")
        (build / "captions.srt").write_text("")
        return print("tiada suara, tiada sari kata")
    from faster_whisper import WhisperModel
    vo = json.loads((build / "vo.json").read_text())
    m = WhisperModel(str(MODELS / "whisper-base"), device="cpu", compute_type="int8")
    lines, srt, scores = [], [], []
    for l, v in zip(p["lines"], vo["lines"]):
        a = load(build / "vo" / v["file"], 16000, False)
        a = np.concatenate([a, np.zeros(8000, np.float32)])
        segs, _ = m.transcribe(a, language=p["language"], word_timestamps=True, beam_size=5)
        ws = [w for s in segs for w in (s.words or [])]
        shift = v["start"] - v["head"]
        heard = [(w.word, w.start + shift, w.end + shift) for w in ws]
        said = "".join(w.word for w in ws).strip()
        score = difflib.SequenceMatcher(None, norm(l["text"]), norm(said)).ratio()
        scores.append(score)
        words = script_words(l["text"], heard, v["start"], v["end"])
        lines.append({"id": l["id"], "start": v["start"], "end": v["end"],
                      "words": [{"w": w, "s": round(s, 3), "e": round(e, 3)} for w, s, e in words]})
        srt.append(f"{len(srt) + 1}\n{stamp(v['start'])} --> {stamp(v['end'] + 0.15)}\n{l['text']}\n")
        print(f"  {l['id']} {score:.0%}  skrip: {l['text']}  | didengar: {said}")
    (build / "words.json").write_text(json.dumps(lines, ensure_ascii=False, indent=1))
    (build / "captions.srt").write_text("\n".join(srt))
    mean = sum(scores) / len(scores)
    (build / "align.json").write_text(json.dumps({"intelligibility": round(mean, 3), "worst": round(min(scores), 3)}))
    print(f"kejelasan suara (Whisper lawan skrip): {mean:.0%}, paling rendah {min(scores):.0%}")


main(sys.argv[1])
