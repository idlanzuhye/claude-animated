---
name: faktamenarik
description: Buat video pendek 9:16 "fakta menarik" siap MP4 dalam gaya kolaj editorial kertas koyak (tajuk tebal hitam/merah tua/emas, foto dipotong tepi putih, sari kata berkotak, suara dan bunyi). Guna apabila pengguna taip /faktamenarik, "video fakta menarik", "fakta pelik pasal…", atau minta gaya video yang sama seperti fakta-kurita.
---

# /faktamenarik <topik>

Satu mesej masuk, satu MP4 keluar. Pengguna hanya ada iPhone: jangan minta kelulusan di tengah jalan. Tiada topik? Pilih sendiri satu fakta yang mengejutkan dan terus buat. Jika pengguna beri skrip penuh, guna ayatnya.

Contoh siap: `projects/fakta-kurita/project.json`. Contoh setiap susun atur: `projects/galeri-fakta/project.json`, rupanya dalam `galeri.jpg` di folder ini. **Baca kedua-dua fail dan lihat galeri sebelum menulis `scenes`.**

## Tetapan biasa (pilihan pengguna)
- `"tema": "arang"`. Projek contoh memakai `"asal"`: tukar apabila menyalin. Pengguna sebut warna lain (`/faktamenarik neon <topik>`)? Guna itu.
- Campurkan gubahan A, B, C dan D dalam setiap video; lihat `gubahan.jpg`. Mula dengan A atau B.
- Suara ElevenLabs Bahasa Melayu yang ceria dan bertenaga. Tanpa muzik: tambah `"tiada": true` dalam `music` (medan lain kekal) dan `"tail": 0.5`. Tanpa SFX: `"sfx": {"jenis": []}`. `"watermark": "@elanzuhye"`. Contoh: `projects/fakta-ryan-bakery/project.json`.

| Tema | Rupa | Sesuai |
|---|---|---|
| `arang` | hitam, merah tua, emas lembut | biasa |
| `asal` | navy, merah, kuning | semua |
| `rimba` | hijau tua, terracotta, mustard | alam, makanan, sejarah |
| `neon` | ungu, magenta, lime | hiburan, teknologi |
| `kobalt` | biru, oren, kuning | ceria |

Nama warna dalam `project.json` kekal `navy/red/yellow/cream/stone` dalam semua tema; tema menukar rupanya.

| Gubahan | Cara |
|---|---|
| A Asal | `title` atas, subjek tengah, `kertas.y` 1330 |
| B Timbul | `"tajukBelakang": true`, 2 baris tajuk (baris 2 `max` 300), `cutout` w ~1000 y ~1010. Subjek menindih paling banyak satu pertiga bawah tajuk; tajuk mesti masih boleh dibaca |
| C Senget | `kertas: {"c": "red", "y": 960, "rot": -17}`, `cutout` w ≤ 800 y ~985 supaya garis serong nampak di kedua-dua sisi |
| D Foto atas | `panorama: {"src", "y": 830}`, `titleY` 930, `capY` 1330, tanpa subjek |

## Langkah
1. **Sedia.** `npm run doctor`; jika gagal, `npm run setup`. Slug: `fakta-<topik>`.
2. **Fakta.** `WebSearch`. Setiap nombor dan dakwaan perlu 2 sumber boleh dipercayai; yang bercanggah dibuang atau disebut "lebih kurang". Simpan ayat + url dalam `projects/<slug>/sumber.md`. Jangan sekali-kali reka nombor, petikan atau dokumen.
3. **Skrip.** 8-12 baris, 80-110 perkataan, 35-50 saat. Bahasa Melayu pertuturan, ayat ≤ 13 perkataan, satu idea satu baris.
   - Baris 1: fakta paling pelik terus, dalam 3 saat. Bukan "Tahukah anda".
   - Tengah: apa → kenapa → lebih pelik lagi. Baris akhir: soalan yang senang dijawab dalam komen.
   - Nombor ditulis sebagai perkataan (`lima ratus juta`), kerana suara membacanya.
4. **Gambar.** Ikut skill `cari-aset`. Sasaran 5-8 aset: 3-4 potongan subjek (`--potong`), 1-2 foto penuh, 1 latar. Lihat setiap potongan sebelum guna.
5. **Babak.** Salin `project.json` contoh, tukar `lines` dan `scenes`. Satu baris = satu babak (2-4.5 saat); gabung dua baris pendek dengan `"lines": ["l3","l4"]`. Jangan isi `at` atau `seconds`: dikira sendiri daripada suara.
6. `npm run studio -- <slug> voice align timeline mix`. Kejelasan mesti ≥ 85% setiap baris; jika tidak, tukar perkataan atau tambah `pronunciations`.
7. `npm run studio -- <slug> sheet <saat hampir hujung setiap babak>` dan lihat `build/<slug>/sheet.jpg`. Betulkan pertindihan dan ruang kosong. Semak juga saat 0: tajuk dan subjek mesti sudah ada.
8. `npm run studio -- <slug> pegun draft`, hantar gambar pegun dan `draft.mp4`, tunggu pengguna kata ok. Kemudian `render qa deliver --lulus` di latar (~3 minit). Lihat `qa-sheet.jpg`.
9. `SendUserFile` MP4, sertakan kapsyen + hashtag (`short-form-producer`), sumber fakta, dan nyatakan jika ada gambar tanpa lesen. Commit dan push `projects/<slug>` dan `output/<slug>`.

