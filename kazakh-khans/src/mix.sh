#!/usr/bin/env bash
# Final audio: narration untouched in timing/speed; score ducked under the
# voice with a sidechain compressor; two-pass linear loudness to -15 LUFS.
set -euo pipefail
cd "$(dirname "$0")/.."
FG="[0:a]aresample=48000,highpass=f=70,acompressor=threshold=0.125:ratio=2.5:attack=8:release=120:makeup=1.6,asplit=2[v][key];\
[1:a]aresample=48000,volume=0.37[m];\
[m][key]sidechaincompress=threshold=0.03:ratio=5:attack=25:release=420:makeup=1[md];\
[v]pan=stereo|c0=c0|c1=c0[vs];\
[vs][md]amix=inputs=2:duration=longest:normalize=0,atrim=0:80.6,afade=t=out:st=79.8:d=0.8"
ffmpeg -hide_banner -y -i assets/narration.mp3 -i build/music.wav -filter_complex "$FG,loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json" -f null - 2> build/ln.txt
read I TP LRA TH OFF < <(python3 - <<'P'
import json,re
s=open("build/ln.txt").read(); j=json.loads(s[s.rindex("{"):s.rindex("}")+1])
print(j["input_i"],j["input_tp"],j["input_lra"],j["input_thresh"],j["target_offset"])
P
)
ffmpeg -hide_banner -loglevel error -y -i assets/narration.mp3 -i build/music.wav -filter_complex \
 "$FG,loudnorm=I=-15:TP=-1.5:LRA=11:measured_I=$I:measured_TP=$TP:measured_LRA=$LRA:measured_thresh=$TH:offset=$OFF:linear=true,aresample=48000" \
 -c:a pcm_s16le build/mix.wav
ffmpeg -hide_banner -i build/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -A8 "Integrated loudness" | grep -E "I:|Peak:"
