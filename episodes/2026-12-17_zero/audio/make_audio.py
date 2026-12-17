#!/usr/bin/env python3
"""เพลงประกอบและเอฟเฟกต์เสียงทั้งหมดของตอน "เลขศูนย์" สร้างด้วยโค้ดล้วน (numpy) ไม่ใช้ไฟล์เสียงหรือโมเดล AI
    python3 make_audio.py            → music.wav (ลดเสียงลงเวลามีคนพูด) + sfx.wav (ไม่ลด)
ไทม์ไลน์ตรงกับ engine/episodes/2026-12-17_zero/shotA–F.js (เวลาเป็นวินาทีของวิดีโอทั้งเรื่อง)
"""
import wave
import numpy as np

SR = 48000
TOTAL = 89.0
N = int(SR * TOTAL)
rng = np.random.default_rng(17)


class Bus:
    def __init__(self):
        self.L = np.zeros(N, np.float32); self.R = np.zeros(N, np.float32)

    def place(self, sig, at, gain=1.0, pan=0.0):
        i = int(at * SR)
        if sig.ndim == 1:
            l, r = sig * np.sqrt(0.5 * (1 - pan)), sig * np.sqrt(0.5 * (1 + pan))
        else:
            l, r = sig
        n = min(len(l), N - i)
        if n > 0:
            self.L[i:i + n] += l[:n] * gain; self.R[i:i + n] += r[:n] * gain


MUS, SFX = Bus(), Bus()
ta = lambda d: np.arange(int(d * SR)) / SR


# ---------- DSP helpers ----------
def lp(x, fc, order=2):
    """static low-pass in the frequency domain (smooth Butterworth-like magnitude)"""
    n = len(x); nf = 1 << (n - 1).bit_length()
    f = np.fft.rfftfreq(nf, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, nf) / np.sqrt(1 + (f / fc) ** (2 * order)), nf)[:n]


def hp(x, fc, order=2):
    return x - lp(x, fc, order)


def lp_sweep(x, fc):
    """time-varying one-pole low-pass (python loop: use on short sounds only)"""
    fc = np.broadcast_to(np.asarray(fc, float), x.shape)
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s; y[i] = s
    return y


def reverb(x, secs=2.2, mix=0.35, seed=3, tone=5000):
    r = np.random.default_rng(seed); n = int(secs * SR)
    decay = np.exp(-np.arange(n) / SR * 6.9 / secs); out = []
    for ch in range(2):
        ir = lp(r.standard_normal(n) * decay, tone - ch * 400); ir /= np.sqrt(np.sum(ir ** 2))
        m = len(x) + n - 1; nf = 1 << (m - 1).bit_length()
        y = np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(ir, nf), nf)[:len(x)]
        out.append(x * (1 - mix) + y * mix * 2.2)
    return np.array(out)


def saw(f, t, ph=0.0):
    return 2 * ((f * t + ph) % 1.0) - 1


def fades(x, a=0.5, b=0.5):
    n = len(x); e = np.ones(n)
    ia, ib = int(a * SR), int(b * SR)
    if ia: e[:ia] = np.linspace(0, 1, ia)
    if ib: e[-ib:] *= np.linspace(1, 0, ib)
    return x * e


def note(name):
    names = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}
    return 440 * 2 ** ((names[name[:-1]] + 12 * (int(name[-1]) - 4)) / 12)


# ---------- instruments ----------
def pad(d, notes, bright=900, seed=0):
    t = ta(d); s = np.zeros(len(t)); r = np.random.default_rng(seed)
    for f in notes:
        for det in (-0.14, 0.0, 0.15):
            s += saw(f * (1 + det / 100 * 6), t, r.random()) / len(notes)
    s = lp(s, bright)
    return s * (0.8 + 0.2 * np.sin(2 * np.pi * 0.25 * t))


