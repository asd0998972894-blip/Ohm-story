#!/usr/bin/env python3
"""Self-made score + SFX for "Four Kingdoms EP.1" (numpy synthesis only — no samples, no AI music models).
Writes audio/music.wav (one continuous score whose mood follows the story sections), audio/sfx/*.wav
and audio/sfx.csv for skills/ohm-audio-mix.  Run:  python3 make_audio.py
"""
import os, wave, numpy as np

SR = 48000
OUT = os.path.dirname(os.path.abspath(__file__))
TOTAL = 109.5
rng = np.random.default_rng(7)

def t_(d): return np.arange(int(d * SR)) / SR
def note(n): return 440.0 * 2 ** ((n - 69) / 12)  # midi -> Hz

def fft_filter(x, lo=None, hi=None):
    n = len(x); N = 1 << (n - 1).bit_length()
    X = np.fft.rfft(x, N); f = np.fft.rfftfreq(N, 1 / SR); m = np.ones_like(f)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)
    return np.fft.irfft(X * m, N)[:n]

def sweep_filter(x, cut0, cut1, block=4096):
    out = np.zeros_like(x); nb = int(np.ceil(len(x) / block)); win = np.hanning(block * 2)
    for i in range(nb * 2 - 1):
        s = i * block // 2; seg = x[s:s + block]
        if len(seg) < 8: break
        c = cut0 * (cut1 / cut0) ** (s / max(1, len(x)))
        y = fft_filter(seg, hi=c) * np.hanning(len(seg))
        out[s:s + len(seg)] += y
    return out

def env(n, a, r, sus=1.0):
    e = np.ones(n) * sus; A = min(n, int(a * SR)); R = min(n - A, int(r * SR))
    if A: e[:A] = np.linspace(0, sus, A)
    if R: e[n - R:] *= np.linspace(1, 0, R)
    return e

def reverb(x, dur=2.4, mix=0.35, seed=1):
    r = np.random.default_rng(seed); n = int(dur * SR)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / SR * (6.9 / dur)); ir = fft_filter(ir, hi=6000); ir /= np.sqrt((ir ** 2).sum())
    N = 1 << (len(x) + n - 1).bit_length()
    wet = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x) + n]
    y = np.zeros(len(x) + n); y[:len(x)] += x * (1 - mix); y += wet * mix * 0.6
    return y

def place(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if j > i: buf[i:j] += x[:j - i]

# ---------- instruments ----------
def pad(freqs, d, a=1.5, r=1.5, bright=6, vib=0.003):
    t = t_(d); y = np.zeros_like(t)
    for f in freqs:
        for det in (-0.004, 0.0, 0.0045):
            ph = 2 * np.pi * f * (1 + det) * (t + vib * np.sin(2 * np.pi * 5.1 * t) / (2 * np.pi * 5.1))
            for h in range(1, bright + 1): y += np.sin(ph * h) / h ** 1.3
    return y / (len(freqs) * 3 * 2.2) * env(len(t), a, r)

def choir(freqs, d, a=2, r=2):
    t = t_(d); y = np.zeros_like(t)
    for f in freqs:
        for k, det in enumerate((-0.006, -0.002, 0.003, 0.007)):
            vib = 0.004 * np.sin(2 * np.pi * (4.6 + k * 0.3) * t + k)
            ph = 2 * np.pi * f * (1 + det) * t + 2 * np.pi * f * np.cumsum(vib) / SR
            y += np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return y / (len(freqs) * 4 * 1.5) * env(len(t), a, r)

def bell(f, d=2.5, amp=1.0):
    t = t_(d); y = np.zeros_like(t)
    for p, a, dec in ((1, 1, 1.6), (2.0, 0.5, 1.0), (2.76, 0.35, 0.7), (5.4, 0.2, 0.35)):
        y += a * np.sin(2 * np.pi * f * p * t) * np.exp(-t / dec)
    return y * amp * 0.4 * env(len(t), 0.003, 0.05)

def pluck(f, d=1.2, amp=1.0):
    t = t_(d); y = sum(np.sin(2 * np.pi * f * h * t) * np.exp(-t * (2.5 + h * 1.5)) / h for h in range(1, 7))
    return y * amp * 0.5 * env(len(t), 0.002, 0.05)

def drum(f0=110, f1=45, d=1.0, amp=1.0, noise=0.4, dec=0.35):
    t = t_(d); f = f1 + (f0 - f1) * np.exp(-t * 18); ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t / dec)
    y += noise * fft_filter(rng.standard_normal(len(t)), hi=1800) * np.exp(-t / 0.05)
    return y * amp

