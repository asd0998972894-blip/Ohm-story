#!/bin/bash
# Renders this episode in parts, several at a time, and skips finished parts (delete a part to redo it).
#   ./render_parts.sh OUTDIR [WORKERS] [wheel_split|fight ...]
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; shift 2; cd "$(dirname "$0")"
declare -A LEN=([wheel_split]=41.7 [fight]=61.8)
one() { f=$(printf '%s/%s_%02d.mp4' "$OUT" "$1" "$2"); [ -s "$f" ] && exit 0
  node render_ep.mjs $1.js "$OUT/tmp_$1_$2.mp4" --from $2 --to $3 > "$OUT/$1_$2.log" 2>&1 && mv "$OUT/tmp_$1_$2.mp4" "$f" && tail -1 "$OUT/$1_$2.log" || echo "FAILED $1 $2"; }
export -f one; export OUT
for s in ${@:-fight wheel_split}; do L=${LEN[$s]}; a=0; while (( $(echo "$a < $L" | bc) )); do b=$((a + 6)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 6)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
