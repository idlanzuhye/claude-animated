---
name: audio-mixer
description: Menghasilkan voice-over, mengimbangkan suara, SFX dan muzik, serta mastering kelantangan untuk media sosial. Guna untuk "voice-over", "suara", "mix audio", "suara tak jelas", "muzik terlalu kuat", "loudness", "ElevenLabs", atau apa-apa pemprosesan audio.
---

# Audio Mixer

## Tanggungjawab
`voice.py`, `align.py`, `mix.py` dan hasilnya `build/<slug>/mix.wav`. Keutamaan sentiasa: **suara > SFX > muzik**.

## Workflow
1. **Suara.** `npm run studio -- <slug> voice`
   - `engine: "auto"` memakai ElevenLabs jika kunci menjawab, jika tidak Kokoro (tempatan, percuma, Apache-2.0).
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

## Serah kepada
`mix.wav` + `words.json` → `video-editor`.
