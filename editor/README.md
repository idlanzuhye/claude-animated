# Eyzii Edit

Editor video berbilang lorong yang berjalan sepenuhnya dalam pelayar (dibina untuk Safari iPhone). Kod asli projek ini; tiada kod, aset atau reka bentuk daripada editor lain. Tiada langkah binaan: fail dihidangkan terus.

| Fail | Isi |
|---|---|
| `core.js` | Model projek, sifat boleh-keyframe, laju/lengkung, potong, sejarah, SRT |
| `gl.js` | Penggubah WebGL2 (16-bit float jika disokong): gred, LUT, kekunci warna, topeng, kesan, adunan, peralihan |
| `text.js` | Teks, kapsyen, bentuk |
| `audio.js` | WSOLA, buang hingar, EQ, ducking, LUFS BS.1770, senyap, rentak, SFX sintesis |
| `media.js` | IndexedDB, nyahkod WebCodecs, eksport MP4 |
| `ui.js` | Garis masa sentuh, panel, skop, projek |

Kebergantungan: MediaBunny 1.66.5 dan `@mediabunny/aac-encoder` 1.66.5 (MPL-2.0) dari jsDelivr, fon dari Google Fonts.

Had diketahui: perlu iOS 16.4+; projek disimpan dalam pelayar sahaja; audio setiap media dimuat penuh ke dalam ingatan (mono jika melebihi 5 minit); tiada penjejakan gerakan, penstabilan, node gred, atau buang latar AI; kapsyen automatik memerlukan skrip atau SRT.

Ujian memerlukan pelayan statik; `window.eyzii` mendedahkan keadaan untuk ujian Playwright.

## Hantar video ke dalam app
`node editor/bungkus.mjs <slug>` membungkus `projects/<slug>` (suara, kapsyen, watermark dan adegan dalam `editor.json`) ke `editor/projek/<slug>`. Kemudian terbitkan semula artifact dengan fail baharu; ia muncul di bawah Projek → Daripada Claude. Setiap bungkusan menaikkan versi supaya suntingan pengguna tidak ditimpa.
