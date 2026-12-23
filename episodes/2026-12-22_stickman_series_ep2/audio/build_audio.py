"""STICKMAN ANIME BATTLE SERIES EP.2: music + SFX, all self-made with ohm_synth.py (numpy only), then the OHM mix.

    node formats/stickman_battle/series/render.mjs episodes/2026-12-22_stickman_series_ep2/episode.html --events episodes/2026-12-22_stickman_series_ep2/audio/events.json
    python3 episodes/2026-12-22_stickman_series_ep2/audio/build_audio.py
    (one scene changed: build_audio.py sfx only=222.4-245   new SFX just there, everything else keeps the sound of the last run)

The instruments, the two motifs (heroes / villain) and the fight sounds are EP.1's (its build_audio.py is loaded as a module), so the series keeps one sound.
New here: the music of this episode, long "beds" (wind, hum, energy) and one recipe for every new event name.
SFX times come from events.json (exported from the scenes), so picture and sound can not drift apart. No narration in this episode.
Outputs: audio/music.wav, audio/sfx_bed.wav, audio/mix.wav (exactly 300 s)
"""
import importlib.util, json, subprocess, sys, wave
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from multiprocessing import get_context
from pathlib import Path
import numpy as np

ROOT, AUD = Path(__file__).resolve().parents[3], Path(__file__).resolve().parent
_sp = importlib.util.spec_from_file_location('ep1_audio', ROOT / 'episodes/2026-12-22_stickman_series_ep1/audio/build_audio.py')
E = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(E)
S, SR, TOTAL = E.S, E.SR, 300.0
N = int(TOTAL * SR)
blank = lambda sec=TOTAL: np.zeros(int(sec * SR), dtype=np.float32)
EV = sorted(json.loads((AUD / 'events.json').read_text())['events'], key=lambda e: (e['t'], e.get('sfx') != 'silence'))
E.TOTAL, E.N, E.blank, E.AUD, E.EV = TOTAL, N, blank, AUD, EV
rg = np.random.default_rng
BLACK = (297.5, 297.95)                                                                      # the cut to black before the last text: no sound at all


class Bus:
    """Stereo buffer. put(): add a sound (pan -1 left .. 1 right). cut(): end everything placed so far at time t."""
    def __init__(s): s.x = np.zeros((2, N), dtype=np.float32)
    def put(s, x, t, g=1.0, pan=0.0):
        a = (pan + 1) * np.pi / 4
        S.place(s.x[0], x, t, g * 1.4142 * np.cos(a)); S.place(s.x[1], x, t, g * 1.4142 * np.sin(a))
    def cut(s, t, L=0.12, keep=0.0):
        i = int(t * SR); n = min(int(L * SR), N - i); s.x[:, i:i + n] *= np.linspace(1, keep, n, dtype=np.float32); s.x[:, i + n:] *= keep


# ================================================================ instruments that EP.1 did not have
@lru_cache(None)
def strings(ch, dur, cut=2200, att=0.5):
    t = S.t_(dur); x = 0
    for i, m in enumerate(ch):
        for d in (-0.005, 0.0, 0.006): x = x + S.saw(S.mtof(m) * (1 + d + 0.0032 * np.sin(2 * np.pi * (5.1 + 0.2 * i) * t + i + 40 * d)), dur)
    return (S.lowpass(x / (3 * len(ch)), cut) * S.adsr(len(t), min(att, dur * 0.8), 0.1, 0.92, min(0.7, dur * 0.35))).astype(np.float32)


@lru_cache(None)
def flute(m, dur):
    t = S.t_(dur); f = S.mtof(m) * (1 + 0.005 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.15) / 0.3, 0, 1))
    x = S.sine(f, dur) + 0.3 * S.sine(f * 2, dur) + 0.09 * S.sine(f * 3, dur) + 0.05 * S.bandpass(S.noise(dur), S.mtof(m) * 2, 3)
    return (x * S.adsr(len(t), 0.05, 0.08, 0.8, min(0.15, dur * 0.4))).astype(np.float32)


@lru_cache(None)
def glass(m, dur=2.8): f = S.mtof(m); return (0.7 * S.bell(f, dur) + 0.35 * S.sine(f * 1.004, dur) * S.env_exp(int(dur * SR), dur / 3)).astype(np.float32)


@lru_cache(None)
def shaky(m, dur, k=1.0):
    """A lead note that cannot hold its pitch: RED's power slipping out of his hands."""
    t = S.t_(dur); w = 1 + k * (0.016 * np.sin(2 * np.pi * 7.1 * t) + 0.011 * np.sin(2 * np.pi * 11.7 * t + m)) * np.clip(t / 0.35, 0, 1) - 0.05 * k * np.clip((t - dur * 0.6) / (dur * 0.4), 0, 1) ** 2
    x = sum(S.saw(S.mtof(m) * (1 + d) * w, dur) for d in (-0.009, 0, 0.008)) / 3
    return (S.lowpass(x, 3400) * S.adsr(len(t), 0.02, 0.1, 0.8, min(0.35, dur * 0.4))).astype(np.float32)


# ================================================================ music
# the heroes' motif (EP.1, 2 bars) and its new 2-bar answer
MEL2 = [(0, 83, 3), (3, 81, 1), (4, 79, 2), (6, 78, 2), (8, 79, 4), (12, 74, 4), (16, 81, 3), (19, 79, 1), (20, 78, 2), (22, 76, 2), (24, 78, 6), (30, 71, 2)]
MEL4 = {q: (m, L) for q, m, L in E.MEL + [(q + 32, m, L) for q, m, L in MEL2]}
VD = dict(E.VILL)


