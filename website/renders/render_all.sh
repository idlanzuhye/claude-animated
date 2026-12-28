#!/usr/bin/env bash
# Re-renders every image and the hero loop. ~45 min on 4 cores. Output: $OUT
set -e
cd "$(dirname "$0")"; OUT=${OUT:-/tmp/eyzii-render-out}; mkdir -p "$OUT"/{land,port}; PY=${PY:-python3}
r() { "$PY" render.py "$@" 2>&1 | grep --line-buffered -v WARN || true; }
if [ "${1:-all}" != video ]; then
  r lens   "$OUT/hero.png"          1920 1080 --spp 128 --exposure 1.2
  r lens   "$OUT/hero-mobile.png"   1080 1920 --spp 128 --exposure 1.2 --portrait
  r bottle "$OUT/bottle-tall.png"   720 1280 --spp 128 --portrait
  r clapper "$OUT/promo.png"        1280 1280 --spp 192
  r bottle "$OUT/product.png"       1280 1280 --spp 256
  r shop   "$OUT/story.png"         1280 1280 --spp 256
  r phone  "$OUT/social.png"        1280 1280 --spp 256 --screen "$OUT/bottle-tall.png"
  r shop   "$OUT/about.png"         2400 1350 --spp 192 --wide --exposure 1.1
  r cinema "$OUT/cinema.png"        2000 1125 --spp 192 --exposure 1.1
  r cinema "$OUT/cinema-mobile.png" 1080 1920 --spp 128 --exposure 1.1 --portrait
  r chair  "$OUT/chair.png"         2000 1125 --spp 192 --exposure 1.25
  r chair  "$OUT/chair-mobile.png"  1080 1920 --spp 128 --exposure 1.25 --portrait
fi
if [ "${1:-all}" != stills ]; then
  r lens "$OUT/land/%04d.png" 1440 810 --spp 24 --exposure 1.2 --frames 0:192/192
  r lens "$OUT/port/%04d.png" 640 1136 --spp 24 --exposure 1.2 --portrait --frames 0:192/192
fi
