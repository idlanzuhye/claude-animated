"""Voice-over: one file per script line -> build/<slug>/vo/<id>.wav + vo.json

Paid ElevenLabs speech is made only when the user agreed for this film: engine "elevenlabs" plus
"izin" (when and what they said) in "voice". "auto" is always Kokoro (local, free, Apache-2.0).
The key comes from ELEVENLABS_API_KEY or from a cloud "network secret" for
api.elevenlabs.io, which the proxy adds to the request; it is never printed or stored.
"""
import hashlib, json, math, os, sys, urllib.request

import numpy as np
import soundfile as sf

from common import MODELS, ROOT, load, project
from g2p_ms import phonemes

API = "https://api.elevenlabs.io/v1"


def eleven(path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None, headers={
        "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "injected-by-proxy"),
        "content-type": "application/json", "user-agent": "animation-studio"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


class Kokoro:
    def __init__(self, voice, speed, lang, extra):
        import onnxruntime as ort
        self.vocab = json.loads((MODELS / "kokoro/tokenizer.json").read_text())["model"]["vocab"]
        self.s = ort.InferenceSession(str(MODELS / "kokoro/model.onnx"), providers=["CPUExecutionProvider"])
        self.style = np.fromfile(MODELS / f"kokoro/{voice}.bin", np.float32).reshape(-1, 1, 256)
        self.speed, self.lang, self.extra = speed, lang, extra

    def __call__(self, text, dest):
        if self.lang == "ms":
            ph = phonemes(text, self.extra)
        else:  # other languages: espeak-ng phonemes
            import espeakng_loader
            from phonemizer import phonemize
            from phonemizer.backend.espeak.wrapper import EspeakWrapper
            EspeakWrapper.set_library(espeakng_loader.get_library_path())
            EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
            ph = phonemize(text, language=self.lang, preserve_punctuation=True, with_stress=True).strip()
        ids = [self.vocab[c] for c in ph if c in self.vocab]
        a = self.s.run(None, {"input_ids": [[0] + ids + [0]], "style": self.style[len(ids)],
                              "speed": np.array([self.speed], np.float32)})[0].ravel()
        sf.write(dest, a, 24000)


def main(slug):
    p, build = project(slug)
    if not p["lines"]:  # a film without a voice
        (build / "vo.json").write_text(json.dumps({"engine": "tiada", "lines": []}))
        return print("tiada suara")
    v, out = p["voice"], build / "vo"
    out.mkdir(exist_ok=True)
    engine = v.get("engine", "auto")
    if engine == "auto":
        engine = "kokoro"
    k = None
    auto, clock = "scenes" in p, 0.35  # scene films: lines follow each other, "gap" is the pause before a line
    info = {"engine": engine, "lines": []}
    for i, l in enumerate(p["lines"]):
        key = hashlib.sha1(json.dumps([engine, v[engine], l["text"], p.get("pronunciations"), 2]).encode()).hexdigest()[:10]
        f = out / f"{l['id']}-{key}.wav"
        if "file" in l:  # recorded or generated elsewhere
            f = out / f"{l['id']}-file.wav"
            sf.write(f, load(ROOT / l["file"], 44100, False), 44100)
        elif not f.exists():
            for old in out.glob(f"{l['id']}-*.wav"):
                old.unlink()
            if engine == "elevenlabs":
                if not v.get("izin"):
                    sys.exit("ElevenLabs dikunci: tanya pengguna dahulu, kemudian catat jawapannya dalam voice.izin")
                mp3 = eleven(f"/text-to-speech/{v[engine]['voice_id']}?output_format=mp3_44100_128",
                             {"text": l["text"], "model_id": v[engine]["model"]})
                tmp = out / "tmp.mp3"
                tmp.write_bytes(mp3)
                sf.write(f, load(tmp, 44100, False), 44100)
                tmp.unlink()
            else:
                k = k or Kokoro(v["kokoro"]["voice"], v["kokoro"]["speed"], p["language"], p.get("pronunciations"))
                k(l["text"], f)
        # trim silence so "at" is where the word starts
        a, sr = sf.read(f)
        on = np.flatnonzero(np.abs(a) > 0.01)
        head, tail = max(0, on[0] / sr - 0.02), min(len(a) / sr, on[-1] / sr + 0.06)
        if auto:
            l["at"] = round(clock + (l.get("gap", 0.3) if i else 0), 2)
            clock = l["at"] + tail - head
        info["lines"].append({"id": l["id"], "file": f.name, "head": round(head, 3), "start": l["at"],
                              "end": round(l["at"] + tail - head, 3)})
    if auto:
        p["seconds"] = math.ceil(clock + p.get("tail", 1.6))
        (ROOT / "projects" / slug / "project.json").write_text(json.dumps(p, ensure_ascii=False, indent=2) + "\n")
        print(f"tempoh: {p['seconds']}s")
    bad = [f"{a['id']} tamat {a['end']:.2f}s tetapi {b['id']} bermula {b['start']}s"
           for a, b in zip(info["lines"], info["lines"][1:]) if a["end"] > b["start"]]
    if info["lines"][-1]["end"] > p["seconds"]:
        bad.append("baris akhir melebihi tempoh video")
    (build / "vo.json").write_text(json.dumps(info, indent=1))
    print("enjin suara:", engine)
    for l in info["lines"]:
        print(f"  {l['id']}: {l['start']:.2f}-{l['end']:.2f}s")
    if bad:
        sys.exit("SUARA BERTINDIH: " + "; ".join(bad))


main(sys.argv[1])
