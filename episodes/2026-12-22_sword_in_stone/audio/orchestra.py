"""A small toy orchestra for this episode. Everything is generated with numpy (no samples, no models),
on top of the channel's own ohm_synth.py. Stereo, 48 kHz. Pitches are MIDI numbers (60 = middle C).

    b = Bus(t0, t1, tail=1.2); b.add(time, strings(62, 1.5), gain, pan, send); b.into(track)
"""
import sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

SR = S.SR
rng = np.random.default_rng(41)
TAU = 2 * np.pi


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def polysaw(freq, dur, ph=0.0):
    """Band-limited saw (polyBLEP), freq may be an array."""
    n = int(dur * SR); dt = np.broadcast_to(np.asarray(freq, float), (n,)) / SR
    p = (ph + np.cumsum(dt)) % 1.0; y = 2 * p - 1
    a = p < dt; q = p[a] / dt[a]; y[a] -= q + q - q * q - 1
    b = p > 1 - dt; q = (p[b] - 1) / dt[b]; y[b] -= q * q + q + q + 1
    return y.astype(np.float32)


def filt(x, gain):
    """Zero-phase spectral filter, works on mono or stereo. gain(f) -> amplitude."""
    n = len(x); N = 1 << int(np.ceil(np.log2(max(2, n + 256)))); f = np.fft.rfftfreq(N, 1 / SR); g = gain(f)
    if x.ndim == 1:
        return np.fft.irfft(np.fft.rfft(x, N) * g, N)[:n].astype(np.float32)
    return np.fft.irfft(np.fft.rfft(x, N, axis=0) * g[:, None], N, axis=0)[:n].astype(np.float32)


def lp(fc, k=4):
    return lambda f: 1 / np.sqrt(1 + (f / fc) ** k)


def env(n, a, r, d=0.0, s=1.0):
    """Smooth attack, optional decay to s, release at the end (seconds)."""
    e = np.ones(n, np.float32); na, nr, nd = min(n, max(1, int(a * SR))), min(n, max(1, int(r * SR))), int(d * SR)
    if nd:
        t = np.arange(n) / SR; e = (s + (1 - s) * np.exp(-np.maximum(0, t - a) / (d / 3))).astype(np.float32)
    u = np.linspace(0, 1, na); e[:na] *= u * u * (3 - 2 * u)
    u = np.linspace(1, 0, nr); e[n - nr:] *= u * u * (3 - 2 * u)
    return e


def ste(x, pan=0.0):
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1).astype(np.float32) * 1.2


# ------------------------------------------------------------------ sustained instruments
def ensemble(m, dur, voices, det, vib, width, delay=0.3):
    n = int(dur * SR); t = np.arange(n) / SR; o = np.zeros((n, 2), np.float32)
    off = rng.permutation(np.linspace(-1.4, 1.4, voices)) * det if voices > 1 else [0.0]      # detuned around the true pitch
    for v in range(voices):
        f = hz(m) * (1 + off[v] + vib * np.sin(TAU * ((4.7 + rng.random() * 1.3) * t + rng.random())) * np.clip(t / delay, 0, 1))
        o += ste(polysaw(f, dur, rng.random()), width * (2 * (v + 0.5) / voices - 1))
    return o / voices ** 0.6


def strings(m, dur, att=0.14, rel=0.3, bright=2600, trem=0.0, voices=5, d=0.0, s=1.0):
    x = ensemble(m, dur + rel, voices, 0.0026, 0.0032, 0.8); fc = min(9000, bright * (1 + hz(m) / 1600))
    x = filt(x, lambda f: lp(fc)(f) * (1 + 0.5 * np.exp(-0.5 * ((f - 480) / 180) ** 2)) * (f / (f + 60)))
    if trem:
        t = tt(dur + rel)[:len(x)]; x = x * (0.62 + 0.38 * np.sin(TAU * trem * t + rng.random() * 6))[:, None]
    return x * env(len(x), att, rel, d, s)[:, None] * 0.42


def spicc(m, dur=0.16, bright=3600):
    return strings(m, dur, 0.008, 0.06, bright, voices=4, d=0.22, s=0.25) * 1.25


def brass(m, dur, att=0.05, rel=0.14, dark=700, bright=3200, voices=3, swell=0.0):
    x = ensemble(m, dur + rel, voices, 0.0018, 0.0022, 0.45, 0.45); n = len(x); t = np.arange(n) / SR
    e = env(n, att, rel, 0.5, 0.78)
    if swell:
        e = e * (0.35 + 0.65 * np.clip(t / dur, 0, 1) ** 1.3)
    a, b = filt(x, lp(dark, 4)), filt(x, lp(bright, 4)); k = (e ** 1.6)[:, None]
    return (a * (1 - k) + b * k) * e[:, None] * 0.55