def music():
    B = Bus(); P, cut = B.put, B.cut
    r4 = lambda x: round(x, 4)

    def heroic(t0, t1, bpm, lay='kshbpram', power=1.0, bar0=0, voice=E.lead, vg=1.0, oct_=0, begin=0.0, bus=B):
        """The heroes' theme. lay = who plays: k kick, s snare, h hats, b bass, p pad, r brass, a arpeggio, m melody, o melody one octave up, c choir, t tom fills, v strings."""
        put, dt = bus.put, 60 / bpm / 4
        for i in range(int(round((t1 - t0) / dt))):
            t, s, bar = t0 + i * dt, i % 16, i // 16 + bar0
            if t < begin - 1e-6: continue
            ch, rt = E.HERO[bar % 4]; ch4 = tuple(ch) + (ch[0] + 12,); bl = r4(min(16 * dt, t1 - t + 0.3))
            if 'k' in lay and (s in (0, 8) or (power > 0.9 and s in (6, 11))): put(E.KICK, t, 0.9)
            if 's' in lay and s in (4, 12): put(E.SNARE, t, 0.62); put(E.CLAP, t, 0.2 * power)
            if 'h' in lay:
                put(E.HAT, t, 0.24 if s % 4 == 2 else 0.11, 0.25)
                if s == 14: put(E.OHAT, t, 0.12, 0.25)
            if 'b' in lay and s % 2 == 0: put(E.bass(rt + (12 if s in (6, 14) else 0), r4(2 * dt * 0.92)), t, 0.52)
            if s == 0:
                if 'p' in lay: put(E.pad(ch4, bl, 2100), t, 0.42)
                if 'v' in lay: put(strings(tuple(c + 12 for c in ch), bl, 2600, 0.3), t, 0.24 * power)
                if 'c' in lay: put(E.choir(tuple(c + 12 for c in ch), bl, 1.4), t, 0.3 * power)
            if 'r' in lay and s in (0, 3, 6): put(E.brass(tuple(ch), r4(2.2 * dt), 2800), t, 0.24 * power)
            if 'a' in lay: put(E.pluck(ch4[(s * 3) % 4] + 12, r4(dt * 1.6)), t, 0.14, (-0.55, 0.55)[i % 2])
            if 't' in lay and bar % 4 == 3 and s >= 12: put(S.tom(150 - 16 * (s - 12), 0.25), t, 0.5, (s - 13.5) * 0.35)
            if (bar % 4) * 16 + s in MEL4:
                m, L = MEL4[(bar % 4) * 16 + s]; d = r4(min(L * dt * 1.05, t1 - t))
                if 'm' in lay: put(voice(m - 12 + oct_, d), t, 0.24 * power * vg)
                if 'o' in lay: put(E.lead(m + oct_, d, 7000), t, 0.1)

    def dark(t0, t1, bpm, power=1.0, lay='dbmc'):
        """The villain's theme with drums (d), bass (b), motif (m) and choir (c)."""
        dt = 60 / bpm / 4
        for i in range(int(round((t1 - t0) / dt))):
            t, s, bar = t0 + i * dt, i % 16, i // 16
            if 'd' in lay:
                if s in (0, 3, 8, 10): P(E.KICK, t, 0.95)
                if s in (4, 12): P(E.SNARE, t, 0.6)
                if s % 2 == 0: P(E.HAT, t, 0.13, 0.25)
                if s in (0, 6): P(E.taiko(55), t, 0.5 * power)
            if 'b' in lay: P(E.bass(28 + (1 if s in (6, 7) else 6 if s in (14, 15) else 0) + (12 if s % 4 == 3 else 0), r4(dt * 0.9), 950, 4.0), t, 0.42)
            if 'm' in lay and s in VD: m = VD[s]; P(E.brass((m, m + 12, m + (6 if s == 11 else 7)), r4(dt * 2.4), 1900), t, 0.4 * power)
            if 'c' in lay and s == 0 and bar % 2 == 0: P(E.choir((52, 53 if bar % 4 else 58, 64), r4(min(32 * dt, t1 - t + 0.4))), t, 0.22 * power)

    def vill(t0, dt, g=1.0, cut_=1500, upto=99.0, up=0):                                     # the villain's motif alone, any speed
        for q, m in E.VILL:
            if q * dt < upto: P(E.brass((m + up, m + 12 + up), r4(dt * 2.6), cut_), t0 + q * dt, 0.42 * g)

    def pn(t, m, g, d=2.6, pan=0.0): P(E.piano(m, d), t, g, pan); P(E.piano(m + 12, d), t, g * 0.28, pan)
    def roll(t0, t1, n, x, g0, g1, bend=1.6):                                                # n hits from t0 to t1, faster and louder
        for i in range(n): u = i / (n - 1); P(x, t0 + (t1 - t0) * (1 - (1 - u) ** bend), g0 + (g1 - g0) * u)

    # ---------------------------------------------------------------- 1. after the defeat (0-35)
    P(E.pad((28, 35, 40), 8.6, 520), 0.0, 0.85); P(E.choir((40, 52, 53), 7.8, 0.8), 0.3, 0.42)
    vill(1.2, 0.3, 0.7, 900); vill(6.2, 0.29, 0.85, 1100)
    P(E.pad((28, 29, 35), 8.2, 480), 8.0, 0.85); P(E.choir((52, 53, 58), 7.4, 0.9), 8.4, 0.36); vill(11.5, 0.27, 1.0, 1400)
    for t in (11.53, 12.84, 13.93, 15.02): P(E.taiko(46, 1.2), t, 0.5)
    P(E.pad((28, 34, 41), 4.4, 700), 15.65, 0.8); P(E.choir((52, 58, 64), 3.9, 1.2), 15.7, 0.5); P(E.riser(3.6, 5000), 15.75, 0.34); cut(19.62, 1.1)
    # the piano finds the heroes' motif, falls with RED, starts again and stops on a question
    for t, m, g in ((27.35, 64, 0.26), (28.05, 62, 0.26), (28.7, 59, 0.3), (30.1, 64, 0.26), (30.8, 62, 0.26), (31.5, 59, 0.28), (32.2, 62, 0.28), (32.9, 64, 0.32), (33.65, 67, 0.34), (34.35, 66, 0.3)): pn(t, m, g)
    P(strings((40, 47, 52), 4.4, 800, 2.0), 31.4, 0.24)

    # ---------------------------------------------------------------- 2. the team stands up (35-70): 8 slow bars of 4.375 s
    b_ = 4.375
    for b in range(8):
        t0 = 35 + b * b_; ch, rt = E.HERO[b % 4]; c4 = ch + [ch[0] + 12]; g = (0.15, 0.17, 0.19, 0.2, 0.12, 0.12, 0.2, 0.24)[b]
        P(E.piano(rt, 4.2), t0, 0.26)
        for i, j in enumerate((0, 1, 2, 3, 2, 1, 2, 1)):
            if b in (4, 5) and i % 2: continue                                               # they doubt themselves: fewer notes
            P(E.piano(c4[j], 1.8), t0 + i * b_ / 8, g, -0.2)
        P(strings((rt, *ch), b_ + 0.5, (700, 900, 1200, 1300, 900, 900, 1500, 2300)[b], 1.2), t0, (0.12, 0.16, 0.26, 0.3, 0.26, 0.26, 0.34, 0.46)[b])
    for q, m, L in E.MEL: pn(35 + q * b_ / 16, m, 0.2, 2.4, 0.15)
    for q, m, L in MEL2: t = 35 + 2 * b_ + q * b_ / 16; P(strings((m - 12,), r4(L * b_ / 16 + 0.3), 2600, 0.15), t, 0.2, 0.2); P(E.piano(m, 2.2), t, 0.13, 0.15)
    for t, m, L in ((52.6, 71, 2.0), (54.75, 69, 2.0), (56.95, 67, 2.0), (59.1, 64, 2.3)): P(strings((m, m - 12), r4(L + 0.3), 1800, 0.4), t, 0.2)
    for t, m, g in ((63.55, 67, 0.36), (65.16, 71, 0.4), (65.66, 74, 0.45), (66.16, 76, 0.5), (66.66, 78, 0.56)): P(E.taiko(56, 1.2), t, g); P(strings((m, m - 12), 1.5, 2600, 0.12), t, 0.22)
    P(E.choir((62, 66, 69, 74), 2.9, 1.2), 67.05, 0.42); P(E.brass((50, 57, 62, 66), 1.9, 2200), 67.05, 0.34); P(strings((62, 69, 74, 78, 81), 2.9, 3200, 0.2), 67.05, 0.5); P(E.taiko(48, 1.3), 67.05, 0.8); P(E.crash(), 67.05, 0.28)

    # ---------------------------------------------------------------- 3. the strange energy (70-110): low drone, glass bells, no beat until he touches it
    P(E.pad((28, 35), 17.3, 300), 69.7, 0.8); P(strings((40, 41), 8.4, 520, 3.2), 78.4, 0.3)
    for i, (t, m) in enumerate(((71.6, 88), (73.2, 83), (74.6, 82), (76.3, 76), (77.6, 89), (78.5, 83), (79.7, 88), (80.3, 82), (80.9, 83), (82.0, 89), (82.6, 94), (84.4, 88), (85.35, 89))): P(glass(m), t, 0.15, (-0.6, 0.5, -0.3, 0.6)[i % 4])
    P(strings((52, 53, 58, 59), 4.35, 1500, 3.6), 82.6, 0.5); P(E.riser(4.3, 3000), 82.62, 0.24); cut(86.93, 0.05)
    P(E.crash(), 87.2, 0.3); P(E.pad((28, 34, 40), 1.6, 700), 87.2, 0.7); dark(88.6, 95.0, 120, 0.8, 'b'); P(E.crash(), 92.05, 0.5)
    for i in range(13): P(E.taiko(50 if i % 4 else 44, 1.1), 88.6 + i * 0.5, 0.36 + 0.025 * i)
    for t, m, d in ((88.7, 76, 0.75), (89.5, 74, 0.45), (90.0, 71, 1.2), (92.05, 76, 0.6), (92.7, 79, 0.6), (93.35, 82, 1.5)): P(shaky(m - 12, d, 0.7), t, 0.2); P(strings((m,), d, 2600, 0.08), t, 0.14)   # his motif bends into the villain's note (Bb)
    dark(95.0, 99.4, 120, 0.9, 'bm'); roll(95.0, 99.3, 15, E.taiko(52, 0.8), 0.35, 0.7, 1.15); P(strings((64, 65, 70), 4.3, 2400, 2.4), 95.0, 0.3)
    cut(99.42, 0.1); P(E.pad((28, 34, 40), 2.3, 520), 99.45, 0.7); P(E.riser(1.5, 2500)[::-1].copy(), 99.9, 0.25); cut(101.6, 0.2)
    P(E.pad((40, 47, 54), 5.2, 700), 102.4, 0.34)
    for t, m in ((102.9, 83), (103.6, 78), (104.2, 76)): P(glass(m), t, 0.14, 0.4)
    P(strings((48, 55, 60, 64), 2.1, 1500, 0.9), 104.2, 0.32); P(strings((50, 57, 62, 66), 2.0, 2000, 0.5), 106.1, 0.4); [pn(t, m, 0.26) for t, m in ((104.4, 64), (105.15, 62), (105.9, 59), (106.5, 62), (107.1, 64))]
    P(E.riser(2.2, 8000), 107.78, 0.42); roll(108.4, 109.94, 11, E.SNARE, 0.1, 0.45, 1.2); P(strings((50, 57, 62, 66, 69), 2.2, 2600, 1.8), 107.9, 0.36)

    # ---------------------------------------------------------------- 4. training (110-155), 128 BPM: every new place adds players
    P(E.crash(), 110.0, 0.36); heroic(110.0, 121.25, 128, 'khbpa', 0.75); heroic(113.75, 121.25, 128, 'm', 0.75, bar0=2, voice=flute, vg=1.25, oct_=12)
    P(E.crash(), 121.25, 0.42); heroic(121.25, 132.5, 128, 'kshbpramtv', 1.0, bar0=2); P(E.riser(0.62, 8000), 131.86, 0.35)
    heroic(132.5, 133.72, 128, 'khba', 1.0)
    x = E.lead(64, 0.6) * 0.5 + E.brass((52, 55, 59), 0.6) * 0.5                             # time slows down: the band sinks like a slowed tape
    cut(133.72, 0.06); P(np.interp(np.cumsum(np.linspace(1, 0.12, len(x) * 2)), np.arange(len(x)), x).astype(np.float32), 133.72, 0.42); P(E.pad((52, 59, 64), 1.75, 1000), 133.85, 0.36)
    for t, m in ((134.02, 83), (134.5, 78), (134.96, 76)): P(glass(m, 1.6), t, 0.12, 0.3)
    P(E.crash(), 135.41, 0.3); heroic(132.5, 139.3, 128, 'kshbpram', 1.05, begin=135.4)
    cut(139.3, 0.2); P(E.pad((28, 29, 40), 4.3, 520), 139.4, 0.72); cut(140.28, 0.3, 0.45); P(strings((52, 53), 3.2, 900, 1.4), 140.5, 0.3); pn(141.0, 71, 0.16); pn(141.9, 70, 0.16)
    P(E.riser(1.25, 9000), 142.48, 0.42)
    P(E.crash(), 143.75, 0.5); heroic(143.75, 153.125, 128, 'kshbpramoctv', 1.25)
    P(E.crash(), 153.125, 0.5); P(E.choir((52, 59, 64, 71), 1.5, 1.5), 153.125, 0.55); P(E.brass((40, 52, 59, 64), 1.2, 3000), 153.125, 0.5); P(strings((64, 71, 76, 83), 1.5, 3400, 0.1), 153.125, 0.4); P(E.taiko(46, 1.3), 153.125, 0.8); cut(154.08, 0.85)

    # ---------------------------------------------------------------- 5. the first awakening (155-200)
    P(E.pad((28, 35), 11.0, 380), 154.9, 0.62)
    for i in range(39):                                                                      # a nagging eighth-note line made of the villain's notes, closer and closer
        t = 156.0 + i * 0.25; k = i / 39; P(E.bass((40, 40, 41, 40, 40, 46, 45, 40)[i % 8], 0.2, round(420 + 900 * k), 2.6), t, 0.12 + 0.24 * k)
        if i % 4 == 0: P(E.taiko(50, 1.0), t, 0.2 + 0.4 * k)
        if i > 22 and i % 2 == 0: P(E.taiko(78, 0.5), t, 0.16 + 0.24 * k)
    P(strings((52, 53, 59), 3.35, 2200, 2.9), 162.55, 0.46); P(E.riser(3.2, 6500), 162.7, 0.34); cut(165.92, 0.05)
    P(E.pad((28, 29), 3.2, 360), 166.6, 0.7); cut(169.8, 0.4); pn(171.1, 59, 0.18, 3.0); pn(172.0, 58, 0.14, 2.4); cut(173.2, 0.3)
    for t, m, g in ((176.05, 64, 0.2), (176.75, 62, 0.21), (177.45, 59, 0.24), (178.05, 62, 0.26), (178.5, 64, 0.28), (178.95, 67, 0.32), (179.4, 66, 0.34), (179.85, 62, 0.36), (180.3, 64, 0.4), (180.62, 67, 0.44), (180.94, 71, 0.48), (181.25, 74, 0.52)): pn(t, m, g, 1.8)
    P(strings((40, 47, 52), 5.5, 1500, 4.6), 176.0, 0.42); P(E.choir((52, 59, 64, 67), 2.85, 1.3), 178.75, 0.42); P(strings((64, 71, 76), 2.8, 3200, 2.5), 178.8, 0.34)
    roll(178.8, 181.5, 22, E.taiko(58, 0.7), 0.2, 0.5, 1.7); P(E.riser(2.75, 10000), 178.82, 0.32); cut(181.56, 0.03)
    # 182.02 AWAKENING: the whole band, half-time, 100 BPM (one bar = 2.4 s)
    P(E.crash(), 182.02, 0.7); P(E.choir((52, 59, 64, 71, 76), 2.8, 1.6), 182.02, 0.75); P(E.brass((28, 40, 52, 59, 64), 2.4, 2600), 182.02, 0.55); P(E.taiko(42, 1.6), 182.02, 1.0)
    for i in range(80):
        t, s, bar = 182.4 + i * 0.15, i % 16, i // 16; ch, rt = E.HERO[bar % 4]
        if t > 194.15: break
        soft = 1.0 if t < 189.7 else 0.7
        if s in (0, 6, 10): P(E.KICK, t, 0.95 * soft)
        if s == 8: P(E.SNARE, t, 0.8 * soft); P(E.CLAP, t, 0.35 * soft); P(E.taiko(48, 1.1), t, 0.6 * soft)
        if s in (0, 3, 11, 14): P(E.taiko(58, 0.8), t, 0.4 * soft)
        if s % 2 == 0: P(E.HAT, t, 0.14, 0.25); P(E.bass(rt, 0.27, 700, 2.4), t, 0.46 * soft)
        P(E.pluck((ch + [ch[0] + 12])[(s * 3) % 4] + 24, 0.24, 4200), t, 0.1, (-0.6, 0.6)[i % 2])
        if s == 0: P(E.crash(), t, 0.42 * soft); P(strings((rt, *ch, ch[0] + 12), 2.6, 2800, 0.12), t, 0.5 * soft); P(E.choir(tuple(c + 12 for c in ch), 2.5, 1.5), t, 0.42 * soft); P(E.brass((rt, *ch), 1.1, 2400), t, 0.3 * soft)
        if i in MEL4 and t < 192.0: m, L = MEL4[i]; d = r4(L * 0.158); P(E.lead(m - 12, d), t, 0.3 * soft); P(E.brass((m - 12,), d, 3200), t, 0.24 * soft); P(E.lead(m, d, 7000), t, 0.1 * soft)
    # 194.2: he can not hold it. The motif goes sour (Bb instead of B) and the power goes out
    cut(194.2, 0.5, 0.0); P(E.pad((40, 46, 53), 5.3, 700), 194.2, 0.55); P(strings((52, 58), 5.0, 1300, 1.5), 194.3, 0.26)
    for t, m, d in ((194.5, 76, 1.0), (195.5, 74, 0.6), (196.1, 70, 1.3), (197.4, 74, 0.7), (198.1, 70, 1.4)): P(shaky(m - 12, d, 1.5), t, 0.24)
    for i in range(19): P(E.taiko(64, 0.5), 194.5 + i * 0.25 + (0.05 if i % 3 == 1 else 0), 0.12 + 0.01 * i)
    cut(199.3, 0.4)

    # ---------------------------------------------------------------- 6. testing the new power (200-250): 150 BPM, one bar = 1.6 s, every blow is on the beat
    P(E.crash(), 200.0, 0.45); heroic(200.0, 209.6, 150, 'kshbpramt', 1.1); P(E.riser(0.8, 9000), 209.6, 0.5); roll(209.6, 210.34, 8, E.SNARE, 0.2, 0.5, 1.0)
    P(E.crash(), 210.4, 0.6); heroic(210.4, 220.0, 150, 'kshbpramoctv', 1.35)
    cut(220.0, 0.05); P(E.pad((28, 29, 34), 2.9, 420), 220.4, 0.8); [P(E.heart(), t, 0.6) for t in (221.2, 221.9)]
    vill(222.4, 0.15, 0.9, 1100); P(strings((52, 53, 58), 2.6, 1600, 2.2), 222.4, 0.4); P(E.riser(1.0, 5000), 223.8, 0.35)          # the villain's theme breaks into the fight
    dark(224.8, 229.4, 150, 1.3); P(strings((71, 72, 77), 4.5, 3600, 2.0), 224.8, 0.2); cut(229.4, 0.12, 0.0)
    P(E.pad((28, 29), 1.9, 400), 229.4, 0.8); P(strings((76, 77, 82), 1.8, 2600, 0.6), 229.4, 0.2); P(E.riser(0.75, 6000), 230.45, 0.4)
    # 231.2: ten powers, one theme. 120 BPM; a new group joins on every bar
    for i in range(81):
        t, s, bar = 231.2 + i * 0.125, i % 16, i // 16; ch, rt = E.HERO[bar % 4]; ch4 = ch + [ch[0] + 12]
        if t > 241.25: break
        P(strings((ch4[(0, 1, 2, 3, 2, 1, 2, 3)[s % 8]] + 12,), 0.16, 3200, 0.02), t, 0.13 + 0.03 * bar, (-0.4, 0.4)[i % 2])                         # running strings
        if s % 4 == 0: P(E.taiko(54 if s else 46, 0.9), t, 0.34 + 0.09 * bar)
        if bar >= 1 and s in (0, 8): P(E.KICK, t, 0.85)
        if bar >= 2 and s == 8: P(E.SNARE, t, 0.62)
        if bar >= 1 and s % 2 == 0: P(E.bass(rt, 0.23), t, 0.4 + 0.03 * bar)
        if s == 0: P(E.pad(tuple(ch4), 2.0, 1700 + 250 * bar), t, 0.36); P(E.brass((rt, *ch), 0.8, 2000 + 250 * bar), t, 0.24 + 0.05 * bar); P(E.crash(), t, 0.16 + 0.07 * bar)
        if s == 0 and bar >= 2: P(E.choir(tuple(c + 12 for c in ch), 2.1, 1.4), t, 0.26 + 0.08 * bar)
        if i in MEL4: m, L = MEL4[i]; d = r4(L * 0.13); P(E.brass((m - 12,), d, 2400 + 300 * bar), t, 0.26 + 0.03 * bar); bar >= 1 and P(E.lead(m - 12, d), t, 0.14 + 0.04 * bar)
    for i, m in enumerate((76, 79, 83, 88)): P(E.lead(m - 12, 0.5), 239.3 + i * 0.5, 0.26); P(E.lead(m, 0.5, 7000), 239.3 + i * 0.5, 0.1)
    roll(239.6, 241.26, 16, E.SNARE, 0.2, 0.62, 1.3); cut(241.32, 0.04)
    P(strings((40, 47, 52), 3.2, 700, 1.4), 241.8, 0.26)
    for t, m, g in ((243.95, 64, 0.26), (244.6, 62, 0.24), (245.1, 59, 0.26), (245.75, 62, 0.26), (246.4, 64, 0.28), (247.2, 67, 0.3), (248.0, 66, 0.26), (248.7, 59, 0.22)): pn(t, m, g)
    P(strings((48, 55, 60, 64), 2.7, 1400, 0.9), 244.0, 0.32); P(strings((45, 52, 57, 60), 2.9, 1200, 0.7), 246.5, 0.3); P(E.pad((28, 29), 2.2, 320), 248.9, 0.62)

    # ---------------------------------------------------------------- 7. the villain watches (250-268.75): 80 BPM, his clock ticks on every beat
    P(E.pad((28, 35), 11.4, 330), 250.0, 0.85); P(E.choir((40, 47), 11.0, 0.6), 250.3, 0.34)
    for k, (t, g) in enumerate(((250.75, 0.75), (253.75, 0.85), (256.75, 1.0), (259.75, 1.1))):
        vill(t, 0.1875, g, 850 + 130 * k, upto=1.45 if k == 3 else 99); P(E.taiko(44, 1.5), t, 0.5 + 0.07 * k); P(E.taiko(52, 0.9), t + 1.5, 0.26 + 0.05 * k) if k < 3 else None
        if k: P(E.choir((52, 53, 58), 3.0 if k < 3 else 1.5, 0.9), t, 0.24 + 0.05 * k)
    cut(261.25, 0.05); P(strings((88, 89), 3.6, 6000, 2.2), 261.5, 0.05); P(E.pad((28,), 3.7, 200), 261.4, 0.5); P(E.riser(2.0, 4200), 263.08, 0.3); cut(265.08, 0.03)
    P(E.crash(), 265.1, 0.6); vill(265.1, 0.175, 1.5, 2600); P(E.choir((40, 52, 59, 64), 2.9, 1.5), 265.1, 0.75); P(E.pad((28, 40), 2.9, 620), 265.1, 0.8)
    for t, g in ((265.1, 1.0), (265.8, 0.6), (266.15, 0.6), (266.5, 0.9), (267.2, 0.6), (267.55, 0.7)): P(E.taiko(44, 1.3), t, g)
    P(E.riser(0.86, 10000), 267.88, 0.6); cut(268.72, 0.03)
    # 268.75-280 the new training ground: 128 BPM, six bars
    P(E.crash(), 268.75, 0.5); heroic(268.75, 272.5, 128, 'khbpamv', 1.0); roll(271.6, 272.46, 8, E.SNARE, 0.12, 0.45, 1.0)
    P(E.crash(), 272.5, 0.6); heroic(272.5, 276.25, 128, 'kshbpramoctv', 1.3, bar0=2); P(E.crash(), 276.25, 0.6); heroic(276.25, 280.0, 128, 'kshbpramoctv', 1.4)
    # their theme goes on for a moment, small and thin, out of the villain's screen
    T = Bus(); heroic(280.0, 283.75, 128, 'kshpram', 1.0, bar0=2, bus=T); i0, i1 = int(279.6 * SR), int(284.2 * SR); y = S.bandpass(T.x.mean(0)[i0:i1], 1500, 1.3); y *= np.interp(np.arange(len(y)) / SR + 279.6, (280, 281.2, 283.9), (1, 0.55, 0))
    P(y.astype(np.float32), 279.6, 0.34, 0.12)

    # ---------------------------------------------------------------- 8. the next invasion (280-300): 96 BPM, one bar = 2.5 s
    q = 0.15625
    P(E.pad((28, 35, 40), 5.3, 440), 280.0, 0.9); P(E.choir((40, 47, 52), 5.1, 0.7), 280.2, 0.4); vill(280.0, q, 0.75, 850); vill(282.5, q, 1.0, 1200)
    for t, g in ((280.0, 0.6), (282.5, 0.6), (283.75, 0.5), (285.0, 0.75), (286.25, 0.65), (286.875, 0.6)): P(E.taiko(44, 1.4), t, g)
    P(E.pad((28, 34, 40), 2.6, 600), 285.0, 0.85); P(E.choir((52, 53, 58), 2.6, 1.2), 285.0, 0.5); vill(285.0, q, 1.2, 1700); P(E.riser(2.4, 7000), 285.08, 0.34)
    for i in range(48): m = (52, 52, 53, 52, 58, 57, 52, 53)[i % 8]; P(strings((m, m - 12), 0.15, 2400, 0.015), 282.5 + i * q, 0.1 + 0.006 * i, (-0.35, 0.35)[i % 2])
    # each enemy aura = one brass blow, climbing
    for k, (t, ch) in enumerate(((287.5, (28, 40, 47)), (287.8125, (29, 41, 48)), (288.125, (31, 43, 50)), (288.4375, (32, 44, 51)), (288.75, (34, 46, 53)), (289.375, (28, 40, 52, 58, 64)))): P(E.brass(ch, 0.95 if k == 5 else 0.42, 1700 + 280 * k), t, 0.5 + 0.05 * k); P(E.taiko(50 - 2 * k, 1.2), t, 0.6 + 0.07 * k)
    P(E.choir((40, 52, 58, 64), 1.7, 1.5), 288.75, 0.55); P(E.pad((28, 34), 2.6, 500), 287.5, 0.7); P(E.crash(), 289.375, 0.4)
    # the first enemy: three steps, three blows
    cut(290.0, 0.35, 0.2); P(E.pad((28, 29, 34), 4.7, 420), 290.0, 0.85); P(E.choir((40, 46, 52), 4.5, 1.0), 290.3, 0.4); P(strings((64, 65, 70), 4.4, 2800, 3.6), 290.0, 0.26)
    for i in range(28): P(E.bass(28 if i % 8 < 6 else 29, 0.14, 380 + 22 * i, 3.0), 290.0 + i * q, 0.2 + 0.008 * i)
    for k, t in enumerate((291.25, 292.5, 293.75)): P(E.taiko(40, 1.7), t, 0.9 + 0.08 * k); P(E.brass((28, 34, 40), 0.9, 1200 + 420 * k), t, 0.52 + 0.08 * k)
    cut(294.375, 0.05); P(E.taiko(38, 1.8), 294.375, 1.1); P(E.pad((28, 29), 1.25, 320), 294.4, 0.7); P(strings((76, 77, 82), 0.66, 4200, 0.55), 294.96, 0.22); P(E.riser(0.62, 9000), 295.0, 0.6)
    # the red explosion, then the villain does not even turn around
    cut(295.61, 0.01); P(E.crash(), 295.625, 0.8); P(E.choir((40, 52, 58, 64, 70), 1.9, 1.7), 295.625, 0.9); P(E.brass((28, 40, 46, 52), 1.8, 2900), 295.625, 0.75); P(E.taiko(38, 1.8), 295.625, 1.1)
    vill(296.25, 0.125, 1.1, 2400, upto=1.24); [P(E.taiko(44, 1.2), t, g) for t, g in ((296.25, 0.8), (296.875, 0.7), (297.1875, 0.8))]; P(E.pad((28, 35, 40), 1.4, 700), 296.25, 0.7)
    cut(297.5, 0.015); P(E.brass((28, 40, 46), 2.0, 1600), 297.96, 0.95); P(E.pad((28, 29, 40), 2.1, 520), 297.9, 0.9); P(E.choir((40, 46, 52, 58), 2.0, 1.2), 297.96, 0.55); P(E.taiko(36, 1.9), 297.96, 1.1)
    return B


