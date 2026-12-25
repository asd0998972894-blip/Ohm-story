"""The living map: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-25_living_map/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, trimmed, x1.12, after tighten.py) + engine/episodes/living_map/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
All times are seconds on the final timeline and mirror the scene files s1.js ... s10.js; change them together.

One little tune holds the story together. It belongs to the sister (G E G A G - E D E C, a music box in her room).
Whoever follows Ohm through the jungle has the SAME tune, only slow and deep, so the music knows the answer before he does.
"""
import json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(AUD))
import map_synth as Z  # noqa: E402
from map_synth import X, Y, S, SR, env  # noqa: E402

db = Y.db
MUSIC_DB = -9.5
TOTAL = 113.0
N = int(round(TOTAL * SR))
LAND, FLOOD, SCREAM, C1, C2, DROP, HUG, FACE, RISE, ROAR = 21.1, 22.14, 31.42, 36.44, 37.0, 37.6, 47.82, 51.98, 53.55, 56.04
CATCH, SHUT1, NIGHT, INK, LINE, WAKE, POP, HOP, BITE, GULP = 73.42, 84.08, 85.4, 86.62, 90.42, 94.72, 95.24, 95.8, 96.54, 97.5
OPEN2, LEAP, SHUT2, OUT, HOME, FIVE, BURST, DL, NUDGE, SNAP = 98.62, 99.44, 100.08, 100.62, 101.26, 104.98, 106.4, 106.84, 107.42, 109.68
TUNE = [(0, 79, 1), (1, 76, .5), (1.5, 79, .5), (2, 81, 1), (3, 79, 1), (4, 76, 1), (5, 74, .5), (5.5, 76, .5), (6, 72, 2)]      # beats, note, length
TAIL = [(0, 79, 1), (1, 81, .5), (1.5, 84, .5), (2, 81, 1), (3, 79, 1), (4, 76, 1), (5, 74, 1), (6, 72, 2)]                      # the same tune, coming home


def soft(x):
    """A sound that starts or stops in the middle of a wave makes a tick: give only those a very short fade."""
    n, a, r, pk = x.shape[1], int(0.003 * SR), int(0.006 * SR), np.max(np.abs(x)) + 1e-9
    if n <= a + r: return x
    if np.max(np.abs(x[:, :2])) > 0.01 * pk: x = x.copy(); x[:, :a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    if np.max(np.abs(x[:, -2:])) > 0.003 * pk: x = x.copy(); x[:, -r:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(r) / r)
    return x


class Bus:
    """Stereo track with its own reverb send."""
    def __init__(self):
        self.d = np.zeros((2, N), np.float32); self.w = np.zeros((2, N), np.float32)

    def add(self, x, t, g=1.0, pan=0.0, rv=0.18):
        if x.ndim == 1:
            a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)]) * 1.19
        x = soft(x); i = int(round(t * SR)); s = max(0, -i); i = max(0, i); j = min(N, i + x.shape[1] - s)
        if j > i: self.d[:, i:j] += x[:, s:s + j - i] * g; self.w[:, i:j] += x[:, s:s + j - i] * (g * rv)

    def out(self, size=2.0, damp=5200, wet=1.0):
        return self.d + Y.room(self.w, size, damp) * wet


def grid(t0, t1, step):
    i = 0
    while t0 + i * step < t1 - 1e-4: yield i, t0 + i * step; i += 1


# ================================================================ narration
def cues():
    js = ROOT / 'engine/episodes/living_map/vo_cues.js'
    return json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))


def level(x):
    """Loudness of the spoken parts only (dB RMS of the louder 50 ms pieces)."""
    w = 2400; e = np.array([np.mean(x[i:i + w] ** 2) for i in range(0, max(1, len(x) - w), w)]) + 1e-12; return 10 * np.log10(np.mean(e[e > e.max() * 10 ** -2.2]))


def speech(x):
    """Keep only the band that carries speech (300 - 4000 Hz)."""
    return S.lowpass(S.highpass(x, 300), 4000)


