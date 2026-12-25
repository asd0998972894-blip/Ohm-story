#!/bin/bash
# Renders this episode in 4-second parts, several at a time, and skips finished parts (safe to run again; delete a part to redo it).
#   ./render_parts.sh OUTDIR [WORKERS] [shot ...]
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; shift 2; cd "$(dirname "$0")/../.."
declare -A LEN=([wheel_split]=41.1 [fight]=56.8)
one() { s=$1; a=$2; b=$3; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$a"); [ -s "$f" ] && exit 0
  node render.mjs episodes/spin_battle_ep3/$s.js "$OUT/tmp_${s}_$a.mp4" --from $a --to $b > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT
for s in ${@:-wheel_split fight}; do L=${LEN[$s]}; a=0; while (( $(echo "$a < $L" | bc) )); do b=$((a + 4)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 4)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