# music level over time: quiet scenes stay quiet, but not so quiet that a phone speaker loses them
AUTO = [(0, 1.1), (19, 1.1), (27, 1.35), (52, 1.3), (53, 1.6), (62, 1.6), (63.5, 1.25), (70, 1.2), (86, 1.1), (88, 1), (102, 1.3), (107, 1.2), (110, 1), (140.2, 1), (140.6, 1.35), (142.5, 1.1), (143.75, 1), (155, 1.15), (163, 1), (170, 1.4), (176, 1.3), (179, 1.05), (181.6, 0.85), (182, 1.1), (241.3, 1), (241.8, 1.5), (249, 1.45), (250, 1), (261, 1), (261.5, 1.35), (264.5, 1.2), (265, 1), (300, 1)]
# sounds from EP.1 that are too strong for the quiet scenes of this episode
TRIM = {'heart': 0.62}
# the biggest sounds push the music down for a moment
DUCK = {'meteor': 0.35, 'megablast': 0.35, 'armageddon': 0.35, 'boomdeep': 0.5, 'explodebig': 0.4, 'awakening2': 0.55, 'surgebig': 0.6, 'shockpunch': 0.5, 'allaura': 0.6, 'teamhit': 0.65, 'villaura': 0.55, 'swordplant': 0.45, 'redexplosion': 0.5, 'finalboom': 0.6, 'heavystep': 0.6, 'groundsplit': 0.55}