def narration(C):
    out = np.zeros(N, np.float32); lines = [S.read(AUD / 'vo_proc' / f"{c['id']}.wav") for c in C]; lv = [level(x) for x in lines]; mid = np.median(lv)
    for c, x, l in zip(C, lines, lv): S.place(out, x * db(np.clip(0.6 * (mid - l), -1.5, 3.0)), c['t'])
    # only the few sharpest peaks are held at 0.6 (look-ahead 4 ms), so the whole mix can reach -14 LUFS without distortion
    h = 192; pk = np.max(np.abs(np.pad(out, (h, h))[np.arange(0, N + 2 * h - h, h)[:, None] + np.arange(h)[None, :]].reshape(-1, h)), axis=1); need = np.minimum(1, 0.6 / np.maximum(pk, 1e-6))
    need = np.minimum(np.minimum(need, np.roll(need, 1)), np.roll(need, -1)); g = need.copy()
    for i in range(1, len(g)): g[i] = min(need[i], g[i - 1] + (1 - g[i - 1]) * 0.055)
    gain = np.interp(np.arange(N), np.arange(len(g)) * h - h + h / 2, g).astype(np.float32); print(f'voice peaks: limiter works {100 * np.mean(gain < 0.97):.1f}% of the time, most {20 * np.log10(gain.min()):.1f} dB')
    return np.clip(out * gain, -0.66, 0.66)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, H, C, Sn = S.kick(), S.hat(), S.clap(), S.snare(); Am, F_, C_, G_, Dm, E_ = (45, [57, 60, 64]), (41, [57, 60, 65]), (48, [60, 64, 67]), (43, [59, 62, 67]), (50, [57, 62, 65]), (40, [56, 59, 64])
    def run(notes, t0, step, inst=X.harp, g=0.6, dur=1.4, rv=0.4, spread=0.5): [A(inst(n, dur), t0 + i * step, g, spread * np.sin(1.3 * i), rv) for i, n in enumerate(notes)]
    def tune(notes, t0, bt, inst, g=0.6, up=0, pan=0.0, rv=0.35, a=0, b=99, leg=0.96):                  # play the beats a <= q < b of a tune
        for q, n, d in notes:
            if a <= q < b: A(inst(n + up, d * bt * leg), t0 + (q - a) * bt, g, pan, rv)
    long = lambda n, d: Y.box(n, max(0.9, d * 1.6), 0.65); lowreed = lambda n, d: Y.reed(n, d, 0.7); bow = lambda n, d: Y.strings([n], d + 0.12, 3200, 0.05, 0.12); brass = lambda n, d: Y.horns([n, n - 12], d, 2900, 0.02, 0.07, 0.95); deep = lambda n, d: Y.horns([n], d, 900, 0.04, 0.12)
    # ---- 1. two kinds of footprints. His: light wooden notes. The other one: the same path, one breath later, deep down
    A(Y.drone(33, 3.3, 0.02, 0.2), 0, 0.95); A(Y.strings([57, 64, 71], 3.2, 1300, 0.02, 0.2, trem=7), 0, 0.55, rv=0.3); A(Y.taiko(48, 1.2), 0, 0.7, rv=0.3); A(Y.glass([76, 83], 3.0, 0.1, 0.4, 0.4), 0, 0.5, rv=0.5)
    for i, t in grid(0.06, 3.05, 0.274): A(Y.pizz((57, 64, 60, 64, 59, 64, 60, 64)[i % 8] + (12 if i % 4 == 2 else 0), 0.36, 0.85), t, 0.70, -0.3 + 0.12 * (i % 2)); (i % 2) and A(Y.xylo(88), t, 0.12, -0.4, 0.3)
    tune(TUNE, 1.10, 0.274, deep, 0.75, -36, 0.3, 0.25, 0, 6); tune(TUNE, 1.10, 0.274, lowreed, 0.55, -24, 0.35, 0.25, 0, 6)
    A(X.tuba(33, 0.5), 2.98, 0.9, 0, 0.2); A(Y.pizz(45, 0.4, 1.0), 2.98, 0.7)
    for i, t in enumerate((3.66, 4.06, 4.42, 4.75, 5.05, 5.32, 5.56, 5.77, 5.95)): A(Y.taiko(50 + i, 0.5), t, 0.42 + 0.05 * i, 0.15 * (-1) ** i, 0.2); A(X.tuba(33 + (i % 2), 0.16), t, 0.45 + 0.05 * i, 0, 0.1)
    A(Y.strings([57, 58, 64, 65, 70], 2.52, 1700, 1.6, 0.03, trem=9), 3.62, 0.85, rv=0.3); A(Y.drone(33, 2.5, 0.3, 0.03), 3.62, 0.8); A(Y.rise(2.1, 160, 4200), 4.05, 0.42, rv=0.2)
    # ---- 2. this morning: her tune on a music box, and it stops in the middle, because she is not there
    for j, (r, ar) in enumerate(((48, (55, 60, 64)), (45, (52, 57, 60)))): t = 6.30 + 1.0 * j; A(X.harp(r, 1.5, 0.8), t, 0.7, -0.2, 0.3); [A(X.harp(n, 1.0, 0.55), t + 0.25 * (k + 1), 0.42, 0.2, 0.3) for k, n in enumerate(ar)]
    tune(TUNE, 6.34, 0.40, long, 0.95, 0, 0.1, 0.5, 0, 4); A(Y.strings([45, 52, 57, 60], 1.5, 900, 0.5, 0.4), 7.42, 0.5, rv=0.4); A(Y.box(76, 1.8, 0.5), 8.02, 0.5, 0.1, 0.6)
    for t, n, g in ((8.76, 36, 1.0), (9.02, 36, 0.8), (9.30, 43, 1.0), (9.56, 41, 0.9)): A(X.tuba(n, 0.2), t, 0.9 * g, -0.1, 0.12); A(Y.pizz(n + 12, 0.3, 0.9), t, 0.6 * g); A(Y.reed(n + 24, 0.16, 0.6), t, 0.35 * g, 0.2)       # the dinosaur's two big feet
    run([72, 74, 76, 79, 81, 84], 9.95, 0.13, Y.xylo, 0.42, 0.3, 0.3)                                                                                                                     # crayons, one by one
    A(Y.glass([69, 76, 83], 2.4, 0.4, 0.4, 0.4), 10.86, 0.8, rv=0.5); A(Y.strings([45, 52, 59, 60], 2.3, 800, 0.4, 0.2), 10.86, 0.65, rv=0.4); run([57, 64, 69, 71, 76], 10.92, 0.27, g=0.6); tune(TUNE, 12.0, 0.27, long, 0.85, 0, 0.2, 0.55, 0, 2); A(Y.taiko(50, 1.0), 12.55, 0.6, rv=0.35); A(Y.pizz(45, 0.5, 1.0), 12.55, 0.9); A(Y.strings([45, 52, 57], 0.75, 900, 0.08, 0.25), 12.55, 0.6, rv=0.4)
    # the sun on the map goes down: a clock, and the chords sink
    for i, t in grid(13.14, 16.1, 0.37): A(Y.pizz((69, 64)[i % 2], 0.2, 0.7), t, 0.42 + 0.02 * i, 0.3 * (-1) ** i, 0.3); A(Y.tick(i % 2 == 0), t, 0.20, 0.3 * (-1) ** i, 0.3)
    for t, d, ch, r in ((13.14, 1.0, [57, 60, 64], 45), (14.05, 1.0, [56, 59, 64], 40), (14.95, 1.15, [53, 57, 60, 65], 41), (16.05, 1.6, [51, 57, 60, 63], 39)): A(Y.strings(ch, d + 0.25, 1300, 0.25, 0.3, trem=5), t, 0.75, rv=0.35); A(Y.drone(r - 12, d + 0.3, 0.2, 0.3), t, 0.7)
    A(S.gong(2.2), 14.06, 0.30, 0, 0.4); A(Y.taiko(44, 1.4), 16.42, 0.9, rv=0.4); A(Y.choir([45, 51, 57], 1.25, 'o', 0.3, 0.4), 16.42, 0.85, rv=0.45); A(Y.horns([33, 39], 1.1, 800, 0.05, 0.4), 16.42, 0.6, rv=0.3)
    for t, n in ((17.93, 57), (18.16, 60)): A(Y.pizz(n, 0.3, 0.9), t, 0.7); A(Y.pizz(n - 12, 0.3, 0.9), t, 0.6)
    A(Y.strings([57, 60, 64, 68, 72], 1.72, 2800, 1.2, 0.03, trem=10), 18.37, 0.85, rv=0.25); A(Y.drone(28, 1.7, 0.8, 0.04), 18.37, 0.8); run([52, 56, 59, 64, 68, 71, 76, 80, 83, 88, 92, 95], 18.70, 0.108, g=0.5)
    # ---- 3. inside the map: nothing but paper ... and then the colours arrive
    A(Y.glass([64, 71, 76], 1.0, 0.1, 0.1, 0.4), 20.14, 0.8, rv=0.5); run([88, 83, 80, 76, 71, 68, 64], 20.2, 0.115, Y.box, 0.5, 0.7, 0.5)
    for t, n in ((21.42, 64), (21.62, 67), (21.82, 71)): A(Y.pizz(n, 0.3, 0.85), t, 0.75, 0.1, 0.25)
    A(Y.crash(2.2), FLOOD, 0.42, 0.15); A(Y.strings([48, 55, 60, 64, 67, 71, 76, 79], 1.55, 3600, 0.02, 0.35), FLOOD, 1.0, rv=0.35); A(Y.choir([60, 67, 72, 76], 1.55, 'a', 0.05, 0.4), FLOOD, 0.8, rv=0.45); A(Y.horns([36, 48, 55, 60], 1.3, 2000, 0.02, 0.35), FLOOD, 0.6, rv=0.25); run([60, 64, 67, 71, 72, 76, 79, 83, 84, 88, 91], FLOOD, 0.06, g=0.55); A(Y.taiko(50, 1.0), FLOOD, 0.8, rv=0.3)
    def march(t0, bt, bars, g=1.0, big=False, drum=True):                                                 # adventure: bouncing low strings, a light drum, chords on the off-beat. bars = [(root, chord), ...], two beats each
        for j, (r, ch) in enumerate(bars):
            t = t0 + 2 * bt * j; [A(Y.spicc(r + o, bt * 0.62, 0.9, 1500), t + k * bt / 2, 0.70 * g * (1.0 if k == 0 else 0.72), -0.15, 0.12) for k, o in enumerate((0, 12, 7, 12))]; A(S.bass(r - 12, bt * 0.8, 420), t, 0.40 * g); A(S.bass(r - 5, bt * 0.6, 420), t + bt, 0.30 * g)
            for k in (1, 3): [A(Y.pizz(n, 0.24, 0.7), t + k * bt / 2, 0.30 * g, p, 0.2) for n, p in zip(ch, (-0.45, 0, 0.45))]
            A(Y.strings(ch if not big else ch + [c + 12 for c in ch[:2]], 2 * bt * 1.05, 2900 if big else 1500, 0.06, 0.12), t, (0.70 if big else 0.30) * g, rv=0.3)
            if drum: A(K, t, 0.62 * g, rv=0.04); A(Y.taiko(70, 0.3), t + bt, 0.30 * g, 0.2, 0.15); A(Sn, t + bt, 0.30 * g, 0.1, 0.2); [A(H, t + k * bt / 2, 0.20 * g, 0.4) for k in range(4)]
            if big: A(Y.horns([r - 12, r] + ch[:2], bt * 1.7, 1800, 0.02, 0.12), t, 0.42 * g, rv=0.2)
    march(23.62, 0.33, [C_, F_], 0.9); tune(TUNE, 23.62, 0.33, X.flute, 0.85, 0, 0.15, 0.35, 0, 4); tune(TUNE, 23.62, 0.33, long, 0.35, 12, -0.2, 0.4, 0, 4)
    # ---- 4. a nice walk, until the second pair of feet turns up on the map
    march(24.97, 0.33, [C_, G_], 0.72, drum=False); tune(TUNE, 24.97, 0.33, X.flute, 0.75, 0, 0.15, 0.35, 4, 8)
    march(26.37, 0.33, [Am, Am, Dm], 0.42, drum=False); tune(TUNE, 26.46, 0.30, deep, 0.95, -36, 0.3, 0.3, 0, 6); tune(TUNE, 26.46, 0.30, lowreed, 0.7, -24, 0.35, 0.3, 0, 6)
    A(X.tuba(33, 0.5), 28.28, 0.9, 0, 0.2); A(Y.strings([57, 58, 64], 1.05, 1100, 0.4, 0.15, trem=7), 28.40, 0.65, rv=0.3)
    A(Y.drone(33, 2.2, 0.15, 0.04), 29.38, 1.0); A(Y.strings([45, 46, 52, 58, 64], 2.0, 1200, 0.9, 0.04, trem=8), 29.38, 0.85, rv=0.3)
    for t, n in ((29.46, 43), (29.86, 40), (30.20, 43), (30.62, 45), (31.0, 43)): A(Y.taiko(46, 0.9), t, 0.7, 0, 0.35); A(Y.horns([n - 12, n], 0.34, 900, 0.03, 0.12), t, 0.75, rv=0.3)                    # her tune again, in the lowest brass
    A(Y.rise(1.0, 220, 5200), 30.40, 0.45, rv=0.2)
    A(Y.braam(2.0, 33), SCREAM, 0.75, 0, 0.3); A(Y.strings([57, 58, 63, 64, 69, 70, 76, 77], 1.65, 4200, 0.01, 0.5, trem=13), SCREAM, 0.9, rv=0.35); A(Y.crash(), SCREAM, 0.5, 0.2); A(Y.taiko(42, 1.4), SCREAM, 0.9, rv=0.3); A(Y.taiko(48, 0.9), 32.28, 0.6, rv=0.3)
    # ---- 5. run!
    cb = 0.33
    def chase(t0, t1, prog, g=1.0, bt=cb):                                                                  # sixteenths in the strings, big drums, brass stabs. prog = [(time, root, chord)]
        for i, t in grid(t0, t1, bt / 2):
            r, ch = [(r, ch) for q, r, ch in prog if q <= t + 1e-3][-1]; A(Y.spicc(r + (0, 12, 7, 12, 0, 12, 10, 12)[i % 8], 0.15, 0.95, 2200), t, 0.72 * g * (1 if i % 4 == 0 else 0.7), -0.2, 0.12); A(Y.spicc(ch[i % 3] + 12, 0.13, 0.8, 3000), t, 0.34 * g, 0.3, 0.15)
            (i % 8 in (0, 3, 6)) and A(K, t, 0.85 * g, rv=0.04); (i % 4 == 2) and A(Sn, t, 0.5 * g, 0.05, 0.2); A(Y.taiko((56, 74, 66, 74)[i % 4], 0.35), t, 0.40 * g, 0.35 * (-1) ** i); A(H, t, 0.20 * g, 0.45)
        for q, r, ch in prog: A(Y.horns([r - 12, r, ch[0], ch[2]], 0.42, 2600, 0.01, 0.12), q, 0.72 * g, rv=0.25); A(Y.strings(ch, bt * 3.6, 2200, 0.03, 0.2), q, 0.45 * g, rv=0.25)
    chase(33.40, 36.12, [(33.40, *Am), (34.06, *F_), (34.72, *Dm), (35.38, *E_)]); A(Y.crash(1.6), 33.40, 0.35, -0.2); tune(TUNE, 34.06, cb, brass, 0.62, -15, 0.1, 0.25, 0, 5.5)
    A(Y.strings([52, 56, 59, 62, 68], 1.45, 2400, 0.3, 0.04, trem=12), 36.14, 0.70, rv=0.25)
    for t, k in ((C1, 0.85), (C2, 1.0)): A(K, t, k, rv=0.05); A(Y.taiko(46, 1.0), t, k, rv=0.3); A(Y.horns([28, 40, 52, 56], 0.3, 2200, 0.01, 0.12), t, 0.7 * k, rv=0.25); A(Y.crash(1.2), t, 0.28 * k)
    run([88, 83, 80, 76, 71, 68, 64, 59, 56, 52, 47, 44, 40], DROP, 0.075, g=0.5, dur=0.9); A(Y.strings([52, 56, 59, 64], 1.0, 2600, 0.02, 0.5), DROP, 0.75, rv=0.3); A(Y.drone(28, 1.4, 0.1, 0.6), DROP, 0.8); A(Y.taiko(40, 1.6), 38.61, 0.9, rv=0.45)
    # the prints stop at the edge: the deep tune stops with them, in the middle
    tune(TUNE, 39.06, 0.30, deep, 0.95, -36, 0.3, 0.3, 0, 3); tune(TUNE, 39.06, 0.30, lowreed, 0.7, -24, 0.35, 0.3, 0, 3); A(Y.drone(33, 2.2, 0.2, 0.8), 39.02, 0.65); A(Y.glass([69, 76], 1.6, 0.4, 0.6, 0.4), 39.98, 0.6, rv=0.5); A(Y.pizz(45, 0.5, 0.9), 40.44, 0.7, 0, 0.3)
    for t, n, d in ((41.40, 76, .3), (41.72, 74, .3), (42.04, 72, .75)): A(X.flute(n, d), t, 0.75, 0.1, 0.35); A(Y.pizz(n - 24, 0.4, 0.8), t, 0.6, -0.1, 0.2)
    A(Y.strings([48, 55, 60, 64], 1.3, 1500, 0.25, 0.4), 41.40, 0.5, rv=0.35); A(Y.strings([57, 64], 1.0, 1200, 0.5, 0.2), 42.94, 0.42, rv=0.4); tune(TUNE, 42.98, 0.34, long, 0.62, -12, 0.45, 0.8, 0, 2.5)                                    # far away, over there: her music box (nobody notices)
    # ---- 6. the temple: she is there! ... is she?
    A(Y.choir([45, 52, 57], 1.6, 'o', 0.15, 0.4), 43.96, 0.9, rv=0.5); A(S.gong(2.4), 44.0, 0.28, 0, 0.45); A(Y.drone(33, 3.0, 0.2, 0.6), 43.96, 0.7); run([57, 60, 64, 69, 72], 44.06, 0.17, g=0.45)
    A(Y.glass([72, 76, 79], 2.6, 0.5, 0.4, 0.45), 45.2, 0.9, rv=0.5); tune(TUNE, 45.40, 0.37, long, 0.85, 0, 0.1, 0.55, 0, 4)
    for t, d, ch, g in ((46.55, 0.48, [45, 57, 60, 64], 0.62), (46.98, 0.46, [41, 57, 60, 65], 0.76), (47.40, 0.46, [43, 59, 62, 67], 0.92), (HUG, 0.62, [48, 55, 60, 64, 67, 72, 76], 1.05)): A(Y.strings(ch, d + 0.1, 2600, 0.08, 0.14), t, g, rv=0.35)
    A(Y.choir([60, 64, 67, 72], 0.66, 'a', 0.04, 0.12), HUG, 0.8, rv=0.4); run([72, 76, 79, 84], HUG, 0.06, g=0.5)
    A(Y.strings([60, 61, 66, 67], 1.5, 1500, 0.35, 0.3, trem=7), 48.40, 0.75, rv=0.35); A(Y.drone(30, 1.9, 0.3, 0.5), 48.32, 0.9); A(Y.taiko(44, 1.2), 48.97, 0.7, rv=0.4); A(Y.reed(49, 0.8, 0.7), 48.97, 0.5, 0.1, 0.3)
    A(Y.glass([68, 75, 82], 2.1, 0.5, 0.05, 0.45), 49.88, 0.85, rv=0.5); A(Y.drone(32, 2.1, 0.5, 0.03), 49.88, 0.9); A(Y.strings([56, 57, 63, 69], 2.05, 1800, 1.7, 0.02, trem=6), 49.90, 0.75, rv=0.3)
    for t, n in ((50.02, 79), (50.42, 76), (50.74, 79), (51.16, 80), (51.64, 78)): A(Y.box(n, 1.5, 0.6), t, 0.72, 0.1, 0.6)                                                                                     # her tune, but the last notes are wrong
    A(Y.strings([63, 64, 69, 70, 75, 76, 81, 82], 0.75, 5200, 0.005, 0.35, trem=15), FACE, 1.0, rv=0.4); A(Y.taiko(42, 1.4), FACE, 0.95, rv=0.4); A(Y.horns([27, 39, 45], 0.6, 1700, 0.01, 0.3), FACE, 0.7, rv=0.3)
    A(Y.drone(27, 0.9, 0.5, 0.04), 52.66, 0.8); A(Y.braam(2.4, 27), RISE, 0.80, 0, 0.3); A(Y.choir([39, 46, 51, 57], 1.9, 'a', 0.15, 0.7), RISE, 1.0, rv=0.5); A(Y.taiko(40, 1.5), RISE, 0.95, rv=0.35)
    for i, (t, n) in enumerate(((54.46, 39), (54.76, 40), (55.06, 39), (55.36, 36), (55.62, 39))): A(Y.horns([n - 12, n, n + 7], 0.27, 1300, 0.02, 0.08), t, 0.72, rv=0.3); A(Y.taiko(48, 0.6), t, 0.6, 0.1 * (-1) ** i, 0.3); A(Y.spicc(n, 0.2, 0.9), t + 0.15, 0.5)
    A(Y.braam(2.2, 28), ROAR, 0.95, 0, 0.3); A(Y.strings([52, 53, 58, 59, 64, 65, 70, 76], 1.35, 3800, 0.01, 0.35, trem=13), ROAR, 0.95, rv=0.35); A(Y.choir([52, 58, 64, 70], 1.35, 'a', 0.02, 0.35), ROAR, 0.95, rv=0.45); A(Y.crash(), ROAR, 0.5, -0.2); A(Y.taiko(40, 1.4), ROAR, 0.95, rv=0.3)
    # ---- 7. red letters. The deep tune and the music box turn out to be one and the same
    A(Y.drone(33, 1.7, 0.4, 0.3), 57.55, 0.7); A(Y.strings([57, 60, 64], 1.3, 1000, 0.5, 0.3), 57.60, 0.5, rv=0.4)
    for t, n in ((58.74, 79), (59.10, 76), (59.46, 79), (59.80, 81), (60.28, 79), (60.56, 76)): A(Y.piano(n - 12, 1.8, 0.75), t, 0.95, 0, 0.4); A(Y.piano(n - 24, 1.6, 0.6), t, 0.5, 0, 0.4)
    A(Y.strings([45, 57, 60, 64], 1.55, 1500, 0.5, 0.3), 58.74, 0.55, rv=0.4); A(Y.strings([41, 57, 60, 65], 1.2, 1700, 0.15, 0.3), 60.28, 0.7, rv=0.4); A(Y.taiko(46, 1.0), 60.34, 0.6, rv=0.4)
    tune(TUNE, 61.22, 0.29, deep, 0.85, -36, 0.3, 0.3, 0, 5.5); A(Y.strings([43, 55, 59, 62], 1.6, 1500, 0.3, 0.25), 61.36, 0.60, rv=0.35)
    sb = 0.66; sad = [(0, 2, [45, 57, 60, 64]), (2, 2, [41, 57, 60, 65]), (4, 2, [48, 55, 60, 64]), (6, 1.5, [43, 55, 59, 62]), (7.5, 1.3, [45, 52, 57, 60])]
    for q, d, ch in sad: A(Y.strings(ch + [ch[-1] + 12], d * sb + 0.25, 2100, 0.22, 0.3), 62.98 + q * sb, 0.90, rv=0.4); A(Y.piano(ch[0], 2.2, 0.7), 62.98 + q * sb, 0.6, -0.1, 0.3); [A(Y.piano(n, 1.3, 0.5), 62.98 + (q + 0.5 * (k + 1)) * sb, 0.36, 0.15, 0.35) for k, n in enumerate(ch[1:]) if k < 2 * d - 1]
    tune(TUNE, 62.98, sb, long, 0.90, 0, 0.15, 0.5); tune(TUNE, 62.98, sb, bow, 0.72, 0, -0.1, 0.4); A(Y.box(88, 1.0, 0.5), 65.22, 0.5, 0.3, 0.5); A(Y.box(91, 1.0, 0.5), 65.42, 0.5, -0.3, 0.5)                                              # two pigtails, not two horns
    for t in (67.98, 68.42): A(Y.taiko(44, 0.9), t, 0.8, 0, 0.4)
    A(Y.strings([45, 53, 57, 60, 64], 1.25, 1500, 0.1, 0.35), 68.52, 0.7, rv=0.4); A(Y.piano(33, 2.0, 0.8), 69.08, 0.9, 0, 0.35)
    # ---- 8. back to her. The hunting music again, but now he runs TO the little tune
    chase(69.90, 72.10, [(69.90, *Am), (70.56, *F_), (71.22, *C_), (71.88, *G_)]); A(Y.crash(1.6), 69.90, 0.4, 0.2); tune(TUNE, 69.90, cb, brass, 0.85, -12, 0.1, 0.25, 0, 6)
    for k in np.linspace(0, 1, 9): A(Sn, 72.14 + 0.40 * k, 0.12 + 0.34 * k, 0, 0.15)
    A(Y.taiko(50, 0.8), 72.56, 0.8, rv=0.3); run([64, 67, 71, 74, 76, 79, 83, 86, 88, 91, 95, 98], 72.58, 0.068, g=0.55); A(Y.strings([55, 59, 62, 67, 71], 0.86, 3000, 0.5, 0.04, trem=9), 72.56, 0.85, rv=0.3); A(Y.rise(0.84, 300, 5200), 72.57, 0.40, rv=0.15)
    A(Y.strings([48, 60, 64, 67, 72, 76], 0.42, 3800, 0.01, 0.15), CATCH, 1.0, rv=0.3); A(Y.horns([36, 48, 55, 60], 0.38, 2600, 0.01, 0.12), CATCH, 0.8, rv=0.25); A(K, CATCH, 0.9, rv=0.05); A(Y.crash(1.2), CATCH, 0.4)
    for t, n, d in ((73.96, 47, .16), (74.20, 45, .34)): A(X.tuba(n - 12, d), t, 1.0, 0, 0.15); A(Y.pizz(n + 12, 0.3, 0.8), t, 0.55)                                                                       # oh. so little is left
    for t, r, n in ((74.62, 53, 77), (75.36, 48, 76)): A(Y.pizz(r, 0.5, 0.9), t, 0.8, -0.1, 0.25); A(Y.box(n, 1.2, 0.6), t, 0.6, -0.3 if r == 53 else 0.3, 0.5); A(Y.box(n + 7, 1.2, 0.5), t + 0.24, 0.5, -0.3 if r == 53 else 0.3, 0.5)
    A(Y.drone(31, 2.0, 0.4, 0.1), 74.60, 0.6); A(Y.strings([55, 59, 62, 65], 1.6, 1500, 0.9, 0.1, trem=6), 75.36, 0.6, rv=0.3)
    for t, d, ch, mel in ((76.94, 1.25, [41, 57, 60, 65], (77, 81)), (78.20, 1.35, [40, 55, 60, 64], (79, 76, 79))): A(Y.strings(ch, d + 0.1, 1900, 0.2, 0.2), t, 0.72, rv=0.4); [A(Y.box(n, 1.4, 0.65), t + 0.28 * k, 0.8, 0.1, 0.5) for k, n in enumerate(mel)]; A(Y.piano(ch[0], 1.8, 0.7), t, 0.6, 0, 0.3)
    A(X.heart(1.2, 0.75, 0.9), 77.56, 0.55, 0, 0.2); A(X.heart(1.2, 0.75, 0.9), 78.94, 0.6, 0, 0.2)
    # ---- 8b. he draws it for her
    vb = 0.635; vow = [(0, 2, [41, 53, 57, 60, 65]), (2, 1.25, [43, 55, 59, 62, 67])]
    for q, d, ch in vow: A(Y.strings(ch, d * vb + 0.3, 2100, 0.2, 0.3), 79.56 + q * vb, 0.85, rv=0.4); A(Y.piano(ch[0], 2.2, 0.75), 79.56 + q * vb, 0.75, -0.1, 0.35); [A(Y.piano(n, 1.4, 0.55), 79.56 + (q + 0.5 * (k + 1)) * vb, 0.42, 0.15, 0.35) for k, n in enumerate(ch[1:]) if k < 2 * d - 1]
    tune(TAIL, 79.56, vb, bow, 0.75, 0, 0.05, 0.4, 0, 3); tune(TAIL, 79.56, vb, long, 0.6, 0, 0.2, 0.5, 0, 3)
    run([60, 64, 67, 72, 76, 79, 84, 88], 81.55, 0.075, g=0.55); A(Y.strings([45, 57, 60, 64, 69], 0.75, 2300, 0.15, 0.15), 81.50, 0.75, rv=0.35)
    A(Y.strings([48, 55, 60, 64, 67, 72, 76, 79], 1.85, 3400, 0.08, 0.10), 82.20, 1.0, rv=0.4); A(Y.choir([60, 64, 67, 72, 76], 1.85, 'a', 0.10, 0.10), 82.20, 0.95, rv=0.45); A(Y.horns([36, 48, 55], 1.8, 1600, 0.05, 0.1), 82.20, 0.55, rv=0.3); A(Y.crash(1.8), 82.20, 0.30, 0.15)
    for t, n, d in ((82.24, 79, .5), (82.72, 81, .24), (82.96, 84, .5), (83.44, 88, .6)): A(bow(n, d), t, 0.85, 0.05, 0.4); A(long(n, d), t, 0.6, 0.2, 0.5)
    A(Y.piano(36, 2.2, 0.9), SHUT1, 0.9, 0, 0.35); A(Y.taiko(44, 1.2), SHUT1, 0.7, rv=0.4); [A(Y.box(n, 1.8, 0.55), t, 0.70, 0.1, 0.65) for t, n in ((84.26, 79), (84.50, 76), (84.76, 72))]
    A(Y.strings([45, 52, 57, 60], 0.75, 1500, 0.2, 0.2), 84.66, 0.6, rv=0.4); [A(X.harp(n, 1.0, 0.7), 84.88 + 0.085 * i, 0.5, 0, 0.4) for i, n in enumerate((69, 64, 60, 57, 52, 48))]
    A(Y.taiko(36, 1.8), NIGHT, 1.0, rv=0.45); A(Y.drone(28, 3.4, 0.05, 0.8), NIGHT, 1.0); A(Y.glass([64, 70, 75], 3.6, 0.8, 0.6, 0.4), 85.7, 0.7, rv=0.6)
    A(Y.strings([52, 53, 58, 64], 3.0, 1500, 2.2, 0.3, trem=8), 86.35, 0.85, rv=0.35); [A(Y.piano(n, 1.8, 0.6), t, 0.6, 0.1, 0.45) for t, n in ((86.52, 64), (87.30, 63), (87.86, 60))]
    A(Y.choir([40, 47, 52, 55], 1.9, 'o', 0.7, 0.9), 88.0, 0.85, rv=0.55); [A(Y.box(n, 1.9, 0.5), t, 0.5, 0.1, 0.7) for t, n in ((88.55, 79), (89.05, 76))]                                               # her tune, two notes, and nobody plays the next one
    # ---- 9a. one green line in the dark
    A(Y.box(88, 2.0, 0.7), LINE, 0.95, 0.4, 0.6); A(Y.box(91, 1.8, 0.6), LINE + 0.22, 0.7, 0.3, 0.6); run([57, 60, 64, 69, 72, 76, 81, 84, 88, 93, 96], 90.76, 0.13, g=0.6); A(Y.strings([53, 57, 60, 65, 69, 72], 1.85, 2800, 1.0, 0.12), 90.66, 0.95, rv=0.4); A(Y.choir([65, 69, 72, 77], 1.75, 'a', 1.0, 0.12), 90.76, 0.65, rv=0.45)
    tune(TUNE, 90.76, 0.215, X.flute, 0.85, 0, 0.1, 0.4); A(Y.rise(0.9, 260, 5200), 91.58, 0.30, rv=0.15)
    # ---- 9b. at home with the whole box of crayons
    hb = 0.23
    for j, (r, ch) in enumerate((C_, F_, C_, G_)):
        t = 92.52 + 2 * hb * j; [A(Y.pizz(n, 0.3, 0.95), t + k * hb, 0.85, -0.1, 0.12) for k, n in enumerate((r, r + 7))]; [A(Y.pizz(n, 0.22, 0.7), t + (k + 0.5) * hb, 0.34, p, 0.2) for k in (0, 1) for n, p in zip(ch, (-0.4, 0, 0.4))]; A(K, t, 0.4, rv=0.03); A(Y.shaker(), t + hb, 0.3, 0.3); A(Y.snap(), t + hb, 0.22, 0.4, 0.2)
    tune(TUNE, 92.52, hb, Y.xylo, 0.55, 12, 0.25, 0.25); tune(TUNE, 92.52, hb, X.flute, 0.7, 0, 0.05, 0.3)
    for i, n in enumerate((60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79)): A(Y.spicc(n, 0.14, 0.9), 94.30 + 0.035 * i, 0.5 + 0.02 * i, 0.1, 0.2)
    A(Y.strings([55, 59, 62, 65, 71], 0.55, 2600, 0.3, 0.03, trem=12), 94.72, 0.75, rv=0.25); [A(X.tuba(n, 0.16), t, 0.95, 0, 0.12) for t, n in ((94.74, 43), (94.99, 43))]
    for t, ch, d in ((POP, [36, 48, 55, 60, 64], 0.20), (95.50, [41, 53, 57, 60, 65], 0.24)): A(Y.horns(ch, d, 2900, 0.01, 0.06), t, 0.85, rv=0.25); A(X.tuba(ch[0], 0.2), t, 0.8); A(K, t, 0.8, rv=0.04); A(Y.crash(1.0), t, 0.25)
    run([55, 59, 62, 67, 71, 74, 79, 83], HOP - 0.02, 0.040, Y.xylo, 0.45, 0.25, 0.2); A(Y.rise(0.75, 260, 6400), 95.78, 0.50, rv=0.1)
    # ---- 9c. out of the sky, mouth first
    A(Y.crash(), BITE, 0.6, 0.15); A(Y.taiko(42, 1.3), BITE, 1.0, rv=0.3); A(Y.horns([29, 41, 53, 57, 60, 65], 0.5, 3000, 0.01, 0.12), BITE, 1.0, rv=0.25); A(Y.strings([53, 57, 60, 65, 69, 77], 0.55, 4200, 0.01, 0.12), BITE, 0.9, rv=0.3)
    for t, n, d in ((96.98, 41, .13), (97.14, 41, .13), (97.30, 48, .18)): A(Y.horns([n - 12, n, n + 4, n + 7], d, 2700, 0.01, 0.05), t, 0.85, 0, 0.2); A(X.tuba(n - 12, d), t, 0.8); A(K, t, 0.75, rv=0.04); A(Sn, t, 0.45, 0, 0.15)
    [A(X.tuba(n, 0.13), t, 0.7, 0, 0.1) for t, n in ((97.60, 41), (97.74, 36))]
    for i, (n, t) in enumerate(zip((72, 74, 76, 79, 81, 84), np.linspace(97.92, 98.50, 6))): A(Y.box(n, 1.2, 0.7), t, 0.85, 0.5 - 0.2 * i, 0.4); A(X.harp(n, 1.0, 0.7), t, 0.6, 0.5 - 0.2 * i, 0.35); A(Y.strings([n, n - 12], 0.22, 3000, 0.02, 0.08), t, 0.35, rv=0.3)                    # six colours, six notes
    tb = 0.30; march(OPEN2, tb, [C_, F_, G_], 1.05, True); tune(TUNE, OPEN2, tb, brass, 0.95, 0, 0.1, 0.25, 0, 4.9); tune(TUNE, OPEN2, tb, bow, 0.8, 12, -0.1, 0.3, 0, 4.9); A(Y.choir([60, 64, 67, 72, 76], 1.42, 'a', 0.05, 0.08), OPEN2, 0.85, rv=0.4); A(Y.crash(), OPEN2, 0.5, -0.1); A(Y.rise(0.9, 260, 6000), 99.18, 0.35, rv=0.1)
    A(Y.horns([36, 48, 55, 60, 64], 0.24, 2700, 0.01, 0.1), SHUT2, 0.9, 0, 0.35); A(K, SHUT2, 0.9, rv=0.05); A(Y.taiko(44, 1.0), SHUT2, 0.8, rv=0.35)
    # ---- 10. home
    A(Y.crash(1.6), OUT - 0.08, 0.32, 0.1); run([60, 64, 67, 72, 76, 79, 84, 88], OUT - 0.08, 0.045, g=0.55, dur=0.9); A(X.tuba(36, 0.3), HOME, 1.0, 0, 0.12); A(Y.pizz(48, 0.4, 1.0), HOME, 0.8)
    wb = 0.42; warm = [C_, F_, C_, G_, C_]
    for j, (r, ch) in enumerate(warm):
        t = 101.62 + 2 * wb * j
        if t > 105.7: break
        A(X.harp(r, 1.3, 0.85), t, 0.75, -0.2, 0.3); [A(X.harp(n, 0.9, 0.55), t + (k + 1) * wb / 2, 0.42, 0.2, 0.3) for k, n in enumerate(ch)]; A(Y.strings(ch + [ch[0] + 12], 2 * wb * 1.12, 2200, 0.15, 0.25), t, 0.68, rv=0.4); (j > 1) and A(Y.pizz(r, 0.4, 0.9), t, 0.6); (j > 1) and A(Y.shaker(), t + wb, 0.22, 0.3)
    tune(TUNE, 101.62, wb, long, 0.85, 0, 0.2, 0.45); tune(TUNE, 101.62, wb, X.flute, 0.75, 0, -0.05, 0.35); A(Y.box(84, 1.0, 0.6), FIVE, 0.6, 0, 0.4); A(Y.box(91, 1.0, 0.6), FIVE + 0.1, 0.5, 0, 0.4)
    A(Y.strings([55, 59, 62, 65], 0.66, 2200, 0.5, 0.03, trem=12), 105.75, 0.8, rv=0.2); A(Y.drone(31, 0.66, 0.4, 0.03), 105.75, 0.7)
    A(Y.crash(1.4), BURST, 0.4, 0.1); [(A(Y.horns([n - 12, n, n + 4, n + 7], d, 2800, 0.01, 0.06), t, 0.9, 0, 0.2), A(X.tuba(n - 12, d), t, 0.85), A(K, t, 0.7, rv=0.04)) for t, n, d in ((BURST, 48, .16), (106.62, 48, .13), (DL, 41, .28))]
    for t, n in ((107.22, 53), (107.42, 48), (107.64, 45), (107.86, 43), (108.08, 48)): A(Y.pizz(n, 0.35, 0.9), t, 0.8, 0, 0.15); A(X.tuba(n - 12, 0.14), t, 0.55); A(Y.xylo(n + 31), t + 0.11, 0.3, 0.3, 0.2)
    for t, n, r in ((108.42, 72, 48), (108.62, 76, 52), (108.84, 79, 55), (109.04, 84, 60), (109.20, 88, 64)): A(Y.box(n, 1.2, 0.75), t, 0.9, 0.3 * np.sin(n), 0.4); A(X.harp(n - 12, 1.0, 0.7), t, 0.55, 0, 0.35); A(Y.pizz(r, 0.35, 0.9), t, 0.65)                                          # five drawings, five notes
    A(Y.strings([53, 57, 60, 65, 69], 0.75, 2600, 0.2, 0.2), 109.20, 0.65, rv=0.35); A(X.tuba(41, 0.2), SNAP, 0.8, 0, 0.1); A(Y.xylo(96), SNAP + 0.10, 0.25, 0.2)
    # and you? A sneaky little groove that waits for an answer
    st = 0.225; walk = [43, None, 50, None, 47, None, 50, None]
    for i, t in grid(110.08, 111.42, st):
        if walk[i % 8]: A(Y.pizz(walk[i % 8], 0.4, 0.95), t, 0.95, 0, 0.12); A(S.bass(walk[i % 8] - 12, 0.18, 420), t, 0.22)
        if i % 4 == 2: A(Y.snap(), t, 0.30, 0.45, 0.25)
        A(Y.shaker(), t + st / 2, 0.18, 0.3)
    run([67, 71, 74, 77, 79, 83], 110.08, 0.085, Y.box, 0.5, 0.9, 0.4); A(Y.strings([55, 59, 62, 65], 1.3, 1700, 0.2, 0.15), 110.08, 0.40, rv=0.3)
    for t, ch, g in ((111.44, [48, 60, 64, 67], 0.8), (111.66, [48, 60, 65, 69], 0.8), (111.88, [43, 59, 62, 67], 0.85), (112.10, [48, 60, 64, 72], 1.05)): A(Y.horns(ch, 0.17 if t < 112 else 0.5, 2700, 0.01, 0.08 if t < 112 else 0.25), t, 0.66 * g, 0, 0.22); A(Y.pizz(ch[0], 0.5, 1.0), t, 0.95 * g); A(K, t, 0.75 * g, rv=0.04); A(C, t, 0.30 * g, 0.1, 0.2)
    tune(TUNE, 111.44, 0.11, Y.xylo, 0.45, 12, 0.3, 0.25, 0, 6); run([72, 76, 79, 84, 88, 91, 96], 112.10, 0.034, g=0.6, dur=0.8); A(Y.strings([48, 55, 60, 64, 67, 72], 0.8, 2800, 0.02, 0.6), 112.10, 0.7, rv=0.35)
    x = m.out(2.2, 5200)
    # ---- the music stops dead on shocks, and each part gets its own loudness (dB RMS, before the -14 dB mix level)
    cut = [(0, 1), (3.34, 1), (3.44, 0.05), (3.58, 0.05), (3.62, 1), (6.14, 1), (6.17, 0), (6.27, 0), (6.29, 1), (17.62, 1), (17.86, 0.25), (17.92, 1), (20.08, 1), (20.11, 0.1), (20.13, 1), (21.05, 1), (21.09, 0), (21.36, 0), (21.40, 1), (28.24, 1), (28.27, 0.1), (28.28, 1), (31.36, 1), (31.38, 0), (31.41, 0), (31.42, 1), (33.08, 1), (33.3, 0.15), (33.39, 1),
           (36.10, 1), (36.13, 0.3), (36.14, 1), (40.9, 1), (41.36, 0.6), (41.38, 1), (43.90, 1), (43.95, 0.4), (43.96, 1), (48.36, 1), (48.40, 1), (49.84, 1), (49.88, 0.7), (51.93, 1), (51.95, 0), (51.97, 0), (51.975, 1), (52.7, 1), (53.51, 1), (53.53, 0), (53.545, 1), (56.0, 1), (56.02, 0), (56.035, 1), (57.36, 1), (57.5, 0), (57.56, 1),
           (69.84, 1), (69.88, 0), (69.895, 1), (73.38, 1), (73.40, 0.2), (73.415, 1), (73.88, 1), (73.93, 0), (73.95, 1), (84.03, 1), (84.06, 0), (84.075, 1), (85.33, 1), (85.38, 0), (85.395, 1), (89.3, 1), (90.1, 0), (90.40, 0), (90.415, 1), (92.47, 1), (92.50, 0), (92.515, 1), (94.26, 1), (94.29, 1), (96.50, 1), (96.52, 0), (96.535, 1), (97.48, 1), (97.50, 0), (97.58, 0), (97.59, 1),
           (100.34, 1), (100.5, 0.1), (100.53, 1), (101.23, 1), (101.25, 0), (101.255, 1), (106.37, 1), (106.385, 0), (106.395, 1), (110.02, 1), (110.05, 0.2), (110.07, 1), (112.86, 1), (TOTAL - 0.01, 0), (TOTAL, 0)]
    tt = np.arange(N) / SR; x *= np.interp(tt, *zip(*cut)).astype(np.float32)
    parts = [(0, 3.3, -19), (3.62, 5.0, -20.5), (5.0, 6.14, -18), (6.3, 8.7, -21), (8.74, 9.9, -20.5), (9.92, 12.5, -21.5), (12.52, 13.12, -21), (13.14, 16.35, -20.5), (16.4, 17.7, -18.5), (17.93, 18.9, -21), (18.95, 20.08, -17), (20.14, 21.05, -21), (21.4, 22.1, -22), (22.14, 23.5, -16.5), (23.62, 24.95, -19), (24.97, 26.35, -20.5), (26.4, 28.2, -20), (28.3, 29.35, -22),
             (29.4, 30.9, -19), (30.9, 31.36, -17), (31.42, 33.0, -16), (33.4, 36.1, -17.5), (36.15, 37.55, -18.5), (37.6, 38.9, -17.5), (39.05, 41.2, -21.5), (41.4, 42.9, -21.5), (42.95, 43.9, -25), (43.96, 45.15, -19.5), (45.2, 46.5, -22), (46.6, 47.75, -19), (47.82, 48.35, -16.5), (48.45, 49.85, -21), (49.9, 51.3, -21.5), (51.3, 51.93, -19), (51.98, 52.65, -16),
             (52.7, 53.5, -24), (53.55, 54.4, -16), (54.46, 55.95, -18.5), (56.04, 57.4, -15.5), (57.56, 58.7, -24), (58.74, 61.1, -20.5), (61.2, 62.9, -20.5), (62.98, 65.6, -19.5), (65.6, 68.4, -19), (68.5, 69.8, -21), (69.9, 72.1, -17), (72.15, 73.38, -18), (73.42, 73.85, -15.5), (73.95, 74.55, -20.5), (74.6, 76.9, -22), (76.95, 79.5, -20.5), (79.56, 81.45, -19.5),
             (81.5, 82.15, -19), (82.2, 84.0, -15.5), (84.08, 84.8, -20.5), (84.88, 85.3, -21), (85.4, 86.3, -20), (86.35, 88.1, -20), (88.2, 89.6, -22.5), (90.42, 91.0, -20), (91.0, 92.45, -17.5), (92.52, 94.25, -19), (94.3, 95.2, -18.5), (95.24, 96.1, -17), (96.1, 96.5, -18), (96.54, 97.45, -14.5), (97.6, 97.88, -20), (97.92, 98.58, -18), (98.62, 100.05, -14.5), (100.08, 100.45, -16.5),
             (100.55, 101.22, -18), (101.26, 101.58, -19), (101.62, 105.7, -20), (105.78, 106.36, -20), (106.4, 107.15, -16.5), (107.2, 108.35, -20.5), (108.42, 110.0, -19.5), (110.08, 111.4, -20.5), (111.44, 112.05, -18), (112.1, 112.7, -17)]
    pts = []
    for a, b, want in parts:
        seg = x[:, int(a * SR):int(b * SR)]; r = np.sqrt(np.mean(seg ** 2)) + 1e-9; g = min(db(want) / r, 6.0); pts += [(a + 0.02, g), (b - 0.02, g)]
    x *= np.exp(np.interp(tt, [p[0] for p in pts], [np.log(p[1]) for p in pts])).astype(np.float32)
    x[:, tt < 1.5] *= (1 / np.maximum(tt[tt < 1.5] / 1.5, 0.30)).astype(np.float32)          # ohm_mix.py fades the first 1.5 s in: the hook must be there at once
    return np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.28 * np.tanh((np.abs(x) - 0.7) / 0.28)), x).astype(np.float32)


