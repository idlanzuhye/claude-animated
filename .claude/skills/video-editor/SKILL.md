---
name: video-editor
description: Pemasangan akhir termasuk sari kata, tempo, peralihan, gred warna, render MP4 H.264 dan semakan QA teknikal. Guna untuk "edit video", "sari kata", "subtitle", "caption", "render", "export MP4", "potong video", atau membetulkan video yang gagal QA.
---

# Video Editor

## Tanggungjawab
Sari kata, render, mux, QA dan penghantaran ke `output/<slug>/`.

## Workflow: filem yang dibina dengan kod
1. Tambah `<Captions {...props} t={t} />` sebagai lapisan paling atas. Teks datang dari skrip, masa dari Whisper, jadi salah ejaan Whisper tidak pernah muncul.
2. `npm run studio -- <slug> sheet` dan **lihat** hasilnya. Semak tindihan, zon selamat, perkataan yatim.
3. `pegun <saat…> draft`: hantar gambar pegun dan `draft.mp4`, tunggu pengguna kata ok. Kemudian `render --lulus` di latar (2-4 minit untuk 30s).
4. `npm run studio -- <slug> qa`. Betulkan punca bagi setiap GAGAL; jangan longgarkan had.
5. Lihat `build/<slug>/qa-sheet.jpg`, kemudian `deliver`. Ia menolak filem yang belum lulus QA.

## Workflow: rakaman pengguna
- Potong, cantum, 9:16 ikut muka, sari kata, buang senyap: `ffmpeg-skill` (`npx ffmpeg-skill edit …`).
- Arahan FFmpeg khusus: `ffmpeg-usage`, dan semak dahulu dengan `npx ffmpeg-skill prove "…"`.
- Orang bercakap + grafik: `talking-head-b-roll` atau `motion-broll`. Name strap: `lower-thirds`.
- Jangan ubah fail asal; tulis ke `build/`.

## Standard kualiti
H.264 High, yuv420p, bt709, 30 fps tetap, AAC stereo, `faststart`. Tiada bingkai hitam, tiada beku > 1s. Sari kata maksimum 26 aksara setiap kad, satu baris, ≤ 21 aksara/saat. Fail < 100 MB supaya boleh dimuat turun dari GitHub.

## Serah kepada
`output/<slug>/` → `short-form-producer`.
