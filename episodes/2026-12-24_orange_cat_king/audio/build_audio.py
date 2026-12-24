"""The orange cat that ran the town: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-24_orange_cat_king/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/s*.wav (channel voice, made by tighten.py) + engine/episodes/orange_cat_king/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
All times are seconds on the final timeline and mirror the scene files s1.js ... s9.js; change them together.
One tune for the whole story: in D minor it is the cat's proud march, in F major (music box, piano) it is the ball game of ten years ago.
"""
import json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(AUD))
import cat_synth as K  # noqa: E402
from cat_synth import X, Y, S, SR, env  # noqa: E402

db = Y.db
TOTAL = 120.0
N = int(round(TOTAL * SR))
POP, CRASH, SKID, SLAM, SEE, DAY, SNAPON, ROLL, TOUCH, OFF, BELL, WAVE, EARS, END = 11.5, 31.02, 38.75, 43.1, 48.76, 50.6, 71.62, 74.98, 75.84, 89.82, 91.0, 91.72, 107.34, 119.45
CHIME = [(0.52, 1), (0.95, 0.7), (1.55, 1), (2.2, 0.6), (5.42, 0.8), (5.84, 1), (6.2, 0.9), (6.6, 0.4), (7.5, 1.2), (7.9, 1), (17.75, 0.9), (18.4, 0.8), (18.95, 0.8), (33.5, 1.2), (33.95, 1)]   # same list as chime() in the scenes
EARPOP = [93.78, 94.06, 94.34, 94.6, 94.84, 95.0]                                # POP in s8a.js
DOORS = [19.22, 19.42, 19.84, 19.98, 20.12]                                      # s3.js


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
    js = ROOT / 'engine/episodes/orange_cat_king/vo_cues.js'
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
    m = Bus(); A = m.add; Kk, H, C, Sn = S.kick(), S.hat(), S.clap(), S.snare()
    def run(notes, t0, step, inst=X.harp, g=0.6, dur=1.4, rv=0.4, spread=0.5): [A(inst(n, dur), t0 + i * step, g, spread * np.sin(1.3 * i), rv) for i, n in enumerate(notes)]
    MARCH = [(0, 62, 1), (1, 65, .5), (1.5, 69, .5), (2, 70, 1), (3, 69, .5), (3.5, 65, .5), (4, 67, 1), (5, 65, .5), (5.5, 64, .5), (6, 69, 1.6)]       # the tune, proud: D minor
    GAME = [(0, 65, 1), (1, 69, .5), (1.5, 72, .5), (2, 74, 1), (3, 72, .5), (3.5, 69, .5), (4, 70, 1), (5, 69, .5), (5.5, 67, .5), (6, 72, 1.8)]        # the same tune, played by two friends: F major
    BM = [(38, [62, 65, 69]), (45, [62, 65, 69]), (43, [62, 67, 70]), (45, [61, 64, 69])]; BF = [(41, [60, 65, 69]), (46, [62, 65, 70]), (43, [58, 62, 67]), (48, [60, 64, 67])]
    def march(t0, beats, bt, big=1.0, g=1.0, tune=MARCH, bars=BM, lead=True, drums=True, first=0):
        for i, t in grid(t0, t0 + beats * bt, bt):
            q = i + first; r, ch = bars[(q // 2) % 4]; A(X.tuba(r if q % 2 == 0 else r - 5 if r > 40 else r + 7, bt * 0.62), t, 0.80 * g, -0.1, 0.12); A(Y.pizz(r + 12, 0.35, 0.9), t, 0.40 * g, 0.1)
            [A(Y.spicc(n, 0.14, 0.75, 2600), t + bt / 2, 0.40 * g, p, 0.18) for n, p in zip(ch, (-0.4, 0, 0.4))]
            if drums: A(Kk, t, 0.42 * big * g, rv=0.03); (q % 2 == 1) and A(Sn, t, 0.24 * big * g, 0.1, 0.18); A(H, t + bt / 2, 0.16 * big * g, 0.35)
        if lead:
            for q, n, d in tune:
                for rep in range(0, 32, 8):
                    b = q + rep - first
                    if -1e-6 <= b < beats - 0.05: d2 = min(d, beats - b); A(Y.horns([n - 12, n], d2 * bt * 0.9, 2300, 0.015, 0.07), t0 + b * bt, 0.55 * big * g, 0.1, 0.25); A(Y.reed(n + 12, d2 * bt * 0.8, 0.7), t0 + b * bt, 0.34 * g, -0.25, 0.25)
    def boxtune(t0, bt, notes=GAME, g=1.0, up=12, till=99, inst=Y.box, dur=1.8): [A(inst(n + up, dur, 0.68), t0 + q * bt, 0.85 * g, 0.15, 0.45) for q, n, d in notes if t0 + q * bt < till]
    def keys(t0, t1, lh, arp, mel, g=1.0):
        [A(Y.piano(n, 2.8, 0.60), t0 + 0.018 * k, 0.72 * g, -0.25, 0.3) for k, n in enumerate(lh)]
        for k, n in enumerate(arp): A(Y.piano(n, 1.8, 0.42), t0 + (t1 - t0) * k / len(arp) + 0.004 * (k % 3), 0.52 * g, 0.15, 0.32)
        for t, n in mel: A(Y.piano(n, 2.4, 0.74), t, 0.76 * g, 0.2, 0.35)
    def gallop(t0, t1, beat, bars, vel=1.0, drums=True):
        pat = [0, 0, 3, 0, 7, 0, 3, 0, 8, 0, 7, 0, 3, 0, 2, 0]; q = beat / 4
        for i, t in grid(t0, t1, q):
            s = i % 16; r, third = bars[(i // 16) % len(bars)]; p = pat[s]; p = third if p == 3 else p
            A(Y.spicc(r + p, 0.13, 0.95 if s % 4 == 0 else 0.6, 3000), t, 0.85 * vel, -0.35, 0.12); A(Y.spicc(r + p + 12, 0.12, 0.6, 3600), t, 0.38 * vel, 0.4, 0.15)
            if not drums: continue
            if s in (0, 3, 6, 8, 11, 14): A(Kk, t, 0.80 * vel, rv=0.03)
            if s in (4, 12): A(Sn, t, 0.55 * vel, 0.05, 0.18); A(Y.taiko(72, 0.4), t, 0.45 * vel)
            if s % 2 == 0: A(S.bass(r - 24 + (12 if s in (6, 14) else 0), 0.15, 700), t, 0.50 * vel, 0, 0.03); A(H, t, 0.24 * vel, 0.4)

    # ---- 1. hook: a very small king and a very big fanfare. The town bows. Then: one man who does not care. Bomp.
    A(Y.strings([50, 57, 62, 65, 69], 1.5, 2300, 0.02, 0.10), 0, 0.75, rv=0.3); A(X.tuba(38, 0.4), 0.0, 1.0, 0, 0.12); A(Y.taiko(50, 1.0), 0.0, 0.8, rv=0.3)
    for t, n in ((0.0, 62), (0.375, 65), (0.75, 69), (1.125, 74)): A(Y.horns([n - 12, n], 0.30, 2700, 0.01, 0.06), t, 0.72, 0.1, 0.25); A(Y.spicc(n + 12, 0.15, 0.8), t, 0.4, -0.3)
    A(Y.strings([46, 58, 62, 65, 70, 74], 0.62, 3600, 0.01, 0.12), 1.5, 0.95, rv=0.35); A(Y.strings([45, 57, 61, 64, 69, 73], 0.60, 3600, 0.01, 0.06), 2.11, 0.95, rv=0.3); A(Y.crash(), 1.5, 0.5, 0.1); A(Y.taiko(44, 1.2), 1.5, 1.0, rv=0.35); A(Y.choir([70, 74, 77], 1.15, 'a', 0.03, 0.1), 1.5, 0.6, rv=0.4)
    for t, n in ((1.5, 74), (1.8, 77), (2.11, 76), (2.41, 73)): A(Y.horns([n - 12, n - 24], 0.28, 3000, 0.01, 0.06, 0.95), t, 0.8, 0.1, 0.25)
    A(Y.pizz(50, 0.4, 0.95), 2.95, 0.85); A(Y.pizz(49, 0.4, 0.95), 3.25, 0.7); A(X.tuba(38, 0.42), 3.55, 1.0, 0, 0.1); A(Y.xylo(86), 3.55, 0.35, 0.2); A(Y.pizz(57, 0.35, 0.9), 3.55, 0.5)
    # ---- 2. that night: tiptoe, a leap, and the bell that commands
    for i, n in enumerate((62, 65, 69, 74, 77, 81)): A(X.harp(n, 1.2), 4.52 + 0.075 * i, 0.60, 0.2, 0.4)
    A(Y.strings([50, 57, 65], 2.2, 900, 0.3, 0.2), 4.3, 0.5, rv=0.35); A(Y.glass([74, 81, 86], 2.3, 0.4, 0.4, 0.4), 5.22, 0.85, rv=0.5); A(Y.drone(38, 3.1, 0.4, 0.1), 4.4, 0.7)
    for i, t in grid(5.3, 7.4, 0.35): A(Y.pizz((50, 53, 57, 56, 50, 58)[i % 6], 0.35, 0.8), t, 0.55 + 0.05 * i, -0.1 + 0.1 * (i % 3), 0.2)
    A(Y.rise(0.85, 220, 4200), 6.62, 0.35, rv=0.2)
    A(Y.horns([38, 50, 57, 62], 0.42, 2500, 0.01, 0.12), 7.5, 0.95, rv=0.3); A(Y.strings([62, 65, 69, 74, 77], 0.45, 3800, 0.008, 0.15), 7.5, 0.9, rv=0.35); A(Y.taiko(46, 1.2), 7.5, 1.0, rv=0.35); A(Y.crash(), 7.5, 0.45, 0.1)
    A(Y.horns([45, 57, 61, 64], 0.42, 2500, 0.01, 0.12), 7.9, 0.85, rv=0.3); A(Y.strings([61, 64, 69, 73], 0.45, 3800, 0.008, 0.15), 7.9, 0.75, rv=0.35); A(Y.taiko(50, 0.9), 7.9, 0.8, rv=0.3)
    march(8.5, 5.1, 0.42, 0.9, 1.0); run([74, 77, 81, 86, 89, 93], 9.72, 0.09, Y.xylo, 0.38, 0.3, 0.25); run([86, 81, 77, 74, 69], 10.57, 0.06, Y.xylo, 0.34, 0.3, 0.25)
    # the sister gets cat ears: pop, wonder, then the chord falls into the dark
    [A(Y.pizz(n, 0.3, 0.8), 10.98 + 0.13 * i, 0.55, 0.1) for i, n in enumerate((69, 70, 71, 72))]
    A(Y.glass([77, 81, 88], 1.4, 0.02, 0.5, 0.5), POP, 0.9, rv=0.5); run([77, 81, 84, 89, 93, 96], POP, 0.06, Y.box, 0.6, 1.2, 0.5)
    A(Y.strings([50, 56, 59, 65], 1.25, 1500, 0.02, 0.3, trem=9), 12.76, 0.85, rv=0.3); A(Y.horns([38, 44, 50], 0.9, 1500, 0.02, 0.4), 12.76, 0.65, rv=0.3); A(Y.taiko(44, 1.3), 12.76, 0.9, rv=0.35)
    A(Y.drone(33, 3.7, 0.6, 0.3), 13.95, 0.9); A(Y.strings([45, 52, 58, 61], 1.1, 1000, 0.4, 0.3, trem=6), 13.95, 0.7, rv=0.3)
    A(Y.reed(69, 0.36, 0.5), 15.0, 0.42, 0.1, 0.3); A(Y.reed(68, 0.36, 0.5), 15.42, 0.42, 0.1, 0.3); A(Y.reed(64, 0.62, 0.5), 15.82, 0.42, 0.1, 0.3); A(Y.strings([45, 52, 57, 60], 1.35, 900, 0.3, 0.3), 14.92, 0.55, rv=0.35)
    A(Y.strings([46, 52, 58, 64], 1.35, 1900, 0.15, 0.05, trem=9), 16.22, 0.8, rv=0.3); A(Y.taiko(46, 1.2), 16.24, 0.9, rv=0.35); A(Y.rise(0.7, 200, 4000), 16.86, 0.35, rv=0.2)
    # ---- 3. the cat goes for a walk through its kingdom: the march
    b3 = 0.4833; march(17.6, 13.2, b3, 1.0); A(Y.crash(), 17.6, 0.35, 0.2); A(Y.taiko(48, 1.0), 19.05, 0.6, rv=0.3); A(Y.crash(), 20.5, 0.30, -0.2)
    for i, t in grid(17.6 + 6 * b3, 24.0, b3 / 2): A(Y.xylo((86, 89, 93, 89, 86, 82, 81, 85)[i % 8]), t, 0.17, 0.3, 0.2)
    # everybody meows, only he hears nothing at all
    A(Y.pizz(50, 0.4, 0.95), 24.25, 0.8); A(Y.reed(65, 0.18, 0.7), 24.62, 0.45, 0.1, 0.2); A(Y.reed(64, 0.18, 0.7), 24.86, 0.45, 0.1, 0.2); A(X.tuba(38, 0.35), 25.08, 0.95, 0, 0.1); A(Y.pizz(57, 0.35, 0.9), 25.08, 0.5); run([74, 78, 81, 86], 25.6, 0.07, Y.xylo, 0.42, 0.3, 0.3)
    # ---- 4. operation mackerel: sneaky
    bt = 0.37
    for i, t in grid(26.02, 28.9, bt / 2):
        w = [38, None, 41, None, 44, None, 45, 44, 41, None, 38, None, 37, None, 33, None][i % 16]
        if w: A(Y.pizz(w + 12, 0.4, 0.95), t, 0.95, 0, 0.12); A(S.bass(w, 0.16, 420), t, 0.24)
        if i % 4 == 2: A(Y.snap(), t, 0.24, 0.45, 0.25)
        if i % 8 in (3, 6): A(Y.xylo((77, 80, 81)[i % 3]), t, 0.30, 0.3, 0.2)
    A(Y.strings([50, 57, 62, 66, 69], 1.95, 2600, 0.5, 0.05), 28.98, 0.75, rv=0.4); A(Y.choir([69, 74, 78], 1.95, 'a', 0.6, 0.05), 28.98, 0.6, rv=0.5); A(Y.horns([50, 57, 62], 1.9, 1700, 0.6, 0.05), 29.05, 0.45, rv=0.3)          # the heroic leap...
    # ... and the cat sits down on him: the coolest groove of the film, with nobody talking
    for i, t in grid(31.98, 33.3, 0.165):
        w = [38, None, None, 41, None, 43, None, 45][i % 8]
        if w: A(Y.pizz(w + 12, 0.4, 1.0), t, 1.0, 0, 0.12); A(S.bass(w, 0.2, 420), t, 0.35)
        if i % 4 == 2: A(Y.snap(), t, 0.42, 0.45, 0.25)
        if i in (1, 3, 4, 6): A(Y.reed((74, 77, 76, 72)[(1, 3, 4, 6).index(i)], 0.14, 0.75), t, 0.5, -0.2, 0.2)
        A(H, t, 0.10, 0.35)
    A(Y.horns([38, 50, 57, 62], 0.34, 2700, 0.01, 0.12), 33.5, 1.0, rv=0.3); A(Y.strings([62, 65, 69, 74, 77], 0.4, 4000, 0.008, 0.15), 33.5, 0.95, rv=0.35); A(Y.taiko(46, 1.2), 33.5, 1.0, rv=0.35); A(Y.crash(), 33.5, 0.5, 0.1); A(Y.horns([39, 51, 58, 63], 0.4, 2700, 0.01, 0.14), 33.95, 0.95, rv=0.3); A(Y.strings([63, 67, 70, 75], 0.45, 4000, 0.008, 0.15), 33.95, 0.8, rv=0.3)
    A(Y.strings([45, 51, 57, 60, 66], 0.92, 2300, 0.4, 0.05, trem=11), 34.5, 0.85, rv=0.3); A(Y.rise(0.9, 200, 5200), 34.52, 0.42, rv=0.15); [A(Sn, 34.6 + 0.80 * k ** 0.8, 0.10 + 0.40 * k, 0, 0.15) for k in np.linspace(0, 1, 14)]
    # the whole town runs
    b4 = 0.4125; gallop(35.45, 38.7, b4, [(50, 3), (46, 4)]); A(Y.crash(), 35.45, 0.5, 0.2); A(Y.crash(), 37.1, 0.4, -0.2)
    for q, n, d in ((0, 74, 1), (1, 77, .5), (1.5, 81, .5), (2, 82, 1), (3, 81, .5), (3.5, 77, .5), (4, 79, 1), (5, 77, .5), (5.5, 76, .5), (6, 81, 1.8)): A(Y.horns([n - 12, n - 24], d * b4, 2700, 0.02, 0.07), 35.45 + q * b4, 0.74, 0.1, 0.25); A(Y.strings([n, n + 12], d * b4, 4400, 0.03, 0.07), 35.45 + q * b4, 0.36, -0.1, 0.3)
    # his own sister hisses at him
    A(Y.strings([45, 52, 57, 60], 2.6, 950, 0.5, 0.6), 38.85, 0.55, rv=0.4); A(Y.piano(69, 2.4, 0.55), 39.05, 0.6, 0.1, 0.4); A(Y.strings([75, 76, 81, 82], 0.3, 4200, 0.005, 0.2, trem=14), 39.72, 0.35, rv=0.35)
    for t, n in ((40.35, 72), (40.62, 69), (40.95, 64)): A(Y.piano(n, 2.2, 0.55), t, 0.62, 0.1, 0.4)
    A(Y.piano(45, 2.4, 0.5), 40.35, 0.55, -0.2, 0.35)
    # ---- 5. the empty house: cold air, and a tune that remembers only its first notes
    A(Y.drone(33, 3.0, 0.8, 0.8), 41.35, 0.7); A(Y.strings([45, 52, 59, 60], 2.7, 800, 0.6, 0.5), 41.4, 0.6, rv=0.4); A(Y.glass([76, 83], 2.6, 0.7, 0.6, 0.35), 43.2, 0.7, rv=0.5)
    for q, n in ((44.1, 77), (44.48, 81), (44.70, 84), (45.05, 86)): A(Y.box(n, 2.0, 0.6), q, 0.80, 0.1, 0.55)
    A(Y.strings([41, 53, 60], 2.0, 700, 0.8, 0.6), 44.0, 0.45, rv=0.4); A(Y.strings([43, 50, 58, 62], 1.9, 800, 0.6, 0.5), 45.7, 0.5, rv=0.4)
    for q, n in ((46.15, 77), (46.55, 81), (46.78, 84), (47.18, 86), (47.62, 84), (47.85, 81)): A(Y.box(n, 2.0, 0.6), q, 0.72, 0.1, 0.55)
    A(Y.strings([45, 52, 57, 61, 64], 1.3, 1700, 0.9, 0.05, trem=5), 47.45, 0.75, rv=0.35); A(Y.rise(0.75, 180, 3600), 47.98, 0.28, rv=0.2)
    A(Y.strings([46, 53, 58, 62, 65, 74], 1.7, 2700, 0.01, 1.2), SEE, 1.0, rv=0.45); A(Y.choir([62, 65, 70], 1.6, 'a', 0.03, 1.1), SEE, 0.75, rv=0.5); A(Y.taiko(42, 1.4), SEE, 0.95, rv=0.4); A(Y.piano(34, 2.6, 0.7), SEE, 0.9, 0, 0.4); A(Y.piano(74, 2.6, 0.7), SEE, 0.7, 0.1, 0.45)
    # ---- 5b. ten years ago: the tune whole again, a music box in the sun
    run([60, 65, 69, 72, 77, 81, 84], DAY - 0.36, 0.055, g=0.55); bg = 0.43
    boxtune(DAY + 0.02, bg, g=1.0); [A(X.flute(n, d * bg * 0.95), DAY + 0.02 + q * bg, 0.42, 0.0, 0.35) for q, n, d in GAME]
    for j, (r, ch) in enumerate(BF): t = DAY + 0.02 + 2 * j * bg; A(X.harp(r, 1.6, 0.8), t, 0.75, -0.2, 0.3); [A(X.harp(n, 1.0, 0.5), t + (k + 1) * bg / 2, 0.42, 0.2, 0.3) for k, n in enumerate(ch)]; A(Y.strings(ch, 2 * bg * 1.15, 1500, 0.15, 0.25), t, 0.32, rv=0.35)
    # moving day: he calls and calls (the chords do not come home)
    keys(54.1, 55.4, [43, 50], [58, 62, 67, 70, 67, 62], [(54.12, 74), (54.72, 70), (55.1, 67)]); keys(55.4, 56.7, [48, 55], [60, 64, 67, 70, 67, 64], [(55.42, 72), (56.0, 70), (56.4, 67)])
    A(Y.strings([55, 58, 62, 67], 1.5, 1300, 0.4, 0.4), 54.1, 0.40, rv=0.4); A(Y.strings([55, 58, 60, 64], 1.5, 1300, 0.4, 0.4), 55.4, 0.42, rv=0.4)
    # the kitten waits: day and night and day, the box runs down (nobody talks here)
    tt0, st, n0 = 56.75, 0.40, [77, 81, 84, 86, 84, 81, 82, 81, 79, 84]
    q = 0.0
    for i, n in enumerate(n0): A(Y.box(n, 2.2, 0.66), tt0 + q, 0.95 - 0.02 * i, 0.12, 0.55); q += st * (1.16 ** max(0, i - 2)) * (1.0 if i % 3 else 1.15)
    A(Y.strings([50, 57, 62, 65], 2.3, 1100, 0.7, 0.6), 56.7, 0.42, rv=0.4); A(Y.strings([46, 53, 58, 62], 1.6, 1300, 0.5, 0.5), 58.4, 0.62, rv=0.4); A(Y.strings([48, 55, 58, 64], 1.35, 1100, 0.5, 0.6), 59.75, 0.55, rv=0.4); A(Y.piano(46, 2.6, 0.6), 58.42, 0.7, -0.2, 0.35); A(Y.piano(48, 2.6, 0.55), 59.78, 0.62, -0.2, 0.35)
    # ---- 6. he understands: the piano takes the tune, and with every reason one more instrument joins
    keys(60.95, 63.4, [41, 48], [57, 60, 65, 69, 65, 60, 57, 60], [(61.1, 77), (61.9, 81), (62.3, 84), (62.7, 86)], 0.9); A(Y.strings([53, 57, 60, 65], 2.5, 900, 0.9, 0.5), 60.95, 0.28, rv=0.4)
    keys(63.4, 64.9, [46, 53], [58, 62, 65, 70, 65, 62], [(63.42, 84), (63.9, 81), (64.3, 82)], 0.9); keys(64.9, 66.4, [43, 50], [58, 62, 67, 70, 67, 62], [(64.92, 81), (65.4, 79), (65.8, 84)], 0.9); A(Y.strings([53, 58, 62, 70], 1.6, 1200, 0.4, 0.4), 63.4, 0.36, rv=0.4); A(Y.strings([55, 58, 62, 67], 1.6, 1200, 0.4, 0.4), 64.9, 0.36, rv=0.4)
    keys(66.4, 67.9, [50, 57], [62, 65, 69, 74, 69, 65], [(66.45, 81), (67.0, 86), (67.5, 84)], 0.9); keys(67.9, 69.4, [48, 55], [60, 64, 67, 72, 67, 64], [(68.3, 82), (68.75, 81), (69.1, 79)], 0.85); A(Y.strings([57, 62, 65, 69], 1.6, 1300, 0.4, 0.4), 66.4, 0.42, rv=0.4); A(Y.strings([55, 60, 64, 67], 1.6, 1200, 0.4, 0.4), 67.9, 0.40, rv=0.4)
    A(Y.strings([53, 60, 65, 69, 77], 1.4, 2000, 0.35, 0.3), 69.4, 0.60, rv=0.4); A(Y.strings([55, 60, 64, 72, 76], 1.0, 2300, 0.25, 0.25), 70.75, 0.66, rv=0.4); A(Y.choir([65, 69, 72], 2.3, 'o', 0.6, 0.4), 69.4, 0.45, rv=0.5); A(X.harp(41, 1.8, 0.8), 69.42, 0.8); A(X.harp(48, 1.8, 0.8), 70.75, 0.8)
    for q, n in ((69.45, 77), (69.85, 81), (70.05, 84), (70.25, 86), (70.7, 84), (70.9, 81), (71.15, 82), (71.62, 89)): A(Y.box(n, 1.9, 0.7), q, 0.85, 0.12, 0.5)
    A(Y.strings([50, 57, 62, 65, 69], 0.85, 2800, 0.15, 0.04, trem=9), 72.02, 0.85, rv=0.3); A(Y.rise(0.82, 200, 4600), 72.05, 0.38, rv=0.15); [A(Y.taiko(56, 0.5), 72.1 + 0.2 * k, 0.35 + 0.13 * k, 0, 0.2) for k in range(4)]
    # ---- 7. one minute left
    for i, t in grid(72.9, 74.2, 0.25): A(Y.spicc((50, 50, 51, 50)[i % 4], 0.16, 0.9 if i % 2 == 0 else 0.6, 1900), t, 0.8, -0.2, 0.15)
    A(Y.strings([57, 60, 63, 66], 1.35, 2100, 0.2, 0.05, trem=9), 72.9, 0.6, rv=0.3); gallop(74.28, 74.92, 0.35, [(50, 3)], 1.0); A(Y.crash(), 74.28, 0.4, 0.2)
    # the ball rolls. It touches the paw. The tune knows it first
    A(Y.glass([77, 84], 1.5, 0.1, 0.5, 0.35), 75.0, 0.7, rv=0.5)
    for q, n in ((75.86, 77), (76.36, 81), (76.68, 84), (77.12, 86)): A(Y.box(n, 2.2, 0.62), q, 0.85, 0.1, 0.55)
    A(Y.strings([53, 58, 62, 65], 2.3, 900, 0.9, 0.7), 76.7, 0.40, rv=0.4)
    keys(78.98, 80.43, [50, 57], [62, 65, 69, 65], [(79.05, 81), (79.6, 77)], 0.85); A(Y.strings([50, 57, 62, 65], 1.6, 1000, 0.4, 0.4), 78.98, 0.42, rv=0.4)
    # take the bell off and it forgets him
    keys(80.43, 82.1, [46, 53], [58, 62, 65, 62, 58, 62], [(80.5, 74), (81.2, 77), (81.8, 81)], 0.85); keys(82.1, 83.72, [43, 50], [58, 62, 67, 62, 58, 62], [(82.15, 82), (82.7, 81), (83.2, 79)], 0.85); A(Y.strings([53, 58, 62], 1.8, 1000, 0.5, 0.5), 80.43, 0.32, rv=0.4); A(Y.strings([55, 58, 62, 67], 1.8, 1000, 0.5, 0.4), 82.1, 0.36, rv=0.4)
    keys(83.72, 85.3, [41, 48], [57, 60, 65, 69, 72, 69], [(83.75, 77), (84.25, 81), (84.6, 84), (84.95, 86)]); keys(85.3, 86.6, [48, 52], [60, 64, 67, 72, 67, 64], [(85.35, 84), (85.8, 81), (86.15, 79)], 0.9)
    A(Y.strings([53, 57, 60, 65, 69], 1.8, 1900, 0.3, 0.5), 83.72, 0.66, rv=0.4); A(Y.choir([65, 69, 72], 1.8, 'o', 0.4, 0.5), 83.72, 0.42, rv=0.5); A(Y.strings([52, 55, 60, 64, 67], 1.7, 1500, 0.4, 0.8), 85.3, 0.50, rv=0.4)
    [A(Y.piano(n, 2.8, 0.5), 87.52 + 0.03 * k, 0.62, 0, 0.45) for k, n in enumerate((46, 53, 62, 69))]; A(Y.piano(77, 2.4, 0.5), 88.1, 0.55, 0.15, 0.45)
    [A(Y.piano(n, 2.4, 0.45), 88.85 + 0.03 * k, 0.55, 0, 0.45) for k, n in enumerate((48, 55, 64, 70))]; A(Y.piano(72, 2.0, 0.45), 89.35, 0.5, 0.15, 0.45)
    # midnight. (the big bell alone.) Then the light goes through the town
    A(Y.strings([41, 53, 60, 65, 69, 72, 77], 2.0, 3300, 0.03, 0.8), WAVE, 0.95, rv=0.45); A(Y.choir([65, 72, 77, 81], 2.0, 'a', 0.05, 0.8), WAVE, 0.95, rv=0.5); A(Y.horns([41, 48, 53, 60], 1.6, 1900, 0.03, 0.7), WAVE, 0.55, rv=0.35); run([65, 69, 72, 77, 81, 84, 89, 93, 96, 101], WAVE + 0.02, 0.085, g=0.6)
    # ---- 8. everybody is back. Only the cat walks past him
    b8 = 0.40
    for i, t in grid(93.6, 96.6, b8): r, ch = BF[(i // 2) % 4]; A(Y.pizz(r + (12 if r < 44 else 0), 0.45, 0.9), t, 0.85, -0.1, 0.15); [A(Y.pizz(n, 0.28, 0.6), t + b8 / 2, 0.30, p, 0.2) for n, p in zip(ch, (-0.4, 0, 0.4))]; A(Y.shaker(), t + b8 / 2, 0.22, 0.35); A(Y.strings(ch, b8 * 1.2, 1500, 0.08, 0.15), t, 0.22, rv=0.3)
    for q, n, d in ((0, 77, 1), (1, 81, .5), (1.5, 84, .5), (2, 86, 1), (3, 84, .5), (3.5, 81, .5), (4, 82, 1), (5, 81, .5), (5.5, 79, .5), (6, 77, 1.4)): A(X.flute(n, d * b8 * 0.96), 93.6 + q * b8, 0.58, 0.15, 0.3)
    A(Y.strings([53, 57, 60, 65], 0.7, 1500, 0.15, 0.35), 96.15, 0.4, rv=0.4)
    for t, n in ((96.8, 77), (97.4, 81), (97.75, 84), (98.35, 80)): A(Y.piano(n, 2.4, 0.52), t, 0.66, 0.15, 0.45)
    A(Y.piano(50, 2.6, 0.5), 96.8, 0.6, -0.2, 0.4); A(Y.piano(46, 2.6, 0.5), 98.0, 0.55, -0.2, 0.4); A(Y.strings([50, 57, 62, 65], 2.3, 850, 0.6, 0.6), 96.75, 0.36, rv=0.4)
    A(Y.pizz(72, 0.35, 0.8), 99.3, 0.6, 0.1); A(Y.pizz(76, 0.35, 0.8), 99.65, 0.6, 0.1); A(Y.glass([79, 84], 0.9, 0.2, 0.3, 0.35), 99.3, 0.6, rv=0.5)
    # it pushes the ball back: the answer of the tune, and nobody talks over it
    boxtune(100.72, 0.335, [(q - 4, n, d) for q, n, d in GAME if q >= 4], 1.0); A(Y.strings([48, 55, 60, 64, 70], 1.0, 1400, 0.4, 0.3), 100.5, 0.45, rv=0.4)
    A(Y.strings([41, 53, 60, 65, 69, 77], 1.75, 2500, 0.2, 0.45), 101.75, 0.85, rv=0.45); A(Y.choir([65, 69, 72], 1.7, 'o', 0.3, 0.5), 101.75, 0.55, rv=0.5); A(Y.horns([41, 48, 57], 1.5, 1300, 0.2, 0.4), 101.75, 0.35, rv=0.3)
    for q, n in ((101.78, 77), (102.06, 81), (102.2, 84), (102.42, 86), (102.76, 84), (102.95, 89)): A(Y.piano(n, 2.0, 0.7), q, 0.75, 0.15, 0.4); A(Y.box(n + 12, 1.6, 0.5), q, 0.4, -0.2, 0.5)
    # ---- 8b. hey, why is she laughing? tiptoe... and
    for i, (t, n) in enumerate(((103.9, 53), (104.3, 57), (104.7, 60), (105.1, 57), (105.5, 55), (105.9, 58), (106.15, 59))): A(Y.pizz(n, 0.35, 0.9), t, 0.8, 0, 0.18); A(Y.pizz(n - 12, 0.35, 0.8), t, 0.5); (i % 2) and A(Y.xylo(n + 24), t + 0.2, 0.24, 0.3, 0.2)
    for k in np.linspace(0, 1, 15): A(Sn, 106.42 + 0.82 * k, 0.08 + 0.22 * k, 0, 0.15)
    A(X.tada((60, 65, 69, 74)), EARS - 0.17, 1.0, 0, 0.25); A(Y.crash(1.4), EARS, 0.36, 0.2); run([86, 89, 93, 98, 101], EARS, 0.07, Y.xylo, 0.36, 0.3, 0.3)
    A(Y.pizz(62, 0.35, 0.9), 108.45, 0.8); A(Y.pizz(57, 0.4, 0.9), 108.75, 0.8); A(X.tuba(41, 0.35), 109.05, 0.9, 0, 0.1)
    # everybody is free. One man still obeys: the march, in a very good mood
    MAJ = [(q, n, d) for q, n, d in GAME]; march(109.36, 9, 0.43, 0.75, 0.95, MAJ, BF)
    # ---- 9. and you? the groove, then back to the throne: the tune does not end, it starts again
    st = 0.215; walk = [41, None, 45, None, 48, None, 50, 48, 46, None, 43, None, 48, 47, 46, 43]
    for i, t in grid(113.3, 117.45, st):
        w = walk[i % 16]
        if w: A(Y.pizz(w + 12, 0.4, 0.95), t, 0.95, 0, 0.12); A(S.bass(w, 0.18, 420), t, 0.22)
        if i % 4 == 2: A(Y.snap(), t, 0.26, 0.45, 0.25)
        n = [None, None, None, 77, 81, None, 84, None, None, None, None, 82, 81, None, 79, None][i % 16]
        if n: A(Y.xylo(n + 12), t, 0.34, 0.3, 0.2); A(Y.reed(n, 0.18, 0.6), t, 0.42, -0.3, 0.2)
        A(Y.shaker(), t + st / 2, 0.16, 0.3)
    A(Y.strings([57, 61, 64, 67, 73], 1.95, 2700, 1.1, 0.03, trem=8), 117.5, 0.75, rv=0.25); A(Y.drone(33, 1.95, 0.6, 0.03), 117.5, 0.7); run([69, 73, 76, 79, 81, 85, 88, 91, 93], 117.9, 0.16, g=0.45); [A(Y.taiko(52, 0.6), t, 0.4 + 0.1 * i, 0, 0.25) for i, t in enumerate((117.9, 118.4, 118.9, 119.15))]
    x = m.out(2.2, 5200)
    # ---- the music stops dead on shocks and jokes, and each part gets its own loudness (dB RMS, before the -14 dB mix level)
    cut = [(0, 1), (2.70, 1), (2.73, 0), (2.9, 0), (2.92, 1), (8.42, 1), (8.48, 0.2), (8.5, 1), (10.60, 1), (10.66, 0.15), (10.95, 0.15), (10.97, 1), (11.44, 1), (11.47, 0), (11.49, 0), (11.495, 1), (12.70, 1), (12.74, 0.1), (12.755, 1), (17.55, 1), (17.58, 0.2), (17.595, 1), (23.98, 1), (24.02, 0), (24.2, 0), (24.23, 1), (25.95, 1), (25.99, 0.2), (26.01, 1),
           (30.98, 1), (31.01, 0), (31.90, 0), (31.93, 1), (33.32, 1), (33.36, 0), (33.47, 0), (33.485, 1), (35.40, 1), (35.43, 0.3), (35.445, 1), (38.70, 1), (38.75, 0.06), (38.95, 1), (43.02, 1), (43.10, 0.25), (43.5, 1), (48.70, 1), (48.73, 0), (48.745, 0), (48.755, 1), (72.86, 1), (72.89, 0.3), (72.9, 1), (74.90, 1), (74.96, 0.05), (75.05, 1), (77.55, 1), (77.9, 0.75), (78.9, 0.75), (79.0, 1),
           (86.45, 1), (86.62, 0.4), (87.45, 0.4), (87.52, 1), (89.70, 1), (89.80, 0.0), (91.68, 0.0), (91.70, 1), (98.85, 1), (99.0, 0.25), (99.25, 0.4), (99.3, 1), (107.10, 1), (107.13, 0.6), (107.15, 0.9), (108.38, 1), (108.4, 0.3), (108.44, 1), (113.24, 1), (113.28, 0.3), (113.3, 1), (END - 0.04, 1), (END, 0), (TOTAL, 0)]
    tt = np.arange(N) / SR; x *= np.interp(tt, *zip(*cut)).astype(np.float32)
    parts = [(0, 1.48, -17), (1.5, 2.7, -14.5), (2.92, 4.25, -20), (4.3, 7.4, -21), (7.5, 8.4, -15.5), (8.5, 10.6, -17), (10.97, 11.45, -21), (11.5, 12.7, -20), (12.76, 13.9, -17), (13.95, 16.2, -21.5), (16.22, 17.55, -18), (17.6, 20.45, -18.5), (20.5, 23.95, -18), (24.23, 25.95, -21), (26.02, 28.9, -20.5), (29.1, 30.95, -17), (31.95, 33.3, -17), (33.5, 34.4, -15), (34.55, 35.4, -17.5), (35.45, 38.65, -16.5),
             (39.0, 41.2, -22), (41.4, 43.0, -21.5), (43.5, 45.6, -22), (45.7, 48.0, -21.5), (48.1, 48.7, -18.5), (48.76, 50.1, -17), (50.6, 54.0, -19.5), (54.1, 56.7, -20.5), (56.75, 58.1, -21), (58.4, 60.7, -17.5), (60.95, 63.3, -21.5), (63.4, 66.3, -20.5), (66.4, 69.3, -20.5), (69.4, 71.9, -18.5), (72.02, 72.85, -17), (72.9, 74.2, -18), (74.28, 74.9, -15.5), (75.1, 76.7, -22), (76.7, 78.9, -22.5),
             (79.0, 80.4, -21), (80.43, 83.6, -21), (83.72, 85.2, -18.5), (85.3, 86.4, -20), (87.55, 88.6, -20.5), (88.85, 89.7, -23), (91.72, 93.4, -14.5), (93.6, 96.1, -19), (96.2, 98.8, -22), (99.3, 100.4, -23), (100.72, 101.7, -19.5), (101.8, 103.4, -15.5), (103.9, 106.3, -21), (106.42, 107.1, -20), (107.2, 108.3, -16.5), (108.45, 109.3, -21), (109.36, 113.2, -18.5), (113.3, 117.4, -19.5), (117.8, END - 0.05, -17)]
    pts = []
    for a, b, want in parts:
        seg = x[:, int(a * SR):int(b * SR)]; r = np.sqrt(np.mean(seg ** 2)) + 1e-9; g = db(want) / r; pts += [(a + 0.02, g), (b - 0.02, g)]
    x *= np.exp(np.interp(tt, [p[0] for p in pts], [np.log(p[1]) for p in pts])).astype(np.float32)
    x[:, tt < 1.5] *= (1 / np.maximum(tt[tt < 1.5] / 1.5, 0.30)).astype(np.float32)          # ohm_mix.py fades the first 1.5 s in: the hook must be there at once
    return np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.28 * np.tanh((np.abs(x) - 0.7) / 0.28)), x).astype(np.float32)


# ================================================================ sound effects
def sfx(C, vo):
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]; paw = [S.pop(170, 120, 0.05), S.pop(190, 130, 0.05)]
    def steps(times, g, pan=0.0, rv=0.12): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    W = Y.wind(14); M = Y.murmur(voices=16); R = lambda t0, t1, d: list(np.arange(t0, t1 - 1e-4, d))
    def bed(x, t0, t1, g, fi=0.5, fo=0.5):
        n = int((t1 - t0) * SR); y = np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * env(n, fi, fo); P(y, t0, g, rv=0.1)
    # air behind the scenes (quiet)
    bed(M, 0, 4.3, -30, 0.05, 0.1); bed(M, 8.3, 11.0, -22, 0.2, 0.2); bed(W, 13.9, 17.6, -25, 0.5, 0.2); bed(M, 17.6, 24.0, -30, 0.3, 0.1); bed(M, 34.5, 38.75, -20, 0.2, 0.15); bed(W, 38.8, 48.7, -25, 0.8, 0.3); bed(W, 57.2, 61.0, -23, 1.2, 0.5); bed(W, 61.0, 63.4, -29, 0.4, 0.3)
    bed(W, 66.4, 69.4, -27, 0.4, 0.3); bed(W, 75.0, 90.9, -31, 1.0, 0.2); bed(M, 92.2, 96.6, -27, 0.5, 0.8); bed(M, 103.5, 113.3, -35, 0.5, 0.3); bed(M, 113.3, 119.4, -36, 0.3, 0.1)
    for t, p, k in ((14.2, -0.6, 1), (15.3, 0.6, 2), (26.1, -0.6, 3), (39.3, 0.6, 1), (60.2, -0.5, 2), (67.1, -0.6, 3), (97.2, 0.6, 1), (114.0, -0.6, 2)): P(X.cricket(1.5, k), t, -29, p, 0.4)
    for t, p, k in ((50.9, -0.6, 1), (52.0, 0.6, 2), (53.6, -0.3, 3), (57.1, 0.5, 4)): P(X.bird(k, 2 + k % 3), t, -24, p, 0.4)
    for t, v in CHIME: P(K.bell(min(v, 1.0)), t - 0.01, (-13 if t > 4 else -10) + 5 * (v - 1) + (2 if v > 1.1 else 0), 0, 0.45)                       # the bell that commands
    # 1. the king orders, the town bows, Ohm shrugs
    P(X.swish(0.3, 300, 1400), 0.05, -17); P(K.meow(330, 0.5, 3), 0.5, -13, 0, 0.2); P(S.magic_sweep(0.9), 1.55, -17, 0, 0.4); [P(X.swish(0.32, 700, 240), t, -17, p) for t, p in ((1.62, -0.6), (1.72, 0.5), (1.84, -0.2))]; P(S.thud(0.5), 1.98, -11, 0, 0.3); P(X.rustle(0.25, 3), 3.45, -20, 0.1)
    # 2. leap, order, a storm of balls
    P(paw[0], 4.36, -14, -0.4); P(X.swish(0.5, 260, 1900), 4.5, -13, -0.2, 0.2); P(S.thud(0.35), 5.02, -11); P(K.meow(300, 0.55, 5), 7.5, -14, 0, 0.3); P(S.impact(1.4, 0.9), 7.5, -8, 0, 0.35)
    r = np.random.default_rng(4)
    for i in range(20): t = 8.78 + 2.05 * i / 20 + 0.05 * r.random(); P(X.swish(0.24, 420 + 300 * r.random(), 1500 + 900 * r.random()), t, -20 - 3 * r.random(), 1.6 * r.random() - 0.8, 0.2); (i % 2) and P(S.pop(230 + 160 * r.random(), 420 + 300 * r.random(), 0.09), t + 0.5, -17 - 4 * r.random(), 1.6 * r.random() - 0.8, 0.2)
    P(Y.cheer(1.6, 20, 8, 0.15), 8.9, -22, 0, 0.2); P(S.boing(0.5), 10.57, -8, 0.2, 0.15); P(Y.knock(0.7), 10.57, -10, 0.2); P(S.pop(420, 1150, 0.09), POP, -5, 0, 0.25); P(S.pop(500, 1300, 0.09), POP + 0.09, -8, 0.1, 0.25); P(Y.sparkle(1.1, 2200, 40, 5), POP + 0.02, -13, 0, 0.45)
    P(X.swish(0.3, 900, 260), 12.85, -16); P(X.swish(0.9, 240, 2400), 13.95, -12, 0, 0.3); P(Y.tower_bell(98, 4.5), 14.80, -13, 0, 0.6); P(K.purr(1.2, 4), 15.0, -20, -0.1)
    for i, t in enumerate(R(16.22, 17.55, 0.25)): P(Y.bigtick(i % 2 == 0), t, -9, 0, 0.35)
    # 3. through the lanes: paws, doors, suitcases, one big meow
    [P(paw[i % 2], t, -19, 0.1 * (-1) ** i) for i, t in enumerate(R(17.62, 19.05, 0.145))]
    for i, t in enumerate(DOORS): P(X.creak(0.16, 260 + 40 * i, i), t, -21, 0.6 if i < 2 else -0.6); P(Y.clunk(0.8 + 0.1 * (i % 3), 0.45), t + 0.15, -9 - (i % 2) * 2, 0.6 if i < 2 else -0.6, 0.25)
    steps(R(20.55, 21.5, 0.19), -19, 0.1); steps(R(20.62, 21.5, 0.21), -21, -0.4); P(X.creak(0.5, 420, 5), 20.7, -27, 0.3); P(X.swish(0.4, 320, 2000), 21.5, -11, 0, 0.2); [P(S.thud(0.4), t, -14, p) for t, p in ((21.86, -0.4), (21.94, 0.3), (22.03, 0.0))]; steps(R(22.05, 22.45, 0.18), -18, -0.2)
    P(K.crowd_meow(16, 0.6, 5), 23.18, -3.5, 0, 0.3); P(X.rustle(0.25, 6), 24.27, -19); P(X.rope(0.2, 2), 24.5, -21); P(X.rustle(0.25, 7), 25.05, -19); P(S.ding(), 25.62, -13, 0.1, 0.4)
    # 4. the mackerel
    P(Y.clunk(1.7, 0.4), 26.66, -14); P(Y.sparkle(0.8, 2600, 18, 6), 26.68, -19, 0, 0.4); [P(X.whip(0.10, 700, 1500), t, -22) for t in (27.05, 27.17, 27.29)]; P(X.swish(0.32, 300, 1500), 27.36, -15); P(S.thud(0.3), 27.76, -13)
    [P(Y.chomp(), t, -11, 0, 0.1) for t in (28.12, 28.42, 28.72, 29.02, 29.32)]; steps(R(27.85, 28.7, 0.2), -23, -0.3); P(X.creak(0.3, 300, 8), 28.7, -20); P(S.whoosh(0.7, 260, 2600, 1.2), 28.95, -9); P(X.gulp(), 29.56, -9)
    P(X.swish(0.24, 420, 2200), 30.38, -11, 0.3); P(X.slide_down(1300, 260, 0.62), 30.42, -13, 0, 0.2); P(S.impact(1.4, 1.0), CRASH, -2, 0, 0.25); P(Y.glass_break(0.7, 40, 3), CRASH + 0.02, -15); P(Y.clunk(1.9, 0.8), CRASH + 0.03, -8, 0.1, 0.2); P(X.slide_up(420, 1100, 0.3), 31.08, -20); P(S.pop(700, 380, 0.08), 31.66, -9)
    P(X.swish(0.3, 320, 1200), 31.42, -17); P(S.thud(0.4), 31.78, -8); P(S.pop(300, 150, 0.12), 31.79, -11); [P(X.swish(0.10, 1700, 1100), t, -22) for t in (32.05, 32.38, 32.70)]
    P(K.meow(290, 0.6, 7), 33.5, -9, 0, 0.35); P(S.impact(1.5, 1.0), 33.5, -5, 0, 0.35); [P(X.swish(0.22, 500, 1500), t, -13, p) for t, p in ((34.58, -0.5), (34.64, 0.5), (34.72, 0.0))]; steps(R(34.98, 35.45, 0.115), -10, -0.3)
    # the chase
    steps(R(35.47, 37.1, 0.155), -11); [P(st[i % 3], t + 0.03 * r.random(), -17 - 3 * r.random(), 1.6 * r.random() - 0.8, 0.2) for i, t in enumerate(R(35.5, 38.75, 0.065))]; P(K.crowd_meow(12, 0.5, 6), 35.6, -13, 0, 0.3); P(K.crowd_meow(16, 0.6, 7), 37.25, -9, 0, 0.3); P(K.crowd_meow(12, 0.5, 8), 38.1, -12, 0, 0.3)
    [P(S.pop(420 + 60 * i, 900, 0.07), t, -16, p) for i, (t, p) in enumerate(((37.62, -0.5), (37.8, 0.4), (37.98, -0.1), (38.14, 0.6), (38.3, -0.6)))]; P(X.swish(0.4, 1800, 400), SKID, -12); P(S.crunch(2), SKID + 0.05, -13)
    P(K.hiss(0.6), 39.68, -6, 0.1, 0.2); P(K.meow(620, 0.34, 9), 39.70, -13, 0.1, 0.2); P(X.whip(0.15, 900, 2600), 40.22, -11, 0.1); P(X.rustle(0.2, 4), 40.34, -18); bed(M, 39.95, 41.35, -26, 0.4, 0.3)
    # 5. the empty house
    steps(R(41.87, 42.6, 0.16), -11, -0.2, 0.3); P(X.creak(0.55, 150, 9), 42.52, -11, -0.3, 0.3); P(Y.clunk(0.55, 0.7), SLAM, -5, -0.3, 0.4); P(S.thud(0.6), SLAM, -7, -0.3, 0.4); P(X.creak(0.8, 120, 10), 43.55, -20, 0.5, 0.4)
    for i, t in enumerate((44.08, 44.28, 44.46, 44.62)): P(S.pop(210 - 8 * i, 150, 0.08), t, -11 - 2 * i, -0.4 + 0.12 * i, 0.3)
    P(X.swish(0.8, 180, 420), 44.55, -20, 0, 0.3); steps((45.15, 45.4), -16, 0, 0.3); P(X.swish(0.7, 900, 2300), 46.12, -14, -0.1, 0.25); P(X.swish(0.4, 2100, 900), 46.75, -17, 0.1, 0.25); P(X.swish(0.3, 900, 2600), 48.45, -13, 0, 0.25); P(S.impact(1.6, 0.8), SEE, -7, 0, 0.45); P(X.heart(1.2, 0.8, 0.9), 49.55, -10, 0, 0.2); P(X.heart(1.2, 0.8, 0.9), 50.1, -9, 0, 0.2)
    P(S.whoosh(0.7, 300, 3600, 1.2), 50.12, -11, 0, 0.3); P(Y.sparkle(1.4, 1800, 36, 7), DAY, -18, 0, 0.5); [P(S.pop(230, 170, 0.08), t, -14, p) for t, p in ((50.96, -0.3), (51.44, 0.3), (51.80, 0.3), (52.38, -0.3))]; P(K.meow(780, 0.34, 11, soft=0.8), 51.5, -14, 0.3, 0.2); P(K.bell(0.4), 51.45, -23, 0.3, 0.3)
    steps(R(52.8, 53.45, 0.14), -16, -0.2); steps(R(53.78, 54.35, 0.13), -16, 0.2); P(Y.clunk(0.7, 0.5), 54.74, -16); bed(X.rustle(2.0, 5)[None, :].repeat(2, 0) * 0 + S.lowpass(S.noise(2.0), 120)[None, :].repeat(2, 0) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * np.arange(2 * SR) / SR)).astype(np.float32), 55.6, 57.4, -13, 0.4, 0.9)
    P(K.meow(760, 0.42, 12, soft=0.8), 57.0, -11, 0, 0.3); P(K.bell(0.4), 57.38, -21, 0, 0.4); [P(X.swish(0.5, 300, 900), t, -21, (-1) ** i * 0.4, 0.3) for i, t in enumerate(R(57.4, 59.8, 0.40))]; P(K.meow(640, 0.7, 13, ask=True, soft=0.9), 60.05, -12, 0, 0.45)
    # 6. so that is why
    P(X.rustle(0.4, 8), 61.4, -23); P(S.whoosh(0.5, 300, 2600, 1.2), 63.18, -16, 0, 0.3); [P(X.swish(0.24, 420, 1700), 63.5 + 0.28 * i, -23, 0.7 * (-1) ** i, 0.3) for i in range(9)]; steps(R(66.5, 68.9, 0.36), -19, 0.2, 0.3); P(K.meow(560, 0.4, 14, ask=True, soft=0.8), 67.12, -13, 0, 0.35)
    P(S.whoosh(0.5, 300, 3000, 1.2), 69.18, -16, 0, 0.3); P(K.bell(0.8), SNAPON, -9, 0, 0.5); P(Y.sparkle(1.3, 2300, 44, 8), SNAPON, -15, 0, 0.5); P(K.purr(1.0, 6), 70.4, -20); P(X.swish(0.3, 300, 1500), 72.1, -14); steps(R(72.36, 72.9, 0.12), -10, -0.2, 0.25)
    # 7. the last minute
    for i, t in enumerate((72.95, 73.45, 73.95)): P(Y.bigtick(i % 2 == 0), t, -6, 0, 0.4)
    steps(R(74.30, 74.76, 0.115), -9); P(X.swish(0.4, 1500, 500), 74.70, -13); P(S.thud(0.4), 74.84, -10); n = int(0.95 * SR); P(S.lowpass(S.noise(0.95), 420) * env(n, 0.05, 0.4) * (0.7 + 0.3 * np.sin(2 * np.pi * 6 * np.arange(n) / SR)).astype(np.float32), ROLL, -7, 0, 0.2); P(S.pop(240, 170, 0.08), TOUCH, -8, 0, 0.25)
    P(K.meow(430, 0.55, 15, ask=True, soft=0.9), 79.05, -13, 0, 0.4)
    for t, g in ((81.9, -15), (82.6, -14), (83.3, -14)): P(X.heart(1.0, 0.75, 0.9), t, g, 0, 0.15)
    P(X.rustle(0.5, 9), 83.8, -17); P(K.purr(3.2, 7, 22.0), 84.2, -16, 0.1, 0.1); P(X.bloop(900, 1500, 0.09), 88.55, -19, 0, 0.5)
    P(X.rope(0.2, 5), 89.3, -17); P(Y.clunk(2.2, 0.2), OFF, -11, 0, 0.2); P(K.bell(0.5), OFF + 0.03, -8, 0, 0.6)
    P(Y.bigtick(True), 90.65, -7, 0, 0.4); P(Y.tower_bell(130.8, 6.0), BELL, -1.0, 0, 0.7); P(S.whoosh(0.9, 220, 2600, 1.1), WAVE - 0.25, -9, 0, 0.35); P(S.magic_sweep(1.2), WAVE, -9, 0, 0.45); P(Y.sparkle(1.7, 2000, 60, 9), WAVE + 0.1, -13, 0, 0.5); P(Y.tower_bell(130.8, 6.0), 93.0, -10, 0, 0.7)
    # 8. back to normal
    for i, t in enumerate(EARPOP): P(S.pop(1050 - 40 * i, 420, 0.08), t, -9, (-0.5, 0.2, 0.5, -0.2, 0.4, 0.0)[i], 0.25); P(Y.sparkle(0.6, 2600, 14, 30 + i), t, -19, 0, 0.4)
    P(Y.cheer(2.4, 22, 9, 0.4), 94.2, -20, 0, 0.3); P(S.pop(1100, 480, 0.09), 95.24, -8, -0.3, 0.25); steps(R(95.74, 96.2, 0.11), -13, -0.3); P(X.rustle(0.4, 10), 96.2, -15); [P(paw[i % 2], t, -15 + 0.25 * i, 0.2) for i, t in enumerate(R(96.45, 98.95, 0.21))]
    P(S.pop(330, 560, 0.09), 99.2, -15, 0.2); P(S.pop(250, 170, 0.08), 100.70, -8, 0.1, 0.2); n = int(0.9 * SR); P(S.lowpass(S.noise(0.9), 420) * env(n, 0.03, 0.5), 100.74, -9, 0, 0.2); P(S.pop(220, 170, 0.07), 101.64, -11, 0, 0.2); P(K.meow(500, 0.45, 16, soft=0.8), 101.95, -13, 0, 0.35); P(Y.sparkle(1.3, 1900, 34, 10), 101.9, -19, 0, 0.5)
    P(X.swish(0.2, 400, 1700), 104.36, -16, -0.3); [P(K.meow(900 + 60 * (i % 2), 0.11, 60 + i, soft=0.3), t, -21, -0.3, 0.15) for i, t in enumerate((105.42, 105.58, 105.74, 105.90, 106.08))]; P(X.slide_up(320, 1300, 0.55), 106.75, -15, 0, 0.2)
    P(S.boing(0.6), EARS, -7, 0, 0.2); P(S.pop(420, 1200, 0.09), EARS, -6, 0, 0.25); P(Y.sparkle(1.2, 2300, 44, 11), EARS, -13, 0, 0.45); [P(X.swish(0.07, 1300, 2200), t, -22) for t in (107.95, 108.1)]
    P(K.meow(300, 0.36, 17), 111.36, -11, -0.4, 0.2); P(X.rustle(0.3, 12), 111.7, -18); n = int(0.75 * SR); P(S.lowpass(S.noise(0.75), 420) * env(n, 0.03, 0.4), 112.08, -10, 0, 0.2); P(S.pop(230, 170, 0.08), 112.84, -11, -0.4, 0.2)
    P(X.rustle(0.25, 13), 113.65, -20, 0.2); P(X.swish(0.3, 400, 1600), 116.55, -15); P(X.swish(1.4, 240, 1500), 117.7, -15, 0, 0.3); P(K.meow(330, 0.42, 18), END + 0.02, -5, 0, 0.3)
    y = b.out(2.0, 5600)
    # give way to the voice (line by line, until it stands 13 dB above the effects in the speech band), except for the biggest hits
    t = np.arange(N) / SR; g = np.zeros(N, np.float32); sv, sy = speech(vo), speech(y.mean(0))
    for c in C:
        i, j = int(c['t'] * SR), int((c['t'] + c['d']) * SR); near = level(sv[i:j]) - (level(sy[i:j]) - 5); cut = -np.clip(max(5.5, 13 - near), 5.5, 16)
        g = np.minimum(g, cut * np.clip(np.minimum((t - c['t'] + 0.08) / 0.12, (c['t'] + c['d'] + 0.15 - t) / 0.25), 0, 1)).astype(np.float32)
    big = np.zeros(N, np.float32)
    for h, d in ((0.52, 0.3), (POP, 0.2), (10.57, 0.2), (23.2, 0.5), (CRASH, 0.5), (39.68, 0.35), (SLAM, 0.3), (SNAPON, 0.3), (TOUCH, 0.15), (OFF, 0.5), (EARS, 0.2), (100.7, 0.15)): big = np.maximum(big, np.clip(np.minimum((t - h + 0.03) / 0.03, (h + d - t) / 0.3), 0, 1))
    y *= db(g * (1 - 0.7 * big))
    y[:, t > TOTAL - 0.04] *= np.linspace(1, 0, int(np.sum(t > TOTAL - 0.04)), dtype=np.float32)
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
