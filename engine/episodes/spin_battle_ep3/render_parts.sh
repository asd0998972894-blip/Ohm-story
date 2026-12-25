#!/bin/bash
# Renders EP3 in 4-second parts, several at a time; finished parts are skipped.   ./render_parts.sh OUTDIR [WORKERS]
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; cd "$(dirname "$0")"
one() { s=$1; a=$2; b=$3; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$a"); [ -s "$f" ] && exit 0
  node render_ep.mjs $s.js "$OUT/tmp_${s}_$a.mp4" --from $a --to $b $EXTRA > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT EXTRA
for x in wheel_split:41.95 fight:57.1; do s=${x%:*}; L=${x#*:}; a=0; while (( $(echo "$a < $L" | bc) )); do b=$((a + 4)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 4)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
