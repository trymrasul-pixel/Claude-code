#!/usr/bin/env bash
# Render the high-bitrate master, then make the broadcast-safe delivery files.
# Remotion writes full-range (yuvj420p) H.264 at ~39 Mbit/s; school/projector PCs are
# safer with limited-range BT.709, High@4.1, capped at 24 Mbit/s. Audio is copied bit-exact.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p out/master output
npx remotion render src/index.ts Documentary out/master/QYQYQ_MASTER_crf17.mp4 --audio-codec=aac --audio-bitrate=320k
ffmpeg -hide_banner -v error -y -i out/master/QYQYQ_MASTER_crf17.mp4 \
  -vf "scale=in_range=full:out_range=tv:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf 16 -maxrate 24M -bufsize 48M -profile:v high -level 4.1 -tune film \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a copy -movflags +faststart output/QYQYQ_FINAL.mp4
ffmpeg -hide_banner -v error -y -i output/QYQYQ_FINAL.mp4 -vf "scale=960:540:flags=lanczos" \
  -c:v libx264 -preset slow -crf 22 -profile:v high -level 4.0 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 160k -movflags +faststart output/QYQYQ_PREVIEW.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt -show_entries format=duration -of compact output/QYQYQ_FINAL.mp4
