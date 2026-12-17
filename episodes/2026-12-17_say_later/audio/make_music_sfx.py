#!/usr/bin/env python3
"""Self-made music bed + SFX for "ในเมืองนี้... ห้ามพูดคำว่า เดี๋ยว" (synthesised with numpy, no samples).
Everything here is generated from code in this file, so it is fully owned by the channel (commercial use OK).

Music follows the story mood (times = narration timeline, seconds):
  0.0-8.4    mystery   : soft A-minor pad + sparse music box
  8.4-17.2   casual    : light plucked arpeggio in C major
  17.2-23.75 busy/comic: faster plucks + bouncing bass
  23.75-29.2 tension   : low drone, ticking clock, dissonant pad
  29.2-32.2  determined: rising pad + pulse
  32.2-43.1  warm      : major pad + gentle music-box melody, soft ending
Outputs: music_bed.wav, sfx/*.wav, cues.csv, sfx.csv
"""
import os, wave
import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)
TOTAL = 44.6


def note(n):  # MIDI -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n, a, r, sus=1.0):
    e = np.ones(n) * sus
    ai, ri = max(1, int(a * SR)), max(1, int(r * SR))
    e[:ai] = np.linspace(0, sus, ai)
    e[-ri:] *= np.linspace(1, 0, ri)
    return e


def t_of(d):
    return np.arange(int(d * SR)) / SR


def pluck(f, d=1.2, bright=1.0):
    t = t_of(d)
    s = sum((1 / k ** 1.4) * np.sin(2 * np.pi * k * f * t) * np.exp(-t * (2.5 + k * 1.6 / bright)) for k in range(1, 7))
    return s * env(len(t), 0.004, 0.05)


def musicbox(f, d=2.2):
    t = t_of(d)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 6) + 0.1 * np.sin(2 * np.pi * 6.3 * f * t) * np.exp(-t * 9)
    return s * np.exp(-t * 1.6) * env(len(t), 0.002, 0.1)


def pad(freqs, d, a=1.2, r=1.5, harm=5):
    t = t_of(d)
    s = np.zeros_like(t)
    for f in freqs:
        for det in (-0.12, 0.0, 0.13):
            ff = f * 2 ** (det / 12)
            for k in range(1, harm + 1):
                s += (0.6 / k ** 1.6) * np.sin(2 * np.pi * k * ff * t + k * det * 7)
    s *= 1 + 0.15 * np.sin(2 * np.pi * 0.25 * t)   # slow movement
    return s / (len(freqs) * 3) * env(len(t), a, r)


def bass(f, d=0.5):
    t = t_of(d)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 5) * env(len(t), 0.005, 0.05)


def tick(d=0.06, hi=True):
    n = int(d * SR)
    x = np.diff(rng.standard_normal(n + 1)) if hi else rng.standard_normal(n)
    return x * np.exp(-np.arange(n) / SR * 90)


def add(buf, sig, at, gain=1.0):
    i = int(at * SR)
    j = min(len(buf), i + len(sig))
    if j > i:
        buf[i:j] += sig[: j - i] * gain


def write(path, x, stereo=False):
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype(np.int16)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())


def lowpass(x, a=0.15):  # one-pole smoothing (cheap, vectorised via cumulative trick in blocks)
    y = np.empty_like(x); acc = 0.0
    for i in range(0, len(x), 4096):
        blk = x[i:i + 4096]
        out = np.empty_like(blk)
        for k, v in enumerate(blk):
            acc += a * (v - acc); out[k] = acc
        y[i:i + 4096] = out
    return y


# ---------------- music ----------------
M = np.zeros(int(TOTAL * SR))
BEAT = 60 / 96

# 1) mystery 0-8.4: Am - F - Dm - E pads, sparse music box (A minor)
for i, ch in enumerate([[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]]):
    add(M, pad([note(n) for n in ch], 2.6, a=0.8, r=1.0), i * 2.1, 0.55)
