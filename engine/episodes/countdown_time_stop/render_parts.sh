#!/bin/bash
# Renders this episode in 4-second parts, several at a time, and skips parts that are already finished (safe to run again).
#   ./render_parts.sh OUTDIR [WORKERS] [scene ...]      e.g. ./render_parts.sh ../../../episodes/2026-12-23_countdown_time_stop/renders/parts 4 s1 s3
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; shift 2; cd "$(dirname "$0")"
declare -A LEN=([s1]=4.1 [s2]=17.5 [s3]=20.2 [s4]=19.1 [s5]=2.5 [s6]=27.8 [s7]=6.0 [s7w]=8.0 [s7b]=10.7 [s8]=18.7)   # end of each piece on its own clock; s7b = the rest of s7.js after the wishes (s7w)
declare -A FROM=([s7b]=6.0); ALL="s1 s2 s3 s4 s5 s6 s7 s7w s7b s8"
one() { s=$1; a=$2; b=$3; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$a"); [ -s "$f" ] && exit 0
  node render_ep.mjs ${s/s7b/s7}.js "$OUT/tmp_${s}_$a.mp4" --from $a --to $b > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT
pieces() { for s in $@; do L=${LEN[$s]}; a=${FROM[$s]:-0}; a=${a%.0}; while (( $(echo "$a < $L" | bc) )); do b=$((a + 4)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 4)); done; done; }
pieces $ALL | while read s a b; do printf "file '%s_%02d.mp4'\n" "$s" "$a"; done > "$OUT/list.txt"      # the order for joining them (ffmpeg -f concat)
pieces ${@:-$ALL} | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
