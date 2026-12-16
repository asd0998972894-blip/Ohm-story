#!/usr/bin/env python3
"""Dayfall: music + sound effects synthesised from scratch with numpy (no samples, no AI models,
so there are no licence issues). Writes:
  audio/music/score.wav     one continuous score (mood changes baked in, incl. the hard cut at the freeze)
  audio/sfx/*.wav           individual effects
  audio/sfx.csv             time_sec,file,volume_db   (for ohm-audio-mix)
Run: python3 make_audio.py
"""
import json, os, wave
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_M, OUT_S = os.path.join(HERE, 'audio', 'music'), os.path.join(HERE, 'audio', 'sfx')
TOTAL = 170.0
rng = np.random.default_rng(7)

# ---------------------------------------------------------------- helpers
def secs(d): return np.arange(int(d * SR)) / SR
def note(n):   # 'A4' / 'C#5' -> Hz
    names = {'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}
    k = names[n[0]] + (1 if '#' in n else -1 if 'b' in n[1:2] else 0)
    octave = int(n[-1])
    return 440.0 * 2 ** ((k + (octave - 4) * 12) / 12)
def env_adsr(n, a, d, s, r, sr=SR):
    a, d, r = int(a * sr), int(d * sr), int(r * sr)
    e = np.full(n, s, dtype=np.float64)
    if a: e[:a] = np.linspace(0, 1, a)
    if d: e[a:a + d] = np.linspace(1, s, min(d, max(0, n - a)))[:max(0, min(d, n - a))]
    if r and n > r: e[-r:] *= np.linspace(1, 0, r)
    return e
def additive(freq, d, partials, decay=None, vib=0.0, vib_rate=5.0, detune=0.0):
    t = secs(d); out = np.zeros_like(t)
    ph_mod = vib * np.sin(2 * np.pi * vib_rate * t) if vib else 0
    for i, (mult, amp) in enumerate(partials):
        f = freq * mult * (1 + detune * (i % 2 * 2 - 1))
        p = np.sin(2 * np.pi * f * t + ph_mod * mult)
        if decay is not None: p *= np.exp(-t * decay * (1 + 0.6 * i))
        out += amp * p
    return out
def fft_filter(x, lo=None, hi=None, slope=2.0):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** (2 * slope))
    if hi: g *= 1 / (1 + (f / hi) ** (2 * slope))
    return np.fft.irfft(X * g, len(x))
def noise(d, color='white'):
    x = rng.standard_normal(int(d * SR))
    if color == 'brown':
        x = np.cumsum(x); x -= np.convolve(x, np.ones(4801) / 4801, 'same'); x /= np.abs(x).max() + 1e-9
    elif color == 'pink':
        X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X /= np.sqrt(np.maximum(f, 20)); x = np.fft.irfft(X, len(x)); x /= np.abs(x).max() + 1e-9
    return x
def reverb_ir(length=2.6, seed=1, damp=3.0):
    r = np.random.default_rng(seed); t = secs(length)
    ir = r.standard_normal(len(t)) * np.exp(-t * damp)
    ir = fft_filter(ir, hi=6000); ir[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR)); return ir / np.abs(ir).sum() * 18
def convolve(x, ir):
    n = len(x) + len(ir) - 1; N = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x)]
class Track:
    def __init__(self, d=TOTAL): self.L = np.zeros(int(d * SR) + SR); self.R = np.zeros_like(self.L)
    def add(self, t, sig, gain=1.0, pan=0.0):
        i = int(t * SR); j = min(len(self.L), i + len(sig)); s = sig[:j - i] * gain
        self.L[i:j] += s * np.sqrt(0.5 * (1 - pan)); self.R[i:j] += s * np.sqrt(0.5 * (1 + pan))
    def mute(self, t0, t1, fade=0.0):   # silence a region (hard cut when fade = 0)
        i, j = int(t0 * SR), int(t1 * SR)
        if fade: k = int(fade * SR); ramp = np.linspace(1, 0, k); self.L[i:i + k] *= ramp; self.R[i:i + k] *= ramp; i += k
        self.L[i:j] = 0; self.R[i:j] = 0
def write_wav(path, L, R=None):
    R = L if R is None else R
    st = np.stack([L, R], 1); peak = np.abs(st).max() + 1e-9
    st = st / peak * 0.89
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())

