"""STICKMAN ANIME BATTLE SERIES EP.1: music + SFX, all self-made with ohm_synth.py (numpy only), then the OHM mix.

    node formats/stickman_battle/series/render.mjs episodes/2026-12-22_stickman_series_ep1/episode.html --events episodes/2026-12-22_stickman_series_ep1/audio/events.json
    python3 episodes/2026-12-22_stickman_series_ep1/audio/build_audio.py

SFX times come from events.json (exported from the scenes), so picture and sound can not drift apart.
No narration in this episode: a silent narration track is passed to ohm_mix.py.
Outputs: audio/music.wav, audio/sfx_bed.wav, audio/mix.wav (exactly 150 s)
"""
import json, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
AUD = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

TOTAL, SR = 150.0, S.SR
N = int(TOTAL * SR)
blank = lambda sec=TOTAL: np.zeros(int(sec * SR), dtype=np.float32)
EV = json.loads((AUD / 'events.json').read_text())
EV = EV if isinstance(EV, list) else EV['events']


# ================================================================ instruments (cached: every note is built once)
@lru_cache(None)
def lead(m, dur, cut=5200):
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.6 * S.t_(dur)) * np.clip((S.t_(dur) - 0.12) / 0.2, 0, 1)
    x = sum(S.saw(S.mtof(m) * (1 + d) * vib, dur) for d in (-0.007, 0, 0.007)) / 3 + 0.35 * S.square(S.mtof(m - 12) * vib, dur)
    return (S.lowpass(x, cut) * S.adsr(int(dur * SR), 0.008, 0.08, 0.75, min(0.12, dur * 0.4))).astype(np.float32)


@lru_cache(None)
def brass(ch, dur, cut=2600): return S.brass(list(ch), dur, cut)
@lru_cache(None)
def pad(ch, dur, cut=1800): return S.pad(list(ch), dur, cut)
@lru_cache(None)
def bass(m, dur, cut=800, dr=2.2): return S.bass(m, dur, cut, dr)
@lru_cache(None)
def pluck(m, dur, br=3600): return S.pluck(m, dur, br)


@lru_cache(None)
def piano(m, dur=1.8):
    f = S.mtof(m); x = sum(a * S.sine(f * k * (1 + 0.0004 * k * k), dur) * np.exp(-S.t_(dur) * (1.6 + 1.1 * k)) for k, a in ((1, 1), (2, .5), (3, .28), (4, .16), (5, .1), (6, .06)))
    return S.fade(x.astype(np.float32), 0.003, 0.08)


@lru_cache(None)
def choir(ch, dur, bright=1.0):
    t = S.t_(dur); x = 0
    for i, m in enumerate(ch):
        for d in (-0.006, 0.0, 0.007):
            x = x + S.saw(S.mtof(m) * (1 + d + 0.004 * np.sin(2 * np.pi * (4.6 + 0.3 * i) * t + i)), dur)
    x = x / (3 * len(ch))
    y = S.bandpass(x, 520, 2.2) * 1.2 + S.bandpass(x, 950, 2.6) * 0.9 * bright + S.bandpass(x, 2600, 3) * 0.35 * bright + S.lowpass(x, 300) * 0.5
    return (y * S.adsr(len(y), min(0.5, dur * 0.25), 0.2, 0.9, min(0.7, dur * 0.3))).astype(np.float32)


@lru_cache(None)
def taiko(f=62, dur=0.9): return S.soft_clip(S.sine(S.glide(f * 1.9, f, dur), dur) * S.env_exp(int(dur * SR), 0.22) + 0.3 * S.lowpass(S.noise(dur), 900) * S.env_exp(int(dur * SR), 0.05), 1.7)
KICK, SNARE, HAT, OHAT, CLAP = S.kick(0.35, 170, 47), S.snare(0.28), S.hat(), S.hat(open_=True), S.clap()


@lru_cache(None)
def crash(dur=2.4): return (S.highpass(S.noise(dur), 4200) * S.env_exp(int(dur * SR), 0.55) * 0.6).astype(np.float32)


@lru_cache(None)
def heart(): x = blank(0.6); S.place(x, S.sine(S.glide(75, 42, 0.2), 0.2) * S.env_exp(int(0.2 * SR), 0.06), 0, 1); S.place(x, S.sine(S.glide(68, 38, 0.2), 0.2) * S.env_exp(int(0.2 * SR), 0.06), 0.2, 0.75); return S.soft_clip(x, 2)


@lru_cache(None)
def riser(dur, top=7000): t = S.t_(dur); return (S.sweep_filter(S.noise(dur), lambda u: 200 + (top - 200) * (u / dur) ** 2.2, 1.6) * (t / dur) ** 1.8 * 1.4 + 0.35 * S.saw(S.glide(70, 420, dur), dur) * (t / dur) ** 2.4).astype(np.float32)


