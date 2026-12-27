#!/bin/bash
# Renders this episode in 4-second parts, several at a time, and skips parts that are already finished (safe to run again).
#   ./render_parts.sh OUTDIR [WORKERS] [scene ...]      e.g. ./render_parts.sh ../../../episodes/2026-12-27_dragon_moon/renders/parts 4 s1 s3
#   EXTRA="--w 270 --h 480" ./render_parts.sh /tmp/draft 4          a small, quick draft
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; shift 2; cd "$(dirname "$0")"
declare -A LEN=([s1]=5.9 [s2]=12.0 [s2b]=2.2 [s3]=8.8 [s4a]=6.3 [s4b]=7.8 [s5]=21.4 [s6]=11.8 [s7a]=6.0 [s7b]=9.6 [s8]=12.1 [s8b]=3.3 [s9]=13.4)
one() { s=$1; a=$2; b=$3; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$a"); [ -s "$f" ] && exit 0
  node render_ep.mjs $s.js "$OUT/tmp_${s}_$a.mp4" --from $a --to $b $EXTRA > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT EXTRA
for s in ${@:-s1 s2 s2b s3 s4a s4b s5 s6 s7a s7b s8 s8b s9}; do L=${LEN[$s]}; a=0; while (( $(echo "$a < $L" | bc) )); do b=$((a + 4)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 4)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
