"""Susun suara dan syot pada grid 80 BPM. Menulis "lines", "shots" dan tetapan audio ke project.json."""
import json, math, pathlib, subprocess
H = pathlib.Path(__file__).parent; B = .75
L = """Betul ke Melayu ni lemah?|Lima ratus tahun dulu, seorang Portugis tulis:|“Siapa jadi tuan Melaka, tangannya di leher Venice.”|Venice. Antara kota terkaya di Eropah.|Jadi kalau kita lemah, kenapa Portugis belayar separuh dunia untuk rampas Melaka?|Bayangkan pelabuhan Melaka masa tu.|Pedagang Arab, Parsi, Gujarat, Jawa, Cina.|Lapan puluh empat bahasa, dalam satu pelabuhan.|Dan semua orang nak lalu Selat Melaka.|Sebab tu, tahun seribu lima ratus sebelas, Albuquerque datang.|Belasan kapal. Lebih seribu askar.|Dua puluh lima Julai, dia serang.|Sultan Mahmud sendiri turun, atas gajah perang.|Dan serangan pertama tu, gagal.|Portugis berundur ke kapal.|Tapi masalah Melaka bukan di laut saja.|Masalahnya dah ada di dalam.|Setahun sebelum tu, Sultan termakan fitnah.|Bendahara Tun Mutahir, dia hukum bunuh.|Menantu Sultan sendiri, Raja Kampar, berpihak pada Portugis.|Ada pedagang dalam kota yang bantu musuh.|Bulan Ogos, Portugis serang lagi.|Kali ni, Melaka jatuh.|Sultan Mahmud tinggalkan kotanya sendiri.|Tapi cerita tak habis di situ.|Sultan Mahmud tak menyerah.|Dari Bintan, dia terus serang Melaka, bertahun-tahun.|Lepas tu, anaknya bangunkan Johor.|Jadi, Melayu lemah?|Bangsa yang lemah takkan bina Melaka.|Tapi bangsa yang kuat pun boleh jatuh, bila berpecah dari dalam.|Yang aku cerita ni, baru permukaan.|Kalau kau nak tahu kisah penuh, semua ada dalam buku ni.|Seribu Lima Ratus Sebelas. Kejatuhan Empayar Melaka.|Tekan beg kuning sekarang.""".split("|")
# syot: baris, mula suara selepas potongan, jeda antara baris, ekor
S = [([1], .45, 0, .1), ([2, 3], .15, .1, .2), ([4], .05, 0, .1), ([5], .1, 0, .25), ([6, 7], .3, .12, .15), ([8], .1, 0, .15), ([9], .1, 0, .3),
     ([10, 11], .2, .15, .15), ([12, 13], .1, .1, .4), ([14, 15], .1, .15, .5), ([16, 17], .15, .15, .4), ([18, 19], .1, .15, .5), ([20], .15, 0, .2), ([21], .1, 0, .4),
     ([22, 23], .15, .25, 1.2), ([24], .5, 0, .9), ([], 0, 0, 4.2), ([25, 26], .5, .3, .3), ([27, 28], .1, .2, .4), ([29], .5, 0, .6), ([30, 31], .3, .3, .7), ([32, 33, 34], .3, .15, .5), ([35], .15, 0, 1.6)]
dur = lambda i: float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", H / f"vo/l{i:02}.ogg"]))
t, lines, shots = 0., [], []
for ids, lead, gap, tail in S:
    shots.append(round(t, 3)); u = t + lead
    for i in ids: lines.append({"id": f"l{i:02}", "at": round(u, 3), "text": L[i - 1]}); u += dur(i) + gap
    t = math.ceil((u - (gap if ids else 0) + tail - 1e-6) / (B / 2)) * B / 2
sec = math.ceil(t); p = json.loads((H / "project.json").read_text())
p.update(seconds=sec, lines=lines, shots=shots, title="Betul ke Melayu ni lemah?", cover_at=2.4)
p["voice"] = {"engine": "fail", "fail": {"folder": "projects/melaka-1511/vo", "note": "Shahrul, ElevenLabs eleven_v4, atempo 1.06, voice_id 3wAdeKitQJn7okqCfJjb"}}
p["music"].update(bpm=80, exact=True); p.pop("pronunciations", None)
(H / "project.json").write_text(json.dumps(p, ensure_ascii=False, indent=2) + "\n")
print(sec, [(i + 1, s) for i, s in enumerate(shots)])
