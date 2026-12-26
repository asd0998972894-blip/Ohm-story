"""Closes the stops that fall in the middle of a sentence (only silence is removed, never speech), so the narration flows.
Run after ohm_vo_prep.py:  python3 episodes/2026-12-26_living_shadow/audio/tighten.py
Stops at sentence ends and the "แล้ว... โอมก็หายไป" beat are kept."""
from pathlib import Path
import subprocess, numpy as np
D = Path(__file__).parent / 'vo_proc'; SR = 48000; LEFT = 0.13
CLOSE = {'p1': [8.0], 'p2': [2.70, 9.75, 10.85], 'p3': [1.2, 2.40, 6.40, 7.45, 9.35]}      # a moment inside each stop to close (s)
for k, at in CLOSE.items():
    f = D / f'{k}.wav'
    x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']), np.float32).copy()
    h = SR // 100; n = len(x) // h; loud = np.sqrt((x[:n * h].reshape(-1, h) ** 2).mean(1) + 1e-12); q = loud < np.quantile(loud, 0.95) * 10 ** (-26 / 20)
    for t in sorted(at, reverse=True):
        c = min((i for i in range(n) if q[i]), key=lambda i: abs(i - t * 100)); a = b = c
        while a > 0 and q[a - 1]: a -= 1
        while b < n and q[b]: b += 1
        cut = (b - a) / 100 - LEFT
        if cut <= 0.01: continue
        m = (a + b) // 2 * h; w = int(cut * SR) // 2; fd = int(0.012 * SR); r = np.linspace(0, 1, fd, dtype=np.float32)
        L, R = x[:m - w].copy(), x[m + w:].copy(); mix = L[-fd:] * (1 - r) + x[m + w - fd:m + w] * r; L[-fd:] = mix; x = np.concatenate([L, R])
        print(f'{k}: stop at {t:.2f} s, {(b - a) / 100:.2f} -> {LEFT:.2f} s')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', str(f)], input=x.astype(np.float32).tobytes(), check=True)
    print(k, round(len(x) / SR, 3))
# passage 3 becomes two files, split in the middle of the silence after "โอมก็หายไป": the picture tells that moment alone
f = D / 'p3.wav'
x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']), np.float32)
h = SR // 100; a, b = int(4.1 * SR), int(4.6 * SR); e = [np.abs(x[i:i + 5 * h]).max() for i in range(a, b, h)]; c = a + int(np.argmin(e)) * h + 2 * h
for k, y in (('p3a', x[:c]), ('p3b', x[c:])):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', str(D / f'{k}.wav')], input=y.astype(np.float32).tobytes(), check=True); print(k, round(len(y) / SR, 3))
f.unlink()
