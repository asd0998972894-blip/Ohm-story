#!/bin/bash
# Joins renders/edit.mp4 and audio/mix.wav into final.mp4 (under 100 MB so that it fits in the repo).
cd "$(dirname "$0")"; ffmpeg -v error -y -i renders/edit.mp4 -i audio/mix.wav -map 0:v -map 1:a -shortest -c:v libx264 -preset medium -crf 20 -maxrate 5000k -bufsize 10000k -profile:v high -level 4.2 -pix_fmt yuv420p -g 60 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -ar 48000 -movflags +faststart final.mp4 && ls -la final.mp4
