#!/bin/bash
# Renders this episode in 4-second parts, several at a time, and skips parts that are already finished (safe to run again).
#   ./render_parts.sh OUTDIR [WORKERS] [scene ...]      e.g. ./render_parts.sh ../../../episodes/2026-12-27_lie_comes_true/renders/parts 4 s1 s3
#   EXTRA="--w 270 --h 480" ./render_parts.sh /tmp/draft 4          a small, quick draft
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; shift 2; cd "$(dirname "$0")"
declare -A LEN=([s1a]=3.8333 [s1b]=2.2333 [s2]=11.3667 [s3a]=7.6667 [s3b]=2.8667 [s4]=13.8 [s5]=12.5667 [s6]=14.0333 [s7a]=3 [s7b]=2.7 [s7c]=6.8667 [s8]=11.2 [s9]=13.9 [s10]=13.9333)
one() { s=$1; a=$2; b=$3; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$a"); [ -s "$f" ] && exit 0
  node render_ep.mjs $s.js "$OUT/tmp_${s}_$a.mp4" --from $a --to $b $EXTRA > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT EXTRA
for s in ${@:-s1a s1b s2 s3a s3b s4 s5 s6 s7a s7b s7c s8 s9 s10}; do L=${LEN[$s]}; a=0; while (( $(echo "$a < $L" | bc) )); do b=$((a + 4)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 4)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
