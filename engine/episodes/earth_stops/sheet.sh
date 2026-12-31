#!/bin/bash
# quick contact sheet: ./sheet.sh s1 0.1,1,2 [cols]      (SHEETS = folder for the pictures)
S=${SHEETS:-/tmp/claude-0/s/261634716426/scratchpad/sh}; n=$(echo $2 | tr ',' '\n' | wc -l); cd "$(dirname "$0")"; timeout 170 node render_ep.mjs $1.js $S/sh_$1.jpg --at $2 --cols ${3:-$n} --w ${PW:-432} --h ${PH:-768} && ffmpeg -v error -y -i $S/sh_$1.jpg -vf "scale='min(2000,iw)':-1" $S/sh_$1.png
