#!/usr/bin/env bash
# Join the rendered chunks, lay the final mix, encode the deliverable.
set -euo pipefail
cd "$(dirname "$0")/.."
ls build/chunks/c*.mp4 | sort -V | sed "s|^|file '$PWD/|; s|$|'|" > build/chunks.txt
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i build/chunks.txt -i build/mix.wav \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -tune film -pix_fmt yuv420p -r 30 \
  -profile:v high -level 4.1 -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart \
  -metadata title="Қазақ хандары" -metadata language=kaz "Qazaq_Khandary_1080p30.mp4"
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames -of compact "Qazaq_Khandary_1080p30.mp4"