for k, (tt, n) in enumerate([(0.2, 76), (1.3, 72), (2.4, 74), (3.9, 71), (5.0, 72), (6.4, 69), (7.4, 68)]):
    add(M, musicbox(note(n)), tt, 0.22)

# 2) casual 8.4-17.2: C - G - Am - F, plucked arpeggio
prog = [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 60, 65, 69]]
t0 = 8.4
while t0 < 17.2:
    for ch in prog:
        if t0 >= 17.2: break
        add(M, bass(note(ch[0]), 0.9), t0, 0.35)
        for s in range(4):
            add(M, pluck(note(ch[1 + s % 3] + (12 if s == 3 else 0)), 0.9), t0 + s * BEAT / 2, 0.16)
        add(M, pad([note(n) for n in ch[1:]], 4 * BEAT / 2 + 0.6, a=0.3, r=0.5), t0, 0.18)
        t0 += 4 * BEAT / 2

# 3) busy/comic 17.2-23.75: faster plucks, bouncing bass, little "bloop" fills
t0 = 17.2; step = BEAT / 4
prog3 = [[48, 64, 67, 72], [50, 65, 69, 72], [43, 62, 67, 71], [48, 64, 67, 72]]
ci = 0
while t0 < 23.75:
    ch = prog3[ci % 4]
    for s in range(8):
        tt = t0 + s * step
        if tt >= 23.75: break
        add(M, pluck(note(ch[1 + s % 3]), 0.5, bright=1.6), tt, 0.13)
        if s % 2 == 0: add(M, bass(note(ch[0] + (7 if s % 4 else 0)), 0.3), tt, 0.32)
        if s % 2 == 1: add(M, tick(0.03), tt, 0.05)
    ci += 1; t0 += 8 * step

# 4) tension 23.75-29.2: low drone + ticking clock + dissonant pad, swelling
d = 29.2 - 23.75
add(M, pad([note(38), note(45)], d + 0.6, a=1.5, r=0.6, harm=7) * np.linspace(0.6, 1.4, int((d + 0.6) * SR)), 23.75, 0.7)
add(M, pad([note(62), note(63)], d, a=2.5, r=0.5, harm=3), 24.4, 0.25)
tt = 23.75
while tt < 29.1:
    add(M, tick(0.05), tt, 0.18); tt += 0.5

# 5) determined 29.2-32.2: rising pad Dm -> Bb -> C + pulse
for i, ch in enumerate([[50, 57, 62], [46, 53, 62], [48, 55, 64]]):
    add(M, pad([note(n) for n in ch], 1.4, a=0.2, r=0.4), 29.2 + i * 1.0, 0.45)
