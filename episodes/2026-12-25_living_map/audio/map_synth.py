"""Sounds that this episode adds to the channel's own synth (everything is made with numpy, nothing is sampled)."""
import sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'episodes/2026-12-24_gravity_gone/audio'))
import extra_synth as X  # noqa: E402
from extra_synth import Y, S, SR, env  # noqa: E402

TAU, T = 2 * np.pi, Y.T


def _vowel(x, bands):
    return Y.formant(x, bands, 0.003)


def call(dur=1.35, pitch=1.0, seed=3):
    """A small girl calls "phii-Ohm!" from far away: two sung syllables. The scream in the jungle is this very sound, played slow and low (see scream)."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = T(dur)[:n]; a = 0.27 * dur
    f = np.interp(t, [0, a * 0.5, a, a + 0.05, a + 0.28 * dur, dur], [560, 640, 610, 700, 760, 520]) * pitch * (1 + 0.012 * np.sin(TAU * 6.2 * t) * np.clip((t - a) / 0.25, 0, 1))
    src = Y.blsaw(f, dur, r.random())[:n] + 0.10 * S.noise(dur)[:n]
    ii = _vowel(src, [(430, 90, 1.0), (3000, 260, 0.55), (3900, 300, 0.25)]); oo = _vowel(src, [(680, 120, 1.0), (1150, 150, 0.6), (3300, 280, 0.14)]); mm = _vowel(src, [(330, 70, 1.0), (1300, 160, 0.06)])
    k1 = np.clip((a + 0.03 - t) / 0.05, 0, 1); k3 = np.clip((t - 0.78 * dur) / (0.10 * dur), 0, 1); y = ii * k1 + oo * (1 - k1) * (1 - k3) + mm * k3 * 1.2
    e = np.interp(t, [0, 0.03, a * 0.8, a + 0.02, a + 0.09, 0.72 * dur, dur], [0, 0.85, 0.8, 0.35, 1.0, 0.8, 0])
    return S.norm((y * e).astype(np.float32), 0.85)


def stretch(x, k):
    """Play a sound k times slower (and lower)."""
    n = int(len(x) * k); return np.interp(np.arange(n) / k, np.arange(len(x)), x).astype(np.float32)


def scream(slow=1.55):
    """What Ohm hears through a jungle full of echoes: the same call, slow, low, torn and with many throats."""
    c = call(1.35, 1.0); out = np.zeros(int(1.35 * slow * SR * 1.5), np.float32)
    for k, g, at in ((slow, 1.0, 0.0), (slow * 1.32, 0.75, 0.015), (slow * 0.74, 0.55, 0.03), (slow * 0.5, 0.34, 0.05)):
        y = stretch(c, k); t = np.arange(len(y)) / SR; y = y * (0.62 + 0.38 * np.sign(np.sin(TAU * 38 * t + 3 * np.sin(TAU * 3 * t)))); S.place(out, S.soft_clip(y, 4.5), at, g)
    n = len(out); t = np.arange(n) / SR; air = S.bandpass(S.noise(n / SR + 0.01)[:n], 1900, 0.8) * np.abs(S.lowpass(np.abs(out), 14)) * 1.6; low = np.sin(TAU * np.cumsum(70 + 40 * np.exp(-t / 0.5)) / SR) * np.exp(-t / 0.9) * 0.6
    return S.norm(S.soft_clip((out + air + low).astype(np.float32), 1.8), 0.95) * env(n, 0.012, 0.6)


def scrib(dur=0.5, rate=9, seed=1, bright=3600):
    """Wax crayon on paper: short grainy strokes, back and forth."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = T(dur)[:n]; ph = np.cumsum(rate * (1 + 0.25 * np.interp(t, np.arange(0, dur + 0.12, 0.06), r.normal(0, 1, len(np.arange(0, dur + 0.12, 0.06)))))) / SR
    a = np.abs(np.sin(np.pi * ph)) ** 0.7; grain = S.noise(dur)[:n] * (r.random(n) > 0.55); y = S.bandpass(grain, bright, 0.9) * a + S.bandpass(grain, bright * 0.42, 1.2) * a * 0.6
    return S.norm(y.astype(np.float32) * env(n, 0.012, 0.04), 0.7)


def paper(dur=0.35, seed=2, low=1.0):
    """A stiff old sheet of paper bends."""
    r = np.random.default_rng(seed); out = np.zeros(int(dur * SR), np.float32)
    for _ in range(int(60 * dur)):
        d = 0.006 + 0.02 * r.random(); S.place(out, (S.bandpass(S.noise(d), (900 + 2600 * r.random()) * low, 0.8) * S.env_exp(int(d * SR), d / 4)).astype(np.float32), (dur - 0.03) * r.random() ** 0.8, 0.2 + 0.8 * r.random())
    return S.norm(out + S.bandpass(S.noise(dur), 520 * low, 0.6) * env(len(out), 0.3 * dur, 0.6 * dur) * 0.35, 0.7) * env(len(out), 0.004, 0.08)


