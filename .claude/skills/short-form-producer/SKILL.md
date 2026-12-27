---
name: short-form-producer
description: Pakej penerbitan untuk TikTok, Instagram Reels dan YouTube Shorts termasuk semakan platform, kulit, kapsyen, hashtag, versi A/B dan cara simpan ke iPhone. Guna untuk "siapkan untuk TikTok", "caption posting", "hashtag", "cover", "versi pendek", "macam mana nak muat turun", atau langkah akhir setiap video.
---

# Short Form Producer

## Tanggungjawab
Semua yang diperlukan supaya video boleh diterbitkan dari iPhone dalam satu minit.

## Workflow
1. **Tonton sebagai orang asing.** 3 saat pertama tanpa bunyi: faham atau tidak? Jika tidak, pulangkan kepada `animation-director` dengan saat dan sebabnya.
2. **Semakan platform.** `npx ffmpeg-skill check output/<slug>/<slug>.mp4 --platform tiktok` (atau `reels`, `youtube`).
3. **Kulit.** Tetapkan `"cover_at"` dalam projek: bingkai dengan subjek dan nama yang jelas, muat dalam potongan 3:4 di tengah.
4. **Teks siaran**, ditulis ke `output/<slug>/POST.md`:
   - kapsyen: baris pertama ialah hook kedua, bukan ulangan skrip; ≤ 150 aksara sebelum "lagi";
   - 3-5 hashtag khusus; elakkan #fyp semata-mata;
   - satu CTA, satu soalan untuk komen;
   - kredit audio dari `CREDITS.md` jika perlu.
5. **Varian** jika diminta: hook lain (tukar `lines` 1-2 dan babak pertama), atau 15 saat. Projek baharu, bukan potongan rawak.
6. **Hantar.** Beri fail terus dalam chat (`SendUserFile`), dan commit `output/`.

## Simpan ke iPhone
- Dalam chat Claude: buka fail → Kongsi → **Save Video**.
- Dari GitHub: buka `output/<slug>/<slug>.mp4` dalam Safari → **View raw** / Download → aplikasi Files → Kongsi → **Save Video**.

## Standard kualiti
- Label kandungan AI dihidupkan jika platform memerlukannya.
- Jangan terbitkan bagi pihak pengguna tanpa kelulusan jelas mereka untuk siaran itu.
- Jangan janji tontonan atau "viral".
