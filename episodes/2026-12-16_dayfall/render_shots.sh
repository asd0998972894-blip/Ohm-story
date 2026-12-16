#!/usr/bin/env bash
# Render every Dayfall shot to renders/shots/sNN.mp4 (4 at a time). Usage: bash render_shots.sh [s01 s02 ...]
set -u
EP="$(cd "$(dirname "$0")" && pwd)"; ENGINE="$EP/../../engine"
mkdir -p "$EP/renders/shots" "$EP/renders/logs"
SHOTS=("$@"); [ ${#SHOTS[@]} -eq 0 ] && SHOTS=($(cd "$ENGINE/episodes/dayfall" && ls s[0-9]*.js | sed 's/\.js//'))
cd "$ENGINE"
printf '%s\n' "${SHOTS[@]}" | xargs -P 4 -I{} sh -c 'node render.mjs episodes/dayfall/{}.js "'"$EP"'/renders/shots/{}.mp4" --fps 30 > "'"$EP"'/renders/logs/{}.log" 2>&1 && echo "done {}" || echo "FAILED {}"'
