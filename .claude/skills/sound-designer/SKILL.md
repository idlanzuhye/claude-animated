---
name: sound-designer
description: Merancang dan meletakkan kesan bunyi (SFX) yang selari dengan animasi, daripada pustaka CC0. Guna untuk "sound design", "SFX", "kesan bunyi", "tambah bunyi", atau apabila video terasa kosong atau bunyinya tidak kena dengan gerakan.
---

# Sound Designer

## Tanggungjawab
Senarai `cues` dalam `project.json`. Tahap akhir dan mastering ialah tugas `audio-mixer`; lagu ialah tugas `music-director`.

## Workflow
1. Senaraikan setiap peristiwa visual dari storyboard: kemunculan, potongan, hentaman, gerakan besar kamera, klik.
2. Pilih yang penting sahaja. 30 saat biasanya 10-16 cue. Jika semuanya berbunyi, tiada yang terasa.
3. Pilih fail dari `.claude/skills/sound-effects/sfx/` (senarai, tempoh dan lesen dalam `manifest.json`):

| Peristiwa | Kategori | Tahap awal |
|---|---|---|
| Kamera/objek melintas, peralihan | `whoosh` | -7 hingga -4 dB |
| Kemunculan | `pop` | -8 hingga -6 |
| Hentaman, pendedahan | `impact` | -8 hingga -6 |
| Menuju puncak | `riser` + `"align": "end"` | -14 |
| UI | `click`, `tick` | -8 |

4. Tulis cue: `{ "beat": 16, "sfx": "kit/whoosh.ogg", "db": -4 }`. Guna `beat` untuk apa-apa yang dikunci pada muzik, `t` untuk selebihnya.
5. `npm run studio -- <slug> mix`, kemudian baca "jarak cue ke rentak".

## Standard kualiti
- Cue visual dan bunyi pada bingkai yang sama (≤ 1 bingkai).
- `"sfx"`: fail kit CC0 dalam manifest. `"file"`: bunyi ElevenLabs atau rakaman, wajib ada `credit` dan `license` (cara: skill `audio-mixer`).
- Jangan sintesis "bip" dalam kod. Perlu bunyi baharu? Ikut bahagian "Find more sounds" dalam skill `sound-effects` dan rekodkan lesennya.
- Claude tidak boleh mendengar. Laporkan ukuran, dan beri pengguna 3-5 saat tertentu untuk disemak dengan fon telinga. Jangan kata "bunyinya sedap".

## Serah kepada
`cues` → `audio-mixer`.