def strings_ostinato(n_midi, d, bpm, amp=0.25):
    t = t_(d); y = np.zeros_like(t); step = 60 / bpm / 4
    for k in range(int(d / step)):
        s = pad([note(n_midi)], step * 0.9, a=0.01, r=0.05, bright=8, vib=0)
        s *= (1.0 if k % 4 == 0 else 0.6); place(y, s, k * step)
    return y * amp

def noise(d): return rng.standard_normal(int(d * SR))

# ---------- score ----------
mus = np.zeros(int((TOTAL + 4) * SR))
DM, BB, F, C, A, GM = [50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 57, 60], [48, 55, 60, 64], [45, 52, 57, 61], [43, 50, 55, 58]

# A. 0–5.35 hook: deep drone + shimmering swell into the flash
dr = pad([note(38), note(45)], 5.6, a=1.0, r=0.6, bright=4) * 0.9
sh = sweep_filter(noise(5.3), 300, 9000) * np.linspace(0, 1, int(5.3 * SR)) ** 2 * 0.25
place(mus, dr, 0); place(mus, sh, 0.05)
for i, n in enumerate([74, 77, 81, 86]): place(mus, bell(note(n), 2.5, 0.5), 0.6 + i * 1.0)

# B. 5.35–33.41 epic but calm: Dm Bb F C x2, harp arpeggios, timpani on each kingdom
prog = [DM, BB, F, C, DM, BB, GM, A]
t0 = 5.35; bar = (33.41 - t0) / len(prog)
for i, ch in enumerate(prog):
    place(mus, pad([note(n) for n in ch], bar + 1.2, a=0.8, r=1.2) * 0.8, t0 + i * bar)
    place(mus, pad([note(ch[0] - 12)], bar + 0.8, a=0.3, r=0.8, bright=3) * 0.6, t0 + i * bar)
    for k in range(8):
        n = ch[[0, 1, 2, 3, 2, 1, 2, 3][k]] + 12
        place(mus, pluck(note(n), 1.4, 0.35), t0 + i * bar + k * bar / 8)
for tt in (10.84, 14.60, 18.32, 21.72, 25.63): place(mus, drum(90, 48, 1.6, 0.9, 0.3, 0.5), tt)
place(mus, choir([note(n) for n in [62, 65, 69]], 7.8, a=2.5, r=2.0) * 0.5, 25.63)

# C. 33.41–49.41 disaster: hard stop, then low cluster + pulsing ostinato, rising
place(mus, drum(70, 35, 2.5, 1.2, 0.6, 0.8), 33.55)
place(mus, pad([note(n) for n in [38, 39, 45]], 16.2, a=2.0, r=1.0, bright=5) * 0.9, 33.9)
place(mus, strings_ostinato(38, 15.3, 112, 0.22) * np.linspace(0.4, 1.2, int(15.3 * SR)), 34.1)
for tt in (37.6, 40.5, 42.88, 45.83): place(mus, drum(80, 40, 1.5, 1.0, 0.5, 0.45), tt)

# D. 49.41–65.43 threat + army: war drums 100 bpm, low brass stabs
beat = 60 / 100
for k in range(int((65.43 - 49.41) / beat)):
    tt = 49.41 + k * beat
    place(mus, drum(120, 50, 0.9, 0.75 if k % 2 else 1.0, 0.35, 0.3), tt)
    if k % 4 == 3: place(mus, drum(200, 90, 0.4, 0.45, 0.6, 0.12), tt + beat / 2)
place(mus, pad([note(n) for n in [38, 45, 50]], 16, a=1.0, r=1.0, bright=9) * 0.55, 49.41)
for tt, ch in ((54.39, [38, 44, 50]), (57.0, [37, 44, 49]), (59.93, [38, 45, 50]), (62.7, [39, 46, 51])):
    place(mus, pad([note(n) for n in ch], 1.4, a=0.02, r=0.9, bright=10) * 0.9, tt)

# E1. 65.43–79.16 Ohm + escape: minor pad, heartbeat, quick pulse while running
place(mus, pad([note(n) for n in [45, 52, 57, 60]], 6.5, a=0.6, r=1.0) * 0.7, 65.43)
place(mus, pad([note(n) for n in [41, 48, 53, 57]], 7.8, a=0.6, r=1.4) * 0.7, 71.37)
tt = 65.6
while tt < 79.0:  # heartbeat, faster once Ohm runs
    place(mus, drum(60, 38, 0.4, 0.55, 0.05, 0.12), tt); place(mus, drum(60, 38, 0.4, 0.35, 0.05, 0.12), tt + 0.22)
    tt += 0.8 if tt < 71.37 else 0.55
place(mus, strings_ostinato(45, 4.2, 140, 0.18), 71.4)

