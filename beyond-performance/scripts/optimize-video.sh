#!/usr/bin/env bash
# Re-encode a video so it scrubs smoothly forwards AND backwards with scroll.
# Dense keyframes (every 4 frames) make reverse seeking cheap; audio is dropped
# (the film is always muted) and the moov atom is moved to the front for fast start.
#
#   ./scripts/optimize-video.sh path/to/your-original.mp4
#
# Writes public/assets/porsche.mp4. Requires ffmpeg.
set -euo pipefail
IN="${1:?usage: optimize-video.sh input.mp4}"
OUT="$(dirname "$0")/../public/assets/porsche.mp4"
ffmpeg -y -i "$IN" -an \
  -vf "scale='min(1920,iw)':-2" \
  -c:v libx264 -preset slow -crf 21 -profile:v high -pix_fmt yuv420p \
  -g 4 -keyint_min 4 -sc_threshold 0 -bf 0 \
  -movflags +faststart "$OUT"
echo "Wrote $OUT"