def duck_curve(vo):
    """How far ohm_mix.py pulls the music down at every moment (dB, positive): the very same compressor, fed with a steady tone level."""
    S.write(AUD / 'narration.wav', vo); fc = "[0:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=70[k];[1:a]aformat=sample_rates=48000:channel_layouts=stereo[m];[m][k]sidechaincompress=threshold=0.015:ratio=20:attack=15:release=350:makeup=1[o]"
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(AUD / 'narration.wav'), '-f', 'lavfi', '-i', f'aevalsrc=0.1:s=48000:d={TOTAL}', '-filter_complex', fc, '-map', '[o]', '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    g = np.frombuffer(r, np.float32); g = np.pad(g, (0, max(0, N - len(g))), mode='edge')[:N]; return -20 * np.log10(np.maximum(g, 1e-5) / 0.1)


def present(mu, vo, C, under=17.5, most=16.0):
    """The narration never stops for long here, so the plain ducking would bury the music. Lift it under the voice until it sits `under` dB below the voice (speech band), never more than 80 % of the ducking."""
    gr = duck_curve(vo); sm = speech(mu.mean(0) * db(MUSIC_DB) * db(-gr).astype(np.float32)); sv = speech(vo); ts, want = [0.0], [0.0]
    for c in C:
        lv = level(sv[int(c['t'] * SR):int((c['t'] + c['d']) * SR)])
        for t in np.arange(c['t'], c['t'] + c['d'], 0.25):
            seg = sm[int(max(0, t - 0.6) * SR):int((t + 0.6) * SR)]; ts.append(t); want.append(np.clip(lv - under - 10 * np.log10(np.mean(seg ** 2) + 1e-12), 0, most))
    w = np.interp(np.arange(N) / SR, ts, want); k = int(0.6 * SR); c = np.cumsum(np.pad(w, (k, k), mode='edge')); w = (c[k:] - c[:-k])[:N] / k
    lift = np.minimum(w, 0.8 * gr); print(f'music under the voice: lifted {np.mean(lift[gr > 6]):.1f} dB on average, most {lift.max():.1f} dB'); return mu * db(lift).astype(np.float32)