# E2. 79.16–90.24 temple: glassy bells + choir, then the burst
place(mus, choir([note(n) for n in [57, 62, 64]], 11.5, a=2.0, r=1.5) * 0.7, 79.16)
for k, n in enumerate([81, 86, 88, 93, 88, 86, 81, 86, 88, 93]): place(mus, bell(note(n), 2.2, 0.45), 79.3 + k * 0.38)
place(mus, choir([note(n) for n in [50, 57, 62, 66, 69]], 7.0, a=0.05, r=3.0) * 1.1, 83.65)
for k, n in enumerate([74, 78, 81, 86, 90, 93]): place(mus, bell(note(n), 3.0, 0.5), 83.7 + k * 0.12)

# E3. 90.24–102.21 revelation: bright D major swell, rising
place(mus, pad([note(n) for n in [50, 57, 62, 66]], 4.8, a=1.5, r=0.8) * 0.8, 90.24)
place(mus, pad([note(n) for n in [47, 54, 59, 62]], 3.8, a=0.4, r=0.8) * 0.8, 94.86)
place(mus, pad([note(n) for n in [43, 50, 55, 59, 62]], 3.8, a=0.4, r=0.8) * 0.85, 98.5)
place(mus, choir([note(n) for n in [62, 66, 69]], 11.8, a=3.0, r=1.5) * 0.6, 90.4)
for tt in (94.95, 97.4, 99.9): place(mus, drum(90, 45, 1.6, 1.0, 0.4, 0.55), tt)

# E4. 102.21–109.5 ending: suspended chord, sting on the fade, long tail
place(mus, pad([note(n) for n in [50, 55, 57, 62]], 6.0, a=0.6, r=2.5) * 0.8, 102.21)
place(mus, drum(70, 32, 3.0, 1.4, 0.6, 1.0), 107.85)
place(mus, pad([note(n) for n in [38, 45, 50, 57]], 3.5, a=0.02, r=3.0, bright=10) * 0.9, 107.85)

mus = reverb(mus, 2.6, 0.38)[: int((TOTAL + 1.5) * SR)]
mus /= np.max(np.abs(mus)) + 1e-9
stereo = np.stack([mus, np.concatenate([np.zeros(240), mus[:-240]])], 1) * 0.85

