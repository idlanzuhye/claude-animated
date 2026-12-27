# python3 papan.py <folder bingkai> <folder font> : susun bingkai jadi babak-*.jpg dan tulis storyboard.md
import base64, html, os, subprocess, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__)); FR, FT = sys.argv[1:3]
# nama | suara | gambar | kamera | keluar | bunyi | teks
S = [s.split("|") for s in """Keris|Betul ke Melayu ni lemah?|Keris jatuh dan terpacak, api dua pelita bergoyang|dipegang tangan, gegar bila terpacak|bilah jadi lengan|gong besar|MELAYU LEMAH?
Tangan di leher Venice|Lima ratus tahun dulu, seorang Portugis tulis: Siapa jadi tuan Melaka, tangannya di leher Venice.|Tangan patung gergasi turun mencengkam Venice|tolak masuk perlahan|jari terangkat, tingkap menyala|gendang rendah, riser|petikan IM Fell
Kota terkaya|Venice. Antara kota terkaya di Eropah.|Tingkap menyala, syiling berjatuhan, gondola lalu|undur|satu syiling jadi titik Lisbon|syiling, air|-
Separuh dunia|Jadi kalau kita lemah, kenapa Portugis belayar separuh dunia untuk rampas Melaka?|Kapal belayar atas peta mengelilingi Afrika|ikut kapal|titik Melaka jadi matahari|ombak, gendang|LISBON, MELAKA
Pelabuhan|Bayangkan pelabuhan Melaka masa tu. Pedagang Arab, Parsi, Gujarat, Jawa, Cina.|Pedagang berurus niaga, jong di belakang|berjalan antara orang|matahari kekal, nombor muncul|gong, riuh pasar|-
84 bahasa|Lapan puluh empat bahasa, dalam satu pelabuhan.|Nombor naik 1 ke 84, ucapan pelbagai tulisan|hampir diam|ucapan jadi laluan kapal|bisikan banyak bahasa, gong|84 BAHASA
Selat Melaka|Dan semua orang nak lalu Selat Melaka.|Laluan dagang bertemu di Melaka yang bercahaya|tolak masuk|laut peta jadi laut sebenar|angin, ombak|SELAT MELAKA
Armada|Sebab tu, tahun seribu lima ratus sebelas, Albuquerque datang. Belasan kapal. Ratusan meriam.|Kapal Portugis keluar dari gelap, makin besar|kapal datang ke kamera|layar menutup skrin|gendang perang, bass trailer|1511
Gajah perang|Dua puluh lima Julai, dia serang. Sultan Mahmud sendiri turun, atas gajah perang.|Sultan angkat keris atas gajah|rendah, naik ke wajah|debu menutup skrin|tapak gajah ikut rentak|-
Gagal|Dan serangan pertama tu, gagal. Portugis berundur ke kapal.|Kapal berundur, Sultan memerhati|undur bersama kapal|tolak ke keris Sultan|senyap, satu gong|GAGAL
Dalam bilah|Tapi masalah Melaka bukan di laut saja. Masalahnya dah ada di dalam.|Retak membara menjalar dalam bilah|makro, ikut retak|retak jadi celah pintu istana|besi berderik|-
Bisikan di istana|Setahun sebelum tu, Bendahara Tun Mutahir dihukum bunuh oleh Sultan sendiri.|Dua orang berbisik, tengkolok jatuh, pelita padam|tolak ke tengkolok|asap pelita jadi bayang|bisikan, pelita padam|-
Bertukar pihak|Menantu Sultan sendiri, Raja Kampar, berpihak pada Portugis.|Raja Kampar melangkah ke sebelah gelap, bayangnya tunduk dahulu|gerak sisi|gelap menutup skrin|kayu berlaga|SULTAN, RAJA KAMPAR
Surat|Ada pedagang dalam kota yang bantu musuh.|Surat bertukar tangan di atas pelita|tolak ke meterai|surat terbakar|kertas, api kecil|-
Melaka jatuh|Bulan Ogos, Portugis serang lagi. Kali ni, Melaka jatuh.|Keris patah dua, kota terbakar di belakang|gegar, kemudian diam|asap menipis|besi patah, senyap 1.3s, api|-
Sultan pergi|Sultan Mahmud tinggalkan kotanya sendiri.|Gajah berhenti. Sultan menoleh ke arah kota|diam, nafas sahaja|tolak ke wajah|api jauh, angin|-
Dia menoleh|(tiada suara)|Wajah Sultan rapat, api berkelip di mata|rapat, hampir diam|bara melintas muka|satu gong jauh|-
Bara|Tapi cerita tak habis di situ. Sultan Mahmud tak menyerah.|Satu bara masih hidup dalam gelap|tolak halus|bara terbang ke peta|api halus|-
Bintan dan Johor|Dari Bintan, dia terus serang Melaka, bertahun-tahun. Lepas tu, anaknya bangunkan Johor.|Bara bergerak ke Bintan, menyerang balik, Johor menyala|dari atas, ikut bara|cahaya mengecil, gelap|gendang bangkit semula|MELAKA, BINTAN, JOHOR
Soalan semula|Jadi, Melayu lemah?|Keris patah terbaring, soalan muncul semula|diam|dua bahagian terangkat|semua berhenti|MELAYU LEMAH?
Bercantum|Bangsa yang lemah takkan bina Melaka. Tapi bangsa yang kuat pun boleh jatuh, bila berpecah dari dalam.|Bara mencantumkan keris, kemudian sejuk jadi parut|keliling perlahan|keris rebah atas meja|gong penuh, muzik puncak|-
Buku|Yang aku cerita ni, baru permukaan. Kalau kau nak tahu kisah penuh, semua ada dalam buku ni. Seribu Lima Ratus Sebelas. Kejatuhan Empayar Melaka.|Buku atas meja, lilin, keris yang berparut|tolak ke kulit buku|buku naik sedikit|buku diletak, api lilin|-
Beg kuning|Tekan beg kuning sekarang.|Anak panah ke kiri bawah, beg kuning melantun|diam|pudar|klik, gong akhir|TEKAN BEG KUNING""".split("\n")]
assert len(S) == 23 and all(len(s) == 7 for s in S)
B = [("BABAK 1 · TUDUHAN", 0, 4), ("BABAK 2A · KEGEMILANGAN", 4, 10), ("BABAK 2B · KERETAKAN", 10, 17), ("BABAK 3 · JAWAPAN DAN BUKU", 17, 23)]
C = [2, 2, 2, 2]; N = ["1", "2a", "2b", "3"]
md = ["# Storyboard: Betul ke Melayu ni lemah? (sekitar 2:00)", "", "Rupa: latar 2D pudar macam filem lama, subjek 3D macam patung kayu, bintik filem halus. **Hanya api yang menyala**; beg kuning satu-satunya warna terang lain.", "",
 "Lukis semula: `sculpt.py` → `subjek.js` (esbuild) → `render.mjs` → `papan.py`. Bingkai ialah gambar pegun; belum ada animasi.", "", "**Font:** Chonburi (teks besar), IM Fell Double Pica Italic (petikan), Alegreya Sans ExtraBold (sari kata, belum dilukis).", "",
 "**Benda yang dibawa:** api (pelita 1 → retak 11 → pelita 12, 14 → kota 15-17 → bara 18-19 → keris 21 → lilin 22) dan keris (utuh, retak, patah, berparut).", "", "**Keganasan:** simbol sahaja. **Kamera:** seolah-olah dipegang tangan.", "", "**Masa:** belum disusun. `at` dalam `project.json` masih untuk suara Kokoro, 1:47 dan 21 syot; susun semula selepas suara Shahrul dijana.", ""]
