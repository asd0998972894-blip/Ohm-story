#!/usr/bin/env python3
"""Score + sound effects for "The Fifth Element" (fresh experiment), synthesized from scratch with numpy.
All cue times are on the narration clock (audio/narration.mp3, word times in ../timeline.json).
Writes audio/music.wav and audio/sfx/*.wav + audio/sfx.csv (for the ohm-audio-mix skill)."""
import os, wave
import numpy as np

SR = 48000
TOTAL = 47.5
HERE = os.path.dirname(os.path.abspath(__file__))
SFX = os.path.join(HERE, 'sfx'); os.makedirs(SFX, exist_ok=True)
rng = np.random.default_rng(5)

def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.01, r=0.3, d=None):
    e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e
def band(x, lo, hi):  # FFT band-pass
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def saw(f, d, nh=12):
    t = t_(d); return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, nh + 1)) * 0.6
def note(m): return 440 * 2 ** ((m - 69) / 12)
def place(buf, x, at, g=1.0):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if j > i: buf[i:j] += x[: j - i] * g
def norm(x, peak=0.9): return x / (np.max(np.abs(x)) + 1e-9) * peak
def write(path, x):
    x = np.clip(x, -1, 1); st = np.stack([x, x], 1) if x.ndim == 1 else x
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
def reverb(x, decay=1.8, mix=0.3):  # cheap convolution reverb with a noise tail
    n = int(decay * SR); ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 6, n)); ir[0] = 1
    y = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n))[: len(x)]
    return x * (1 - mix) + norm(y, np.max(np.abs(x)) + 1e-9) * mix

# ---------------- instruments ----------------
def pad(ms, d, a=1.5, r=1.5, bright=6):
    x = sum(saw(note(m), d, bright) * (1 + 0.003 * np.sin(2 * np.pi * 0.3 * t_(d) + m)) for m in ms) / len(ms)
    return x * env(len(x), a, r)
def drone(m, d, a=2, r=2):
    t = t_(d); x = sum(np.sin(2 * np.pi * note(m) * k * t + k) / (k ** 1.3) for k in range(1, 8))
    x *= 0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * t); return x * env(len(x), a, r)
def taiko(f0=90, d=0.9, g=1.0):
    t = t_(d); f = f0 * (1 + 1.2 * np.exp(-t * 30)); ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 5.5); slap = band(rng.standard_normal(len(t)), 200, 3000) * np.exp(-t * 40) * 0.5
    return (body + slap) * g
def bell(m, d=2.5, g=1.0):
    t = t_(d); f = note(m)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dk) for a, r, dk in ((1, 1, 1.6), (0.5, 2.76, 3), (0.3, 5.4, 5), (0.2, 8.9, 8)))
    return x * env(len(x), 0.002, 0.3) * g
def heartbeat():
    t = t_(0.6); lub = np.sin(2 * np.pi * 48 * t) * np.exp(-t * 18); x = lub.copy(); place(x, lub * 0.7, 0.22); return x
def riser(d, lo=200, hi=6000):
    t = t_(d); n = band(rng.standard_normal(len(t)), lo, hi); sweep = np.sin(2 * np.pi * np.cumsum(lo + (hi * 0.25 - lo) * (t / d) ** 2) / SR) * 0.3
    return (n + sweep) * (t / d) ** 2.5

