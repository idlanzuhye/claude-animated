# Installation Report

Tarikh: 27 Disember 2026. Persekitaran: cloud Linux, 4 teras CPU, 15 GB RAM, **tiada GPU**. Setiap status di bawah datang daripada ujian yang dijalankan; ulang dengan `bash studio/scripts/test-integrations.sh`.

## 10 repositori
| # | Repo (commit) | Lesen | Status | Bukti |
|---|---|---|---|---|
| 1 | OpenAEC Three.js (`6c190f0`) | MIT | **Dipasang**: 8 aktif, 16 rujukan | 28 import dalam skill aktif wujud dalam three r188 |
| 2 | iart-ai/motion-skills (`eaa7341`) | MIT | **Dipasang**: 10 | `lower-thirds` merender WebM alfa 1920x1080 |
| 3 | Barty-Bart/motion-graphics (`3d83d98`) | MIT, SFX CC0 | **Dipasang**: 5 aktif, 1 rujukan | `sound_pass.py` menghasilkan mix -16.5 LUFS; SFX-nya digunakan dalam demo |
| 4 | mattypark/Motion-graphics-skill (`5db5896`) | **tiada** | **Perlu langkah tambahan** | pemasang dan `preflight.sh` berjalan; tidak di-commit kerana tiada lesen |
| 5 | LPengYang/MotionClone (`8b3d937`) | **tiada** | **Tidak serasi, tidak dipasang** | perlu GPU NVIDIA/CUDA 11.8; lihat bawah |
| 6 | zhuyansen/awesome-claude-video-skills (`9250ece`) | CC0 (senarai) | **Diintegrasi sebagai katalog** | 766 entri dibaca; repo ini tidak mengandungi skill |
| 7 | CloudAI-X/threejs-skills (`9dd1234`) | MIT | **Dipasang**: 18 | 93 import disemak; yang "tiada" ialah contoh salah yang sengaja didokumenkan |
| 8 | kurbaitaev/ghost-editor (`daff16f`) | MIT | **Eksperimen, atas permintaan** | projek ujian sintetik miliknya (gaya Paper collage) dirender ke 1080x1920, 1272 bingkai; lihat had di bawah |
| 9 | ychoi-kr/claude-ffmpeg-skill (`b88cb5c`) | MIT | **Dipasang** sebagai `ffmpeg-usage` | resipi GIF, MP3 dan thumbnail berjaya |
| 10 | kajisho5/ffmpeg-skill (`026e682`) | MIT | **Dipasang** + CLI 5.5.1 | edit 1:1 berjaya; demo lulus 19/19 semakan TikTok |

"Dipasang" bermaksud dikesan oleh Claude Code dan satu fungsi wakil diuji. Bukan setiap skill dalam setiap repo telah menghasilkan video.

### Microsoft Rocketbox (28 Disember 2026)
Commit `0943055`, MIT. Pustaka penuh 13.2 GB **tidak** dimuat turun; `npm run rocketbox` mengambil watak yang diperlukan (~27-125 MB sumber → ~3-4 MB GLB) dengan checksum git. Diuji: 2 daripada 115 watak dan 5 daripada 471 gerakan ditukar dan dirender dalam `ujian-rocketbox` (300 bingkai). Watak lain belum diuji. Rocketbox bukan skill; ia pustaka model.

### OpenStreetMap (28 Disember 2026)
`npm run peta` mengambil data Nominatim + Overpass (ODbL, tanpa kunci) dan `src/lib/Peta.tsx` membinanya dalam 3D. Diuji pada satu tempat, Masjid Putra, Putrajaya (1 km x 1 km), dalam `ujian-gabungan` bersama Rocketbox, suara, muzik dan SFX.

### MotionClone
Ia bukan skill tetapi kod penyelidikan PyTorch 2.0 + CUDA 11.8 + xformers yang memerlukan Stable Diffusion 1.5, RealisticVision dan AnimateDiff (anggaran > 5 GB). Cloud ini tiada GPU, model sebesar itu perlu kebenaran, dan kodnya tiada lesen. Untuk menggunakannya nanti: GPU sewa dan kebenaran pengarang.

### Ghost Editor
Pembuatnya menyatakan hanya Mac Apple Silicon disokong dan Linux belum diuji. Belum dipasang: Whisper `openai-whisper`, OpenCV, kunci Gemini (semakan B-roll) dan pustaka bunyi 60 MB. Belum diuji dengan rakaman orang sebenar. Buat masa ini guna `ffmpeg-skill make short` untuk rakaman bercakap.

## Integrasi sistem
| Alat | Versi | Status |
|---|---|---|
| Claude Code | | 53 skills dikesan secara automatik |
| Remotion / React / TypeScript | 4.0.551 / 19.3.1 / 7.1.2 | diuji: 900 bingkai dirender |
| Three.js | 0.188.0 | diuji: WebGL melalui CPU |
| HyperFrames | 0.10.79 | diuji: komposisi kosong 1080x1920 → MP4 300 bingkai |
| FFmpeg | 6.1.1 | diuji |
| Whisper | faster-whisper 1.2.1, model base | diuji: masa sari kata dan semakan kejelasan |
| Node.js | 22.24 | diuji |
| **ElevenLabs** | API v1 | **kod siap, belum diuji**: tiada kunci. Suara Kokoro digunakan |

## Pemasangan bersih
Diuji pada salinan kosong repo: `setup.sh` siap dalam 16 saat, kemudian `voice align mix sheet` berjaya. Jumlah model: 237 MB (Kokoro 92 MB, Whisper base 145 MB), dengan checksum. Tiada model besar dimuat turun.

## Audit keselamatan
Kaedah: carian corak berisiko dalam semua fail skrip, hook, `postinstall`, arahan tersembunyi dan binari. Ini audit statik, bukan jaminan.
- Tiada hook, `postinstall`, kod dikaburkan, atau penghantaran kunci ke hos yang tidak dijangka ditemui.
- `sound_pass.py` memakai `eval()` pada keluaran `ffprobe`. Risiko rendah; gunakan pada fail sendiri.
- `talking-head-b-roll` boleh menghantar audio ke API transkripsi **jika** kunci wujud dalam persekitaran.
- `install.sh` ychoi-kr (`curl | bash`, `rm -rf`) tidak digunakan dan tidak disalin.
- MotionClone mengandungi `.pyc` prabina; tidak pernah dijalankan.
- CLI `ffmpeg-skill` ialah binari prabina pengarangnya dari npm; binari itu tidak dibina semula daripada sumber.
- `npm audit`: 0 kerentanan diketahui. Versi npm dan commit skills dipin.
- `sync.py` menolak menulis ke atas custom skills.

## Had yang perlu diketahui
- **Suara:** Kokoro tiada penutur Melayu. Ia jelas (Whisper memadankan 96% skrip dalam video akhir) tetapi berloghat, dan "Eyzii" didengar sebagai "easy".
- **Bunyi belum didengar oleh sesiapa.** Tahap dan masa diukur, bukan dinilai dengan telinga.
- **Muzik Mixkit** tidak boleh digunakan untuk TV/radio, permainan atau CD.
- **Remotion** percuma untuk individu dan syarikat kecil; syarikat lebih besar perlu lesen berbayar. Semak remotion.dev/license.
- Render 30 saat mengambil ~3.5 minit.
