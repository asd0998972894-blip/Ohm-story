"""The day gravity was gone: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-24_gravity_gone/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, trimmed, x1.12) + engine/episodes/gravity_gone/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
All times are seconds on the final timeline and mirror the scene files s1.js ... s8.js; change them together.
The little tune of the story: C E G B going up when things float, and the same notes going down when they come back.
"""
import json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(AUD))
import extra_synth as X  # noqa: E402
from extra_synth import Y, S, SR, env  # noqa: E402

db = Y.db
TOTAL = 125.4
N = int(round(TOTAL * SR))
THUD, POCKET, HEAVY, CATCH, LAND, FLOP, BURST, RIP = 11.13, 14.32, 32.92, 42.85, 43.92, 57.02, 61.5, 66.12
RELEASE, THROW, SNAP, WAVE, BEAT, PLOP, CAT, TADA, OUT = 84.3, 94.12, 97.08, 100.45, 102.95, 106.95, 109.0, 116.42, 119.01
STONE = [57.6, 58.5, 58.82, 59.75, 60.05, 60.95, 61.2]                       # same list as BEATS in s5.js
TEAR = [68.55, 68.6, 68.75, 68.85, 69.05, 69.2, 69.42, 69.62, 70.4, 70.72, 71.15]   # houses, as in s6a.js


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
        x = soft(x)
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
    js = ROOT / 'engine/episodes/gravity_gone/vo_cues.js'
    return json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))


def level(x):
    """Loudness of the spoken parts only (dB RMS of the louder 50 ms pieces)."""
    w = 2400; e = np.array([np.mean(x[i:i + w] ** 2) for i in range(0, max(1, len(x) - w), w)]) + 1e-12; return 10 * np.log10(np.mean(e[e > e.max() * 10 ** -2.2]))


def speech(x):
    """Keep only the band that carries speech (300 - 4000 Hz)."""
    return S.lowpass(S.highpass(x, 300), 4000)


def mend(x):
    """Trimming the silence leaves one empty sample near both ends of a line (a faint tick): draw the wave through it again."""
    x = x.copy(); d = np.abs(np.diff(x, 2)); n = len(x)
    for a, b in ((int(0.005 * SR), int(0.06 * SR)), (n - int(0.09 * SR), n - int(0.02 * SR))):
        for _ in range(2):
            k = a + int(np.argmax(d[a:b])); around = np.sort(np.concatenate([d[k - 48:k - 6], d[k + 6:k + 48]])); c = k + 1
            if d[k] < 0.004 or d[k] < 4 * around[int(0.8 * len(around))]: break
            q = np.r_[c - 14:c - 5, c + 6:c + 15]; f = np.polyfit((q - c) / 14, x[q], 5); x[c - 5:c + 6] = np.polyval(f, np.arange(-5, 6) / 14); d = np.abs(np.diff(x, 2))
    return x


