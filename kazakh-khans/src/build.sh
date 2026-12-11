#!/usr/bin/env bash
# Full pipeline. Needs: python3 (numpy, opencv-python-headless, scipy, onnxruntime, pillow), ffmpeg,
# and the Depth Anything ViT-S ONNX model (github.com/fabio-sim/Depth-Anything-ONNX, v1.0.0).
set -euo pipefail
cd "$(dirname "$0")/.."
MODEL=${1:?path to depth_anything_vits14.onnx}
python3 src/depth.py "$MODEL"
python3 src/fix_flags.py
python3 src/music.py
src/mix.sh
for k in 0 1 2 3; do python3 src/render.py chunk $k 4 & done; wait
src/assemble.sh