# ---------------- score ----------------
mus = np.zeros(int((TOTAL + 1.5) * SR))
# A. HOOK 0–3.75: dissonant swell, dark drone, riser — then a hard cut to near-silence on "แต่เมื่อคืนนี้"
place(mus, drone(38, 3.75, a=0.05, r=0.05) * 0.5, 0)
place(mus, pad([50, 51, 57], 3.75, a=0.4, r=0.03, bright=9) * 0.45, 0)
place(mus, riser(3.5, 300, 7000) * 0.35, 0.2)
place(mus, taiko(70, 1.2, 1.0), 0.05)
# B. 3.75–18.6 mystery: soft pad, bell motif on the spark, a rising line under the legend
place(mus, pad([50, 53, 57, 64], 6.0, a=1.2, r=1.0, bright=4) * 0.35, 3.9)
for tt, m in ((5.12, 81), (6.5, 86), (6.9, 88), (7.4, 93)): place(mus, bell(m, 2.6, 0.22), tt)
place(mus, drone(38, 10.2, a=2, r=1.5) * 0.3, 8.6)
place(mus, pad([50, 57, 62, 65], 9.7, a=2.5, r=1.2, bright=5) * 0.3, 8.9)
for tt, m in ((11.68, 74), (12.4, 77), (13.04, 79), (13.6, 81)): place(mus, bell(m, 2.0, 0.2), tt)
place(mus, bell(86, 3.5, 0.35) + bell(93, 3.5, 0.2), 14.3)          # the fifth element
place(mus, pad([62, 66, 69], 1.6, a=0.3, r=0.8, bright=6) * 0.3, 16.0)  # balance (a brief major colour)
place(mus, pad([50, 51, 56], 1.8, a=0.4, r=1.0, bright=7) * 0.3, 16.9)  # ...lost
# C. 18.6–28.45 threat: war drums (accelerating at the end), brass stabs on the commander
beat = 60 / 100
k = 0
tt = 18.65
while tt < 27.3:
    place(mus, taiko(85 if k % 2 == 0 else 110, 0.8, 0.9 if k % 4 == 0 else 0.55), tt); tt += beat; k += 1
for i, step in enumerate([0.3, 0.3, 0.15, 0.15, 0.15, 0.075, 0.075, 0.075, 0.075, 0.075]):  # intervals halve into the throw
    tt += step; place(mus, taiko(120, 0.4, 0.5 + i * 0.04), tt)
place(mus, drone(38, 9.8, a=0.5, r=0.3) * 0.45, 18.6)
for t0 in (22.44, 24.4): place(mus, pad([38, 45, 50], 1.4, a=0.02, r=0.9, bright=11) * 0.7, t0)
place(mus, pad([39, 45, 51], 2.7, a=0.3, r=0.1, bright=9) * 0.4, 25.7)
# D. 28.45 slow motion: music drops out; heartbeats; riser into THE BURST at 31.04, then a major-key bloom
for hb in (28.65, 29.45, 30.2): place(mus, heartbeat() * 0.9, hb)
place(mus, riser(1.15, 400, 9000) * 0.5, 29.9)
bloom = pad([62, 66, 69, 74, 78], 4.5, a=0.05, r=2.0, bright=6) * 0.55
place(mus, reverb(bloom, 2.5, 0.4), 31.04)
for tt2, m in ((31.3, 86), (31.7, 90), (32.1, 93), (32.6, 98)): place(mus, bell(m, 3.0, 0.2), tt2)
# E. 35–39.6 "impossible": low cluster, retreat
place(mus, pad([38, 39, 45], 4.6, a=0.05, r=1.2, bright=8) * 0.45, 35.0)
place(mus, drone(33, 4.6, a=0.3, r=1.0) * 0.4, 35.0)
# F. 39.6–47.5 the master: dark drone, a whisper of noise, the final sting on "คือใคร" (44.64), fade to silence for the loop
place(mus, drone(31, 7.9, a=0.8, r=2.5) * 0.5, 39.6)
place(mus, band(rng.standard_normal(int(7 * SR)), 300, 1500) * env(int(7 * SR), 2, 3) * 0.06, 39.8)
place(mus, pad([37, 38, 44, 50], 3.0, a=0.01, r=2.4, bright=12) * 0.6, 44.62)
place(mus, taiko(55, 2.0, 1.1), 44.62)
mus = reverb(mus, 2.2, 0.22)
mus[int(47.1 * SR):] *= np.linspace(1, 0, len(mus) - int(47.1 * SR)) ** 2
write(os.path.join(HERE, 'music.wav'), norm(mus, 0.85))

# ---------------- sound effects ----------------
def fx_whoosh(d=1.2, lo=150, hi=2500):
    n = band(rng.standard_normal(int(d * SR)), lo, hi); e = np.sin(np.linspace(0, np.pi, len(n))) ** 2; return n * e