# ================================================================ music
HERO = [([52, 55, 59], 40), ([48, 52, 55], 36), ([55, 59, 62], 43), ([50, 54, 57], 38)]          # Em C G D
MEL = [(0, 76, 3), (3, 74, 1), (4, 71, 2), (6, 74, 2), (8, 76, 2), (10, 79, 2), (12, 78, 2), (14, 74, 2),
       (16, 76, 3), (19, 79, 1), (20, 83, 4), (24, 81, 2), (26, 79, 2), (28, 78, 2), (30, 74, 2)]     # the heroes' motif, 2 bars, sixteenth steps
VILL = [(0, 40), (3, 40), (6, 41), (8, 40), (11, 46), (14, 45)]                                      # the villain's motif: E E F E Bb A


def music():
    out = blank()
    P = lambda x, t, g=1.0: S.place(out, x, t, g)

    def heroic(t0, t1, bpm, power=1.0, mel=True, start_bar=0, fill=True, oct_=0):
        dt = 60 / bpm / 4; i = 0
        while t0 + i * dt < t1 - 1e-6:
            t, s, bar = t0 + i * dt, i % 16, i // 16 + start_bar; ch, rt = HERO[bar % 4]
            if s in (0, 8) or (power > 0.9 and s in (6, 11)): P(KICK, t, 0.9)
            if s in (4, 12): P(SNARE, t, 0.62); P(CLAP, t, 0.2 * power)
            P(HAT, t, 0.24 if s % 4 == 2 else 0.11)
            if s == 14: P(OHAT, t, 0.12)
            if s % 2 == 0: P(bass(rt + (12 if s in (6, 14) else 0), 2 * dt * 0.92), t, 0.52)
            if s == 0: P(pad(tuple(ch) + (ch[0] + 12,), 16 * dt, 2100), t, 0.42)
            if s in (0, 3, 6) and power > 0.7: P(brass(tuple(ch), 2.2 * dt, 2800), t, 0.24 * power)
            P(pluck((ch + [ch[0] + 12])[(s * 3) % 4] + 12, dt * 1.6), t, 0.13)
            if fill and bar % 4 == 3 and s >= 12: P(S.tom(150 - 16 * (s - 12), 0.25), t, 0.5)
            i += 1
        if mel:
            k = 0
            while t0 + k * 32 * dt < t1 - 1e-6:
                for s, m, L in MEL:
                    t = t0 + (k * 32 + s) * dt
                    if t < t1 - 0.05: P(lead(m - 12 + oct_, round(min(L * dt * 1.05, t1 - t), 4)), t, 0.24 * power)
                    if power > 1.1 and t < t1 - 0.05: P(lead(m + oct_, round(min(L * dt, t1 - t), 4), 7000), t, 0.1)
                k += 1

    def dark(t0, t1, bpm, power=1.0, drums=True):
        dt = 60 / bpm / 4; i = 0
        while t0 + i * dt < t1 - 1e-6:
            t, s, bar = t0 + i * dt, i % 16, i // 16
            if drums:
                if s in (0, 3, 8, 10): P(KICK, t, 0.95)
                if s in (4, 12): P(SNARE, t, 0.6)
                if s % 2 == 0: P(HAT, t, 0.13)
                if s in (0, 6): P(taiko(55), t, 0.5 * power)
            P(bass(28 + (1 if s in (6, 7) else 6 if s in (14, 15) else 0) + (12 if s % 4 == 3 else 0), dt * 0.9, 950, 4.0), t, 0.42)
            for q, m in VILL:
                if s == q: P(brass((m, m + 12, m + 7 if q != 11 else m + 6), dt * 2.4, 1900), t, 0.4 * power)
            if s == 0 and bar % 2 == 0: P(choir((52, 53 if bar % 4 else 58, 64), 32 * dt), t, 0.22 * power)
            i += 1

    # 0-40 training: 120 BPM, one bar = 2 s, so each hero's introduction lands on a downbeat
    P(riser(0.9), 0.05, 0.3); P(crash(), 1.0, 0.5)
    heroic(1.0, 19.0, 120, 0.85, start_bar=0); P(crash(), 19.0, 0.3)
    for j in range(8): P(SNARE, 19.0 + j * 0.125, 0.15 + 0.06 * j)
    heroic(20.0, 40.0, 120, 1.0); [P(crash(), t, 0.42) for t in (20, 24, 28, 32, 36)]
    P(pad((52, 59, 64), 1.6, 1200), 40.0, 0.4); P(pluck(76, 0.4), 40.1, 0.2); P(pluck(74, 0.4), 40.6, 0.16)
    x = lead(64, 0.5) * 0.5 + brass((52, 55, 59), 0.5) * 0.5  # tape stop at 41.12
    P(np.interp(np.cumsum(np.linspace(1, 0, len(x))), np.arange(len(x)), x).astype(np.float32), 41.02, 0.5)

    # 41-48 dread
    P(pad((28, 29, 35), 7.4, 420), 41.1, 1.0); P(choir((52, 53, 58), 5.6, 0.7), 42.6, 0.6); P(choir((64, 65, 71), 3.4, 1.2), 45.0, 0.3)
    for i in range(9): P(heart(), 41.6 + i * 0.7, 0.55 + 0.04 * i)
    P(riser(3.2, 5000), 45.05, 0.55)
    # 48.3-55 he walks: villain motif, very slow and heavy
    for k, t0 in enumerate((50.2, 52.28)):
        P(pad((28, 40, 41), 2.2, 700), t0, 0.6); P(taiko(48, 1.2), t0, 0.9)
        for q, m in VILL: P(brass((m, m + 12), 0.34, 1500 + 700 * k), t0 + q * 0.13, 0.42 + 0.1 * k)
    P(choir((52, 58, 64), 2.6, 1.3), 52.28, 0.45); P(riser(0.9), 54.1, 0.4)

    # 55-80 the first three
    dark(55.0, 57.4, 140); P(pad((40, 41, 47), 1.0, 700), 57.45, 0.5); dark(58.6, 61.6, 140, 1.15); P(pad((28, 35), 1.0, 500), 61.6, 0.6)
    dark(62.4, 64.4, 140, 0.8); P(choir((64, 71, 76), 2.3, 1.4), 64.45, 0.22); P(piano(88), 64.9, 0.1); P(piano(83), 65.4, 0.1)
    for i in range(3): P(heart(), 65.1 + i * 0.55, 0.6)
    P(pad((28, 29), 1.9, 420), 66.7, 0.8); dark(68.6, 70.4, 140, 1.1)
    P(pad((52, 58, 64), 6.4, 700), 71.1, 0.34); P(choir((40, 46), 6.2, 0.6), 71.2, 0.26)                       # frozen time: clock only
    for i in range(4): P(taiko(48, 1.0), 74.62 + i * 0.7, 0.5 + 0.12 * i)
    dark(77.4, 78.2, 140, 1.1); P(pad((28, 40), 1.7, 600), 78.4, 0.7)

    # 80-95 seven against one: 150 BPM, one bar = 1.6 s
    P(crash(), 80.0, 0.4); heroic(80.0, 86.4, 150, 1.0); P(pad((40, 47), 0.7, 700), 86.35, 0.4); heroic(87.0, 88.9, 150, 1.0, start_bar=2)
    P(pad((28, 40, 41), 1.9, 600), 89.0, 0.7); P(crash(), 90.9, 0.4); heroic(90.9, 93.55, 150, 1.15, start_bar=0)
    P(pad((28, 29), 3.0, 380), 94.4, 0.7); [P(heart(), t, 0.6) for t in (95.4, 96.1, 96.8)]
    dark(97.2, 104.55, 150, 1.25)

    # 105-113 they get up: piano, strings, the motif slowly coming back
    P(pad((40, 47, 52), 4.0, 700), 105.3, 0.35)
    for i, (t, m) in enumerate(((105.6, 76), (106.2, 74), (106.8, 71), (107.4, 74), (108.0, 76), (108.5, 79), (109.0, 78), (109.4, 74))): P(piano(m - 12), t, 0.34 + 0.02 * i); P(piano(m), t, 0.12)
    P(pad((48, 55, 60, 64), 2.6, 1500), 107.6, 0.4)
    for i in range(16):
        t = 109.7 + i * 0.2; ch, rt = HERO[(i // 4) % 4]; P(taiko(60), t, 0.25 + 0.035 * i) if i % 2 == 0 else P(taiko(80, 0.5), t, 0.15 + 0.03 * i)
        if i % 4 == 0: P(pad(tuple(ch) + (ch[0] + 12, ch[1] + 12), 0.85, 1500 + 500 * i / 4), t, 0.5); P(choir(tuple(c + 12 for c in ch), 0.9, 1.2), t, 0.34)
    for i, m in enumerate((64, 67, 71, 74, 76, 79, 83, 86)): P(lead(m, 0.42), 109.7 + i * 0.4, 0.16 + 0.015 * i)
    P(riser(1.9, 9000), 111.1, 0.6)
    # 113-124.4 everything they have
    P(crash(), 113.0, 0.6); heroic(113.0, 117.4, 150, 1.25); P(crash(), 117.62, 0.6)
    for i in range(12): P(SNARE, 118.6 + i * 0.115, 0.15 + 0.045 * i); P(taiko(60), 118.6 + i * 0.115, 0.2 + 0.04 * i)
    P(crash(), 120.0, 0.6); heroic(120.0, 124.4, 150, 1.35, start_bar=0, oct_=2)
    for i in range(3): P(choir((64, 67, 71, 76), 1.6, 1.5), 120.0 + 1.5 * i, 0.42)
    P(riser(1.7, 10000), 122.7, 0.6)

    # 124.4-130 hope, then the truth
    P(pad((36, 43), 2.0, 420), 124.9, 0.5); P(pad((48, 55, 64), 1.7, 1100), 126.85, 0.36); [P(piano(m), 126.95 + 0.22 * i, 0.26) for i, m in enumerate((67, 71, 74, 79))]
    P(pad((28, 29, 34), 1.7, 500), 128.25, 0.9); P(choir((52, 53, 58), 1.6, 1.0), 128.5, 0.4); P(riser(0.9, 3000), 128.55, 0.35)
    # 130-138 CRIMSON ECLIPSE: choir and war drums
    P(riser(1.5, 6000), 130.05, 0.5); P(pad((28, 35, 40), 1.7, 700), 130.0, 0.7)
    for k in range(4):
        t0 = 131.6 + k * 1.33; ch = ((40, 52, 59, 64), (41, 53, 60, 65), (40, 52, 58, 64), (39, 51, 58, 63))[k]
        P(choir(ch, 1.5, 1.5), t0, 0.75); P(brass(ch[:2], 1.2, 1500), t0, 0.5); P(taiko(44, 1.3), t0, 1.0); P(taiko(52, 0.6), t0 + 0.66, 0.55); P(taiko(52, 0.6), t0 + 0.99, 0.6); P(pad((28, 40), 1.4, 420), t0, 0.7)
    P(riser(1.2, 9000), 136.92, 0.6)
    # 139.5 blast: SFX only. 142.7 the broken motif
    P(pad((40, 47, 52), 2.6, 600), 142.9, 0.45)
    for t, m in ((143.1, 76), (143.7, 74), (144.35, 71)): P(piano(m - 12, 2.2), t, 0.6)
    # 145.2 the villain's theme, final and huge; three notes of hope at the very end
    P(pad((28, 40, 41), 2.0, 700), 145.2, 0.8); P(choir((52, 58, 64), 1.8, 1.2), 145.2, 0.55); P(taiko(44, 1.4), 145.2, 1.0)
    for q, m in VILL: P(brass((m, m + 12), 0.3, 2000), 145.2 + q * 0.105, 0.5)
    P(pad((28, 35, 40), 3.2, 600), 146.75, 0.85); P(choir((40, 52, 59, 64), 2.3, 1.4), 146.75, 0.7); P(brass((28, 40, 47), 1.8, 1500), 146.75, 0.7)
    for t, m in ((148.75, 76), (149.0, 74), (149.25, 71)): P(piano(m, 1.0), t, 0.3)
    return out


# ================================================================ SFX: one recipe per event name
def mixd(dur, *parts):
    x = blank(dur)
    for p in parts: S.place(x, p[0], p[1] if len(p) > 1 else 0, p[2] if len(p) > 2 else 1)
    return x


def sub(dur=1.4, f0=90, f1=26): return S.soft_clip(S.sine(S.glide(f0, f1, dur), dur) * S.env_exp(int(dur * SR), dur / 3), 2.2)
def boom(dur=2.6, big=1.0): return S.soft_clip(mixd(dur, (S.impact(min(dur, 2.0), 1.2), 0, 1), (sub(dur, 110, 24), 0, big), (S.lowpass(S.noise(dur), 420) * S.env_exp(int(dur * SR), dur / 3.2), 0, 1.4 * big), (S.highpass(S.noise(0.12), 1800) * S.env_exp(int(0.12 * SR), 0.03), 0, 0.7)), 1.5)
def punch(k=1.0): return mixd(0.35, (S.thud(0.3), 0, 0.9), (S.bandpass(S.noise(0.09), 1900, 0.9) * S.env_exp(int(0.09 * SR), 0.018), 0, 1.0 * k), (S.sine(S.glide(210, 60, 0.14), 0.14) * S.env_exp(int(0.14 * SR), 0.05), 0, 0.9))
def swish(d=0.22, a=700, b=5200): return S.whoosh(d, a, b, 1.4)
def slash(): return mixd(0.4, (swish(0.2, 1800, 7000), 0, 1), (S.bell(3100, 0.35), 0.05, 0.12), (S.highpass(S.noise(0.12), 5000) * S.env_exp(int(0.12 * SR), 0.03), 0.06, 0.5))
def reverse(x): return x[::-1].copy()
def distort(x, d=4): return S.soft_clip(x, d)
def tone_drop(f0, f1, dur): return (S.saw(S.glide(f0, f1, dur), dur) * S.env_exp(int(dur * SR), dur / 2.5)).astype(np.float32)
def monster(dur=2.0): x = S.saw(S.glide(95, 48, dur) * (1 + 0.12 * np.sin(2 * np.pi * 23 * S.t_(dur))), dur) + 0.8 * S.noise(dur); return S.soft_clip((S.bandpass(x, 420, 1.0) + S.lowpass(x, 180)) * S.adsr(int(dur * SR), 0.12, 0.2, 0.85, 0.6), 2.6)
def beam(dur, f=70): t = S.t_(dur); x = S.saw(f * (1 + 0.02 * np.sin(2 * np.pi * 31 * t)), dur) + 0.7 * S.saw(f * 2.01, dur) + 0.9 * S.bandpass(S.noise(dur), 1600, 0.7); return S.soft_clip(S.lowpass(x, 3800) * S.adsr(int(dur * SR), 0.03, 0.1, 0.9, min(0.4, dur / 3)), 1.8)
def ring(dur=2.6): return (S.sine(3150, dur) * 0.5 + S.sine(4720, dur) * 0.2) * np.linspace(1, 0, int(dur * SR)) ** 1.6
def grind(d=0.6): return S.bandpass(S.noise(d) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 38 * S.t_(d)))), 700, 0.7) * S.adsr(int(d * SR), 0.04, 0.05, 0.9, 0.15) * 1.8
def crackle(n=8, dur=0.5): x = blank(dur); r = np.random.default_rng(n); [S.place(x, S.highpass(S.noise(0.02), 2200) * S.env_exp(int(0.02 * SR), 0.004), r.uniform(0, dur - 0.05), r.uniform(0.4, 1)) for _ in range(n)]; return x


