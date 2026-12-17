#!/usr/bin/env python3
"""Self-made score + SFX for "Four Kingdoms EP.3: King of Flames" (numpy synthesis only, no samples, no AI music
models). Writes audio/music.wav (one score whose mood follows the story), audio/sfx/*.wav and audio/sfx.csv for
skills/ohm-audio-mix.  Run:  python3 make_audio.py
"""
import os, wave, numpy as np

SR = 48000
OUT = os.path.dirname(os.path.abspath(__file__))
TOTAL = 93.5
rng = np.random.default_rng(11)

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


# ---------- score (EP.3 timeline; cuts: 4.48 9.52 14.76 22.70 26.60 33.30 39.88 41.72 46.60 49.86 54.78 58.42
#             61.64 66.10 69.94 71.72 74.82 78.30 84.10 87.56; hero hit 61.24) ----------
mus = np.zeros(int((TOTAL + 4) * SR))
D_MAJ, G_MAJ, A_MAJ, BM = [50, 57, 62, 66], [43, 50, 55, 59], [45, 52, 57, 61], [47, 54, 59, 62]
DM, BB, F, C, GM = [50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 57, 60], [48, 55, 60, 64], [43, 50, 55, 58]

# A. 0-4.48 HOOK: the black fire - low drone, two war-drum hits, dark rising cluster into the title
place(mus, pad([note(n) for n in [26, 33, 38, 39]], 4.6, a=0.05, r=0.5, bright=7) * 0.9, 0.0)
for tt, a in ((0.08, 1.0), (1.3, 0.8), (2.5, 0.9), (3.2, 0.7), (3.6, 0.8), (3.95, 1.0)): place(mus, drum(95, 40, 1.2, a, 0.5, 0.45), tt)
place(mus, sweep_filter(noise(1.6), 300, 9000) * np.linspace(0, 1, int(1.6 * SR)) ** 3 * 0.32, 2.9)
# TITLE 4.48: wide choir + brass chord (D minor -> D major lift on the title card)
place(mus, choir([note(n) for n in [50, 57, 62, 65, 69]], 5.0, a=0.03, r=2.0) * 1.0, 4.5)
place(mus, pad([note(n) for n in [38, 45, 50, 57]], 5.0, a=0.03, r=2.0, bright=10) * 0.85, 4.5)
place(mus, drum(70, 32, 2.5, 1.2, 0.6, 0.9), 4.48)

# B. 9.52-14.76 JOURNEY: hopeful D major, plucked arpeggio at 96 bpm + warm pad
bar = 60 / 96 * 4
for i, ch in enumerate([D_MAJ, A_MAJ, BM, G_MAJ][:3]):
    t0 = 9.5 + i * bar * 0.85
    place(mus, pad([note(n) for n in ch], bar * 0.85 + 0.8, a=0.5, r=0.8) * 0.5, t0)
    for k in range(8): place(mus, pluck(note(ch[[0, 1, 2, 3, 2, 3, 1, 2][k]] + 12), 1.2, 0.32), t0 + k * bar * 0.85 / 8)

# C. 14.76-22.70 REVEAL: the capital - grand choir, timpani roll, bright brass, boom on the volcano (20.0)
for i, (ch, tt, d) in enumerate(((D_MAJ, 14.8, 2.7), (G_MAJ, 17.5, 2.5), (A_MAJ, 20.0, 2.8))):
    place(mus, pad([note(n) for n in [ch[0] - 12] + ch], d + 1.0, a=0.3, r=1.0, bright=9) * 0.75, tt)
    place(mus, choir([note(n + 12) for n in ch[1:]], d + 1.0, a=0.4, r=1.2) * 0.7, tt)
tt = 14.85
while tt < 15.9: place(mus, drum(110, 60, 0.3, 0.25 + (tt - 14.85) * 0.5, 0.2, 0.1), tt); tt += 0.07
place(mus, drum(110, 45, 1.5, 0.9, 0.4, 0.5), 15.84)
place(mus, drum(60, 28, 3.0, 1.1, 0.7, 1.0), 20.0)
for k, n in enumerate([74, 78, 81, 86]): place(mus, bell(note(n), 2.6, 0.35), 21.6 + k * 0.12)

# D. 22.70-26.60 BLACK FIRE: turn to minor, low drone; dark hit on "ดำ" (25.16)
place(mus, pad([note(n) for n in DM], 2.4, a=0.3, r=1.0) * 0.6, 22.7)
place(mus, pad([note(n) for n in [38, 39, 44]], 4.2, a=0.8, r=0.6, bright=6) * 0.75, 23.6)
place(mus, drum(55, 30, 2.0, 0.9, 0.5, 0.8), 25.1)