# ---------------------------------------------------------------- instruments
def musicbox(f, d=2.2):
    s = additive(f, d, [(1, 1), (2.0, 0.25), (3.0, 0.18), (4.18, 0.12), (5.4, 0.05)], decay=2.2)
    s[:96] *= np.linspace(0, 1, 96); return s
def pluck(f, d=3.0, bright=1.0):   # soft piano-like
    parts = [(n, (1 / n) ** (1.6 - 0.4 * bright)) for n in range(1, 9)]
    s = additive(f, d, parts, decay=1.4); s[:120] *= np.linspace(0, 1, 120)
    return s * env_adsr(len(s), 0.003, 0.0, 1, 0.4)
def pad(freqs, d, a=1.5, r=2.0, bright=6, det=0.004, trem=0.0):
    out = np.zeros(int(d * SR))
    for f in freqs:
        for dt in (-det, 0, det):
            out += additive(f * (1 + dt), d, [(n, 1 / n) for n in range(1, bright + 1)])
    out /= max(1, len(freqs) * 3)
    if trem: out *= 1 + trem * np.sin(2 * np.pi * 4.5 * secs(d))
    return out * env_adsr(len(out), a, 0, 1, r)
def drone(f, d, a=3, r=3):
    t = secs(d)
    s = additive(f, d, [(1, 1), (2, 0.5), (3, 0.3), (4, 0.15), (1.5, 0.25)], detune=0.0015)
    s *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t)
    return s * env_adsr(len(s), a, 0, 1, r)
def accordion(f, d):
    s = additive(f, d, [(n, 1 / n ** 0.9) for n in range(1, 8)], vib=0.002, vib_rate=5.5, detune=0.003)
    return s * env_adsr(len(s), 0.04, 0.05, 0.85, 0.08) * (1 + 0.15 * np.sin(2 * np.pi * 5.8 * secs(d)))
def thump(f=55, d=0.5, click=0.3):
    t = secs(d); fr = f * (1 + 1.5 * np.exp(-t * 30))
    s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 9)
    s += click * fft_filter(rng.standard_normal(len(t)), lo=800, hi=4000) * np.exp(-t * 60)
    return s
def glass(f, d):
    s = additive(f, d, [(1, 1), (2.76, 0.3), (5.4, 0.12)], vib=0.003, vib_rate=0.4)
    return s * env_adsr(len(s), d * 0.4, 0, 1, d * 0.5)

# ---------------------------------------------------------------- score
CHORDS = {'Am': ['A2', 'E3', 'A3', 'C4', 'E4'], 'F': ['F2', 'C3', 'F3', 'A3', 'C4'], 'C': ['C3', 'G3', 'C4', 'E4', 'G4'],
          'G': ['G2', 'D3', 'G3', 'B3', 'D4'], 'Dm': ['D3', 'A3', 'D4', 'F4', 'A4'], 'E': ['E2', 'B2', 'E3', 'G#3', 'B3'],
          'A': ['A2', 'E3', 'A3', 'C#4', 'E4'], 'D': ['D3', 'A3', 'D4', 'F#4', 'A4'], 'Fmaj7': ['F2', 'C3', 'E3', 'A3', 'C4']}
MOTIF = [('E5', 1), ('A5', 1), ('B5', 1), ('C6', 1.5), ('B5', 0.5), ('A5', 1), ('E5', 2)]

