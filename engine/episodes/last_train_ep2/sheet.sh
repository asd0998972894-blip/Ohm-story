#!/bin/bash
# quick contact sheet: ./sheet.sh s1 0.1,1,2 [cols]
S=${SHEETS:-/tmp/claude-0/s/062180480289/scratchpad}; n=$(echo $2 | tr ',' '\n' | wc -l); timeout 110 node render_ep.mjs $1.js $S/sh_$1.jpg --at $2 --cols ${3:-$n} --w 432 --h 768 && ffmpeg -v error -y -i $S/sh_$1.jpg -vf "scale='min(2000,iw)':-1" $S/sh_$1.png
