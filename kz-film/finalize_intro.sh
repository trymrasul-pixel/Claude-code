#!/bin/bash
# Prepend the opening titles to the film: picture (intro + film) and sound (intro soundtrack + film soundtrack).
# Needs out/intro_video.mp4 (QS="?intro" node render.js range 0 450 out/intro_video.mp4), out/video.mp4 and assets/intro_voice.mp3.
set -e; cd "$(dirname "$0")"
python3 tools/intro_audio.py
[ -f out/soundtrack.wav ] || python3 tools/audio.py
ffmpeg -v error -y -i out/intro_video.mp4 -i out/video.mp4 -i out/intro_soundtrack.wav -i out/soundtrack.wav \
  -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[v];[2:a][3:a]concat=n=2:v=0:a=1[a]" -map "[v]" -map "[a]" \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -profile:v high -r 30 -c:a aac -b:a 256k -ar 48000 -movflags +faststart \
  out/Uaqyt_sayahaty_intro_1080p.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames:format=duration -of compact out/Uaqyt_sayahaty_intro_1080p.mp4
