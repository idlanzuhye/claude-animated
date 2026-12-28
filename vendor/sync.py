#!/usr/bin/env python3
"""Install third-party skills from vendor/sources.json at their pinned, audited commits.

  python3 vendor/sync.py             re-create the committed (licensed) skills and the reference library
  python3 vendor/sync.py --external  fetch repos that cannot be committed (no licence): mattypark
  python3 vendor/sync.py --ghost     fetch ghost-editor (63 MB, experimental on Linux)
  python3 vendor/sync.py --check     verify that what is on disk is complete; changes nothing

Never touches a directory that it does not own, so the custom skills cannot be overwritten.
"""
import json, pathlib, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKILLS, LIB = ROOT / ".claude/skills", ROOT / "vendor/library"
CUSTOM = {"animation-director", "viral-storytelling", "storyboard-artist", "character-designer", "hybrid-animator",
          "sound-designer", "audio-mixer", "music-director", "video-editor", "short-form-producer",
          "faktamenarik", "cari-aset", "eyzii-creative-director", "realistic"}
MARK = ".vendored.json"


def clone(src, tmp):
    d = pathlib.Path(tmp) / src["id"]
    run = lambda *a: subprocess.run(["git", "-C", str(d), *a], check=True, stdout=subprocess.DEVNULL)
    d.mkdir()
    run("init", "-q")
    run("fetch", "-q", "--depth", "1", f"https://github.com/{src['repo']}", src["commit"])
    run("checkout", "-q", "FETCH_HEAD")
    return d


def put(src, frm, dest, only=None, licence=None):
    if dest.name in CUSTOM:
        sys.exit(f"DITOLAK: {dest.name} ialah custom skill")
    if dest.exists():
        if not (dest / MARK).exists():
            sys.exit(f"DITOLAK: {dest} wujud dan bukan milik sync.py")
        shutil.rmtree(dest)
    shutil.copytree(frm, dest, ignore=shutil.ignore_patterns(".git", "__pycache__", ".github") if only is None
                    else lambda d, names: [n for n in names if pathlib.Path(d) == frm and n not in only])
    if licence and not (dest / "LICENSE").exists():
        shutil.copy(licence, dest / "LICENSE")
    (dest / MARK).write_text(json.dumps({"repo": src["repo"], "commit": src["commit"], "license": src["license"]},
                                        ensure_ascii=False) + "\n")
    print("  ", dest.relative_to(ROOT))


def entries(base, items):
    for it in items:
        if isinstance(it, dict):
            yield base / it["from"], it["as"], it["only"]
        elif it.endswith("/*"):
            for p in sorted((base / it[:-2]).iterdir()):
                if (p / "SKILL.md").exists():
                    yield p, p.name, None
        else:
            yield base / it, pathlib.Path(it).name, None


def check():
    bad = []
    for d in sorted(SKILLS.iterdir()):
        f = d / "SKILL.md"
        head = f.read_text().split("---")[1] if f.exists() else ""
        name = next((l.split(":", 1)[1].strip().strip('"') for l in head.splitlines() if l.startswith("name:")), None)
        if name != d.name or "description:" not in head:
            bad.append(f"{d.name}: name={name}")
    missing = CUSTOM - {d.name for d in SKILLS.iterdir()}
    n = len([d for d in SKILLS.iterdir() if (d / MARK).exists()])
    print(f"custom {len(CUSTOM) - len(missing)}/{len(CUSTOM)} | pihak ketiga aktif {n} | pustaka {len(list(LIB.glob('*/*/SKILL.md')))}")
    for b in bad + [f"tiada: {m}" for m in sorted(missing)]:
        print("GAGAL", b)
    return 1 if bad or missing else 0


def main():
    a = set(sys.argv[1:])
    if "--check" in a:
        sys.exit(check())
    srcs = json.loads((ROOT / "vendor/sources.json").read_text())["sources"]
    want = {"mattypark-motion"} if "--external" in a else {"ghost-editor"} if "--ghost" in a else None
    with tempfile.TemporaryDirectory() as tmp:
        for s in srcs:
            if want is not None:
                if s["id"] in want:
                    d = clone(s, tmp)
                    put(s, d / s["external_path"], ROOT / s["external"])
                continue
            if not (s["active"] or s["library"] or s.get("files")):
                continue
            print(s["repo"], s["commit"][:8])
            d = clone(s, tmp)
            lic = d / "LICENSE"
            for frm, name, only in entries(d, s["active"]):
                put(s, frm, SKILLS / name, only, lic)
            for frm, name, only in entries(d, s["library"]):
                put(s, frm, LIB / s["id"] / name, only, lic)
            for f in s.get("files", []):
                t = LIB / s["id"] / f
                t.parent.mkdir(parents=True, exist_ok=True)
                shutil.copytree(d / f, t, dirs_exist_ok=True) if (d / f).is_dir() else shutil.copy(d / f, t)


main()
