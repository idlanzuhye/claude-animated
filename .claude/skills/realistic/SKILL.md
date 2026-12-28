---
name: realistic
description: Buat video 3D dengan bandar sebenar (OpenStreetMap), manusia 3D (Microsoft Rocketbox), Three.js dan Remotion, dari idea ke MP4. HANYA guna apabila pengguna sendiri menaip /realistic. Permintaan video biasa ialah kerja animation-director.
---

# /realistic

Dunia 3D dengan tempat sebenar dan manusia 3D. Teks selepas `/realistic` ialah ideanya. Jika kosong, tanya satu soalan sahaja: "Video pasal apa?"

| Alat | Tugas | Panduan |
|---|---|---|
| Three.js | dunia 3D, cahaya, kamera | skill `hybrid-animator`, `threejs-lighting` |
| Remotion | animasi, masa | `src/ujian-gabungan/` ialah contoh lengkap |
| OpenStreetMap | bangunan, jalan, air sebenar | `studio/peta/README.md` |
| Rocketbox | 115 watak, 471 gerakan | `assets/rocketbox/README.md`, gambar `assets/rocketbox/watak.jpg` |
| ElevenLabs | suara, muzik, SFX, **dengan izin sahaja** | skill `audio-mixer` |
| Python + FFmpeg | mix, cantuman, QA | `PRODUCTION_WORKFLOW.md` |

Guna bahagian yang cerita perlukan sahaja: tiada tempat sebenar, tiada peta.

## Aliran: tiga pintu, setiap satu menunggu jawapan pengguna
1. **Rancang.** Skrip pendek, senarai babak, watak dan tempat. Semak fakta dengan sumber. Watak dan gaya lalai dipilih sendiri; jangan tanya perkara yang boleh diputuskan.
2. **PINTU 1: bunyi.** Hantar skrip dan tanya: guna ElevenLabs atau suara percuma Kokoro? Beri jumlah kredit bagi suara, muzik dan SFX secara berasingan (`estimate_only: true`) serta baki akaun. **Tiada jana sebelum pengguna bersetuju.** Sementara menunggu, atau jika tidak dibenarkan: Kokoro.
3. **Bina.** Ambil peta dan watak, tulis `src/<slug>/`, semak dengan `sheet` sehingga bersih.
4. **PINTU 2: gambar pegun dan video low-res.** `npm run studio -- <slug> pegun <saat…> draft`. Lihat sendiri dahulu, kemudian hantar 3-6 gambar pegun **dan** `draft.mp4` dengan `SendUserFile`. Tanya sama ada ada yang perlu diubah. Berhenti di sini.
5. Ada perubahan? Baiki, hantar draf baharu, tunggu lagi.
6. **PINTU 3: render sebenar** hanya selepas pengguna kata ok kepada draf: `npm run studio -- <slug> render qa deliver --lulus`. Hantar MP4, commit dan push.

## Rupa lebih nyata
- Skala 1:1 (1 unit = 1 meter). Kamera setinggi mata 1.5-1.7 m dengan fov 30-40 untuk babak watak; udara 200-500 m untuk pengenalan tempat.
- Cahaya: satu `<Matahari>` rendah dan hangat, satu cahaya langit, kabus mengikut warna ufuk. `size` kecil semasa dekat supaya bayang tajam.
- Watak sentiasa bergerak: gerakan `idle` di antara aksi, kelipan mata, sedikit ekspresi. Kaki tidak boleh meluncur: padankan laju `position` dengan langkah.
- Semasa bercakap, gerakkan mulut mengikut masa perkataan dalam `words`, bukan rawak.
- Bandingkan mercu tanda dengan foto sebenar sebelum draf; buang rekod peta yang salah dengan `hide`.

## Jujur kepada pengguna
Hasilnya 3D gaya permainan video dengan bangunan ringkas, bukan rakaman sebenar. Bangunan OpenStreetMap tiada tekstur atau tingkap, dan banyak ketinggiannya anggaran. `<PetaKredit />` wajib apabila peta kelihatan.
