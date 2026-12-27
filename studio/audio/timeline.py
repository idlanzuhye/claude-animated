"""Scenes in project.json -> build/<slug>/timeline.json, cues.json and image credits.

Every "on" is either seconds after the scene starts, or a word the voice says in that
scene ("jantung", or "jantung#2" for its second use). So nothing is timed by hand, and
changing the voice moves the pictures with it.
"""
import json, re, sys

from common import ROOT, project

norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
# default sound when an item appears: (file, dB)
SFX = {"enter": ("transition/fs-702773-swipe-wav.ogg", -12), "cutout": ("kit/whoosh.ogg", -14), "big": ("kit/impact.ogg", -10),
       "photo": ("kit/pop.ogg", -12), "grid": ("kit/pop.ogg", -14), "ikon": ("kit/pop.ogg", -14), "mark": ("transition/kenney-interface-scroll-002.ogg", -15),
       "quote": ("transition/kenney-interface-scroll-002.ogg", -15), "strips": ("kit/click.ogg", -14), "panel": ("kit/pop.ogg", -14),
       "type": ("kit/tick.ogg", -14), "zoom": ("kit/impact.ogg", -13)}


def main(slug):
    p, build = project(slug)
    if "scenes" not in p:
        print("tiada scenes: projek ini memakai filem khas")
        return
    words = {l["id"]: l for l in json.loads((build / "words.json").read_text())}
    mf = ROOT / "projects" / slug / "aset.json"
    assets = json.loads(mf.read_text()) if mf.exists() else {}
    used, scenes, cues, bad = {}, [], [], []
    raw = p["scenes"]
    quiet = p.get("sfx", {})  # fewer sounds: {"jenis": ["enter"], "db": -9, "jarak": 7}
    lines = [s["lines"] if isinstance(s["lines"], list) else [s["lines"]] for s in raw]
    if [i for g in lines for i in g] != [l["id"] for l in p["lines"]]:
        sys.exit("setiap baris suara mesti dipakai sekali, mengikut turutan, dalam scenes[].lines")
    starts = [0.0] + [max(0, words[g[0]]["start"] - 0.35) for g in lines[1:]] + [p["seconds"]]

    for i, s in enumerate(raw):
        t0, t1 = starts[i], starts[i + 1]
        said = [(norm(w["w"]), w["s"]) for l in lines[i] for w in words[l]["words"]]

        def when(on):
            if not isinstance(on, str):
                return t0 + on
            w, _, k = on.partition("#")
            hits = [t for x, t in said if x.startswith(norm(w))]
            if len(hits) < int(k or 1):
                bad.append(f"babak {i + 1}: '{on}' tidak disebut dalam {'+'.join(lines[i])}")
                return t0
            return max(t0 + 0.3, hits[int(k or 1) - 1] - 0.08)

        credit = []

        def walk(o):
            if isinstance(o, list):
                return [walk(x) for x in o]
            if not isinstance(o, dict):
                return o
            o = {k: walk(v) for k, v in o.items()}
            if "on" in o:
                o["t"] = round(when(o.pop("on")), 3)
            if "src" in o:
                a = assets.get(o["src"])
                if not a:
                    bad.append(f"babak {i + 1}: aset '{o['src']}' tiada dalam aset.json")
                    return o
                if not (build / "aset" / a["file"]).exists():
                    sys.exit(f"fail aset tiada. Jalankan: npm run aset -- {slug} pulih")
                used[o["src"]] = a
                by = a["by"] if a["license"].startswith("TIDAK") else f"{a['by']} ({a['license'].split(' (')[0]}, {a['source']})"
                if by not in credit:
                    credit.append(by)
                o.update(file=a["file"], ar=a["w"] / a["h"])
            return o

        n = walk(s)
        n.update(t0=round(t0, 3), t1=round(t1, 3))
        n["credit"] = " · ".join(filter(None, [s.get("nota"), ("Foto: " + ", ".join(credit)) if credit else ""]))
        for row in n.get("title", []):  # rows appear one after another unless told otherwise
            row.setdefault("t", None)
        t = t0 + (-0.4 if i == 0 else 0.45)  # the first frame already has its title
        for row in n.get("title", []):
            row["t"] = row["t"] if row["t"] is not None else round(t, 3)
            t = row["t"] + 0.14 * len(row["text"].split())
        scenes.append(n)

        def add(t, kind):
            if kind in quiet.get("jenis", SFX):
                cues.append({"t": round(max(0, t), 3), "sfx": SFX[kind][0], "db": SFX[kind][1] + quiet.get("db", 0)})

        if i:
            add(t0, "enter")
        for row in n.get("title", []):
            if "*" in row["text"]:
                add(row["t"] + 0.2, "zoom")
        for it in n.get("items", []):
            if it.get("senyap") or it["type"] not in SFX:
                continue
            parts = it.get("list")
            for x in parts if isinstance(parts, list) else [it]:
                add(x.get("t", it.get("t", t0)), it["type"])
    if bad:
        sys.exit("GAGAL:\n  " + "\n  ".join(bad))
    kept = []
    for c in sorted(cues, key=lambda c: c["t"]):  # never a pile of sounds
        if not kept or c["t"] - kept[-1]["t"] >= quiet.get("jarak", 0.3):
            kept.append(c)
    (build / "timeline.json").write_text(json.dumps(scenes, ensure_ascii=False, indent=1))
    (build / "cues.json").write_text(json.dumps(kept, indent=1))
    (build / "image-credits.json").write_text(json.dumps(list(used.values()), ensure_ascii=False, indent=1))
    for i, s in enumerate(scenes):
        print(f"  babak {i + 1}: {s['t0']:.2f}-{s['t1']:.2f}s ({s['t1'] - s['t0']:.1f}s) {' / '.join(r['text'] for r in s.get('title', []))}")
    web = [a["url"] for a in used.values() if a["license"].startswith("TIDAK")]
    print(f"{len(kept)} SFX, {len(used)} gambar" + (f", {len(web)} TANPA lesen diketahui" if web else ", semua berlesen"))


main(sys.argv[1])
