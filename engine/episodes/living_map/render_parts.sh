#!/bin/bash
# Renders this episode in short parts, several at a time, and skips parts that are already finished (safe to run again).
# Scenes and lengths come from times.js, so all parts together are exactly the length of the voice track.
#   ./render_parts.sh OUTDIR [WORKERS] [scene ...]        e.g. ./render_parts.sh ../../../episodes/2026-12-25_living_map/renders/parts 4 s1 s3
#   EXTRA="--w 270 --h 480" ./render_parts.sh /tmp/draft 4          a small, quick draft
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; shift 2; cd "$(dirname "$0")"; STEP=${STEP:-75}
one() { s=$1; a=$2; b=$3; i=$4; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$i"); [ -s "$f" ] && exit 0
  node render_ep.mjs $s.js "$OUT/tmp_${s}_$i.mp4" --from $a --to $b $EXTRA > "$OUT/${s}_$i.log" 2>&1 && mv "$OUT/tmp_${s}_$i.mp4" "$f" && echo "$s $i ok" || echo "FAILED $s $i"; }
export -f one; export OUT EXTRA
node -e "import('./times.js').then(({ T0A, ORDER }) => { const F = (x) => Math.round(x * 30), W = process.argv.slice(2), S = +process.argv[1]; ORDER.forEach((s, i) => { if (W.length && !W.includes(s)) return; const n = F(T0A[ORDER[i + 1]] ?? T0A.end) - F(T0A[s]), k = Math.max(1, Math.round(n / S)); for (let j = 0; j < k; j++) { const a = Math.round(n * j / k), b = Math.round(n * (j + 1) / k); console.log(s, (a / 30).toFixed(5), (b / 30).toFixed(5), j); } }); })" "$STEP" "$@" | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2 $3'