def horn(m, dur, **k):
    return brass(m, dur, **{'att': 0.07, 'dark': 420, 'bright': 1500, **k}) * 1.25


def tuba(m, dur, att=0.03, rel=0.06, cut=620):
    f = hz(m); t = tt(dur + rel); y = filt(polysaw(f * (1 + 0.012 * np.exp(-t / 0.03)), dur + rel), lp(cut, 4)) + 0.5 * np.sin(TAU * f * t)
    return (y * env(len(y), att, rel, 0.25, 0.7) * 0.6).astype(np.float32)


FORM = {'a': [(780, 130, 1), (1180, 150, 0.55), (2750, 260, 0.16)], 'o': [(480, 100, 1), (850, 120, 0.4), (2500, 250, 0.07)],
        'u': [(320, 80, 1), (760, 110, 0.18), (2300, 240, 0.04)], 'e': [(520, 110, 1), (1850, 200, 0.45), (2600, 260, 0.2)], 'i': [(320, 80, 1), (2250, 220, 0.4), (3000, 260, 0.2)]}


def formant(x, v='a', scale=1.0):
    return filt(x, lambda f: sum(a * np.exp(-0.5 * ((f - c * scale) / (b * scale)) ** 2) for c, b, a in FORM[v]) + 0.02 * lp(3000)(f))


def choir(m, dur, vowel='a', att=0.25, rel=0.5, voices=6):
    x = ensemble(m, dur + rel, voices, 0.005, 0.006, 0.9); x += rng.normal(0, 0.03, x.shape).astype(np.float32)
    return formant(x, vowel, 1.0 if m < 62 else 1.12) * env(len(x), att, rel)[:, None] * 0.95


def flute(m, dur, rel=0.09, vib=0.006, breath=0.05):
    f0 = hz(m); t = tt(dur + rel); f = f0 * (1 - 0.018 * np.exp(-t / 0.025) + vib * np.sin(TAU * 5.3 * t) * np.clip((t - 0.12) / 0.25, 0, 1)); p = TAU * np.cumsum(f) / SR
    y = np.sin(p) + 0.32 * np.sin(2 * p) + 0.10 * np.sin(3 * p) + 0.03 * np.sin(4 * p)
    y += breath * filt(rng.normal(0, 1, len(t)), lambda q: np.exp(-0.5 * ((q - 2 * f0) / (0.7 * f0)) ** 2)) * (1 + 3 * np.exp(-t / 0.03))
    return (y * env(len(y), 0.035, rel, 0.3, 0.82) * 0.42).astype(np.float32)


def reed(m, dur, rel=0.07, cut=2100, odd=0.85, bend=None):
    """Clarinet (odd=0.85) .. bassoon (odd=0.3). bend = pitch factor over time."""
    f0 = hz(m); t = tt(dur + rel); f = f0 * (1 + 0.004 * np.sin(TAU * 4.8 * t) * np.clip(t / 0.4, 0, 1)); f = f * (bend(t) if bend else 1); p = TAU * np.cumsum(f) / SR; y = np.zeros(len(t))
    for k in range(1, 14):
        if k * f0 > 9000: break
        y += np.sin(k * p) * (1 if k % 2 else 1 - odd) / k ** 1.05 / np.sqrt(1 + (k * f0 / cut) ** 4)
    return (y * env(len(y), 0.028, rel, 0.3, 0.8) * 0.4).astype(np.float32)


# ------------------------------------------------------------------ plucked and struck
def ks(m, dur, t60=0.7, soft=0.5, pick=0.17, tone=0.35):
    """Karplus-Strong string, computed one period at a time, then tuned by resampling."""
    P = SR / hz(m); N = max(8, int(P - soft + 0.5)); x = rng.uniform(-1, 1, N)
    for _ in range(int(1 + 5 * tone)):
        x = 0.5 * (x + np.roll(x, 1))
    x = x - np.roll(x, max(1, int(pick * N))); x -= x.mean(); x /= np.max(np.abs(x)) + 1e-9
    K = int(dur * SR / N) + 3; g = 10 ** (-3 * N / (SR * t60)); o = np.empty((K, N))
    for k in range(K):
        o[k] = x; x = g * ((1 - soft) * x + soft * np.roll(x, 1))
    y = o.ravel(); n = int(dur * SR); y = np.interp(np.arange(n) * (N + soft) / P, np.arange(len(y)), y)
    return S.fade(y.astype(np.float32), 0.001, 0.03)


