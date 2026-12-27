# Blueprint: "5 mitos" kartun 2.5D

Hasil kaji video TikTok rujukan pengguna (89.1s, 576x1024, 30fps). Ambil **struktur dan teknik** sahaja: watak, nama, skrip dan lukisan asal milik penciptanya.
Tanda (≈) = anggaran; selainnya diukur daripada fail.

## Struktur
| Blok | Masa | Tempoh | Dunia | Sangkalan |
|---|---|---|---|---|
| 1 Periuk api | 0-14.5 | 14.5s | hutan, hijau + oker | letupan BOOM, cop MITOS |
| 2 Pasir jerlus | 14.5-28.1 | 13.6s | pantai, kuning + ungu | keratan rentas, pembaris kedalaman, papan PINGGANG |
| 3 Cukur rambut | 28.1-46.7 | 18.6s | kedai gunting, kemudian bilik kuliah 1928 | carta bar "= SAMA!" |
| 4 Duduk dekat TV | 46.7-68.7 | 22.0s | rumah retro, klinik mata, bilik neon | nama badan pakar, punchline |
| 5 Darah manis | 68.7-89.1 | 20.4s | beranda malam, kemudian permukaan kulit (makro) | maskot kuman, papan KULIT + KUMAN |

Corak setiap blok: **nyatakan mitos seolah-olah benar → lakonkan → sangkal → bukti visual → jenaka**.
Tiada intro, salam atau tajuk. Bingkai pertama sudah aksi (kaki hampir memijak periuk api). Tamat dengan soalan kepada penonton, tanpa CTA.

## Rentak
- ≈38 syot, purata ≈2.3s. Syot terpendek ≈1s (reaksi), terpanjang ≈5s.
- ≈270 patah perkataan = ≈180 patah/minit.
- Tukar syot dengan *dissolve* sangat pendek, 3-4 bingkai (≈0.1s), bukan potongan keras.
- Susunan lazim: lebar → sederhana → dekat muka semasa sangkalan atau jenaka.

## Visual
- Watak: potongan kertas 2D. Kepala bulat besar (≈1/3 tinggi), badan bujur, lengan dan kaki garisan, garis luar hitam sangat tebal. Tiada jari.
- Dunia: 3D sebenar dengan permukaan 2D. Bukti: perspektif lantai/siling berubah dengan kamera, watak leper melontar bayang ke tanah, letupan terpotong lurus di aras tanah.
- Kamera: hampir sentiasa menolak masuk perlahan, condong 1-3 darjah (≈), sudut rendah.
- Gred: vignette kuat, satu palet dominan bagi setiap dunia.
- Label: papan bersudut bulat, condong, *pop* dengan lebihan (overshoot). Satu hingga tiga perkataan.
- Ekspresi: 5 mata (biasa, separuh tutup, terbeliak, pejam, pusaran), kening berasingan, titis peluh, garis marah. Mulut bertukar ikut suara.
- Sari kata: 1-2 perkataan, huruf kecil, putih, tulisan tangan, tengah, ≈70% dari atas.

## Audio (diukur)
- -19.8 LUFS, puncak -7.8 dBTP, julat 2.2 LU (sangat rata).
- Tiada senyap melebihi 0.15s di bawah -35 dB: ada bunyi latar berterusan.
- Hentaman bunyi pada 2.35s (KLIK) dan 9.52s (BOOM) jatuh serentak dengan gambar.

## Apa yang kita perbaiki
1. Sari kata lebih besar, dan jangan bertindih dengan label (asal bertindih pada KLIK! dan BOOM!).
2. Kelantangan ≈-14 LUFS; asal ≈6 dB lebih perlahan.
3. Semak setiap fakta dan simpan sumber sebelum skrip dikunci.

## Resipi dalam studio ini
- Remotion + Three.js: watak dilukis pada canvas → tekstur satah (`alphaTest`, `castShadow`), seperti `src/demo-eyzii/eyzi.ts`.
- Satu rig watak dengan parameter: `mata, kening, mulut, lengan, kaki, peluh, jelaga`; watak sampingan = rig sama, tukar rambut/baju/warna.
- Satu set = lantai + 2-3 dinding/lapisan + 4-8 prop. Guna semula set untuk 3-5 sudut kamera.
- Mulut dan sari kata dipacu masa perkataan daripada `align.py`.
- Mula dengan 1 mitos (≈15s), 1 set, 1 watak; sahkan gaya; kemudian tambah blok.

## Templat skrip satu mitos (≈15s, ≈45 patah perkataan)
1. (0-4s) "Kalau korang [buat X], [akibat dramatik]."
2. (4-6s) Reaksi/amaran pendek.
3. (6-10s) "Sebenarnya, [fakta]." + bukti visual
4. (10-13s) Label MITOS + sebab satu ayat.
5. (13-15s) Jenaka, terus ke mitos seterusnya.