def keys(f, d=2.5, bright=1.0):
    """soft electric-piano-ish tone"""
    t = ta(d); s = np.zeros(len(t))
    for k, (amp, dec) in enumerate([(1, 1.2), (0.45, 2.0), (0.2, 3.2), (0.1, 4.5)]):
        s += np.sin(2 * np.pi * f * (k + 1) * t) * amp * np.exp(-t * dec * (0.7 + 0.6 * bright))
    s += np.sin(2 * np.pi * f * 14 * t) * np.exp(-t * 40) * 0.05 * bright   # tine
    return s * np.minimum(1, t / 0.004) * 0.35


def pluck(f, d=0.5):
    t = ta(d)
    s = saw(f, t) * 0.6 + np.sin(2 * np.pi * f * t)
    return lp_sweep(s, 300 + 4000 * np.exp(-t * 18)) * np.exp(-t * 7) * 0.4


def kick(d=0.5, f0=150, f1=45):
    t = ta(d); f = f1 + (f0 - f1) * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 0.9


def taiko(d=0.9):
    t = ta(d); f = 70 + 60 * np.exp(-t * 20)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)
    skin = lp(rng.standard_normal(len(t)), 900) * np.exp(-t * 25) * 1.5
    return np.tanh((body + skin) * 1.3) * 0.8


def hat(d=0.08):
    t = ta(d); return hp(rng.standard_normal(len(t)), 7000) * np.exp(-t * 60) * 0.25


def blip(p=1.0):
    t = ta(0.12); f = (1400 - 700 * np.minimum(1, t / 0.05)) * p
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38)
    return (s + rng.standard_normal(len(t)) * np.exp(-t * 300) * 0.25) * 0.5


def tick(p=1.0):
    t = ta(0.05); return np.sin(2 * np.pi * 2600 * p * t) * np.exp(-t * 120) * 0.5


def chime(f=1760, d=1.5):
    t = ta(d); s = np.zeros(len(t))
    for ratio, amp, dec in [(1, 1, 2.0), (2.76, 0.4, 3.5), (5.4, 0.2, 6)]:
        s += np.sin(2 * np.pi * f * ratio * t) * amp * np.exp(-t * dec)
    return s * np.minimum(1, t / 0.003) * 0.3


def bell(f=587.33, d=3.0):
    t = ta(d); s = np.zeros(len(t))
    for ratio, amp, dec in [(1, 1, 1.2), (2.0, 0.5, 2.0), (3.01, 0.3, 2.8), (4.2, 0.15, 3.6)]:
        s += np.sin(2 * np.pi * f * ratio * t) * amp * np.exp(-t * dec)
    return s * np.minimum(1, t / 0.004) * 0.4