# ================================================================ SFX: building blocks
mixd, boom, sub, punch, swish, beam, monster, crackle, reverse, drop = E.mixd, E.boom, E.sub, E.punch, E.swish, E.beam, E.monster, E.crackle, E.reverse, E.tone_drop
nz = lambda x, p=1.0: S.norm(np.asarray(x, dtype=np.float32), p)
env = lambda d, tau: S.env_exp(int(d * SR), tau)
hump = lambda d, p=1.0: np.sin(np.pi * np.linspace(0, 1, int(d * SR))) ** p
ramp = lambda d, p=1.5: np.linspace(0, 1, int(d * SR)) ** p
burst = lambda d, f, q=0.9, tau=None: S.bandpass(S.noise(d), f, q) * env(d, tau or d / 4)   # short dry noise: grip, cloth, grit
swell = lambda d, f0, f1, p=2.0: nz(S.sweep_filter(S.noise(d), lambda u: f0 * (f1 / f0) ** (u / d), 1.2) * ramp(d, p))         # grows and stops dead
slide = lambda d, f0, f1: nz(S.sweep_filter(S.noise(d), lambda u: f0 * (f1 / f0) ** (u / d), 0.9) * np.linspace(1, 0, int(d * SR)) ** 1.2 * (0.8 + 0.2 * np.sin(2 * np.pi * 27 * S.t_(d))))
tone = lambda m, d, cut=1500, att=0.05: nz(S.lowpass(S.saw(S.mtof(m) * 0.997, d) + S.saw(S.mtof(m) * 1.003, d), cut) * S.adsr(int(d * SR), att, 0.2, 0.7, d * 0.6))


def wind(d, lo, hi, seed=1, q=1.1, whistle=0.0):
    """Moving air: filtered noise whose pitch and strength wander."""
    p = rg(seed).uniform(0, 6.28, 3); w = lambda u: 0.5 + 0.28 * np.sin(0.9 * u + p[0]) + 0.16 * np.sin(2.1 * u + p[1]) + 0.06 * np.sin(5.3 * u + p[2])
    x = nz(S.sweep_filter(S.noise(d), lambda u: lo * (hi / lo) ** w(u), q) * (0.3 + 0.7 * w(S.t_(d) + 0.6)))
    if whistle: x = x + whistle * nz(S.sweep_filter(S.noise(d), lambda u: 2.6 * lo * (hi / lo) ** w(u + 0.4), 16) * w(S.t_(d) + 0.2))
    return S.fade(nz(x), min(0.8, d * 0.2), min(1.4, d * 0.3))


def energy(d, seed=1, f=62, grit=0.4, up=0.0):
    """Unstable power: two buzzing notes that wobble, plus sparks. up = octaves it climbs."""
    t = S.t_(d); w = (1 + 0.05 * np.sin(2 * np.pi * 6.7 * t + seed) + 0.03 * np.sin(2 * np.pi * 15.1 * t)) * 2 ** (up * t / d)
    x = nz(S.lowpass(S.saw(f * w, d) + 0.6 * S.saw(f * 1.502 * w, d) + 0.9 * S.bandpass(S.noise(d), 1500, 0.8), 2600)) * (0.72 + 0.28 * np.sin(2 * np.pi * 5.1 * t + 1.8 * np.sin(1.3 * t + seed)))
    return S.fade(nz(x + grit * crackle(int(16 * d), d)), 0.05, min(0.35, d * 0.3))


def debris(n, d, seed=1, big=1.0):
    r = rg(seed); x = blank(d)
    for _ in range(n):
        L = r.uniform(0.05, 0.18) * (0.7 + 0.3 * big); f = r.uniform(160, 800) / big
        S.place(x, burst(L, f * 2.4, 0.8) + 0.8 * S.sine(S.glide(f, f * 0.5, L), L) * env(L, L / 5), r.beta(1.3, 2.2) * (d - L), r.uniform(0.25, 1))
    return nz(x)


def metal(f, d, seed=1, hard=1.0):
    r = rg(seed); x = sum(S.sine(f * k * r.uniform(0.995, 1.005), d) * env(d, d / (2.2 + 0.9 * i)) / (1 + 0.5 * i) for i, k in enumerate((1, 1.47, 2.09, 2.56, 3.33, 4.17, 5.43, 6.79)))
    return nz(S.place(x.astype(np.float32), S.highpass(S.noise(0.03), 2500) * env(0.03, 0.006), 0, 1.2 * hard))


def creak(d, f, seed=1): t = S.t_(d); return nz(S.bandpass(S.saw(f * (1 + 0.25 * np.sin(2 * np.pi * 1.3 * t + seed) + 0.1 * np.sin(2 * np.pi * 7.1 * t)), d), 760, 0.9) * (0.4 + 0.6 * (np.sin(2 * np.pi * 11 * t + seed) > -0.2)) * hump(d, 0.6))
def bubbles(n, d, seed=1): r = rg(seed); x = blank(d); [S.place(x, S.sine(S.glide(f, f * 1.9, L), L) * env(L, L / 3), r.uniform(0, d - 0.1), r.uniform(0.3, 1)) for f, L in ((r.uniform(260, 1100), r.uniform(0.04, 0.09)) for _ in range(n))]; return nz(x)
def shards(n, d, seed=1, f=2200): r = rg(seed); x = blank(d); [S.place(x, S.bell(r.uniform(f, 2.4 * f), r.uniform(0.15, 0.5)), r.beta(1, 2.6) * (d - 0.15), r.uniform(0.2, 1)) for _ in range(n)]; S.place(x, S.highpass(S.noise(0.12), 3500) * env(0.12, 0.03), 0, 2); return nz(x)
def feet(n, d, seed=1): r = rg(seed); x = blank(d); [S.place(x, mixd(0.2, (S.thud(0.18), 0, 0.8), (burst(0.08, r.uniform(1400, 2600), 0.7, 0.02), 0, 0.6)), max(0, i * (d - 0.2) / n + r.uniform(-0.02, 0.02)), r.uniform(0.35, 1)) for i in range(n)]; return nz(x)


def chirps(n, d, seed=1):
    r = rg(seed); x = blank(d)
    for _ in range(n):
        t, f, g = r.uniform(0, d - 0.6), r.uniform(2700, 4600), r.uniform(0.2, 1)
        for k in range(r.integers(2, 5)): L = r.uniform(0.05, 0.1); S.place(x, S.sine(S.glide(f, f * r.uniform(0.75, 1.3), L), L) * np.hanning(int(L * SR)), t + k * 0.11, g)
    return nz(x)


def flap(v, d=1.3):
    r = rg(40 + v); x = blank(d); t = 0.02
    while t < d - 0.15: S.place(x, burst(0.11, r.uniform(450, 1100), 0.8, 0.03), t, r.uniform(0.4, 1) * np.sin(np.pi * t / d)); t += r.uniform(0.07, 0.15)
    return nz(x)


