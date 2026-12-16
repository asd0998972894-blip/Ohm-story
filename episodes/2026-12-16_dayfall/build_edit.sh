#!/usr/bin/env bash
# Join the rendered shots, burn the Thai subtitles, fade in/out -> edit.mp4; then export + QC.
set -euo pipefail
EP="$(cd "$(dirname "$0")" && pwd)"; cd "$EP"
FONTS="$EP/../../engine/assets/fonts"; QC="$EP/../../.claude/skills/ohm-qc-export/scripts"
ls renders/shots/s[0-9]*.mp4 | sort | sed "s#^#file '$EP/#; s#\$#'#" > renders/concat.txt
ffmpeg -v error -y -f concat -safe 0 -i renders/concat.txt -c copy renders/joined.mp4
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 renders/joined.mp4)
ffmpeg -v error -y -i renders/joined.mp4 -vf "fade=t=in:st=0:d=0.4,fade=t=out:st=$(echo "$DUR - 1.6" | bc):d=1.6,subtitles=subs.ass:fontsdir=$FONTS" \
  -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -an renders/edit.mp4
python3 "$QC/ohm_export.py" --video renders/edit.mp4 --audio mix.wav --out renders/final.mp4
python3 "$QC/ohm_qc.py" renders/final.mp4 --sheet qc_sheet.jpg | tee qc_report.txt