def whoosh(d=0.7, f0=300, f1=3000, peak=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    e = np.where(t < d * peak, np.sin(np.pi / 2 * t / (d * peak)) ** 2, np.cos(np.pi / 2 * (t - d * peak) / (d * (1 - peak) + 1e-6)) ** 2)
    fc = f0 * (f1 / f0) ** np.clip(t / (d * peak), 0, 1)
    return lp_sweep(rng.standard_normal(n), fc) * e * 1.6


def boom(d=3.0, tone=1.0):
    t = ta(d); f = 35 + 125 * tone * np.exp(-t * 6)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    sub = np.sin(2 * np.pi * 38 * t) * np.exp(-t * 0.9) * 0.6
    crack = hp(rng.standard_normal(len(t)), 1500) * np.exp(-t * 28) * 0.9
    rumble = lp(rng.standard_normal(len(t)), 180) * np.exp(-t * 1.2) * 3.0
    return np.tanh((body + sub + crack + rumble) * 1.4)


def impact():
    t = ta(1.2)
    thud = np.sin(2 * np.pi * np.cumsum(60 + 200 * np.exp(-t * 40)) / SR) * np.exp(-t * 6)
    smack = hp(rng.standard_normal(len(t)), 2000) * np.exp(-t * 45) * 1.2
    return np.tanh((thud + smack) * 1.6)


def shatter(d=2.5, seed=5, density=260):
    r = np.random.default_rng(seed); s = np.zeros(int(d * SR))
    for _ in range(density):
        at = r.random() ** 2.2 * d * 0.85; f = 2500 + r.random() * 7000; tt = ta(0.08 + r.random() * 0.25)
        g = np.sin(2 * np.pi * f * tt + r.random() * 6) * np.exp(-tt * (25 + r.random() * 40)) * (0.3 + r.random()) * np.exp(-at * 1.2)
        i = int(at * SR); n = min(len(g), len(s) - i); s[i:i + n] += g[:n]
    s += hp(rng.standard_normal(len(s)), 3000) * np.exp(-ta(d) * 12) * 0.8
    return s * 0.35


def heartbeat():
    t = ta(0.5)
    th = lambda t0, a: np.sin(2 * np.pi * (48 + 30 * np.exp(-np.maximum(0, t - t0) * 30)) * np.maximum(0, t - t0)) * np.exp(-np.maximum(0, t - t0) * 14) * (t >= t0) * a
    return th(0, 1.0) + th(0.17, 0.7)


def footstep():
    t = ta(1.6)
    thump = np.sin(2 * np.pi * np.cumsum(30 + 50 * np.exp(-t * 12)) / SR) * np.exp(-t * 3.5)
    debris = lp(rng.standard_normal(len(t)), 1500) * np.exp(-t * 8) * 0.6
    return np.tanh((thump * 1.4 + debris) * 1.5)


def siren(d, at_db=1.0):
    t = ta(d); f = 650 + 350 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.35 * t))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR)
    return lp(s, 2500) * 0.25


def glitch(d=0.25, seed=0):
    r = np.random.default_rng(seed); n = int(d * SR); s = np.zeros(n); i = 0
    while i < n:
        L = int(r.integers(200, 2400)); kind = r.integers(0, 3); tt = np.arange(L) / SR
        seg = [np.sign(np.sin(2 * np.pi * r.integers(200, 3000) * tt)) * 0.4, r.standard_normal(L) * 0.5, np.zeros(L)][kind]
        s[i:i + L] = seg[:n - i]; i += L
    return s * 0.6


def snap():
    t = ta(0.25)
    return (hp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 90) * 1.5 + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 60) * 0.4)


def rain(d, amount=1.0, seed=1):
    r = np.random.default_rng(seed); n = int(d * SR)
    bed = lp(hp(r.standard_normal(n), 400), 6000) * 0.25
    drops = np.zeros(n); idx = r.integers(0, n, int(d * 120))
    drops[idx] = r.standard_normal(len(idx)) * 1.5
    drops = hp(lp(drops, 5000), 1200)
    return (bed + drops * 0.6) * amount


# ================= MUSIC =================
D = {k: note(k) for k in ['D2', 'A2', 'D3', 'F3', 'A3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'C5', 'D5', 'E5', 'F5', 'A5',
                          'G2', 'A#2', 'C3', 'G3', 'A#3', 'E3', 'C2', 'F2']}

# 1) 0–17.2  "เมืองแห่งตัวเลข": mysterious pad + pluck arpeggio (96 BPM, 8ths)
d = 17.6
MUS.place(reverb(fades(pad(d, [D['D2'], D['A2'], D['F3'], D['A3'], D['E4']], 800), 1.5, 1.2), 2.5, 0.3), 0.0, 0.5)
bpm = 96; e8 = 60 / bpm / 2
arp = [['D4', 'F4', 'A4', 'E5'], ['A#3', 'D4', 'F4', 'A4'], ['C4', 'E4', 'G4', 'C5'], ['A3', 'C4', 'E4', 'A4']]
arp_bus = np.zeros(int(18 * SR))
k = 0; tt = 1.2
while tt < 17.0:
    bar = arp[int((tt - 1.2) / (e8 * 8)) % 4]
    f = D.get(bar[k % 4]) or note(bar[k % 4])
    s = pluck(f * (2 if k % 8 == 7 else 1)); i = int(tt * SR); arp_bus[i:i + len(s)] += s[:len(arp_bus) - i] * (0.6 + 0.4 * min(1, tt / 8))
    k += 1; tt += e8