# E. 26.60-33.30 GATE: tension ostinato (low strings) + low drums every bar
place(mus, strings_ostinato(38, 6.6, 108, 0.2) * np.linspace(0.5, 1.0, int(6.6 * SR)), 26.6)
place(mus, pad([note(n) for n in [38, 45, 46]], 6.8, a=0.6, r=0.6, bright=7) * 0.5, 26.6)
for tt in (26.65, 28.0, 29.3, 30.5, 31.7, 32.6): place(mus, drum(90, 42, 1.0, 0.7, 0.4, 0.35), tt)

# F. 33.30-39.88 PALM: hush, high shimmer on the open palm (35.12) -> white flash (36.4) -> awe
place(mus, pad([note(n) for n in [62, 69, 74]], 2.0, a=0.6, r=0.6, bright=3) * 0.35, 33.4)
place(mus, sweep_filter(noise(1.3), 800, 12000) * np.linspace(0, 1, int(1.3 * SR)) ** 3 * 0.25, 35.1)
place(mus, choir([note(n) for n in [62, 66, 69, 74, 78]], 3.4, a=0.02, r=2.0) * 0.85, 36.4)
place(mus, pad([note(n) for n in [38, 50, 57, 62, 66]], 3.4, a=0.02, r=2.0, bright=8) * 0.7, 36.4)

# G. 39.88-49.86 GATE OPENS + THRONE HALL: regal brass, slow processional drum, choir
place(mus, pad([note(n) for n in [38, 45, 50, 54, 57]], 3.0, a=0.05, r=1.0, bright=10) * 0.8, 39.9)
for i, (ch, tt, d) in enumerate(((F, 41.7, 2.5), (C, 44.2, 2.4), (DM, 46.6, 3.3))):
    place(mus, pad([note(n) for n in [ch[0] - 12] + ch], d + 0.8, a=0.4, r=0.8, bright=7) * 0.6, tt)
for tt in np.arange(41.75, 49.6, 1.25): place(mus, drum(85, 45, 1.0, 0.55, 0.3, 0.4), tt)
place(mus, choir([note(n) for n in [57, 62, 65]], 7.8, a=1.5, r=1.5) * 0.45, 42.0)

# H. 49.86-61.64 SACRED FIRE: dark drone, slow heartbeat that quickens -> riser -> SILENCE 61.2
place(mus, pad([note(n) for n in [26, 33, 38, 39, 45]], 11.4, a=1.0, r=0.3, bright=6) * 0.65, 49.9)
place(mus, drum(50, 28, 2.5, 0.9, 0.4, 0.9), 55.1)
tt, gap = 54.8, 0.95
while tt < 60.8:
    place(mus, drum(60, 38, 0.4, 0.62, 0.05, 0.12), tt); place(mus, drum(60, 38, 0.4, 0.42, 0.05, 0.12), tt + 0.22)
    tt += gap; gap = max(0.42, gap * 0.9)
place(mus, sweep_filter(noise(1.6), 300, 12000) * np.linspace(0, 1, int(1.6 * SR)) ** 3 * 0.4, 59.62)

# I. 61.24 HERO: the golden fire - full choir + brass + bells, bloom to D major at "ทองคำ" (64.96)
place(mus, choir([note(n) for n in [50, 57, 62, 66, 69, 74]], 4.6, a=0.02, r=1.2) * 1.15, 61.24)
place(mus, pad([note(n) for n in [38, 50, 57, 62, 66]], 4.6, a=0.02, r=1.2, bright=10) * 0.95, 61.24)
for k, n in enumerate([74, 78, 81, 86, 90, 93]): place(mus, bell(note(n), 3.0, 0.5), 61.28 + k * 0.1)
place(mus, choir([note(n) for n in [55, 59, 62, 67, 71]], 2.4, a=0.3, r=1.2) * 0.8, 64.9)

# J. 66.10-69.94 SILENCE ("เงียบกริบ" 67.2): music falls away; a thin high tone; swell as the king rises (69.28)
place(mus, pad([note(n) for n in [74, 81]], 3.4, a=0.2, r=1.6, bright=2) * 0.18, 66.2)
place(mus, pad([note(n) for n in [50, 57, 62]], 1.8, a=0.9, r=0.4, bright=4) * 0.45, 68.9)

