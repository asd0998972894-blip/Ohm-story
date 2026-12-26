#!/bin/bash
# Renders the six catalogue shots in 6-second parts, 4 at a time, then joins them (renders/video.mp4)
cd "$(dirname "$0")"; E=$PWD; cd ../../engine
node --input-type=module -e "
import{SKILLS}from'./lib/skills/defs.js';import{timeWarp}from'./lib/brawl.js';
const W=(s)=>timeWarp({stops:[...(s.hits||[]).filter(h=>h[3]>=0.9&&h[0]<s.d).map(h=>[h[0],h[3]>=1.5?0.12:0.06]).filter((h,i,L)=>!i||h[0]-L[i-1][0]>0.12)],slow:s.slow||[],end:s.d});
let n=0;for(const w of['race','power','weapon','pet','ult','combo']){const F=Math.round(Object.values(SKILLS).filter(s=>s.wheel===w).reduce((t,s)=>t+W(s).duration+0.12,0)*30);for(let a=0;a<F;a+=180)console.log(String(n++).padStart(3,'0'),w,a/30,Math.min(F,a+180)/30);}" > $E/renders/parts.txt
xargs -P4 -L1 bash -c 'node render.mjs shots/skills_$1.js '$E'/renders/parts/$0.mp4 --fps 30 --w 720 --h 1280 --from $2 --to $3 > '$E'/renders/parts/$0.log 2>&1' < $E/renders/parts.txt
ls $E/renders/parts/*.mp4 | sed "s/.*/file '&'/" > $E/renders/list.txt; ffmpeg -v error -y -f concat -safe 0 -i $E/renders/list.txt -c copy $E/renders/video.mp4 && touch $E/renders/done
