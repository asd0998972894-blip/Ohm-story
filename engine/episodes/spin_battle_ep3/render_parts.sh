#!/bin/bash
# Renders EP3 in 4-second parts, 4 at a time; finished parts are skipped, so it is safe to run again.   ./render_parts.sh OUTDIR [WORKERS]
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; cd "$(dirname "$0")"; HERE=$PWD
declare -A LEN=([wheel_split]=39.6 [fight]=65.9)
one() { s=$1; a=$2; b=$3; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$a"); [ -s "$f" ] && exit 0
  node ../gravity_gone/render_ep.mjs "$HERE/$s.js" "$OUT/tmp_${s}_$a.mp4" --from $a --to $b > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT HERE
for s in wheel_split fight; do L=${LEN[$s]}; a=0; while (( $(echo "$a < $L" | bc) )); do b=$((a + 4)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 4)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
