#!/bin/bash
# Picture + karaoke subtitles + sound -> final.mp4, then the quality check.
#   bash episodes/2026-12-22_sword_in_stone/build_final.sh
# renders/partN.mp4 that already exist are reused: delete them after changing the animation (all ten take about 30 minutes on 4 cores).
set -e -o pipefail
EP=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$EP/../.." && pwd); export OUT=$EP/renders ENGINE=$ROOT/engine; mkdir -p "$OUT"
part() {                                                       # part i = frames i*365 .. i*365+364 at 30 fps
  cd "$ENGINE"; from=$(python3 -c "print($1*365/30)"); to=$(python3 -c "print(($1+1)*365/30)")
  node render.mjs episodes/sword_in_stone/episode.js "$OUT/part$1.tmp.mp4" --fps 30 --from "$from" --to "$to" > "$OUT/part$1.log" 2>&1 && mv "$OUT/part$1.tmp.mp4" "$OUT/part$1.mp4"
}
export -f part
for i in 0 1 2 3 4 5 6 7 8 9; do [ -f "$OUT/part$i.mp4" ] || echo $i; done | xargs -r -P 4 -I{} bash -c 'part {}'
for i in 0 1 2 3 4 5 6 7 8 9; do echo "file '$OUT/part$i.mp4'"; done > "$OUT/parts.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$OUT/parts.txt" -vf "ass=$EP/subs/subs.ass" -an -c:v libx264 -preset veryfast -crf 12 -pix_fmt yuv420p "$OUT/edit.mp4"
python3 "$ROOT/.claude/skills/ohm-qc-export/scripts/ohm_export.py" --video "$OUT/edit.mp4" --audio "$EP/audio/mix.wav" --crf 24 --out "$EP/final.mp4"      # crf 24: about 85 MB (GitHub takes files up to 100 MB)
cd "$EP" && python3 "$ROOT/.claude/skills/ohm-qc-export/scripts/ohm_qc.py" final.mp4 --sheet qc_sheet.jpg | tee qc_report.txt