R = {
    'dash': lambda: mixd(0.6, (swish(0.45, 260, 4200), 0, 1.0)), 'whoosh': lambda: swish(0.4, 350, 3200), 'jump': lambda: swish(0.35, 300, 2200),
    'zap': lambda: S.zap(0.5), 'thunder': lambda: mixd(2.0, (S.zap(0.8, 9), 0, 1), (boom(1.8, 0.8), 0, 0.9)), 'shadow': lambda: mixd(0.7, (reverse(S.whoosh(0.5, 200, 1400, 1.2)), 0, 0.9), (tone_drop(220, 60, 0.4), 0.1, 0.3)),
    'ice': lambda: mixd(1.0, (S.shimmer(0.8, 2600, 30, 4), 0, 0.6), (S.crunch(2), 0.05, 0.6)), 'icebig': lambda: mixd(1.6, (S.crunch(5), 0, 1), (S.shimmer(1.4, 2200, 50, 5), 0, 0.6), (S.thud(0.5), 0, 0.8)),
    'poison': lambda: mixd(1.0, (S.hiss(0.9), 0, 0.6), (S.splat(), 0.05, 0.5)), 'light': lambda: mixd(1.2, (S.bell(1760, 1.1), 0, 0.4), (S.shimmer(1.0, 3000, 30, 8), 0, 0.5)),
    'timestop': lambda: mixd(1.5, (S.gong(1.4), 0, 0.6), (reverse(S.whoosh(0.5, 300, 5000)), 0, 0.7), (tone_drop(880, 70, 0.7), 0, 0.35)), 'timego': lambda: mixd(0.7, (S.whoosh(0.5, 300, 6000), 0, 0.8), (S.bell(1320, 0.5), 0, 0.3)),
    'tick': lambda: mixd(0.8, *[(S.tick(), i * 0.17, 0.9) for i in range(4)]), 'clock': lambda: mixd(6.0, *[(S.tick(), i * 0.5, 1.0 if i % 2 else 0.75) for i in range(12)]),
    'aura': lambda: mixd(1.4, (S.magic_sweep(1.2), 0, 0.5), (S.roar(1.2), 0, 0.5), (S.thud(0.5), 0, 0.8)), 'ignite': lambda: mixd(0.9, (S.thud(0.4), 0, 0.9), (S.magic_sweep(0.8), 0, 0.45), (S.whoosh(0.5, 300, 5000), 0, 0.5)),
    'blood': lambda: mixd(0.7, (S.water_blast(0.6), 0, 0.5), (swish(0.3), 0, 0.5)), 'slash': slash, 'shatter': lambda: mixd(1.0, (S.crunch(3), 0, 0.9), (S.shimmer(0.9, 3200, 40, 6), 0, 0.6)),
    'shatterbig': lambda: mixd(2.0, (S.crunch(6), 0, 1), (S.shimmer(1.8, 2600, 80, 7), 0, 0.8), (boom(1.6), 0, 0.7)), 'thorn': lambda: mixd(0.8, (S.crunch(3), 0, 0.7), (swish(0.3, 200, 1800), 0, 0.8)),
    'serpent': lambda: mixd(1.4, (S.hiss(1.2), 0, 0.8), (S.whoosh(1.0, 300, 1800), 0, 0.6)), 'spears': lambda: mixd(1.0, *[(S.bell(1500 + 170 * i, 0.5), i * 0.055, 0.22) for i in range(8)], (swish(0.4), 0.1, 0.5)),
    'pillar': lambda: mixd(1.6, (beam(1.0, 110), 0, 0.5), (S.bell(1100, 1.4), 0, 0.3), (S.impact(1.2), 0, 0.7)), 'pillarbig': lambda: mixd(2.4, (beam(1.6, 90), 0, 0.7), (S.bell(880, 2), 0, 0.35), (boom(2.2), 0, 0.8)),
    'void': lambda: mixd(1.6, (reverse(boom(1.0)), 0, 0.7), (S.lowpass(S.saw(S.glide(55, 38, 1.5), 1.5), 260), 0, 0.8)), 'implode': lambda: mixd(1.0, (reverse(S.whoosh(0.6, 150, 5000)), 0, 0.8), (S.impact(0.6), 0.45, 0.8)),
    'fire': lambda: S.roar(1.2) * 0.8, 'dragon': lambda: mixd(1.5, (S.roar(1.3), 0, 1), (monster(1.2), 0, 0.5)), 'explode': lambda: mixd(2.0, (boom(1.9), 0, 1), (S.roar(1.6), 0, 0.6)), 'explodebig': lambda: mixd(2.8, (boom(2.6, 1.2), 0, 1.1), (S.roar(2.0), 0, 0.8), (crackle(26, 1.6), 0.3, 0.4)),
    'gravity': lambda: mixd(1.5, (tone_drop(140, 38, 1.2), 0, 0.7), (sub(1.4), 0, 0.8)), 'quake': lambda: boom(1.6, 0.9), 'quakelow': lambda: S.rumble_rise(1.6), 'skycrack': lambda: mixd(2.2, (S.crunch(5), 0, 1.2), (S.zap(0.5, 5), 0, 0.5), (boom(2.0), 0, 0.8)),
    'burn': lambda: S.roar(1.2) * 0.5, 'claw': lambda: mixd(0.8, (S.crunch(4), 0, 0.9), (S.thud(0.5), 0, 1)), 'rip': lambda: mixd(1.4, (S.screech(0.9), 0, 0.5), (grind(1.0), 0, 0.9), (boom(1.2), 0.05, 0.8)),
    'eyes': lambda: mixd(1.2, (S.sine(S.glide(300, 120, 0.9), 0.9) * S.env_exp(int(0.9 * SR), 0.3), 0, 0.4), (reverse(S.shimmer(0.4, 1800, 20, 3)), 0, 0.5), (sub(0.9), 0.02, 0.7)), 'monster': lambda: monster(2.0), 'fall': lambda: S.whoosh(0.7, 5000, 300, 1.0) * 1.2,
    'meteor': lambda: mixd(4.0, (boom(3.8, 1.5), 0, 1.3), (crackle(30, 2.4), 0.2, 0.4)), 'step': lambda: mixd(1.0, (sub(0.8, 70, 30), 0, 1), (S.thud(0.4), 0, 0.8), (S.crunch(1), 0.02, 0.3)), 'eclipse': lambda: mixd(3.0, (S.gong(2.8), 0, 0.7), (boom(2.4), 0, 0.8), (monster(1.4), 0.05, 0.35)),
    'grab': lambda: mixd(0.4, (S.bandpass(S.noise(0.1), 900, 0.8) * S.env_exp(int(0.1 * SR), 0.03), 0, 1.4), (S.thud(0.3), 0, 0.8)), 'grind': lambda: grind(0.65), 'riftclaw': lambda: mixd(1.6, *[(slash(), 0.02 * i, 0.8) for i in range(4)], (S.screech(0.7), 0, 0.4), (boom(1.4), 0.05, 0.8)),
    'crack': lambda: mixd(0.6, (S.crunch(2), 0, 1.1), (S.bell(2400, 0.4), 0, 0.12)), 'blink': lambda: mixd(0.5, (reverse(S.whoosh(0.25, 300, 6000)), 0, 0.8), (S.zap(0.24, 4), 0.2, 0.3), (sub(0.3, 120, 50), 0.2, 0.6)), 'stolenice': lambda: mixd(2.0, (S.crunch(6), 0, 1.2), (tone_drop(180, 40, 0.8), 0, 0.5), (S.shimmer(1.2, 1200, 40, 9), 0, 0.4)),
    'lash': lambda: mixd(0.7, *[(swish(0.18, 1200, 6000), 0.035 * i, 0.7) for i in range(4)], (S.highpass(S.noise(0.05), 2500) * S.env_exp(int(0.05 * SR), 0.01), 0.16, 1)), 'sting': lambda: distort(brass((58, 59, 64, 65), 0.9, 3800), 2) * 0.55,
    'timebreak': lambda: mixd(2.0, (S.crunch(6), 0, 1), (S.shimmer(1.8, 2000, 80, 11), 0, 0.9), (S.gong(1.8), 0, 0.5), (boom(1.4), 0, 0.6)), 'charge': lambda: mixd(1.4, (riser(0.65, 5000), 0, 1), (S.magic_sweep(0.7), 0, 0.4)), 'annihilate': lambda: mixd(2.4, (distort(beam(1.0, 52), 3), 0, 1.0), (boom(2.2, 1.3), 0, 1.1), (S.screech(0.6), 0, 0.25)),
    'run': lambda: mixd(1.9, *[(S.thud(0.2), i * 0.055, 0.3 + 0.2 * ((i * 7) % 3 == 0)) for i in range(32)]), 'growl': lambda: mixd(1.0, (S.growl(0.9), 0, 0.9), (monster(0.9), 0, 0.5)), 'dust': lambda: S.bandpass(S.noise(0.12), 2600, 0.8) * S.env_exp(int(0.12 * SR), 0.04) * 0.9,
    'titan': lambda: mixd(1.8, (S.rumble_rise(0.9), 0, 0.7), (boom(1.6), 0, 1.0), (S.crunch(5), 0, 0.8)), 'crush': lambda: mixd(1.2, (S.crunch(5), 0, 1.2), (boom(1.1), 0, 0.9)), 'spark': lambda: mixd(0.8, (S.bell(1975, 0.7), 0, 0.4), (S.zap(0.24, 6), 0, 0.3), (heart(), 0.02, 0.5)),
    'riser': lambda: riser(1.8, 9000) * 0.5, 'riser2': lambda: riser(0.85, 9000) * 0.8, 'roarall': lambda: mixd(1.4, *[(S.roar(1.1) * 1, 0.03 * i, 0.4) for i in range(3)], (choir((52, 59, 64, 71), 1.2, 1.8), 0, 0.6), (boom(1.3), 0, 0.7)),
    'beamall': lambda: mixd(4.6, (beam(4.4, 65), 0, 0.75), (beam(4.4, 98), 0, 0.45), (S.zap(2.0, 3), 0, 0.35), (boom(2.4), 0, 1.0)), 'beammax': lambda: mixd(2.6, (distort(beam(1.85, 82), 3), 0, 0.9), (boom(2.0), 0, 1.0)),
    'megablast': lambda: mixd(6.0, (boom(5.5, 1.8), 0, 1.5), (boom(3.0, 1.0), 0.16, 1.0), (S.roar(3.0), 0.05, 0.8), (crackle(60, 3.4), 0.4, 0.35)), 'rumble': lambda: S.lowpass(S.noise(2.0), 160) * np.linspace(1, 0, int(2.0 * SR)) * 1.6,
    'breath': lambda: mixd(1.2, *[(S.bandpass(S.noise(0.28), 1300, 0.8) * np.hanning(int(0.28 * SR)), i * 0.36, 0.3) for i in range(3)]), 'hope': lambda: S.bell(1568, 0.7) * 0.18, 'hum': lambda: beam(1.05, 140) * 0.3, 'squeeze': lambda: mixd(0.5, (grind(0.28), 0, 0.7), (reverse(S.shimmer(0.28, 2500, 20, 2)), 0, 0.6)),
    'rise': lambda: S.rumble_rise(1.3) * 1.1, 'choir': lambda: S.gong(2.6) * 0.5, 'boomdeep': lambda: boom(3.4, 1.6) * 1.1, 'drain': lambda: mixd(2.8, (reverse(S.whoosh(2.6, 200, 4200, 1.2)), 0, 0.9), (S.shimmer(2.4, 1500, 70, 13), 0, 0.4)),
    'implodebig': lambda: mixd(1.3, (reverse(boom(1.25, 1.2)), 0, 1.0), (riser(1.24, 9000), 0, 0.8)), 'ping': lambda: S.bell(2637, 0.5) * 0.25, 'heart': lambda: heart() * 1.2,
    'armageddon': lambda: mixd(3.0, (boom(2.8, 1.8), 0, 1.5), (distort(beam(1.6, 44), 4), 0, 0.8), (S.screech(0.8), 0, 0.3)), 'ringing': lambda: ring() * 0.12, 'lightoff': lambda: mixd(0.4, (tone_drop(420, 90, 0.3), 0, 0.16), (S.tick(), 0, 0.3)),
    'finale': lambda: mixd(2.6, (S.gong(2.5), 0, 0.6), (boom(2.0), 0, 0.7)), 'titleboom': lambda: boom(3.0, 1.5) * 1.2, 'tenlights': lambda: mixd(1.2, *[(S.bell(1319 * 2 ** ([0, 3, 7, 10, 12, 15, 19, 22, 24, 27][i] / 12), 0.35), 0.075 * i, 0.12) for i in range(10)]),
}
WHO = {'RED': lambda: slash() * 0.5, 'BLUE': lambda: S.crunch(2) * 0.5, 'YELLOW': lambda: S.bell(1800, 0.3) * 0.25, 'PURPLE': lambda: swish(0.2, 300, 1500) * 0.6, 'CYAN': lambda: S.zap(0.22) * 0.6, 'GREEN': lambda: S.splat() * 0.5,
       'WHITE': lambda: S.bell(1480, 0.5) * 0.3, 'VOID': lambda: tone_drop(150, 50, 0.3) * 0.5, 'ORANGE': lambda: S.roar(0.4) * 0.5, 'MAGENTA': lambda: sub(0.35, 130, 45) * 0.6, 'VILLAIN': lambda: tone_drop(120, 36, 0.4) * 0.5}