def drip(f0=520, dur=0.14):
    return X.bloop(f0, f0 * 2.1, dur, 0.3)


def goo(dur=1.2, seed=4, size=1.0):
    """Thick ink that boils and climbs."""
    r = np.random.default_rng(seed); out = np.zeros(int(dur * SR), np.float32); t = T(dur)
    for _ in range(int(15 * dur)):
        f = (70 + 170 * r.random()) / size; d = 0.10 + 0.14 * r.random(); S.place(out, X.bloop(f, f * (1.6 + r.random()), d, 0.4), (dur - 0.2) * r.random(), 0.25 + 0.6 * r.random())
    return S.norm(out + (S.lowpass(S.noise(dur), 240) * (0.6 + 0.4 * np.sin(TAU * 3 * t))).astype(np.float32) * 0.7, 0.85) * env(len(out), 0.04, 0.2)


def chop(seed=1):
    """An axe bites into rope and wood."""
    r = np.random.default_rng(seed); out = np.zeros(int(0.7 * SR), np.float32); S.place(out, Y.knock(0.75), 0, 1.0); S.place(out, S.thud(0.4), 0, 0.8); d = 0.09; S.place(out, (S.bandpass(S.noise(d), 1500, 0.7) * S.env_exp(int(d * SR), 0.016)).astype(np.float32), 0, 1.0)
    for i in range(9): S.place(out, (S.bandpass(S.noise(0.03), 700 + 2200 * r.random(), 1.4) * S.env_exp(int(0.03 * SR), 0.006)).astype(np.float32), 0.03 + 0.4 * r.random() ** 2, 0.15 + 0.3 * r.random())
    return S.norm(S.soft_clip(out, 1.6), 0.95)


def planks(dur=1.6, seed=5):
    """A rope bridge falls: planks knock against each other, ropes groan, and it slaps against the rock."""
    r = np.random.default_rng(seed); out = np.zeros(int(dur * SR), np.float32)
    for i in range(24): S.place(out, Y.knock(0.6 + 0.9 * r.random()), (dur - 0.45) * (i / 24) ** 0.75 + 0.03 * r.random(), 0.25 + 0.5 * r.random())
    S.place(out, X.creak(min(0.9, dur * 0.5), 130, seed), 0.02, 0.5); S.place(out, S.lowpass(S.noise(dur), 420) * env(int(dur * SR), dur * 0.5, dur * 0.35), 0, 0.5)
    return S.norm(out, 0.9)


def rawr(dur=1.1, base=118, seed=7):
    """The crayon dinosaur: big, but still a drawing by a six-year-old."""
    r = np.random.default_rng(seed); t = T(dur); k = t / dur; f = base * (0.75 + 0.75 * np.sin(np.pi * np.clip(k * 1.15, 0, 1)) ** 0.8) * (1 + 0.05 * np.sin(TAU * 27 * t)); x = Y.blsaw(f, dur, r.random()) + 0.6 * Y.blsaw(f * 1.5, dur, r.random()) + 0.35 * S.noise(dur)
    m = np.sin(np.pi * np.clip(k * 1.1, 0, 1)); a, o = _vowel(x, [(760, 160, 1.0), (1280, 200, 0.7), (2500, 300, 0.25)]), _vowel(x, [(420, 100, 1.0), (850, 140, 0.4)]); y = a * m + o * (1 - m); y = y * (0.7 + 0.3 * np.sin(TAU * 33 * t))
    return S.norm(S.soft_clip((y * 3).astype(np.float32), 2.0), 0.95) * env(len(t), 0.03, 0.25)


def hum_door(dur=1.0, up=True):
    """Warm light leaks out of a door."""
    t = T(dur); y = sum(a * np.sin(TAU * f * t + i) for i, (f, a) in enumerate(((261.6, 1), (329.6, .8), (392, .7), (523.3, .5), (784, .25)))) / 3; return (y * env(len(t), dur * (0.5 if up else 0.1), dur * 0.45)).astype(np.float32) * 0.6


def rub(dur=0.35, seed=1):
    r = np.random.default_rng(seed); return S.norm((S.bandpass(S.noise(dur), 700 + 300 * r.random(), 0.7) * env(int(dur * SR), dur * 0.4, dur * 0.5)).astype(np.float32), 0.6)