def narration(C):
    out = np.zeros(N, np.float32)
    lines = [mend(S.read(AUD / 'vo_proc' / f"{c['id']}.wav")) for c in C]; lv = [level(x) for x in lines]; mid = np.median(lv)
    for c, x, l in zip(C, lines, lv): S.place(out, x * db(np.clip(0.6 * (mid - l), -1.5, 3.0)), c['t'])
    # only the few sharpest peaks are held at 0.6 (look-ahead 4 ms), so the whole mix can reach -14 LUFS without distortion
    h = 192; pk = np.max(np.abs(np.pad(out, (h, h))[np.arange(0, N + 2 * h - h, h)[:, None] + np.arange(h)[None, :]].reshape(-1, h)), axis=1); need = np.minimum(1, 0.6 / np.maximum(pk, 1e-6))
    need = np.minimum(np.minimum(need, np.roll(need, 1)), np.roll(need, -1)); g = need.copy()
    for i in range(1, len(g)): g[i] = min(need[i], g[i - 1] + (1 - g[i - 1]) * 0.055)
    gain = np.interp(np.arange(N), np.arange(len(g)) * h - h + h / 2, g).astype(np.float32); print(f'voice peaks: limiter works {100 * np.mean(gain < 0.97):.1f}% of the time, most {20 * np.log10(gain.min()):.1f} dB')
    return np.clip(out * gain, -0.66, 0.66)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, H, C, Sn = S.kick(), S.hat(), S.clap(), S.snare()
    def run(notes, t0, step, inst=X.harp, g=0.6, dur=1.4, rv=0.4, spread=0.5): [A(inst(n, dur), t0 + i * step, g, spread * np.sin(1.3 * i), rv) for i, n in enumerate(notes)]
    # ---- 1. hook: a whole town in the air. Open floating chord, harp runs that only go up. Then: he stands there. Bomp.
    A(Y.strings([53, 60, 64, 71, 76], 2.4, 3200, 0.02, 0.10), 0, 0.85, rv=0.3); A(Y.choir([72, 76, 83], 2.4, 'o', 0.03, 0.10), 0, 0.55, rv=0.4); A(Y.drone(41, 2.4, 0.05, 0.1), 0, 0.6)
    run([65, 69, 71, 72, 76, 79, 83, 84, 88, 91, 95, 96, 100, 103], 0.02, 0.155, g=0.7); run([84, 88, 91, 95, 96, 100, 103, 107], 0.6, 0.2, Y.box, 0.30, 1.0, 0.5, 0.8)
    A(X.tuba(41, 0.30), 2.52, 0.9, 0, 0.1); A(Y.pizz(53, 0.35), 2.52, 0.55); A(X.tuba(36, 0.42), 3.24, 1.0, 0, 0.1); A(Y.xylo(84), 3.24, 0.35, 0.2)
    # ---- 2. yesterday morning: a little walking tune in C
    bt = 0.425
    def stroll(t0, beats, lead=X.flute, g=1.0):
        bass = [48, 43, 45, 43, 41, 43]; ch = [[60, 64, 67], [60, 64, 67], [60, 64, 69], [59, 62, 67], [60, 65, 69], [59, 62, 67]]
        for i, t in grid(t0, t0 + beats * bt, bt):
            A(Y.pizz(bass[i % 6], 0.45, 0.9), t, 0.85 * g, -0.1, 0.15); [A(Y.pizz(n, 0.28, 0.6), t + bt / 2, 0.30 * g, p, 0.2) for n, p in zip(ch[i % 6], (-0.4, 0, 0.4))]; A(Y.shaker(), t + bt / 2, 0.28 * g, 0.35)
            A(Y.strings(ch[i % 6], bt * 1.2, 1300, 0.08, 0.15), t, 0.20 * g, rv=0.3)
        for q, n, d in ((0, 76, 1), (1, 79, .5), (1.5, 81, .5), (2, 79, 1), (3, 76, .5), (3.5, 74, .5), (4, 72, 1), (5, 74, .5), (5.5, 76, .5)):
            if q < beats: A(lead(n, d * bt * 0.96), t0 + q * bt, 0.62 * g, 0.15, 0.3); A(Y.box(n + 12, 0.7, 0.5), t0 + q * bt, 0.22 * g, -0.2, 0.4)
    stroll(3.9, 6)
    # the hollow: something glows in there
    A(Y.glass([69, 76, 83], 3.3, 0.5, 0.5, 0.4), 6.45, 0.9, rv=0.5); A(Y.strings([45, 52, 59, 60], 1.9, 750, 0.4, 0.3), 6.45, 0.65, rv=0.4); run([57, 64, 71, 72, 76], 6.6, 0.32, g=0.62)
    A(Y.strings([53, 60, 64, 71], 1.65, 1800, 0.4, 0.25), 8.1, 0.65, rv=0.4); A(Y.choir([64, 71], 1.6, 'o', 0.5, 0.3), 8.1, 0.45, rv=0.5); run([72, 76, 79, 83], 8.22, 0.34, Y.box, 0.62, 1.8, 0.5)
    # so small... and so heavy
    for i, n in enumerate((60, 62, 64, 65, 67, 69)): A(Y.pizz(n, 0.35, 0.8), 9.66 + 0.21 * i, 0.72, 0.1); A(Y.pizz(n - 12, 0.35, 0.8), 9.66 + 0.21 * i, 0.5, -0.1); (i % 2) and A(Y.xylo(n + 24), 9.66 + 0.21 * i, 0.22, 0.4)
    for n, t in ((36, 11.50), (37, 11.78), (39, 12.0)): A(X.tuba(n, 0.22), t, 0.8, 0, 0.1)
    stroll(12.15, 5); A(X.tuba(36, 0.5), 14.275, 1.0, 0, 0.12); A(Y.pizz(48, 0.4), 14.275, 0.8)
    # he whistles, and the chords under him turn dark
    A(Y.whistle([(76, 0, 0.36), (79, 0.425, 0.19), (81, 0.64, 0.19), (79, 0.85, 0.38), (76, 1.275, 0.19), (74, 1.49, 0.19), (72, 1.70, 0.38), (74, 2.125, 0.19), (76, 2.34, 0.50)]), 15.05, 0.34, 0.2, 0.4)
    for i, t in grid(15.05, 18.2, bt): r = (45, 52, 41, 48, 38, 45, 40, 40)[i % 8]; A(Y.pizz(r, 0.45, 0.9), t, 0.8, -0.1, 0.18); (i < 5) and [A(Y.pizz(n, 0.28, 0.6), t + bt / 2, 0.24, p, 0.2) for n, p in zip(([57, 60, 64], [57, 60, 64], [57, 60, 65], [57, 60, 65], [57, 62, 65])[i], (-0.4, 0, 0.4))]
    A(Y.drone(33, 2.6, 1.4, 0.15), 15.7, 0.9); A(Y.strings([45, 52, 53, 59], 1.85, 900, 0.9, 0.12, trem=6), 16.4, 0.75, rv=0.3); A(Y.taiko(46, 1.3), 16.49, 0.75, rv=0.35); A(Y.horns([33, 40], 1.2, 800, 0.1, 0.5), 16.49, 0.45, rv=0.3); A(Y.rise(1.15, 180, 3800), 17.12, 0.42, rv=0.2)
    # ---- 3. the morning nothing stays down: a waltz, because everything floats
    def waltz(t0, bar, chords, tune, big=False, g=1.0):
        for j, (root, ch) in enumerate(chords):
            t = t0 + j * bar; A(Y.pizz(root, 0.5, 0.95), t, 0.9 * g, -0.1, 0.15)
            for k in (1, 2): [A(Y.pizz(n, 0.26, 0.62), t + k * bar / 3, 0.33 * g, p, 0.22) for n, p in zip(ch, (-0.45, 0, 0.45, 0.2))]; A(Y.shaker(), t + k * bar / 3, 0.26 * g, 0.35)
            A(Y.strings(ch, bar * 1.12, 2300 if big else 1400, 0.10, 0.2), t, (0.50 if big else 0.24) * g, rv=0.35)
            if big: A(S.bass(root, 0.24, 420), t, 0.30 * g); A(K, t, 0.45 * g, rv=0.03); [A(Y.horns([n], bar / 3 * 0.7, 1700), t + k * bar / 3, 0.13 * g, 0, 0.2) for k in (1, 2) for n in ch[:3]]
        for q, n, d in tune:
            t = t0 + q * bar / 3; A(X.flute(n, d * bar / 3 * 0.97), t, 0.60 * g, 0.15, 0.35); A(Y.box(n + 12, 1.0, 0.6), t, 0.32 * g, -0.25, 0.45)
            if big: A(Y.strings([n, n + 12], d * bar / 3 * 1.02, 3600, 0.05, 0.12), t, 0.34 * g, -0.1, 0.35)
    F_, GF, G7, CE, G_, Am = (41, [57, 60, 64]), (41, [59, 62, 67]), (43, [59, 62, 65]), (40, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69])
    run([60, 65, 69, 71], 18.32, 0.105, g=0.6)
    waltz(18.74, 1.0, [F_, GF, F_, G7], [(0, 72, 2), (2, 76, 1), (3, 83, 2), (5, 81, 1), (6, 79, 2), (8, 76, 1), (9, 77, 1), (10, 76, 1), (11, 74, 1)])
    run([72, 76, 79, 83, 84, 88, 91, 95], 19.95, 0.07, g=0.5); run([67, 72, 76, 79, 84, 88, 91, 96], 22.72, 0.06, g=0.55); run([65, 69, 72, 77, 81, 84, 89, 93, 96], 23.72, 0.055, g=0.5)
    waltz(22.74, 1.0, [CE, F_, G_, Am], [(0, 79, 1), (1, 84, 1), (2, 88, 1), (3, 91, 3), (6, 89, 1), (7, 88, 1), (8, 86, 1), (9, 84, 1), (10, 83, 1), (11, 79, 1)], True); A(Y.crash(), 23.74, 0.32, 0.2)
    # the cat sleeps through all of it: a lullaby
    def lullaby(t0, bars, bar=1.15, g=1.0):
        tune = [67, 76, 72, 69, 77, 74, 71, 79, 77, 72, 76, 79]; bass = [48, 53, 43, 48]; mid = [(64, 60), (65, 60), (62, 59), (64, 60)]
        for j in range(bars):
            A(X.harp(bass[j % 4], 1.5, 0.8), t0 + j * bar, 0.75 * g, -0.2, 0.3); [A(X.harp(n, 0.9, 0.5), t0 + (j + (k + 1) / 3) * bar, 0.5 * g, 0.2, 0.3) for k, n in enumerate(mid[j % 4])]
            [A(Y.box(tune[(3 * j + k) % 12], 1.5, 0.62), t0 + (j + k / 3) * bar, 0.85 * g, 0.15, 0.45) for k in range(3)]
    lullaby(26.75, 3)
    # hey, wait: why does he not float? tip... toe... and then: silence for the jump
    for n, t in ((45, 30.42), (51, 30.84), (50, 31.62), (45, 31.94)): A(Y.pizz(n, 0.4, 0.9), t, 0.85, 0, 0.15)
    # above the clouds nobody comes back
    A(Y.strings([57, 64, 71, 72], 1.5, 2400, 0.12, 0.4), 33.42, 0.55, rv=0.4); A(Y.choir([69, 76], 1.5, 'o', 0.25, 0.5), 33.5, 0.5, rv=0.5); run([69, 71, 76, 81, 83, 88, 93], 33.5, 0.14, g=0.5)
    A(Y.strings([41, 48, 56, 59], 1.55, 950, 0.25, 0.12, trem=6), 34.7, 0.8, rv=0.3); A(Y.drone(29, 1.55, 0.3, 0.1), 34.7, 0.8); A(Y.taiko(46, 1.2), 35.24, 0.75, rv=0.35); A(Y.horns([32, 41, 44], 0.85, 1000, 0.03, 0.3), 35.24, 0.5, rv=0.3)
    # ---- 4. the girl on the lamp post: a tight ticking string figure, then a sprint of eight beats that ends in the catch
    A(Y.strings([57, 60, 63, 66], 2.8, 2100, 0.25, 0.08, trem=9), 36.72, 0.55, rv=0.3)
    for i, t in grid(36.72, 39.45, 0.21): A(Y.spicc((45, 45, 46, 45, 48, 45, 46, 44)[i % 8], 0.18, 0.9 if i % 4 == 0 else 0.62, 1900), t, 0.85, -0.2, 0.15); (i % 2 == 0) and A(Y.tick(i % 4 == 0), t, 0.09, 0.4, 0.3)
    for t in (38.57, 39.12): A(Y.strings([75, 76, 81, 82], 0.32, 5200, 0.005, 0.2, trem=14), t, 0.55, rv=0.35); A(Y.taiko(50, 0.6), t, 0.7)
    def gallop(t0, t1, beat, bars, vel=1.0, drums=True):
        pat = [0, 0, 3, 0, 7, 0, 3, 0, 8, 0, 7, 0, 3, 0, 2, 0]; q = beat / 4
        for i, t in grid(t0, t1, q):
            s = i % 16; r, third = bars[(i // 16) % len(bars)]; p = pat[s]; p = third if p == 3 else p
            A(Y.spicc(r + p, 0.13, 0.95 if s % 4 == 0 else 0.6, 3000), t, 0.85 * vel, -0.35, 0.12); A(Y.spicc(r + p + 12, 0.12, 0.6, 3600), t, 0.38 * vel, 0.4, 0.15)
            if not drums: continue
            if s in (0, 3, 6, 8, 11, 14): A(K, t, 0.85 * vel, rv=0.03)
            if s in (4, 12): A(Sn, t, 0.60 * vel, 0.05, 0.18); A(Y.taiko(72, 0.4), t, 0.45 * vel)
            if s % 2 == 0: A(S.bass(r - 24 + (12 if s in (6, 14) else 0), 0.15, 700), t, 0.55 * vel, 0, 0.03); A(H, t, 0.26 * vel, 0.4)
    b4 = 0.41875; gallop(39.5, CATCH - 0.05, b4, [(50, 3), (53, 4)])
    for q, n, d in ((0, 74, 1), (1, 77, 1), (2, 81, 1.5), (3.5, 79, 0.5), (4, 77, 1), (5, 81, 1), (6, 84, 1.9)): A(Y.horns([n - 12, n - 24], d * b4, 2700, 0.02, 0.08), 39.5 + q * b4, 0.70, 0.1, 0.25); A(Y.strings([n], d * b4, 4200, 0.03, 0.08), 39.5 + q * b4, 0.36, -0.1, 0.3)
    A(Y.rise(0.85, 220, 5200), 41.98, 0.45, rv=0.2)
    A(Y.strings([53, 60, 65, 69, 72, 77], 0.75, 4300, 0.008, 0.3), CATCH, 0.95, rv=0.35); A(Y.horns([41, 53, 60, 65], 0.6, 2800, 0.01, 0.25), CATCH, 0.8, rv=0.3); A(Y.choir([72, 77, 81], 0.7, 'a', 0.02, 0.3), CATCH, 0.7, rv=0.4); A(Y.crash(), CATCH, 0.55, 0.1); A(K, CATCH, 1.0, rv=0.05)
    run([93, 89, 84, 81, 77, 72, 69, 65], 43.28, 0.076, g=0.6, dur=0.7)
    # let go: she goes up, and so does the tune. Hold on: it comes down again
    A(Y.strings([53, 60, 64], 2.5, 1300, 0.4, 0.35), 44.45, 0.36, rv=0.35)
    for n, t in ((72, 44.55), (76, 44.78), (79, 45.0), (83, 45.22), (83, 45.60), (79, 45.74), (76, 45.88), (72, 46.02), (76, 46.40), (79, 46.54), (76, 46.68), (72, 46.82)): A(X.harp(n, 1.0, 0.8), t, 0.75, 0.2, 0.35); A(Y.box(n + 12, 0.9, 0.6), t, 0.42, -0.2, 0.45)
    for n, t in ((41, 44.55), (48, 46.02), (48, 46.82)): A(Y.pizz(n, 0.5, 0.95), t, 0.9)
    # so there is something in him
    A(Y.glass([76, 83], 3.2, 0.7, 0.4, 0.42), 47.0, 0.85, rv=0.5); A(Y.strings([45, 52, 59, 60], 1.95, 900, 0.5, 0.3), 47.0, 0.55, rv=0.35); run([57, 60, 64, 71], 47.1, 0.36, g=0.55)
    A(Y.strings([53, 60, 64, 71], 1.45, 1700, 0.35, 0.25), 48.8, 0.70, rv=0.4); A(Y.choir([60, 64, 71], 1.45, 'o', 0.4, 0.3), 48.8, 0.50, rv=0.5)
    # ---- 5. the stone from yesterday
    for n, t in ((40, 50.72), (41, 50.98), (43, 51.24)): A(X.tuba(n, 0.2), t, 0.72, 0, 0.1); A(Y.pizz(n + 12, 0.3), t, 0.5)
    A(Y.strings([53, 60, 64, 71, 76], 1.75, 2500, 0.06, 0.4), 51.6, 0.72, rv=0.4); A(Y.choir([64, 71, 76], 1.7, 'o', 0.1, 0.5), 51.6, 0.55, rv=0.5); run([72, 76, 79, 83, 88], 51.66, 0.15, Y.box, 0.60, 1.8, 0.5)
    for i, t in grid(53.36, 54.9, 0.385): A(Y.pizz((45, 52, 48, 47)[i % 4], 0.4, 0.85), t, 0.8, 0, 0.18); A(Y.xylo((None, 76, None, 74)[i % 4] or 60), t, 0.30 if i % 2 else 0.0, 0.3)
    run([60, 64, 67, 71, 72, 76, 79, 83, 84, 88, 91, 95, 96], 55.02, 0.145, g=0.72, dur=1.1); A(Y.strings([60, 64, 67, 71], 1.9, 2300, 1.2, 0.05, trem=5), 55.02, 0.55, rv=0.35)
    # it beats: nearly nothing but the stone, then everything at once
    A(Y.drone(29, 2.3, 1.2, 0.4), 57.5, 0.55); A(Y.glass([88], 2.2, 1.2, 0.5, 0.30), 57.5, 0.8, rv=0.5)
    A(Y.strings([41, 48, 55, 60], 1.92, 1300, 1.75, 0.05), 59.6, 0.95, rv=0.3); A(Y.choir([53, 60, 64], 1.92, 'o', 1.7, 0.05), 59.6, 0.90, rv=0.45); A(Y.rise(1.35, 160, 5200), 60.14, 0.42, rv=0.2)
    for k in np.linspace(0, 1, 13): A(Y.taiko(60, 0.4), 60.95 + 0.52 * k, 0.12 + 0.42 * k, 0, 0.2)
    A(Y.strings([41, 53, 60, 64, 67, 71, 76, 83], 1.75, 4200, 0.01, 0.35), BURST, 1.0, rv=0.4); A(Y.choir([65, 72, 76, 83], 1.75, 'a', 0.02, 0.4), BURST, 1.0, rv=0.5); A(Y.horns([41, 48, 53, 60], 1.6, 2300, 0.01, 0.4), BURST, 0.75, rv=0.35)
    A(Y.crash(), BURST, 0.6, -0.1); A(Y.taiko(42, 1.4), BURST, 1.0, rv=0.35); run([72, 76, 79, 83, 84, 88, 91, 95, 96, 100, 103], BURST + 0.05, 0.09, g=0.5)
    # wait... so all of this was me
    for n, t in ((57, 63.55), (56, 63.93), (57, 64.31), (52, 64.69), (53, 65.07)): A(Y.pizz(n, 0.35, 0.85), t, 0.75, 0, 0.18); A(Y.pizz(n - 12, 0.35, 0.8), t, 0.5)
    A(Y.reed(64, 0.24, 0.8), 65.50, 0.55, 0.1, 0.2); A(Y.reed(63, 0.24, 0.8), 65.74, 0.55, 0.1, 0.2)
    A(Y.horns([38, 45, 50], 1.0, 1300, 0.02, 0.2), RIP, 0.85, rv=0.3); A(Y.taiko(44, 1.2), RIP, 0.95, rv=0.3); A(Y.rise(0.92, 160, 4200), 66.15, 0.42, rv=0.2)
    for k in np.linspace(0, 1, 14) ** 0.85: A(Sn, 66.35 + 0.70 * k, 0.10 + 0.40 * k, 0, 0.15)
    # ---- 6. chase: D minor - B flat - C, 153 BPM, a new chord exactly when the picture changes to the hill
    b6 = 0.3925; gallop(68.26 - 3 * b6, 68.2, b6, [(50, 3)], 0.8, False)
    for q in (0, 1, 2, 2.5): A(Y.strings([50, 57, 62, 65], 0.2, 2600, 0.01, 0.08), 68.26 - 3 * b6 + q * b6, 0.65, rv=0.2); A(Y.taiko(58, 0.5), 68.26 - 3 * b6 + q * b6, 0.6)
    gallop(68.26, 72.95, b6, [(50, 3), (46, 4), (48, 4)]); A(Y.crash(), 68.26, 0.45, 0.2)
    for q, n, d in ((0, 74, 1.5), (1.5, 77, .5), (2, 81, 2), (4, 82, 1.5), (5.5, 81, .5), (6, 77, 2), (8, 79, 1), (9, 76, 1), (10, 84, 1), (11, 81, 0.9)): A(Y.horns([n - 12, n - 24], d * b6, 2700, 0.02, 0.07), 68.26 + q * b6, 0.75, 0.1, 0.25); A(Y.strings([n, n + 12], d * b6, 4400, 0.03, 0.07), 68.26 + q * b6, 0.36, -0.1, 0.3)
    A(Y.taiko(46, 1.3), 72.97, 0.9, rv=0.35); A(Y.horns([33, 45, 52], 0.7, 1300, 0.01, 0.4), 72.97, 0.55, rv=0.35)
    A(Y.strings([38, 45, 53, 57], 2.5, 1000, 0.5, 0.35), 73.05, 0.62, rv=0.35); [A(Y.tick(i % 2 == 0), t, 0.10, -0.3, 0.3) for i, t in grid(73.4, 75.45, 0.31)]; A(Y.pizz(65, 0.35, 0.9), 74.10, 0.85); A(Y.pizz(59, 0.45, 0.9), 74.36, 0.85)
    # the picture in his head: without the stone he is the one who flies away
    A(Y.glass([69, 75, 81], 2.8, 0.25, 0.7, 0.45), 75.55, 0.95, rv=0.5); A(Y.strings([45, 51, 57, 63], 1.65, 1000, 0.35, 0.1, trem=5), 75.55, 0.62, rv=0.35)
    run([63, 66, 69, 72, 75, 78, 81, 84, 87, 90, 93, 96, 99], 77.11, 0.068, g=0.68, dur=0.9); A(Y.strings([75, 81, 87], 1.1, 3800, 0.1, 0.8, trem=8), 77.11, 0.42, rv=0.4); A(Y.box(99, 1.6, 0.5), 78.1, 0.45, 0.5, 0.6)
    # there is one string, and he ties it around her: the theme of the ending, on a piano
    def keys(t0, t1, lh, arp, mel, g=1.0):
        [A(Y.piano(n, 2.6, 0.60), t0 + 0.018 * k, 0.72 * g, -0.25, 0.3) for k, n in enumerate(lh)]
        for k, n in enumerate(arp): A(Y.piano(n, 1.7, 0.42), t0 + (t1 - t0) * k / len(arp) + 0.004 * (k % 3), 0.55 * g, 0.15, 0.32)
        for t, n in mel: A(Y.piano(n, 2.2, 0.74), t, 0.74 * g, 0.2, 0.35)
    keys(78.5, 80.4, [41, 48], [57, 60, 64, 67, 64, 60, 64, 60], [(78.5, 72), (78.98, 76), (79.45, 79)])
    keys(80.4, 82.2, [40, 48], [55, 60, 64, 67, 64, 60, 64, 60], [(80.4, 76), (81.3, 74), (81.75, 72)])
    A(Y.strings([53, 57, 60, 64], 2.0, 1000, 0.8, 0.4), 78.5, 0.26, rv=0.4); A(Y.strings([52, 55, 60, 64], 1.9, 1000, 0.5, 0.4), 80.4, 0.28, rv=0.4)
    # ---- 7. letting go
    keys(82.2, 84.2, [38, 45], [53, 57, 60, 64, 60, 57, 60, 57], [(82.25, 77), (82.75, 76), (83.35, 72)]); A(Y.strings([50, 53, 57, 60], 2.1, 1000, 0.6, 0.5), 82.2, 0.28, rv=0.4)
    [A(Y.piano(n, 3.0, 0.5), RELEASE + 0.03 * k, 0.75, 0, 0.45) for k, n in enumerate((34, 46, 53, 62, 74))]
    keys(85.5, 87.02, [45, 52], [57, 60, 65, 69, 72, 69, 65, 69], [(85.5, 72), (86.0, 76), (86.5, 79)]); A(Y.strings([57, 60, 65], 1.7, 1100, 0.8, 0.4), 85.4, 0.24, rv=0.4)
    keys(87.02, 88.6, [43, 48], [60, 64, 67, 71, 72, 76, 79, 83], [(87.05, 76), (87.55, 79), (88.05, 83)]); A(Y.strings([60, 64, 67, 71], 1.8, 1500, 0.6, 0.4), 87.0, 0.32, rv=0.4)
    keys(88.6, 90.2, [38, 50], [62, 65, 69, 72, 76, 77, 81, 84], [(88.65, 81), (89.4, 84)]); A(Y.strings([62, 65, 69, 72, 77], 1.8, 2200, 0.5, 0.4), 88.6, 0.50, rv=0.4)
    keys(90.2, 91.3, [46, 53], [65, 70, 74, 77, 82, 86], [(90.25, 82), (90.8, 86)]); A(Y.strings([65, 70, 74, 77, 82], 1.35, 2800, 0.35, 0.35), 90.2, 0.60, rv=0.4); A(Y.choir([70, 77, 82], 1.35, 'o', 0.5, 0.4), 90.2, 0.45, rv=0.5)
    A(Y.strings([72, 79, 86, 91], 1.0, 3800, 0.3, 0.35), 91.3, 0.55, rv=0.45); A(Y.choir([79, 86], 1.0, 'o', 0.3, 0.35), 91.3, 0.55, rv=0.5); A(Y.box(103, 2.2, 0.5), 91.75, 0.5, 0.2, 0.6)
    # the kite: seven beats that climb, then the string goes tight and the whole band is there
    b7 = 0.42125; t7 = SNAP - 7 * b7
    for i, t in enumerate((t7 - 2 * b7, t7 - b7)): A(Y.taiko(50, 0.8), t, 0.5 + 0.15 * i, 0, 0.25)
    A(Y.strings([48, 55, 60], t7 - 93.15 + 0.1, 1400, 0.6, 0.1, trem=8), 93.15, 0.65, rv=0.3)
    gallop(t7, SNAP - 0.07, b7, [(53, 4), (55, 4)], 0.72, False)
    for i, t in grid(t7, SNAP - 0.1, b7): A(K, t, 0.6 + 0.05 * i, rv=0.04); A(Y.taiko(58 + 2 * i, 0.4), t + b7 / 2, 0.3 + 0.05 * i, 0.3 * (-1) ** i)
    for ch, a, b in (([53, 60, 65, 69], 0, 2), ([57, 60, 65, 72], 2, 4), ([59, 62, 67, 74], 4, 5.5), ([62, 67, 71, 79], 5.5, 6.85)): A(Y.strings(ch, (b - a) * b7 + 0.05, 2300 + 500 * a, 0.08, 0.08), t7 + a * b7, 0.62 + 0.05 * a, rv=0.25); A(Y.horns(ch[:3], (b - a) * b7, 1500 + 250 * a, 0.03, 0.08), t7 + a * b7, 0.38 + 0.05 * a)
    for k in np.linspace(0, 1, 20) ** 0.85: A(Sn, SNAP - 2 * b7 + (2 * b7 - 0.09) * k, 0.10 + 0.44 * k, 0, 0.15)
    A(Y.rise(1.35, 200, 6400), SNAP - 1.42, 0.48, rv=0.15)
    hero = [(0, 2, 41, [53, 60, 65, 69]), (2, 2, 43, [55, 62, 67, 71]), (4, 2, 45, [57, 64, 69, 72]), (6, 1, 41, [53, 60, 65, 69]), (7, 1, 43, [55, 62, 67, 71])]
    for a, d, r, ch in hero: t, d = SNAP + a * b7, d * b7; A(Y.strings(ch + [c + 12 for c in ch[1:]], d + 0.1, 3700, 0.02, 0.1), t, 0.95, rv=0.25); A(Y.choir([c + 12 for c in ch[:3]], d + 0.12, 'a', 0.05, 0.15), t, 0.85, rv=0.4); A(Y.horns([r, ch[0], ch[1]], d, 1900, 0.02, 0.1), t, 0.6); [A(S.bass(r - 12, b7 / 2 * 0.95, 560), t + b7 / 2 * j, 0.5) for j in range(int(round(d / b7 * 2)))]
    for q, n, d in ((0, 72, .75), (.75, 76, .25), (1, 79, 1), (2, 83, 1), (3, 79, .5), (3.5, 83, .5), (4, 84, 1.5), (5.5, 83, .5), (6, 81, .5), (6.5, 84, .5), (7, 86, .95)): t = SNAP + q * b7; A(Y.horns([n - 12, n - 24], d * b7, 3000, 0.02, 0.07, 0.95), t, 0.78, 0.1, 0.25); A(Y.strings([n, n + 12], d * b7, 4700, 0.03, 0.07), t, 0.46, -0.1, 0.3)
    for i, t in grid(SNAP, WAVE - 0.02, b7 / 2): (i % 8 in (0, 3, 4, 7)) and A(K, t, 0.95, rv=0.04); (i % 4 == 2) and A(Sn, t, 0.68, 0.05, 0.2); A(H, t, 0.30, 0.4); A(Y.taiko((58, 74)[i % 2], 0.4), t, 0.34, 0.3 * (-1) ** i)
    A(Y.crash(), SNAP, 0.62, 0.15); A(Y.crash(), WAVE, 0.62, -0.15); A(K, WAVE, 1.0, rv=0.05); A(Y.taiko(46, 1.3), WAVE, 0.95, rv=0.35)
    A(Y.strings([48, 60, 64, 67, 72, 76, 84, 88], 1.9, 4400, 0.01, 1.1), WAVE, 1.0, rv=0.35); A(Y.choir([60, 67, 72, 76, 84], 1.9, 'a', 0.03, 1.1), WAVE, 0.95, rv=0.45); A(Y.horns([36, 48, 55, 60, 64], 1.6, 2600, 0.015, 0.9), WAVE, 0.8, rv=0.3)
    # ---- 8a. the stone goes home: down, down... silence... and the heart beats
    run([84, 79, 76, 72, 67, 64, 60, 55], 101.55, 0.105, g=0.45, dur=1.2)
    A(Y.strings([36, 48, 55, 60, 64, 67, 72], 1.35, 2600, 0.02, 0.6), BEAT, 0.95, rv=0.4); A(Y.choir([60, 64, 67, 72], 1.35, 'a', 0.04, 0.6), BEAT, 0.95, rv=0.5); A(Y.horns([36, 48, 55], 1.1, 1500, 0.02, 0.5), BEAT, 0.5, rv=0.3)
    # everything comes down: the tune of the floating walks down the scale, light as a feather
    bar = 0.8; land = [(48, [84, 79, 76], [60, 64, 67], 84), (47, [83, 79, 74], [59, 62, 67], 83), (45, [81, 76, 72], [57, 60, 64], 81), (43, [79, 76, 71], [55, 59, 64], 79), (41, [77, 72, 69], [53, 57, 60], 77), (43, [74, 71, 67], [55, 59, 62], 74), (48, [72, 67, 64], [55, 60, 64], 72)]
    for j, (r, ar, ch, mel) in enumerate(land):
        t = BEAT + j * bar; last = j == 6; A(X.harp(r, 1.5, 0.8), t, 0.75, -0.2, 0.3)
        for k, n in enumerate(ar): A(Y.box(n + 12, 1.1, 0.55), t + k * bar / 3, 0.0 if last and k else 0.52, 0.35 * (k - 1), 0.45); A(X.harp(n, 1.0, 0.6), t + k * bar / 3, 0.0 if last and k else 0.48, 0.2, 0.35)
        A(Y.strings(ch, bar * 1.15 if not last else 0.35, 1700, 0.12, 0.25 if not last else 0.15), t, 0.45 if j else 0.0, rv=0.4); (j > 0) and A(X.flute(mel, bar * 0.95 if not last else 0.25), t, 0.55, 0.1, 0.4)
    # ---- 8b. the cat is still asleep
    lullaby(107.85, 3)
    # ---- 8c. his solemn promise (a very small anthem)
    for j, (r, ch) in enumerate(((48, [60, 64, 67]), (41, [60, 65, 69]), (43, [59, 62, 67]), (48, [60, 64, 67]))): t = 111.3 + 0.76 * j; A(Y.pizz(r, 0.5, 0.95), t, 0.85); A(Y.pizz(r - 5 if r > 43 else r + 7, 0.4, 0.8), t + 0.38, 0.55); [A(Y.reed(n, 0.66, 0.55), t, 0.34, p, 0.25) for n, p in zip(ch, (-0.4, 0, 0.4))]; A(Y.horns(ch, 0.62, 1300, 0.04, 0.12), t, 0.36, 0, 0.3)
    for n, t, d in ((72, 111.3, .7), (77, 112.06, .7), (74, 112.82, .34), (71, 113.2, .34), (72, 113.58, .75)): A(Y.horns([n], d, 2200, 0.02, 0.08), t, 0.40, 0.1, 0.3); A(X.flute(n + 12, d), t, 0.35, -0.1, 0.35)
    # ---- 8d. the next day: the waltz of the first morning again, she has found something too: ta-daa
    waltz(114.6, 0.91, [F_, GF], [(0, 72, 1), (1, 76, 1), (2, 79, 1), (3, 83, 2), (5, 86, 0.8)])
    A(X.tada((60, 64, 67, 72)), TADA - 0.17, 0.85, 0, 0.25); A(Y.strings([60, 67, 76, 84], 0.9, 3600, 0.01, 0.35), TADA, 0.55, rv=0.35); A(Y.crash(1.4), TADA, 0.30, 0.2); run([84, 88, 91, 96, 100], TADA, 0.075, Y.xylo, 0.34, 0.3, 0.3)
    A(Y.pizz(60, 0.35, 0.9), 117.36, 0.8); A(Y.pizz(55, 0.4, 0.9), 117.64, 0.8)
    A(Y.strings([59, 62, 65, 68, 74], 1.12, 2700, 0.5, 0.02, trem=10), 117.92, 0.80, rv=0.25); A(Y.drone(31, 1.12, 0.5, 0.02), 117.92, 0.6)
    A(Y.pizz(45, 0.4, 0.9), 119.78, 0.85); A(X.tuba(36, 0.42), 120.33, 1.0, 0, 0.12); A(Y.pizz(48, 0.4), 120.33, 0.6)
    # ---- 8e. and you? a sneaky little groove, and a last button
    st = 0.24; walk = [45, None, 52, None, 48, None, 52, 51, 50, None, 47, 43]; top = [None, None, None, 76, 75, 76, None, 72, None, 71, None, 74]
    for i, t in grid(120.6, 123.4, st):
        if walk[i % 12]: A(Y.pizz(walk[i % 12], 0.4, 0.95), t, 0.95, 0, 0.12); A(S.bass(walk[i % 12] - 12, 0.18, 420), t, 0.22)
        if i % 4 == 2: A(Y.snap(), t, 0.24, 0.45, 0.25)
        if top[i % 12]: A(Y.xylo(top[i % 12] + 12), t, 0.36, 0.3, 0.2); A(Y.reed(top[i % 12], 0.2, 0.6), t, 0.42, -0.3, 0.2)
        A(Y.shaker(), t + st / 2, 0.16, 0.3)
    for t, ch, g in ((123.48, [48, 60, 64, 67], 0.8), (123.72, [48, 60, 65, 69], 0.8), (124.56, [43, 55, 59, 65], 0.75), (124.80, [48, 60, 64, 72], 1.0)): A(Y.horns(ch, 0.2, 2700, 0.01, 0.08), t, 0.62 * g, 0, 0.22); A(Y.pizz(ch[0], 0.5, 1.0), t, 0.95 * g); A(K, t, 0.75 * g, rv=0.04); A(C, t, 0.32 * g, 0.1, 0.2); A(X.tuba(ch[0] - 12, 0.2), t, 0.55 * g)
    for i, t in grid(123.96, 124.5, st / 2): A(Y.xylo((84, 86, 88, 91, 95)[i % 5]), t, 0.36, 0.3, 0.2)
    run([72, 76, 79, 84, 88, 91, 96], 124.80, 0.032, g=0.55, dur=0.6)
    x = m.out(2.2, 5200)
    # ---- the music stops dead on shocks and jokes, and each part gets its own loudness (dB RMS, before the -14 dB mix level)
    f = 0.03
    cut = [(0, 1), (2.19, 1), (2.23, 0), (2.48, 0), (2.5, 1), (3.62, 1), (3.86, 0), (3.88, 1), (10.90, 1), (10.93, 0), (11.42, 0), (11.46, 1), (14.62, 1), (14.80, 0), (15.0, 0), (15.02, 1), (18.27, 1), (18.30, 0.4), (18.32, 1), (26.70, 1), (26.74, 0.1), (26.75, 1), (30.16, 1), (30.24, 0), (30.38, 0), (30.40, 1), (32.22, 1), (32.32, 0), (33.36, 0), (33.40, 1), (36.12, 1), (36.17, 0), (36.66, 0), (36.70, 1),
           (43.88, 1), (43.92, 0), (44.38, 0), (44.42, 1), (56.90, 1), (56.95, 0), (57.40, 0), (57.5, 1), (63.04, 1), (63.09, 0), (63.5, 0), (63.53, 1), (92.02, 1), (92.14, 0), (93.10, 0), (93.15, 1), (97.01, 1), (97.03, 0), (97.07, 0), (97.075, 1), (102.32, 1), (102.6, 0), (102.93, 0), (102.945, 1), (106.90, 1), (106.94, 0), (107.24, 0), (107.28, 1), (108.94, 1), (108.97, 0.15), (109.30, 0.15), (109.42, 1), (114.52, 1), (114.58, 0.2), (114.6, 1),
           (118.71, 1), (118.72, 0.15), (118.77, 0.15), (118.78, 1), (118.83, 1), (118.84, 0.15), (118.90, 0.15), (118.91, 1), (OUT - 0.01, 1), (OUT + 0.02, 0), (119.74, 0), (119.76, 1), (125.0, 1), (TOTAL - 0.02, 0), (TOTAL, 0)]
    tt = np.arange(N) / SR; x *= np.interp(tt, *zip(*cut)).astype(np.float32)
    parts = [(0, 2.2, -19), (2.5, 3.8, -20), (3.9, 6.45, -20), (6.45, 9.62, -22), (9.62, 10.9, -20), (11.46, 12.1, -21), (12.15, 14.7, -20), (15.02, 16.4, -21.5), (16.4, 18.28, -19), (18.32, 22.7, -20.5), (22.74, 26.7, -17), (26.75, 30.2, -22), (30.4, 32.2, -22), (33.4, 34.6, -20.5), (34.7, 36.15, -18.5), (36.7, 39.45, -19), (39.5, 42.8, -16.5), (42.85, 43.9, -15.5), (44.42, 47.0, -21), (47.0, 48.8, -22.5), (48.8, 50.2, -20),
             (50.6, 51.5, -21), (51.6, 53.3, -20), (53.36, 54.95, -21), (55.0, 56.9, -19), (57.5, 59.5, -27), (60.4, 61.45, -18), (61.5, 63.05, -15.5), (63.53, 66.05, -21.5), (66.12, 67.05, -18), (67.1, 68.2, -18.5), (68.26, 72.95, -16.5), (73.0, 75.5, -21), (75.55, 77.1, -21), (77.11, 78.4, -20), (78.5, 82.2, -21), (82.2, 84.25, -21), (84.3, 85.4, -23), (85.5, 87.0, -21), (87.02, 88.6, -20), (88.6, 90.2, -18.5), (90.2, 92.0, -17.5),
             (93.15, 94.1, -21), (94.13, 95.8, -18), (95.8, 97.0, -16.5), (97.08, 100.4, -15), (100.45, 101.5, -15), (101.6, 102.5, -23), (102.95, 104.0, -16.5), (104.4, 106.9, -20), (107.3, 107.8, -22), (107.85, 111.2, -22), (111.3, 114.5, -21), (114.6, 116.2, -20), (116.25, 117.3, -17), (117.35, 117.9, -21), (118.1, 119.0, -18), (119.76, 120.55, -21), (120.6, 123.45, -19.5), (123.48, 125.1, -16.5)]
    pts = []
    for a, b, want in parts:
        seg = x[:, int(a * SR):int(b * SR)]; r = np.sqrt(np.mean(seg ** 2)) + 1e-9; g = db(want) / r; pts += [(a + 0.02, g), (b - 0.02, g)]
    x *= np.exp(np.interp(tt, [p[0] for p in pts], [np.log(p[1]) for p in pts])).astype(np.float32)
    x[:, tt < 1.5] *= (1 / np.maximum(tt[tt < 1.5] / 1.5, 0.30)).astype(np.float32)          # ohm_mix.py fades the first 1.5 s in: the hook must be there at once
    return np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.28 * np.tanh((np.abs(x) - 0.7) / 0.28)), x).astype(np.float32)