MUS.place(reverb(arp_bus, 1.6, 0.35, seed=8), 0, 0.42)
for i in range(int((17.0 - 4.3) / (e8 * 4))):            # soft kick from the 2nd line
    MUS.place(kick(), 4.3 + i * e8 * 4, 0.35)

# 2) 22.0–35.0 sad keys: Dm – Bb – F – C, one chord / 3.2 s
chords = [['D3', 'F3', 'A3', 'D4'], ['A#2', 'D3', 'F3', 'A#3'], ['F2', 'C3', 'F3', 'A3'], ['C3', 'E3', 'G3', 'C4']]
mel = ['A4', 'F4', 'E4', 'C5', 'A4', 'G4', 'F4', 'E4', 'D4', 'F4', 'A4', 'C5']
keys_bus = np.zeros(int(14 * SR))
for ci in range(4):
    t0 = ci * 3.2 + 0.2
    for j, n_ in enumerate(chords[ci]):
        s = keys(D.get(n_) or note(n_), 4.0, 0.6); i = int((t0 + j * 0.03) * SR); keys_bus[i:i + len(s)] += s[:len(keys_bus) - i] * 0.6
    for j in range(3):
        n_ = mel[(ci * 3 + j) % len(mel)]; s = keys(D.get(n_) or note(n_), 2.0, 1.0); i = int((t0 + 1.0 + j * 0.8) * SR)
        keys_bus[i:i + len(s)] += s[:len(keys_bus) - i] * 0.55
MUS.place(reverb(fades(keys_bus, 0.05, 1.5), 3.0, 0.45, seed=4), 22.0, 0.7)
MUS.place(reverb(fades(pad(13, [D['D3'], D['A3'], D['F4']], 600, 2), 2.0, 2.0), 2.5, 0.3), 22.0, 0.22)

# 3) 36.3–48.4 danger: taiko ostinato + low saw drone (D minor), drops back at 47.2
dd = 48.4 - 36.6
drone = fades(lp(saw(D['D2'] / 2, ta(dd)) * 0.6 + saw(D['D2'] * 0.501, ta(dd)) * 0.5 + saw(D['A2'] / 2, ta(dd)) * 0.3, 260), 0.8, 1.2)
MUS.place(reverb(drone, 1.8, 0.25), 36.6, 0.5)
beat = 60 / 120
patt = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0]
for i in range(int((47.0 - 37.4) / (beat / 2))):
    at = 37.4 + i * beat / 2
    if patt[i % 16]: MUS.place(taiko(), at, 0.55 if i % 8 == 0 else 0.38, (-0.3 if i % 2 else 0.3))
    MUS.place(hat(), at, 0.25 if i % 2 else 0.12, 0.4)
stab_t = 37.4
for i in range(6):                                        # brass-ish stabs every 2 bars
    t2 = ta(0.9); f = [D['D3'], D['D3'], D['A#2'], D['C3'], D['D3'], D['A#2']][i]
    s = lp(saw(f, t2) + saw(f * 1.5, t2) * 0.7 + saw(f * 2.005, t2) * 0.5, 1500) * np.exp(-t2 * 2.5) * 0.4
    MUS.place(reverb(s, 1.2, 0.3), stab_t + i * 1.6, 0.6)
# 47.2 "ยกเว้นผม": everything drops to a thin high string + low rumble until 53
t3 = ta(6.0)
thin = fades(np.sin(2 * np.pi * D['A5'] * t3) * (0.7 + 0.3 * np.sin(2 * np.pi * 5 * t3)) * 0.15 + lp(rng.standard_normal(len(t3)), 90) * 0.6, 0.6, 1.5)
MUS.place(reverb(thin, 2.5, 0.4), 47.2, 0.45)

