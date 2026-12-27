"""Cari, ambil dan potong gambar untuk video. Guna: npm run aset -- <slug> <arahan>

  cari "octopus" [-n 24] [--sumber inat,nasa]   helaian bernombor: build/<slug>/cari.jpg
  halaman <url> [<url>...]                      gambar utama dari halaman web (hasil WebSearch)
  google <fail.json>                            hasil Google Images (Apify) sebagai calon
  ambil <nombor|url> <nama> [--potong]          muat turun; --potong buang latar + tepi putih
        [--kredit "..."] [--lesen "..."]        wajib tahu asalnya jika url diberi terus
  potong <nama>                                 potong gambar yang sudah diambil
  pulih                                         muat turun semula semuanya dari projects/<slug>/aset.json

Gambar duduk dalam build/ (tidak di-commit). Yang di-commit hanya aset.json: url, pemilik, lesen.
"""
import argparse, concurrent.futures as cf, html, io, json, pathlib, re, sys, urllib.parse as up

import requests
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = pathlib.Path(__file__).resolve().parents[2]
MODEL = ROOT / ".cache/models/rembg/isnet.onnx"
MODEL_URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx"
MODEL_SHA = "60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a"
S = requests.Session()
S.headers["user-agent"] = "image-asset-fetcher/1.0"
Image.MAX_IMAGE_PIXELS = 120_000_000
MAX_BYTES = 40_000_000
OPEN = re.compile(r"cc0|cc by(-sa)?\b|public domain|domain awam|no known restrictions|nasa", re.I)


def api(url, **params):
    r = S.get(url, params=params, timeout=25)
    if r.status_code == 429:
        raise RuntimeError("had permintaan dicapai (429), cuba kemudian")
    r.raise_for_status()
    return r.json()


def cand(url, thumb, title, by, lic, page, src):
    return dict(url=url, thumb=thumb or url, title=(title or "")[:90], by=(by or "tidak diketahui")[:80], license=lic, page=page, source=src)


# --- sumber. Hanya lesen yang membenarkan komersial DAN pengubahsuaian (tiada NC, tiada ND). ---
def inat(q, n):  # haiwan dan tumbuhan; nama Inggeris atau saintifik
    d = api("https://api.inaturalist.org/v1/observations", taxon_name=q, photo_license="cc0,cc-by,cc-by-sa", quality_grade="research",
            order_by="votes", photos="true", per_page=n * 2)
    for o in d["results"]:
        p = next((p for p in o["photos"] if p["license_code"] in ("cc0", "cc-by", "cc-by-sa")), None)
        if p:
            u = p["url"].replace("/square.", "/{}.")
            lic = {"cc0": "CC0", "cc-by": "CC BY 4.0", "cc-by-sa": "CC BY-SA 4.0"}[p["license_code"]]
            yield cand(u.format("original"), u.format("small"), o["taxon"]["name"], o["user"].get("name") or o["user"]["login"], lic,
                       f"https://www.inaturalist.org/observations/{o['id']}", "iNaturalist")


def nasa(q, n):
    for i in api("https://images-api.nasa.gov/search", q=q, media_type="image", page_size=n)["collection"]["items"]:
        d, links = i["data"][0], [x for x in i.get("links", []) if x.get("render") == "image"]
        if links:
            jpg = [x for x in links if re.search(r"\.(jpe?g|png)$", x["href"], re.I)] or links
            big = max(jpg, key=lambda x: (x.get("width") or 0) if (x.get("size") or 0) < MAX_BYTES else 0)
            yield cand(big["href"], links[0]["href"], d["title"], d.get("photographer") or d.get("secondary_creator") or "NASA",
                       "NASA (domain awam, tanpa logo NASA)", f"https://images.nasa.gov/details/{d['nasa_id']}", "NASA")


def stocksnap(q, n):  # foto stok; carian perlu ringkas
    d = api(f"https://stocksnap.io/api/search-photos/{up.quote(q)}/relevance/desc/1")
    for r in d["results"][:n]:
        slug = "-".join(r["keywords"][:2])
        b = f"https://cdn.stocksnap.io/img-thumbs/{{}}/{slug}_{r['img_id']}.jpg"
        who = r["author_name"] if r["author_name"] != "undefined" else "StockSnap"
        yield cand(b.format("960w"), b.format("280h"), r["tags"], who, "CC0", f"https://stocksnap.io/photo/{slug}-{r['img_id']}", "StockSnap")


