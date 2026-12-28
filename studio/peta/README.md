# Peta 3D (OpenStreetMap)

Bangunan, jalan, tasik dan taman sebenar bagi mana-mana tempat, percuma dan tanpa kunci API.

```bash
npm run peta -- <slug> cari "Masjid Putra, Putrajaya"
npm run peta -- <slug> ambil masjid-putra "Masjid Putra, Putrajaya" 500   # nama, tempat atau lat,lon, radius meter
```
Hasil: `projects/<slug>/peta/<nama>.json` (di-commit, jadi render tidak perlukan internet).

## Dalam filem (`src/lib/Peta.tsx`, contoh `src/ujian-gabungan/`)
- `<Peta data rise highlight hide colors />`: `rise` 0..1 membina bandar dari tengah; `hide` menerima nama atau ID.
- `<Matahari at size />`: `size` ~ radius peta untuk pandangan udara, ~30 untuk watak.
- `ribbon(titik, lebar, 0..1)`: laluan yang melukis diri; `petaXZ(data, lat, lon)`: letak pin.
- 1 unit = 1 meter, sama dengan Rocketbox. Timur = +x, utara = -z. Arahan `ambil` mencadangkan tempat lapang untuk watak.
- `ThreeCanvas` perlu `logarithmicDepthBuffer: true` dan `far` ~4000.

## Peraturan
- **`<PetaKredit />` wajib** apabila peta kelihatan ("© OpenStreetMap contributors", ODbL).
- Data dibuat sukarelawan. Banyak ketinggian bangunan dianggar (`g: 1`): jangan sebut sebagai fakta. Bandingkan mercu tanda dengan foto; rekod salah dibuang dengan `hide={[id]}`.
- Pelayan awam yang percuma: satu permintaan pada satu masa. Jika sibuk, tunggu dan cuba semula.
- Turun laju dari udara ke tanah: campur dua laluan kamera dengan `easeInOut`; `track()` terlajak ke bawah tanah.