# ================================================================ sound effects
def footfalls(t0, t1, speed, stride, d0=0.0):
    """Times when a foot lands, for somebody moving at a steady speed (same walking cycle as walk() in engine/lib/actions.js)."""
    out, k = [], int(np.ceil((d0 - 0.25 * stride) / (0.5 * stride)))
    while True:
        t = t0 + (0.25 * stride + 0.5 * stride * k - d0) / speed
        if t >= t1: return out
        if t >= t0: out.append(t)
        k += 1


def sfx(C, vo):
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0, rv=0.12): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    def wood(times, g, rv=0.2): [P(Y.knock(0.62 + 0.12 * (i % 3)), t, g + (-2 if i % 2 else 0), 0.2 * (-1) ** i, rv) for i, t in enumerate(times)]
    def stamps(times, g, pan=0.2): [P(X.thump(70 if i % 2 else 62, 0.05), t, g, pan + 0.1 * (-1) ** i, 0.2) or P(Z.drip(300 + 40 * (i % 2), 0.09), t, g - 6, pan, 0.2) for i, t in enumerate(times)]     # a print soaks into the paper
    W = Y.wind(14)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5):
        n = int((t1 - t0) * SR); y = np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * env(n, fi, fo); P(y, t0, g, rv=0.1)
    # air behind the scenes (quiet)
    bed(W, 0, 6.2, -27, 0.02, 0.1); bed(W, 20.12, 21.1, -14, 0.05, 0.04); bed(W, 22.2, 33.0, -30, 0.5, 0.3); bed(W, 33.4, 35.1, -26, 0.2, 0.2); bed(W, 35.0, 43.9, -21, 0.3, 0.3); bed(W, 43.95, 57.4, -28, 0.2, 0.3); bed(W, 62.95, 69.8, -30, 0.5, 0.2)
    bed(W, 69.85, 74.5, -24, 0.2, 0.3); bed(W, 76.9, 84.9, -25, 0.3, 0.4); bed(W, 85.4, 90.0, -21, 0.4, 0.5); bed(W, 96.1, 100.2, -24, 0.1, 0.2)
    for t, p, k in ((22.45, -0.6, 1), (23.0, 0.6, 2), (24.3, -0.4, 3), (25.35, 0.7, 4), (26.05, -0.6, 5), (6.45, 0.6, 6), (7.15, 0.7, 7), (103.1, 0.6, 8), (110.9, -0.6, 9)): P(X.bird(k, 2 + k % 3), t, -23, p, 0.4)
    # 1. his steps are light. The other ones are heard only as prints on the map
    steps(footfalls(0.0, 2.9, 13.5 / 2.9, 5.1), -17, -0.1); P(Z.paper(0.4, 3), 0.55, -20, 0.1); stamps(np.arange(1.12, 3.0, 0.206), -11); P(st[1], 3.12, -17); P(X.creak(0.5, 90, 2), 3.45, -24, 0.4, 0.5); stamps((4.42, 4.82, 5.16, 5.46, 5.72, 5.94), -9)
    P(X.swish(0.5, 220, 1500), 5.28, -14); P(X.rustle(0.6, 21), 5.4, -19, 0.5, 0.3)
    # 2. her room
    P(X.creak(0.75, 260, 3), 6.26, -15, 0.4, 0.3); steps((6.52, 6.78, 7.08), -18, 0.3); steps((7.46, 7.70), -19, -0.2); P(Z.scrib(0.55, 8, 4), 8.30, -24, 0.3); P(Z.rawr(0.7, 128, 3), 8.86, -23, 0.2, 0.3)
    for i, t in enumerate((9.88, 9.97, 10.05, 10.16, 10.29)): P(Y.knock(1.7 + 0.25 * (i % 3)), t, -17 - i, 0.15 * (-1) ** i, 0.15)
    P(Z.paper(0.6, 5, 0.8), 10.80, -13, 0, 0.2); [P(S.pop(700 + 160 * i, 1300 + 200 * i, 0.06), t, -20, 0.2, 0.3) for i, t in enumerate((11.80, 11.98, 12.16))]; P(Z.scrib(0.35, 10, 6), 12.36, -20, 0.2)
    P(Z.scrib(0.95, 5, 7, 2200), 13.40, -19, -0.2); P(Z.paper(0.5, 8, 0.6), 14.05, -20); P(Z.scrib(0.92, 8.5, 8, 2600), 14.20, -14, 0.1, 0.2); P(Z.goo(0.95, 5, 0.8), 16.02, -12, 0, 0.3); [P(Z.drip(f, 0.12), t, -16, p, 0.4) for f, t, p in ((420, 16.55, -0.3), (330, 16.8, 0.3), (260, 17.05, 0))]
    P(X.bloop(380, 1250, 0.18), 18.34, -9, 0, 0.4); P(S.ding(), 18.36, -19, 0, 0.6); P(X.bloop(300, 800, 0.14), 18.56, -15, 0, 0.4); P(Y.suck(1.05, True), 18.70, -8, 0, 0.2); P(Z.paper(0.9, 9), 18.84, -11, 0, 0.2); P(X.slide_down(1300, 260, 0.62), 19.08, -17, 0, 0.3); P(S.splat(), 19.70, -7, 0, 0.3); P(X.plop(0.7, 6), 19.71, -10, 0, 0.4)
    # 3. he falls through white paper, lands, and the colours arrive
    P(X.slide_down(1500, 330, 0.92), 20.14, -17, 0, 0.4); P(X.flutter(0.85, 15, 3), 20.2, -17, 0.2); P(S.impact(1.3, 0.9), LAND, -4, 0, 0.25); P(S.splat(), LAND, -7, 0, 0.25); P(X.plop(0.7, 7), LAND + 0.03, -11, 0, 0.3); [P(Z.drip(f, 0.11), t, -17, p, 0.4) for f, t, p in ((520, 21.42, -0.4), (640, 21.60, 0.4), (460, 21.84, 0.1))]
    P(S.magic_sweep(1.2), FLOOD - 0.05, -9, 0, 0.3); P(Y.sparkle(1.7, 2300, 70, 3), FLOOD, -14, 0, 0.45); P(X.rustle(1.0, 5), FLOOD + 0.1, -16, 0.3, 0.3); P(X.swish(0.9, 260, 2400), 23.25, -15)
    # 4. a walk; then a twig snaps behind him, and the birds are gone
    steps(footfalls(24.97, 28.0, 14.5 / 2.63, 5.1), -19, -0.1); stamps(np.arange(26.48, 28.2, 0.235), -9); P(S.crunch(2), 28.27, -8, 0.55, 0.45); P(Y.knock(1.1), 28.28, -13, 0.55, 0.5); P(X.swish(0.3, 260, 1200), 28.48, -17)
    P(S.rumble_rise(1.6), 29.5, -15, 0, 0.3); [P(S.impact(1.0, 1.0), t, g, 0, 0.5) for t, g in ((29.86, -13), (30.62, -10))]; P(Z.scream(), SCREAM, -4.0, 0, 0.45); P(X.rustle(1.7, 6), SCREAM + 0.05, -13, -0.4, 0.3); P(X.flutter(1.2, 19, 4), SCREAM + 0.1, -15, 0.5, 0.3)
    P(X.swish(0.35, 300, 1500), 33.30, -13); steps((33.63, 33.91, 34.05), -12)
    # 5. run, the bridge, two chops
    steps(footfalls(34.12, 35.0, 19.9, 9), -12); P(X.rustle(0.8, 8), 34.15, -16, 0.4, 0.3); wood(footfalls(35.0, 36.1, 26.8, 9, 17.5), -9); P(X.creak(0.7, 150, 5), 35.05, -13, -0.3, 0.3); P(X.creak(0.6, 190, 6), 35.6, -14, 0.3, 0.3); P(S.thud(0.4), 36.15, -9); P(X.swish(0.22, 400, 1700), 36.22, -14)
    P(Z.chop(1), C1, -2.0, -0.2, 0.25); P(X.twang(38, 0.7), C1 + 0.02, -13, -0.3, 0.3); P(X.swish(0.22, 400, 1900), 36.78, -13); P(Z.chop(2), C2, -1.0, 0.2, 0.25); P(X.twang(36, 0.9), C2 + 0.02, -9, 0.3, 0.3); P(X.rope(0.3, 3), 37.28, -11, 0.1, 0.2)
    P(X.twang(33, 1.0), DROP - 0.03, -6, 0, 0.3); P(Z.planks(1.5), DROP, -4.5, 0, 0.3); P(X.swish(1.0, 1500, 180), DROP + 0.05, -10, 0, 0.3); P(S.impact(1.6, 1.0), 38.63, -9, 0, 0.7); P(S.crunch(3), 38.68, -15, 0, 0.6)
    stamps((39.06, 39.24, 39.42, 39.60, 39.78, 39.94), -8, 0.3); P(X.swish(0.75, 900, 320), 41.60, -20); P(Z.rub(0.5, 2), 41.95, -19, 0.1); steps((43.16, 43.63), -19, -0.2); P(X.rustle(0.7, 14), 42.98, -21, 0.7, 0.5)
    # 6. the temple
    P(X.flutter(0.9, 12, 5), 44.05, -19, 0.5, 0.6); P(S.rumble_rise(1.2), 43.95, -22, 0, 0.5); steps((45.28, 45.56), -20, -0.1, 0.6); [P(Z.drip(f, 0.12), t, -19, p, 0.9) for f, t, p in ((760, 45.42, 0.6), (640, 46.36, -0.6), (700, 49.4, 0.5), (610, 50.6, -0.6))]
    steps((47.02, 47.22, 47.42, 47.60), -13, 0, 0.45); P(S.thud(0.4), HUG, -12, 0, 0.3); P(Z.rub(0.35, 3), HUG + 0.02, -15, 0, 0.2); P(Z.goo(0.75, 7, 0.9), 48.28, -9, 0, 0.35); [P(Z.drip(f, 0.13), t, -11, 0, 0.6) for f, t in ((430, 48.74), (360, 48.98), (300, 49.28))]
    P(X.creak(1.6, 74, 8), 50.0, -13, 0, 0.6); P(S.bandpass(S.noise(1.7), 2600, 1.2) * env(int(1.7 * SR), 1.2, 0.05), 50.25, -20, 0, 0.6); P(Y.suck(0.42, True), 51.54, -11, 0, 0.2); P(S.impact(1.6, 1.0), FACE, -4, 0, 0.4)
    P(Z.goo(0.65, 9, 1.0), 53.0, -7, 0, 0.3); P(S.splat(), RISE, -5, 0, 0.35); P(S.impact(1.6, 1.1), RISE, -4, 0, 0.35); P(Z.goo(1.3, 11, 1.7), RISE + 0.05, -5, 0, 0.35); P(S.growl(1.0), 53.75, -9, 0, 0.45); P(Z.goo(0.8, 12, 0.7), 54.55, -10, 0, 0.3); P(S.growl(0.8), 55.2, -13, 0, 0.45)
    P(Y.roar(1.75, 56, 4), ROAR, -4.5, 0, 0.45); P(S.howl(1.6), ROAR + 0.05, -14, 0, 0.5); P(Z.goo(1.3, 13, 1.8), ROAR, -13, 0, 0.3); P(S.impact(1.6, 1.1), ROAR, -8, 0, 0.35)
    # 7. she writes
    for t, d, k in ((58.74, 0.26, 11), (59.06, 0.30, 12), (59.44, 0.32, 13), (59.82, 0.28, 14)): P(Z.scrib(d, 7, k, 3000), t, -10, 0.1, 0.2)
    for t, d, k in ((60.26, 0.18, 15), (60.46, 0.20, 16), (60.68, 0.12, 17)): P(Z.scrib(d, 13, k, 3600), t, -7, 0.1, 0.2)
    P(S.thud(0.3), 60.82, -12, 0.1, 0.2); stamps((61.06, 61.26, 61.46, 61.66, 61.86, 62.06, 62.26, 62.46), -9, 0.3); P(Z.paper(0.3, 12), 57.55, -18); P(Z.scrib(0.5, 11, 18, 4200), 62.96, -14, 0.1, 0.4)
    P(X.creak(0.8, 82, 9), 64.70, -20, 0, 0.6); P(X.swish(0.8, 1100, 300), 64.95, -17, 0, 0.4); P(Y.sparkle(0.8, 2700, 22, 9), 65.22, -17, 0, 0.5)
    CALL = Z.call(1.30, 1.22); P(CALL, 66.03, -4.0, 0, 0.55); steps((66.22, 66.61, 67.01, 67.40), -18); steps((67.79, 68.12), -14); [P(S.lowpass(Z.chop(3 + i), 1400), t, -9, -0.5, 0.9) for i, t in enumerate((67.98, 68.42))]; P(S.lowpass(Z.planks(1.0, 8), 1200), 68.54, -12, -0.5, 0.9)
    P(X.heart(1.2, 0.8, 0.9), 69.12, -8, 0, 0.3)
    # 8. he runs, it follows
    steps(footfalls(69.85, 71.42, 15, 9), -10); P(Z.goo(1.9, 15, 1.7), 69.9, -11, 0, 0.3); P(S.growl(0.9), 70.38, -10, 0, 0.4); P(Z.rub(0.34, 5), 71.44, -9, 0, 0.2); P(X.rustle(0.4, 16), 71.46, -14); P(S.growl(0.7), 71.95, -15, 0, 0.5)
    P(S.whoosh(0.62, 320, 3600, 1.3), 72.50, -6, 0, 0.25); [P(X.whip(0.13, 900, 2600), 72.70 + 0.14 * i, -15 + i, 0.3 * (-1) ** i, 0.2) for i in range(5)]; P(Y.clunk(1.7, 0.4), CATCH, -7, 0, 0.2); P(S.thud(0.4), CATCH, -5, 0, 0.15); P(S.pop(640, 260, 0.10), 73.93, -12, 0, 0.2)
    P(Z.scrib(0.66, 7, 21, 2600), 74.62, -16, -0.2); P(Z.scrib(0.62, 7, 22, 2600), 75.36, -16, 0.2); [P(S.shimmer(1.0, 1900, 26, k), t, -17, p, 0.5) for t, p, k in ((76.92, -0.4, 5), (78.18, 0.4, 6))]; P(S.growl(0.8), 78.9, -20, 0, 0.6)
    for t, d, k in ((80.42, 0.30, 23), (80.74, 0.28, 24), (81.04, 0.30, 25)): P(Z.scrib(d, 9, k, 3200), t, -8, 0.05, 0.2)
    P(S.crunch(2), 81.36, -13, 0, 0.2); [P(S.pop(900 - 120 * i, 500 - 60 * i, 0.05), 81.40 + 0.07 * i, -19, 0.1 * i, 0.3) for i in range(3)]; P(S.magic_sweep(0.75), 81.52, -9, 0, 0.35); P(X.creak(0.5, 170, 10), 82.12, -11, 0.1, 0.4); P(Z.hum_door(1.95), 82.14, -6, 0, 0.4); P(Y.sparkle(1.7, 2400, 60, 13), 82.2, -15, 0, 0.5)
    P(Y.suck(0.95, True), 82.74, -10, 0, 0.3); P(CALL, 82.62, -7.0, 0.1, 0.7); P(S.whoosh(0.7, 300, 2600, 1.2), 82.92, -9, 0.1, 0.3)
    P(Y.clunk(0.7, 0.8), SHUT1, -6, 0, 0.6); P(S.thud(0.5), SHUT1, -4, 0, 0.6); P(Y.sparkle(0.7, 2600, 26, 14)[::-1], 84.18, -16, 0, 0.6); P(S.impact(2.0, 1.1), NIGHT, -6, 0, 0.6); P(X.power_down(1.4), NIGHT - 0.04, -10, 0, 0.5)
    P(Z.goo(1.8, 17, 1.0), INK, -9, 0, 0.35); P(S.growl(1.2), 87.0, -16, 0, 0.7); P(S.lowpass(Y.roar(1.8, 48, 6), 500), 88.20, -9, 0, 0.6); P(Z.goo(1.2, 19, 1.9), 88.22, -8, 0, 0.4)
    for t, g in ((85.62, -9), (86.42, -8), (87.24, -7), (88.10, -7), (88.98, -7), (89.78, -11)): P(X.heart(1.4, 0.8, 0.9), t, g, 0, 0.35)
    # 9. the green line, the whole box, the dinosaur
    x = Z.scrib(1.75, 3.2, 31, 2600); n = len(x); a = (np.linspace(-0.8, 0.8, n) + 1) * np.pi / 4; P(np.stack([x * np.cos(a), x * np.sin(a)]).astype(np.float32) * 1.19, LINE, -4, rv=0.45); P(S.magic_sweep(1.9), LINE, -11, 0, 0.4); P(S.whoosh(1.5, 180, 2200, 1.0), 90.5, -11, 0, 0.4); P(Y.sparkle(1.8, 1900, 70, 15), 90.7, -14, 0, 0.5)
    [P(Z.scrib(0.22, 10, 40 + i, 3300), t, -12, 0.1, 0.15) for i, t in enumerate((92.56, 92.86, 93.16))]; [P(Y.knock(1.6 + 0.3 * (i % 3)), t, -13 - (i % 2), 0.3 * (-1) ** i, 0.15) for i, t in enumerate((93.50, 93.57, 93.66, 93.74, 93.86))]
    P(Z.scrib(0.80, 15, 47, 3000), 93.94, -7, 0.1, 0.2); steps((94.30, 94.45, 94.60), -14); P(S.shimmer(0.7, 2300, 30, 9), WAKE, -11, 0, 0.35); [P(S.pop(520, 980, 0.05), t, -13, 0.1, 0.2) for t in (94.92, 95.06)]
    P(S.pop(200, 760, 0.12), POP, -3, 0, 0.15); P(Z.paper(0.3, 15), POP, -9); P(S.thud(0.4), 95.45, -5); P(Z.rawr(0.42, 150, 5), 95.47, -4, 0, 0.2); P(S.boing(0.35), 95.62, -13); P(S.whoosh(0.42, 300, 3600, 1.2), HOP - 0.02, -6); P(X.plop(0.5, 9), 96.07, -9, 0, 0.3)
    P(S.whoosh(0.46, 3000, 260, 1.2), 96.12, -6, 0, 0.2); P(Y.chomp(), BITE, 0.0, 0, 0.2); P(S.impact(1.4, 1.1), BITE, -3, 0, 0.3); P(S.splat(), BITE + 0.01, -5, 0, 0.3); [P(X.swish(0.14, 420, 1300), t, -10, p) for t, p in ((97.0, -0.4), (97.14, 0.4), (97.30, -0.4))]; P(S.growl(0.45), 97.0, -12, 0, 0.2); P(X.gulp(), GULP, -0.5, 0, 0.2)
    [P(Y.chomp(), t, -14, 0, 0.1) for t in (97.70, 97.86)]; [P(Z.scrib(0.11, 14, 50 + i, 3400), 97.92 + 0.105 * i, -11, 0.5 - 0.2 * i, 0.2) for i in range(6)]; P(X.creak(0.32, 200, 12), OPEN2, -11, 0.2, 0.3); P(Z.hum_door(1.3), OPEN2, -10, 0.2, 0.4); P(Z.goo(0.5, 21, 0.6)[::-1], 98.64, -11, -0.1, 0.2); P(Y.sparkle(0.6, 2600, 30, 17), 98.90, -14, -0.1, 0.4)
    steps((99.20, 99.32, 99.42), -11); P(S.whoosh(0.56, 300, 3000, 1.2), LEAP - 0.02, -7, 0.1, 0.25); P(Y.clunk(0.75, 0.6), SHUT2, -3, 0, 0.4); P(S.thud(0.5), SHUT2, -2, 0, 0.4); P(S.shimmer(0.5, 2600, 26, 11), 100.30, -14, 0, 0.4)
    # 10. home
    P(S.pop(220, 900, 0.13), OUT - 0.02, -4, 0, 0.15); P(Z.paper(0.35, 17), OUT - 0.04, -8); P(X.slide_up(420, 1100, 0.32), OUT, -17); P(X.slide_down(1000, 330, 0.24), 100.98, -18); P(S.thud(0.45), HOME, -4, 0, 0.12); P(Y.knock(0.7), HOME, -8, 0, 0.15); steps((101.52, 101.70, 101.87, 102.02), -13, -0.3)
    P(S.thud(0.35), 102.20, -12); P(Z.rub(0.5, 7), 102.20, -14); P(Y.sparkle(0.7, 2800, 18, 19), 103.44, -20, 0.1, 0.4); P(S.clap(), FIVE, -3, 0, 0.2); P(S.pop(500, 1200, 0.06), FIVE, -10, 0, 0.2); [P(S.boing(0.25), t, -19, -0.2) for t in (105.12, 105.46)]
    P(S.rumble_rise(0.66), 105.74, -7, 0, 0.15); P(Z.paper(0.7, 19), 105.72, -9); P(S.pop(170, 800, 0.15), BURST, -2, 0, 0.2); P(S.impact(1.0, 0.7), BURST, -7, 0, 0.2); P(Z.paper(0.35, 20), BURST, -8); P(S.whoosh(0.4, 400, 1800, 1.2), BURST, -11); P(S.impact(1.2, 0.9), DL, -4, 0, 0.15); P(Z.rawr(0.38, 190, 9), 107.02, -10, 0, 0.15)
    P(S.boing(0.35), NUDGE, -12, 0.1); [P(S.pop(420 + 110 * i, 1000 + 190 * i, 0.08), t, -7, 0.3 * (-1) ** i, 0.2) for i, t in enumerate((108.42, 108.62, 108.84, 109.04, 109.20))]; P(X.flutter(0.7, 20, 11), 109.1, -20, 0.4); P(Y.chomp(), SNAP, -6, 0.1, 0.1); P(X.gulp(), 109.98, -14, 0.1, 0.1)
    P(Z.scrib(0.42, 8, 60, 3000), 110.06, -12, 0, 0.15); P(S.pop(380, 1000, 0.08), 110.50, -10, 0, 0.2); P(S.ding(), 110.52, -13, 0, 0.4); [P(X.swish(0.18, 500, 1000), t, -22, p) for t, p in ((110.8, -0.3), (111.1, 0.3), (111.4, -0.3), (111.7, 0.3))]; P(Z.rawr(0.5, 175, 12), 112.12, -10, 0.1, 0.2)
    y = b.out(2.0, 5600)
    # give way to the voice (line by line, until it stands 14 dB above the effects in the speech band), except for the biggest hits
    t = np.arange(N) / SR; g = np.zeros(N, np.float32); sv, sy = speech(vo), speech(y.mean(0))
    for c in C:                                                                 # in pieces of 1.5 s, because these lines are long
        k = max(1, int(round(c['d'] / 1.5))); e = np.linspace(c['t'], c['t'] + c['d'], k + 1)
        for q in range(k):
            i, j = int(e[q] * SR), int(e[q + 1] * SR); near = level(sv[i:j]) - 10 * np.log10(np.mean(sy[i:j] ** 2) + 1e-12); cut = -np.clip(14.5 - near, 3, 20)
            g = np.minimum(g, cut * np.clip(np.minimum((t - e[q] + 0.10) / 0.12, (e[q + 1] + 0.12 - t) / 0.2), 0, 1)).astype(np.float32)
    big = np.zeros(N, np.float32)
    for h, d in ((18.34, 0.2), (SCREAM, 0.12), (C1, 0.25), (C2, 0.3), (HUG, 0.15), (48.28, 0.3), (RISE, 0.35), (66.03, 0.25), (CATCH, 0.25), (SHUT1, 0.35), (NIGHT, 0.35), (LINE, 0.25), (POP, 0.2), (95.45, 0.2), (BITE, 0.35), (GULP, 0.2), (SHUT2, 0.3), (FIVE, 0.2), (BURST, 0.25), (DL, 0.25), (SNAP, 0.2)): big = np.maximum(big, np.clip(np.minimum((t - h + 0.03) / 0.03, (h + d - t) / 0.2), 0, 1))
    y *= db(g * (1 - 0.72 * big))
    return np.where(np.abs(y) > 0.75, np.sign(y) * (0.75 + 0.23 * np.tanh((np.abs(y) - 0.75) / 0.23)), y).astype(np.float32)


def main():
    t0 = time.time(); C = cues(); vo = narration(C); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx, C, vo); mu, fx = jm.result(), js.result()      # both at the same time
    mu = present(mu, vo, C); pk = max(1.0, np.abs(mu).max() / 0.95); S.write(AUD / 'music.wav', (mu / pk).T); S.write(AUD / 'sfx_bed.wav', fx.T)
    print(f'music and sfx {time.time() - t0:.0f}s, peaks: voice {np.abs(vo).max():.2f} music {np.abs(mu).max():.2f} sfx {np.abs(fx).max():.2f}')
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made, see build_audio.py; the end lies after the film so that the last note is not faded)\n0,{TOTAL + 2},{AUD / "music.wav"},{MUSIC_DB + 20 * np.log10(pk):.2f}\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db (self-made, see build_audio.py)\n0,{AUD / "sfx_bed.wav"},-5\n')
    if '--no-mix' in sys.argv: return
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tail', '0', '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)
    print(f'total {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
