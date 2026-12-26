"""Close up the long quiet gaps inside the passages so the narration flows (no word is touched). vo_proc -> vo_proc, run after ohm_vo_prep.py.
A long gap (a sentence end) becomes KEEP s, a short one SHORT s. The gap before the reveal in p5 stays."""
import subprocess, sys
from pathlib import Path
import numpy as np, wave
SR = 48000; LONG, KEEP, SHORT = 0.40, 0.27, 0.16
D = Path(__file__).resolve().parent / 'vo_proc'
for f in sorted(D.glob('p*.wav'), key=lambda p: int(p.stem[1:])):
    x = np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(f),'-ac','1','-ar',str(SR),'-f','f32le','-']), np.float32).astype(float)
    h = 480; n = len(x) // h; loud = np.sqrt((x[:n*h].reshape(-1, h) ** 2).mean(1) + 1e-12); q = loud < np.quantile(loud, .95) * 10 ** (-26 / 20)
    v = np.flatnonzero(~q); cuts = []; rep = []
    for a, b in zip(v, v[1:]):
        g = (b - a - 1) / 100
        if g < 0.18: continue
        if f.stem == 'p5' and g >= 0.18 and a / 100 > 11.8: rep.append(f'{a/100:.2f}:{g:.2f} kept'); continue
        to = KEEP if g >= LONG else SHORT; rep.append(f'{a/100:.2f}:{g:.2f}>{to}')
        if g > to:                                   # take the middle out, 10 ms crossfade
            m = (a + 1 + b) / 2 * h; k = (g - to) * SR / 2; cuts.append((int(m - k), int(m + k)))
    fd = 480; out = x
    for a, b in reversed(cuts):
        w = np.linspace(0, 1, fd); L, R = out[:a], out[b:]
        out = np.concatenate([L[:-fd], L[-fd:] * (1 - w) + R[:fd] * w, R[fd:]])
    with wave.open(str(f), 'wb') as w_: w_.setnchannels(1); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
    print(f.stem, f'{len(x)/SR:.2f} -> {len(out)/SR:.2f}', *rep)
# Three passages get a planned moment without speech in the picture (the catch, the candle, the eyes): cut them there, in the quiet gap.
for f, at in (('p5', 3.65), ('p8', 6.74), ('p9', 1.48)):
    x = np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(D / f'{f}.wav'),'-f','f32le','-']), np.float32).copy(); w = 480
    i = min(range(int((at - .12) * SR), int((at + .12) * SR), 240), key=lambda i: (x[i - w:i + w] ** 2).mean())
    for s, y in (('a', x[:i].copy()), ('b', x[i:].copy())):
        if s == 'a': y[-w:] *= np.linspace(1, 0, w)
        else: y[:w] *= np.linspace(0, 1, w)
        with wave.open(str(D / f'{f}{s}.wav'), 'wb') as w_: w_.setnchannels(1); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
        print(f + s, f'{len(y)/SR:.2f}')
