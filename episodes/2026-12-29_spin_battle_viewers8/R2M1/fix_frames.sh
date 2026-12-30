#!/bin/bash
# Renders single frames of the fight again, puts them into renders/edit.mp4's picture and encodes final.mp4 (used after the broken-pixel filter was added to fight.js: no need to render the whole fight again).
# usage: ./fix_frames.sh 1676 1848 ...   (frame numbers of renders/edit.mp4; run after render.sh)
cd "$(dirname "$0")"; E=$PWD; F0=1362; mkdir -p renders/fix; cd ../../../engine   # F0 = first frame of the fight
printf '%s\n' "$@" | xargs -P4 -I{} bash -c 'f=$(({}-'$F0')); node render.mjs episodes/spin_battle_ss1_r2m1/fight.js '$E'/renders/fix/{}.mp4 --fps 30 --from $(node -p "$f/30") --to $(node -p "($f+1)/30") > '$E'/renders/fix/{}.log 2>&1 || echo failed {}'
cd $E; in=(-i renders/edit.mp4 -i audio/mix.wav); g=""; last="0:v"; k=2
for n in "$@"; do in+=(-loop 1 -framerate 30 -i renders/fix/$n.png); ffmpeg -v error -y -i renders/fix/$n.mp4 -frames:v 1 renders/fix/$n.png || exit 1; g+="[$last][$k:v]overlay=enable='eq(n,$n)':shortest=0:format=yuv420[v$k];"; last="v$k"; k=$((k+1)); done
ffmpeg -v error -y "${in[@]}" -filter_complex "${g%;}" -map "[$last]" -map 1:a -frames:v 4292 -t 143.0667 -c:v libx264 -preset medium -crf 20 -maxrate 5000k -bufsize 10000k -profile:v high -level 4.2 -pix_fmt yuv420p -g 60 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -ar 48000 -movflags +faststart final.mp4 && ls -la final.mp4