F = lambda n, f: "@font-face{font-family:%s;src:url(data:font/woff2;base64,%s)}" % (n, base64.b64encode(open(f"{FT}/{f}", "rb").read()).decode())
fonts = F("C", "chonburi/files/chonburi-latin-400-normal.woff2") + F("A", "alegreya-sans/files/alegreya-sans-latin-500-normal.woff2"); tmp = tempfile.mkdtemp(); js = ""
for j, (n, a, b) in enumerate(B):
    c = C[j]; cells = ""; md += [f"## {n}", "", "| # | Suara | Gambar | Kamera | Keluar | Bunyi | Teks |", "|---|---|---|---|---|---|---|"]
    for i in range(a, b):
        t = S[i]; md.append(f"| {i+1} | {t[1]} | **{t[0]}.** {t[2]} | {t[3]} | {t[4]} | {t[5]} | {t[6]} |")
        im = base64.b64encode(open(f"{FR}/{i+1:02}.png", "rb").read()).decode(); cells += f"<div><img src='data:image/png;base64,{im}'><h2><b>{i+1}</b>{t[0]}</h2><p>{html.escape(t[1])}</p></div>"
    md.append(""); w = c * 380 + (c - 1) * 28 + 72
    open(f"{tmp}/{j}.html", "w").write(f"<meta charset=utf-8><style>{fonts}body{{margin:0;padding:36px;width:{w-72}px;background:#191310;color:#eadfc6;font-family:A}}h1{{font:400 {30 if c == 2 else 38}px C;margin:0 0 26px}}main{{display:grid;grid-template-columns:repeat({c},380px);gap:36px 28px}}img{{width:380px;display:block}}h2{{font:400 25px C;margin:14px 0 6px}}h2 b{{font-weight:400;color:#b98a5a;margin-right:12px}}p{{margin:0;font-size:23px;line-height:1.3;color:#cdbd9d}}</style><h1>{n}</h1><main>{cells}</main>")
    js += f"await go({j},{w},'{N[j]}');"
md += ["## Belum selesai", "- Baris Tun Mutahir (12) belum disemak dengan *Sulalatus Salatin* atau buku.", "- Kulit buku: penjuru kanan bawah ditampal kerana logo menutupnya dalam gambar asal.", "- Muzik, bunyi dan suara Shahrul belum dibuat.", ""]
open(f"{H}/../storyboard.md", "w").write("\n".join(md))
open(f"{tmp}/s.cjs", "w").write("const {chromium}=require('/opt/node_modules/playwright');".replace("/opt/node_modules/", "") + "(async()=>{const b=await chromium.launch();const go=async(j,w,n)=>{const p=await b.newPage({viewport:{width:w,height:900},deviceScaleFactor:1.6});await p.goto('file://" + tmp + "/'+j+'.html');await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'" + H + "/babak-'+n+'.jpg',type:'jpeg',quality:86,fullPage:true})};" + js + "await b.close()})()")
subprocess.run(["node", f"{tmp}/s.cjs"], check=True)