def loc(q, n):  # foto dan ilustrasi arkib
    for r in api("https://www.loc.gov/photos/", q=q, fo="json", c=n)["results"]:
        im, rights = r.get("image_url") or [], (r.get("item") or {}).get("rights_information") or ""
        if im and "No known restrictions" in str(rights):
            who = (r.get("contributor") or ["Library of Congress"])[0]
            yield cand(im[-1].split("#")[0], im[0].split("#")[0], r["title"], who, "Domain awam (No known restrictions)", r["url"], "Library of Congress")


def artic(q, n):  # lukisan dan cetakan lama
    d = api("https://api.artic.edu/api/v1/artworks/search", q=q, limit=n * 3, fields="id,title,image_id,artist_title,is_public_domain", **{"query[term][is_public_domain]": "true"})
    for r in d["data"]:
        if r.get("image_id") and r["is_public_domain"] and any(w in r["title"].lower() for w in q.lower().split()):
            b = f"https://www.artic.edu/iiif/2/{r['image_id']}/full/{{}},/0/default.jpg"
            yield cand(b.format(600), b.format(200), r["title"], r["artist_title"], "CC0", f"https://www.artic.edu/artworks/{r['id']}", "Art Institute of Chicago")


def commons(q, n):  # paling luas: tokoh, bangunan, tempat, logo
    d = api("https://commons.wikimedia.org/w/api.php", action="query", generator="search", gsrsearch=f"{q} filetype:bitmap", gsrnamespace=6, gsrlimit=n,
            prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=1600, format="json")
    for p in sorted(d.get("query", {}).get("pages", {}).values(), key=lambda p: p["index"]):
        i = p["imageinfo"][0]
        m = {k: html.unescape(re.sub(r"<[^>]+>", "", str(v["value"]))).strip() for k, v in i["extmetadata"].items()}
        lic = m.get("LicenseShortName", "")
        if OPEN.search(lic) and not re.search(r"nc|nd", lic.lower().split("cc by")[-1]):
            yield cand(i["thumburl"], i["thumburl"].replace("1600px", "320px"), p["title"][5:], m.get("Artist"), lic, i["descriptionurl"], "Wikimedia Commons")


def openverse(q, n):
    for r in api("https://api.openverse.org/v1/images/", q=q, page_size=min(n, 20), license_type="commercial,modification")["results"]:
        lic = "CC0" if r["license"] in ("cc0", "pdm") else f"CC {r['license'].upper()} {r['license_version']}"
        yield cand(r["url"], r["thumbnail"], r["title"], r.get("creator"), lic, r["foreign_landing_url"], f"Openverse/{r['source']}")


SOURCES = dict(inat=inat, commons=commons, openverse=openverse, stocksnap=stocksnap, nasa=nasa, loc=loc, artic=artic)
WEB = "TIDAK DIKETAHUI (web)"


def google(path):
    """Terima JSON daripada mana-mana Actor Google Images: nama medan berbeza-beza."""
    d = json.loads(pathlib.Path(path).read_text())
    rows = d if isinstance(d, list) else d.get("items", [])
    for r in rows:
        r = {**r, **(r.get("image") if isinstance(r.get("image"), dict) else {})}
        pick = lambda *k: next((r[x] for x in k if isinstance(r.get(x), str) and r[x]), None)
        u = pick("imageUrl", "image_url", "original", "originalUrl", "full_image_url", "url")
        if u and u.startswith("http"):
            page = pick("contentUrl", "sourceUrl", "source_url", "page_url", "pageUrl", "link")
            yield cand(u, pick("thumbnailUrl", "thumbnail_url", "thumbnail"), pick("title"), pick("origin", "source", "domain") or up.urlparse(page or u).netloc, WEB, page, "Google Images")


def page(u):
    r = S.get(u, timeout=25)
    r.raise_for_status()
    t, seen = r.text, set()
    title = html.unescape((re.search(r"<title[^>]*>(.*?)</title>", t, re.S | re.I) or [0, ""])[1]).strip()
    metas = [m for m in re.findall(r"<meta[^>]+>", t) if re.search(r"(og:image|twitter:image)[\"']", m)]
    found = [m[1] for x in metas if (m := re.search(r"content=[\"']([^\"']+)", x))]
    found += re.findall(r"<img[^>]+?\bsrc=[\"']([^\"']+)", t)
    for f in found:
        f = up.urljoin(r.url, html.unescape(f))
        if f.startswith("http") and f not in seen and not re.search(r"\.(svg|gif)|logo|icon|avatar|pixel|sprite", f, re.I):
            seen.add(f)
            yield cand(f, f, title, up.urlparse(u).netloc, WEB, u, "Web")