## Bahasa visual (diukur daripada video rujukan)
| Unsur | Nilai |
|---|---|
| Warna | ikut `tema`; nilai dalam `TEMA` di `src/fakta/paper.tsx` |
| Fon | Montserrat 900, HURUF BESAR, setiap baris tajuk mengisi lebar |
| Tajuk | perkataan naik dari bawah garis, selang 0.13 s; kata kunci zum 2.4x → 1x |
| Potongan | babak setiap 2-5 s; kertas koyak masuk 0.5 s dari arah yang bergilir |
| Sari kata | 2 baris berkotak navy, perkataan disebut berwarna kuning |
| Foto | potongan tepi putih, atau bingkai putih senget 2-4° |
| Audio | -14 LUFS, suara sahaja |

Peraturan: jangan ulang `bg` yang sama dua babak berturut-turut; jangan ulang jenis item utama dua babak berturut-turut; tajuk 2-6 perkataan, bukan salinan ayat; satu babak puncak dengan nombor besar.

## Medan babak
`lines`, `bg` (navy/red/yellow/cream/stone), `enter` (up/down/left/right/double/cut), `title[]`, `items[]`, dan pilihan:
- `latar: {src, pos, opacity}`: foto halftone di belakang (sesuai pada navy dan red)
- `panorama: {src, y, sisi: "atas"|"bawah"}`: foto penuh warna dengan tepi koyak
- `kertas: {c, y, rot}`: kertas koyak di bawah; `rot` menyengetkannya. `y` 1330 menutup kaki subjek, 1690 hiasan sahaja
- `nota`: nota kecil, cth. "Ilustrasi sahaja". Wajib jika graf atau gambar boleh disalah faham
- `titleY`, `capY`

Peringkat projek: `"watermark": "@nama"` = nama kecil di penjuru kanan atas setiap babak. `"sfx": {"jenis": ["enter"], "db": -9, "jarak": 7}` = bunyi minimum (jenis yang dibenarkan, lebih perlahan, jarak minimum saat). `{"jenis": []}` = tiada SFX. `"tiada": true` dalam `music` = tiada muzik; tetapkan juga `"tail": 0.5` supaya hujungnya tidak senyap. Tukar bunyi sahaja tanpa render semula: `timeline mix mux qa deliver`.

**Tajuk:** `{"text": "ADA *TIGA* JANTUNG", "on": "tiga", "max": 300}`. `*kata*` = warna aksen + zum, `[kata]` = penyerlah kuning, `~kata~` = kecil. Setiap baris dikecilkan sendiri supaya muat.

**`on`** = saat selepas babak bermula, **atau perkataan yang disebut** (`"kuprum"`, `"jantung#2"` untuk sebutan kedua). Utamakan perkataan. Perkataan mesti ada dalam baris babak itu.

| `type` | Guna untuk | Medan utama |
|---|---|---|
| `cutout` | subjek | `src x y w from`(bawah/atas/kiri/kanan) `rot sway swim:[x,y] flip bw back label` |
| `photo` | foto berbingkai atau timbunan | `src w h label pos zoom`(0 = diam, untuk tangkap layar) atau `list:[{src,label,on}]` |
| `grid` | 2-9 kad | `cols ch list:[{src\|ikon\|text, label, bg, on, fit, bw}]` |
| `big` | nombor atau simbol gergasi | `text size c`, atau `text:"#", count:[0,500], dur` |
| `ikon` | jantung, titis, bintang, kilat, api | `ikon c w pulse stop:{on}` |
| `panel` | banding dua benda | `y rowH size list:[{head,bg,on,rows:[{text,on}]}]` |
| `dots` | nisbah, "7 daripada 10" | `n cols r hi:{n,on,c}`, `arc:true` separuh bulatan |
| `scale` | neraca | `left right tilt` (+ = kanan berat) |
| `strips` | senarai, sebab, langkah | `y gap list:[{text,on}]` |
| `quote` | petikan **sebenar** sumber | `head rows:["teks *diserlah*"]` |
| `calendar` | masa berlalu | `pages:["JAN","DIS"] dur` |
| `mark` | conteng merah | `shape`: bulat/garis/coret/silang/anak-panah, `x y w h stroke` |
| `echo` `type` `tag` `paper` | kata berulang, menaip, label, kertas | `text`, … |

`x`,`y` ialah titik tengah pada kanvas 1080x1920 (`tag`: penjuru kiri atas; `panel`: `y` atas). Tajuk mengambil y 165-620, sari kata 1385-1530, kredit 1580. Letak subjek antara 640 dan 1370. Teks penting kekal dalam x 60-1020.

Kredit gambar, SFX dan masa setiap bunyi dijana sendiri. `"senyap": true` memadam bunyi satu item.

## Suara
Lalai: ElevenLabs, **tetapi beri anggaran kredit dan tunggu izin pengguna sebelum menjana** (`CLAUDE.md`). Jika tiada sambungan atau kredit, guna Kokoro `em_alex` (percuma; sedikit loghat) dan beritahu pengguna. Jana setiap baris dengan alat ElevenLabs MCP (voice_id daripada `creative_list_voices` sahaja), muat turun, kemudian isi `"file": "build/<slug>/vo-luar/l1.mp3"` pada setiap baris. Rakaman pengguna sendiri: cara yang sama. Masa seluruh video mengikut suara baharu.

## Batas
- Tokoh sebenar: foto sebenar dengan konteks jujur sahaja. Jangan ubah wajah, letak mereka di tempat yang mereka tidak hadir, atau reka kata-kata mereka. Tandakan "Foto arkib".
- Topik perubatan, agama, politik atau berita semasa: sebut sumber dalam `nota`, dan bezakan fakta daripada pendapat.
- Jangan salin skrip atau klip kreator lain. Yang diambil hanyalah gaya.
