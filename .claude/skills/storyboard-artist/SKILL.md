---
name: storyboard-artist
description: Menukar skrip kepada storyboard dan senarai syot dengan masa, komposisi, kamera, peralihan dan bunyi. Guna untuk "storyboard", "shot list", "pecahkan babak", "scene breakdown", atau sebelum mana-mana animasi lebih daripada satu babak dibina.
---

# Storyboard Artist

## Tanggungjawab
`projects/<slug>/storyboard.md`: dokumen yang cukup jelas untuk dianimasikan tanpa meneka.

## Workflow
1. Baca `lines` dan, jika sudah ada, `build/<slug>/words.json` (masa sebenar setiap perkataan) serta `music.json` (`period` = panjang satu rentak).
2. Letakkan sempadan babak **pada nombor rentak**, bukan saat bulat. Pada 104 BPM satu rentak = 0.577s, jadi 8 rentak = 4.6s.
3. Isi jadual:

| Rentak | Saat | Suara | Gambar (subjek + aksi) | Kamera | Peralihan keluar | Bunyi | Teks |
|---|---|---|---|---|---|---|---|

4. Untuk setiap babak, lakar komposisi 9:16 dengan ayat: apa di sepertiga atas, tengah dan bawah.
5. Semak kesinambungan: ke mana mata melihat pada bingkai akhir babak A? Subjek babak B mesti bermula di situ.

## Standard kualiti
- **Zon selamat 1080x1920:** jauhkan teks dan muka daripada 160px atas, 380px bawah dan 120px kanan. Sari kata pada `bottom: 430`.
- Satu syot satu idea. Syot 1-5 saat, dengan panjang yang berbeza-beza.
- Gerakan kamera ada sebab: tolak masuk = penting, undur = pendedahan, ikut = perjalanan, orbit = wira.
- Teks pada skrin kekal sekurang-kurangnya 0.3s setiap perkataan + 0.5s.
- Lajur "Gambar" menamakan benda yang boleh dilukis. "Suasana dinamik" bukan gambar.

## Serah kepada
`storyboard.md` → `character-designer`, `hybrid-animator`, `sound-designer`.
