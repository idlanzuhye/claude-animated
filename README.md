# Eyzii AI Animation Studio

Hantar idea dalam chat, terima video animasi MP4. Semuanya berjalan dalam cloud melalui Claude Code; anda hanya perlukan iPhone.

**[Tonton demo 30 saat](output/demo-eyzii/demo-eyzii.mp4)**

![Kulit demo](output/demo-eyzii/cover.jpg)

## Cara guna dari iPhone
1. Buka aplikasi Claude → **Code** → pilih repo ini.
2. Tulis idea anda, contohnya:
   - *"Buat video 30 saat pasal kucing yang jadi barista."*
   - *"Buat iklan untuk kedai nasi lemak aku, gaya kelakar."*
   - *"Tukar muzik demo kepada yang lebih tenang."*
   - *"Ni video aku bercakap, potong jadi reel dan letak sari kata."*
   - **`/faktamenarik kenapa langit biru`** → video fakta gaya kolaj kertas, siap dengan foto sebenar ([contoh](output/fakta-kurita/fakta-kurita.mp4))
   - **`/realistic lelaki berjalan di Dataran Putrajaya`** → bandar 3D sebenar dengan manusia 3D ([contoh](output/ujian-gabungan/ujian-gabungan.mp4))
3. Claude memilih skills, membina video, menghantar gambar pegun dan video low-res dahulu, kemudian MP4 penuh selepas anda kata ok.
4. Buka fail → **Kongsi** → **Save Video**.

## Suara yang lebih semula jadi (pilihan)
Suara percuma jelas tetapi berloghat. Untuk suara ElevenLabs, minta: *"Sambungkan ElevenLabs"*. Borang selamat akan muncul. Jangan tampal kunci dalam chat.

## Dokumen
| Fail | Isi |
|---|---|
| [SKILLS_INDEX.md](SKILLS_INDEX.md) | semua skills |
| [SKILL_ROUTER.md](SKILL_ROUTER.md) | cara Claude memilih skills |
| [PRODUCTION_WORKFLOW.md](PRODUCTION_WORKFLOW.md) | 13 langkah dari idea ke MP4 |
| [INSTALLATION_REPORT.md](INSTALLATION_REPORT.md) | status setiap repo, keselamatan, had |

## Struktur
```
.claude/skills/   skills aktif
vendor/           sumber pihak ketiga yang dipin, pustaka rujukan
studio/           pipeline: suara, whisper, mix, render, QA
assets/rocketbox/ manusia 3D Microsoft Rocketbox (MIT)
studio/peta/      peta 3D daripada OpenStreetMap
src/              animasi (Remotion + Three.js)
projects/         brief, skrip, storyboard, project.json
output/           video siap
```

Kod studio ini dibina di atas karya pihak ketiga; lesen masing-masing ada dalam folder skill berkenaan.