# K. 69.94-74.82 KNEEL + PLEDGE: noble theme D-A-Bm-G, horns + choir, soft timpani
place(mus, drum(70, 34, 2.0, 0.8, 0.4, 0.7), 70.16)
for ch, tt, d in ((D_MAJ, 70.0, 1.9), (A_MAJ, 71.9, 1.0), (BM, 72.9, 0.9), (G_MAJ, 73.7, 1.3)):
    place(mus, pad([note(n) for n in [ch[0] - 12] + ch], d + 0.6, a=0.15, r=0.6, bright=8) * 0.7, tt)
place(mus, choir([note(n) for n in [62, 66, 69, 74]], 4.4, a=0.6, r=1.0) * 0.6, 70.4)
for k, n in enumerate([74, 73, 71, 69, 74]): place(mus, pluck(note(n), 1.4, 0.3), 71.97 + k * 0.55)

# L. 74.82-84.10 ALARM + ARMY: music cuts to tension; war drums from the torches (79.8) at 120 bpm
place(mus, pad([note(n) for n in [38, 44, 50]], 3.5, a=0.1, r=0.6, bright=7) * 0.55, 74.85)
beat = 0.5
for k in range(int((84.05 - 79.8) / beat)):
    tt = 79.8 + k * beat
    place(mus, drum(120, 50, 0.8, 0.85 if k % 2 else 1.0, 0.35, 0.3), tt)
    if k % 4 == 3: place(mus, drum(200, 90, 0.4, 0.45, 0.6, 0.12), tt + beat / 2)
place(mus, pad([note(n) for n in [26, 38, 45, 50]], 6.0, a=0.4, r=0.3, bright=10) * 0.55, 78.3)
place(mus, pad([note(n) for n in [37, 44, 49]], 1.8, a=0.02, r=0.8, bright=10) * 0.8, 82.28)

# M. 84.10-93.50 MASTER + FACE: drums stop; deep drone; hood (86.4); final sting on "จำได้ดีที่สุด" (88.96); open end
place(mus, pad([note(n) for n in [26, 33, 38, 39]], 4.8, a=0.3, r=0.6, bright=7) * 0.75, 84.1)
place(mus, sweep_filter(noise(1.4), 400, 10000) * np.linspace(0, 1, int(1.4 * SR)) ** 3 * 0.35, 87.5)
place(mus, drum(70, 30, 3.0, 0.7, 0.6, 1.0), 88.96)
place(mus, pad([note(n) for n in [38, 44, 50, 51, 57]], 4.4, a=0.02, r=2.2, bright=10) * 0.85, 88.96)
place(mus, choir([note(n) for n in [62, 63, 69]], 4.2, a=0.05, r=2.2) * 0.6, 88.98)
place(mus, bell(note(86), 3.0, 0.35), 91.6); place(mus, bell(note(81), 3.0, 0.3), 91.8)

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

# ---------- SFX (all synthesized here) ----------
S = os.path.join(OUT, 'sfx'); os.makedirs(S, exist_ok=True)
def norm(x, peak=0.9): return x / (np.max(np.abs(x)) + 1e-9) * peak
def whoosh(d=1.0, lo=300, hi=4000):
    y = sweep_filter(noise(d), lo, hi); return y * np.sin(np.linspace(0, np.pi, len(y))) ** 2
def big_bell(f=98, d=5.0):
    t = t_(d); y = np.zeros_like(t)   # church-bell partials: hum, prime, tierce, quint, nominal, upper
    for p, a, dec in ((0.5, 0.8, 3.5), (1.0, 1.0, 2.6), (1.19, 0.6, 1.8), (1.5, 0.45, 1.4), (2.0, 0.7, 1.2), (2.66, 0.3, 0.7), (3.0, 0.25, 0.5), (4.2, 0.18, 0.3)):
        y += a * np.sin(2 * np.pi * f * p * t + p) * np.exp(-t / dec)
    y += 0.3 * fft_filter(noise(d), lo=1500) * np.exp(-t / 0.02)
    return y * env(len(t), 0.002, 0.3)