# 4) 53.2–63.8 truth: low pulse building, pad rising, then dead air
d4 = 63.8 - 53.4; t4 = ta(d4)
rise = lp(pad(d4, [D['D2'], D['A2'], D['D3'], D['F3'], D['A3']], 1400, 5), 2500) * (0.25 + 0.75 * (t4 / d4) ** 2)
rise[-int(0.15 * SR):] *= np.linspace(1, 0, int(0.15 * SR))
MUS.place(reverb(fades(rise, 1.5, 0), 2.0, 0.3), 53.4, 0.5)

# 5) 65.2–79.0 domain: epic purple pad (Dm add9 → Bb → Gm → A) + slow choir-ish vowel + sparkles
d5 = 79.4 - 65.3
prog = [(0, [D['D2'], D['A2'], D['D3'], D['F3'], D['A3'], D['E4']]), (3.6, [D['A#2'], D['F3'], D['A#3'], D['D4'], D['F4']]),
        (7.2, [D['G2'], D['D3'], D['G3'], D['A#3'], D['D4']]), (10.8, [D['A2'], D['E3'], D['A3'], D['C4'], D['E4'], D['A4']])]
ep = np.zeros(int(d5 * SR))
for at, ns in prog:
    seg = fades(pad(min(4.2, d5 - at), ns, 1600, int(at)), 0.4, 0.6)
    i = int(at * SR); ep[i:i + len(seg)] += seg[:len(ep) - i]
t5 = ta(d5)
choir = np.zeros(len(t5))
for f in [D['D4'], D['A4'], D['F4']]:
    for v in (-0.2, 0.2): choir += np.sin(2 * np.pi * f * (1 + v / 100) * t5 + 0.3 * np.sin(2 * np.pi * 5.2 * t5))
choir = lp(choir * (1 + 0.5 * np.sin(2 * np.pi * 0.2 * t5)), 2200) / 6
ep = fades(ep + choir * 0.35, 0.3, 1.2)
MUS.place(reverb(ep, 4.0, 0.5, seed=12), 65.3, 0.6)
for i in range(int(d5 / (60 / 70))):                     # slow deep heartbeat drum of the domain
    MUS.place(taiko(), 65.3 + 1.7 + i * 60 / 70 * 2, 0.32)

# 6) 79.6–89 outro: warm, calm, open (F – C – Dm), keys + pad
outro = np.zeros(int(9.4 * SR))
for ci, (at, ns) in enumerate([(0.2, ['F3', 'A3', 'C4', 'F4']), (3.0, ['C3', 'G3', 'C4', 'E4']), (5.8, ['D3', 'F3', 'A3', 'D4'])]):
    for j, n_ in enumerate(ns):
        s = keys(D.get(n_) or note(n_), 4.0, 0.5); i = int((at + j * 0.04) * SR); outro[i:i + len(s)] += s[:len(outro) - i] * 0.55
MUS.place(reverb(fades(outro, 0.02, 1.5), 3.0, 0.45), 79.6, 0.7)
MUS.place(reverb(fades(pad(9.4, [D['F2'], D['C3'], D['A3'], D['E4']], 700, 9), 1.5, 2.5), 2.5, 0.35), 79.6, 0.25)

# ================= SFX =================
# city ambience: distant traffic hum + wind (0–36), rain where it's shown
amb = fades(lp(rng.standard_normal(int(36.3 * SR)), 250) * 0.9 + lp(hp(rng.standard_normal(int(36.3 * SR)), 1500), 3000) * 0.05, 1.0, 0.05)
SFX.place(amb, 0, 0.35)
SFX.place(fades(rain(65.25 - 27.6, 1.0), 1.5, 0.08), 27.6, 0.45)   # rain: walking alone → night of the giant → charging
SFX.place(fades(rain(9.0, 1.0, 3), 0.8, 2.5), 80.0, 0.5)

