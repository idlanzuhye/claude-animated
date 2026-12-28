# Microsoft Rocketbox

115 manusia 3D berangka dan 471 gerakan, lesen MIT (`LICENSE`, © 2020 Microsoft; kekalkan fail itu). Gambar semua watak: `watak.jpg`. Pustaka asal 13 GB, jadi hanya yang dipakai disimpan di sini.

```bash
npm run rocketbox -- senarai walk                     # cari nama; * = sudah ada
npm run rocketbox -- ambil Female_Adult_06 f_wave_01  # muat turun, semak, tukar ke GLB
```
Had 200 MB setiap arahan; `--besar` hanya selepas pengguna bersetuju. Commit GLB yang dipakai.

## Dalam filem
1. `project.json`: `"rocketbox": ["Female_Adult_01", "f_wave_01"]`.
2. `useRocketbox([watak], [gerakan])` di luar `ThreeCanvas`, `<Person data avatar t moves face />` di dalam (`src/lib/Rocketbox.tsx`). Contoh lengkap: `src/ujian-rocketbox/`.

- 1 unit = 1 meter, tapak kaki pada y=0, menghadap +z.
- `f_*` untuk perempuan, `m_*` untuk lelaki. Berjalan dan berlari berlaku di tempat; gerakkan `position` sendiri.
- `face`: 15 bentuk mulut `AA_VI_*` dan ekspresi `AK_*`. Untuk bercakap, `AA_VI_10_aa` sekitar 0.2-0.45; melebihi 0.7 nampak menjerit. Mata berkelip sendiri. Bibir belum diselaraskan dengan suara secara automatik.
- Benda dalam tangan (telefon, payung, cawan) tidak disertakan dalam gerakan.