def glitch(v):
    """The black streaks: a torn piece of low buzz and noise."""
    r = rg(100 + v); d = r.uniform(0.14, 0.24); x = blank(d); s = 0.0
    while s < d: L = r.uniform(0.012, 0.04); S.place(x, S.square(r.uniform(45, 420), L), s, r.uniform(0.3, 1)); s += L * r.uniform(1, 1.7)
    return S.fade(nz(0.7 * E.distort(S.lowpass(x, 2400), 3) + S.bandpass(S.noise(d), r.uniform(900, 3200), 1.2) * env(d, 0.05) + 0.6 * S.sine(S.glide(140, 45, d), d)), 0.001, 0.02)


# every hero has one note: when the team wakes up (scene 2) the notes follow the chords of the piano
TEN = ('RED', 'BLUE', 'YELLOW', 'PURPLE', 'CYAN', 'GREEN', 'WHITE', 'VOID', 'ORANGE', 'MAGENTA')
NOTE = dict(BLUE=64, GREEN=67, MAGENTA=59, WHITE=74, ORANGE=69, PURPLE=62, VOID=50, CYAN=78, YELLOW=76, RED=66)
def wake(c): return mixd(1.7, (tone(NOTE[c], 1.6), 0, 0.5), (S.bell(S.mtof(NOTE[c] + 12), 1.4), 0.02, 0.22), (S.whoosh(0.5, 250, 2600), 0, 0.35), (nz(E.WHO[c]()), 0, 0.5), (S.thud(0.35), 0, 0.4))
def aura(*parts): return mixd(2.4, (boom(1.6, 0.8), 0, 0.9), *parts)


# ================================================================ SFX: long sounds (level, length of each use in seconds, recipe)
BED = {
    'windred': (0.34, (19.8, 2.6, 2.8, 2.0), lambda d, k: wind(d, 170, 900, 3 + k, 1.0, 0.12)), 'windcold': (0.46, (11.6, 3.6, 3.0, 2.8), lambda d, k: wind(d, 330, 1300, 12 + k, 1.2, 0.3)),
    'windwarm': (0.13, (19.9, 14.6, 5.2), lambda d, k: wind(d, 240, 800, 21 + k, 0.8)), 'windnight': (0.15, (17.0, 11.0), lambda d, k: wind(d, 220, 1000, 27 + k, 1.2, 0.25)),
    'windsnow': (0.34, (10.9,), lambda d, k: wind(d, 420, 1700, 31, 1.2, 0.35)), 'windhigh': (0.3, (11.3,), lambda d, k: wind(d, 380, 1500, 33, 1.0, 0.2)), 'bannerwind': (0.24, (3.5,), lambda d, k: mixd(d, (wind(d, 300, 1300, 35), 0, 0.7), *[(flap(i, 1.2), 0.5 * i, 0.5) for i in range(6)])),
    'forest': (0.2, (11.5,), lambda d, k: S.fade(mixd(d, (wind(d, 900, 2600, 37, 0.8), 0, 0.5), (chirps(int(d * 1.7), d, 5), 0, 0.6), (wind(d, 180, 420, 38), 0, 0.4)), 0.4, 0.8)),
    'fieldhum': (0.2, (11.0, 10.9), lambda d, k: S.fade(sum(a * S.sine(f, d) for f, a in ((55, 1), (55.7, 0.7), (110.4, 0.5), (165.3, 0.25), (881, 0.05), (1323, 0.03))), 0.6, 0.8)),
    'surgeloop': (0.42, (6.5, 4.6, 2.8, 4.9, 2.3, 4.5, 2.1, 1.35), lambda d, k: energy(d, 40 + k, (62, 58, 66, 73, 60, 52, 50, 70)[k], 0.45)), 'auraloop': (0.32, (2.9, 3.4), lambda d, k: mixd(d, (energy(d, 50 + k, 82, 0.2), 0, 0.7), (S.shimmer(d, 2200, int(30 * d), 43), 0, 0.3), (tone(64, d, 1800, 0.3), 0, 0.4))),
    'avalanche': (1.0, (2.3,), lambda d, k: mixd(d, (S.lowpass(S.noise(d), 260) * np.interp(S.t_(d), (0, 1.5, 1.62, d), (0.15, 1, 0.45, 0)), 0, 2.2), (S.bandpass(S.noise(d), 1100, 0.7) * np.interp(S.t_(d), (0, 1.5, 1.6, d), (0.05, 1, 0.1, 0)), 0, 0.8), (debris(30, 1.6, 41, 1.6), 0, 0.5))),
    'riserlong': (0.34, (5.16,), lambda d, k: E.riser(d, 9000)), 'awakenrise': (0.6, (2.76,), lambda d, k: mixd(d, (energy(d, 55, 58, 0.4, 1.6) * ramp(d, 1.2), 0, 0.9), (S.rumble_rise(d), 0, 0.5), (debris(20, d, 14), 0, 0.3))),
    'stormrise': (0.55, (7.9,), lambda d, k: mixd(d, (wind(d, 220, 1500, 44, 0.9, 0.25) * np.interp(S.t_(d), (0, 4, d), (0.3, 1, 0.8)), 0, 1), (S.lowpass(S.noise(d), 110) * hump(d), 0, 1.6))),
    'abyss': (0.32, (15.3,), lambda d, k: S.fade(mixd(d, (nz(S.sine(41.2, d) + 0.7 * S.sine(43.6, d) + 0.3 * S.sine(61.7, d)), 0, 0.7), (wind(d, 70, 260, 51, 0.9), 0, 0.7)), 0.8, 0.6)),
    'hallhum': (0.3, (10.6, 7.5), lambda d, k: S.fade(mixd(d, (nz(S.sine(41.2, d) + 0.6 * S.sine(44.1, d) + 0.35 * S.sine(82.7, d)), 0, 0.7), (wind(d, 80, 420, 53 + k, 0.9), 0, 0.6), (crackle(int(d * 4), d), 0, 0.12)), 0.4, 0.4)),
    'auraslow': (0.6, (5.5,), lambda d, k: mixd(d, (energy(d, 57, 38, 0.25, 0.6) * ramp(d, 1.1), 0, 0.9), (S.lowpass(S.noise(d), 140) * ramp(d, 1.3), 0, 1.6))),
    'redswirl': (0.6, (3.0,), lambda d, k: mixd(d, (energy(d, 59, 56, 0.3, 0.8) * ramp(d, 0.9), 0, 0.6), (nz(S.sweep_filter(S.noise(d), lambda u: 560 + 400 * np.sin(2 * np.pi * 1.6 * u), 1.2) * ramp(d, 0.8)), 0, 0.8))),
    'orbform': (0.5, (4.35,), lambda d, k: mixd(d, (nz((S.sine(S.glide(70, 210, d), d) + S.sine(S.glide(72.5, 214, d), d)) * ramp(d)), 0, 0.7), (swell(d, 300, 4200), 0, 0.5), (S.shimmer(d, 1600, 90, 8) * ramp(d, 0.7), 0, 0.4))),
}

