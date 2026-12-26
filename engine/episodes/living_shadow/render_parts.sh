#!/bin/bash
# Renders the episode in 2-second parts, several at a time; finished parts are skipped (safe to run again).   ./render_parts.sh OUTDIR [WORKERS]
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; cd "$(dirname "$0")"; export OUT EXTRA
one() { a=$1; f=$(printf '%s/p_%02d.mp4' "$OUT" "$a"); [ -s "$f" ] && exit 0
  node render_ep.mjs main.js "$OUT/tmp_$a.mp4" --from $a --to $((a + 2)) $EXTRA > "$OUT/$a.log" 2>&1 && mv "$OUT/tmp_$a.mp4" "$f" && tail -1 "$OUT/$a.log" || echo "FAILED $a"; }
export -f one; seq 0 2 36 | xargs -P "$N" -I{} bash -c 'one {}'
