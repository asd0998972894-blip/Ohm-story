"""ของขวัญชิ้นสุดท้าย (Christmas): narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-24_christmas_last_gift/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, trimmed, x1.12) + engine/episodes/christmas_last_gift/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
All times are seconds on the final timeline and mirror the scene files s1.js ... s6.js; change them together.
"""
import json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(AUD))
import xmas_synth as X  # noqa: E402
from xmas_synth import Y, S, SR  # noqa: E402
from story_synth import db  # noqa: E402

TOTAL = 92.4
N = int(TOTAL * SR)
# picture events
HIT, STOP, POP = 1.44, 2.42, 2.95
FALL, PULL, GIVE, DROP, WINK, SHAKE, SHAKE2, CLIP = 6.72, 8.86, 10.35, 13.9, 16.05, 17.02, 18.42, 21.1
GUST, MOVE, DOWN, DIG0, DIG1, RING = 23.85, 30.15, 38.35, 38.75, 40.15, 42.16
STAND, FLY, GO, CLOUD, MOON, DIVE = 48.0, 49.35, 50.58, 51.62, 52.42, 54.42
LAND, HOUSE, BOX, READ = 57.12, 58.0, 60.42, 63.69
LIFT, IN, MEM, LET, WORD, NUZ, FRIEND = 65.22, 66.53, 69.72, 71.62, 73.65, 75.55, 76.51
DOOR, DANCE, CAUGHT, WINK2, SKY, TALK, LAST, BELL = 79.55, 81.6, 83.36, 84.28, 84.98, 86.72, 89.62, 91.35
# the friend theme: (note, beat, length); chords C - Am - F - G, four beats each
THEME = [(67, 0, 1), (76, 1, 1), (74, 2, .5), (72, 2.5, .5), (74, 3, 1), (72, 4, 1.5), (69, 5.5, .5), (76, 6, 2), (77, 8, 1), (76, 9, .5), (74, 9.5, .5), (72, 10, 1), (69, 11, 1), (71, 12, 1), (72, 13, .5), (74, 13.5, 2.5)]
CH = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]


class Bus:
    """Stereo track with its own reverb send."""
    def __init__(self):
        self.d = np.zeros((2, N), np.float32); self.w = np.zeros((2, N), np.float32)

    def add(self, x, t, g=1.0, pan=0.0, rv=0.18):
        if x.ndim == 1:
            a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)]) * 1.19
        i = int(round(t * SR)); s = max(0, -i); i = max(0, i); j = min(N, i + x.shape[1] - s)
        if j > i:
            self.d[:, i:j] += x[:, s:s + j - i] * g; self.w[:, i:j] += x[:, s:s + j - i] * (g * rv)

    def out(self, size=2.0, damp=5200, wet=1.0):
        return self.d + Y.room(self.w, size, damp) * wet


def grid(t0, t1, step):
    i = 0
    while t0 + i * step < t1 - 1e-4:
        yield i, t0 + i * step; i += 1


# ================================================================ narration
def cues():
    js = ROOT / 'engine/episodes/christmas_last_gift/vo_cues.js'
    return json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))


def level(x):
    """Loudness of the spoken parts only (dB RMS of the louder 50 ms pieces)."""
    w = 2400; e = np.array([np.mean(x[i:i + w] ** 2) for i in range(0, max(1, len(x) - w), w)]) + 1e-12; return 10 * np.log10(np.mean(e[e > e.max() * 10 ** -2.2]))


def speech(x):
    """Keep only the band that carries speech (300 - 4000 Hz)."""
    return S.lowpass(S.highpass(x, 300), 4000)


