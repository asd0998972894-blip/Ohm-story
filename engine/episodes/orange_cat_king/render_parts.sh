#!/bin/bash
# Renders this episode in 4-second parts, several at a time, and skips parts that are already finished (safe to run again).
#   ./render_parts.sh OUTDIR [WORKERS] [scene ...]      e.g. ./render_parts.sh ../../../episodes/2026-12-24_orange_cat_king/renders/parts 4 s1 s3
#   EXTRA="--w 270 --h 480 --fps 10" ./render_parts.sh /tmp/draft 4          a small, quick draft
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; shift 2; cd "$(dirname "$0")/../gravity_gone"
declare -A LEN=([s1]=4.3 [s2a]=2.15 [s2b]=11.15 [s3]=8.4 [s4a]=9.45 [s4b]=5.9 [s5a]=11.4 [s5b]=8.2 [s6a]=2.45 [s6b]=3.0 [s6c]=3.0 [s6d]=3.5 [s7a]=7.53 [s7b]=12.97 [s8a]=10.1 [s8b]=9.8 [s9]=6.7)
one() { s=$1; a=$2; b=$3; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$a"); [ -s "$f" ] && exit 0
  node render_ep.mjs ../orange_cat_king/$s.js "$OUT/tmp_${s}_$a.mp4" --from $a --to $b $EXTRA > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT EXTRA
for s in ${@:-s1 s2a s2b s3 s4a s4b s5a s5b s6a s6b s6c s6d s7a s7b s8a s8b s9}; do L=${LEN[$s]}; a=0; while (( $(echo "$a < $L" | bc) )); do b=$((a + 4)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 4)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