# --- muat turun dan helaian ---
def fetch(url):
    if not url.startswith("https://") and not url.startswith("http://"):
        sys.exit(f"bukan url: {url}")
    with S.get(url, timeout=40, stream=True) as r:
        if r.status_code == 429:
            raise RuntimeError("had permintaan dicapai (429)")
        r.raise_for_status()
        b = b""
        for c in r.iter_content(1 << 16):
            b += c
            if len(b) > MAX_BYTES:
                raise RuntimeError("fail melebihi 40 MB")
    im = Image.open(io.BytesIO(b))
    im.load()
    return ImageOps.exif_transpose(im)


def sheet(cands, build):
    def one(c):
        try:
            return c, fetch(c["thumb"]).convert("RGB")
        except Exception:
            return c, None
    with cf.ThreadPoolExecutor(8) as ex:
        ok = [(c, i) for c, i in ex.map(one, cands) if i and min(i.size) > 60]
    if not ok:
        sys.exit("tiada gambar yang boleh dibuka. Cuba kata kunci Inggeris yang lebih ringkas, atau sumber lain")
    w, h, cols = 300, 300, 6
    out = Image.new("RGB", (cols * w, -(-len(ok) // cols) * h), "#222")
    d = ImageDraw.Draw(out)
    for k, (c, i) in enumerate(ok):
        i.thumbnail((w - 8, h - 34))
        x, y = k % cols * w, k // cols * h
        out.paste(i, (x + 4, y + 30))
        d.text((x + 6, y + 4), f"{k + 1}  {c['source']}", fill="#FCD40A", font_size=20)
    out.save(build / "cari.jpg", quality=85)
    (build / "cari.json").write_text(json.dumps([c for c, _ in ok], ensure_ascii=False, indent=1))
    for k, (c, _) in enumerate(ok):
        print(f"{k + 1:3} {c['source']:<12} {c['license'][:22]:<22} {c['by'][:26]:<26} {c['title'][:60]}")
    print("lihat:", build / "cari.jpg")


def cutout(im):
    """ISNet: buang latar, kemudian lukis tepi putih seperti pelekat."""
    import hashlib
    import numpy as np, onnxruntime as ort
    if not MODEL.exists():
        print("memuat turun model potongan latar (178 MB, sekali sahaja)")
        MODEL.parent.mkdir(parents=True, exist_ok=True)
        b = S.get(MODEL_URL, timeout=300).content
        if hashlib.sha256(b).hexdigest() != MODEL_SHA:
            sys.exit("checksum model tidak sepadan")
        MODEL.write_bytes(b)
    im = im.convert("RGB")
    im.thumbnail((1800, 1800))
    a = np.asarray(im.resize((1024, 1024), Image.BILINEAR), np.float32)
    a = (a / max(a.max(), 1) - 0.5).transpose(2, 0, 1)[None]
    s = ort.InferenceSession(str(MODEL), providers=["CPUExecutionProvider"])
    m = s.run(None, {s.get_inputs()[0].name: a})[0][0, 0]
    m = (m - m.min()) / (m.max() - m.min() + 1e-6)
    sure = float(((m > 0.9) | (m < 0.1)).mean())
    mask = Image.fromarray((m * 255).astype("uint8")).resize(im.size, Image.LANCZOS)
    # buang serpihan kecil: kekalkan komponen >= 4% daripada yang terbesar
    from scipy import ndimage
    n = np.asarray(mask).copy()
    lab, k = ndimage.label(n > 60)
    if not k:
        sys.exit("tiada subjek ditemui. Pilih gambar dengan subjek yang lebih jelas")
    size = ndimage.sum(n > 60, lab, range(1, k + 1))
    n[~np.isin(lab, 1 + np.flatnonzero(size >= size.max() * 0.04))] = 0
    mask = Image.fromarray(n)
    box = mask.point(lambda v: 255 * (v > 60)).getbbox()
    im, mask = im.crop(box), mask.crop(box)
    k = 1300 / max(im.size)
    size = (round(im.width * k), round(im.height * k))
    im, mask = im.resize(size, Image.LANCZOS), mask.resize(size, Image.LANCZOS)
    P = 24
    big = Image.new("L", (size[0] + 2 * P, size[1] + 2 * P))
    big.paste(mask, (P, P))
    rim = big.filter(ImageFilter.GaussianBlur(7)).point(lambda v: max(0, min(255, (v - 22) * 12))).filter(ImageFilter.GaussianBlur(1))
    out = Image.new("RGBA", big.size, (255, 255, 255, 0))
    out.putalpha(rim)
    fg = Image.new("RGBA", big.size)
    fg.paste(im, (P, P))
    fg.putalpha(big)
    out = Image.alpha_composite(out, fg)
    # sisi yang terpotong oleh bingkai foto asal: letak sisi itu di luar skrin atau di belakang kertas
    e = np.asarray(mask) > 128
    cut = [s for s, v in dict(atas=e[:3].any(0), bawah=e[-3:].any(0), kiri=e[:, :3].any(1), kanan=e[:, -3:].any(1)).items() if v.mean() > 0.3]
    print(f"potongan {out.width}x{out.height}, kepastian {sure:.0%}" + (" (RENDAH: lihat hasilnya)" if sure < 0.93 else "") + (f", sisi rata: {', '.join(cut)}" if cut else ""))
    return out


def save(name, meta, d, manifest, cut):
    try:
        im = fetch(meta["url"])
    except Exception as e:
        sys.exit(f"{name}: tidak dapat dimuat turun ({str(e)[:100]}). Pilih gambar lain")
    d.mkdir(parents=True, exist_ok=True)
    for old in d.glob(f"{name}.*"):
        old.unlink()
    if cut:
        im = cutout(im)
    elif im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
    else:
        im = im.convert("RGB")
    im.thumbnail((2000, 2000))
    f = d / f"{name}.{'png' if im.mode == 'RGBA' else 'jpg'}"
    im.save(f, quality=92)
    manifest[name] = {**{k: meta[k] for k in ("url", "title", "by", "license", "page", "source")}, "cut": bool(cut), "file": f.name, "w": im.width, "h": im.height}
    print(f"{name}: {f.name} {im.width}x{im.height} | {meta['by']} | {meta['license']}")
    if min(im.size) < 500:
        print("  AMARAN: resolusi rendah, guna kecil sahaja")
    if meta["license"] == WEB:
        print("  AMARAN: hak cipta tidak diketahui. Kredit sumber dipaparkan, tetapi itu bukan kebenaran; utamakan sumber berlesen")


def main():
    if len(sys.argv) < 3 or not re.fullmatch(r"[a-z0-9][a-z0-9-]*", sys.argv[1]):
        sys.exit(__doc__)
    ap = argparse.ArgumentParser(usage=__doc__)
    ap.add_argument("slug"), ap.add_argument("cmd"), ap.add_argument("args", nargs="*")
    ap.add_argument("-n", type=int, default=24), ap.add_argument("--sumber", default=",".join(SOURCES))
    ap.add_argument("--potong", action="store_true"), ap.add_argument("--kredit"), ap.add_argument("--lesen")
    o = ap.parse_args()
    build = ROOT / "build" / o.slug
    build.mkdir(parents=True, exist_ok=True)
    d, mf = build / "aset", ROOT / "projects" / o.slug / "aset.json"
    manifest = json.loads(mf.read_text()) if mf.exists() else {}

    def write():
        mf.parent.mkdir(parents=True, exist_ok=True)
        mf.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")

    if o.cmd == "cari":
        q, names = " ".join(o.args), o.sumber.split(",")
        per = max(4, -(-o.n // max(1, len(names) - 2)))

        def run(s):
            try:
                return s, list(SOURCES[s](q, per))[:per], None
            except Exception as e:
                return s, [], str(e)[:90]
        with cf.ThreadPoolExecutor(7) as ex:
            res = list(ex.map(run, names))
        for s, c, e in res:
            print(f"  {s}: {e or len(c)}")
        sheet([c for _, cs, _ in res for c in cs][:48], build)
    elif o.cmd == "google":
        sheet(list(google(o.args[0]))[:48], build)
    elif o.cmd == "halaman":
        cs = []
        for u in o.args:
            try:
                cs += list(page(u))[:8]
            except Exception as e:
                print(f"  {u}: {str(e)[:90]}")
        sheet(cs, build)
    elif o.cmd == "ambil":
        what, name = o.args
        if not re.fullmatch(r"[a-z0-9-]+", name):
            sys.exit("nama aset: huruf kecil, nombor dan sengkang sahaja")
        if what.isdigit():
            meta = json.loads((build / "cari.json").read_text())[int(what) - 1]
        else:
            meta = cand(what, None, name, o.kredit or up.urlparse(what).netloc, o.lesen or WEB, what, "Web")
        save(name, meta, d, manifest, o.potong)
        write()
    elif o.cmd == "potong":
        save(o.args[0], manifest[o.args[0]], d, manifest, True)
        write()
    elif o.cmd == "pulih":
        for n, m in list(manifest.items()):
            if not (d / m["file"]).exists():
                save(n, m, d, manifest, m["cut"])
        print(f"{len(manifest)} aset sedia dalam {d}")
    else:
        sys.exit(__doc__)


main()
