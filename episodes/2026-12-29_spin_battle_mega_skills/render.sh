#!/bin/bash
# Renders the six mega-skill shots in 6-second parts, 4 at a time (finished parts are kept), joins them, adds the sound and
# writes two clips small enough for the repo: mega_1.mp4 (race, power, weapon) and mega_2.mp4 (pet, ult, combo).
cd "$(dirname "$0")"; E=$PWD; mkdir -p renders/parts; cd ../../engine
node --input-type=module -e "
import{SKILLS}from'./lib/skills/defs.js';import{megaWarp}from'./lib/skills/mega_data.js';
let n=0;for(const w of['race','power','weapon','pet','ult','combo']){const F=Math.round(Object.values(SKILLS).filter(s=>s.wheel===w).reduce((t,s)=>t+megaWarp(s).duration,0)*30);for(let a=0;a<F;a+=180)console.log(String(n++).padStart(3,'0'),w,a/30,Math.min(F,a+180)/30);}" > $E/renders/parts.txt
xargs -P4 -L1 bash -c 'P='$E'/renders/parts/$0; [ -f $P.ok ] || { node render.mjs shots/skills_$1.js $P.mp4 --fps 30 --w 720 --h 1280 --from $2 --to $3 > $P.log 2>&1 && touch $P.ok; }' < $E/renders/parts.txt
[ $(ls $E/renders/parts/*.ok | wc -l) = $(wc -l < $E/renders/parts.txt) ] || { echo "some parts failed"; exit 1; }
python3 $E/build_audio.py || exit 1
cd $E/renders; CUT=$(cat cut.txt)
ls $PWD/parts/*.mp4 | sed "s/.*/file '&'/" > list.txt; ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy video.mp4 && ffmpeg -v error -y -i video.mp4 -i mix.wav -c:v copy -c:a aac -b:a 192k -shortest full.mp4
enc() { for p in 1 2; do ffmpeg -v error -y $1 -i full.mp4 -c:v libx264 -preset medium -b:v 2300k -maxrate 4500k -bufsize 7000k -pix_fmt yuv420p -pass $p -passlogfile p$3 -c:a aac -b:a 128k -movflags +faststart $2; done; }
enc "-t $CUT" ../mega_1.mp4 1 & enc "-ss $CUT" ../mega_2.mp4 2 & wait; touch done
