# Eyzii AI Animation Studio

Studio animasi yang dikendalikan melalui chat dari iPhone. Pengguna tiada komputer: jangan minta mereka menjalankan arahan, membuka terminal atau menyunting fail. Jawab dalam Bahasa Melayu melainkan mereka menulis dalam bahasa lain.

@SKILL_ROUTER.md

## Setiap sesi
1. Container bermula kosong. Jalankan `npm run doctor`; jika gagal, `npm run setup` (~1 minit).
2. Ikut `PRODUCTION_WORKFLOW.md` untuk video baharu.
3. Hantar MP4 dalam chat dengan `SendUserFile`, kemudian commit dan push `projects/`, `src/` dan `output/`. Apa-apa yang tidak di-push akan hilang.

## Peraturan
- Jangan kata sesuatu siap, dipasang atau bagus sebelum mengujinya. Claude tidak boleh mendengar: laporkan ukuran audio, bukan pendapat.
- **ElevenLabs: jangan jana apa-apa (suara, muzik, SFX) tanpa izin pengguna untuk video itu.** Beri anggaran kredit, tunggu "ok". Izin untuk satu video atau satu jenis bunyi tidak meliputi yang lain, dan menjana semula perlu izin baharu. `estimate_only` dibenarkan.
- **Sebelum render sebenar: hantar gambar pegun dan video low-res (`pegun draft`), kemudian tunggu pengguna kata ok.** Ini untuk semua video. `--lulus` hanya selepas jawapan itu.
- Tanya dahulu sebelum memuat turun model melebihi 200 MB, menggunakan perkhidmatan berbayar, atau menerbitkan apa-apa bagi pihak pengguna.
- Repo ini awam. Jangan commit kunci, fail Mixkit, rakaman peribadi, atau kod tanpa lesen (`.gitignore` sudah menghalang yang diketahui).
- Skill pihak ketiga (ada `.vendored.json`) tidak disunting terus. Tukar commit dalam `vendor/sources.json` selepas audit, kemudian `python3 vendor/sync.py`.
