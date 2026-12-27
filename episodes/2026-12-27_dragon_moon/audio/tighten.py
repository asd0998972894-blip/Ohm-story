"""Close up the long quiet gaps inside the passages so the narration flows (no word is touched). vo_proc -> vo_proc, run after ohm_vo_prep.py.
A long gap (a sentence end) becomes KEEP s, a short one SHORT s. The two gaps before the big reveals (p5, p9) stay.
Then the passages that get a planned moment of picture without speech are cut in two or three, in the middle of a quiet gap."""
import subprocess, wave
from pathlib import Path
import numpy as np
SR = 48000; LONG, KEEP, SHORT = 0.40, 0.26, 0.15
REVEAL = {'p5': (9.6, 10.6), 'p9': (2.6, 3.4)}            # seconds in the vo_prep file: leave this gap alone
SPLIT = {'p2': [6.20, 9.35], 'p4': [5.03, 7.13], 'p5': [1.40], 'p6': [4.36], 'p8': [4.23, 8.80], 'p9': [4.37, 7.75], 'p10': [5.86, 8.03]}     # seconds in the tightened file
D = Path(__file__).resolve().parent / 'vo_proc'
def load(p): return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar',str(SR),'-f','f32le','-']), np.float32).astype(float)
def save(p, x):
    with wave.open(str(p), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
def gaps(x, least=0.12):
    h = 480; n = len(x) // h; loud = np.sqrt((x[:n*h].reshape(-1, h) ** 2).mean(1) + 1e-12); v = np.flatnonzero(loud >= np.quantile(loud, .95) * 10 ** (-26 / 20))
    return [(a / 100, (b - a - 1) / 100) for a, b in zip(v, v[1:]) if (b - a - 1) / 100 >= least]
def main():
    for f in sorted(D.glob('p[0-9]*.wav'), key=lambda p: (len(p.stem), p.stem)):
        if not f.stem[1:].isdigit(): f.unlink(); continue
        x = load(f); cuts = []; lo, hi = REVEAL.get(f.stem, (99, 99))
        for a, g in gaps(x):
            to = g if lo <= a <= hi else KEEP if g >= LONG else SHORT
            if g > to + .005: m = (a + .01 + a + .01 + g) / 2 * SR; k = (g - to) * SR / 2; cuts.append((int(m - k), int(m + k)))
        fd = 480; out = x
        for a, b in reversed(cuts):                       # take the middle out, 10 ms crossfade
            w = np.linspace(0, 1, fd); L, R = out[:a], out[b:]; out = np.concatenate([L[:-fd], L[-fd:] * (1 - w) + R[:fd] * w, R[fd:]])
        save(f, out); print(f.stem, f'{len(x)/SR:.2f} -> {len(out)/SR:.2f}', ' gaps now:', *(f'{a:.2f}+{g:.2f}' for a, g in gaps(out)))
        at = [0] + [min(range(int((s - .15) * SR), int((s + .15) * SR), 240), key=lambda i: (out[max(0, i - 480):i + 480] ** 2).mean()) for s in SPLIT.get(f.stem, [])] + [len(out)]
        for n, (i, j) in enumerate(zip(at, at[1:])):
            if len(at) == 2: break
            y = out[i:j].copy(); y[-480:] *= np.linspace(1, 0, 480); y[:480] *= np.linspace(0, 1, 480); save(D / f'{f.stem}{"abcd"[n]}.wav', y); print(f'   {f.stem}{"abcd"[n]} {len(y)/SR:.2f}')
if __name__ == '__main__': main()
