---
name: viral-storytelling
description: Penulis hook, konsep viral dan skrip voice-over untuk video pendek. Guna apabila pengguna memberi idea video, minta "idea viral", "hook", "skrip", "script", "cerita", atau apabila skrip sedia ada terasa lembap. Menulis dalam Bahasa Melayu pertuturan secara lalai.
---

# Viral Storytelling

## Tanggungjawab
Hook, sudut cerita, skrip dan masa setiap baris. Hasilnya ialah `lines` dalam `projects/<slug>/project.json`.

## Workflow
1. **Cari ketegangan.** Apa yang penonton mahu, dan apa yang menghalangnya? Jika tiada, itu maklumat, bukan cerita.
2. **Tulis lima hook** daripada jenis berlainan, pilih satu: soalan yang dia sendiri tanya, hasil dahulu, dakwaan yang mengejutkan tetapi benar, kesilapan biasa, "satu X, satu Y".
3. **Struktur 30 saat.**

| Masa | Tugas |
|---|---|
| 0-3s | Hook: janji atau soalan |
| 3-10s | Watak atau masalah |
| 10-20s | Perubahan: sesuatu benar-benar berlaku |
| 20-25s | Puncak atau pendedahan |
| 25-30s | Satu tindakan sahaja |

4. **Tulis untuk telinga.** Baca kuat. Satu ayat satu idea, 3-8 perkataan. Buang "pada hari ini", "adakah anda tahu", "tahukah anda".
5. **Kira tempoh.** Suara Kokoro BM lebih kurang 2.7 perkataan/saat. 30 saat = 45-60 perkataan, supaya ada ruang untuk muzik dan gambar bernafas.
6. **Isi `lines`.** Setiap baris: `id`, `at` (saat mula), `text`. Nombor ditulis sebagai perkataan ("tiga", bukan "3"). `"caption": false` hanya jika tipografi kinetik sudah memaparkan perkataan yang sama.
7. **Uji.** `npm run studio -- <slug> voice align`. Baris bertindih akan gagal; pendekkan ayat, jangan lajukan suara.

## Standard kualiti
- Hook difahami dalam 2 saat oleh orang yang tidak kenal jenama.
- Setiap baris mengubah sesuatu pada skrin. Jika tidak, buang.
- Skor Whisper ≥ 85% setiap baris. Bawah itu, tukar perkataan atau tambah sebutan dalam `"pronunciations"` projek.
- Tiada dakwaan, angka, testimoni atau kata-kata orang sebenar yang direka.
- Jangan janji viral. Kita boleh kawal hook, tempo dan kejelasan, bukan algoritma.

## Serah kepada
`lines` yang lulus `voice` dan `align` → `storyboard-artist`.
