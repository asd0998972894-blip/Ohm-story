#!/usr/bin/env bash
# Short = renders/short.mp4 + the cover as the last 0.3 s (so it can be picked as the cover frame in the YouTube app) + mix.wav
set -euo pipefail; cd "$(dirname "$0")"
ffmpeg -y -v error -i ../renders/short.mp4 -loop 1 -framerate 60 -t 0.3 -i cover.jpg -i mix.wav -filter_complex "[0:v]setsar=1,format=yuv420p[a];[1:v]scale=1080:1920:out_range=tv,setsar=1,format=yuv420p[b];[a][b]concat=n=2:v=1:a=0,fps=60[v]" -map "[v]" -map 2:a -frames:v 3498 -t 58.3 \
  -c:v libx264 -profile:v high -preset medium -tune animation -crf 21 -maxrate 11M -bufsize 22M -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart final.mp4