# ================================================================ SFX: short sounds (level, how many different takes, recipe(take))
R = {
    # 1-2: the ruined ground, the team stands up
    'cloth': (0.15, 3, lambda v: flap(v)), 'rumblelow': (0.55, 1, lambda v: mixd(3.2, (S.lowpass(S.noise(3.2), 120) * hump(3.2), 0, 2.4), (debris(10, 3.0, 2), 0, 0.3))), 'riftwind': (0.62, 1, lambda v: mixd(3.4, (swell(3.25, 180, 3200, 1.4), 0, 1), (S.lowpass(S.saw(S.glide(40, 95, 3.2), 3.2), 400) * ramp(3.2), 0, 0.7), (wind(3.3, 300, 1400, 5), 0, 0.5))),
    'lightdie': (0.5, 1, lambda v: mixd(1.3, (drop(330, 45, 1.2), 0, 0.7), (S.whoosh(0.9, 2400, 160), 0, 0.6))), 'motes': (0.15, 3, lambda v: mixd(2.4, (reverse(S.shimmer(2.0, 1300 + 200 * v, 26, 20 + v)), 0, 0.7), (S.bandpass(S.saw(46 + 3 * v, 2.2), 300, 1) * hump(2.2), 0, 0.8))),
    'twitch': (0.24, 2, lambda v: mixd(0.2, (burst(0.09, 2600 + 500 * v, 0.8, 0.02), 0, 1), (burst(0.06, 1500, 0.9, 0.015), 0.06, 0.6))), 'strain': (0.2, 4, lambda v: mixd(0.9, (creak(0.8, 52 + 6 * v, v), 0, 0.45), (nz(S.bandpass(S.noise(0.85), 420, 0.9) * hump(0.85, 1.4)), 0, 0.8))),
    'bodyfall': (0.75, 2, lambda v: mixd(0.9, (S.thud(0.5), 0, 1), (burst(0.25, 700, 0.7, 0.06), 0.02, 0.6), (debris(5, 0.6, 3 + v), 0.08, 0.35), (S.thud(0.3), 0.13, 0.5))), 'kneedown': (0.5, 2, lambda v: mixd(0.6, (S.thud(0.35), 0, 0.9), (burst(0.12, 1400), 0, 0.5), (debris(4, 0.4, 6 + v), 0.04, 0.3))),
    'footlight': (0.2, 4, lambda v: mixd(0.3, (S.thud(0.2), 0, 0.6), (burst(0.12, (1500, 2100, 1700, 1300)[v], 0.7, 0.03), 0.01, 0.8))), 'clasp': (0.4, 2, lambda v: mixd(0.35, (burst(0.08, 900 + 200 * v, 0.8, 0.02), 0, 1), (S.thud(0.22), 0, 0.6), (burst(0.1, 2400), 0.03, 0.25))),
    **{f'wake{c}': (0.42, 1, lambda v, c=c: wake(c)) for c in TEN},
    'gravlift': (0.55, 1, lambda v: mixd(1.7, (S.sine(S.glide(48, 120, 1.6), 1.6) * hump(1.6), 0, 1), (debris(14, 1.5, 4), 0.1, 0.4), (swell(1.5, 200, 1200), 0, 0.3))), 'slabdrop': (0.85, 1, lambda v: mixd(1.6, (boom(1.4, 0.7), 0, 1), (debris(12, 1.3, 6, 1.4), 0.03, 0.7), (burst(0.5, 900, 0.6, 0.12), 0, 0.4))),
    'ember': (0.32, 1, lambda v: mixd(1.3, (S.roar(1.1), 0, 0.35), (crackle(24, 1.2), 0, 0.6), (S.whoosh(0.4, 300, 2200), 0, 0.4))), 'clench': (0.4, 3, lambda v: mixd(0.35, (creak(0.2, 90, v), 0, 0.4), (burst(0.05, 1800 + 300 * v, 0.9, 0.012), 0.05, 1), (burst(0.05, 1300, 0.9, 0.012), 0.085, 0.7), (S.thud(0.25), 0.05, 0.6))),
    'timelapse': (0.4, 1, lambda v: mixd(1.3, (S.whoosh(1.2, 3800, 240), 0, 0.8), (reverse(S.shimmer(1.0, 2200, 40, 6)), 0, 0.4))),
    # 3: the strange energy
    'motesnear': (0.2, 4, lambda v: mixd(1.2, (S.shimmer(1.0, 2400 + 300 * v, 28, 30 + v), 0, 0.7), (S.sine(S.glide(220, 330 + 30 * v, 1.0), 1.0) * hump(1.0), 0, 0.3), (swell(0.9, 600, 2600), 0, 0.25))), 'touch': (0.5, 1, lambda v: mixd(0.9, (S.bell(2960, 0.8), 0, 0.5), (S.bell(4430, 0.5), 0, 0.2), (burst(0.03, 5000), 0, 0.4), (sub(0.6, 90, 40), 0, 0.6))),
    'surge': (0.8, 2, lambda v: mixd(1.2, (S.zap(0.9, 5 + v), 0, 0.7), (energy(1.0, 3 + v, 70, 0.5, 1.2), 0, 0.8), (S.thud(0.4), 0, 0.8), (swish(0.5, 300, 5200), 0, 0.5))), 'glitch': (0.32, 6, glitch), 'surgebig': (1.1, 1, lambda v: mixd(2.4, (boom(2.2, 1.1), 0, 1), (beam(1.5, 60), 0, 0.5), (S.shimmer(1.6, 1900, 60, 12), 0.02, 0.45), (S.zap(0.9, 8), 0, 0.35))),
    'runin': (0.36, 2, lambda v: feet(20, 1.7, 1 + v)), 'skid': (0.32, 2, lambda v: slide(0.5, 2600, 900)), 'absorb': (0.62, 1, lambda v: mixd(1.9, (reverse(S.whoosh(1.5, 250, 4200)), 0, 0.9), (drop(420, 50, 1.5), 0, 0.35), (S.thud(0.4), 1.45, 0.7))), 'flyover': (0.6, 1, lambda v: mixd(2.4, (S.whoosh(2.3, 180, 1900, 1.0), 0, 1), (wind(2.3, 300, 1600, 9), 0, 0.6), (swell(2.2, 400, 5000), 0, 0.3))),
    # 4: training
    'logswing': (0.5, 2, lambda v: mixd(0.9, (S.whoosh(0.7, 120, 620, 1.1), 0, 1), (creak(0.6, 60 + 8 * v, v), 0.05, 0.3))), 'logcrash': (0.95, 1, lambda v: mixd(1.3, (boom(1.1, 0.6), 0, 0.8), *[(burst(0.09, f, 1.0, 0.02), t, 0.8) for t, f in ((0, 900), (0.05, 1400), (0.11, 700), (0.2, 1100))], (debris(14, 1.1, 9, 0.8), 0.02, 0.7))),
    'melt': (0.4, 1, lambda v: mixd(1.3, (S.hiss(1.2), 0, 0.6), (bubbles(26, 1.1, 4), 0, 0.5))), 'flyup': (0.62, 2, lambda v: mixd(1.2, (S.whoosh(1.1, 300, 6800, 1.2), 0, 1), (S.zap(0.5, 9 + v), 0, 0.35), (S.sine(S.glide(300, 1500, 0.9), 0.9) * env(0.9, 0.3), 0, 0.25))),
    'firepunch': (0.85, 3, lambda v: mixd(0.9, (punch(1.2), 0, 1), (S.roar(0.8), 0.01, 0.55), (S.whoosh(0.4, 300, 3600), 0, 0.3))), 'shockpunch': (1.3, 1, lambda v: mixd(2.4, (punch(1.3), 0, 1), (boom(2.2, 1.2), 0, 1.1), (E.grind(0.5), 0.03, 0.5), (debris(16, 1.8, 11, 1.5), 0.05, 0.5))),
    'icecrack': (0.7, 1, lambda v: mixd(1.3, (S.crunch(6), 0, 1), (S.crunch(4), 0.28, 0.7), (S.shimmer(0.9, 2600, 26, 14), 0.05, 0.3), (S.thud(0.5), 0, 0.6))), 'freeze': (0.7, 2, lambda v: mixd(1.8, (S.crunch(6), 0, 0.6), (shards(34, 1.3, 3 + v, 2400), 0.02, 0.7), (S.whoosh(0.5, 1500, 7000), 0, 0.4), (S.bell(1976, 1.5), 0.1, 0.2), (S.thud(0.5), 0, 0.7))),
    'shield': (0.62, 1, lambda v: mixd(1.8, (S.bell(988, 1.7), 0, 0.4), (S.bell(1480, 1.5), 0.03, 0.3), (S.whoosh(0.6, 260, 3400), 0, 0.7), (tone(59, 1.5, 1800), 0, 0.5), (S.thud(0.4), 0, 0.6))), 'shieldhit': (0.75, 4, lambda v: mixd(0.8, (S.thud(0.35), 0, 1), (S.bell((1480, 1661, 1319, 1760)[v], 0.7), 0, 0.35), (burst(0.08, 2400), 0, 0.4), (debris(4, 0.6, 20 + v), 0.04, 0.3))),
    'shieldblast': (1.1, 1, lambda v: mixd(2.2, (boom(2.0, 1.0), 0, 1), (S.bell(740, 1.9), 0, 0.35), (S.whoosh(0.7, 400, 6000), 0, 0.6), (S.shimmer(1.2, 2600, 40, 16), 0, 0.35))), 'bump': (0.5, 1, lambda v: mixd(0.7, (punch(0.8), 0, 0.9), (S.bell(1976, 0.6), 0.01, 0.2), (S.shimmer(0.5, 3000, 14, 17), 0.02, 0.3))),
    'whiteout': (0.6, 1, lambda v: mixd(1.3, (swell(0.72, 500, 7000), 0, 1), (S.bell(1760, 0.6), 0.68, 0.25))), 'orbs': (0.34, 1, lambda v: mixd(1.3, *[(S.sine(S.glide(980 - 90 * i, 240, 0.28), 0.28) * env(0.28, 0.08), 0.13 * i, 0.6) for i in range(6)], (swish(0.9, 300, 2400), 0, 0.5))),
    'orbblast': (0.95, 1, lambda v: mixd(1.9, *[(boom(1.2, 0.6), i * 0.11, 1 - 0.12 * i) for i in range(4)], (shards(20, 1.2, 6, 1800), 0.05, 0.3))), 'targetup': (0.24, 3, lambda v: mixd(0.35, (S.sine(S.glide(520 + 90 * v, 1040 + 180 * v, 0.14), 0.14) * env(0.14, 0.06), 0, 0.8), (S.tick(), 0, 0.5))),
    'targethit': (0.9, 3, lambda v: mixd(0.9, (punch(1.2), 0, 1), (shards(16, 0.7, 30 + v, 2000), 0.01, 0.5), (S.zap(0.3, 20 + v), 0, 0.35))), 'misfire': (0.72, 3, lambda v: mixd(0.9, (glitch(v), 0, 0.8), (drop(260 - 30 * v, 38, 0.7), 0, 0.6), (swish(0.4, 300, 2600), 0, 0.6), (sub(0.6, 100, 34), 0, 0.6))),
    'pylonhit': (0.9, 1, lambda v: mixd(1.9, (metal(210, 1.7, 3), 0, 0.9), (S.thud(0.5), 0, 0.9), (S.zap(0.7, 23), 0.04, 0.4))), 'gravflip': (0.62, 3, lambda v: mixd(1.3, (S.sine(S.glide(*((60, 240), (240, 60), (90, 300))[v], 1.0), 1.0) * hump(1.0), 0, 1), (S.whoosh(0.8, *((200, 2400), (2400, 200), (240, 3200))[v]), 0, 0.5), (sub(0.7, 90, 30), 0, 0.6))),
    'rockbreak': (0.85, 3, lambda v: mixd(1.2, (boom(1.0, 0.55), 0, 0.9), (debris(14, 1.0, 40 + v, 1.2), 0.01, 0.9), (S.crunch(3), 0, 0.5))), 'clash': (1.15, 1, lambda v: mixd(2.4, (boom(2.2, 1.0), 0, 1), (metal(330, 1.6, 7), 0, 0.35), (S.whoosh(0.6, 300, 5200), 0, 0.5), (debris(10, 1.3, 8), 0.05, 0.4))),
    'landhit': (0.5, 4, lambda v: mixd(0.6, (S.thud(0.4), 0, 1), (burst(0.2, 900 + 200 * v, 0.6, 0.05), 0.01, 0.6), (debris(4, 0.45, 50 + v), 0.03, 0.35))), 'dive': (0.7, 1, lambda v: mixd(1.1, (S.whoosh(1.05, 4200, 200, 1.0), 0, 1), (drop(300, 70, 1.0), 0, 0.15))),
    # 5: the first awakening
    'fizzle': (0.45, 1, lambda v: mixd(1.0, (crackle(18, 0.8), 0, 0.6), (drop(260, 50, 0.7), 0, 0.5), (S.hiss(0.7), 0.05, 0.3))), 'tilebreak': (0.72, 2, lambda v: mixd(1.2, (shards(22, 1.0, 60 + v, 1500), 0, 0.6), (S.crunch(4), 0, 0.8), (S.thud(0.4), 0, 0.7))), 'slidefloor': (0.45, 1, lambda v: slide(1.25, 1800, 380)),
    'pylonfall': (0.95, 1, lambda v: mixd(2.4, (creak(0.4, 70, 4), 0, 0.3), (metal(130, 1.9, 9), 0.34, 0.7), (boom(1.7, 0.8), 0.34, 1), (debris(12, 1.4, 12, 1.3), 0.4, 0.5))), 'skyopen': (0.62, 1, lambda v: mixd(2.8, (S.whoosh(2.4, 140, 2200, 0.9), 0, 1), (S.shimmer(2.2, 2600, 70, 19), 0.2, 0.4), (boom(2.0, 0.7), 0, 0.6))),
    'awakening': (1.7, 1, lambda v: mixd(4.4, (boom(4.0, 1.6), 0, 1.3), (boom(2.2, 0.9), 0.12, 0.7), (beam(2.4, 73), 0, 0.55), (nz(E.choir((52, 59, 64, 71, 76), 3.2, 1.8)), 0, 0.6), (S.shimmer(2.6, 2400, 120, 18), 0.05, 0.5), (S.roar(2.0), 0, 0.5))), 'shockpass': (0.95, 2, lambda v: mixd(1.6, (S.whoosh(0.9, 3600, 180, 0.9), 0, 1), (boom(1.5, 0.9), 0.06, 0.9), (debris(10, 1.2, 70 + v), 0.1, 0.3))),
    'poweroff': (0.6, 1, lambda v: mixd(0.95, (drop(480, 38, 0.8), 0, 0.9), (S.whoosh(0.5, 3000, 200), 0, 0.4), (S.tick(), 0, 0.4))),
    # 6: testing the power
    'sunopen': (0.42, 1, lambda v: mixd(1.6, (S.shimmer(1.4, 2400, 50, 22), 0, 0.5), (S.bell(1319, 1.4), 0, 0.3), (S.whoosh(0.7, 300, 3800), 0, 0.5))), 'dashten': (0.85, 1, lambda v: mixd(0.8, *[(swish(0.34, 240 + 60 * i, 3800 + 300 * i), 0.018 * i, 0.5) for i in range(10)], (S.thud(0.3), 0, 0.6))), 'whip': (0.34, 2, lambda v: swish(0.3, 500 + 150 * v, 4800)),
    'awakening2': (1.35, 1, lambda v: mixd(2.6, (boom(2.4, 1.3), 0, 1.1), (beam(1.2, 82), 0, 0.5), (nz(E.choir((52, 59, 64, 71), 1.8, 1.7)), 0, 0.5), (S.shimmer(1.5, 2600, 60, 24), 0.02, 0.4))), 'groundsplit': (1.05, 1, lambda v: mixd(2.8, (debris(40, 2.4, 25, 1.8), 0, 0.8), *[(S.crunch(5), 0.3 * i, 0.6) for i in range(5)], (boom(2.2, 1.0), 0, 0.8), (S.rumble_rise(1.4), 0, 0.4))),
    'columnfall': (0.95, 3, lambda v: mixd(2.0, (creak(0.3, 54 + 9 * v, v), 0, 0.3), (boom(1.6, 0.9), 0.22, 1), (debris(18, 1.6, 80 + v, 1.7), 0.2, 0.8))), 'wildbeam': (1.0, 3, lambda v: mixd(1.4, (E.distort(beam(0.65, 64 + 9 * v), 3), 0, 0.8), (boom(1.2, 0.8), 0.05, 0.8), (S.screech(0.4), 0, 0.2))),
    'roarstorm': (0.95, 1, lambda v: mixd(2.3, (monster(2.0), 0, 0.7), (wind(2.2, 300, 1800, 47), 0, 0.7), (boom(2.0, 1.0), 0, 0.7))), 'bindtight': (0.5, 1, lambda v: mixd(0.9, (creak(0.7, 110, 6), 0, 0.7), (S.hiss(0.6), 0, 0.3), (burst(0.1, 1200), 0.1, 0.6))), 'skydraw': (0.85, 1, lambda v: mixd(1.5, (S.whoosh(1.2, 240, 7200, 1.2), 0, 0.9), (S.zap(1.1, 27), 0, 0.5), (S.sine(S.glide(110, 880, 1.1), 1.1) * hump(1.1), 0, 0.4))),
    'cordsnap': (0.5, 3, lambda v: mixd(0.5, (S.highpass(S.noise(0.05), 2000) * S.env_exp(int(0.05 * SR), 0.012), 0, 1), (swish(0.22, 700 + 180 * v, 5600), 0, 0.5), (drop(320 - 40 * v, 70, 0.32), 0.005, 0.8), (creak(0.12, 150, 3 + v), 0, 0.3))), 'footrock': (0.62, 2, lambda v: mixd(0.7, (S.thud(0.45), 0, 1), (debris(6, 0.5, 90 + v, 1.2), 0.01, 0.5))), 'pulseoff': (0.5, 1, lambda v: mixd(1.7, (reverse(S.whoosh(0.5, 300, 2600)), 0, 0.6), (S.bell(494, 1.2), 0.42, 0.3), (E.heart(), 0.45, 0.6))), 'pebbles': (0.2, 1, lambda v: debris(14, 1.5, 29, 0.35)),
    'columnlast': (0.6, 1, lambda v: S.lowpass(mixd(2.4, (boom(2.0, 0.8), 0.15, 1), (debris(16, 1.8, 33, 1.6), 0.15, 0.7)), 1100)), 'motefall': (0.3, 1, lambda v: mixd(1.2, (S.bell(932, 1.0), 0, 0.5), (S.sine(S.glide(900, 300, 0.9), 0.9) * env(0.9, 0.3), 0, 0.4))), 'intodark': (0.85, 1, lambda v: mixd(1.1, (S.whoosh(0.9, 2600, 110, 0.9), 0, 1), (sub(0.9, 100, 28), 0.1, 0.6))),
    # 7: the villain watches, the heroes gather
    'climb': (0.42, 1, lambda v: mixd(3.2, (S.whoosh(3.1, 90, 620, 0.9), 0, 1), (S.rumble_rise(3.0), 0, 0.3))), 'motetouch': (0.36, 1, lambda v: mixd(1.6, (S.bell(311, 1.5), 0, 0.6), (S.bell(233, 1.5), 0.02, 0.5), (reverse(S.shimmer(0.6, 1400, 20, 31)), 0, 0.3))), 'crushmote': (0.42, 1, lambda v: mixd(0.8, (S.crunch(2), 0, 0.8), (drop(200, 50, 0.5), 0, 0.4))),
    'tickslow': (0.6, 2, lambda v: mixd(0.75, (S.tick(), 0, 1), (burst(0.05, (1100, 820)[v], 1.2, 0.012), 0, 1), (S.sine((196, 147)[v], 0.5) * env(0.5, 0.11), 0, 0.6), (metal((660, 520)[v], 0.5, 31), 0, 0.12))), 'vision': (0.24, 10, lambda v: mixd(0.95, (S.bell(S.mtof(NOTE[TEN[v]] + 12), 0.85), 0, 0.45), (swell(0.2, 800, 4200), 0, 0.3), (nz(E.WHO[TEN[v]]()), 0.12, 0.5))),
    'freezeall': (0.9, 1, lambda v: mixd(2.4, (S.gong(2.2), 0, 0.7), (drop(700, 40, 0.9), 0, 0.35), (S.whoosh(0.3, 5000, 400), 0, 0.5))), 'heartfar': (0.6, 1, lambda v: S.lowpass(mixd(0.8, (E.heart(), 0, 1)), 170)), 'villaura': (1.35, 1, lambda v: mixd(3.4, (boom(3.0, 1.5), 0, 1.1), (monster(2.4), 0, 0.7), (energy(3.0, 15, 41, 0.3), 0, 0.5), (S.gong(2.6), 0, 0.4))),
    'eclipseon': (0.95, 1, lambda v: mixd(2.4, (S.roar(2.0), 0, 0.7), (S.gong(2.2), 0, 0.7), (swish(0.5, 200, 3800), 0, 0.5))), 'crystalbreak': (0.65, 4, lambda v: mixd(1.0, (shards(20, 0.8, 100 + v, 1700 + 220 * v), 0, 0.7), (S.crunch(3), 0, 0.6), (S.thud(0.3), 0, 0.4))), 'pedcrack': (0.8, 1, lambda v: mixd(2.0, (S.crunch(6), 0, 0.9), (S.crunch(5), 0.4, 0.7), (boom(1.6, 0.7), 0, 0.6), (debris(12, 1.5, 35, 1.6), 0.1, 0.6))),
    'intolight': (0.7, 1, lambda v: mixd(0.95, (swell(0.85, 300, 8000), 0, 1), (S.shimmer(0.8, 2600, 40, 36), 0, 0.4))), 'sunrise': (0.5, 1, lambda v: mixd(2.2, (S.shimmer(1.8, 2300, 60, 37), 0, 0.5), (S.bell(1319, 1.8), 0, 0.25), (S.bell(1976, 1.6), 0.04, 0.2), (S.whoosh(0.8, 300, 4200), 0, 0.5))), 'steps10': (0.34, 3, lambda v: feet(10, 0.45, 40 + v)),
    'allaura': (1.25, 1, lambda v: mixd(3.4, (boom(3.0, 1.3), 0, 1.1), *[(S.bell(S.mtof(76 + (0, 3, 7, 10, 12, 15, 19, 22, 24, 27)[i]), 1.4), 0.045 * i, 0.16) for i in range(10)], (S.whoosh(0.8, 240, 6500), 0, 0.6), (S.roar(1.6), 0, 0.4), (S.shimmer(2.0, 2400, 90, 41), 0.05, 0.4))), 'teamhit': (1.15, 1, lambda v: mixd(2.4, (boom(2.2, 1.2), 0, 1), (E.brass((52, 59, 64, 71), 0.9, 3400), 0, 0.5), (S.whoosh(0.5, 300, 5200), 0, 0.4))),
    'screenglitch': (0.4, 1, lambda v: mixd(0.6, (glitch(3), 0, 0.8), (glitch(5), 0.2, 0.7), (S.square(1180, 0.12), 0.34, 0.1), (glitch(1), 0.4, 0.6))),
    # 8: the next invasion
    'screenpull': (0.5, 1, lambda v: mixd(1.3, (S.whoosh(1.1, 5200, 240, 1.0), 0, 0.9), (drop(900, 90, 0.9), 0, 0.25), (glitch(2), 0.05, 0.5))), 'camback': (0.6, 1, lambda v: mixd(2.5, (S.whoosh(2.4, 1500, 100, 0.9), 0, 1), (sub(2.0, 70, 30), 0.1, 0.5))), 'passwarriors': (0.42, 1, lambda v: mixd(1.3, *[(swish(0.5, 160, 900), 0.32 * i, 0.8) for i in range(3)])),
    'auraonX2': (0.95, 1, lambda v: aura((metal(98, 1.7, 61), 0, 0.8), (S.gong(1.5), 0, 0.4))), 'auraonX5': (0.95, 1, lambda v: aura((S.hiss(1.3), 0, 0.5), (bubbles(30, 1.2, 62), 0, 0.5))), 'auraonX6': (0.95, 1, lambda v: aura(*[(burst(0.035, 1300 + 130 * (i * 5 % 7), 1.6, 0.007), 0.045 * i, 0.7) for i in range(12)], (S.growl(1.0), 0, 0.5))),
    'auraonX3': (0.95, 1, lambda v: aura((nz(S.howl(1.3)), 0, 0.4), (S.shimmer(1.2, 1500, 36, 63), 0, 0.4))), 'auraonX4': (0.95, 1, lambda v: aura((metal(1240, 1.3, 64), 0, 0.5), (metal(1570, 1.2, 65), 0.09, 0.45), (swish(0.25, 1800, 7000), 0, 0.5))), 'auraonX1': (1.25, 1, lambda v: mixd(2.6, (boom(2.4, 1.3), 0, 1.1), (energy(1.8, 23, 52, 0.4), 0, 0.7), (metal(180, 1.8, 66), 0, 0.35), (monster(1.4), 0, 0.35))),
    'coatmove': (0.26, 3, lambda v: mixd(0.95, (flap(5 + v, 0.9), 0, 0.8), (S.whoosh(0.8, 120, 500), 0, 0.5))), 'heavystep': (1.3, 3, lambda v: mixd(1.9, (boom(1.7, 1.0), 0, 1.1), (metal(88 + 6 * v, 1.4, 70 + v), 0, 0.4), (S.thud(0.5), 0, 0.9))), 'floorcrack': (0.75, 3, lambda v: mixd(1.4, (S.crunch(6), 0, 0.8), (S.crunch(5), 0.22, 0.6), (debris(16, 1.2, 110 + v, 1.3), 0, 0.6), (swish(0.5, 200, 1800), 0, 0.3))),
    'swordlift': (0.45, 1, lambda v: mixd(0.6, (reverse(metal(700, 0.4, 72)), 0, 0.3), (swell(0.4, 900, 5200), 0, 0.7))), 'swordplant': (1.45, 1, lambda v: mixd(2.6, (metal(146, 2.3, 73), 0, 0.7), (metal(523, 1.2, 74), 0, 0.25), (boom(2.2, 1.3), 0, 1.1), (debris(16, 1.6, 75, 1.4), 0.03, 0.5))), 'headup': (0.42, 1, lambda v: mixd(0.8, (flap(9, 0.5), 0, 0.5), (swell(0.62, 120, 900), 0, 1))),
    'eyeping': (0.45, 1, lambda v: mixd(0.5, (S.sine(2489, 0.4) * env(0.4, 0.09), 0, 0.6), (S.sine(3322, 0.4) * env(0.4, 0.06), 0, 0.3), (swell(0.16, 500, 6000), 0, 0.5))), 'redexplosion': (1.9, 1, lambda v: mixd(3.4, (boom(3.2, 1.8), 0, 1.4), (boom(2.0, 0.9), 0.1, 0.8), (S.roar(2.4), 0, 0.8), (E.distort(beam(1.9, 46), 3), 0, 0.6), (monster(1.8), 0, 0.4), (crackle(40, 2.2), 0.15, 0.3))),
    'blastpass': (0.9, 1, lambda v: mixd(1.5, (S.whoosh(1.1, 3000, 130, 0.9), 0, 1), (S.lowpass(boom(1.4, 1.0), 700), 0.02, 0.8))), 'finalboom': (1.9, 1, lambda v: mixd(2.1, (boom(2.05, 1.9), 0, 1.5), (E.brass((28, 40, 46), 1.9, 1700), 0, 0.6), (S.gong(2.0), 0, 0.5), (metal(70, 2.0, 77), 0, 0.4))), 'textburn': (0.26, 1, lambda v: mixd(2.0, (crackle(60, 1.9), 0, 0.7), (S.roar(1.9), 0, 0.4))),
}
PAN = {'glitch': 0.25, 'landhit': 0.5, 'shieldhit': 0.3, 'crystalbreak': 0.7, 'columnfall': 0.5, 'vision': 0.6, 'steps10': 0.3, 'footlight': 0.12, 'lightoff': 0.6, 'rockbreak': 0.35, 'targetup': 0.4, 'targethit': 0.3, 'heavystep': 0.08, 'motesnear': 0.35, 'wildbeam': 0.4, 'whip': 0.4, 'cloth': 0.5,
       'auraonX2': -0.7, 'auraonX5': -0.5, 'auraonX1': -0.25, 'auraonX4': 0.25, 'auraonX3': 0.5, 'auraonX6': 0.7}   # repeated sounds go right, left, right ...; the six enemies sound from where they stand


