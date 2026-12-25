#!/bin/bash
# Renders both shots in 4-second parts, several at a time, and skips parts that are already finished (safe to run again).
#   ./render_parts.sh OUTDIR [WORKERS]
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; cd "$(dirname "$0")/../.."
one() { f=$(printf '%s/%s_%02d.mp4' "$OUT" "$1" "$2"); [ -s "$f" ] && exit 0
  node render.mjs episodes/spin_battle_ep3/$1.js "$OUT/tmp_$1_$2.mp4" --from $2 --to $3 > "$OUT/$1_$2.log" 2>&1 && mv "$OUT/tmp_$1_$2.mp4" "$f" || echo "FAILED $1 $2"; }
export -f one; export OUT
for x in "wheel_split 46.05" "fight 56.3"; do set -- $x; a=0; while (( $(echo "$a < $2" | bc) )); do b=$((a + 4)); (( $(echo "$b > $2" | bc) )) && b=$2; echo "$1 $a $b"; a=$((a + 4)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
