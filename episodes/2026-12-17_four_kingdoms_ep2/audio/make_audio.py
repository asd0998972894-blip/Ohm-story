#!/usr/bin/env python3
"""Self-made score + SFX for "Four Kingdoms EP.2" (numpy synthesis only — no samples, no AI music models).
Writes audio/music.wav (one continuous score whose mood follows the story sections), audio/sfx/*.wav
and audio/sfx.csv for skills/ohm-audio-mix.  Run:  python3 make_audio.py
"""
import os, wave, numpy as np

SR = 48000
OUT = os.path.dirname(os.path.abspath(__file__))
TOTAL = 115.0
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

# ---------- score (EP.2 timeline; shot cuts: 4.68 10.64 18.44 31.44 38.32 45.67 48.32 53.14 57.2 60.16 63.12
#             65.48 70.2 74.44 79.07 84.95 91.87 97.45 103.06 108.6) ----------
mus = np.zeros(int((TOTAL + 4) * SR))
DM, BB, F, C, A, GM = [50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 57, 60], [48, 55, 60, 64], [45, 52, 57, 61], [43, 50, 55, 58]
D_MAJ, G_MAJ, BM = [50, 57, 62, 66], [43, 50, 55, 59], [47, 54, 59, 62]

# A. 0–4.68 hook: pounding drums under the fireball, the burst, then a wide title chord
for k, tt in enumerate((0.05, 0.45, 0.8, 1.1, 1.35)): place(mus, drum(110, 45, 0.9, 0.6 + k * 0.1, 0.4, 0.3), tt)
place(mus, sweep_filter(noise(1.6), 300, 9000) * np.linspace(0, 1, int(1.6 * SR)) ** 2 * 0.3, 0.1)
place(mus, choir([note(n) for n in [50, 57, 62, 66, 69]], 3.4, a=0.03, r=1.8) * 1.0, 1.7)
place(mus, pad([note(n) for n in [38, 45, 50]], 3.2, a=0.05, r=1.5, bright=6) * 0.9, 1.7)

# B1. 4.68–18.44 the spark + the voice: glassy bells over a soft Dm pad, whisper shimmer
place(mus, pad([note(n) for n in DM], 6.4, a=1.2, r=1.5) * 0.55, 4.6)
place(mus, pad([note(n) for n in BB], 8.2, a=1.5, r=1.8) * 0.55, 10.5)
for k, n in enumerate([81, 86, 88, 93, 88, 86, 81, 84, 86, 81, 77, 81]): place(mus, bell(note(n), 2.4, 0.35), 5.0 + k * 1.05)
place(mus, choir([note(n) for n in [62, 65, 69]], 7.5, a=2.5, r=2.0) * 0.45, 10.9)

# B2. 18.44–31.44 legend: harp arpeggios; one tone per element as it lights; the fifth = bright chord; beams = shimmer
t0 = 18.44; prog = [DM, BB, F, C]; bar = (23.5 - t0) / 2
for i, ch in enumerate([DM, BB]):
    place(mus, pad([note(n) for n in ch], bar + 1.0, a=0.8, r=1.0) * 0.6, t0 + i * bar)
    for k in range(8): place(mus, pluck(note(ch[[0, 1, 2, 3, 2, 1, 2, 3][k]] + 12), 1.3, 0.3), t0 + i * bar + k * bar / 8)
for tt, n in ((23.6, 62), (24.4, 65), (25.2, 69), (25.92, 72)):
    place(mus, bell(note(n + 12), 2.4, 0.55), tt); place(mus, drum(90, 48, 1.2, 0.6, 0.2, 0.4), tt)
place(mus, pad([note(n) for n in D_MAJ], 4.8, a=0.05, r=1.5) * 0.8, 26.8)
place(mus, choir([note(n) for n in [62, 66, 69, 74]], 4.8, a=0.4, r=1.8) * 0.75, 26.8)
for k, n in enumerate([74, 78, 81, 86, 90]): place(mus, bell(note(n), 2.5, 0.4), 26.85 + k * 0.12)
place(mus, pad([note(n) for n in G_MAJ], 3.2, a=0.4, r=1.2) * 0.6, 28.6)
place(mus, sweep_filter(noise(2.4), 1500, 9000) * np.sin(np.linspace(0, np.pi, int(2.4 * SR))) * 0.12, 28.6)

# B3. 31.44–38.32 the last keeper: warm, sad (Bb -> Gm), slow choir
place(mus, pad([note(n) for n in BB], 3.6, a=0.6, r=1.2) * 0.65, 31.4)
place(mus, pad([note(n) for n in GM], 3.6, a=0.6, r=1.5) * 0.65, 34.8)
place(mus, choir([note(n) for n in [58, 62, 65]], 6.8, a=1.5, r=2.0) * 0.55, 31.6)
for k, n in enumerate([70, 69, 67, 65, 62]): place(mus, pluck(note(n), 1.6, 0.35), 31.8 + k * 1.2)

# B4. 38.32–45.67 balance breaks: low cluster + nervous ostinato rising
place(mus, pad([note(n) for n in [38, 39, 45]], 7.6, a=1.5, r=0.4, bright=5) * 0.8, 38.3)
place(mus, strings_ostinato(38, 7.2, 112, 0.2) * np.linspace(0.3, 1.1, int(7.2 * SR)), 38.4)

# C. "ทันใดนั้น" 45.9: hard stop, quake; war drums from the army (48.32) to the attack
place(mus, drum(70, 35, 2.5, 0.75, 0.6, 0.8), 45.8)  # softer than the burst (QA: loudest must be the payoff)
place(mus, pad([note(n) for n in [38, 44]], 2.6, a=0.3, r=0.6, bright=4) * 0.7, 45.9)
beat = 60 / 104
for k in range(int((63.1 - 48.32) / beat)):
    tt = 48.32 + k * beat
    place(mus, drum(120, 50, 0.9, 0.75 if k % 2 else 1.0, 0.35, 0.3), tt)
    if k % 4 == 3: place(mus, drum(200, 90, 0.4, 0.45, 0.6, 0.12), tt + beat / 2)
