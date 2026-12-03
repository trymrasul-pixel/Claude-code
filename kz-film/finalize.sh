#!/bin/bash
# Mux the rendered picture with the soundtrack (narration untouched + score/SFX) into the delivery MP4.
cd "$(dirname "$0")"
python3 tools/audio.py
ffmpeg -v error -y -i out/video.mp4 -i out/soundtrack.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 \
  -movflags +faststart -t 97.333 out/Uaqyt_sayahaty_2_5D_1080p.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames:format=duration -of compact out/Uaqyt_sayahaty_2_5D_1080p.mp4
