#!/bin/bash
# Render the picture in 4 parallel segments and join them (frames are a pure function of t, so the seams are exact).
cd "$(dirname "$0")"
segs="0 12 12 24 24 36 36 47.5"
set -- $segs; i=0
while [ $# -gt 0 ]; do node film/render.mjs video renders/seg$i.mp4 $1 $2 > renders/seg$i.log 2>&1 & shift 2; i=$((i+1)); done
wait
: > renders/list.txt; for k in 0 1 2 3; do echo "file 'seg$k.mp4'" >> renders/list.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i renders/list.txt -c copy renders/picture.mp4
tail -qn1 renders/seg*.log; ffprobe -v error -count_frames -show_entries stream=nb_read_frames -of csv=p=0 renders/picture.mp4