def pizz(m, dur=0.45):
    y = ks(m, dur, 0.42 + 6 / hz(m) ** 0.6, 0.5, 0.2, 0.55); n = len(y); t = np.arange(n) / SR
    return (y * 0.75 + 0.25 * np.sin(TAU * hz(m) * t) * np.exp(-t / 0.09) + 0.12 * np.sin(TAU * 170 * t) * np.exp(-t / 0.02)).astype(np.float32)


def harp(m, dur=2.0):
    return ks(m, dur, 2.6 * (220 / hz(m)) ** 0.25, 0.32, 0.3, 0.45) * 0.8


def struck(m, parts, dur, click=0.0):
    f = hz(m); t = tt(dur); y = sum(a * np.sin(TAU * f * r * t) * np.exp(-t / tau) for r, a, tau in parts if f * r < 18000)
    if click:
        y[:int(0.012 * SR)] += click * rng.normal(0, 1, int(0.012 * SR)) * np.linspace(1, 0, int(0.012 * SR)) ** 2
    return S.fade(np.asarray(y, np.float32), 0.0008, 0.03)


def marimba(m, dur=0.6):
    k = (220 / hz(m)) ** 0.45; return struck(m, [(1, 0.8, 0.17 * k), (3.93, 0.18, 0.05 * k), (9.5, 0.06, 0.02)], dur, 0.03)


def xylo(m, dur=0.4):
    return struck(m, [(1, 0.7, 0.09), (3.0, 0.3, 0.045), (6.1, 0.12, 0.02)], dur, 0.05)


def celesta(m, dur=1.4):
    return struck(m, [(1, 0.6, 0.42), (2.0, 0.08, 0.3), (4.0, 0.16, 0.16), (6.27, 0.05, 0.07)], dur, 0.01)


def musicbox(m, dur=2.0):
    return struck(m, [(1, 0.55, 0.7), (2.002, 0.12, 0.45), (3.01, 0.2, 0.28), (5.9, 0.08, 0.09)], dur, 0.015)


def glock(m, dur=1.6):
    return struck(m, [(1, 0.55, 0.6), (2.76, 0.2, 0.25), (5.4, 0.09, 0.1)], dur, 0.01)


def piano(m, dur=2.4, vel=0.7):
    """Soft felt piano: stretched partials that fade faster the higher they are."""
    f = hz(m); t = tt(dur); y = np.zeros(len(t)); base = 1.5 * (262 / f) ** 0.45
    for k in range(1, 13):
        fk = k * f * np.sqrt(1 + 0.00035 * k * k)
        if fk > 7500: break
        a = 1 / k ** (2.05 - 0.6 * vel)
        for dt_ in (-0.0004, 0.0005):
            y += 0.5 * a * np.sin(TAU * fk * (1 + dt_) * t + k) * (0.75 * np.exp(-t * k ** 0.75 / base) + 0.25 * np.exp(-t * k ** 0.5 / (base * 2.4)))
    h = S.lowpass(S.noise(0.05), 700) * S.env_exp(int(0.05 * SR), 0.01) * 0.5; y[:len(h)] += h
    return ste(S.fade(y.astype(np.float32) * 0.55, 0.003, 0.12), np.clip((m - 62) / 40, -0.5, 0.5))


# ------------------------------------------------------------------ percussion
def taiko(big=1.0, f=62):
    d = 1.1; t = tt(d); y = np.sin(TAU * np.cumsum(f * (1 + 0.9 * np.exp(-t / 0.028))) / SR) * np.exp(-t / (0.2 * big)); y += S.lowpass(S.noise(d), 420) * np.exp(-t / 0.05) * 1.6 + S.bandpass(S.noise(d), 1500, 1) * np.exp(-t / 0.008) * 0.8
    return S.norm(S.soft_clip(y.astype(np.float32), 1.4), 0.9)


def timp(m, dur=1.4, soft=0.0):
    f = hz(m); t = tt(dur); y = sum(a * np.sin(TAU * f * r * t * (1 + 0.004 * np.exp(-t / 0.05))) * np.exp(-t / k) for r, a, k in [(1, 1, 0.5), (1.5, 0.55, 0.36), (1.99, 0.35, 0.28), (2.44, 0.2, 0.2)])
    y += (1 - soft) * S.lowpass(S.noise(dur), 900) * np.exp(-t / 0.02) * 1.2
    return S.norm(S.fade(np.asarray(y, np.float32), 0.002, 0.1), 0.85)


