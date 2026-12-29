#!/bin/bash
# Renders this episode in parts of up to 4 seconds (list: segs.mjs), several at a time, and skips parts that are already finished (safe to run again).
#   ./render_parts.sh OUTDIR [WORKERS] [scene ...]      e.g. ./render_parts.sh ../../../episodes/2026-12-29_dimension_sword_ep1/renders/parts 4 s1 s3
#   EXTRA="--w 270 --h 480" ./render_parts.sh /tmp/draft 4          a small, quick draft
# Then: ./render_parts.sh OUTDIR join FILE.mp4      puts the parts together (no re-encoding)
OUT=$(mkdir -p "$1" && cd "$1" && pwd); N=${2:-4}
if [ "$N" = join ]; then F=$(realpath "$3"); cd "$(dirname "$0")"; node segs.mjs | awk -v o="$OUT" '{printf "file '"'"'%s/%s_%s.mp4'"'"'\n", o, $1, $2}' > "$OUT/list.txt"; ffmpeg -v error -y -f concat -safe 0 -i "$OUT/list.txt" -c copy "$F"; exit; fi
shift 2; cd "$(dirname "$0")"
one() { s=$1; a=$2; b=$3; f="$OUT/${s}_$a.mp4"; [ -s "$f" ] && exit 0
  node render_ep.mjs $s.js "$OUT/tmp_${s}_$a.mp4" --from $a --to $b $EXTRA > "$OUT/${s}_$a.log" 2>&1 && mv "$OUT/tmp_${s}_$a.mp4" "$f" && tail -1 "$OUT/${s}_$a.log" || echo "FAILED $s $a"; }
export -f one; export OUT EXTRA
node segs.mjs | { [ $# -gt 0 ] && grep -E "^($(echo $* | tr ' ' '|')) " || cat; } | xargs -P "$N" -L 1 bash -c 'one $0 $1 $2'
