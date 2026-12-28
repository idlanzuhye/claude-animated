# Idlan... jangan mengalah

Pidato 2:33, 9:16. Gaya `/stickman` (dakwat hitam, cat air, kertas lama), dilukis dengan kod. Suara: rakaman pengguna; tiada muzik atau SFX.
Pemidato bersongkok di pentas (mulut dan gerak tangan ikut suara), diselang broll kisah Idlan dan Amirah.
Objek yang dibawa dari awal ke akhir: **pelita** = harapan. Diberi kepada Amirah, beralih ke orang lain, akhirnya Idlan membawa pelitanya sendiri.

Kod: `src/idlan-amirah/` (`ink.ts` watak, `props.ts` latar dan prop, `scenes.ts` babak dengan masa mutlak).
Render semula: `.venv/bin/python projects/idlan-amirah/audio.py <vo.mp3>`, kemudian `npm run studio -- idlan-amirah render`, kecilkan `final.mp4` (x264 crf 23, maks 4.5 Mbps; asal 186 MB melebihi had GitHub), dan `qa deliver`. VO asal tidak disimpan dalam repo awam ini.