# ================================================================ sound effects
def sfx(C, vo):
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0, rv=0.12): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    W = Y.wind(14); M = Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5):
        n = int((t1 - t0) * SR); y = np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * env(n, fi, fo); P(y, t0, g, rv=0.1)
    def beats(t0, t1, period, g, warm=0.8):                                     # same curve as heartbeat() in floatworld.js: "lub" at a tenth of the period
        for i, t in grid(t0 + 0.1 * period - 0.02, t1, period): P(X.heart(1.0, 0.75, warm), t, g(t) if callable(g) else g, 0, 0.1)
    # air behind the scenes (quiet)
    bed(W, 0, 2.2, -21, 0.02, 0.03); bed(M, 0, 2.2, -27, 0.1, 0.03); bed(W, 15.4, 18.3, -24, 1.0, 0.1); bed(M, 23.7, 26.75, -26, 0.4, 0.1); bed(W, 26.75, 33.4, -29, 0.4, 0.3); bed(W, 33.4, 36.7, -20, 0.3, 0.3); bed(W, 36.7, 43.9, -26, 0.4, 0.4)
    bed(W, 66.1, 73.2, -23, 0.4, 0.8); bed(W, 85.4, 93.1, -21, 2.0, 0.3); bed(W, 91.2, 93.12, -14, 0.5, 0.15); bed(W, 94.45, 98.4, -21, 0.2, 0.3); bed(M, 107.7, 114.5, -33, 0.8, 0.4); bed(M, 114.6, OUT, -31, 0.5, 0.02)
    for t, p, k in ((4.35, -0.6, 1), (5.2, 0.5, 2), (6.0, -0.2, 3), (19.0, 0.6, 4), (21.4, -0.5, 5), (107.9, 0.6, 6), (110.7, -0.6, 7), (114.75, 0.5, 8)): P(X.bird(k, 2 + k % 3), t, -25, p, 0.4)
    # 1. the town floats, he does not
    P(X.creak(0.9, 150, 3), 0.25, -19, -0.6, 0.3); P(X.creak(0.8, 190, 4), 1.2, -20, 0.6, 0.3); P(X.swish(0.7, 200, 1400), 1.55, -15); P(S.pop(240, 420, 0.07), 2.5, -17); P(Y.rewind(0.62, 14, 40, 20), 3.38, -10, 0, 0.2)
    # 2. yesterday: the stone
    steps([4.18, 4.73, 5.29, 5.84, 6.40], -20, -0.1); steps([6.72, 7.2], -20, 0, 0.5); P(Y.sparkle(1.4, 1700, 26, 5), 6.5, -22, 0.1, 0.5); beats(6.6, 9.5, 0.95, lambda t: -19 + 2.0 * (t > 8.1), 0.6)
    P(X.rustle(0.4, 3), 8.55, -22, -0.2, 0.3); P(S.ding(), 9.12, -19, 0, 0.5); P(Y.sparkle(1.0, 2200, 30, 6), 9.15, -20, 0, 0.5); P(S.pop(420, 900, 0.08), 9.64, -17)
    P(X.slide_down(900, 190, 0.20), 10.94, -15); P(S.impact(1.3, 0.9), THUD, -3.5, 0, 0.2); P(Y.knock(0.7), THUD, -7); P(S.crunch(2), THUD + 0.03, -14); P(X.creak(0.30, 170, 8), 11.50, -15); P(X.creak(0.36, 220, 9), 11.80, -14); P(Y.sparkle(1.1, 2400, 34, 7), 12.18, -18, 0, 0.4)
    P(X.rustle(0.3, 9), 13.82, -20, -0.3); P(S.thud(0.5), POCKET - 0.07, -7, -0.2, 0.15); P(Y.clunk(0.75, 0.6), POCKET - 0.07, -10, -0.2, 0.2)
    steps([15.55, 16.16, 16.77, 17.38, 17.98], -17, -0.2); P(X.rustle(0.9, 4), 15.55, -21, 0.4, 0.3); P(X.rustle(1.7, 5), 16.45, -16, 0, 0.3); P(X.creak(0.8, 110, 6), 16.9, -20, 0.5, 0.4); P(X.swish(0.9, 260, 2600), 17.35, -15)
    # 3. coffee, uncle, cars, cat
    for t, f, g in ((19.93, 260, -10), (20.22, 330, -15), (20.52, 390, -17)): P(X.bloop(f, f * 3.2, 0.20), t, g, -0.2, 0.2)
    P(X.slide_up(330, 1500, 0.62), 22.70, -14, 0.1, 0.2); P(S.pop(300, 760, 0.09), 22.70, -14); P(X.creak(0.55, 190, 2), 23.42, -13, -0.1, 0.15); P(X.swish(0.7, 180, 900), 23.70, -10); P(X.honk(0.13), 24.06, -19, -0.1, 0.2); P(X.honk(0.20), 24.24, -19, -0.1, 0.2)
    P(X.slide_up(420, 1250, 0.45), 24.60, -20, 0.3, 0.3); P(X.flutter(0.7, 15, 4), 24.65, -20, 0.2); P(X.swish(1.2, 160, 1500), 25.2, -13)
    P(X.snore(1.7, 3), 26.95, -13, -0.7, 0.15); P(X.snore(1.8, 4), 28.55, -8, 0.0, 0.12); P(X.swish(1.3, 200, 500), 28.2, -20, 0.1)
    for t in (31.22, 31.70): P(Y.knock(0.62), t, -9, 0.05, 0.1); P(st[1], t, -9, 0.05, 0.1)
    P(X.swish(0.35, 260, 1100), 32.30, -13); P(X.slide_up(380, 900, 0.30), 32.32, -21); P(S.impact(1.5, 1.1), HEAVY, -1.5, 0, 0.25); P(S.crunch(3), HEAVY + 0.02, -10); P(Y.jingle(9, 0.35), HEAVY + 0.05, -20, 0.4, 0.3); P(X.honk(0.10, 370), HEAVY + 0.34, -23, -0.5, 0.4)
    P(X.swish(0.6, 300, 1600), 33.38, -14); P(S.ding(), 34.62, -9, 0.15, 0.6); P(Y.sparkle(0.9, 3200, 22, 8), 34.62, -16, 0.15, 0.5); P(X.gulp(), 36.22, -8, 0, 0.12)
    # 4. the catch
    for t, g in ((36.95, -18), (37.8, -18), (38.5, -14), (39.05, -13)): P(X.creak(0.6, 260, int(t * 10)), t, g, 0.2, 0.3)
    P(X.rope(0.22, 1), 38.55, -10, 0.1); P(X.rope(0.18, 2), 39.10, -9, 0.1); P(X.flutter(2.6, 11, 5), 36.8, -26, 0.5)
    steps([39.52, 39.74, 39.97, 40.21, 40.44], -11); P(X.swish(0.42, 300, 2200), 40.50, -12, -0.1); P(Y.clunk(1.6, 0.45), 40.86, -7, -0.1, 0.15); P(X.swish(0.40, 320, 2400), 40.98, -12, 0.05); P(Y.clunk(1.3, 0.45), 41.32, -7, 0.1, 0.15)
    P(X.creak(0.35, 300, 5), 41.5, -17, 0.1); P(S.whoosh(0.85, 260, 3400, 1.3), 41.92, -7, 0.1); P(Y.knock(1.5), CATCH, -5, 0.1, 0.2); P(S.impact(1.0, 0.6), CATCH, -6, 0.1, 0.25); P(X.slide_down(1300, 240, 0.62), 43.28, -17, 0.1, 0.2); P(X.swish(0.6, 1400, 260), 43.3, -11)
    P(S.impact(1.4, 1.1), LAND, -2.5, 0, 0.25); P(S.crunch(3), LAND + 0.02, -11); P(X.creak(0.5, 240, 7), LAND + 0.18, -20, -0.4, 0.3)
    P(X.slide_up(420, 860, 0.55), 44.62, -23, 0.3, 0.3); P(st[0], 46.02, -11, 0.3); P(X.slide_up(420, 640, 0.25), 46.40, -24, 0.3, 0.3); P(st[2], 46.82, -11, 0.3); P(Y.sparkle(0.9, 1900, 24, 9), 48.82, -16, -0.1, 0.4); beats(48.92, 50.2, 0.72, -7, 0.9)
    # 5. the stone from yesterday
    beats(50.3, 51.5, 0.72, -14, 0.8); P(X.rope(0.2, 3), 50.75, -14, -0.2); P(X.rope(0.2, 4), 51.05, -13, -0.2); P(X.rope(0.2, 5), 51.32, -12, -0.2); P(S.pop(260, 900, 0.12), 51.55, -9, -0.1, 0.2); P(Y.sparkle(1.4, 1800, 44, 10), 51.62, -14, 0, 0.45)
    P(Y.clunk(0.9, 0.5), 53.88, -11, 0, 0.15); P(S.thud(0.4), 53.88, -10); P(X.slide_up(300, 1250, 1.75, 0.03), 55.05, -16, 0, 0.25); P(X.swish(0.5, 700, 260), 56.5, -14); P(S.impact(1.1, 0.8), FLOP, -4, 0, 0.2); P(S.splat(), FLOP, -9); P(X.slide_down(700, 170, 0.18), FLOP - 0.17, -16)
    for i, t in enumerate(STONE): P(X.thump(56 if i in (0, 1, 3, 5) else 50), t, -2.5 if i < 5 else -1.0, 0, 0.25); P(Y.sparkle(0.6, 1500, 12, 20 + i), t, -23, 0, 0.4)
    P(S.impact(1.8, 1.1), BURST, -2.5, 0, 0.35); P(S.gong(2.6), BURST, -10, 0, 0.3); P(Y.sparkle(1.5, 2400, 70, 11), BURST, -12, 0, 0.5); P(X.tear(0.6, 0.6, 3), BURST - 0.03, -12); P(X.cracks(0.95, 4), 62.18, -4, 0, 0.2); P(S.rumble_rise(0.9)[::-1], 62.2, -12)
    beats(BURST + 0.62 * 3, 66.1, 0.62, lambda t: -15, 0.9); P(X.slide_up(420, 820, 0.7), 64.72, -20, 0.35, 0.3); P(S.pop(700, 330, 0.09), 65.86, -13, 0.3); P(X.creak(0.6, 120, 11), 65.75, -13, 0.3, 0.3); P(X.tear(1.6, 1.3, 5), RIP, -2.5, 0.25, 0.3); P(S.impact(1.3, 0.8), RIP, -7, 0.25, 0.3)
    # 6. run
    P(Y.knock(1.2), 67.84, -15, 0.2); steps([68.36, 68.59, 68.78, 68.98, 69.2, 69.53, 69.72, 69.92, 70.12, 70.31, 70.63, 70.82, 71.02, 71.22, 71.51, 71.72, 71.92, 72.13, 72.33, 72.53, 72.74, 72.94], -13)
    for i, t in enumerate(TEAR): big = t in (68.55, 69.2, 70.4); P(X.tear(1.0 if not big else 1.5, 0.8 if not big else 1.3, 20 + i), t, -11 if not big else (-3.5 if t > 70 else -7), (-0.7, 0.6, -0.4, 0.8, 0.0)[i % 5], 0.3)
    P(S.impact(1.3, 0.8), 70.40, -7, -0.2, 0.3); P(X.swish(0.3, 1500, 500), 73.06, -14); P(S.crunch(2), 73.12, -14); P(X.rustle(1.6, 7), 71.5, -21, 0.3, 0.3)
    beats(71.0 + 0.62 * 4, 82.1, 0.62, lambda t: -18 if t < 75.5 or t > 78.4 else -21, 0.9)
    P(Y.sparkle(0.9, 2700, 30, 12), 75.95, -17, -0.3, 0.6); P(X.slide_down(900, 300, 0.4), 76.62, -21, -0.3, 0.5); P(X.slide_up(320, 2300, 1.05, 0.03), 77.10, -13, -0.2, 0.55); P(X.swish(1.0, 260, 3200), 77.10, -14, -0.2, 0.4); P(Y.sparkle(0.8, 3400, 20, 13), 78.12, -19, 0, 0.6)
    P(S.ding(), 78.42, -17, 0.2, 0.4); P(X.rope(0.26, 6), 80.62, -13, 0.1); P(X.whip(0.18, 700, 2000), 80.86, -15, 0.1); P(X.rope(0.22, 7), 81.0, -11, 0.1); P(Y.knock(1.6), 81.14, -18, 0.1); [P(X.rustle(0.14, 30 + k), t, -19, 0.15) for k, t in enumerate((81.42, 81.70, 81.98))]
    # 7. letting go
    beats(82.15, 84.2, 0.62, -17, 0.9); P(S.pop(320, 170, 0.12), RELEASE, -15, 0, 0.5); P(X.swish(1.2, 900, 160), 84.42, -14, 0, 0.5); P(Y.sparkle(2.2, 1500, 40, 14)[::-1], 84.4, -20, 0, 0.6); P(X.slide_down(620, 90, 1.35), 85.32, -21, 0, 0.7)
    P(X.swish(1.4, 160, 800), 86.95, -14); P(X.swish(1.6, 220, 1200), 88.35, -16); P(X.swish(1.2, 260, 1500), 89.9, -17); P(X.flutter(0.5, 9, 7), 92.0, -22)
    P(X.flutter(0.8, 13, 8), 93.2, -17, 0.2); P(S.whoosh(0.62, 300, 3400, 1.3), 93.86, -6, 0, 0.2); P(S.whoosh(1.2, 240, 2800, 1.1), 94.45, -8, 0, 0.2); P(X.flutter(1.25, 21, 9), 94.45, -10, 0, 0.15); P(X.flutter(0.5, 20, 10), 95.6, -14, -0.2)
    for i, t in enumerate((95.70, 96.00, 96.26, 96.46, 96.62)): P(X.whip(0.24 - 0.02 * i, 700 + 150 * i, 3000 + 400 * i), t, -9 + i, 0.5 * (-1) ** i, 0.15)
    P(X.twang(43), SNAP - 0.005, -1.5, 0, 0.2); P(X.twang(55, 0.7), SNAP - 0.005, -8, 0, 0.2); P(S.impact(1.2, 0.6), SNAP, -6, 0, 0.25)
    for i, t in enumerate((98.62, 99.10, 99.57)): P(X.rope(0.26, 12 + i), t, -9, 0.1); P(st[1], t + 0.05, -14, 0.1)
    P(S.impact(1.6, 0.9), WAVE, -5, 0, 0.35); P(S.magic_sweep(1.1), WAVE, -9, 0, 0.4)
    # 8. home
    P(X.swish(0.9, 520, 140), 101.5, -12, 0, 0.4); P(S.thud(0.5), 102.42, -12, 0, 0.5); P(X.heart(1.6, 0.9, 0.9), BEAT, 0.5, 0, 0.35); P(S.impact(1.8, 0.7), BEAT, -8, 0, 0.45); P(Y.sparkle(1.5, 2000, 50, 15), BEAT + 0.05, -14, 0, 0.5)
    for t, g in ((103.75, -7), (104.55, -12), (105.35, -16), (106.15, -20)): P(X.heart(1.1, 0.75, 0.9), t, g, 0, 0.25)
    P(S.whoosh(1.0, 220, 1800, 1.1), 103.66, -10, 0, 0.3); P(Y.cheer(3.0, 22, 8, 0.6), 104.3, -20, 0, 0.3)
    for i, (t, p) in enumerate(((104.62, -0.5), (104.95, 0.5), (105.12, -0.2), (105.42, 0.6), (105.62, -0.7))): P(Y.clunk(0.9 + 0.12 * (i % 3), 0.5), t, -17 + (i % 2), p, 0.25); P(S.thud(0.4), t, -17, p, 0.2)
    P(X.plop(), PLOP, -4, -0.15, 0.15); P(X.bloop(700, 1700, 0.08), 107.20, -14, -0.15, 0.2); P(X.bloop(900, 2100, 0.07), 107.31, -16, -0.15, 0.2)
    P(S.pop(420, 170, 0.14), CAT, -8, 0, 0.12); P(S.thud(0.35), CAT, -9); P(X.rustle(0.25, 11), CAT, -17); P(X.snore(1.7, 5), 109.55, -12, 0, 0.12); P(X.snore(1.7, 6), 112.9, -19, 0, 0.12)
    P(X.swish(0.4, 300, 900), 111.3, -18); [P(X.swish(0.16, 500, 900), t, -23, p) for t, p in ((112.95, -0.3), (113.2, 0.3), (113.45, -0.3))]
    steps([114.76, 115.0, 115.25, 115.49, 115.74, 115.95], -16, 0.5); P(X.swish(0.25, 400, 1800), 116.28, -14, 0.2); P(Y.sparkle(1.2, 2300, 44, 16), TADA, -12, 0.2, 0.4); [P(st[0], t, -17, 0.3) for t in (116.72, 117.0, 117.28)]
    P(Y.buzz(0.30, 3), 118.66, -13, 0.2, 0.2); P(Y.tick(True), 118.72, -10, 0.2, 0.3); P(Y.tick(False), 118.84, -10, 0.2, 0.3); P(X.power_down(1.5), OUT, -2.5, 0.1, 0.3); P(X.cricket(1.5, 1), 119.42, -17, -0.6, 0.3); P(X.cricket(1.5, 2), 119.75, -20, 0.7, 0.3)
    P(X.creak(0.55, 330, 13), 119.74, -17, 0, 0.12); [P(Y.tick(k % 2 == 0), t, -14 - k, p, 0.4) for k, (t, p) in enumerate(((120.0, -0.5), (120.17, 0.5), (120.33, -0.3)))]; P(X.cricket(1.6, 3), 121.6, -27, -0.6, 0.3); P(X.snore(1.6, 7), 121.0, -20, 0, 0.12)
    P(X.swish(0.3, 300, 1500), 123.42, -12, 0.2); P(S.pop(420, 980, 0.1), 123.70, -10, 0.1, 0.2); P(S.ding(), 123.74, -15, 0.1, 0.4)
    y = b.out(2.0, 5600)
    # give way to the voice (line by line, until it stands 13 dB above the effects in the speech band), except for the biggest hits
    t = np.arange(N) / SR; g = np.zeros(N, np.float32); sv, sy = speech(vo), speech(y.mean(0))
    for c in C:
        i, j = int(c['t'] * SR), int((c['t'] + c['d']) * SR); near = level(sv[i:j]) - (level(sy[i:j]) - 5); cut = -np.clip(max(5.5, 13 - near), 5.5, 16)
        g = np.minimum(g, cut * np.clip(np.minimum((t - c['t'] + 0.08) / 0.12, (c['t'] + c['d'] + 0.15 - t) / 0.25), 0, 1)).astype(np.float32)
    big = np.zeros(N, np.float32)
    for h, d in ((THUD, 0.35), (HEAVY, 0.6), (CATCH, 0.3), (LAND, 0.6), (FLOP, 0.35), *((s, 0.14) for s in STONE), (BURST, 0.4), (RIP, 0.25), (SNAP, 0.6), (WAVE, 0.3), (BEAT, 0.3), (PLOP, 0.4), (CAT, 0.2)): big = np.maximum(big, np.clip(np.minimum((t - h + 0.03) / 0.03, (h + d - t) / 0.3), 0, 1))
    y *= db(g * (1 - 0.85 * big))
    return np.where(np.abs(y) > 0.75, np.sign(y) * (0.75 + 0.23 * np.tanh((np.abs(y) - 0.75) / 0.23)), y).astype(np.float32)


def main():
    t0 = time.time(); C = cues(); vo = narration(C); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx, C, vo); mu, fx = jm.result(), js.result()      # both at the same time
    S.write(AUD / 'music.wav', mu.T); S.write(AUD / 'sfx_bed.wav', fx.T)
    print(f'music and sfx {time.time() - t0:.0f}s, peaks: voice {np.abs(vo).max():.2f} music {np.abs(mu).max():.2f} sfx {np.abs(fx).max():.2f}')
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made, see build_audio.py; the end lies after the film so that the last note is not faded)\n0,{TOTAL + 2},{AUD / "music.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db (self-made, see build_audio.py)\n0,{AUD / "sfx_bed.wav"},-5\n')
    if '--no-mix' in sys.argv: return
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tail', '0', '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)
    print(f'total {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