def score():
    M = Track(); beat = 60 / 70
    # A + B: mystery (0 - 34)  drone + music-box motif + soft pad
    M.add(0.0, drone(note('A1'), 36, a=2, r=4), 0.30)
    t = 0.7
    for rep in range(4):
        for n, b in MOTIF:
            M.add(t, musicbox(note(n) * (0.5 if rep == 2 else 1)), 0.20, pan=0.3 * np.sin(t))
            t += b * beat
        t += 2 * beat
    for i, ch in enumerate(['Am', 'F', 'Dm', 'E', 'Am', 'F']):
        M.add(12.45 + i * 3.6, pad([note(x) for x in CHORDS[ch]], 4.6, a=1.2, r=1.6, bright=4), 0.18)
    # C: rules tension (34 - 63.5): pulse that grows rule by rule, string swells on each rule
    for k, (t0, t1, inten) in enumerate([(34.15, 43.25, 0.5), (43.25, 51.1, 0.75), (51.1, 57.35, 1.0)]):
        bt = t0
        while bt < t1:
            M.add(bt, thump(48, 0.6, click=0.05), 0.35 * inten); M.add(bt + beat * 0.45, thump(44, 0.5, click=0.03), 0.22 * inten)
            bt += beat
    for t0, ch in [(29.0, 'Am'), (34.4, 'Dm'), (43.5, 'F'), (51.3, 'E')]:
        M.add(t0, pad([note(x) * 2 for x in CHORDS[ch]], 6.5, a=2.5, r=2.5, bright=3, det=0.006), 0.13)
    M.add(34.15, drone(note('A1'), 24, a=2, r=3), 0.32); M.add(34.15, glass(note('E6'), 9), 0.05); M.add(51.1, glass(note('F6'), 6.5), 0.06)
    # Ohm shrugs: release into a lighter dusk colour
    M.add(57.35, pad([note(x) for x in CHORDS['Fmaj7']], 6.6, a=0.8, r=1.2, bright=4), 0.2)
    for i, n in enumerate(['C5', 'E5', 'A5', 'G5', 'E5']):
        M.add(57.8 + i * 1.1, musicbox(note(n)), 0.16)
    # D: restaurant waltz (63.5 - 75.33), cut dead at the freeze
    wb = 60 / 138; melody = ['E5', 'G5', 'C6', 'B5', 'A5', 'G5', 'F5', 'A5', 'D6', 'C6', 'B5', 'G5', 'E5', 'G5', 'C6', 'E6', 'D6', 'C6', 'B5', 'D6', 'G5', 'C6']
    harm = ['C', 'C', 'F', 'F', 'G', 'G', 'C', 'C']
    t, bar = 63.5, 0
    while t < 75.4:
        ch = CHORDS[harm[bar % len(harm)]]
        M.add(t, pluck(note(ch[0]) , 0.9, 0.5), 0.35)
        for k in (1, 2): M.add(t + k * wb, pluck(note(ch[2]) * 1, 0.4, 0.6) + pluck(note(ch[3]), 0.4, 0.6), 0.12)
        m1, m2 = melody[(bar * 2) % len(melody)], melody[(bar * 2 + 1) % len(melody)]
        M.add(t, accordion(note(m1), wb * 2 * 0.95), 0.12, pan=-0.2); M.add(t + 2 * wb, accordion(note(m2), wb * 0.95), 0.12, pan=-0.2)
        t += 3 * wb; bar += 1
    M.mute(75.33, 79.7)              # the whole room goes silent
    # F: dread (79.7 - 104.15)
    M.add(79.7, drone(note('A0') * 1.0, 25, a=4, r=2), 0.42); M.add(79.7, drone(note('A#0'), 25, a=6, r=2), 0.22)
    for t0, n, d in [(80.5, 'D#6', 7), (84.4, 'E6', 4), (87.4, 'F6', 5)]:
        M.add(t0, glass(note(n), d), 0.07, pan=0.4)
    bt = 91.95
    while bt < 99.3:
        M.add(bt, thump(60, 0.35, 0.2), 0.45); M.add(bt + 0.21, thump(52, 0.3, 0.1), 0.25); bt += 0.43
    M.add(94.55, pad([note(x) * 2 for x in ['A3', 'A#3', 'E4', 'F4']], 9.6, a=3, r=2.5, bright=3, det=0.008), 0.14)
    M.mute(104.0, 107.3, fade=0.25)  # only the bell
    # G/H/J: the truth, sad piano (107.3 - 142.3)
    M.add(107.3, drone(note('A1'), 11, a=3, r=2), 0.25)
    prog = ['Am', 'F', 'C', 'G', 'Am', 'F', 'E', 'E']
    for i, ch in enumerate(prog):
        t0 = 108.7 + i * 2.45
        if t0 > 118.3: break
        notes = CHORDS[ch]
        for k, n in enumerate([notes[0], notes[2], notes[3], notes[4], notes[3], notes[2]]):
            M.add(t0 + k * 0.4, pluck(note(n), 2.6), 0.2 if k else 0.3, pan=0.25 * (k - 2.5) / 2.5)
        M.add(t0, pad([note(x) for x in notes[1:4]], 2.8, a=0.6, r=1.0, bright=3), 0.08)
    # I: time loop (118.45 - 124.3): accelerating clock-arpeggio + riser, then a dead stop
    t, step = 118.45, 0.42
    arp = ['A4', 'C5', 'E5', 'A5', 'E5', 'C5']
    i = 0
    while t < 124.3:
        M.add(t, musicbox(note(arp[i % 6]), 1.0), 0.14, pan=np.sin(i)); t += step; step = max(0.06, step * 0.93); i += 1
    rt = secs(124.3 - 118.45); riser = fft_filter(rng.standard_normal(len(rt)), lo=400, hi=5000) * (rt / rt[-1]) ** 2
    M.add(118.45, riser, 0.25)
    M.mute(124.3, 125.3)
    prog2 = ['Am', 'Dm', 'F', 'E', 'Am', 'F', 'Dm', 'E']
    for i, ch in enumerate(prog2):
        t0 = 125.3 + i * 2.1
        if t0 > 137.9: break
        notes = CHORDS[ch]
        for k, n in enumerate([notes[0], notes[2], notes[3], notes[4]]):
            M.add(t0 + k * 0.45, pluck(note(n) * 0.5 if k == 0 else note(n), 2.6), 0.22)
        M.add(t0, pad([note(x) for x in notes[1:4]], 2.4, a=0.5, r=0.9, bright=3), 0.09)
    M.add(125.3, drone(note('A1'), 13, a=2, r=2), 0.22)
    M.add(138.15, pad([note(x) for x in ['A2', 'E3', 'C4']], 4.4, a=1.0, r=1.5, bright=2), 0.2)
    M.add(138.4, pluck(note('E5'), 3.5), 0.18); M.add(140.3, pluck(note('C5'), 3.0), 0.16)
    # K: the decision swell (142.3 - 145.1) on E major
    M.add(142.3, pad([note(x) for x in CHORDS['E']] + [note('E5'), note('G#5')], 3.2, a=2.4, r=0.6, bright=5), 0.3)
    # L: dawn (145.1 - 153): A major, bells and warm pads
    for i, ch in enumerate(['A', 'D', 'A', 'E']):
        M.add(145.1 + i * 2.0, pad([note(x) for x in CHORDS[ch]] + [note(CHORDS[ch][2]) * 2], 2.6, a=0.6, r=1.0, bright=6), 0.24)
    for i, n in enumerate(['A5', 'C#6', 'E6', 'A6', 'E6', 'C#6', 'B5', 'C#6', 'E6', 'F#6', 'E6', 'C#6']):
        M.add(145.4 + i * 0.6, musicbox(note(n), 1.6), 0.15, pan=0.3 * np.sin(i))
    # M: ending (153 - 170): the opening motif again, slower and alone
    M.add(153.0, drone(note('A1'), 17, a=2, r=4), 0.26)
    M.add(153.0, pad([note(x) for x in CHORDS['Fmaj7']], 6, a=1.5, r=2, bright=3), 0.13)
    M.add(159.0, pad([note(x) for x in CHORDS['Am']], 8.5, a=2, r=3, bright=3), 0.14)
    t, slow = 153.6, beat * 1.35
    for n, b in MOTIF + [('A4', 3)]:
        M.add(t, musicbox(note(n), 3.0), 0.19); t += b * slow
    M.add(167.2, pad([note('A2'), note('E3')], 2.8, a=0.05, r=2.6, bright=2), 0.25)
    # space: stereo reverb
    irL, irR = reverb_ir(2.8, 3), reverb_ir(2.8, 4)
    L = M.L + convolve(M.L, irL) * 0.45; R = M.R + convolve(M.R, irR) * 0.45
    n = int(TOTAL * SR); L, R = L[:n], R[:n]
    fo = int(2.5 * SR); L[-fo:] *= np.linspace(1, 0, fo); R[-fo:] *= np.linspace(1, 0, fo)
    return L, R