# number reveals
for at, p in [(1.6, 1.0), (2.2, 1.2), (2.9, 0.9), (3.6, 1.1), (4.6, 1.3), (5.4, 1.0)]: SFX.place(tick(p), at, 0.35, rng.random() - 0.5)
SFX.place(chime(1318), 8.0, 0.5, 0.3); SFX.place(chime(1568), 10.6, 0.5, -0.3)
SFX.place(reverb(chime(1760) + chime(2637) * 0.6, 2.0, 0.4), 13.0, 0.6)
# whip pan down to Ohm
SFX.place(whoosh(0.6, 3000, 300, 0.3), 17.1, 0.5)
SFX.place(blip(0.8), 18.6, 0.3)
SFX.place(reverb(tick(0.5) * 1.5, 2.0, 0.5), 20.8, 0.6)          # the lonely "0"
for at in [22.8, 23.1, 23.5, 24.0]: SFX.place(blip(1.0 + rng.random() * 0.4), at, 0.25, rng.random() - 0.5)
# laughter-ish crowd murmur (filtered babble) 22.6–27.4
bab = np.zeros(int(4.8 * SR))
for i in range(40):
    tt_ = ta(0.25); f = 180 + rng.random() * 180
    v = np.sin(2 * np.pi * f * tt_) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 7 * tt_))) * np.sin(np.pi * tt_ / 0.25)
    j = int(rng.random() * (len(bab) - len(v))); bab[j:j + len(v)] += lp(v, 1200)
SFX.place(reverb(fades(bab, 0.4, 1.0), 1.0, 0.3), 22.6, 0.25)

# the night of the giant
t_r = ta(1.5); SFX.place(lp(rng.standard_normal(len(t_r)), 120) * (t_r / 1.5) ** 2 * 2.0, 34.8, 0.6)
SFX.place(reverb(boom(3.5), 2.8, 0.3, seed=5), 36.3, 1.0)
SFX.place(shatter(2.0, 7, 160) * 0.8, 36.35, 0.5)
SFX.place(fades(siren(7.0), 1.5, 2.0), 37.2, 0.35, -0.4)
SFX.place(whoosh(1.0, 400, 5000, 0.8), 40.3, 0.55, -0.3)
SFX.place(reverb(impact(), 1.5, 0.25), 42.6, 0.95)
SFX.place(shatter(2.4, 9), 42.62, 0.7)
for at in [44.0, 45.1, 46.2, 47.3, 48.4]: SFX.place(reverb(footstep(), 1.5, 0.2), at, 0.8)
SFX.place(reverb(impact(), 1.2, 0.3), 50.4, 0.6)                 # "0 VS 50,000" card slam
# panic: footsteps running (45–47)
for i in range(20): SFX.place(hp(rng.standard_normal(int(0.05 * SR)), 800) * np.exp(-ta(0.05) * 60) * 0.5, 44.8 + i * 0.12 + rng.random() * 0.05, 0.3, rng.random() * 1.6 - 0.8)

# truth & charge
for i, at in enumerate([54.0, 55.2, 56.3, 57.3, 58.2, 59.0, 59.7, 60.3, 60.85, 61.35, 61.8, 62.2, 62.55, 62.9, 63.2, 63.5]):
    SFX.place(heartbeat(), at, 0.75)
for j, at in enumerate(np.arange(56.2, 60.0, 0.45)): SFX.place(glitch(0.12 + 0.1 * (j % 3), j), at, 0.2, (j % 3 - 1) * 0.4)
d_r = 63.75 - 60.0; t_r = ta(d_r); kk = t_r / d_r
riser = lp_sweep(rng.standard_normal(len(t_r)), 300 * (40 ** kk)) * kk ** 2 * 1.4 + np.sin(2 * np.pi * np.cumsum(160 * (9 ** kk)) / SR) * kk ** 2.5 * 0.5
riser[-int(0.06 * SR):] *= np.linspace(1, 0, int(0.06 * SR))
SFX.place(reverb(riser, 1.2, 0.25), 60.0, 0.5)
SFX.place(whoosh(0.5, 400, 4000, 0.7), 59.8, 0.35)
t_e = ta(0.5); SFX.place(np.sign(np.sin(2 * np.pi * 880 * t_e)) * (np.sin(2 * np.pi * 8 * t_e) > 0) * 0.15, 63.2, 0.5)   # ERROR beeps