def timp_roll(m, dur, up=True, rate=17):
    o = np.zeros(int((dur + 0.8) * SR), np.float32); n = int(dur * rate); h = timp(m, 0.8, 0.6)
    for i in range(n):
        k = i / n; S.place(o, h, i / rate + rng.normal(0, 0.004), (0.12 + 0.55 * k ** 1.6) if up else 0.45 * (1 - 0.6 * k))
    return o


def crash(dur=2.6, bright=1.0):
    t = tt(dur); y = S.highpass(S.noise(dur), 3200) * (0.55 * np.exp(-t / 0.75) + 0.5 * np.exp(-t / 0.12)) + sum(0.05 * np.sin(TAU * f * t + i) * np.exp(-t / 0.6) for i, f in enumerate([2130, 2980, 3410, 4270, 5190, 6340]))
    return S.norm(S.fade(np.asarray(y, np.float32), 0.001, 0.4), 0.75) * bright


def swell(dur):
    t = tt(dur); y = S.highpass(S.noise(dur), 2800) * (t / dur) ** 2.6; return S.norm(S.fade(y.astype(np.float32), 0.01, 0.015), 0.7)


def tamb(v=1.0):
    d = 0.22; t = tt(d); return S.norm(S.bandpass(S.noise(d), 8200, 2.2) * (np.exp(-t / 0.035) + 0.5 * np.exp(-np.abs(t - 0.035) / 0.012)), 0.5).astype(np.float32) * v


def shaker():
    d = 0.09; t = tt(d); return S.norm(S.highpass(S.noise(d), 6200) * np.sin(np.pi * t / d) ** 2, 0.35)


def wood(f=920):
    d = 0.14; t = tt(d); return S.norm((np.sin(TAU * f * t) * np.exp(-t / 0.018) + 0.5 * np.sin(TAU * f * 2.6 * t) * np.exp(-t / 0.008)).astype(np.float32), 0.7)


def snare(v=1.0):
    return S.norm(S.snare(0.2), 0.7) * v


def triangle():
    return struck(100, [(1, 0.3, 0.5), (1.52, 0.18, 0.4), (2.41, 0.1, 0.3), (3.3, 0.07, 0.2)], 1.4)


# ------------------------------------------------------------------ bus with its own hall
def _ir(rt, seed):
    r = np.random.default_rng(seed); n = int(rt * 1.1 * SR); t = np.arange(n) / SR; x = r.normal(0, 1, (n, 2)) * np.exp(-6.9 * t / rt)[:, None]
    x = filt(x, lambda f: lp(5200, 3)(f) * (f / (f + 260))); return x / np.sqrt((x ** 2).sum(0))[None]


class Bus:
    """One stretch of music. add() takes absolute video times. cut=True stops everything dead at t1 (for the gags)."""

    def __init__(s, t0, t1, tail=1.3, rt=1.5, wet=1.0, cut=False):
        s.t0, s.t1, s.cut, s.rt, s.wet = t0, t1, cut, rt, wet; n = int((t1 - t0 + (0.02 if cut else tail)) * SR); s.d = np.zeros((n, 2), np.float32); s.w = np.zeros((n, 2), np.float32)

    def add(s, t, x, g=1.0, pan=0.0, send=0.3):
        if x.ndim == 1:
            x = ste(x, pan)
        i = int(round((t - s.t0) * SR))
        if i < 0:
            x = x[-i:]; i = 0
        j = min(len(s.d), i + len(x))
        if j > i:
            y = x[:j - i] * g; s.d[i:j] += y; s.w[i:j] += y * send

    def render(s):
        ir = _ir(s.rt, 5); n = len(s.d); N = 1 << int(np.ceil(np.log2(n + len(ir)))); wet = np.fft.irfft(np.fft.rfft(s.w, N, axis=0) * np.fft.rfft(ir, N, axis=0), N, axis=0)[:n]
        y = s.d + s.wet * wet.astype(np.float32); f = min(n, int((0.02 if s.cut else 0.5) * SR)); y[-f:] *= np.linspace(1, 0, f)[:, None]; return y

    def into(s, track, g=1.0):
        y = s.render() * g; i = int(round(s.t0 * SR)); j = min(len(track), i + len(y)); track[i:j] += y[:j - i]; return y
