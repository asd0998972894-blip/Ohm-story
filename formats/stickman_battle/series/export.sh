#!/usr/bin/env bash
# STICKMAN SERIES export: 1920x1080, 60 fps, H.264 + AAC, exactly SECONDS long.
# Two passes with a fixed size, so the clip stays under GitHub's 100 MB limit (150 s at 4900k = about 95 MB).
#   formats/stickman_battle/series/export.sh <video.mp4> <mix.wav> <final.mp4> [SECONDS=150] [VIDEO_KBPS=4900]
set -euo pipefail
V=$1; A=$2; O=$3; T=${4:-150}; K=${5:-4900}; L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
X=(-frames:v $((T * 60)) -c:v libx264 -profile:v high -preset medium -tune animation -b:v "${K}k" -maxrate 18M -bufsize 36M -passlogfile "$L/p" -color_primaries bt709 -color_trc bt709 -colorspace bt709)
F="fps=60,setsar=1,format=yuv420p"
ffmpeg -y -v error -i "$V" -map 0:v:0 -vf "$F" "${X[@]}" -pass 1 -an -f null -
ffmpeg -y -v error -i "$V" -i "$A" -map 0:v:0 -map 1:a:0 -vf "$F" "${X[@]}" -pass 2 -t "$T" -c:a aac -aac_pns 0 -aac_is 0 -b:a 192k -ar 48000 -ac 2 -movflags +faststart "$O"
echo "OK $O"
