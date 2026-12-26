"""Close the small stops in the middle of a sentence (before แต่ แล้ว เพราะ ส่วน ...), so the narration flows (CLAUDE.md rule 12).

    python3 .claude/skills/ohm-voice/scripts/ohm_vo_prep.py episodes/2026-12-26_shadow_ran_away/audio   # first
    python3 episodes/2026-12-26_shadow_ran_away/audio/tighten.py                                        # then this
    python3 .claude/skills/ohm-voice/scripts/ohm_smooth.py episodes/2026-12-26_shadow_ran_away/audio/vo_proc/*.wav

Only silence is taken out; no word is touched. Stops between sentences and before a reveal keep their full length.
"""
import wave
from pathlib import Path
import numpy as np
HERE = Path(__file__).parent; SR = 48000; KEEP = 0.15
STOPS = {  # start of the stop in vo_proc/<id>.wav, seconds
    'p1': [4.46], 'p2': [1.17, 9.07, 10.70], 'p3': [2.07, 5.07, 6.35, 9.25], 'p4': [0.62, 3.71, 9.91],
    'p5': [1.21, 3.21, 8.25, 11.24, 12.93, 16.64], 'p6': [1.62, 8.87], 'p7': [2.18, 6.81, 9.56], 'p8': [5.66, 7.08, 10.24]}

def stops(x):
    y = x[:len(x) // 480 * 480].reshape(-1, 480); l = np.sqrt((y ** 2).mean(1) + 1e-12); v = np.flatnonzero(l >= np.quantile(l, .95) * 10 ** (-26 / 20))
    return [((a + 1) / 100, b / 100) for a, b in zip(v, v[1:]) if b - a - 1 >= 18]

for k, ts in STOPS.items():
    p = HERE / 'vo_proc' / f'{k}.wav'; w = wave.open(str(p)); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; w.close(); n0 = len(x)
    for t in sorted(ts, reverse=True):
        a, b = min(stops(x), key=lambda s: abs(s[0] - t)); assert abs(a - t) < 0.06, (k, t, a)
        cut = b - a - KEEP; m = a + 0.6 * KEEP; i, j = int(m * SR), int((m + cut) * SR); f = int(0.014 * SR); r = np.linspace(0, 1, f)
        x = np.concatenate([x[:i], x[i:i + f] * (1 - r) + x[j:j + f] * r, x[j + f:]])
    w = wave.open(str(p), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close(); print(k, f'{n0 / SR:.2f} -> {len(x) / SR:.2f} s')
