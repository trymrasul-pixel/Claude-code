#!/bin/bash
# Render the whole film in chunks with N parallel headless-Chromium workers (resumable: delete out/*.done to redo).
cd "$(dirname "$0")"
FPS=30; TOTAL=2920; CH=${CH:-584}; N=${N:-3}
mkdir -p out
jobs_list=()
for ((s=0; s<TOTAL; s+=CH)); do e=$((s+CH)); ((e>TOTAL)) && e=$TOTAL; jobs_list+=("$s:$e"); done
run() { IFS=: read s e <<< "$1"; f=$(printf "out/chunk_%05d.mp4" $s); [ -f "$f.done" ] && return; node render.js range $s $e "$f" > "$f.log" 2>&1 && touch "$f.done"; }
export -f run
printf "%s\n" "${jobs_list[@]}" | xargs -P $N -I{} bash -c 'run {}'
echo ALL_DONE