HITS = {1: lambda: punch(0.8) * 0.5, 2: lambda: punch(1.1) * 0.85, 3: lambda: mixd(1.2, (punch(1.2), 0, 1.0), (S.impact(1.0, 0.8), 0, 0.9)), 4: lambda: mixd(2.2, (punch(1.3), 0, 1.0), (boom(2.1, 1.1), 0, 1.15))}


def sfx_bed():
    out = blank(); cache = {}
    def get(k, f):
        if k not in cache: cache[k] = np.asarray(f(), dtype=np.float32)
        return cache[k]
    miss, late = set(), []
    for e in EV:
        if 'hit' in e:
            S.place(out, get(('h', e['hit']), HITS[e['hit']]), e['t'], [0, 0.55, 0.75, 0.9, 1.0][e['hit']])
            if e.get('who') in WHO: S.place(out, get(('w', e['who']), WHO[e['who']]), e['t'], 0.45 + 0.12 * e['hit'])
        elif e['sfx'] == 'clock': late.append(e)
        elif e['sfx'] in ('silence', 'ringing'):                                             # a silence cuts the tails of everything before it
            i = int(e['t'] * SR); keep, L = (0.0, int(0.14 * SR)) if e['sfx'] == 'silence' else (0.12, int(0.5 * SR))
            out[i:i + L] *= np.linspace(1, keep, L); out[i + L:] *= keep
            if e['sfx'] == 'ringing': S.place(out, get('ringing', R['ringing']), e['t'], e['g'])
        elif e['sfx'] == 'musicstop': continue
        elif e['sfx'] in R: S.place(out, get(e['sfx'], R[e['sfx']]), e['t'], 0.8 * e['g'])
        else: miss.add(e['sfx'])
    for e in late: S.place(out, get(e['sfx'], R[e['sfx']]), e['t'], 0.8 * e['g'])
    if miss: raise SystemExit(f'no recipe for: {sorted(miss)}')
    return out


