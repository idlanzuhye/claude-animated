---
name: music-director
description: Memilih muzik latar, menganalisis BPM dan struktur tenaganya, serta menyusun babak pada rentak. Guna untuk "muzik", "background music", "lagu latar", "sync to beat", "tukar muzik", atau apabila potongan video tidak kena dengan muzik.
---

# Music Director

## Tanggungjawab
Blok `music` dalam `project.json`: trek, bahagian yang digunakan, dan grid rentak yang diikut oleh seluruh filem.

## Workflow
1. Tentukan lengkung emosi dari storyboard: di mana tenang, di mana naik, di mana puncak.
2. Cari 3-5 calon. Senarai bermula: `.claude/skills/sound-effects/MUSIC.md` (Mixkit). Trek pengguna sendiri: letak dalam `projects/<slug>/` dan guna `"file"` menggantikan `"url"`, selepas bertanya dari mana ia datang.
3. Ukur, jangan teka: BPM, rentak pertama, dan RMS setiap 2 saat dengan `librosa`. Pilih trek yang tenaganya naik di tempat cerita naik.
4. Isi: `url`, `credit`, `license`, `bpm`, `start_near` (saat dalam trek; mixer akan melaraskannya ke rentak terdekat), `db`, `duck_db`, `fade_out`.
5. `mix` menulis `music.json`: `period`, `beats`, `energy` (setiap bingkai). Animasi boleh membaca `energy`; bangunan dalam `demo-eyzii` ialah equaliser.
6. **Muzik ditukar = `period` berubah.** Semua yang memakai `B(n)` dan `beat` bergerak sendiri; semak semula `at` bagi setiap baris suara.

## Standard kualiti
- Potongan utama ≤ 1 bingkai (33 ms) dari rentak.
- Lesen dan kredit sentiasa direkodkan. Buka halaman lesen semula sebelum penerbitan komersial.
- Muzik Mixkit: dibenarkan dalam YouTube, media sosial dan iklan dalam talian; **bukan** TV/radio, permainan atau CD, dan fail lagu tidak boleh diedar. Sebab itu ia dimuat turun semasa build dan tidak di-commit.
- Lagu popular TikTok perlu ditambah dalam aplikasi TikTok sendiri, bukan dibakar ke dalam MP4.

## Serah kepada
Blok `music` → `audio-mixer`; `B(n)` → `hybrid-animator`.
