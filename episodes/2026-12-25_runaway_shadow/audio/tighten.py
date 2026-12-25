"""Shorten the small stops inside each passage so the story keeps rolling (rule 12), after ohm_vo_prep.py.

    python3 episodes/2026-12-25_runaway_shadow/audio/tighten.py

audio/vo_proc/<id>.wav is rewritten in place: a small stop inside a sentence (0.20 - 0.35 s) becomes KEEP seconds, a breath between
sentences (0.35 s or more) becomes BREATH seconds, and the held breath before a twist (LONG) stays. Only silence is cut, with a 12 ms cross-fade. Run ohm_vo_prep.py again before running this twice.
"""
import sys, wave
from pathlib import Path
import numpy as np

A = Path(__file__).resolve().parent; SR = 48000
KEEP, BREATH = 0.15, 0.30
LONG = {'p5': [(3.0, 0.45)], 'p6': [(12.2, 0.5)], 'p7': [(5.9, 0.5)]}      # near this second of the passage: keep up to this long

for f in sorted((A / 'vo_proc').glob('p*.wav')):
    w = wave.open(str(f)); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; w.close()
    s = 480; k = len(x) // s; r = np.sqrt((x[:k * s].reshape(k, s) ** 2).mean(1) + 1e-12); q = r < np.quantile(r, 0.95) * 10 ** (-26 / 20)
    v = np.flatnonzero(~q); out, at, cut = [], 0, []
    for a, b in zip(v, v[1:]):
        gap = (b - a - 1) / 100
        if gap < 0.20: continue
        held = [m for t, m in LONG.get(f.stem, []) if abs(a / 100 - t) < 0.9]
        keep = held[0] if held else KEEP if gap < 0.35 else BREATH
        cut.append(f'{a / 100:.2f}s: {gap:.2f}->{min(gap, keep):.2f}')
        if gap <= keep: continue
        h = int(keep / 2 * SR); i, j = (a + 1) * s + h, b * s - h                 # keep the tail of the last word and the start of the next one
        n = 576; fade = np.linspace(0, 1, n, dtype=np.float32); seam = x[i:i + n] * (1 - fade) + x[j - n:j] * fade
        out += [x[at:i], seam]; at = j
    out.append(x[at:]); y = np.concatenate(out)
    w = wave.open(str(f), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
    print(f.stem, f'{len(x) / SR:.2f} -> {len(y) / SR:.2f} ', ', '.join(cut))
