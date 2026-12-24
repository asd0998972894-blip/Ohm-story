"""Does the narration flow, or does it keep stopping? Measures how long the voice talks before each stop.

The user's rule for OHM STORY (2026-12-24): the voice must be smooth; only the subtitles on screen come in groups of 3 words.
Nobody hears the voice before the user does, so run this before building any picture on it.

    python3 .claude/skills/ohm-voice/scripts/ohm_smooth.py episodes/<ep>/audio/vo_proc/*.wav    # every passage, after ohm_vo_prep.py
    python3 .claude/skills/ohm-voice/scripts/ohm_smooth.py episodes/<ep>/audio/narration.wav    # the finished narration, joins included

What the limits come from (all at the channel speed):
    the channel voice reading its own long sample    talks 2.9 s at a time, 12 stops a minute, 10% quiet   smooth
    "gravity gone", which the user called choppy     talks 1.0 s at a time, 36 stops a minute, 26% quiet   choppy
"""
import subprocess, sys
from pathlib import Path
import numpy as np

STOP, BREAK = 0.20, 1.20                       # quiet this long is heard as a stop; from 1.2 s on it is a planned moment without speech
MIN_TALK, MAX_STOPS, MAX_QUIET = 2.0, 20, 20   # seconds of talk between stops (middle value), stops a minute, % quiet


def listen(path):
    """(lengths of talk between stops, lengths of the stops); planned moments without speech are left out"""
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'])
    x = np.frombuffer(raw, np.float32).astype(float); x = x[:len(x) // 160 * 160].reshape(-1, 160)          # 10 ms steps
    loud = np.sqrt((x ** 2).mean(1) + 1e-12); quiet = loud < np.quantile(loud, 0.95) * 10 ** (-26 / 20)
    voice = np.flatnonzero(~quiet); talk, stops, start = [], [], voice[0]
    for a, b in zip(voice, voice[1:]):
        gap = (b - a - 1) / 100
        if gap >= STOP:
            talk.append((a + 1 - start) / 100); start = b
            if gap < BREAK: stops.append(gap)
    return talk + [(voice[-1] + 1 - start) / 100], stops


def sums(talk, stops):
    t = sum(talk) + sum(stops)
    return t, float(np.median(talk)), len(stops) / t * 60, 100 * sum(stops) / t


def main(files):
    T, P = [], []
    for f in files:
        talk, stops = listen(f); T += talk; P += stops; t, m, n, q = sums(talk, stops)
        if len(files) > 1: print(f'{Path(f).stem:10s} {t:5.1f} s  talks {m:.1f} s at a time, {len(stops)} stops, {q:.0f}% quiet')
    _, m, n, q = sums(T, P); ok = m >= MIN_TALK and n <= MAX_STOPS and q <= MAX_QUIET
    print(f"[{'PASS' if ok else 'FAIL'}] smooth narration: talks {m:.1f} s at a time (at least {MIN_TALK}), {n:.0f} stops a minute (at most {MAX_STOPS}), {q:.0f}% quiet (at most {MAX_QUIET}%)")
    return ok


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    sys.exit(0 if main(sys.argv[1:]) else 1)
