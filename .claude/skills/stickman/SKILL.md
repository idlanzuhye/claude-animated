---
name: stickman
description: Menukar topik, berita atau skrip kepada satu set gambar 9:16 bergaya kartun stickman editorial (kepala bulat putih, dakwat hitam, cat air atas kertas lama). Hasilnya gambar sahaja, tiada video. Guna apabila pengguna menaip /stickman, atau minta "gambar stickman", "gaya stickman", "ilustrasi berita stickman".
---

# Stickman

Input: topik, skrip, pautan atau rakaman. Output: gambar PNG bernombor + skrip setiap gambar. **Jangan render video, voice-over atau muzik** melainkan diminta. Jika `/stickman` ditaip tanpa topik, tanya topiknya sahaja.

## Workflow
1. **Fakta.** Untuk berita, cari dan semak sumber dahulu. Dakwaan ditulis sebagai dakwaan ("X dakwa..."), dan jangan reka petikan.
2. **Skrip dan babak.** Satu ayat = satu gambar. Ikut "Struktur" di bawah. Jika pengguna memberi skrip, kekalkan kata-katanya.
3. **Minta kelulusan sekali.** Panggil `creative_generate_image` dengan `estimate_only: true`, dan `account_get_usage` untuk baki. Tunjuk senarai babak, jumlah kredit dan baki, kemudian tunggu "ok". Setiap kali /stickman dijalankan perlu kelulusan baharu. Kredit tidak cukup: cadangkan kurang babak.
4. **Gambar sauh.** Jana satu gambar watak utama, seluruh badan. Lihat dengan `creative_get_generations`. Betulkan gaya di sini, sebelum yang lain.
5. **Baki gambar.** Semua dalam `flow_id` yang sama. Babak yang ada watak berulang: `creative_edit_image` dengan `connect_from` = nod gambar sauh watak itu. Babak latar atau orang ramai: `creative_generate_image`.
   - `model_id: gpt-image-2.5-sunburst`, `model_parameters: {"aspect_ratio": "9:16"}`, `generations_count: 1`.
   - Semak dengan `creative_get_flow_run_status`. Jangan panggil semula penjanaan kerana lambat: ia dicaj lagi.
6. **Semak setiap gambar** ikut senarai di bawah. Jana semula hanya yang gagal, dan hanya dalam jumlah kredit yang diluluskan.
7. **Simpan dan hantar.** Muat turun `full_res_url` ke `output/stickman-<slug>/01.png`, `02.png`... Simpan skrip, prompt, `flow_id` dan `generation_id` dalam `projects/stickman-<slug>/babak.json` supaya satu babak boleh dibaiki kemudian. Hantar semua PNG dengan `SendUserFile` dan sertakan ayat bagi setiap nombor. Jika muat turun disekat rangkaian, beri `generation_links`. Kemudian commit dan push.

Tiada alat ElevenLabs dalam sesi: beritahu pengguna supaya menyambungkannya, dan beri skrip serta prompt siap salin. Jangan ganti senyap-senyap dengan lukisan kod.

## Struktur (diukur daripada video rujukan 69 saat)
- 24 syot, purata 2.9 saat; 5-9 perkataan setiap ayat, kira-kira 150 perkataan semuanya. Tanpa tempoh diminta, cadangkan 12 gambar (~35 saat) dan nyatakan 24 sebagai versi penuh.
- Urutan: **fakta paling mengejutkan** → **"tapi" yang bercanggah** → **soalan penonton** → tarikh dan kejadian → punca → akibat → dua pihak → dilema → apa seterusnya → **soalan kepada penonton**.
- Watak "orang biasa" muncul pada soalan awal dan soalan penutup sahaja. Dia mewakili penonton.
- Tukar saiz syot: jarang dua gambar berturut-turut dengan rangka yang sama. Selang-seli luas, seluruh badan, dekat, dan bilik kosong.
- Satu gambar = satu perbuatan yang boleh difahami tanpa bunyi:

