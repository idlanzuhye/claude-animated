# Skill Router

Claude memilih dan menggabungkan skills sendiri. Pengguna tidak perlu tahu nama skill.

## Cara memilih
1. **Cari hasil yang diminta**, bukan kata kunci. "Buat video pasal kopi" = video lengkap. "Muzik kuat sangat" = audio sahaja.
2. **Custom skill memimpin, skill pihak ketiga membantu.** Jika bercanggah, ikut custom skill dan peraturan dalam `CLAUDE.md`.
3. **Muatkan sedikit.** Satu ketua + 1-3 pembantu bagi setiap peringkat. Muatkan pembantu apabila peringkatnya bermula.
4. Beritahu pengguna dalam satu baris apa yang akan dibuat, kemudian buat.

## Jadual laluan
| Pengguna mahu | Ketua | Pembantu |
|---|---|---|
| Video lengkap daripada idea | `animation-director` | semua peringkat dalam `PRODUCTION_WORKFLOW.md` |
| `/creativedirector` atau "Okay, Creative Director" sahaja | `eyzii-creative-director` | tiada; berhenti pada skrip, jangan sambung ke department lain |
| `/realistic` sahaja: bandar sebenar + manusia 3D | `realistic` | `hybrid-animator`, `audio-mixer` |
| `/faktamenarik`, video fakta, gaya kolaj kertas koyak | `faktamenarik` | `cari-aset` |
| Cari gambar, gambar Google, buang latar | `cari-aset` | |
| Idea, hook, skrip | `viral-storytelling` + `animation-director` | `explainer-video` jika bersifat penerangan |
| Storyboard, senarai syot | `storyboard-artist` | `motion-art-direction` |
| Reka watak, maskot | `character-designer` | `javascript-animation` (2D), `threejs-geometry` + `threejs-materials` (3D) |
| Manusia 3D realistik (berjalan, bercakap, melambai) | `hybrid-animator` | Microsoft Rocketbox: `assets/rocketbox/README.md` |
| Peta, bandar atau tempat sebenar dalam 3D, laluan perjalanan | `hybrid-animator` | OpenStreetMap: `studio/peta/README.md` |
| Animasi 2D | `hybrid-animator` | `animation-principles`, `javascript-animation` |
| Animasi 3D, kamera | `hybrid-animator` | `threejs-fundamentals`, `-lighting`, `-animation`, `threejs-agents-scene-builder` |
| 3D dalam React/Remotion | `hybrid-animator` | `threejs-react-three-fiber`, `threejs-impl-drei`, `remotion-video` |
| Motion graphics, promo produk | `animation-director` | pilih **satu**: `explainer-high-energy` (12-20s laju), `explainer-engaging` (10-30s satu syot), `explainer-default` (45-90s demo UI) |
| Carta, data, infografik | `hybrid-animator` | `chart-animation`, `animated-infographic` |
| Video pelancaran repo/perisian | `animation-director` | `repo-launch-video` |
| Kesan bunyi | `sound-designer` + `music-director` | `sound-effects` |
| Muzik, sync rentak | `music-director` | `sound-effects` (senarai muzik) |
| Voice-over, mix, bersihkan audio | `audio-mixer` | `ffmpeg-skill`, `ffmpeg-usage` |
| Edit rakaman, potong, 9:16, sari kata | `video-editor` | `ffmpeg-skill` |
| Orang bercakap + grafik | `video-editor` | `talking-head-b-roll` atau `motion-broll`; nama: `lower-thirds` |
| Gaya reel Ghost Editor | `video-editor` | `ghost-editor` jika dipasang |
| Render akhir dan penerbitan | `video-editor` + `short-form-producer` | `ffmpeg-skill` |
| "Ada skill lain tak?" | `animation-director` | `vendor/library/awesome-video-skills/README.md` |

## Gabungan `/realistic`
 Three.js (dunia 3D) + Remotion (animasi) + OpenStreetMap (peta) + Rocketbox (watak) + ElevenLabs (suara, muzik, SFX) + Python dan FFmpeg (cantuman). Contoh lengkap yang boleh disalin: `src/ujian-gabungan/` dan `projects/ujian-gabungan/`. Guna bahagian yang cerita perlukan sahaja.

## Pertindihan: siapa menang
| Topik | Guna | Bukan |
|---|---|---|
| Three.js am | `threejs-*` CloudAI (r188, sepadan dengan versi terpasang) | OpenAEC (r160), kecuali topik di bawah |
| Three.js khusus | OpenAEC: `threejs-core-math`, `-impl-shadows`, `-impl-drei`, `-impl-ifc-viewer`, `-errors-*`, `-agents-*` | |
| WebGPU/TSL | bahagian TSL dalam skill CloudAI | `threejs-impl-webgpu` dalam pustaka: importnya usang |
| FFmpeg | `ffmpeg-skill` (menyemak hasilnya sendiri) | `ffmpeg-usage` hanya untuk arahan mentah |
| Mix ada suara | `npm run studio -- <slug> mix` | `sound_pass.py`, yang tidak menyokong suara |
| Enjin render | Remotion | HyperFrames, kecuali skill yang memerlukannya |

## Peraturan yang mengatasi skill pihak ketiga
- "Pasang di Mac anda", "buka studio/preview" atau "letak kunci dalam .env" → buat dalam cloud, hantar *contact sheet*, guna `request_credential`.
- `motion-video-director` meminta pengguna menjana MP3 ElevenLabs sendiri → `voice.py` sudah membuatnya.
- Skill yang meminta kelulusan pada setiap langkah → minta sekali sahaja, pada konsep. Dua kelulusan ini sentiasa kekal: ElevenLabs, dan gambar pegun + draf sebelum render sebenar (`CLAUDE.md`).
- Skill mencadangkan `playwright install`, SAM 2, Demucs, BiRefNet atau MusicGen → jangan, melainkan pengguna bersetuju dengan saiznya.

## Contoh gabungan
- *"Buat iklan 30 saat untuk kedai nasi lemak aku"* → animation-director → viral-storytelling → storyboard-artist → character-designer → hybrid-animator → sound-designer + music-director → audio-mixer → video-editor → short-form-producer.
- *"Ni video aku cakap 3 minit, jadikan reel"* → video-editor + ffmpeg-skill (`make short`) → short-form-producer.
- *"Tukar muzik jadi lebih sedih"* → music-director → `mix`, semak semula rentak → `draft`, tunggu ok → `render qa deliver --lulus`.
