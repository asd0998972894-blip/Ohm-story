"""The user asked (2026-12-29) for no "comment now" at the end: cut the last words off the processed p10 at the pause before them.
Run once after ohm_vo_prep.py and tighten.py, before make_cues.py. The original audio/vo/p10.mp3 stays complete."""
import wave
from pathlib import Path
import numpy as np
F = Path(__file__).resolve().parent / 'vo_proc/p10.wav'; CUT = 19.98
with wave.open(str(F)) as w: p = w.getparams(); x = np.frombuffer(w.readframes(p.nframes), '<i2').copy()
assert len(x) / p.framerate > 20.5, 'already cut'
x = x[:int(CUT * p.framerate)]; n = int(0.02 * p.framerate); x[-n:] = (x[-n:] * np.linspace(1, 0, n)).astype('<i2')
with wave.open(str(F), 'wb') as w: w.setparams(p._replace(nframes=len(x))); w.writeframes(x.tobytes())
print('p10 is now', len(x) / p.framerate)
