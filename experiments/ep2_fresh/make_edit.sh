#!/bin/bash
# picture + burned-in subtitles + mix -> edit.mp4
cd "$(dirname "$0")"
ffmpeg -y -loglevel error -i renders/picture.mp4 -i renders/mix.wav -map 0:v -map 1:a -vf "ass=subs.ass" \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart renders/edit.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 renders/edit.mp4
