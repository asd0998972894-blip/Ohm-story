#!/bin/bash
# Renders the four shots in 5-second parts, 4 at a time (finished parts are kept; delete renders/parts/<shot>_* to redo a shot), and joins them into renders/edit.mp4.
cd "$(dirname "$0")"; E=$PWD; mkdir -p renders/parts; cd ../../../engine; D=episodes/spin_battle_ss1_r1m2
node --input-type=module -e "
import{LEN}from'./$D/vo_cues.js';import{DURATION}from'./$D/fight_data.js';
['open','wheel','fight','end'].forEach((s,i)=>{const F=Math.round((LEN[s]??DURATION)*30);for(let a=0;a<F;a+=150)console.log(s,String(i)+String(a).padStart(5,'0'),a/30,Math.min(F,a+150)/30);});" > $E/renders/parts.txt
xargs -P4 -L1 bash -c 'P='$E'/renders/parts/$0_$1; [ -f $P.ok ] || { node render.mjs '$D'/$0.js $P.mp4 --fps 30 --from $2 --to $3 > $P.log 2>&1 && touch $P.ok; }' < $E/renders/parts.txt
cd $E/renders; n=0; : > list.txt; while read s k a b; do [ -f parts/${s}_$k.ok ] || { echo "failed ${s}_$k"; n=1; }; echo "file '$PWD/parts/${s}_$k.mp4'" >> list.txt; done < parts.txt; [ $n = 0 ] || exit 1
ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy edit.mp4 && ffprobe -v error -show_entries stream=nb_frames,duration,width,height -of csv=p=0 edit.mp4
# final file: under 100 MB so that it fits in the repo and uploads quickly
cd $E; ffmpeg -v error -y -i renders/edit.mp4 -i audio/mix.wav -map 0:v -map 1:a -shortest -c:v libx264 -preset medium -crf 20 -maxrate 5200k -bufsize 10400k -profile:v high -level 4.2 -pix_fmt yuv420p -g 60 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -ar 48000 -movflags +faststart final.mp4 && ls -la final.mp4