for k in range(12):
    add(M, bass(note(38 + (k // 4) * 2), 0.22), 29.2 + k * 0.25, 0.3)

# 6) warm 32.2-43.1+: F - C - G - Am - F - G - C, pad + music-box melody, gentle ending
prog6 = [[41, 57, 60, 65], [48, 55, 64, 67], [43, 55, 62, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 62, 67], [48, 55, 64, 72]]
mel = [77, 76, 74, 72, 74, 76, 79, 77, 76, 72, 74, 71, 72, 76]
tt = 32.2
for i, ch in enumerate(prog6):
    dur = 1.6 if i < 6 else 3.2
    add(M, pad([note(n) for n in ch[1:]], dur + 0.8, a=0.4, r=0.9), tt, 0.4)
    add(M, bass(note(ch[0]), 1.2), tt, 0.3)
    for s in range(2):
        mi = i * 2 + s
        if mi < len(mel): add(M, musicbox(note(mel[mi]), 2.5), tt + s * 0.8, 0.2)
    tt += dur

# gentle section crossfades at story beats (dip, not cut)
for b in (8.4, 17.2, 23.75, 29.2, 32.2):
    i, w = int(b * SR), int(0.25 * SR)
    M[i - w:i + w] *= np.concatenate([np.linspace(1, 0.55, w), np.linspace(0.55, 1, w)])
fade = int(1.5 * SR); M[-fade:] *= np.linspace(1, 0, fade)
M = M / np.max(np.abs(M)) * 0.8
write(os.path.join(HERE, 'music_bed.wav'), M)

# ---------------- SFX ----------------
os.makedirs(os.path.join(HERE, 'sfx'), exist_ok=True)


def whoosh(d=0.8, up=True):
    n = int(d * SR); x = rng.standard_normal(n)
    x = lowpass(x, 0.08) * 4
    e = np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * e


def pop(f=600, d=0.18):
    t = t_of(d)
    sweep = f * (1 + 1.5 * np.exp(-t * 30))
    return np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.exp(-t * 22)


def shimmer(d=1.4, base=1200, up=True):
    t = t_of(d); s = np.zeros_like(t)
    for k, f in enumerate([1, 1.26, 1.5, 2, 2.52, 3]):
        st = int((k * 0.08 if up else (5 - k) * 0.08) * SR)
        seg = np.sin(2 * np.pi * base * f * t[: len(t) - st]) * np.exp(-t[: len(t) - st] * 3.5)
        s[st:] += seg / 6
    return s * env(len(t), 0.01, 0.2)


def chime(f=1568, d=1.2):
    t = t_of(d)
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 4)) * np.exp(-t * 3) * env(len(t), 0.002, 0.1)


def swell(d=2.5):
    n = int(d * SR); t = t_of(d)
    x = lowpass(rng.standard_normal(n), 0.03) * 6 + 0.4 * np.sin(2 * np.pi * 55 * t)
    return x * np.linspace(0, 1, n) ** 2 * env(n, 0.01, 0.3)


def soft_thud(d=0.35):
    t = t_of(d)
    return np.sin(2 * np.pi * 90 * t * (1 - 0.3 * t)) * np.exp(-t * 14)


def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


SFX = {
    'whoosh_in.wav': norm(whoosh(0.9)),
    'magic_rise.wav': norm(shimmer(1.6, 900, True)),
    'pop_1.wav': norm(pop(520)), 'pop_2.wav': norm(pop(660)), 'pop_3.wav': norm(pop(820)),
    'tension_swell.wav': norm(swell(2.8)),
    'grab.wav': norm(soft_thud()),
    'chime_1.wav': norm(chime(1319)), 'chime_2.wav': norm(chime(1568)), 'chime_3.wav': norm(chime(1760)),
    'chime_4.wav': norm(chime(2093)),
}
for name, x in SFX.items():
    write(os.path.join(HERE, 'sfx', name), x)

with open(os.path.join(HERE, 'cues.csv'), 'w') as f:
    f.write('# start,end,file,volume_db  (one self-made bed whose mood changes at story beats)\n')
    f.write(f'0,{TOTAL:.2f},{"audio/music_bed.wav"},-17\n')
SFX_TIMES = [
    (0.05, 'whoosh_in.wav', -12),            # hook: camera move on the sign
    (13.6, 'magic_rise.wav', -10),           # notebook lifts off
    (17.41, 'pop_1.wav', -9), (18.38, 'pop_2.wav', -9), (19.27, 'pop_3.wav', -9),
    (20.8, 'pop_1.wav', -12), (21.8, 'pop_2.wav', -12),
    (23.8, 'tension_swell.wav', -14),        # "จนวันหนึ่ง"
    (29.75, 'grab.wav', -8),                 # grabs the notebook
    (33.63, 'chime_1.wav', -11), (34.7, 'chime_2.wav', -13), (35.37, 'chime_3.wav', -11),
    (35.9, 'chime_2.wav', -13), (36.4, 'chime_4.wav', -11), (36.8, 'chime_3.wav', -13),
]
with open(os.path.join(HERE, 'sfx.csv'), 'w') as f:
    f.write('# time_sec,file,volume_db\n')
    for tt, n, db in SFX_TIMES:
        f.write(f'{tt},{"audio/sfx/" + n},{db}\n')
print('music + sfx written')
