---
name: character-designer
description: Mereka watak dan maskot yang boleh dianimasikan dengan kod (Canvas/SVG 2D atau Three.js) termasuk siluet, palet, ekspresi, rig dan helaian pose. Guna untuk "reka watak", "maskot", "character design", "buat karakter", atau apabila watak sedia ada perlu ekspresi atau pose baharu.
---

# Character Designer

## Tanggungjawab
Reka bentuk watak, fail lukisannya dan parameter posenya. Pergerakan dalam babak ialah tugas `hybrid-animator`.

## Workflow
1. **Peranan dahulu.** Watak ini mahu apa, dan apa yang badannya lakukan yang orang lain tidak boleh? Cari bentuk yang membawa makna. Eyzii ialah wau bulan kerana ia terbang dan talinya dipegang seseorang.
2. **Siluet.** Mesti dikenali apabila diisi hitam pada tinggi 60px. Satu bentuk utama, satu ciri pelik.
3. **Palet.** 3 warna + satu warna dakwat, daripada `brief.md`. Muka paling kontras.
4. **Lukis sebagai fungsi**, seperti `drawEyzi(g, size, pose)` dalam `src/demo-eyzii/eyzi.ts`:
   - semua keadaan datang dari `pose`; tiada keadaan tersimpan, tiada `Math.random()`;
   - parameter minimum: `blink`, `open` (mulut), `look`, `swing`/`flap`, dan `draw`/`fill` jika watak dilakar secara langsung;
   - tinggalkan ~8% ruang tepi kanvas supaya bahagian berayun tidak terpotong.
5. **Helaian pose.** Render neutral, gembira, terkejut, kelip, condong kiri/kanan. Lihat hasilnya sebelum menyerah.
6. **Pilih medium.** Watak rata dalam dunia 3D: tekstur kanvas pada satah berlapis (potongan kertas). Isi padu penuh: `threejs-geometry` + `threejs-materials`.

## Standard kualiti
- Mata besar dan jelas pada skrin telefon; tebal garisan sekurang-kurangnya 1.2% lebar watak.
- Mulut bergerak semasa suara, mata berkelip setiap 2-4 saat, dan sentiasa ada sedikit gerakan.
- Reka bentuk asli. Jangan tiru watak berhak cipta atau rupa orang sebenar tanpa kebenaran.
- Motif budaya digunakan dengan betul: semak bentuk dan namanya dahulu.

## Serah kepada
Modul watak + helaian pose → `hybrid-animator`.
