"""Ringkaskan dan mampatkan mesh sculpt.py kepada satu fail. Guna: python pak.py <folder .bin> <keluar.bin.gz>  (perlu numpy, fast-simplification)"""
import sys, json, gzip, pathlib, numpy as np, fast_simplification as fs
from concurrent.futures import ProcessPoolExecutor
A, O = pathlib.Path(sys.argv[1]), sys.argv[2]
def satu(f):
    b = f.read_bytes(); nv, nf = np.frombuffer(b[:8], "u4"); p = np.frombuffer(b[8:8 + nv * 12], "f4").reshape(-1, 3); i = np.frombuffer(b[8 + nv * 24:], "u4").reshape(-1, 3).astype("i4")
    p, i = fs.simplify(p, i, .3 if f.stem.startswith("muka") else .6); n = np.zeros_like(p); fn = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]])
    for k in range(3): np.add.at(n, i[:, k], fn)
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; lo = p.min(0); sc = (p.max(0) - lo) / 65535; assert len(p) < 65536
    q = np.round((p - lo) / sc).astype("<u2"); q = np.c_[q, np.zeros(len(q), "<u2")]; m = np.c_[np.round(n * 127).astype("i1"), np.zeros(len(n), "i1")]
    return f.stem, len(p), len(i), lo.tolist(), sc.tolist(), q.tobytes() + m.tobytes() + i.astype("<u2").tobytes()
if __name__ == "__main__":
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(satu, sorted(A.glob("*.bin"))))
    head, body = [], b""
    for n, v, f, lo, sc, d in R: d += b"\0" * (-len(d) % 4); head.append([n, v, f, lo, sc, len(body)]); body += d
    h = json.dumps(head).encode(); h += b" " * (-len(h) % 4); raw = np.array([len(h)], "<u4").tobytes() + h + body
    pathlib.Path(O).write_bytes(gzip.compress(raw, 9)); print(len(raw) / 1e6, len(gzip.compress(raw, 9)) / 1e6, "MB", sum(r[1] for r in R), "titik")
