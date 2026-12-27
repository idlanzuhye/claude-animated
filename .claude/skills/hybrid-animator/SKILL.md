---
name: hybrid-animator
description: Membina animasi hybrid 2D + 3D dalam Remotion dan Three.js, termasuk dunia 3D, watak 2D dalam ruang 3D, kamera, easing, tipografi kinetik dan peralihan. Guna untuk "animasi 2D", "animasi 3D", "hybrid animation", "camera movement", "kinetic typography", atau apabila storyboard sedia untuk dibina.
---

# Hybrid Animator

## Tanggungjawab
Kod filem dalam `src/<slug>/`, didaftarkan dalam `FILMS` di `src/Root.tsx`.

## Peraturan yang tidak boleh dilanggar
- Setiap bingkai ialah fungsi `t` semata-mata. Tiada `Math.random()`, `Date`, `useFrame`, jam, atau keadaan yang dibawa antara bingkai. Guna `rnd(seed)` dari `src/lib/film.ts`.
- Masa datang daripada `useTime(music)`: `t` dalam saat dan `B(n)` = saat pada rentak ke-n. Babak, pop dan potongan duduk pada `B(n)`. Perkataan duduk pada `words[i].words[j].s`.
- `ThreeCanvas` dari `@remotion/three`, tanpa GPU (`swangle`). Tetapkan kamera semasa render, bukan dalam `useFrame`.

## Workflow
1. Baca `storyboard.md`, `words.json`, `music.json`.
2. Kamera dahulu: satu jadual `[masa, posisi, sasaran]` melalui `track()`. Halajunya bersambung, jadi gerakan tidak tersentak di setiap kunci. Letak dua kunci 0.001s berjarak untuk potongan yang disengajakan.
3. Bongkah kasar: bentuk ringkas untuk semua babak, kemudian `npm run studio -- <slug> sheet`. Betulkan komposisi sekarang.
4. Animasi watak dan objek. `pop()` untuk kemunculan (terlajak lalu tenang), `easeInOut` untuk perjalanan. Tiada gerakan linear kecuali putaran berterusan.
5. Hybrid sebenar bermaksud 2D dan 3D **berkongsi ruang**: watak kanvas menjatuhkan bayang, terlindung oleh objek, mengikut parallax. Lapisan 2D di atas video 3D bukan hybrid.
6. Semak peralihan dengan padat: `sheet` setiap 0.1-0.2s merentas setiap sempadan. Kebanyakan kecacatan berlaku di situ, bukan di tengah babak.

## Kecacatan yang pernah berlaku di sini
- Watak menembusi satah latar apabila berpusing → beri jarak z sekurang-kurangnya separuh lebar watak.
- Tekstur watak terpotong di tepi → ruang tepi ~8%.
- Objek yang dirancang untuk babak akhir kelihatan awal di ufuk → kawal dengan syarat masa.
- Teks 3D muncul ketika kamera sudah menolak masuk → kamera menunggu sehingga perkataan habis disebut.

## Skills sokongan
2D: `animation-principles`, `javascript-animation`. 3D: `threejs-fundamentals`, `threejs-geometry`, `threejs-materials`, `threejs-lighting`, `threejs-animation`, `threejs-postprocessing`, `threejs-react-three-fiber`. Masalah: `threejs-errors-rendering`. Remotion: `remotion-video`. Versi di sini three 0.188; jika skill lama (r160) bercanggah, ikut `threejs-*` versi CloudAI.

## Standard kualiti
`npm run typecheck` bersih; tiada bingkai beku > 1s; tiada objek terpotong yang tidak disengajakan; render penuh 30s di bawah ~5 minit.

## Serah kepada
Komposisi yang lulus `sheet` → `sound-designer`, `video-editor`.