def sfx_bed():
    B, cache, cnt = Bus(), {}, {}
    def get(k, f):
        if k not in cache: cache[k] = np.asarray(f(), dtype=np.float32)
        return cache[k]
    miss = {e['sfx'] for e in EV if 'sfx' in e} - {'silence'} - set(BED) - set(R) - set(E.R)
    if miss: raise SystemExit(f'no recipe for: {sorted(miss)}')
    for e in EV:
        t, n = e['t'], e.get('sfx')
        if 'hit' in e:
            B.put(get(('h', e['hit']), E.HITS[e['hit']]), t, (0, 0.55, 0.75, 0.9, 1.0)[e['hit']])
            if e.get('who') in E.WHO: B.put(get(('w', e['who']), E.WHO[e['who']]), t, 0.45 + 0.12 * e['hit'], 0.2)
            continue
        if n == 'silence': B.cut(t, 0.14, 1 - e['g']); continue                              # a silence ends the tails of everything before it
        k = cnt[n] = cnt.get(n, -1) + 1; pan = PAN.get(n, 0) * (-1) ** k
        if n in BED: lv, ds, f = BED[n]; B.put(nz(f(ds[k], k)), t, lv * e['g'])
        elif n in R: lv, takes, f = R[n]; B.put(get((n, k % takes), lambda: nz(f(k % takes))), t, lv * e['g'], pan)
        else: B.put(get(n, E.R[n]), t, 0.8 * e['g'] * TRIM.get(n, 1), pan)
    return B


