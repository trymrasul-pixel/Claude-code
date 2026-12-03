#!/bin/bash
# Renders the whole film in N parallel chunks, then concatenates them. Usage: ./render_all.sh [workers]
cd "$(dirname "$0")"; N=${1:-3}; TOTAL=2920; mkdir -p out/chunks; rm -f out/chunks/*.mp4
step=$(( (TOTAL + N - 1) / N ))
for ((k=0; k<N; k++)); do a=$((k*step)); b=$(( (k+1)*step < TOTAL ? (k+1)*step : TOTAL ))
  node render.js range $a $b out/chunks/c$k.mp4 2>&1 | grep -v "GL Driver" > out/chunks/c$k.log & done
wait
for ((k=0; k<N; k++)); do echo "file 'c$k.mp4'"; done > out/chunks/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/chunks/list.txt -c copy out/video.mp4 && echo "video done"