def fx_roar(d=3.6):  # the black fire: low rumbling flame, growing
    n = band(rng.standard_normal(int(d * SR)), 40, 900); t = t_(d)
    return n * (0.3 + 0.7 * (t / d) ** 2) * (1 + 0.4 * np.sin(2 * np.pi * 7 * t)) * env(len(t), 0.05, 0.05)
def fx_shatter():
    x = np.zeros(int(1.6 * SR))
    for i in range(30): place(x, bell(rng.uniform(88, 104), 0.8, rng.uniform(0.1, 0.4)), rng.uniform(0, 0.25))
    place(x, band(rng.standard_normal(int(0.3 * SR)), 2000, 12000) * np.exp(-t_(0.3) * 15), 0); return x
def fx_ignite():
    d = 1.4; n = band(rng.standard_normal(int(d * SR)), 80, 3000); t = t_(d); return n * np.minimum(1, t * 6) * np.exp(-t * 1.2)
def fx_boom():
    d = 3.5; t = t_(d); f = 38 * (1 + 2.5 * np.exp(-t * 9)); sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    crack = band(rng.standard_normal(len(t)), 500, 14000) * np.exp(-t * 6) * 0.7
    air = band(rng.standard_normal(len(t)), 3000, 16000) * np.exp(-t * 1.4) * 0.25
    return reverb(sub + crack + air, 2.5, 0.35)
def fx_ash():
    d = 2.4; x = band(rng.standard_normal(int(d * SR)), 1500, 9000) * 0.25; x *= env(len(x), 0.3, 1.5)
    for i in range(40): place(x, bell(rng.uniform(96, 108), 0.4, 0.05), rng.uniform(0, 2))
    return x
def fx_snuff():
    d = 0.9; n = band(rng.standard_normal(int(d * SR)), 200, 2000); t = t_(d); return n * np.exp(-t * 6)
def fx_smoke():
    d = 2.2; n = band(rng.standard_normal(int(d * SR)), 60, 700); return n * np.sin(np.linspace(0, np.pi, len(n)))
def fx_flare():
    d = 0.8; t = t_(d); x = np.sin(2 * np.pi * (300 + 900 * t) * t) * np.exp(-t * 4) * 0.4 + band(rng.standard_normal(len(t)), 1000, 6000) * np.exp(-t * 7) * 0.3; return x
def fx_march(d=3.4):
    x = np.zeros(int(d * SR))
    for i, tt in enumerate(np.arange(0, d - 0.3, 60 / 100 / 2)): place(x, band(rng.standard_normal(int(0.12 * SR)), 80, 1500) * np.exp(-t_(0.12) * 30) * (0.7 + 0.3 * (i % 2)), tt)
    return x

FX = {'roar': fx_roar(), 'shatter': fx_shatter(), 'whoosh': fx_whoosh(), 'whoosh_fast': fx_whoosh(0.7, 300, 5000), 'ignite': fx_ignite(),
      'boom': fx_boom(), 'ash': fx_ash(), 'snuff': fx_snuff(), 'smoke': fx_smoke(), 'flare': fx_flare(), 'march': fx_march()}
for name, x in FX.items(): write(os.path.join(SFX, name + '.wav'), norm(x, 0.9))

CUES = [  # time, sfx, dB — about half the cuts get nothing; the loudest non-voice hit is the burst
    (0.0, 'roar', -12), (5.12, 'shatter', -16), (18.7, 'march', -18), (19.9, 'flare', -20), (22.44, 'ignite', -12),
    (26.95, 'whoosh_fast', -12), (27.4, 'roar', -16), (31.04, 'boom', -2), (32.6, 'ash', -18), (35.1, 'snuff', -14),
    (38.4, 'flare', -20), (41.3, 'smoke', -14),
]
with open(os.path.join(HERE, 'sfx.csv'), 'w') as f:
    f.write('# time_sec,file,volume_db  (synthesized here)\n')
    for tt, name, db in CUES: f.write(f'{tt},{os.path.join(SFX, name + ".wav")},{db}\n')
print('music.wav', round(len(mus) / SR, 1), 's; sfx:', len(FX))