# ---------------------------------------------------------------- sound effects
def sfx_lib():
    S = {}
    def tick(pitch=1.0):
        d = 0.06; t = secs(d)
        s = fft_filter(rng.standard_normal(len(t)), lo=1800 * pitch, hi=6000 * pitch) * np.exp(-t * 140)
        s += 0.4 * np.sin(2 * np.pi * 3100 * pitch * t) * np.exp(-t * 90); return s
    def ticking(d, rate=1.0, stop=None, pitch=1.0, gain_end=1.0):
        out = np.zeros(int(d * SR)); k = 0; t = 0.0
        while t < d - 0.07 and (stop is None or t < stop):
            s = tick(pitch * (1.0 if k % 2 == 0 else 0.86)); i = int(t * SR); out[i:i + len(s)] += s * (1 + (gain_end - 1) * t / d); t += 1 / rate; k += 1
        return out
    S['ticks_hook'] = ticking(5.6, stop=5.45)                       # stops on the word
    S['ticks_room'] = ticking(14.9, stop=90.2 - 75.33)             # restaurant clocks, stop with the pendulums
    S['ticks_dawn'] = ticking(6.4)
    S['ticks_end'] = ticking(6.3, stop=167.2 - 161.0, gain_end=0.6)
    S['tick_last'] = tick(0.8)
    def boom(d=2.5, f0=70):
        t = secs(d); fr = f0 * (1 + np.exp(-t * 5)); s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 2.2)
        s += 0.5 * fft_filter(rng.standard_normal(len(t)), hi=400) * np.exp(-t * 6); return s
    S['boom'] = boom(); S['boom_soft'] = boom(1.8, 55) * 0.7
    # wind beds
    def wind(d, lo=200, hi=900, gust=0.12):
        t = secs(d); s = fft_filter(noise(d, 'pink'), lo=lo, hi=hi)
        s *= 0.6 + 0.4 * np.sin(2 * np.pi * gust * t + 1) * np.sin(2 * np.pi * gust * 0.37 * t)
        fi = int(min(2, d / 4) * SR); s[:fi] *= np.linspace(0, 1, fi); s[-fi:] *= np.linspace(1, 0, fi); return s
    S['wind_sunset'] = wind(63.5 - 6.65)
    S['wind_night'] = wind(10.0, 150, 700, 0.2)
    S['wind_frozen'] = wind(8.0, 120, 500, 0.08)
    S['wind_end'] = wind(9.0, 200, 800, 0.1)
    # restaurant murmur + clinks (cut dead at the freeze)
    d = 75.33 - 63.5; t = secs(d)
    mur = fft_filter(noise(d), lo=250, hi=1400) * (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 2.3 * t) * np.sin(2 * np.pi * 0.7 * t + 2)))
    for k in range(18):
        ct = rng.uniform(0.3, d - 0.3); i = int(ct * SR); f = rng.uniform(2400, 4200); tt = secs(0.25)
        c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 28) * 2.2 + np.sin(2 * np.pi * f * 1.5 * tt) * np.exp(-tt * 40)
        mur[i:i + len(c)] += c[:len(mur) - i]
    mur[:SR] *= np.linspace(0, 1, SR); S['restaurant'] = mur
    # heartbeat
    hb = np.zeros(int(7.7 * SR)); tt = 0.2
    while tt < 7.4:
        for off, g in ((0, 1), (0.28, 0.7)):
            s = thump(42, 0.4, 0.0); i = int((tt + off) * SR); hb[i:i + len(s)] += s[:len(hb) - i] * g
        tt += 0.95
    S['heartbeat'] = hb
    hb2 = hb[:int(2.8 * SR)].copy(); S['heartbeat_short'] = hb2
    # running footsteps
    fs = np.zeros(int(2.6 * SR)); tt = 0.05
    while tt < 2.5:
        s = thump(90, 0.12, 0.6)
        i = int(tt * SR); fs[i:i + len(s)] += s[:len(fs) - i]; tt += 0.29
    S['run'] = fs
    # door slam, door creak
    t = secs(1.2); S['door_slam'] = thump(65, 1.2, 0.8) + 0.5 * fft_filter(rng.standard_normal(len(t)), lo=100, hi=1500) * np.exp(-t * 15)
    d = 1.5; t = secs(d); f = 380 + 160 * np.sin(2 * np.pi * 0.6 * t) + 25 * rng.standard_normal(len(t)).cumsum() / np.sqrt(np.arange(1, len(t) + 1))
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; creak = fft_filter(saw * (0.5 + 0.5 * (np.sin(2 * np.pi * 23 * t) > 0)), lo=300, hi=3000)
    S['door_creak'] = creak * env_adsr(len(t), 0.1, 0, 1, 0.4)
    # the big bell: inharmonic partials, long decay
    def bell(f0=110, d=7.0):
        t = secs(d); s = np.zeros_like(t)
        for m, a, dk in [(0.5, 0.8, 0.35), (1, 1, 0.5), (1.183, 0.7, 0.7), (1.506, 0.5, 0.8), (2, 0.6, 0.9), (2.514, 0.35, 1.1), (2.662, 0.3, 1.2), (3.011, 0.25, 1.4), (4.166, 0.2, 1.8), (5.43, 0.12, 2.4)]:
            s += a * np.sin(2 * np.pi * f0 * m * t + m) * np.exp(-t * dk)
        s *= 1 + 0.08 * np.sin(2 * np.pi * 1.3 * t)
        s += 0.6 * fft_filter(rng.standard_normal(len(t)), lo=500, hi=5000) * np.exp(-t * 40)
        return s
    S['bell'] = bell()
    # whoosh (gate) and swirl
    def whoosh(d=1.4, lo=300, hi=3000):
        t = secs(d); s = fft_filter(rng.standard_normal(len(t)), lo=lo, hi=hi); return s * np.sin(np.pi * t / d) ** 2
    S['whoosh'] = whoosh(); S['whoosh_low'] = whoosh(2.0, 120, 1200)
    # shimmer (fade away / name fading)
    def shimmer(d, n=40, lo=2500, hi=6000, seed=5):
        r = np.random.default_rng(seed); out = np.zeros(int(d * SR))
        for _ in range(n):
            st = r.uniform(0, d - 0.6); f = r.uniform(lo, hi); tt = secs(0.6); s = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 7)
            i = int(st * SR); out[i:i + len(s)] += s * r.uniform(0.3, 1)
        return out * np.sin(np.pi * secs(d) / d)
    S['shimmer'] = shimmer(3.2); S['shimmer_soft'] = shimmer(2.6, 22, 2000, 4500, 9)
    # lamp click + hum
    S['lamp_on'] = np.concatenate([thump(1200, 0.05, 1.0), 0.15 * np.sin(2 * np.pi * 100 * secs(1.55)) * np.linspace(1, 0, int(1.55 * SR))])
    # rule hits (soft low ink/thud)
    S['rule_hit'] = thump(70, 0.9, 0.05) * 0.8 + 0.2 * additive(220, 0.9, [(1, 1), (2.01, 0.4)], decay=4)
    # birds + cheer for the morning
    bd = 8.0; birds = np.zeros(int(bd * SR))
    for _ in range(26):
        st = rng.uniform(0, bd - 0.4); tt = secs(rng.uniform(0.08, 0.2)); f0 = rng.uniform(3000, 5200)
        ch = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.25 * np.sin(2 * np.pi * rng.uniform(15, 30) * tt))) / SR) * np.sin(np.pi * tt / tt[-1])
        i = int(st * SR); birds[i:i + len(ch)] += ch
    S['birds'] = birds
    cd = 4.0; t = secs(cd); cheer = fft_filter(noise(cd), lo=400, hi=3000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 3.1 * t)))
    S['cheer'] = cheer * env_adsr(len(t), 0.6, 0, 1, 1.2)
    return S