# ================================================================ mix
def room(x, size, mix, seed):
    """Dry stereo + two different reverb tails left and right."""
    out, mono = [], x.mean(0)
    for k in (0, 1): S._rng = rg(seed + k); out.append(x[k] * (1 - mix) + S.reverb(mono, size, 1.0)[:N] * mix)
    return np.stack(out, 1)


# "only=222.4-245" on the command line: new sound just there, the rest stays exactly as it was in the last run (one scene was changed)
ONLY = next((tuple(map(float, a[5:].split('-'))) for a in sys.argv[1:] if a.startswith('only=')), None)


def rd(f):
    with wave.open(str(f), 'rb') as w: return np.frombuffer(w.readframes(N), dtype='<i2').astype(np.float32).reshape(-1, 2) / 32768


def build(kind):
    S._rng = rg(7 if kind == 'music' else 11)
    if kind == 'music':
        g = np.interp(np.arange(N) / SR, *zip(*AUTO)).astype(np.float32)
        x = music().x
        for e in EV:                                                                         # the music makes room for the biggest hits
            k = 0.35 if e.get('hit') == 4 else None if 182 < e['t'] < 182.2 else DUCK.get(e.get('sfx'))   # at the awakening the band is part of the blow
            if k: i = int(e['t'] * SR); L = min(int(0.55 * SR), N - i); g[i:i + L] = np.minimum(g[i:i + L], g[i:i + L] * np.linspace(k, 1, L))
        y = room(S.soft_clip(x * g * 0.8, 1.2), 1.5, 0.24, 21)
    else: y = room(S.soft_clip(sfx_bed().x * 0.75, 1.3), 1.1, 0.16, 31)
    a, b = (int(t * SR) for t in BLACK); f = int(0.02 * SR); y[a:a + f] *= np.linspace(1, 0, f)[:, None]; y[a + f:b] = 0
    y[-int(0.12 * SR):] *= np.linspace(1, 0, int(0.12 * SR))[:, None]
    y = y / np.max(np.abs(y)) * 0.92; f = AUD / ('music_raw.wav' if kind == 'music' else 'sfx_bed_raw.wav')
    if ONLY: w = np.interp(np.arange(N) / SR, (ONLY[0] - 0.3, ONLY[0], ONLY[1], ONLY[1] + 0.6), (0, 1, 1, 0)).astype(np.float32)[:, None]; y = np.where(w > 0, rd(f) * (1 - w) + y * w, rd(f))
    S.write(f, y)
    return kind


VOL = {'music': -4.5, 'sfx_bed': -6.5}                                                       # dB in the mix
CEIL = 0.4                                                                                  # limiter: highest true peak of music + SFX before the final volume step


def follow(x, rel, step):                                                                   # jumps up at once, falls slowly
    k, v, out = np.exp(-step / rel), 0.0, np.empty(len(x))
    for i, a in enumerate(x): v = max(a, v * k); out[i] = v
    return out


def true_peak(x, h):
    """Highest level per step of h samples, also between the samples (4x oversampling, in overlapping pieces)."""
    L = 1 << 15; q = L // 4; y = np.pad(x, ((q, L), (0, 0))); out = np.empty(N + L, dtype=np.float32)
    for i in range(0, N, L // 2):
        X = np.zeros((2 * L + 1, 2), dtype=np.complex64); X[:L // 2 + 1] = np.fft.rfft(y[i:i + L], axis=0); z = np.abs(np.fft.irfft(X, 4 * L, axis=0)[L:3 * L] * 4).max(1).reshape(-1, 4).max(1); out[i:i + L // 2] = z
    return out[:N].reshape(-1, h).max(1)


def eq(x):
    """A little less rumble, a little more middle and air: phones and laptops have no deep bass."""
    M = 1 << int(np.ceil(np.log2(N))); f = np.log2(np.maximum(np.fft.rfftfreq(M, 1 / SR), 10)); g = 10 ** (np.interp(f, np.log2((10, 35, 60, 130, 300, 900, 2200, 5000, 10000, 16000, 24000)), (-4, -3.5, -2.5, 0, 0.5, 1.8, 2.6, 3.0, 3.2, 2.0, 0)) / 20)
    return np.stack([np.fft.irfft(np.fft.rfft(x[:, c], M) * g, M)[:N] for c in (0, 1)], 1).astype(np.float32)


def master():
    """SFX push the music down while they sound; then one look-ahead limiter holds both together.
    The loudness step of ohm_mix.py then only turns the volume, so quiet scenes stay quiet and loud ones do not pump."""
    m, s = eq(rd(AUD / 'music_raw.wav')), eq(rd(AUD / 'sfx_bed_raw.wav')); a, b = (10 ** (VOL[k] / 20) for k in ('music', 'sfx_bed')); h = SR // 200; k = N // h; pos = (np.arange(k) + 0.5) * h; at = np.arange(N)
    e = follow(np.sqrt(((s * b).reshape(k, h, 2) ** 2).mean((1, 2))), 0.2, h / SR); m *= np.interp(at, pos, 1 - 0.42 * np.clip(e / 0.16, 0, 1)).astype(np.float32)[:, None]
    over = np.maximum(1, true_peak(m * a + s * b, h) / CEIL); over = np.maximum.reduce([np.roll(over, -i) for i in range(-1, 4)]); G = 1 / (1 + follow(over - 1, 0.11, h / SR))
    G = np.interp(at, pos, G).astype(np.float32)[:, None]; S.write(AUD / 'music.wav', m * G); S.write(AUD / 'sfx_bed.wav', s * G)


def main():
    kinds = [k for k in ('music', 'sfx') if len(sys.argv) < 2 or k in sys.argv[1:]]          # while tuning: "build_audio.py sfx" keeps the music of the last run, "build_audio.py mix" keeps both
    with ProcessPoolExecutor(2, mp_context=get_context('fork')) as ex: list(ex.map(build, kinds))
    master()
    S.write(AUD / 'silence.wav', blank(TOTAL - 1.5))                                         # ohm_mix adds a 1.5 s tail -> 300 s total
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{(AUD / "music.wav").relative_to(ROOT)},{VOL["music"]}\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{(AUD / "sfx_bed.wav").relative_to(ROOT)},{VOL["sfx_bed"]}\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tp', '-2.5', '--out', str(AUD / 'mix.wav')], check=True, cwd=ROOT)


if __name__ == '__main__':
    main()
