import json, os, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
MODELS = pathlib.Path(os.environ.get("STUDIO_MODELS", ROOT / ".cache/models"))
SR = 48000


def project(slug):
    p = json.loads((ROOT / "projects" / slug / "project.json").read_text())
    build = ROOT / "build" / slug
    build.mkdir(parents=True, exist_ok=True)
    return p, build


def ffmpeg(*a):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *map(str, a)], capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"ffmpeg gagal: {r.stderr[-900:]}")
    return r.stderr


def load(path, sr=SR, stereo=True):
    """Any audio file -> float32 array, via ffmpeg."""
    import numpy as np
    ch = 2 if stereo else 1
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", str(ch), "-ar", str(sr), "-"],
                       capture_output=True)
    if r.returncode:
        sys.exit(f"tidak dapat membaca {path}: {r.stderr.decode()[-400:]}")
    a = np.frombuffer(r.stdout, np.float32)
    return a.reshape(-1, ch).copy() if stereo else a.copy()
