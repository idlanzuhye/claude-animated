---
name: cari-aset
description: Cari dan muat turun gambar sebenar (haiwan, tempat, tokoh, sejarah, angkasa, objek) dari sumber berlesen, halaman web atau Google Images, buang latar, dan rekod kredit untuk video. Guna untuk "cari gambar", "ambil gambar dari Google", "aset", "buang background", "cutout", "PNG", atau apabila mana-mana video perlukan foto sebenar.
---

# Cari Aset

`npm run aset -- <slug> …`. Gambar masuk ke `build/<slug>/aset/`, rekodnya ke `projects/<slug>/aset.json`.

## Turutan
1. **Berlesen dahulu (percuma).** Kata kunci Inggeris, 1-2 perkataan:
   `npm run aset -- <slug> cari "octopus" -n 36`
   Lihat `build/<slug>/cari.jpg`; nombornya sama dengan senarai. Hanya lesen yang membenarkan komersial dan pengubahsuaian disenaraikan (tiada NC/ND).

   | Subjek | `--sumber` |
   |---|---|
   | Haiwan, tumbuhan, serangga | `inat` (nama saintifik memberi hasil paling tepat) |
   | Tokoh, bangunan, bandar, logo, bendera | `commons,openverse` |
   | Angkasa, bumi dari angkasa | `nasa` |
   | Sejarah, foto lama | `loc,artic` |
   | Makanan, objek, orang umum | `stocksnap` |

2. **Halaman web (percuma).** Tiada yang sesuai: `WebSearch` topiknya, kemudian
   `npm run aset -- <slug> halaman <url> <url>` mengambil gambar utama halaman itu.
3. **Google Images (berbayar, sangat murah).** Google menghalang carian terus dari cloud, jadi ia melalui Apify MCP: Actor `hooli/google-images-scraper`, input `{"queries": ["…"], "maxResultsPerQuery": 20}`, `maxTotalChargeUsd: 0.10` (US$0.0035 satu gambar, kira-kira US$0.07 satu carian). **Minta izin pengguna sekali sebelum kali pertama** dan nyatakan kosnya. Ambil hasil dengan `get-dataset-items`, simpan sebagai JSON dalam `build/<slug>/google.json`, kemudian
   `npm run aset -- <slug> google build/<slug>/google.json`

## Ambil
```bash
npm run aset -- <slug> ambil 21 kurita --potong   # nombor dari helaian; buang latar + tepi putih
npm run aset -- <slug> ambil 36 laut              # foto penuh
npm run aset -- <slug> potong laut                # potong kemudian
npm run aset -- <slug> pulih                      # sesi baharu: muat turun semula semuanya
```
`cari`, `halaman` dan `google` menulis ganti helaian yang sama: `ambil` apa yang perlu sebelum mencari lagi.
Model potongan (ISNet, 178 MB) dimuat turun sekali, automatik.

## Memilih
- Untuk dipotong: satu subjek, seluruh badan dalam bingkai, latar kontras, sisi pendek ≥ 800 px.
- **Lihat hasil potongan.** Peratus kepastian hanya petunjuk: 76% pernah menjadi cantik. Cari serpihan latar, anggota yang hilang, dan tangan orang. Jika ada, pilih gambar lain; lebih cepat daripada membaikinya.
- Sisi subjek yang terpotong oleh bingkai asal mesti diletak di luar skrin atau di belakang `kertas`.
- Pastikan gambar memang subjek yang disebut (spesies, bangunan, orang yang betul). Baca halaman asalnya jika ragu.

## Hak cipta
- Langkah 2 dan 3 memberi gambar bertanda `TIDAK DIKETAHUI`. Kredit bukan kebenaran. Guna hanya jika tiada pilihan berlesen, dan **beritahu pengguna gambar yang mana**. Untuk iklan atau kandungan berbayar: berlesen sahaja.
- Jangan ambil gambar bertanda air, foto agensi (Getty, Reuters, AP, Bernama) atau foto peribadi orang biasa.
- Fail gambar tidak di-commit (repo awam); `aset.json` sahaja.

## Ralat
| Mesej | Buat |
|---|---|
| `429` pada commons/openverse | biasa, kerana IP cloud dikongsi. Guna sumber lain dahulu, cuba semula beberapa minit kemudian |
| `403` | laman menolak. Jangan pintas; pilih gambar lain |
| tiada hasil | kata kunci lebih umum atau nama saintifik |
