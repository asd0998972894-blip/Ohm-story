#!/bin/bash
# Assemble edit.mp4: 21 shot renders -> concat -> fade to black at the end -> burn Thai subs/hook/title (Loma) -> mux mix_master.wav (mix.wav +1.4 dB, 4x-oversampled limiter: -14 LUFS, TP < -1)
set -e
cd "$(dirname "$0")"
: > renders/list.txt
for i in $(seq -w 1 21); do echo "file 'shot$i.mp4'" >> renders/list.txt; done
ffmpeg -loglevel error -y -f concat -safe 0 -i renders/list.txt -i mix_master.wav \
  -map 0:v -map 1:a -vf "fade=t=out:st=91.25:d=0.6,ass=subs.ass" -r 30 \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 \
  -t 93.5 -movflags +faststart edit.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 edit.mp4
