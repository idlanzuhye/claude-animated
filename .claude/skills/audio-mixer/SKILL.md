---
name: audio-mixer
description: Menghasilkan voice-over, mengimbangkan suara, SFX dan muzik, serta mastering kelantangan untuk media sosial. Guna untuk "voice-over", "suara", "mix audio", "suara tak jelas", "muzik terlalu kuat", "loudness", "ElevenLabs", atau apa-apa pemprosesan audio.
---

# Audio Mixer

## Tanggungjawab
`voice.py`, `align.py`, `mix.py` dan hasilnya `build/<slug>/mix.wav`. Keutamaan sentiasa: **suara > SFX > muzik**.

## Workflow
1. **Suara.** `npm run studio -- <slug> voice`
   - `engine: "auto"` = Kokoro (tempatan, percuma, Apache-2.0). `"elevenlabs"` hanya selepas pengguna bersetuju, dan jawapannya dicatat dalam `voice.izin`.
   - Kokoro tiada suara Melayu asli. Kita beri fonem BM melalui `g2p_ms.py`, jadi ia jelas tetapi berloghat. Untuk kerja komersial, cadangkan ElevenLabs.
   - Sebutan salah: tambah `"pronunciations": { "perkataan": "IPA" }` dalam projek.
2. **Kejelasan.** `align` membandingkan Whisper dengan skrip dan menulis masa setiap perkataan.
3. **Mix.** `mix` membuat EQ dan pemampatan suara, ducking muzik `duck_db` semasa bercakap, dan master ke -14 LUFS.
4. Fail audio sedia ada (bersihkan hingar, potong, tukar format): `ffmpeg-skill`; resipi mentah: `ffmpeg-usage`.

## Standard kualiti
| Perkara | Sasaran |
|---|---|
| Kelantangan | -14 LUFS ± 1 |
| True peak | ≤ -1 dBFS selepas AAC |
| Suara berbanding muzik | ≥ +6 dB |
| Whisper pada **MP4 akhir** | ≥ 80% padanan skrip |
| Baris suara | tiada pertindihan |

## Kunci API
Jangan sekali-kali minta pengguna menampal kunci dalam chat, menulisnya ke fail, atau mencetaknya. Dalam cloud guna `request_credential` untuk `api.elevenlabs.io` (header `xi-api-key`); proxy menyuntiknya. Jangan klon suara orang tanpa kebenaran mereka.

## ElevenLabs melalui sambungan (MCP)
Suara, muzik (`eleven_music_v2_5`) dan SFX (`eleven_text_to_sound_v3`) dijana dengan alat ElevenLabs dalam sesi, tanpa kunci. **Jangan jana tanpa izin pengguna untuk video itu.** Kredit pengguna terhad:
- `estimate_only: true` dahulu, beritahu kosnya dan tunggu jawapan (28 Dis 2026: SFX 25 kredit, muzik 30s 750 kredit). `generations_count: 1`. Jangan ulang panggilan untuk "retry".
- Simpan fail dalam `projects/<slug>/audio/` dan commit, supaya tidak perlu dijana semula.
- Suara: `"file"` pada setiap `lines[]`. Muzik: `"file"` menggantikan `"url"`. SFX: `{ "t": 3.6, "file": "projects/<slug>/audio/x.mp3", "credit": "ElevenLabs", "license": "<pelan akaun>", "db": -7 }`.

## Serah kepada
`mix.wav` + `words.json` → `video-editor`.
