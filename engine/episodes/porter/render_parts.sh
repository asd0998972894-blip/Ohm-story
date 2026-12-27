#!/bin/bash
# Renders this episode in 4-second parts, several at a time, and skips parts that are already finished (safe to run again).
#   ./render_parts.sh OUTDIR [WORKERS] [scene ...]      e.g. ./render_parts.sh ../../../episodes/2026-12-27_porter/renders/parts 4 s1 s3
#   EXTRA="--w 270 --h 480" ./render_parts.sh /tmp/draft 4          a small, quick draft
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}; shift 2; cd "$(dirname "$0")"
declare -A LEN=([s1]=7.2333 [s2]=11.6333 [s3]=11.2667 [s4a]=7.7667 [s4b]=3.3667 [s5]=13.1 [s6]=11.8667 [s7]=12.7333 [s8]=12.7667 [s10]=10.1 [s11a]=5.0 [s11b]=5.3667)
for k in s9 s12; do LEN[$k]=$(node --input-type=module -e "import(process.argv[1]).then(m=>console.log(m.LEN.$k))" "$PWD/vo_cues.js"); done     # follow the voice
one() { s=$1; a=$2; b=$3; f=$(printf '%s/%s_%02d.mp4' "$OUT" "$s" "$a"); [ -s "$f" ] && exit 0
  node render_ep.mjs $s.js "$OUT/tmp_${s}_$a.mp4" --from $a --to $b $EXTRA > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT EXTRA
for s in ${@:-s1 s2 s3 s4a s4b s5 s6 s7 s8 s9 s10 s11a s11b s12}; do L=${LEN[$s]}; a=0; while (( $(echo "$a < $L" | bc) )); do b=$((a + 4)); (( $(echo "$b > $L" | bc) )) && b=$L; echo "$s $a $b"; a=$((a + 4)); done; done | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
