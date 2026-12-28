# Production Workflow

Dari satu mesej kepada MP4. Langkah 1-7 kreatif (Claude + skills), langkah 8-13 automatik (`studio/pipeline.mjs`).

| # | Langkah | Skill | Hasil | Lulus apabila |
|---|---|---|---|---|
| 1 | Terima idea | animation-director | `projects/<slug>/brief.md` | topik, penonton, platform, tempoh, CTA jelas |
| 2 | Konsep viral | viral-storytelling + animation-director | satu konsep | ada satu benda yang dibawa dari awal ke akhir |
| 3 | Skrip | viral-storytelling | `lines` dalam `project.json` | `voice align` lulus, kejelasan ≥ 85% setiap baris |
| 4 | Storyboard | storyboard-artist | `storyboard.md` | setiap babak pada nombor rentak |
| 5 | Watak dan visual | character-designer | modul watak | helaian pose dilihat |
| 6 | Animasi 2D dan 3D | hybrid-animator | `src/<slug>/` | `sheet` bersih, `typecheck` lulus |
| 7 | Motion graphics | hybrid-animator + skill motion | tipografi kinetik | teks habis dibaca sebelum kamera bergerak |
| 8 | Voice-over dan SFX | audio-mixer, sound-designer | `vo/`, `cues` | tiada pertindihan |
| 9 | Muzik dan mix | music-director, audio-mixer | `mix.wav` | -14 LUFS, cue ≤ 33 ms dari rentak |
| 10 | Sari kata | video-editor | `<Captions>` + `.srt` | dalam zon selamat |
| 10b | **Pratonton** | video-editor | `pegun/`, `draft.mp4` | dihantar dan **pengguna kata ok** |
| 11 | Render | video-editor | `final.mp4` | siap tanpa ralat |
| 12 | QA | video-editor | `QA.md` | 16/16 lulus **dan** `qa-sheet.jpg` dilihat |
| 13 | Muat turun | short-form-producer | `output/<slug>/` | fail dihantar dalam chat dan di-push |

Muzik dan suara dibuat **sebelum** animasi, kerana gambar mengikut rentak dan perkataan.

## Arahan
```bash
npm run studio -- <slug> new                  # projek baharu
npm run studio -- <slug> voice align mix      # audio dahulu
npm run aset -- <slug> cari "octopus"         # gambar berlesen (skill cari-aset)
npm run studio -- <slug> voice align timeline mix   # filem babak (/faktamenarik)
npm run peta -- <slug> ambil <nama> "<tempat>" 500  # peta 3D sebenar (studio/peta/README.md)
npm run rocketbox -- ambil <watak> <gerakan>  # manusia 3D
npm run studio -- <slug> sheet 0 1.5 4 9.3    # lihat saat-saat ini
npm run studio -- <slug> draft                # MP4 kecil untuk semak gerakan
npm run studio -- <slug> pegun 1 4 8 draft    # gambar pegun penuh + MP4 low-res untuk pengguna
npm run studio -- <slug> render qa deliver --lulus   # akhir, selepas pengguna kata ok
npm run studio -- <slug>                      # semuanya sehingga pratonton
```
`render` mengambil ~3.5 minit untuk 30 saat pada 4 teras; jalankan di latar.

## project.json
| Medan | Maksud |
|---|---|
| `composition` | id dalam `FILMS` (`src/Root.tsx`) |
| `voice.engine` | `auto` (= `kokoro`), `kokoro`, atau `elevenlabs` yang memerlukan `voice.izin` |
| `lines[]` | `id`, `at` (saat), `text`, `caption: false` jika tipografi kinetik memaparkannya |
| `pronunciations` | `{ "perkataan": "IPA" }` untuk membetulkan Kokoro |
| `music` | `url` atau `file`, `bpm`, `start_near`, `db`, `duck_db`, `fade_out`, `credit`, `license` |
| `cues[]` | `beat` atau `t`, `sfx` (kit CC0) atau `file` + `credit` + `license`, `db`, `align: "end"` untuk riser |
| `rocketbox[]` | watak dan gerakan Rocketbox yang dipakai filem, lihat `assets/rocketbox/README.md` |
| `cover_at` | saat untuk kulit video |

## Apabila gagal
| Gejala | Buat |
|---|---|
| `SUARA BERTINDIH` | pendekkan ayat atau gerakkan `at` |
| Kejelasan rendah | tukar perkataan, tambah `pronunciations` |
| QA: imej beku | tambah gerakan kecil; jangan ubah had |
| QA: suara tidak jelas | turunkan `music.db` atau `duck_db` 3 dB |
| Render terlalu lama | kurangkan bayang dan objek; semak dengan `draft` |