def write(path, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = x[:, None]
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

write(os.path.join(OUT, 'music.wav'), stereo)

# ---------- SFX ----------
S = os.path.join(OUT, 'sfx'); os.makedirs(S, exist_ok=True)
def norm(x, peak=0.9): return x / (np.max(np.abs(x)) + 1e-9) * peak
def whoosh(d=1.0, lo=300, hi=4000):
    n = noise(d); y = sweep_filter(n, lo, hi) ; e = np.sin(np.linspace(0, np.pi, len(y))) ** 2
    return y * e
sfx = {}
sfx['riser'] = norm(sweep_filter(noise(1.2), 200, 12000) * np.linspace(0, 1, int(1.2 * SR)) ** 3)
fl = drum(80, 30, 2.5, 1.0, 1.0, 0.9) + 0.5 * fft_filter(noise(2.5), lo=3000) * np.exp(-t_(2.5) / 0.6)
sfx['flash'] = norm(reverb(fl, 2.0, 0.4))
cr = fft_filter(noise(1.6), lo=400, hi=5000) * env(int(1.6 * SR), 0.05, 0.8) * 0.5
for k in range(60): place(cr, drum(3000, 1500, 0.02, rng.uniform(0.3, 1), 0.0, 0.004), rng.uniform(0, 1.5))
sfx['fire'] = norm(cr + whoosh(1.6, 200, 2500))
sp = fft_filter(noise(1.4), lo=500, hi=7000) * np.exp(-t_(1.4) / 0.35)
sfx['water'] = norm(sp + 0.6 * whoosh(1.4, 300, 3000))
sfx['wind'] = norm(sweep_filter(noise(2.2), 400, 1500) * np.sin(np.linspace(0, np.pi, int(2.2 * SR))) * (1 + 0.4 * np.sin(t_(2.2) * 9)))
st = drum(70, 30, 2.5, 1.0, 0.8, 0.7) + 0.6 * fft_filter(noise(2.5), hi=200) * np.exp(-t_(2.5) / 0.9)
sfx['stomp'] = norm(reverb(st, 1.5, 0.3))
sfx['hit'] = norm(reverb(drum(60, 30, 2.0, 1.0, 0.8, 0.6), 2.5, 0.5))
df = fft_filter(noise(2.0), hi=900) * env(int(2.0 * SR), 0.3, 1.0) + 0.5 * pad([note(26), note(27)], 2.0, 0.3, 1.0, 3)
sfx['darkfire'] = norm(df)
fz = (pad([note(84), note(85)], 1.8, 0.05, 1.2, 2) * np.exp(-t_(1.8) / 0.7)) + 0.3 * sweep_filter(noise(1.8), 8000, 600) * np.exp(-t_(1.8) / 0.5)
sfx['freeze'] = norm(reverb(fz, 2.0, 0.5))
th = fft_filter(noise(3.5), hi=700) * np.exp(-t_(3.5) / 1.0) + 0.6 * fft_filter(noise(3.5), lo=2000) * np.exp(-t_(3.5) / 0.08)
sfx['thunder'] = norm(th)
rb = fft_filter(noise(3.4), hi=120) * env(int(3.4 * SR), 0.4, 1.2) + 0.5 * np.sin(2 * np.pi * 34 * t_(3.4)) * env(int(3.4 * SR), 0.4, 1.2)
for k in range(25): place(rb, drum(400, 150, 0.08, rng.uniform(0.1, 0.4), 0.3, 0.03), rng.uniform(0.2, 3.0))
sfx['quake'] = norm(rb)
sfx['magic'] = norm(whoosh(1.5, 600, 6000) * 0.6 + sum(bell(note(n), 1.5, 0.3) for n in (88, 91, 95)) * 0.5)
pp = fft_filter(noise(0.9), lo=1500, hi=8000) * np.abs(np.sin(t_(0.9) * 40)) * env(int(0.9 * SR), 0.02, 0.3)
sfx['scroll'] = norm(pp)
sfx['sting'] = norm(reverb(pad([note(n) for n in (37, 43, 49, 55)], 1.5, 0.01, 1.2, 12) + drum(90, 40, 1.5, 1.0, 0.5, 0.4), 2.0, 0.4))
mar = np.zeros(int(5.4 * SR))
for k in range(int(5.4 * 1.8)): place(mar, drum(90, 45, 0.25, 0.8, 0.5, 0.06), k / 1.8); place(mar, 0.15 * drum(3000, 2000, 0.05, 1, 0, 0.01), k / 1.8)
sfx['march'] = norm(mar)
sfx['fireball'] = norm(whoosh(0.7, 500, 3500))
run = np.zeros(int(4.2 * SR))
for k in range(int(4.2 * 3.4)): place(run, drum(160, 70, 0.12, 0.8, 0.8, 0.03), k / 3.4)
sfx['run'] = norm(run)
sfx['reveal'] = norm(reverb(sum(bell(note(n), 2.5, 0.4) for n in (81, 86, 88, 93)) + whoosh(2.5, 2000, 9000) * 0.3, 2.5, 0.5))
sfx['echo'] = norm(reverb(whoosh(1.6, 150, 1200), 3.0, 0.7))
sfx['pillar'] = norm(reverb(drum(60, 28, 2.5, 1.0, 1.0, 0.8) + 0.6 * sweep_filter(noise(2.5), 300, 10000) * np.exp(-t_(2.5) / 1.0), 2.5, 0.4))
sfx['dark'] = norm(reverb(pad([note(n) for n in (26, 32)], 2.5, 0.2, 1.5, 9) * 1.0, 2.5, 0.4))
for k, v in sfx.items(): write(os.path.join(S, k + '.wav'), v)

CUES = [  # time, sfx, dB  (times on the narration timeline)
    (4.15, 'riser', -12), (5.25, 'flash', -9), (11.0, 'fire', -15), (14.75, 'water', -15), (18.45, 'wind', -15),
    (22.95, 'stomp', -11), (33.45, 'hit', -9), (37.7, 'darkfire', -12), (40.7, 'freeze', -14), (44.45, 'thunder', -10),
    (46.0, 'quake', -11), (49.9, 'magic', -14), (54.55, 'scroll', -15), (56.95, 'sting', -11), (60.0, 'march', -15),
    (66.2, 'fireball', -18), (67.8, 'fireball', -18), (69.4, 'fireball', -18), (71.4, 'run', -15), (75.7, 'reveal', -14),
    (83.6, 'flash', -8), (90.3, 'echo', -14), (95.05, 'pillar', -10), (100.0, 'dark', -12), (107.8, 'hit', -9),
]
with open(os.path.join(OUT, 'sfx.csv'), 'w') as f:
    f.write('# time_sec,file,volume_db  (self-made, numpy synthesis)\n')
    for tt, name, db in CUES: f.write(f'{tt},{os.path.join(S, name + ".wav")},{db}\n')
print('music.wav', stereo.shape[0] / SR, 's; sfx:', len(sfx))
