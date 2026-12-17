#!/bin/bash
# Render every shot of "เด็กไร้พลัง" to episodes/2026-12-17_no_power/renders/ (3 at a time).
# usage: bash engine/episodes/no_power/render_all.sh [01 02 ...]   (no args = all 26)
cd "$(dirname "$0")/../.." || exit 1
OUT=../episodes/2026-12-17_no_power/renders
mkdir -p "$OUT"
SHOTS=("$@"); [ ${#SHOTS[@]} -eq 0 ] && SHOTS=($(seq -w 1 26))
printf '%s\n' "${SHOTS[@]}" | xargs -P 3 -I{} sh -c "node render.mjs episodes/no_power/shot{}.js $OUT/shot{}.mp4 --fps 30 > $OUT/shot{}.log 2>&1 && echo done {} || echo FAIL {}"
