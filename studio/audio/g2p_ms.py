"""Bahasa Melayu -> IPA (Kokoro vocabulary).

espeak-ng's Malay voice misreads common words ("muzik" -> "miuzek"), so this uses
spelling rules instead: Malay spelling is close to phonemic. The one real ambiguity
is the letter e (schwa in "terus", /e/ in "merah"); schwa is the default and TALING
lists the exceptions. Loan words and names go in LEXICON, or in a project's
"pronunciations" map.
"""
import re

LEXICON = {
    "cloud": "klˈaʊd", "iphone": "ˈaɪfon", "ai": "ˌeɪˈaɪ", "video": "vidˈio", "idea": "aɪdˈia",
    "eyzii": "ˈizi", "eyzi": "ˈizi", "studio": "stˈudio", "claude": "klˈɔd", "online": "ˈɔnlaɪn",
    "tiktok": "tˈɪktɔk", "ok": "ˌoʊkˈeɪ", "dua": "dˈuwa", "tiga": "tˈiɡa",
}
# words whose e is /e/, not schwa
TALING = set("telefon leher merah elok boleh oleh kereta teh meja lebar leka sen esok perang filem poster ember "
             "beca cerek dewan eja enak gelek heboh jejak kerek lele nenek pendek rendek tempe tengok video dimensi "
             "projek objek teknologi tema ekonomi media".split())
VOWELS = "aeiouəɔɛ"
DIGRAPHS = [("ngg", "ŋɡ"), ("ng", "ŋ"), ("ny", "ɲ"), ("sy", "ʃ"), ("kh", "x"), ("gh", "ɡ")]
SINGLE = {"c": "ʧ", "j": "ʤ", "y": "j", "g": "ɡ", "r": "ɾ", "q": "k", "x": "ks", "v": "v"}


def word(w, extra=None):
    k = w.lower()
    lex = {**LEXICON, **{a.lower(): b for a, b in (extra or {}).items()}}
    if k in lex:
        return lex[k]
    out, i = [], 0
    while i < len(k):
        for a, b in DIGRAPHS:
            if k.startswith(a, i):
                out += list(b); i += len(a); break
        else:
            c = k[i]
            if k.startswith(("ai", "au"), i) and i + 2 == len(k):  # open final diphthong: pandai, kau
                out.append("aɪ" if k[i + 1] == "i" else "aʊ"); i += 2; continue
            if c == "e":
                out.append("e" if k in TALING else "ə")
            elif c.isalpha():
                out.append(SINGLE.get(c, c))
            i += 1
    # stress: penultimate vowel, or the last one if the penultimate is schwa
    v = [j for j, s in enumerate(out) if s[0] in VOWELS]
    if v:
        s = v[-1] if len(v) == 1 or out[v[-2]] == "ə" else v[-2]
        out.insert(s, "ˈ")
    return "".join(out)


def phonemes(text, extra=None):
    parts = re.findall(r"[^\W\d_]+|[.,!?;:—…]|\d+", text)
    bad = [p for p in parts if p.isdigit()]
    if bad:
        raise ValueError(f"tulis nombor sebagai perkataan: {bad}")
    out = ""
    for p in parts:
        out += p if not p[0].isalpha() else (" " if out else "") + word(p, extra)
    return out


if __name__ == "__main__":
    import sys
    print(phonemes(" ".join(sys.argv[1:])))