def alarm_bell(f=294, d=4.5):
    # bright bronze alarm bell: energy at 300-2400 Hz so it carries on phone speakers (98 Hz body alone did not)
    t = t_(d); y = np.zeros_like(t)
    for p, a, dec in ((0.5, 0.35, 3.0), (1.0, 1.0, 2.4), (1.2, 0.7, 1.9), (1.5, 0.5, 1.5), (2.0, 0.9, 1.6),
                      (2.5, 0.35, 0.9), (2.67, 0.45, 0.8), (3.0, 0.3, 0.6), (4.0, 0.22, 0.4), (5.33, 0.12, 0.25)):
        for det, w in ((0.0, 1.0), (0.6 + p * 0.25, 0.6)):   # paired partials -> the warble of a real bell
            y += w * a * np.sin(2 * np.pi * (f * p + det) * t + p * 3.1) * np.exp(-t / dec)
    y += 0.9 * fft_filter(noise(d), lo=1500, hi=7000) * np.exp(-t / 0.012)   # clapper strike
    y += 0.5 * np.sin(2 * np.pi * 3150 * t) * np.exp(-t / 0.04)              # metal clank
    return y * env(len(t), 0.001, 0.4)
def clang(f=820, d=1.4):
    t = t_(d); y = sum(a * np.sin(2 * np.pi * f * p * t) * np.exp(-t / dc) for p, a, dc in ((1, 1, 0.5), (1.47, 0.6, 0.35), (2.09, 0.5, 0.25), (2.83, 0.35, 0.18), (3.9, 0.25, 0.1)))
    return y + 0.5 * fft_filter(noise(d), lo=2000) * np.exp(-t / 0.015)
sfx = {}
sfx['riser'] = norm(sweep_filter(noise(1.4), 200, 12000) * np.linspace(0, 1, int(1.4 * SR)) ** 3)
fl = drum(80, 30, 2.5, 1.0, 1.0, 0.9) + 0.5 * fft_filter(noise(2.5), lo=3000) * np.exp(-t_(2.5) / 0.6)
sfx['flash'] = norm(reverb(fl, 2.0, 0.4))
cr = fft_filter(noise(2.4), lo=400, hi=5000) * env(int(2.4 * SR), 0.1, 1.0) * 0.4
for k in range(90): place(cr, drum(3000, 1500, 0.02, rng.uniform(0.3, 1), 0.0, 0.004), rng.uniform(0, 2.3))
sfx['crackle'] = norm(cr + 0.6 * fft_filter(noise(2.4), hi=300) * env(int(2.4 * SR), 0.3, 0.8))
sfx['fireroar'] = norm(reverb(fft_filter(noise(3.0), hi=1400) * env(int(3.0 * SR), 0.25, 1.6) + whoosh(3.0, 150, 3000), 2.0, 0.3))
df = fft_filter(noise(2.2), hi=900) * env(int(2.2 * SR), 0.3, 1.0) + 0.5 * pad([note(26), note(27)], 2.2, 0.3, 1.0, 3)
sfx['darkfire'] = norm(df)
sfx['wind'] = norm(sweep_filter(noise(3.0), 400, 1500) * np.sin(np.linspace(0, np.pi, int(3.0 * SR))) * (1 + 0.4 * np.sin(t_(3.0) * 7)))
sfx['clang'] = norm(reverb(clang(820) + 0.8 * clang(910), 1.5, 0.35))
st = drum(70, 30, 2.5, 1.0, 0.8, 0.7) + 0.6 * fft_filter(noise(2.5), hi=200) * np.exp(-t_(2.5) / 0.9)
sfx['stomp'] = norm(reverb(st, 1.5, 0.3))
# gate: wooden groan (slow pitch-bent filtered noise) then a deep boom
tg = t_(2.6); groan = fft_filter(noise(2.6), lo=80, hi=600) * (0.5 + 0.5 * np.sin(2 * np.pi * (2 + tg * 3) * tg)) * env(len(tg), 0.2, 0.8)
groan += 0.4 * np.sin(2 * np.pi * np.cumsum(70 + 25 * np.sin(tg * 2.3)) / SR) * env(len(tg), 0.3, 0.8)
gate = np.zeros(int(3.6 * SR)); place(gate, drum(55, 26, 3.0, 1.0, 0.8, 1.0), 0.0); place(gate, groan * 0.6, 0.15)
sfx['gate'] = norm(reverb(gate, 2.5, 0.45))
sfx['bell'] = norm(reverb(alarm_bell(294, 4.5) + 0.4 * big_bell(98, 4.5), 3.0, 0.35))
sfx['magic'] = norm(whoosh(1.5, 600, 6000) * 0.6 + sum(bell(note(n), 1.5, 0.3) for n in (88, 91, 95)) * 0.5)
sfx['shimmer'] = norm(sum(bell(note(n), 2.0, 0.3) for n in (86, 90, 93, 98)) + 0.3 * sweep_filter(noise(2.0), 4000, 12000) * np.exp(-t_(2.0) / 0.8))
sfx['sting'] = norm(reverb(pad([note(n) for n in (37, 43, 49, 55)], 1.5, 0.01, 1.2, 12) + drum(90, 40, 1.5, 1.0, 0.5, 0.4), 2.0, 0.4))
ign = np.zeros(int(3.0 * SR))
for k in range(40): place(ign, whoosh(0.35, 300, 3000) * rng.uniform(0.2, 0.7), 0.06 * k + rng.uniform(0, 0.05))
sfx['ignite'] = norm(ign + 0.5 * fft_filter(noise(3.0), hi=600) * env(int(3.0 * SR), 0.6, 1.2))
sfx['cloth'] = norm(fft_filter(noise(0.8), lo=600, hi=5000) * np.sin(np.linspace(0, np.pi, int(0.8 * SR))) ** 2)
sfx['dark'] = norm(reverb(pad([note(n) for n in (26, 32)], 2.5, 0.2, 1.5, 9) * 1.0, 2.5, 0.4))
sfx['hit'] = norm(reverb(drum(60, 30, 2.0, 1.0, 0.8, 0.6), 2.5, 0.5))
sfx['pillar'] = norm(reverb(drum(60, 28, 2.5, 1.0, 1.0, 0.8) + 0.6 * sweep_filter(noise(2.5), 300, 10000) * np.exp(-t_(2.5) / 1.0), 2.5, 0.4))
sfx['steps'] = norm(sum(np.roll(np.pad(drum(160, 80, 0.12, 0.7, 0.9, 0.025), (0, int(2.3 * SR))), int(k * 0.46 * SR)) for k in range(5)))
crowd = fft_filter(noise(2.0), lo=150, hi=900) * env(int(2.0 * SR), 0.3, 1.2) * (1 + 0.3 * np.sin(t_(2.0) * 5))
sfx['kneel'] = norm(crowd + 0.6 * sum(np.roll(np.pad(drum(120, 60, 0.15, 0.6, 0.8, 0.04), (0, int(1.85 * SR))), int(rng.uniform(0, 1.6) * SR)) for _ in range(10)))
for k, v in sfx.items(): write(os.path.join(S, k + '.wav'), v)

