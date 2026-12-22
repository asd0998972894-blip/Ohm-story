#!/usr/bin/env bash
# STICKMAN SERIES export: 1920x1080, 60 fps, H.264 + AAC, exactly SECONDS long.
#   formats/stickman_battle/series/export.sh <video.mp4> <mix.wav> <final.mp4> [SECONDS=150] [CRF=20]
set -euo pipefail
V=$1; A=$2; O=$3; T=${4:-150}; CRF=${5:-20}
ffmpeg -y -v error -i "$V" -i "$A" -map 0:v:0 -map 1:a:0 -vf "fps=60,setsar=1,format=yuv420p" -frames:v $((T * 60)) -t "$T" \
  -c:v libx264 -profile:v high -preset medium -crf "$CRF" -maxrate 20M -bufsize 40M -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart "$O"
echo "OK $O"