place(mus, pad([note(n) for n in [38, 45, 50]], 14.8, a=1.0, r=1.0, bright=9) * 0.5, 48.32)
for tt, ch in ((53.2, [38, 44, 50]), (57.4, [37, 44, 49]), (60.2, [39, 46, 51])):
    place(mus, pad([note(n) for n in ch], 1.6, a=0.02, r=1.0, bright=10) * 0.9, tt)
place(mus, strings_ostinato(50, 2.3, 150, 0.22), 63.1)

# D. 65.48–84.95 slow motion -> BURST at 68.96 -> wonder -> the army falls back
place(mus, pad([note(n) for n in [38, 45]], 3.6, a=0.2, r=0.3, bright=3) * 0.7, 65.4)
tt = 65.6
while tt < 68.8: place(mus, drum(60, 38, 0.4, 0.6, 0.05, 0.12), tt); place(mus, drum(60, 38, 0.4, 0.4, 0.05, 0.12), tt + 0.24); tt += 0.9
place(mus, sweep_filter(noise(1.0), 400, 12000) * np.linspace(0, 1, int(1.0 * SR)) ** 3 * 0.35, 67.95)
place(mus, choir([note(n) for n in [50, 57, 62, 66, 69, 74]], 6.0, a=0.03, r=2.5) * 1.15, 68.96)
place(mus, pad([note(n) for n in [38, 50, 57, 62, 66]], 5.4, a=0.03, r=2.0, bright=8) * 0.9, 68.96)
for k, n in enumerate([74, 78, 81, 86, 90, 93]): place(mus, bell(note(n), 3.0, 0.5), 69.0 + k * 0.1)
place(mus, pad([note(n) for n in BM], 4.4, a=0.8, r=1.2) * 0.55, 74.4)
place(mus, pad([note(n) for n in [38, 44, 49]], 5.9, a=0.6, r=1.0, bright=6) * 0.6, 79.07)
for tt in (79.3, 81.0, 82.0): place(mus, drum(80, 40, 1.2, 0.7, 0.4, 0.4), tt)

# E. 84.95– "the master" (dark) -> morning (warm, sad) -> resolve (rising) -> who (dark) -> open ending
place(mus, pad([note(n) for n in [26, 33, 38, 39]], 6.9, a=1.0, r=1.0, bright=7) * 0.8, 84.95)
place(mus, pad([note(n) for n in F], 5.6, a=1.5, r=1.0) * 0.6, 91.87)
for k, n in enumerate([72, 69, 67, 65, 64]): place(mus, pluck(note(n), 1.8, 0.3), 92.2 + k * 1.0)
place(mus, pad([note(n) for n in D_MAJ], 2.8, a=0.6, r=0.4) * 0.65, 97.45)
place(mus, pad([note(n) for n in G_MAJ + [62]], 2.8, a=0.3, r=0.8) * 0.7, 100.25)
place(mus, choir([note(n) for n in [62, 66, 69]], 5.4, a=2.0, r=1.0) * 0.55, 97.6)
for tt in (99.85, 101.3, 102.3): place(mus, drum(90, 45, 1.6, 1.0, 0.4, 0.55), tt)
place(mus, pad([note(n) for n in [26, 32, 38]], 5.6, a=0.4, r=1.0, bright=8) * 0.8, 103.06)
place(mus, pad([note(n) for n in [50, 55, 57, 62]], 4.6, a=1.0, r=1.5) * 0.6, 108.6)
place(mus, drum(70, 32, 3.0, 1.4, 0.6, 1.0), 111.6)
place(mus, pad([note(n) for n in [38, 45, 50, 57]], 3.2, a=0.02, r=2.5, bright=10) * 0.85, 111.6)
place(mus, bell(note(86), 3.0, 0.4), 113.6); place(mus, bell(note(93), 3.0, 0.3), 113.75)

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

CUES = [  # time, sfx, dB  (times on the EP.2 narration timeline)
    (0.25, 'fireball', -14), (1.68, 'flash', -8), (5.2, 'magic', -18), (10.9, 'echo', -15),
    (23.55, 'fire', -17), (24.35, 'water', -17), (25.15, 'wind', -17), (25.85, 'stomp', -14), (26.75, 'reveal', -14), (28.55, 'magic', -16),
    (34.0, 'reveal', -16), (39.3, 'thunder', -16), (41.2, 'darkfire', -16),
    (45.75, 'quake', -13), (48.4, 'march', -14), (57.3, 'darkfire', -11), (63.95, 'fireball', -11),
    (66.0, 'echo', -16), (68.93, 'flash', -3), (68.93, 'stomp', -6), (71.15, 'freeze', -12), (71.2, 'magic', -15), (75.3, 'hit', -12),
    (81.9, 'wind', -16), (83.0, 'march', -17), (88.7, 'dark', -12), (89.55, 'echo', -14),
    (92.0, 'wind', -19), (99.85, 'reveal', -14), (103.1, 'darkfire', -15), (106.6, 'dark', -13), (111.6, 'sting', -10),
]
with open(os.path.join(OUT, 'sfx.csv'), 'w') as f:
    f.write('# time_sec,file,volume_db  (self-made, numpy synthesis)\n')
    for tt, name, db in CUES: f.write(f'{tt},{os.path.join(S, name + ".wav")},{db}\n')
print('music.wav', stereo.shape[0] / SR, 's; sfx:', len(sfx))