CUES = [  # time, sfx, dB  (on the EP.3 narration timeline)
    (0.05, 'darkfire', -13), (3.0, 'riser', -16), (4.45, 'hit', -15),
    (9.6, 'wind', -20), (14.8, 'wind', -19), (15.8, 'shimmer', -17), (19.95, 'stomp', -14), (21.5, 'fireroar', -18),
    (24.9, 'darkfire', -14), (27.0, 'steps', -18), (28.5, 'clang', -11), (30.1, 'hit', -18),
    (35.05, 'magic', -15), (36.38, 'flash', -8), (36.4, 'shimmer', -12), (39.05, 'steps', -19),
    (39.9, 'gate', -13), (41.8, 'crackle', -20), (44.2, 'crackle', -21),
    (50.95, 'darkfire', -13), (55.05, 'dark', -14), (58.5, 'steps', -18), (59.6, 'darkfire', -11), (59.75, 'riser', -12),
    (61.22, 'flash', 0), (61.22, 'pillar', -3), (62.9, 'fireroar', -10), (64.9, 'shimmer', -12),
    (66.4, 'crackle', -24), (68.6, 'crackle', -25), (69.25, 'cloth', -16), (70.1, 'stomp', -15), (72.0, 'kneel', -17),
    (75.70, 'bell', -6), (76.92, 'bell', -10), (78.06, 'bell', -9), (79.28, 'bell', -17),  # strikes on the tower's camera-shake hits / voice gaps
    (80.9, 'ignite', -11), (82.25, 'sting', -14), (84.15, 'wind', -18), (86.35, 'cloth', -12), (86.45, 'dark', -14),
    (88.94, 'sting', -14), (88.94, 'hit', -16),
]
with open(os.path.join(OUT, 'sfx.csv'), 'w') as f:
    f.write('# time_sec,file,volume_db  (self-made, numpy synthesis)\n')
    for tt, name, db in CUES: f.write(f'{tt},{os.path.join(S, name + ".wav")},{db}\n')
print('music.wav', stereo.shape[0] / SR, 's; sfx:', len(sfx))