# DOMAIN EXPANSION
SFX.place(reverb(boom(3.5), 3.0, 0.35, seed=6), 65.2, 1.0)
t_s = ta(5.0); shim = np.zeros(len(t_s))
for k, f in enumerate([1174.66, 1760.0, 2349.3, 2637.0, 3520.0, 4698.6]):
    shim += np.sin(2 * np.pi * f * t_s + k) * np.exp(-t_s * (0.6 + k * 0.2)) * (0.5 + 0.5 * np.sin(2 * np.pi * (5 + k) * t_s)) / (k + 1.5)
SFX.place(reverb(shim * np.minimum(1, t_s / 0.05), 3.0, 0.5, seed=9), 65.22, 0.5)
SFX.place(whoosh(1.4, 2500, 200, 0.15), 65.2, 0.45)
SFX.place(whoosh(1.5, 200, 1500, 0.5), 66.3, 0.25)
SFX.place(blip(1.1), 67.0, 0.3); SFX.place(blip(0.9), 68.4, 0.3)
tw = np.random.default_rng(21)
for i in range(22):
    f = 2000 * 2 ** (tw.integers(0, 4) * 7 / 12 + tw.integers(0, 2)); tt_ = ta(0.6)
    SFX.place(np.sin(2 * np.pi * f * tt_) * np.exp(-tt_ * 9) * 0.25, 66.5 + tw.random() * 12, 0.3, tw.random() * 1.6 - 0.8)
# counter drain 71.0–74.5: ticks getting faster then slower + falling tone
tt_ = 71.0
while tt_ < 74.5:
    k = (tt_ - 71.0) / 3.5; SFX.place(tick(1.4 - 0.7 * k), tt_, 0.3, 0.2)
    tt_ += 0.03 + 0.12 * (2 * k - 1) ** 2
d_f = 3.5; t_f = ta(d_f); SFX.place(fades(np.sin(2 * np.pi * np.cumsum(900 * 0.15 ** (t_f / d_f)) / SR) * 0.15, 0.1, 0.4), 71.0, 0.5)
SFX.place(reverb(tick(0.6) * 1.5, 1.5, 0.4), 74.55, 0.6)
# snap + giant shatters
SFX.place(reverb(snap(), 2.0, 0.4), 76.45, 0.9)
SFX.place(reverb(shatter(3.5, 11, 420), 2.5, 0.35), 76.5, 0.9)
SFX.place(reverb(boom(2.0, 0.5) * 0.6, 2.0, 0.3), 76.5, 0.5)

# collapse + outro
t_c = ta(1.0); col = lp_sweep(rng.standard_normal(len(t_c)), 200 * 20 ** (t_c / 1.0)) * (t_c / 1.0) ** 2 * 1.5
SFX.place(reverb(col, 1.0, 0.3), 79.0, 0.5)
SFX.place(reverb(impact() * 0.6, 1.5, 0.3), 80.0, 0.5)
for j, at in enumerate(np.arange(81.6, 83.2, 0.3)): SFX.place(glitch(0.1, 40 + j), at, 0.15, (j % 3 - 1) * 0.4)
SFX.place(reverb(chime(1318) + chime(1976) * 0.5, 2.0, 0.4), 83.2, 0.4)
SFX.place(blip(1.0), 85.2, 0.3); SFX.place(blip(1.25), 85.6, 0.3)
SFX.place(reverb(bell(587.33) + bell(880.0) * 0.6, 3.0, 0.4, seed=4), 85.6, 0.5)


def write(bus, path, peak=0.89):
    m = np.stack([bus.L, bus.R]).astype(np.float64)
    m = np.tanh(m * 1.05) / np.tanh(1.05)
    m /= np.max(np.abs(m)) / peak
    pcm = (np.clip(m.T, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print('OK', path)


write(MUS, 'music.wav')
write(SFX, 'sfx.wav')
