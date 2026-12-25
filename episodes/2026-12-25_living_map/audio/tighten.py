"""Make the narration flow: shorten the small pauses between phrases (no words are cut, no credits are spent).

    python3 .claude/skills/ohm-voice/scripts/ohm_vo_prep.py episodes/2026-12-25_living_map/audio
    python3 episodes/2026-12-25_living_map/audio/tighten.py          # writes over audio/vo_proc/*.wav, run it once after every prep

The voice came back with 24 stops a minute (the limit for OHM STORY is 20), nearly all of them 0.2 - 0.5 s between two phrases.
A pause is only shortened inside its silent part, with a 12 ms crossfade. The pauses at the "..." of the script stay as they are: they are there on purpose.
"""
import sys, wave
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
SR = 48000
KEEP = {'f': [8.1], 'g': [5.8, 7.1], 'h': [9.97]}   # seconds (before tightening) of the pauses that are there on purpose: "..." and the breath before Ohm's choice
FLOW = {'f': [1.35, 4.65, 11.15]}                     # pauses in the middle of one thought: run on


def read(p):
    with wave.open(str(p), 'rb') as w:
        assert w.getframerate() == SR and w.getnchannels() == 1, p
        return np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768


def write(p, x):
    with wave.open(str(p), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


def gaps(x):
    """(start, end) of every quiet part of 0.2 s or more, in samples; the same rule as ohm_smooth.py"""
    h = SR // 100; e = np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1) + 1e-12); quiet = e < np.quantile(e, 0.95) * 10 ** (-26 / 20)
    v = np.flatnonzero(~quiet); return [((a + 1) * h, b * h) for a, b in zip(v, v[1:]) if b - a - 1 >= 20]


def shorter(d):
    """New length of a pause: the small ones become a breath between two words, the long ones stay a stop but a shorter one."""
    return 0.15 if d < 0.30 else 0.26 if d < 0.42 else 0.32


def main():
    F = int(0.012 * SR)
    for p in sorted((AUD / 'vo_proc').glob('*.wav')):
        x = read(p); out = [x]; cut = 0.0; notes = []
        for a, b in reversed(gaps(x)):
            d = (b - a) / SR; n = 0.16 if any(a / SR < k < b / SR for k in FLOW.get(p.stem, [])) else shorter(d); keep = any(a / SR - 0.1 < k < b / SR + 0.1 for k in KEEP.get(p.stem, []))
            if keep or n >= d - 0.01: notes.append(f'{a / SR:.2f}:{d:.2f} kept'); continue
            r = int((d - n) * SR); c = a + int((b - a) * 0.62) - r // 2; c = min(max(c, a + F), b - r - F)      # leave more of the tail of the last word than of the next breath
            k = 0.5 - 0.5 * np.cos(np.pi * np.arange(F) / F); y = out[0]
            out[0] = np.concatenate([y[:c - F], y[c - F:c] * (1 - k) + y[c + r - F:c + r] * k, y[c + r:]]); cut += r / SR; notes.append(f'{a / SR:.2f}:{d:.2f}->{n:.2f}')
        write(p, out[0]); print(p.stem, f'{len(x) / SR:.2f} -> {len(out[0]) / SR:.2f} s', ' '.join(reversed(notes)))


if __name__ == '__main__': main()
