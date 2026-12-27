---
name: comedystick
description: Buat video pendek menegak gaya kartun stickman komedi 2.5D (watak kepala besar garis tebal dalam dunia 3D, mitos lawan fakta, papan label, sari kata 1-2 perkataan). Guna apabila pengguna menaip /comedystick, atau minta "gaya stickman", "gaya kartun mitos", "macam video periuk api tu".
argument-hint: "[topik] [tempoh]"
---

# Comedystick

Topik: `$ARGUMENTS`. Jika kosong, tanya **satu** soalan sahaja: topik apa (tawarkan 3 idea mitos dan "kau pilihkan"). Selain itu terus buat sampai MP4; jangan minta kelulusan setiap peringkat.

Lalai: 1 mitos, 15-20 saat, 1080x1920, Bahasa Melayu pertuturan ("korang", "je", "tu"). Untuk beberapa mitos, ulang blok yang sama (≈15 saat setiap satu) dengan dunia berlainan dan hos yang sama.

Kod sedia ada dalam `src/comedystick/`. Contoh lengkap yang pernah dirender: `src/comedystick-contoh/ComedystickContoh.tsx` + `projects/comedystick-contoh/project.json`. **Baca contoh itu dahulu, kemudian tiru strukturnya.** Kajian gaya: `projects/rujukan-5-mitos/blueprint.md`.

## Langkah
1. `npm run doctor`; jika gagal, `npm run setup`.
2. **Fakta.** Cari dan sahkan sebelum menulis. Simpan pautan dalam `projects/<slug>/brief.md`. Jika mitos itu sebenarnya betul atau masih dipertikai, tukar sudut. Angka dalam label mesti datang daripada sumber.
3. **Skrip**, ≈2.5-3 patah perkataan sesaat:
   | Bahagian | Isi |
   |---|---|
   | 0-5s | Mitos, disebut seolah-olah benar: "Kalau korang [X], [akibat dramatik]." Tiada salam atau tajuk. |
   | 5-6s | Sangkal: "Itu tipu je!" |
   | 6-13s | Fakta dalam 2-3 ayat pendek, setiap satu ada bukti yang boleh dilukis |
   | akhir | Jenaka atau soalan yang membuat orang mahu komen |
4. `npm run studio -- <slug> new`, isi `lines` (salin blok `voice` dan `music` daripada contoh), kemudian `npm run studio -- <slug> voice align mix`. Betulkan `at` supaya jarak antara baris 0.05-0.3s.
5. **Syot.** Tukar setiap 1-3 saat. Tulis `src/<slug>/<Id>.tsx`, daftar dalam `FILMS` di `src/Root.tsx`. Semua masa daripada `when(words, "l3", "tipu")`, bukan nombor tetap.
6. `cues`: `t` pada saat label, hentaman dan pertukaran syot. SFX daripada `kit/`. Dalam gaya ini bunyi ikut gambar, bukan rentak muzik.
7. `npm run -s typecheck`, kemudian `sheet` dengan 12 masa (sekurang-kurangnya satu setiap syot). **Lihat** hasilnya, betulkan, ulang.
8. `npm run studio -- <slug> render qa deliver` di latar. Lihat `qa-sheet.jpg`.
9. Hantar MP4 dengan `SendUserFile`, kemudian commit dan push.

## Bahan
- `StickFilm`: `shots` + `labels`. Ia mengurus dissolve 4 bingkai, kamera menolak masuk, vignette, papan label dan sari kata.
- `Shot`: `at, cam, look, push (0.1-0.2), roll (±2-3), shake, bg, light, view`.
- `Stick`: `look` (`HOS` atau `KAWAN.kembang|tudung|atok|budak|doktor`), `p`, `h`, `pose`, `talk` untuk gerak bibir.
- `Pose`: mata `biasa separuh beliak pejam pusar gembira`; mulut `senyum sengih rata masam a i o m`; `brow` -1 risau hingga 1 marah; `turn`, `armL/armR [bahu, siku]`, `step` (berjalan), `sit`, `sweat`, `anger`, `soot`.
- Set: `Luar` (tukar warna untuk hutan, pantai, malam), `Bilik` (`kotak|papan|polos`), `Rongga` (dalam badan, paip, gua). `Letup` untuk letupan.
- `Flat` + `ink()`: lukis prop khusus untuk topik. Setiap video perlukan 2-4 prop sendiri; itulah yang membuatnya lucu.
- Helaian pose: komposisi `ComedystickHelaian`. Render selepas mengubah `stick.ts`.

## Peraturan gaya
- Bingkai pertama sudah aksi. Hos muncul dalam ≥ separuh syot.
- Satu prop utama, sebaiknya bermuka, dibawa dari awal hingga akhir.
- Susunan: lebar → dekat muka semasa reaksi → bukti → jenaka.
- Label 1-3 perkataan, satu pada satu masa, `y` 12-20. `stamp: true` hanya untuk MITOS atau FAKTA.
- Setiap dunia ada satu warna dominan. Jangan ulang set yang sama dua syot berturut-turut melainkan sudutnya jauh berbeza.
- Watak asli sahaja. Jangan tiru watak, topi, logo atau skrip pencipta video rujukan.

## Ukuran yang menjimatkan masa
- Bingkai menegak itu sempit: pada `fov` 42 dan jarak 6.5, hanya ≈2.8 unit lebar kelihatan. Dua watak: `x` ±0.66, kamera `z` ≈6.6. Satu watak penuh: `z` ≈5. Muka: `z` ≈2.8, `look.y` ≈1.45.
- Beri `mouth` pada setiap `pose` yang `talk`: itulah mulut antara perkataan. Tanpanya watak panik akan tersenyum.
- Tangan melebihi ≈130° terlindung di belakang kepala; guna 100-125° supaya kelihatan. Siku lebih 95° atau kurang -60° melukis tangan di hadapan badan.
- Prop di hadapan watak perlu `z` +0.1 atau lebih.
- `Flat` dilukis sekali sahaja; gerakkan dengan `p`, `r`, `k`. Untuk tukar muka prop, buat dua `Flat`/`key` berlainan.
- Suara Kokoro ialah suara sandaran. Jika ElevenLabs tersedia, tanya sebelum menggunakan kredit.
