"""Close up the long quiet gaps inside the passages so the narration flows (no word is touched). vo_proc -> vo_proc, run after ohm_vo_prep.py.
Then passages that get a planned moment of picture without speech are cut in two or three, in the middle of a quiet gap (aNa, aNb ...).
All times below are seconds in the ohm_vo_prep.py file. The helpers come from the previous episode."""
import importlib.util
from pathlib import Path
import numpy as np
D = Path(__file__).resolve().parent / 'vo_proc'
sp = importlib.util.spec_from_file_location('tight0', D.parents[2] / '2026-12-28_unwanted_power/audio/tighten.py'); H = importlib.util.module_from_spec(sp); sp.loader.exec_module(H)
SR = H.SR; LONG, KEEP, SHORT = 0.36, 0.24, 0.13
REVEAL = {'a5': (5.5, 5.85), 'a10': (8.9, 9.25)}           # the gap before the big reveal stays
SPLIT = {'a5': [6.85], 'a8': [1.70], 'a10': [3.20, 10.95]}
def main():
    for f in sorted(D.glob('a*.wav'), key=lambda p: (len(p.stem), p.stem)):
        if not f.stem[1:].isdigit(): f.unlink(); continue
        x = H.load(f); cuts, marks = [], []; lo, hi = REVEAL.get(f.stem, (99, 99)); G = H.gaps(x)
        for s in SPLIT.get(f.stem, []): a, g = min(G, key=lambda q: abs(q[0] + q[1] / 2 - s)); marks.append(int((a + .01 + g / 2) * SR))
        for a, g in G:
            to = g if lo <= a <= hi else KEEP if g >= LONG else SHORT
            if g > to + .005: m = (a + .01 + a + .01 + g) / 2 * SR; k = (g - to) * SR / 2; cuts.append((int(m - k), int(m + k)))
        fd = 480; out = x
        for a, b in reversed(cuts):
            w = np.linspace(0, 1, fd); L, R = out[:a], out[b:]; out = np.concatenate([L[:-fd], L[-fd:] * (1 - w) + R[:fd] * w, R[fd:]])
        H.save(f, out); print(f.stem, f'{len(x)/SR:.2f} -> {len(out)/SR:.2f}', ' gaps now:', *(f'{a:.2f}+{g:.2f}' for a, g in H.gaps(out)))
        at = [0] + [int(m - sum(min(b, m) - a + fd for a, b in cuts if a < m)) for m in marks] + [len(out)]
        for n, (i, j) in enumerate(zip(at, at[1:])):
            if len(at) == 2: break
            y = out[i:j].copy(); y[-480:] *= np.linspace(1, 0, 480); y[:480] *= np.linspace(0, 1, 480); H.save(D / f'{f.stem}{"abcd"[n]}.wav', y); print(f'   {f.stem}{"abcd"[n]} {len(y)/SR:.2f}')
if __name__ == '__main__': main()