SFX_PLAN = [   # time, name, dB
    (0.0, 'ticks_hook', -10), (5.45, 'boom_soft', -8), (6.65, 'wind_sunset', -24), (12.6, 'whoosh_low', -16),
    (29.05, 'rule_hit', -12), (34.45, 'rule_hit', -12), (43.55, 'rule_hit', -11), (51.4, 'rule_hit', -10),
    (60.55, 'lamp_on', -16), (63.5, 'restaurant', -20), (75.33, 'ticks_room', -12), (79.7, 'heartbeat', -12),
    (90.2, 'boom', -7), (91.95, 'run', -11), (94.55, 'door_slam', -10), (94.55, 'wind_frozen', -22),
    (106.75, 'bell', -3), (108.15, 'bell', -6), (108.9, 'door_creak', -16), (108.7, 'wind_night', -26),
    (124.3, 'boom_soft', -9), (126.3, 'shimmer', -15), (142.3, 'heartbeat_short', -14), (146.6, 'ticks_dawn', -14),
    (145.1, 'birds', -20), (150.0, 'cheer', -20), (154.6, 'shimmer_soft', -18), (161.0, 'ticks_end', -12),
    (161.0, 'wind_end', -26), (167.2, 'boom_soft', -12),
]

def main():
    os.makedirs(OUT_M, exist_ok=True); os.makedirs(OUT_S, exist_ok=True)
    L, R = score(); write_wav(os.path.join(OUT_M, 'score.wav'), L, R)
    S = sfx_lib()
    for name, sig in S.items(): write_wav(os.path.join(OUT_S, name + '.wav'), sig)
    with open(os.path.join(HERE, 'audio', 'sfx.csv'), 'w') as f:
        f.write('# time_sec,file,volume_db  (all synthesised by make_audio.py)\n')
        for t, n, db in SFX_PLAN: f.write(f'{t},{os.path.join(OUT_S, n + ".wav")},{db}\n')
    print('score', len(L) / SR, 's;', len(S), 'sfx')

if __name__ == '__main__':
    main()
