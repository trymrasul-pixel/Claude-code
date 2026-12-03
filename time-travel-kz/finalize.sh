#!/bin/bash
# Concatenate rendered chunks, mux the soundtrack, export the final 1920x1080 / 30 fps MP4.
set -e; cd "$(dirname "$0")"
[ -f out/soundtrack.wav ] || python3 audio.py
ls out/chunk_*.mp4 | sort | sed "s/^out\//file '/; s/$/'/" > out/list.txt
ffmpeg -y -v error -f concat -safe 0 -i out/list.txt -i out/soundtrack.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -t 97.33 -movflags +faststart \
  "out/Uaqyt_sayahaty.mp4"
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact out/Uaqyt_sayahaty.mp4