def narration(C):
    out = np.zeros(N, np.float32)
    lines = [S.read(AUD / 'vo_proc' / f"{c['id']}.wav") for c in C]; lv = [level(x) for x in lines]; mid = np.median(lv)
    for c, x, l in zip(C, lines, lv): S.place(out, x * db(np.clip(0.6 * (mid - l), -1.5, 3.0)), c['t'])
    # only the few sharpest peaks are held at 0.6 (look-ahead 4 ms), so the whole mix can reach -14 LUFS without distortion
    h = 192; pk = np.max(np.abs(np.pad(out, (h, h))[np.arange(0, N + 2 * h - h, h)[:, None] + np.arange(h)[None, :]].reshape(-1, h)), axis=1); need = np.minimum(1, 0.6 / np.maximum(pk, 1e-6))
    need = np.minimum(np.minimum(need, np.roll(need, 1)), np.roll(need, -1)); g = need.copy()
    for i in range(1, len(g)): g[i] = min(need[i], g[i - 1] + (1 - g[i - 1]) * 0.055)
    gain = np.interp(np.arange(N), np.arange(len(g)) * h - h + h / 2, g).astype(np.float32); print(f'voice peaks: limiter works {100 * np.mean(gain < 0.97):.1f}% of the time, most {20 * np.log10(gain.min()):.1f} dB')
    return np.clip(out * gain, -0.66, 0.66)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, H, C, Sn = S.kick(), S.hat(), S.clap(), S.snare(); sl = lambda t, g=0.5, p=0.3: A(X.sleigh(0.8, int(t * 7) % 6), t, g, p, 0.2)
    def tune(fn, t0, beat, b0, b1, g, oct=0, pan=0.0, rv=0.35, hold=1.0):
        for n, b, d in THEME:
            if b0 <= b < b1: A(fn(n + oct, d * beat * hold), t0 + (b - b0) * beat, g, pan, rv)
    box = lambda n, d: Y.box(n, max(1.3, d * 2), 0.66); cel = lambda n, d: X.celesta(n, max(1.1, d * 1.8), 0.7); pia = lambda n, d: Y.piano(n, max(1.4, d * 1.7), 0.66)
    st = lambda cut, g=1.0: (lambda n, d: Y.strings([n, n + 12], d + 0.10, cut, 0.05, 0.12) * g)
    # ---- 1. he falls out of the sky (0 - 4.2): everything tumbles down, a blow, silence, then a cheeky pop
    for i, n in enumerate(range(98, 74, -2)): A(Y.box(n, 0.5, 0.65), 0.03 + i * 0.115, 0.62, (-1) ** i * 0.45, 0.35)
    A(Y.strings([64, 68, 71, 74], 1.42, 3200, 0.03, 0.04, trem=12), 0.0, 0.62); A(Y.strings([40, 52], 1.42, 1100, 0.03, 0.04), 0.0, 0.7)
    for i, t in grid(0.02, 1.40, 0.115): sl(t, 0.8, 0.35 * (-1) ** i); A(Y.spicc(52 - i // 3, 0.11, 0.9, 2400), t, 0.7)
    A(Y.taiko(48, 1.3), HIT, 1.0, rv=0.35); A(Y.horns([40, 46, 52], 0.55, 1700, 0.01, 0.35), HIT, 0.8, rv=0.3); A(Y.crash(1.8), HIT, 0.4)
    for n, t in ((72, POP), (76, POP + 0.10), (79, POP + 0.20), (84, POP + 0.32)): A(Y.pizz(n, 0.35), t, 0.85); A(Y.xylo(n + 12), t, 0.45, 0.3)
    for n, t in ((67, 3.56), (66, 3.72), (65, 3.88)): A(Y.reed(n - 12, 0.15, 0.7), t, 0.6, -0.2, 0.25); A(Y.pizz(n - 24, 0.35), t, 0.7)
    # ---- 2a. Santa is hurt (4.2 - 7.6): limping pizzicato and a sighing clarinet, A minor
    q = 0.425
    for i, t in grid(4.25, 7.6, q): r = (45, 52, 45, 51, 41, 48, 40, 47)[i % 8]; A(Y.pizz(r, 0.5, 0.95), t, 0.9); (i % 2) and A(Y.strings([57, 60, 64] if i < 4 else [53, 57, 60], 0.12, 1900, 0.01, 0.05), t, 0.42)
    for n, b, d in ((76, 0, 0.8), (75, 1, 0.4), (76, 1.5, 0.4), (72, 2, 1.2), (69, 3.5, 0.45), (77, 4, 0.8), (76, 5, 0.4), (74, 5.5, 0.4), (71, 6, 1.4)): A(Y.reed(n - 12, d * q * 1.05, 0.7), 4.25 + b * q, 0.62, -0.25, 0.3); A(Y.box(n, 1.0, 0.4), 4.25 + b * q, 0.35, 0.3, 0.4)
    # ---- 2b. one gift left (7.6 - 10.2): the box brings hope
    for ch, t, d in (([53, 60, 65, 69], 7.65, 1.25), ([55, 62, 65, 71], 8.9, 1.35)): A(Y.strings(ch, d + 0.1, 1700, 0.25, 0.2), t, 0.55, rv=0.35); A(Y.pizz(ch[0] - 12, 0.6), t, 0.8)
    for i, n in enumerate((65, 69, 72, 77, 81, 77, 72, 69)): A(X.harp(n), 7.65 + i * 0.156, 0.42, 0.3, 0.35)
    for i, n in enumerate((67, 71, 74, 77, 79, 83, 86, 89, 91)): A(X.celesta(n, 1.4), PULL + 0.04 + i * 0.075, 0.62, -0.3 + 0.07 * i, 0.5)
    # ---- 2c. before sunrise! (10.2 - 12.85): the clock starts to push
    for i, t in grid(10.2, 12.8, 0.1625): r = ((57, 57, 60, 57), (53, 53, 57, 53), (55, 55, 59, 55), (52, 52, 56, 52))[min(3, int((t - 10.2) / 0.65))][i % 4]; A(Y.spicc(r, 0.14, 0.95 if i % 4 == 0 else 0.65, 2600), t, 0.8, -0.25); A(Y.spicc(r - 12, 0.14, 0.75, 1500), t, 0.6, 0.25); (i % 4 == 0) and A(Y.taiko(56, 0.6), t, 0.5 + 0.05 * i / 4); (i % 2 == 0) and A(Y.tick(i % 4 == 0), t, 0.13, 0.35, 0.3)
    for ch, t in (([57, 64, 69, 72], 10.2), ([53, 60, 69, 72], 10.85), ([55, 62, 67, 74], 11.5), ([52, 59, 68, 76], 12.15)): A(Y.horns(ch[:3], 0.6, 1900, 0.03, 0.10), t, 0.45); A(Y.strings([ch[3], ch[3] + 12], 0.66, 3400, 0.05, 0.1), t, 0.42)
    # ---- 2d. the bell (12.9 - 16.8): wonder, floating, no beat
    A(Y.strings([53, 60, 64, 71], 2.1, 1900, 0.5, 0.4), 12.85, 0.6, rv=0.45); A(Y.strings([55, 62, 66, 71], 1.95, 2100, 0.4, 0.25), 14.85, 0.6, rv=0.45); A(Y.choir([64, 71], 3.6, 'o', 0.9, 0.5), 13.0, 0.42, rv=0.55)
    for i, n in enumerate((77, 84, 88, 95, 91, 88, 84, 83, 79, 86, 90, 95, 98, 95, 90, 86)): A(X.celesta(n, 1.3, 0.6), 12.95 + i * 0.235, 0.52, 0.5 * np.sin(i * 1.3), 0.5)
    A(X.handbell(83, 1.6, 0.5), WINK, 0.42, 0.2, 0.5)
    # ---- 2e. nothing. Silence is the joke; a small shrug at the end
    for n, t, d in ((70, 20.10, 0.17), (69, 20.32, 0.17), (68, 20.54, 0.17), (67, 20.76, 0.5)): A(Y.reed(n - 12, d, 0.85), t, 0.75, 0, 0.25); A(Y.pizz(n - 24, 0.4), t, 0.8)
    A(Y.pizz(43, 0.4), CLIP, 0.9); A(Y.pizz(55, 0.4), CLIP + 0.16, 0.8); A(Y.xylo(91), CLIP + 0.16, 0.4, 0.3)
    # ---- 3a. off he goes (21.9 - 23.85), brave little walk with sleigh bells
    for i, t in grid(21.92, 23.8, 0.24): A(Y.pizz((48, 55, 52, 55, 45, 52, 43, 50)[i % 8], 0.45), t, 0.85); sl(t, 0.55 if i % 2 == 0 else 0.32)
    for n, t in ((76, 21.92), (79, 22.16), (84, 22.40), (83, 22.88), (81, 23.12), (79, 23.36), (76, 23.60)): A(Y.reed(n - 12, 0.2, 0.6), t, 0.42, -0.3, 0.25); A(Y.box(n, 0.8, 0.5), t, 0.5, 0.3, 0.35)
    # ---- 3b. the blizzard (23.85 - 28.9)
    A(Y.taiko(44, 1.4), GUST, 0.95, rv=0.4); A(Y.drone(33, 5.4, 0.3, 0.8, 230), GUST, 1.0); A(Y.horns([33, 40, 45], 1.4, 1200, 0.02, 0.8), GUST, 0.7, rv=0.35)
    for ch, t in (([57, 60, 64, 69], 23.9), ([56, 60, 65, 68], 25.2), ([55, 58, 62, 67], 26.5), ([53, 56, 60, 64], 27.7)): A(Y.strings(ch, 1.45, 2200, 0.2, 0.25, trem=9), t, 0.62, rv=0.35)
    for i, t in grid(24.3, 28.8, 0.1625): r = (45, 44, 43, 41)[min(3, int((t - 23.9) / 1.3))]; A(Y.spicc(r + (0, 0, 12, 0, 3, 0, 12, 0)[i % 8], 0.15, 0.9 if i % 4 == 0 else 0.6, 1700), t, 0.75, 0.3 * np.sin(i), 0.15); (i % 4 == 0) and A(Y.taiko(50, 0.6), t, 0.55, 0, 0.2); (i % 4 == 2) and A(Y.tick(i % 8 == 2), t, 0.14, 0.4, 0.3)
    # ---- 3c. something moves (28.9 - 31.4)
    A(Y.strings([76, 77], 2.4, 2800, 0.5, 0.4, trem=7), 28.95, 0.26, rv=0.4); A(Y.drone(33, 2.6, 0.4, 0.6), 28.9, 0.55)
    for n, t in ((45, 29.35), (46, 29.80), (45, MOVE), (51, MOVE + 0.42)): A(Y.pizz(n, 0.5), t, 0.9, 0, 0.3)
    # ---- 3d. a little fawn is freezing (31.4 - 34.5): piano alone, slow; then the clock comes back (34.5 - 37.6)
    for t, lh, rh in ((31.45, (45, 52), (64, 72, 71, 69)), (33.0, (41, 48), (64, 69, 72, 67))):
        for k, n in enumerate(lh): A(Y.piano(n, 2.4, 0.62), t + 0.03 * k, 0.78, -0.25, 0.35)
        for k, n in enumerate(rh): A(Y.piano(n, 2.0, 0.58), t + 0.38 * k, 0.82, 0.2, 0.4)
    A(Y.strings([57, 60, 64], 1.7, 1100, 0.6, 0.4), 31.45, 0.32, rv=0.4); A(Y.strings([53, 57, 60, 64], 1.7, 1200, 0.5, 0.4), 33.0, 0.36, rv=0.4)
    for t, lh, rh, ch in ((34.55, (38, 45), (65, 69, 74, 72), [50, 57, 65]), (36.05, (40, 47), (64, 68, 71, 74), [52, 56, 62])):
        for k, n in enumerate(lh): A(Y.piano(n, 2.3, 0.66), t + 0.03 * k, 0.78, -0.25, 0.35)
        for k, n in enumerate(rh): A(Y.piano(n, 1.9, 0.6), t + 0.375 * k, 0.78, 0.2, 0.4)
        A(Y.strings(ch, 1.7, 1500, 0.5, 0.25), t, 0.46, rv=0.35)
    for i, t in grid(34.6, 37.6, 0.375): A(Y.tick(i % 2 == 0), t, 0.13 + 0.01 * i, -0.35, 0.3)
    # ---- 3e. but Ohm chooses to help (37.65): warm, and it grows until the bell rings
    A(Y.piano(64, 1.6, 0.5), 37.75, 0.6, 0.1, 0.4)
    for t, d, r, ch in ((38.62, 1.1, 41, [57, 60, 65, 69]), (39.72, 0.95, 43, [59, 62, 67, 71]), (40.67, 1.45, 43, [60, 62, 67, 74])): A(Y.strings(ch, d + 0.15, 2300 + 500 * (t > 39.5), 0.12, 0.15), t, 0.72, rv=0.35); A(Y.piano(r, 1.6, 0.7), t, 0.8, -0.2, 0.3); A(Y.horns([r + 12, ch[0]], d, 1400, 0.1, 0.15), t, 0.34)
    for i, t in grid(38.62, 42.1, 0.155): n = ((65, 69, 72, 77), (67, 71, 74, 79), (67, 72, 74, 79))[0 if t < 39.72 else 1 if t < 40.67 else 2][i % 4]; A(Y.piano(n, 1.0, 0.45 + 0.008 * i), t, 0.55, 0.25, 0.3); (t > 40.6) and A(X.celesta(n + 12, 1.0, 0.5), t, 0.45, -0.3, 0.45)
    A(Y.rise(1.1, 300, 6000), 41.06, 0.4, rv=0.25); A(Y.crash(1.6)[::-1], RING - 1.6, 0.4)
    # ---- 3f. it rings by itself (42.16 - 44.4)
    for ch, t, d in (([48, 60, 64, 67, 72], RING, 1.15), ([53, 60, 65, 69, 72], RING + 1.1, 1.25)): A(Y.strings(ch + [ch[-1] + 12], d + 0.2, 3400, 0.04, 0.3), t, 0.9, rv=0.4); A(Y.choir([c + 12 for c in ch[1:4]], d + 0.2, 'a', 0.08, 0.3), t, 0.85, rv=0.5); A(Y.horns(ch[:3], d, 1900, 0.03, 0.25), t, 0.5, rv=0.3)
    A(Y.taiko(50, 1.4), RING, 0.95, rv=0.4); A(Y.crash(), RING, 0.5, 0.2)
    for i, n in enumerate((84, 88, 91, 96, 100, 96, 91, 88, 84, 89, 93, 96, 101, 96, 93, 89)): A(X.celesta(n, 1.4, 0.62), RING + 0.10 + i * 0.135, 0.5, 0.5 * np.sin(i), 0.5)
    # ---- 4a. it was never broken (44.4 - 48): the friend theme for the first time
    tune(cel, 44.42, 0.45, 0, 8, 0.95, 12, 0.2, 0.45); tune(st(2300), 44.42, 0.45, 0, 8, 0.40, 0, -0.1, 0.35)
    for k, (r, ch) in enumerate(((48, [60, 64, 67]), (45, [57, 60, 64]))):
        A(Y.strings(ch, 1.95, 1500, 0.2, 0.3), 44.42 + 1.8 * k, 0.55, rv=0.35)
        for i in range(8): A(X.harp((r, ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1], ch[0])[i], 1.2, 0.7), 44.42 + 1.8 * k + i * 0.225, 0.50, -0.3, 0.3)
    # ---- 4b. the fawn gets up, floats ... (48 - 50.58): climbing, drums join
    for t, d, ch in ((48.02, 0.66, [53, 57, 60, 65]), (48.68, 0.67, [55, 59, 62, 67]), (49.35, 0.62, [57, 60, 64, 69]), (49.97, 0.62, [59, 62, 67, 71])): A(Y.strings(ch + [ch[-1] + 12], d + 0.08, 2400 + 1400 * (t - 48) / 2, 0.06, 0.08), t, 0.70, rv=0.3); A(Y.horns(ch[:3], d, 1500 + 500 * (t - 48), 0.05, 0.08), t, 0.42)
    for i, t in grid(48.02, 50.5, 0.0825): n = (65, 69, 72, 77, 67, 71, 74, 79, 69, 72, 76, 81, 71, 74, 79, 83)[(i % 4) + 4 * min(3, int((t - 48.02) / 0.65))]; A(Y.box(n + 12 * ((i // 4) % 2), 0.7, 0.5), t, 0.5, 0.5 * np.sin(i * 0.7), 0.4)
    for k in np.linspace(0, 1, 22) ** 0.8: A(Sn, 49.35 + 1.18 * k, 0.10 + 0.42 * k, 0, 0.15); A(Y.taiko(60, 0.3), 49.35 + 1.18 * k, 0.08 + 0.35 * k)
    A(Y.crash(), GO, 0.65, 0.2); A(Y.taiko(46, 1.4), GO, 1.0, rv=0.35); A(Y.strings([55, 62, 67, 71, 74, 79], 1.05, 4200, 0.02, 0.06), GO, 0.85); A(Y.horns([43, 55, 62, 67], 1.02, 2600, 0.01, 0.06), GO, 0.75); A(Y.rise(1.0, 250, 6500), GO, 0.42)
    # ---- 4c. above the clouds (51.62 - 57.1): the theme at full speed. 150 beats a minute
    b = 0.4; A(Y.crash(), CLOUD, 0.7, -0.2); A(Y.taiko(46, 1.2), CLOUD, 1.0, rv=0.3)
    for i, n in enumerate((67, 69, 71, 72, 74, 76, 77, 79)): A(Y.strings([n, n + 12], 0.13, 4800, 0.01, 0.04), CLOUD + 0.1 * i, 0.7); A(Y.horns([n - 12], 0.11, 2600, 0.01, 0.04), CLOUD + 0.1 * i, 0.5); A(Y.box(n + 12, 0.6, 0.6), CLOUD + 0.1 * i, 0.5, 0.3)
    prog = [(CLOUD, 2, 43, [55, 59, 62, 65]), (MOON, 2, 48, [55, 60, 64, 67]), (MOON + 2 * b, 2, 45, [57, 60, 64, 69]), (MOON + 4 * b, 1, 41, [57, 60, 65, 69]), (DIVE, 2, 41, [57, 60, 65, 69]), (DIVE + 2 * b, 2, 43, [59, 62, 67, 71]), (DIVE + 4 * b, 2.75, 45, [57, 60, 64, 69])]
    for t, n, r, ch in prog:
        d = n * b; soft = 0.6 if t > 55.9 else 1.0; A(Y.strings(ch + [c + 12 for c in ch[1:]], d + 0.06, 3600, 0.02, 0.08), t, 0.80 * soft, rv=0.25); A(Y.horns([r, ch[0], ch[2]], d, 2100, 0.02, 0.08), t, 0.55 * soft); (t >= MOON) and A(Y.choir([c + 12 for c in ch[:3]], d + 0.1, 'a', 0.05, 0.15), t, 0.75 * soft, rv=0.4)
        for i, u in grid(t, t + d, b / 2): A(S.bass(r - 12 + (12 if i % 2 else 0), 0.17, 620), u, 0.55 * soft)
    for n, u, d in ((79, 0, .5), (88, .5, .5), (86, 1, .25), (84, 1.25, .25), (86, 1.5, .5), (84, 2, .75), (81, 2.75, .25), (88, 3, 1), (89, 4, .5), (91, 4.5, .5)): A(Y.horns([n - 12, n - 24], d * b, 3200, 0.015, 0.06, 0.95), MOON + u * b, 0.80, 0.1, 0.25); A(Y.strings([n, n - 12], d * b + 0.05, 4800, 0.02, 0.06), MOON + u * b, 0.55, -0.1, 0.3); A(Y.box(n + 12 if n < 90 else n, 0.9, 0.6), MOON + u * b, 0.5, 0.3, 0.4)
    for i, n in enumerate((93, 91, 89, 88, 86, 84, 83, 81, 83, 86, 89, 91, 89, 86, 83, 79)): A(Y.strings([n, n - 12], 0.12, 4600, 0.01, 0.04), DIVE + 0.1 * i, 0.55 * (1 - 0.02 * i)); A(Y.box(n, 0.6, 0.55), DIVE + 0.1 * i, 0.5, -0.3, 0.35)
    for i, n in enumerate((84, 83, 81, 79, 77, 76, 74, 72, 71, 69)): A(Y.box(n, 0.8, 0.5), DIVE + 1.6 + 0.11 * i, 0.5, 0.4 - 0.08 * i, 0.4)
    for i, t in grid(CLOUD, DIVE + 1.6, b / 2):
        s = i % 4; sl(t, 0.75 if i % 2 == 0 else 0.45); (s in (0, 3)) and A(K, t, 0.95, rv=0.04); (s == 2) and A(Sn, t, 0.6, 0.05, 0.18); (s == 2) and A(C, t, 0.35, -0.1, 0.2); A(Y.shaker(), t + b / 4, 0.4, -0.35)
    A(Y.crash(), MOON, 0.6, 0.25); A(X.tubular(72, 2.5), MOON, 0.42, -0.25, 0.4); A(X.tubular(76, 2.5), MOON + 2 * b, 0.36, 0.25, 0.4)
    # ---- 5a. the last house (57.12 - 59.35): snow settles, a warm light
    for ch, t, d in (([53, 60, 64, 67], 57.25, 0.85), ([48, 55, 64, 67, 74], 58.05, 1.45)): A(Y.strings(ch, d + 0.2, 1700, 0.25, 0.25), t, 0.62, rv=0.4)
    for i, n in enumerate((72, 76, 79, 84, 79, 76, 88, 84, 79, 76)): A(X.celesta(n, 1.3, 0.6), 57.3 + i * 0.2, 0.55, 0.4 * np.sin(i), 0.45)
    # ---- 5b. wait ... (59.35 - 62.05): the music trips over
    for n, t in ((64, 59.62), (63, 59.80), (62, 59.98)): A(Y.pizz(n, 0.3), t, 0.85); A(Y.pizz(n - 24, 0.4), t, 0.6)
    A(Y.horns([39, 45, 51], 0.42, 1900, 0.005, 0.2), BOX, 0.85, rv=0.3); A(Y.taiko(52, 0.9), BOX, 0.95, rv=0.25); A(Y.pizz(51, 0.5), BOX, 0.9)
    for n, t, d in ((67, 61.36, 0.15), (72, 61.54, 0.32)): A(Y.reed(n, d, 0.8), t, 0.62, 0.1, 0.25); A(Y.xylo(n + 12), t, 0.4, 0.3)
    # ---- 5c. the name (62.05 - 64.8): held breath, then a shiver of light
    A(Y.strings([64, 71], 1.75, 1900, 0.5, 0.1, trem=6), 62.05, 0.34, rv=0.4); A(Y.strings([45, 52, 60], 1.7, 900, 0.5, 0.2), 62.05, 0.5, rv=0.35)
    for n, t in ((88, 62.2), (83, 62.6), (84, 63.0), (79, 63.35)): A(Y.box(n, 1.5, 0.55), t, 0.6, 0.2, 0.5)
    A(Y.strings([53, 60, 64, 67, 76], 1.25, 2600, 0.06, 0.25), READ, 0.75, rv=0.45); [A(X.celesta(n, 1.5, 0.65), READ + i * 0.07, 0.58, -0.3 + 0.1 * i, 0.5) for i, n in enumerate((77, 81, 84, 88, 91, 96))]
    # ---- 5d. open it (64.8 - 66.5): upward, brighter and brighter
    A(Y.strings([55, 60, 62, 67], 1.75, 2200, 0.4, 0.06), 64.8, 0.62, rv=0.35)
    for i, t in grid(64.85, 66.48, 0.1): A(X.celesta((67, 72, 74, 79, 84, 86, 91, 96)[i % 8] + (0 if i < 8 else 5), 1.0, 0.45 + 0.02 * i), t, 0.52, 0.5 * np.sin(i * 0.9), 0.45)
    A(Y.rise(1.2, 400, 5200, False), 65.3, 0.22)
    # ---- 5e. one old letter (66.53): a music box, all alone. Then the memory, one octave higher
    tune(box, IN + 0.02, 0.4, 0, 8, 1.0, 12, 0.1, 0.45)
    for t, n in ((IN + 0.02, 60), (IN + 0.82, 67), (IN + 1.62, 57), (IN + 2.42, 64)): A(Y.box(n, 1.8, 0.5), t, 0.7, -0.2, 0.45)
    A(Y.strings([60, 64, 67], 1.6, 900, 0.5, 0.5), 68.2, 0.22, rv=0.4)
    tune(box, MEM, 0.475, 8, 12, 0.95, 24, 0.15, 0.6); A(Y.strings([65, 69, 72, 76], 2.0, 1500, 0.5, 0.35), MEM, 0.42, rv=0.55); A(Y.choir([69, 76], 1.9, 'o', 0.5, 0.4), MEM, 0.40, rv=0.6)
    # ---- 5f. "just one friend" (71.62 - 76.4): piano, almost nothing
    for t, lh, rh in ((71.75, (43, 50), (62, 67, 71, 74)), (72.62, (45, 52), (64, 67, 72))): [A(Y.piano(n, 2.2, 0.55), t + 0.03 * k, 0.7, -0.25, 0.4) for k, n in enumerate(lh)]; [A(Y.piano(n, 2.0, 0.5), t + 0.2 * k, 0.68, 0.2, 0.42) for k, n in enumerate(rh)]
    for k, n in enumerate((41, 48, 57, 60, 64, 67)): A(Y.piano(n, 2.6, 0.62), WORD + 0.025 * k, 0.72, -0.25 + 0.1 * k, 0.45)
    A(Y.box(88, 2.0, 0.6), WORD + 0.03, 0.62, 0.25, 0.55); A(Y.box(84, 2.0, 0.5), WORD + 0.42, 0.55, 0.25, 0.55); A(Y.strings([53, 57, 60, 64], 1.7, 1000, 0.6, 0.6), WORD, 0.34, rv=0.45)
    for t, lh, rh in ((74.95, (38, 45), (65, 69, 72, 76)), (75.75, (43, 50), (65, 69, 71, 74))): [A(Y.piano(n, 2.0, 0.6), t + 0.03 * k, 0.74, -0.25, 0.4) for k, n in enumerate(lh)]; [A(Y.piano(n, 1.8, 0.55), t + 0.19 * k, 0.72, 0.2, 0.42) for k, n in enumerate(rh)]
    A(Y.strings([50, 57, 65, 69], 0.95, 1300, 0.4, 0.2), 74.95, 0.42, rv=0.4); A(Y.strings([55, 62, 65, 71], 0.95, 2000, 0.3, 0.1), 75.75, 0.62, rv=0.4); A(Y.crash(1.2)[::-1], FRIEND - 1.2, 0.22)
    # ---- 5g. he is right here (76.51 - 79.4): the whole orchestra plays the theme, the sun comes in
    b2 = 0.3625; tune(st(3600), FRIEND, b2, 0, 8, 0.80, 12, 0.1, 0.35); tune(st(2600), FRIEND, b2, 0, 8, 0.55, 0, -0.1, 0.35); tune(lambda n, d: Y.horns([n - 12], d, 2300, 0.03, 0.08), FRIEND, b2, 0, 8, 0.45, 0, 0.15, 0.3); tune(cel, FRIEND, b2, 0, 8, 0.5, 24, 0.3, 0.5)
    for k, (r, ch) in enumerate(((48, [55, 60, 64, 67]), (45, [57, 60, 64, 69]))):
        t = FRIEND + 4 * b2 * k; A(Y.strings(ch, 4 * b2 + 0.25, 2200, 0.08, 0.3), t, 0.72, rv=0.35); A(Y.choir([c + 12 for c in ch[:3]], 4 * b2 + 0.3, 'a', 0.15, 0.35), t, 0.78, rv=0.5); A(Y.horns([r, r + 7], 4 * b2, 1200, 0.05, 0.25), t, 0.45); A(Y.piano(r - 12, 2.4, 0.7), t, 0.7, 0, 0.25)
        for i in range(8): A(Y.piano((ch + [c + 12 for c in ch])[(0, 2, 4, 5, 6, 5, 4, 2)[i]], 1.4, 0.5), t + i * b2 / 2, 0.45, 0.25, 0.35)
    A(Y.taiko(52, 1.4), FRIEND, 0.6, rv=0.4); A(Y.crash(), FRIEND, 0.34, 0.2)
    # ---- 6a. Christmas morning (79.4 - 81.56)
    e = 0.43633
    def morning(t0, t1, g=1.0, prg=((48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 65]))):
        for i, t in grid(t0, t1, e / 2):
            r, ch = prg[(i // 4) % 4]; (i % 2 == 0) and A(Y.pizz(r + (0, 7)[(i // 2) % 2], 0.5, 0.95), t, 0.85 * g); (i % 2) and [A(Y.pizz(n + 12, 0.25, 0.55), t, 0.42 * g, p) for n, p in zip(ch, (-0.4, 0, 0.4))]; sl(t, (0.5 if i % 2 == 0 else 0.3) * g)
    morning(79.42, 81.5)
    for n, k in ((79, 0), (84, 1), (88, 2), (86, 3), (84, 4), (81, 5), (84, 6), (79, 7), (81, 8), (86, 9)): A(Y.box(n, 0.9, 0.6), 79.42 + k * e / 2, 0.62, 0.25, 0.35); (k % 2 == 0) and A(Y.reed(n - 12, 0.2, 0.5), 79.42 + k * e / 2, 0.36, -0.3, 0.25)
    # ---- 6b. he can dance after all: polka until he is caught
    for i, t in grid(DANCE, CAUGHT - 0.03, e / 2):
        r, ch = ((48, [60, 64, 67]), (43, [59, 62, 67]))[i // 4 % 2]; (i % 2 == 0) and (A(Y.pizz(r - (5 if (i // 2) % 2 else 0), 0.4, 1.0), t, 0.95), A(S.bass(r - 12, 0.18, 520), t, 0.5), A(K, t, 0.9, rv=0.04))
        if i % 2: [A(Y.reed(n, 0.12, 0.7), t, 0.45, p, 0.15) for n, p in zip(ch, (-0.4, 0, 0.4))]; A(Y.horns(ch, 0.12, 2200, 0.008, 0.04), t, 0.35); A(C, t, 0.40, 0.1, 0.15)
        sl(t, 0.8); sl(t + e / 4, 0.5)
    for i, n in enumerate((84, 88, 91, 88, 96, 91, 88, 91, 86, 91, 95, 91, 98, 95, 91, 86)): A(Y.box(n, 0.5, 0.75), DANCE + i * e / 4, 0.72, 0.3, 0.25); A(Y.xylo(n - 12), DANCE + i * e / 4, 0.4, -0.3); A(Y.reed(n - 12, 0.10, 0.6), DANCE + i * e / 4, 0.35, 0, 0.15)
    for n, t in ((64, 83.95), (63, 84.07), (61, 84.18)): A(Y.pizz(n, 0.25), t, 0.8); A(Y.pizz(n - 12, 0.3), t, 0.6)
    # ---- 6c. Merry Christmas! (84.98 - 86.72)
    f = 0.435; A(Y.rise(0.42, 300, 5200), 84.55, 0.35); [A(Y.taiko(70, 0.3), 84.62 + 0.06 * k, 0.15 + 0.10 * k) for k in range(6)]
    for k, (r, ch) in enumerate(((48, [55, 60, 64, 67]), (41, [57, 60, 65, 69]), (43, [59, 62, 67, 71]), (48, [60, 64, 67, 72]))):
        t = SKY + k * f; A(Y.strings(ch + [c + 12 for c in ch], f + (0.1 if k < 3 else 0.5), 3800, 0.02, 0.08 if k < 3 else 0.4), t, 0.85, rv=0.3); A(Y.horns([r, ch[0], ch[1], ch[2]], f + (0 if k < 3 else 0.35), 2600, 0.012, 0.08 if k < 3 else 0.3), t, 0.72); A(Y.choir([c + 12 for c in ch[:3]], f + 0.15 + (0.3 if k == 3 else 0), 'a', 0.03, 0.2), t, 0.85, rv=0.45); A(K, t, 0.95, rv=0.05); A(X.tubular((72, 77, 79, 84)[k], 2.4), t, 0.55, 0.3 * (-1) ** k, 0.35); A(Sn, t + f / 2, 0.4, 0, 0.2)
    for n, u, d in ((79, 0, .5), (84, .5, .5), (81, 1, .5), (84, 1.5, .5), (83, 2, .5), (86, 2.5, .5), (88, 3, 1.6)): A(Y.horns([n - 12, n - 24], d * f, 3200, 0.012, 0.06, 0.95), SKY + u * f, 0.75, 0.1, 0.25); A(Y.box(n + 12, 1.0, 0.6), SKY + u * f, 0.5, -0.2, 0.4)
    for i, t in grid(SKY, 86.6, f / 4): sl(t, 0.7 if i % 2 == 0 else 0.4)
    A(Y.crash(), SKY, 0.65, -0.2); A(Y.crash(), SKY + 3 * f, 0.5, 0.2)
    # ---- 6d. what would you ask for? (86.72 - 89.6)
    morning(86.76, 88.66, 0.8); tune(cel, 86.76, e / 2, 0, 8, 0.85, 12, 0.2, 0.4)
    A(Y.strings([55, 60, 62, 67, 74], 0.95, 2300, 0.08, 0.2), 88.72, 0.62, rv=0.45); A(X.celesta(91, 1.4), 88.74, 0.7, 0.2, 0.5); A(X.celesta(98, 1.6), 88.95, 0.6, 0.3, 0.5)
    # ---- 6e. the end (89.62 - 92.4)
    for t, d, r, ch in ((LAST, 0.58, 41, [57, 60, 65, 69]), (LAST + 0.58, 0.58, 43, [59, 62, 67, 71]), (LAST + 1.16, 0.57, 43, [59, 65, 67, 74]), (BELL, 1.05, 48, [55, 60, 64, 67, 72])):
        A(Y.strings(ch + [c + 12 for c in ch], d + (0.08 if t < BELL else 0.1), 3600, 0.02, 0.08 if t < BELL else 0.75), t, 0.80, rv=0.3); A(Y.horns([r, ch[0], ch[1], ch[2]], d, 2400, 0.015, 0.08 if t < BELL else 0.7), t, 0.66); A(Y.choir([c + 12 for c in ch[:3]], d + 0.1, 'a', 0.03, 0.15 if t < BELL else 0.7), t, 0.75, rv=0.45); A(K, t, 0.95, rv=0.05)
        if t < BELL: A(K, t + 0.29, 0.7, rv=0.04); A(Sn, t + 0.29, 0.45, 0, 0.15)
    for n, t, d in ((77, LAST, .28), (81, LAST + .29, .28), (79, LAST + .58, .28), (83, LAST + .87, .28), (86, LAST + 1.16, .28), (83, LAST + 1.45, .26), (84, BELL, .95)): A(Y.horns([n - 12, n - 24], d, 3200, 0.012, 0.06 if t < BELL else 0.6, 0.95), t, 0.72, 0.1, 0.25); A(Y.box(n + 12, 1.0, 0.65), t, 0.55, -0.2, 0.4)
    for i, t in grid(LAST, BELL, 0.145): sl(t, 0.75 if i % 2 == 0 else 0.42)
    A(Y.crash(), LAST, 0.5, 0.2); A(Y.crash(), BELL, 0.65, -0.2); A(Y.taiko(48, 1.3), BELL, 0.9, rv=0.3); A(X.tubular(72, 2.0), BELL, 0.55, 0.2, 0.35)
    x = m.out(2.2, 5400)
    # ---- the music stops dead on jokes and shocks, and each part gets its own loudness (dB RMS, before the -14 dB mix level)
    cut = [(0, 1), (HIT + 0.5, 1), (HIT + 0.95, 0), (POP - 0.05, 0), (POP - 0.02, 1), (4.12, 1), (4.2, 0.2), (4.24, 1), (16.78, 1), (16.90, 0), (20.05, 0), (20.08, 1), (21.45, 1), (21.75, 0.4), (21.88, 1), (59.28, 1), (59.36, 0), (59.58, 0), (59.60, 1), (60.20, 1), (60.30, 0), (60.40, 0), (60.41, 1), (61.95, 1), (62.05, 0.6), (62.2, 1), (66.46, 1), (66.52, 0), (66.54, 0), (66.545, 1), (81.52, 1), (81.57, 0.1), (81.59, 1), (CAUGHT - 0.02, 1), (CAUGHT + 0.03, 0), (83.90, 0), (83.93, 1), (84.24, 1), (84.32, 0), (84.52, 0), (84.55, 1), (92.0, 1), (TOTAL - 0.03, 0), (TOTAL, 0)]
    tt = np.arange(N) / SR; x *= np.interp(tt, *zip(*cut)).astype(np.float32)
    parts = [(0, 1.44, -18), (1.44, 2.1, -17), (2.95, 4.2, -21), (4.25, 7.6, -21), (7.6, 10.2, -20.5), (10.2, 12.85, -18.5), (12.85, 16.8, -21), (20.08, 21.7, -21.5), (21.9, 23.85, -20), (23.85, 28.9, -18.5), (28.9, 31.4, -24), (31.4, 34.5, -21.5), (34.5, 37.6, -20.5), (37.65, 38.6, -24), (38.6, 40.6, -19.5), (40.6, 42.16, -18), (42.16, 44.4, -15.5), (44.4, 48.0, -20), (48.0, 49.35, -19), (49.35, 50.58, -17), (50.58, 51.62, -15.5), (51.62, 56.0, -14.5), (56.0, 57.1, -18.5), (57.2, 59.3, -21), (59.6, 60.2, -22), (60.41, 61.0, -19), (61.3, 62.0, -22), (62.05, 63.69, -23), (63.69, 64.8, -19.5), (64.8, 66.5, -19.5), (66.55, 69.72, -21.5), (69.72, 71.62, -21.5), (71.62, 73.65, -22.5), (73.65, 74.9, -21.5), (74.95, 76.45, -20.5), (76.51, 79.4, -15.5), (79.42, 81.5, -20), (81.6, 83.36, -16), (83.93, 84.3, -22), (84.55, 84.98, -19), (84.98, 86.72, -15.5), (86.76, 88.7, -20.5), (88.72, 89.6, -21), (89.62, 91.35, -16.5), (91.35, 92.3, -16)]
    pts = []
    for a, b_, want in parts:
        seg = x[:, int(a * SR):int(b_ * SR)]; r = np.sqrt(np.mean(seg ** 2)) + 1e-9; g = db(want) / r; e_ = min(0.02, (b_ - a) / 4); pts += [(a + e_, g), (b_ - e_, g)]
    x *= np.exp(np.interp(tt, [p[0] for p in pts], [np.log(p[1]) for p in pts])).astype(np.float32)
    return np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.28 * np.tanh((np.abs(x) - 0.7) / 0.28)), x).astype(np.float32)


# ================================================================ sound effects
def give_way(C, vo, y):
    """While the voice speaks, the effects step back only where speech lives (300 - 4000 Hz), checked every 20 ms, until the voice stands
    12 dB above them. Lows and highs drop just a little, and not at all on the biggest hits, so a crash keeps its weight but never hides a word."""
    band = np.stack([speech(y[0]), speech(y[1])]); rest = y - band; h = 960; F = N // h + 1; tf = np.arange(F) * h / SR; tt = np.arange(N) / SR; sv = speech(vo)
    p = np.pad(np.mean(band.mean(0)[:N // h * h].reshape(-1, h) ** 2, axis=1), (1, 1 + F - N // h)); e = 10 * np.log10(np.maximum(np.maximum(p[:F], p[1:F + 1]), p[2:F + 2]) + 1e-12) - 5      # loudest of 3 pieces; the effects sit at -5 dB in the mix
    cb = np.zeros(F); cr = np.zeros(F)
    for c in C:
        lv = level(sv[int(c['t'] * SR):int((c['t'] + c['d']) * SR)]); on = (tf > c['t'] - 0.07) & (tf < c['t'] + c['d'] + 0.12); margin = np.where((tf > RING - 0.05) & (tf < RING + 0.95), 7, 12)      # the magic bell may stay closer: it is a pure tone
        cb[on] = np.maximum(cb[on], np.clip(e - (lv - margin), 5.5, 30)[on]); cr[on] = 5.5
    for t, d in ((HIT, 0.5), (FALL, 0.3), (RING, 0.4), (GO, 0.3), (LAND, 0.3), (BOX, 0.2), (LIFT, 0.15), (SKY, 0.1)): cr[(tf > t - 0.04) & (tf < t + d)] = 0
    smooth = lambda g: np.convolve(np.pad(np.maximum.reduce([np.roll(g, k) for k in (-2, -1, 0, 1, 2)]), 2, 'edge'), np.ones(5) / 5, 'valid')
    return (band * db(-np.interp(tt, tf, smooth(cb))) + rest * db(-np.interp(tt, tf, np.convolve(np.pad(cr, 2, 'edge'), np.ones(5) / 5, 'valid')))).astype(np.float32)


def sfx(C, vo):
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); stp = [X.snowstep(k, h) for k, h in enumerate((0.8, 1.0, 0.9, 1.1))]
    def steps(times, g, pan=0.0, rv=0.10): [P(stp[i % 4], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    W = Y.wind(16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5):
        n = int((t1 - t0) * SR); x = x if x.ndim == 2 else np.stack([x, x]); y = np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * Y.env(n, fi, fo); P(y, t0, g, rv=0.05)
    bed(W, 0, 21.9, -25, 0.1, 0.6); bed(W, 21.7, 24.2, -22, 0.3, 0.3); bed(W, 42.6, 51.4, -26, 0.8, 0.3); bed(W, 57.2, 64.8, -26, 0.5, 0.2); bed(W, 79.5, TOTAL, -30, 0.5, 0.3)
    # 1. the sleigh comes down
    P(X.pan_move(S.sweep_filter(S.noise(1.5), lambda q: 3600 * np.exp(-q / 0.62) + 260, 1.4) * np.linspace(0.25, 1, int(1.5 * SR)) ** 1.5, -0.6, 0.15), 0.0, -4); P((np.sin(2 * np.pi * np.cumsum(np.linspace(1500, 330, int(1.42 * SR))) / SR) * Y.env(int(1.42 * SR), 0.05, 0.05)).astype(np.float32), 0.0, -22, 0.1, 0.3)
    [P(X.sleigh(0.9, i % 6), 0.02 + i * 0.075 + 0.02 * np.sin(i * 7), -9 + 0.3 * i, -0.5 + 0.035 * i) for i in range(19)]
    P(X.snowcrash(2.0), HIT, -1.5, 0.1, 0.2); P(S.impact(1.3, 1.0), HIT, -6, 0.1, 0.25); P(Y.clunk(0.8, 0.9), HIT + 0.02, -10, 0.1, 0.2); P(X.slide(1.0), HIT + 0.06, -7, 0.2); P(Y.clunk(0.65, 0.9), STOP - 0.04, -8, 0.1, 0.2); P(X.snowcrash(0.9, 8), STOP, -10)
    P(S.pop(260, 760, 0.12), POP, -7); P(S.boing(0.6), POP + 0.03, -13); P(X.snowstep(9), POP + 0.02, -8); [P(X.snowstep(20 + i, 0.4), POP + 0.42 + 0.17 * i, -17, (-1) ** i * 0.4) for i in range(4)]
    # 2. Santa, the gift, the bell that does not ring
    steps([4.27, 4.47, 4.67, 4.87], -13, -0.2); P(X.snowcrash(1.1, 7), FALL, -6, 0.1); P(S.thud(0.4), FALL, -7, 0.1); P(X.paper(0.5, 3), 8.42, -13, 0.2); P(S.pop(420, 900, 0.09), PULL, -10, 0.1); P(X.snowstep(5, 0.5), GIVE + 0.35, -14)
    P(X.handbell(95, 0.5, 0.4) * Y.env(int(0.5 * SR), 0.001, 0.42), DROP, -17, 0, 0.3); P(X.dull(1), DROP, -9); P(S.ding(), WINK + 0.17, -17, 0.1, 0.4)
    for a in (SHAKE, SHAKE2): [P(X.dull(k), a + 0.04 + 0.0924 * k, -4.5 if k % 2 == 0 else -7, 0.15 * (-1) ** k, 0.06) for k in range(8)]
    P(Y.knock(1.6), CLIP, -14)
    # 3. into the storm
    steps([22.02 + 0.42 * k for k in range(5)], -12); steps([24.3 + 0.62 * k for k in range(8)], -16, 0, 0.05)
    st = X.storm(19.2); n = st.shape[1]; e = np.interp(np.arange(n) / SR + GUST - 0.35, [23.5, 24.1, 28.6, 29.2, 31.3, 31.6, 37.5, 38.5, 41.1, RING, RING + 0.5, 43], [0, 1.0, 1.0, 0.55, 0.5, 0.36, 0.36, 0.55, 0.62, 0.62, 0.0, 0]).astype(np.float32); P(st * e, GUST - 0.35, -7, 0, 0.05); P(S.whoosh(1.0, 200, 1500, 1.0), GUST - 0.35, -9, -0.3)
    for t in (MOVE, MOVE + 0.42, 31.0): P(X.snowstep(int(t * 9), 0.5), t, -12, 0.25, 0.15)
    P(X.whimper()[:int(0.46 * SR)] * Y.env(int(0.46 * SR), 0.02, 0.06), 34.11, -14, 0.2, 0.35); P(X.whimper()[:int(0.5 * SR)] * Y.env(int(0.5 * SR), 0.02, 0.15), 37.28, -17, 0.2, 0.35)
    P(S.thud(0.35), DOWN, -8, -0.2); P(X.snowstep(6, 1.2), DOWN, -9, -0.2); [P(X.scoop(k), DIG0 + 0.03 + 0.24 * k, -8 + 0.4 * k, 0.2 * (-1) ** k, 0.08) for k in range(6)]
    P(S.shimmer(1.3, 2200, 46, 4), 41.02, -14, 0, 0.5)
    for k, (t, g) in enumerate(((RING, 0), (RING + 0.62, -4), (RING + 1.24, -7), (RING + 1.86, -10))): P(X.handbell(84, 3.0), t, -3.5 + g, 0.1, 0.5); P(X.handbell(91, 2.2, 0.6), t + 0.004, -9 + g, -0.1, 0.5)
    P(S.whoosh(1.1, 260, 3200, 1.0), RING - 0.02, -10, 0, 0.3); P(Y.sparkle(2.2, 2100, 90, 4), RING, -14, 0, 0.5)
    # 4. ring it again; the fawn stands, floats and is gone
    for k, t in enumerate((44.5, 45.15, 46.5, 47.15)): P(X.handbell(84, 1.8, 0.7), t, -15 - (k > 1), -0.1, 0.45)
    P(X.happy(), 47.64, -13, 0.25, 0.3); steps([47.98, 48.12, 48.27], -15, 0.3); P(S.magic_sweep(1.1), 48.62, -13, 0.2, 0.4); P(Y.sparkle(1.9, 1900, 70, 5), 48.7, -15, 0.2, 0.5); P(S.whoosh(0.5, 300, 1900), FLY - 0.2, -11); [P(S.whoosh(0.3, 400, 1500, 1.5), FLY + 0.25 + 0.3 * k, -17, 0.4 * (-1) ** k) for k in range(3)]
    P(S.whoosh(0.9, 240, 5200, 1.1), GO - 0.08, -4); P(X.snowcrash(1.4, 12), GO, -7); P(S.impact(1.2, 0.8), GO, -9)
    bed(X.rush(5.2), GO + 0.4, LAND, -15, 0.3, 0.12); P(S.whoosh(0.7, 3200, 420, 1.0), CLOUD - 0.12, -7); P(X.happy(), 53.3, -15, 0.2, 0.3); P(Y.sparkle(2.4, 2300, 80, 6), 52.3, -19, 0, 0.4); P(X.pan_move(S.whoosh(1.0, 2600, 380, 1.0), 0.4, -0.4), DIVE - 0.15, -7); P(X.pan_move(S.whoosh(0.8, 500, 2200, 1.0), -0.5, 0.3), 56.25, -9)
    # 5. home
    P(X.snowcrash(1.5, 15), LAND, -5, -0.1, 0.12); P(X.slide(0.7, 6), LAND + 0.05, -9); P(X.snowstep(3), 57.8, -13); P(S.pop(300, 620, 0.10), 60.18, -15); P(Y.knock(1.0), BOX, -8, 0, 0.2); P(S.whoosh(0.2, 500, 1700, 1.6), 61.24, -14)
    [P(X.scoop(20 + k), 62.80 + 0.19 * k, -8, -0.3 + 0.3 * k, 0.08) for k in range(3)]; P(S.shimmer(1.0, 2300, 36, 6), READ - 0.04, -14, 0, 0.45); P(X.handbell(91, 1.6, 0.5), READ, -17, 0, 0.5)
    bed(X.fire(7.4), 64.8, MEM + 0.15, -22, 0.3, 0.3); bed(X.fire(7.8, 9), LET, 79.4, -23, 0.3, 0.4)
    P(S.pop(260, 520, 0.12), LIFT, -9); P(X.paper(0.35, 5), LIFT - 0.18, -13); P(S.whoosh(0.7, 300, 2600, 1.0), LIFT, -13); P(Y.sparkle(1.5, 2100, 70, 7), LIFT + 0.05, -13, 0, 0.5); P(X.paper(0.6, 6), 67.22, -13); P(X.paper(0.7, 7), 68.38, -9.5, 0, 0.1)
    P(S.shimmer(0.9, 1900, 30, 8)[::-1], MEM - 0.72, -15, 0, 0.5); P(X.scribble(1.05), MEM + 0.06, -12, -0.2); P(S.shimmer(0.7, 1900, 24, 9)[::-1], LET - 0.55, -17, 0, 0.5); P(X.paper(0.4, 8), LET + 0.06, -14)
    P(X.happy(), NUZ + 0.02, -13, 0.3, 0.25); P(S.pop(500, 1100, 0.09), 76.72, -13, 0.25); P(Y.sparkle(1.3, 2400, 50, 9), 76.45, -16, 0.2, 0.5); P(S.whoosh(1.6, 200, 900, 0.8), 76.5, -19)
    # 6. morning
    P(Y.clunk(1.6, 0.3), DOOR - 0.04, -12, -0.1); P(X.creak(0.5), DOOR + 0.02, -15, -0.1); steps([79.95 + 0.255 * k for k in range(5)], -13); P(S.pop(420, 980, 0.09), 81.16, -14)
    [P(X.snowstep(40 + k, 1.2), DANCE + 0.436 * k, -8, 0.15 * (-1) ** k) for k in range(4)]; P(X.scratch(), CAUGHT - 0.02, -5, 0, 0.12); P(S.boing(0.5), CAUGHT + 0.42, -10); P(S.boing(0.4), CAUGHT + 0.70, -13); P(S.ding(), WINK2 + 0.02, -9, 0.2, 0.4); P(Y.sparkle(0.5, 3000, 12, 10), WINK2 + 0.02, -15, 0.2, 0.4)
    P(X.pan_move(S.whoosh(1.5, 420, 2100, 0.9), -0.9, 0.9), 84.72, -6); [P(X.sleigh(0.9, i % 6), 84.75 + 0.11 * i, -10, -0.8 + 0.115 * i) for i in range(15)]; P(Y.sparkle(1.6, 1900, 110, 11), 85.0, -12, 0, 0.5)
    for t in (90.0, 90.6, 91.2, 91.8): P(X.snowstep(int(t * 10) % 50, 0.6), t + 0.42, -15, 0.3); P(X.sleigh(0.8, int(t) % 6), t + 0.02, -15, 0.3)
    P(X.happy(), 90.95, -13, 0.3, 0.25); P(X.handbell(84, 1.05), BELL, -5, 0, 0.35); P(X.handbell(91, 1.0, 0.6), BELL + 0.004, -11, 0, 0.35)
    y = b.out(2.0, 5600); tt = np.arange(N) / SR; y *= np.interp(tt, [0, 92.0, TOTAL - 0.03, TOTAL], [1, 1, 0, 0]).astype(np.float32)
    y = give_way(C, vo, y)
    return np.where(np.abs(y) > 0.75, np.sign(y) * (0.75 + 0.23 * np.tanh((np.abs(y) - 0.75) / 0.23)), y).astype(np.float32)


def main():
    t0 = time.time(); C = cues(); vo = narration(C); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx, C, vo); mu, fx = jm.result(), js.result()      # both at the same time
    S.write(AUD / 'music.wav', mu.T); S.write(AUD / 'sfx_bed.wav', fx.T)
    print(f'music and sfx {time.time() - t0:.0f}s, peaks: voice {np.abs(vo).max():.2f} music {np.abs(mu).max():.2f} sfx {np.abs(fx).max():.2f}')
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made, see build_audio.py)\n0,{TOTAL},{AUD / "music.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db (self-made, see build_audio.py)\n0,{AUD / "sfx_bed.wav"},-5\n')
    if '--no-mix' in sys.argv: return
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tail', '0', '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)
    print(f'total {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
