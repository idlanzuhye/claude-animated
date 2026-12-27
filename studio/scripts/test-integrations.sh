#!/usr/bin/env bash
# Exercises each integrated source with real work, not just "the file exists". Needs output/demo-eyzii.
# Results: build/integration/results.tsv
set -uo pipefail
cd "$(dirname "$0")/../.."
R=$PWD; T=$R/build/integration; S=$R/.claude/skills; PY=$R/.venv/bin/python
V=$R/output/demo-eyzii/demo-eyzii.mp4; [ -f "$V" ] || V=$R/build/demo-eyzii/final.mp4
rm -rf "$T"; mkdir -p "$T"
t() { # name, command: a function that must succeed and prints one line of evidence
  local out; if out=$("$2" 2>"$T/$1.log"); then printf 'LULUS\t%s\t%s\n' "$1" "$(tail -1 <<<"$out")" >"$T/$1.tsv"
  else printf 'GAGAL\t%s\t%s\n' "$1" "$(tail -1 <<<"$out") $(tail -c 200 "$T/$1.log" | tr '\n\t' '  ')" >"$T/$1.tsv"; fi; }
probe() { ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,nb_frames -of csv=p=0 "$1"; }

# every name the Three.js skills import from "three" must exist in the installed version
three_imports() { node --input-type=module -e '
  import * as T from "three"; import * as W from "three/webgpu"; import * as L from "three/tsl"; import fs from "node:fs"; import path from "node:path";
  const m = {three: T, "three/webgpu": W, "three/tsl": L}; const [dir, pkg] = process.argv.slice(1); let n = 0; const bad = new Set();
  for (const d of fs.readdirSync(dir)) { const f = path.join(dir, d, ".vendored.json"); if (!fs.existsSync(f) || JSON.parse(fs.readFileSync(f)).repo !== pkg) continue;
    for (const x of fs.readdirSync(path.join(dir, d), {recursive: true})) if (x.endsWith(".md")) for (const [, names, from] of fs.readFileSync(path.join(dir, d, x), "utf8").matchAll(/import\s*\{([^}]+)\}\s*from\s*["\x27](three(?:\/webgpu|\/tsl)?)["\x27]/g))
      for (const s of names.replace(/\/\/.*$/gm, "").split(",")) { const k = s.trim().split(/\s+as\s+/)[0].replace(/^type\s+/, ""); if (/^\w+$/.test(k)) { n++; if (!(k in m[from])) bad.add(d + ":" + k); } } }
  console.log(`${n} import disemak terhadap three r${T.REVISION}, tiada: ${[...bad].join(" ") || "0"}`); process.exit(n ? 0 : 1);' "$S" "$1"; }
openaec() { three_imports OpenAEC-Foundation/Three.js-Claude-Skill-Package; }
cloudai() { three_imports CloudAI-X/threejs-skills; }
iart() { mkdir -p "$T/lt" && cd "$T/lt" && cp "$S/lower-thirds/templates/lower-third.html" page.html \
  && CHROME_PATH=/opt/pw-browsers/chromium node "$S/lower-thirds/scripts/render.mjs" page.html card.webm >&2 && echo "lower-thirds -> $(probe card.webm) (alpha)"; }
iart_js() { node "$S/javascript-animation/scripts/render.mjs" --help >&2; ls "$S/javascript-animation/templates" | head -1; }
bart() { printf '[{"t":4.61,"type":"scene_cut","desc":"a"},{"t":9.23,"type":"movement","desc":"b"},{"t":22.5,"type":"reveal","desc":"c"}]' >"$T/cues.json"
  "$PY" "$S/sound-effects/scripts/sound_pass.py" --video "$V" --cues "$T/cues.json" --music .cache/music/1168.mp3 --manifest "$S/sound-effects/sfx/manifest.json" --out "$T/bart" >&2 \
  && [ -s "$T/bart/after.mp4" ] && grep -h -m1 FINAL "$T"/bart/SOUND.md; }
matty() { [ -d "$S/motion-video-director" ] || { echo "tidak dipasang (npm run setup -- --external)"; return 1; }
  bash "$S/motion-video-director/scripts/preflight.sh" >"$T/matty.txt"; echo "preflight: $(grep -c ✅ "$T/matty.txt") ada, $(grep -c ❌ "$T/matty.txt") tiada (kebanyakannya pilihan)"; grep -q '✅ ffmpeg' "$T/matty.txt"; }
awesome() { node -e 'const d=JSON.parse(require("fs").readFileSync("vendor/library/awesome-video-skills/data/skills.json"));console.log(d.skills.length+" repo dalam katalog")'; }
ychoi() { cd "$T" && ffmpeg -v error -y -i "$V" -t 3 -vf "fps=10,scale=480:-1:flags=lanczos" y.gif && ffmpeg -v error -y -i "$V" -vn -acodec libmp3lame -q:a 2 y.mp3 \
  && ffmpeg -v error -y -i "$V" -ss 00:00:05 -vframes 1 y.jpg && echo "resipi GIF, MP3, thumbnail: $(du -ch y.gif y.mp3 y.jpg | tail -1 | cut -f1)"; }
kajisho() { npx ffmpeg-skill edit "$V" -o "$T/k.mp4" --from 9 --to 14 --frame 1:1 --lufs -14 --overwrite >&2 && npx ffmpeg-skill check "$V" --platform tiktok >"$T/check.txt"; local c=$?
  echo "edit 1:1 -> $(probe "$T/k.mp4"); check tiktok kod $c"; [ $c = 0 ]; }
hyperframes() { cd "$T" && HYPERFRAMES_SKIP_SKILLS=1 npx --prefix "$R" hyperframes init hf --example=blank --resolution=portrait --non-interactive --skip-skills >&2 && cd hf \
  && PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx --prefix "$R" hyperframes render --output "$T/hf.mp4" >&2 && echo "render -> $(probe "$T/hf.mp4")"; }
motionclone() { command -v nvidia-smi >/dev/null && { echo "GPU ada: boleh dinilai semula"; return 0; }; echo "tiada GPU NVIDIA; perlu CUDA 11.8 + model >5 GB"; return 1; }

t openaec-threejs openaec & t cloudai-threejs cloudai & t awesome-video-skills awesome & t ychoi-ffmpeg ychoi & t mattypark-motion matty & t motionclone motionclone & wait
t iart-motion-skills iart & t kajisho-ffmpeg kajisho & wait
t bart-motion-graphics bart & t hyperframes hyperframes & wait
cat "$T"/*.tsv | tee "$T/results.txt"
