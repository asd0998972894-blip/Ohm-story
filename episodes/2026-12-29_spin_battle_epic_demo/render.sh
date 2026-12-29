#!/bin/bash
# Renders the epic-fight demo in parts, 4 at a time, joins them and adds the sound -> demo_epic.mp4
cd "$(dirname "$0")"; D=$PWD; mkdir -p renders; rm -f renders/p*.mp4; cd ../../engine
F=$(node --input-type=module -e "import{W}from'./shots/demo_epic_fight_data.js';console.log(Math.round(W.duration*30))"); N=8
for i in $(seq 0 $((N-1))); do echo "$i $((F*i/N)) $((F*(i+1)/N))"; done | xargs -P4 -L1 bash -c 'node render.mjs shots/demo_epic_fight.js '$D'/renders/p$0.mp4 --fps 30 --from $(python3 -c "print($1/30)") --to $(python3 -c "print($2/30)") > '$D'/renders/p$0.log 2>&1'
for i in $(seq 0 $((N-1))); do echo "file '$D/renders/p$i.mp4'"; done > $D/renders/list.txt; ffmpeg -v error -y -f concat -safe 0 -i $D/renders/list.txt -c copy $D/renders/video.mp4
python3 $D/build_audio.py && ffmpeg -v error -y -i $D/renders/video.mp4 -i $D/renders/mix.wav -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart $D/demo_epic.mp4 && echo OK
