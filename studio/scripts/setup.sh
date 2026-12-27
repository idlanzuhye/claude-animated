#!/usr/bin/env bash
# One command for a fresh cloud container. Safe to run again: it only does what is missing.
#   bash studio/scripts/setup.sh              studio (about 1 minute)
#   bash studio/scripts/setup.sh --external   also mattypark's skill, which has no licence and so is not in this repo
#   bash studio/scripts/setup.sh --ghost      also ghost-editor (experimental on Linux)
set -euo pipefail
cd "$(dirname "$0")/../.."
command -v ffmpeg >/dev/null || { echo "ffmpeg tiada: sudo apt-get install -y ffmpeg"; exit 1; }

node_deps() { [ -d node_modules/remotion ] || npm ci --no-fund --no-audit --loglevel=error; }
python_deps() {
  .venv/bin/python -c "import faster_whisper, onnxruntime, librosa, phonemizer" 2>/dev/null && return
  python3 -m venv .venv
  .venv/bin/pip install -q --disable-pip-version-check -r requirements.txt
}
# 92 MB voice + 145 MB Whisper. Nothing larger is ever downloaded without asking.
models() {
  local m=.cache/models k=https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main
  local w=https://huggingface.co/Systran/faster-whisper-base/resolve/ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66
  mkdir -p $m/kokoro $m/whisper-base
  (cd $m && sha256sum -c --quiet ../../studio/models.sha256 2>/dev/null) && return
  local jobs=()
  get() { curl -fsSL --retry 3 "$1" -o "$2" & jobs+=($!); }
  get $k/onnx/model_quantized.onnx $m/kokoro/model.onnx
  get $k/tokenizer.json $m/kokoro/tokenizer.json
  for v in ef_dora em_alex; do get $k/voices/$v.bin $m/kokoro/$v.bin; done
  for f in config.json model.bin tokenizer.json vocabulary.txt; do get $w/$f $m/whisper-base/$f; done
  for j in "${jobs[@]}"; do wait "$j"; done
  (cd $m && sha256sum -c --quiet ../../studio/models.sha256)
}
node_deps & a=$!; python_deps & b=$!; models & c=$!
wait $a; wait $b; wait $c
for arg in "$@"; do case $arg in --external|--ghost) python3 vendor/sync.py "$arg" ;; esac; done
node studio/scripts/doctor.mjs