| Maksud | Gambar |
|---|---|
| tarik sokongan | tarik tali |
| langgar perjanjian | koyak kertas, cebisan jatuh |
| letak jawatan | barisan serah sampul; bawa kotak barang |
| jawatan kosong | kerusi kosong disuluh lampu |
| tersepit | belakang badan, jalan bercabang dua |
| tidak pasti | garu kepala di luar pagar |
| rundingan tegang | dua orang di hujung meja panjang |

## Gaya
- **Medium:** garisan dakwat hitam lukisan tangan, tebal pada watak dan nipis pada latar; cat air pudar; tekstur kertas lama. Latar jauh lebih terperinci daripada watak.
- **Watak:** kepala bulat putih besar (kira-kira 1/4 tinggi badan), mata dua titik bujur hitam, kening dan mulut satu garisan, tiada hidung. Leher dan lengan terdedah = garisan hitam tebal. Tangan putih ringkas. Baju dan kasut dilukis penuh.
- **Identiti** datang daripada rambut, topi, cermin mata, misai dan pakaian, bukan muka realistik. Orang ramai: kepala botak tanpa ciri, sut gelap.
- **Palet:** kertas `#EFE5CC`, coklat kayu `#8A6240`, merah pudar `#9C3A35`, biru gelap `#1F2A3C`, hijau sage `#8FA080`, emas `#D9A62E`. Emas hanya pada benda paling penting.
- **Orang ramai sebenar:** karikatur ringkas dalam gaya ini sahaja, dalam kejadian yang ada sumber. Jangan lukis perbuatan sebenar yang tidak berlaku; metafora seperti tarik tali dibenarkan.
- **Asli:** jangan salin logo "Apa Cerita Malaysia?" atau watak dan susunan syot daripada video rujukan.

## Templat prompt
Ganti kurungan siku. Kekalkan perenggan STYLE dan CONSTRAINTS perkataan demi perkataan dalam semua babak; itulah yang menyatukan set.

```
Vertical 9:16 editorial cartoon illustration for a news explainer.

SCENE: [place, era, 3-5 background objects, light source]
SUBJECT: [character description, copied verbatim from the character list], [one clear action], [expression through eyebrows and mouth]
FRAMING: [wide / full body / waist-up / empty room], eye level, subject in the upper two thirds, lower third calm and uncluttered.

STYLE: Hand-drawn black ink lines, thick and slightly uneven on the characters, thin with light cross-hatching on the background. Muted watercolor washes on aged cream parchment with faint stains and visible paper grain. Characters are stickman-like: large perfectly round white head, two small solid black oval eyes, single-line eyebrows and mouth, no nose, thin black line neck, simple white hands, fully drawn clothes. Backgrounds are richly detailed. Palette: cream paper, warm wood brown, faded red, dark navy, sage green; gold only on the most important object.

CONSTRAINTS: No text, letters, numbers, captions, logos or watermark anywhere; papers and signs are blank. No photorealism, no 3D, no gradients, no border.
```

Watak "orang biasa" lalai: `young man, messy short black hair, sage green short-sleeved shirt, khaki trousers, blank white ID card on a lanyard, bare arms drawn as thick black lines`.

Untuk babak dengan gambar sauh, tambah di awal: `Keep the character from the reference image identical: head shape, hair, face marks, clothes and line weight. Change only the pose, expression and scene.`

## Semakan setiap gambar
- [ ] Kepala bulat putih, mata titik, tiada hidung; bukan kartun biasa.
- [ ] Watak berulang sama rambut, baju dan aksesori.
- [ ] Tiada tulisan rawak; bilangan tangan dan jari munasabah.
- [ ] Maksud ayat jelas tanpa membaca skrip.
- [ ] Sepertiga bawah kosong untuk sari kata.
- [ ] Bangunan, bendera dan pakaian tempatan betul.

## Sari kata
Lalai: gambar bersih. Jika diminta, tindih pada PNG siap dengan kod, bukan melalui model: huruf besar sans pekat sempit, putih, garis luar hitam tebal, 2-4 perkataan, satu perkataan kuning `#FFD21F`, di tengah pada ~70% tinggi. Simpan sebagai fail `-teks` berasingan.