def stereo(x, size, mix, seed):
    """mono -> stereo: dry in the middle, two different reverb tails left and right."""
    ch = []
    for k in (0, 1):
        S._rng = np.random.default_rng(seed + k); ch.append(S.reverb(x, size, mix)[:N])
    return np.stack(ch, 1)


def build(kind):
    S._rng = np.random.default_rng(7 if kind == 'music' else 11)
    if kind == 'music':
        x = music()
        g = np.ones(N, dtype=np.float32)                                                     # the music makes room for the biggest hits
        for e in EV:
            if e.get('hit') == 4 or e.get('sfx') in ('meteor', 'megablast', 'armageddon', 'boomdeep', 'explodebig'):
                i = int(e['t'] * SR); L = int(0.55 * SR); g[i:i + L] = np.minimum(g[i:i + L], np.linspace(0.35, 1, L)[: max(0, N - i)])
        y = stereo(S.soft_clip(x * g * 0.8, 1.2), 1.4, 0.24, 21)
    else:
        y = stereo(S.soft_clip(sfx_bed() * 0.75, 1.3), 1.1, 0.16, 31)
    y[-int(0.12 * SR):] *= np.linspace(1, 0, int(0.12 * SR))[:, None]
    y = y / np.max(np.abs(y)) * 0.92
    S.write(AUD / ('music.wav' if kind == 'music' else 'sfx_bed.wav'), y)
    return kind


def main():
    with ProcessPoolExecutor(2) as ex: list(ex.map(build, ('music', 'sfx')))
    S.write(AUD / 'silence.wav', blank(TOTAL - 1.5))  # ohm_mix adds a 1.5 s tail -> 150 s total
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{(AUD / "music.wav").relative_to(ROOT)},-4.5\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{(AUD / "sfx_bed.wav").relative_to(ROOT)},-8\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tp', '-4', '--out', str(AUD / 'mix.wav')], check=True, cwd=ROOT)


if __name__ == '__main__':
    main()
