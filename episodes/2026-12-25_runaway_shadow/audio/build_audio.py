"""The day Ohm's shadow ran away: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-25_runaway_shadow/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, trimmed, x1.12, pauses tightened) + engine/episodes/runaway_shadow/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
All times are seconds on the final timeline and mirror the scene files s1.js ... s9.js; change them together.
The shadow's tune: D F A G# (sneaky). When the shadows come home it turns into D F# A D.
"""
import json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(ROOT / 'episodes/2026-12-24_gravity_gone/audio'))   # the instruments made for the earlier episodes
import extra_synth as X  # noqa: E402
from extra_synth import Y, S, SR, env  # noqa: E402

db = Y.db
TOTAL = 114.6
N = int(round(TOTAL * SR))
FLOP, OPEN, SHUT, HEADS, HAND, GRAB, SMASH = 19.5, 44.45, 46.6, 54.85, 60.2, 61.24, 73.86
CALL, GIANT, FIST, LID, LAND, HOPP = 81.05, 94.42, 96.62, 97.28, 98.72, 107.85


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
    js = ROOT / 'engine/episodes/runaway_shadow/vo_cues.js'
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
Dm, Bb, Gm, A7, F_, C_ = (50, [62, 65, 69]), (46, [62, 65, 70]), (43, [62, 67, 70]), (45, [61, 64, 67]), (41, [60, 65, 69]), (48, [60, 64, 67])
D_, G_, A_, Bm = (50, [62, 66, 69]), (43, [62, 67, 71]), (45, [61, 64, 69]), (47, [62, 66, 71])


def music():
    m = Bus(); A = m.add; K, H, C, Sn = S.kick(), S.hat(), S.clap(), S.snare()
    def run(notes, t0, step, inst=X.harp, g=0.6, dur=1.4, rv=0.4, spread=0.5): [A(inst(n, dur), t0 + i * step, g, spread * np.sin(1.3 * i), rv) for i, n in enumerate(notes)]
    def tune(ns, t0, bt, inst, g=0.6, k=0.95, pan=0.0, rv=0.35):
        for q, n, d in ns: A(inst(n, d * bt * k), t0 + q * bt, g, pan, rv)
    SNEAK = [(0, 62, .5), (.5, 65, .5), (1, 69, .5), (1.5, 68, 1), (3, 62, .5), (3.5, 65, .5), (4, 70, .5), (4.5, 69, 1)]
    def sneak(t0, beats, bt=0.42, g=1.0, chords=(Dm, Gm, Dm, A7), top=X.Y.reed, tick=True):
        for i, t in grid(t0, t0 + beats * bt, bt):
            r, ch = chords[(i // 3) % len(chords)]; A(Y.pizz(r if i % 2 == 0 else r + 7, 0.4, 0.9), t, 0.85 * g, -0.1, 0.15)
            if i % 2: [A(Y.pizz(n, 0.22, 0.6), t + bt / 2, 0.28 * g, p, 0.2) for n, p in zip(ch, (-0.4, 0, 0.4))]
            if tick: A(Y.shaker(), t + bt / 2, 0.25 * g, 0.35)
        for off in range(0, int(beats), 6):
            for q, n, d in SNEAK:
                if off + q < beats: A(top(n + 12, d * bt * 0.9), t0 + (off + q) * bt, 0.42 * g, 0.15, 0.3); A(Y.xylo(n + 24), t0 + (off + q) * bt, 0.20 * g, -0.25, 0.3)
    def creepy(t0, bars, bar=1.2, g=1.0, chords=(Dm, A7, Bb, A7), lead=(74, 77, 81, 80, 77, 76, 74, 73, 76, 79, 77, 76)):
        """The old man's waltz: a small merry-go-round that is not quite right."""
        for j in range(bars):
            r, ch = chords[j % len(chords)]; t = t0 + j * bar; A(X.tuba(r - 12 if r > 45 else r, 0.4), t, 0.8 * g, -0.1, 0.12)
            for k in (1, 2): [A(Y.pizz(n, 0.24, 0.55), t + k * bar / 3, 0.30 * g, p, 0.22) for n, p in zip(ch, (-0.45, 0, 0.45))]
            A(Y.strings([n - 12 for n in ch], bar * 1.1, 900, 0.2, 0.2), t, 0.24 * g, rv=0.35)
            for k in range(3): n = lead[(3 * j + k) % len(lead)]; A(Y.box(n, 1.2, 0.6), t + k * bar / 3, 0.55 * g, 0.2, 0.45); A(Y.reed(n - 12, bar / 3 * 0.85), t + k * bar / 3, 0.22 * g, -0.15, 0.3)
    def drive(t0, t1, bt, chords, per=4, g=1.0, drums=True, hi=0.0):
        """Fast bowed eighths and drums."""
        for i, t in grid(t0, t1, bt / 2):
            r, ch = chords[(i // (per * 2)) % len(chords)]; n = (r, r, r + 12, r, r + 7, r, r + 12, r + 7)[i % 8]; A(Y.spicc(n + 12, 0.17, 0.9 if i % 4 == 0 else 0.65), t, 0.50 * g, -0.15, 0.18); A(Y.spicc(ch[i % 3] + 12, 0.14, 0.6), t, 0.26 * g, 0.3, 0.2)
            if i % 2 == 0: A(Y.pizz(r, 0.35, 0.9), t, 0.6 * g, 0, 0.1)
            if drums: (i % 4 == 0) and A(K, t, 0.62 * g, 0, 0.03); (i % 4 == 2) and A(Sn, t, 0.24 * g, 0.05, 0.12); A(H, t, 0.12 * g, 0.4, 0.05)
        if hi: [A(Y.strings(chords[j % len(chords)][1], per * bt * 1.05, 2400, 0.08, 0.15), t, hi * g, rv=0.3) for j, t in grid(t0, t1, per * bt)]
    # ---- 1. the hook: tiptoe, tiptoe... and it runs
    A(Y.strings([50, 57, 62, 65], 0.5, 2600, 0.01, 0.12), 0, 0.6, rv=0.3); A(X.tuba(38, 0.3), 0, 0.8); sneak(0.62, 5, 0.42, 1.05)
    A(Y.glass([68, 74, 80], 1.35, 0.05, 0.4, 0.5), 2.78, 0.7, rv=0.5); A(Y.strings([50, 56, 62, 68], 1.35, 1600, 0.05, 0.2, trem=9), 2.80, 0.55, rv=0.3); A(Y.taiko(52, 0.9), 2.80, 0.7, rv=0.3); [A(Y.xylo(n), 3.14 + 0.07 * i, 0.4, 0.3, 0.3) for i, n in enumerate((86, 92))]
    drive(4.2, 5.72, 0.36, (Dm, A7), 2, 0.95); run([62, 65, 69, 74, 77, 81, 86, 89], 5.0, 0.085, Y.xylo, 0.35, 0.25, 0.25)
    # ---- 2. his fingers are fading
    A(Y.drone(38, 4.4, 0.4, 0.5), 5.75, 0.9); A(Y.glass([69, 74, 81], 4.2, 0.8, 0.6, 0.45), 5.9, 0.7, rv=0.5); tune([(0, 81, 1), (1, 77, 1), (2, 74, 1), (3, 73, 1.5), (5, 74, 1), (6, 69, 1.6)], 6.3, 0.52, Y.box, 0.6, 1.8, 0.2, 0.5); A(Y.strings([50, 57, 62, 65], 2.4, 1100, 0.5, 0.4), 5.9, 0.45, rv=0.35); A(Y.strings([46, 58, 62, 65], 2.0, 1200, 0.4, 0.4), 8.2, 0.5, rv=0.35)
    creepy(10.0, 2, 1.2, 1.0)
    A(Y.drone(33, 2.2, 0.2, 0.3), 12.42, 0.8); A(Y.strings([57, 61, 64, 67], 1.0, 2200, 0.3, 0.2, trem=7), 12.42, 0.55, rv=0.3); A(Y.choir([57, 64, 69], 1.6, 'o', 0.4, 0.4), 12.6, 0.5, rv=0.45); A(Y.rise(0.9, 180, 2600), 12.42, 0.26); A(Y.taiko(46, 1.3), 13.30, 0.8, rv=0.4); run([86, 81, 77, 74, 69, 65, 62], 13.32, 0.10, g=0.5)
    tune([(0, 74, 1), (1, 77, 1), (2, 81, 1.2), (3.2, 80, 1.4)], 14.45, 0.46, Y.piano, 0.75, 1.9, 0, 0.45); A(Y.piano(50, 2.0, 0.6), 14.45, 0.7, rv=0.4); A(Y.piano(45, 1.6, 0.55), 15.72, 0.6, rv=0.4); A(Y.strings([50, 57, 65], 2.0, 900, 0.5, 0.35), 14.45, 0.45, rv=0.4)
    # ---- 3. the chase
    A(Y.crash(), 16.5, 0.30, 0.2); drive(16.5, 19.4, 0.36, (Dm, Dm, Gm, A7), 2, 1.1, hi=0.30); tune([(0, 74, .5), (.5, 77, .5), (1, 81, .5), (1.5, 80, 1), (2.5, 77, .5), (3, 74, .5), (3.5, 77, .5), (4, 82, .5), (4.5, 81, 1), (5.5, 77, .5), (6, 79, .5), (6.5, 76, .5), (7, 73, .75)], 16.52, 0.36, Y.reed, 0.55, 0.95, 0.15, 0.25)
    A(X.tuba(38, 0.5), FLOP, 1.0); A(X.tuba(33, 0.55), 20.02, 0.8); [A(Y.pizz(n, 0.25, 0.8), 20.45 + 0.09 * i, 0.55, 0.3) for i, n in enumerate((62, 65, 69, 74, 77, 81, 86))]; sneak(21.18, 3, 0.42, 1.0, tick=True); run([86, 90, 86, 90], 21.7, 0.15, Y.xylo, 0.42, 0.25, 0.3)
    for j, (t, r, ch) in enumerate(((22.55, 38, [50, 57, 62, 65]), (23.35, 34, [53, 58, 62, 70]), (24.15, 31, [55, 62, 67, 70]), (24.9, 33, [57, 61, 67, 76]))): A(Y.strings(ch, 0.95, 1300 + 700 * j, 0.10, 0.15), t, 0.5 + 0.10 * j, rv=0.35); A(Y.horns([r + 12, ch[1]], 0.8, 1100 + 300 * j, 0.06, 0.2), t, 0.26 + 0.10 * j, rv=0.3); A(Y.taiko(56 - 2 * j, 1.0), t, 0.55 + 0.1 * j, rv=0.35); A(Y.drone(r, 0.95, 0.1, 0.1), t, 0.6)
    for i, t in grid(22.55, 25.6, 0.2): A(Y.tick(i % 2 == 0), t, 0.22, 0.3 * (-1) ** i, 0.2)
    A(Y.strings([57, 64, 69], 3.6, 900, 0.4, 0.8), 25.75, 0.40, rv=0.4); tune([(0, 77, 1), (1, 76, 1), (2, 72, 1), (3, 69, 2), (5, 74, 1), (6, 72, 1), (7, 67, 1.5)], 25.85, 0.48, Y.piano, 0.75, 1.8, 0, 0.45); [A(Y.piano(n, 2.0, 0.5), t, 0.62, -0.1, 0.4) for n, t in ((53, 25.85), (50, 27.29), (46, 28.25))]
    A(Y.piano(57, 2.2, 0.4), 29.72, 0.35, 0, 0.5); A(Y.strings([50, 57, 64, 65], 1.7, 1300, 0.35, 0.35), 30.65, 0.6, rv=0.45); A(Y.piano(74, 1.8, 0.6), 30.8, 0.7, 0, 0.5); A(Y.piano(69, 1.6, 0.5), 31.4, 0.6, 0, 0.5)
    # ---- 4. an empty lantern
    creepy(32.0, 2, 1.15, 0.95); A(Y.glass([74, 81, 86], 1.9, 0.3, 0.3, 0.5), 34.35, 0.7, rv=0.5); A(Y.strings([45, 57, 61, 64], 1.0, 1500, 0.3, 0.1, trem=8), 34.4, 0.45); A(Y.rise(0.75, 200, 3000), 35.4, 0.28); A(X.tuba(33, 0.45), 36.28, 0.9); [A(Y.box(n, 1.0, 0.6), 36.3 + 0.08 * i, 0.4, 0.3, 0.4) for i, n in enumerate((93, 86))]
    for i, t in grid(36.72, 40.2, 0.24): A(Y.spicc((38, 38, 39, 38, 41, 38, 39, 37)[i % 8] + 12, 0.17, 0.9), t, 0.55, -0.1, 0.15); (i % 4 == 0) and A(Y.taiko(54, 0.6), t, 0.5, 0, 0.25)
    A(Y.strings([62, 65, 68], 1.7, 1300, 0.6, 0.15, trem=8), 38.45, 0.40, rv=0.3); A(Y.glass([80, 86], 0.8, 0.02, 0.4, 0.5), 39.45, 0.75, rv=0.5)
    A(Y.strings([50, 56, 62, 65], 2.4, 1500, 0.15, 0.3, trem=10), 40.3, 0.6, rv=0.35); A(Y.drone(32, 2.4, 0.2, 0.3), 40.3, 0.8); tune([(0, 74, .5), (.5, 77, .5), (1, 81, .5), (1.5, 80, 1), (3, 74, .5), (3.5, 77, .5), (4, 81, .5), (4.5, 80, .9)], 40.45, 0.40, Y.box, 0.55, 1.4, 0.25, 0.5)
    for i, t in grid(42.6, 44.3, 0.21): A(Y.bigtick(i % 2 == 0), t, 0.40, 0.2 * (-1) ** i, 0.25); A(Y.spicc(50 + i // 3, 0.16, 0.8), t, 0.45, 0, 0.15)
    A(Y.strings([45, 57, 61, 67], 1.75, 1800, 0.9, 0.05, trem=6), 42.65, 0.5, rv=0.3)
    A(Y.braam(2.2, 33), OPEN, 0.55, rv=0.3); A(Y.choir([57, 61, 64, 70], 2.2, 'a', 0.25, 0.1), OPEN, 0.62, rv=0.4); A(Y.strings([57, 61, 67, 73], 2.15, 3200, 0.3, 0.05, trem=12), OPEN, 0.6, rv=0.3); A(Y.rise(2.1, 160, 4600), OPEN + 0.03, 0.45); [A(Y.taiko(50, 0.8), t, 0.7, 0, 0.3) for t in (44.9, 45.35, 45.75, 46.05, 46.28)]; A(Y.taiko(42, 1.6), SHUT, 1.0, 0, 0.4)
    A(Y.strings([50, 57, 62, 66], 1.05, 1100, 0.15, 0.3), 46.95, 0.5, rv=0.4); A(Y.box(86, 1.4, 0.6), 47.0, 0.55, 0.2, 0.5); A(Y.box(80, 1.4, 0.5), 47.45, 0.5, -0.2, 0.5)
    # ---- 5. look again
    for t, r, ch in ((47.95, 50, [62, 66, 69]), (48.55, 43, [62, 67, 71])): A(Y.pizz(r, 0.45, 0.9), t, 0.75); [A(Y.pizz(n, 0.25, 0.6), t + 0.3, 0.3, p) for n, p in zip(ch, (-.4, 0, .4))]
    A(Y.drone(38, 4.0, 0.6, 0.3), 49.15, 0.9); A(Y.glass([68, 74, 81], 3.8, 0.9, 0.4, 0.5), 49.2, 0.75, rv=0.5); [A(Y.piano(n, 2.2, 0.5), t, 0.7, 0, 0.5) for n, t in ((74, 49.3), (73, 50.0), (68, 50.9), (69, 51.7))]; A(Y.choir([62, 65, 68, 74], 2.6, 'o', 1.2, 0.15), 50.4, 0.75, rv=0.5); A(Y.strings([50, 56, 62, 65], 2.6, 1500, 1.5, 0.1), 50.4, 0.55, rv=0.4)
    A(Y.taiko(44, 1.5), 53.0, 0.95, 0, 0.4); A(Y.drone(26, 2.8, 0.05, 0.2, 200), 53.0, 0.8); creepy(53.05, 1, 1.35, 0.8, lead=(74, 77, 80)); A(Y.rise(0.95, 120, 2200), 53.9, 0.36); A(Y.braam(1.9, 32), HEADS - 0.05, 0.75, rv=0.35); A(Y.choir([56, 62, 65, 71], 1.05, 'a', 0.05, 0.1), HEADS, 0.62, rv=0.4); [A(Y.taiko(48, 0.7), HEADS + d, 0.7, 0, 0.3) for d in (0, 0.33, 0.66)]
    tune([(0, 74, 1), (1, 77, 1), (2, 81, 1), (3, 80, 2), (5, 74, 1)], 55.95, 0.36, Y.box, 0.7, 1.6, 0.1, 0.5); A(Y.drone(38, 1.9, 0.3, 0.1), 55.9, 0.6); A(Y.strings([62, 65, 68, 73], 0.95, 2600, 0.7, 0.05, trem=10), 56.95, 0.50, rv=0.3); A(Y.taiko(44, 1.4), 57.9, 0.95, 0, 0.4); A(Y.horns([38, 44, 50], 0.9, 1300, 0.03, 0.3), 57.9, 0.55, rv=0.35)
    A(Y.strings([46, 53, 58, 62], 1.35, 1000, 0.2, 0.1), 58.85, 0.6, rv=0.35); A(Y.piano(46, 1.6, 0.7), 58.85, 0.7, 0, 0.4); A(Y.piano(65, 1.0, 0.5), 59.45, 0.55, 0, 0.4); A(Y.strings([45, 52, 57, 61], 0.8, 1500, 0.02, 0.2), HAND, 0.7, rv=0.4); A(Y.taiko(42, 1.3), HAND, 0.9, 0, 0.4); A(X.tuba(33, 0.6), HAND, 0.9)
    # ---- 6. one sliver of sun
    A(Y.crash(), GRAB, 0.38, 0.2); drive(GRAB, 63.9, 0.34, (Dm, Bb, Gm, A7), 2, 1.1, hi=0.34); [A(Y.taiko(54, 0.6), t, 0.5, 0, 0.25) for _, t in grid(GRAB, 63.9, 0.68)]
    A(Y.strings([58, 62, 65, 69], 2.35, 2000, 0.25, 0.3), 63.98, 0.6, rv=0.4); run([62, 65, 69, 74, 77, 81, 86, 81], 64.1, 0.27, g=0.62); A(Y.choir([70, 74, 77], 1.2, 'o', 0.4, 0.3), 65.1, 0.45, rv=0.45); A(Y.drone(34, 2.3, 0.3, 0.2), 63.98, 0.6)
    A(Y.drone(29, 3.8, 0.4, 0.4), 66.3, 0.95); A(Y.choir([53, 60, 65, 68], 1.9, 'o', 0.4, 0.3), 66.35, 0.65, rv=0.5); A(Y.choir([53, 58, 65, 73], 1.9, 'o', 0.3, 0.4), 68.2, 0.65, rv=0.5); [A(Y.box(n, 1.4, 0.6), t, 0.5, p, 0.5) for n, t, p in ((89, 66.7, -.5), (84, 67.1, .5), (80, 67.5, -.3), (77, 67.95, .3), (74, 68.7, 0), (73, 69.2, 0), (70, 69.65, 0))]; [A(X.heart(1.2, 0.8, 0.8), t, 0.34, 0, 0.3) for t in (68.6, 69.5)]
    A(Y.strings([46, 58, 62, 65], 2.2, 1100, 0.3, 0.3), 70.1, 0.5, rv=0.45); tune([(0, 77, 1), (1, 74, 1), (2, 70, 1), (3, 69, 1.4)], 70.2, 0.50, Y.piano, 0.85, 1.9, 0, 0.5); A(Y.piano(46, 2.2, 0.6), 70.2, 0.7, 0, 0.4); A(Y.piano(41, 1.8, 0.6), 71.25, 0.7, 0, 0.4)
    A(Y.strings([45, 57, 61, 64, 69], 1.5, 2800, 1.2, 0.02, trem=8), 72.32, 0.62, rv=0.3); A(Y.rise(1.45, 160, 5200), 72.36, 0.42); [A(X.heart(1.3, 0.7, 0.8), t, 0.5, 0, 0.3) for t in (72.4, 73.05)]
    # ---- 7. every shadow goes home: the same tune, now in the light
    A(Y.crash(), SMASH, 0.5, 0.1); A(Y.braam(1.6, 38), SMASH, 0.42, rv=0.3); A(Y.choir([62, 66, 69, 74, 78], 1.1, 'a', 0.02, 0.3), SMASH, 0.7, rv=0.45); run([62, 66, 69, 74, 78, 81, 86, 90, 93, 98], 73.95, 0.055, g=0.6)
    bt = 0.4; T7 = 74.7
    for j, (r, ch) in enumerate((D_, G_, Bm, A_, D_)):
        t = T7 + j * 2 * bt; q = 2 * bt if j < 4 else 1.2; A(Y.strings(ch + [ch[0] + 12], q * 1.15, 3000, 0.06, 0.2), t, 0.62, rv=0.4); A(S.bass(r - 12, 0.3, 420), t, 0.34); A(Y.horns([r, ch[0]], q * 0.9, 1900, 0.04, 0.15), t, 0.34, rv=0.3); A(K, t, 0.6, 0, 0.03); A(Sn, t + bt, 0.26, 0, 0.12); [A(X.harp(n + 12, 0.8, 0.6), t + k * bt / 2, 0.42, (-1) ** k * 0.4, 0.35) for k, n in enumerate(ch + [ch[1]])]
    tune([(0, 74, .5), (.5, 78, .5), (1, 81, .5), (1.5, 86, 1.3), (3, 83, .5), (3.5, 81, .5), (4, 78, 1), (5, 79, .5), (5.5, 78, .5), (6, 76, 1), (7, 73, 1), (8, 74, 2.4)], T7, bt, X.flute, 0.75, 0.98, 0.1, 0.4); tune([(0, 74, .5), (.5, 78, .5), (1, 81, .5), (1.5, 86, 1.3), (3, 83, .5), (3.5, 81, .5), (4, 78, 1), (5, 79, .5), (5.5, 78, .5), (6, 76, 1), (7, 73, 1), (8, 74, 2.0)], T7, bt, Y.xylo, 0.35, 1, -0.2, 0.3)
    A(Y.strings([55, 62, 66, 71], 2.5, 1700, 0.3, 0.06), 79.15, 0.55, rv=0.4); run([74, 78, 81, 86], 79.42, 0.13, Y.box, 0.6, 1.5, 0.5); tune([(0, 78, 1), (1, 81, 1), (2, 83, 1.4)], 80.05, 0.42, X.flute, 0.6, 0.95, 0.1, 0.4); A(Y.strings([57, 61, 64, 69, 73], 0.75, 3000, 0.25, 0.03), 80.98, 0.5, rv=0.3)
    # ...and then nothing. One piano
    [A(Y.piano(n, 2.6, v), t, 0.85, 0, 0.6) for n, t, v in ((74, 82.35, .5), (77, 82.95, .45), (81, 83.55, .5), (80, 84.2, .4))]; A(Y.drone(38, 2.6, 1.2, 0.3), 82.4, 0.55); A(Y.glass([69, 74], 2.4, 1.0, 0.4, 0.35), 82.6, 0.45, rv=0.6)
    # ---- 8. the old man laughs... and the night stands up
    creepy(85.1, 3, 1.18, 1.05); A(Y.drone(32, 4.0, 0.6, 0.3), 88.3, 0.95); A(Y.strings([56, 62, 65], 0.9, 1300, 0.4, 0.2, trem=8), 88.45, 0.45); [A(X.heart(1.4, 0.8, 0.9), t, 0.42, 0, 0.35) for t in (89.4, 90.3, 91.15)]; A(Y.strings([38, 45, 50, 57], 1.95, 1400, 1.6, 0.05), 90.25, 0.6, rv=0.4); A(Y.rise(1.2, 60, 1600), 91.0, 0.34)
    A(Y.choir([50, 57, 62, 69, 74], 2.25, 'a', 0.25, 0.12), 92.2, 0.9, rv=0.55); A(Y.glass([74, 81, 88], 2.2, 0.3, 0.2, 0.5), 92.2, 0.8, rv=0.5); A(Y.strings([50, 57, 62, 66], 2.25, 2600, 0.6, 0.1), 92.2, 0.7, rv=0.45); A(Y.taiko(38, 2.0), 92.2, 0.9, 0, 0.5); A(Y.drone(26, 2.2, 0.1, 0.1), 92.2, 0.8); A(Y.box(98, 1.6, 0.7), 93.8, 0.7, -0.2, 0.6); A(Y.box(93, 1.6, 0.7), 93.88, 0.6, 0.2, 0.6); A(Y.rise(0.6, 120, 3600), 93.8, 0.4)
    A(Y.braam(2.4, 38), GIANT, 0.9, rv=0.35); A(Y.crash(), GIANT, 0.45); [A(Y.taiko(46, 0.9), GIANT + d, 0.85, 0, 0.3) for d in (0, 0.5, 1.0, 1.33, 1.66)]; A(Y.choir([62, 66, 69, 74], 2.05, 'a', 0.05, 0.1), GIANT, 0.8, rv=0.45); tune([(0, 62, 1), (1, 66, 1), (2, 69, 1), (3, 74, 3)], GIANT + 0.02, 0.33, lambda n, d: Y.horns([n, n - 12], d, 2600, 0.02, 0.08), 0.75, 1.02, 0, 0.35)
    for i, (t, ch) in enumerate(((96.48, [50, 57, 62, 66]), (96.80, [55, 59, 62, 67]), (97.06, [57, 61, 64, 69]))): A(Y.strings(ch, 0.28, 3200, 0.01, 0.06), t, 0.75, rv=0.3); A(Y.horns([ch[0], ch[2]], 0.24, 2200, 0.01, 0.06), t, 0.45, rv=0.25); A(Y.taiko(50, 0.6), t, 0.8, 0, 0.25)
    A(X.tuba(38, 0.4), LID, 1.0); A(Y.xylo(86), LID, 0.4, 0.2, 0.3)
    run([93, 90, 86, 81, 78, 74, 69, 66], 97.55, 0.15, g=0.62); A(Y.strings([50, 57, 62, 66, 69], 1.5, 1900, 0.25, 0.3), 97.5, 0.55, rv=0.45); A(Y.strings([43, 55, 62, 67, 71], 0.9, 2000, 0.15, 0.25), 98.75, 0.55, rv=0.45); A(Y.strings([50, 57, 62, 66], 1.05, 2200, 0.1, 0.25), 99.5, 0.6, rv=0.45); tune([(0, 74, .5), (.5, 78, .5), (1, 81, .5), (1.5, 86, 2)], 98.95, 0.42, Y.box, 0.7, 1.7, 0.1, 0.5); tune([(0, 74, .5), (.5, 78, .5), (1, 81, .5), (1.5, 86, 1.7)], 98.95, 0.42, X.flute, 0.5, 0.95, 0, 0.4)
    # ---- 9. good morning
    b9 = 0.4; bars = (D_, G_, D_, A_, Bm, G_, A_, D_, G_, A_)
    for i, t in grid(100.5, 108.45, b9):
        r, ch = bars[(i // 2) % 10]; A(Y.pizz(r if i % 2 == 0 else r + 7 if r < 48 else r - 5, 0.4, 0.9), t, 0.9, -0.1, 0.15); [A(Y.pizz(n, 0.24, 0.6), t + b9 / 2, 0.32, p, 0.2) for n, p in zip(ch, (-.4, 0, .4))]; A(Y.shaker(), t + b9 / 2, 0.30, 0.35); (i % 2 == 0) and A(Y.strings(ch, 2 * b9, 1500, 0.08, 0.15), t, 0.24, rv=0.3); (i % 2) and A(Y.snap(), t, 0.22, 0.2, 0.2)
    tune([(0, 74, .5), (.5, 78, .5), (1, 81, .5), (1.5, 86, 1), (3, 83, .5), (3.5, 81, .5), (4, 78, 1), (5, 81, .5), (5.5, 79, .5), (6, 76, 1), (7, 73, .5), (7.5, 76, .5), (8, 74, .5), (8.5, 78, .5), (9, 83, .5), (9.5, 81, 1), (11, 79, .5), (11.5, 78, .5), (12, 76, .5), (12.5, 73, .5), (13, 69, 1), (14, 74, .5), (14.5, 78, .5), (15, 74, 1), (16.5, 79, .5), (17, 78, .5), (17.5, 76, .5)], 100.5, b9, X.flute, 0.62, 0.92, 0.15, 0.3)
    A(X.tuba(45, 0.3), HOPP, 0.8); sneak(108.5, 8.4, 0.42, 0.95, (Dm, Gm, A7, Dm)); A(Y.strings([50, 56, 62, 65], 0.95, 1700, 0.3, 0.1, trem=9), 112.3, 0.42, rv=0.3); [A(Y.pizz(n, 0.3, 0.8), t, 0.7, 0, 0.2) for n, t in ((50, 112.1), (56, 112.45), (50, 112.8), (57, 113.15), (50, 113.5))]
    run([74, 77, 81], 113.62, 0.11, Y.xylo, 0.45, 0.25, 0.25); A(X.tuba(38, 0.35), 114.0, 1.0, 0, 0.15); A(Y.pizz(50, 0.4), 114.0, 0.8); A(Y.xylo(92), 114.3, 0.4, 0.2, 0.3); A(Y.pizz(80, 0.3), 114.3, 0.4, 0.2, 0.3)
    return m.out(2.2, 5200)


# ================================================================ sound effects
def slurp(dur=0.8, f0=300, f1=90, seed=3):
    """The shadow moves: a soft, dark, wet slide."""
    t = np.arange(int(dur * SR)) / SR; f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.10 * np.sin(2 * np.pi * 9 * t)); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.6 + S.lowpass(S.noise(dur)[:len(t)], 900) * 0.9
    return (y * env(len(t), dur * 0.25, dur * 0.4)).astype(np.float32)


def sfx(C, vo):
    b = Bus(); st = [Y.step(1.0), Y.step(0.85)]
    def P(x, t, g=-8, pan=0.0, rv=0.15): b.add(x, t, db(g), pan, rv)
    def steps(ts, g=-14, pan=0.0): [P(st[i % 2], t, g - (i % 2), pan, 0.12) for i, t in enumerate(ts)]
    def twinkle(t, d=1.4, g=-18, base=2300, seed=1): P(Y.sparkle(d, base, 40, seed), t, g, 0, 0.4)
    # 1. he stops, his shadow does not
    steps([0.12, 0.45], -9); P(S.thud(0.3), 0.62, -14)
    for i, t in enumerate((1.1, 1.75, 2.4)): P(slurp(0.5, 260, 130, 3 + i), t, -11, 0, 0.1)
    P(slurp(0.6, 120, 420, 6), 2.75, -9, 0, 0.2); P(S.pop(500, 1300, 0.09), 3.18, -9, 0, 0.3); P(S.pop(420, 700, 0.06), 3.72, -16, 0, 0.3); P(slurp(0.45, 160, 520, 7), 4.2, -7); P(S.whoosh(0.9, 320, 1900, 1.2), 4.55, -7, 0.1, 0.25); steps([5.1, 5.32, 5.52], -10)
    # 2. fingers like glass, the lantern seller, the vision, the photograph
    twinkle(6.2, 1.8, -13, 2200, 2); P(S.shimmer(1.6, 1800, 36, 4), 7.8, -13, 0, 0.4); P(Y.clunk(1.3, 0.5), 10.05, -16, 0.2, 0.3); P(Y.jingle(8, 0.45, 5), 10.1, -18, -0.3, 0.3); P(S.whoosh(1.0, 900, 160, 1.1), 12.4, -10, 0, 0.3); P(S.shimmer(1.4, 1500, 50, 6), 13.2, -10, 0, 0.5); P(S.whoosh(0.3, 500, 1400), 14.3, -15); twinkle(15.0, 1.3, -14, 2600, 5)
    # 3. the chase, the dive, the wall
    steps([16.56 + 0.235 * i for i in range(9)], -11); P(S.whoosh(0.5, 300, 1500), 17.3, -15, -0.4); P(S.whoosh(0.7, 260, 1700, 1.2), 18.78, -8, -0.2, 0.2); P(slurp(0.35, 200, 640, 8), 19.17, -8, 0.4); P(S.impact(1.0, 0.7), FLOP, -4, 0, 0.2); P(S.slip(), FLOP + 0.04, -12, 0.1); P(X.rustle(0.4, 5), FLOP + 0.05, -12); P(S.pop(300, 140, 0.12), 20.02, -11)
    P(slurp(0.85, 130, 560, 9), 20.45, -7, 0.3, 0.2); P(S.pop(500, 1300, 0.09), 21.42, -11, 0.2, 0.3); [P(X.swish(0.18, 420, 900), 21.72 + 0.24 * i, -15, 0.2) for i in range(4)]
    P(S.rumble_rise(2.4), 22.6, -11, 0, 0.25); P(X.slide_up(130, 420, 2.4, 0.01), 22.7, -19, 0.1, 0.3); twinkle(25.7, 1.5, -14, 2100, 7); steps([27.55, 27.85, 28.15, 28.45], -15, 0.3); P(S.pop(420, 900, 0.09), 29.72, -15, 0.3, 0.2)
    # 4. the lantern
    P(Y.clunk(1.1, 0.7), 32.7, -11, -0.2, 0.25); P(Y.jingle(6, 0.4, 7), 32.75, -15, -0.2, 0.3); P(X.creak(0.35, 420, 3), 34.45, -11, 0, 0.2); P(Y.clunk(1.5, 0.4), 34.78, -11); P(slurp(0.7, 200, 260, 2), 34.6, -14, -0.4); P(Y.suck(0.75, True), 35.33, -6, 0, 0.25); P(Y.clunk(0.8, 0.6), 36.28, -4, 0, 0.3)
    P(S.whoosh(0.8, 400, 1500), 36.75, -10, 0, 0.4); P(slurp(0.8, 420, 150, 12), 36.9, -9, 0, 0.35); steps([36.95, 37.35, 37.75, 38.15], -10); P(Y.jingle(5, 0.35, 8), 39.1, -13, 0.1, 0.3); P(S.pop(600, 1500, 0.08), 39.52, -11, 0, 0.4)
    [P(X.swish(0.20, 380, 820), t, -13, p, 0.35) for t, p in ((40.45, -.3), (40.80, .3), (41.15, -.3), (41.5, .3), (41.85, -.3), (42.2, .3))]; twinkle(42.7, 1.4, -17, 2400, 9)
    P(X.creak(0.25, 500, 4), OPEN - 0.12, -8); P(Y.clunk(1.3, 0.5), OPEN + 0.08, -8); P(Y.suck(1.95, True), OPEN + 0.12, -3, 0, 0.3); P(Y.wind(2.0, 5), OPEN + 0.1, -8, 0, 0.2); P(slurp(1.1, 700, 120, 13), 45.3, -8, 0.1, 0.4); P(Y.clunk(0.7, 0.8), SHUT, -1, 0, 0.35); P(S.impact(1.3, 0.8), SHUT, -6, 0, 0.35); P(Y.knock(1.6), 47.05, -13, -0.1, 0.2); P(Y.knock(1.7), 47.28, -14, -0.1, 0.2)
    # 5. nobody has a shadow
    steps([48.05, 48.4, 48.75, 49.05], -12); P(Y.murmur(3.4, 14, 5), 49.6, -19, 0, 0.3); P(S.whoosh(1.6, 200, 700, 1.0), 50.7, -14, 0, 0.4); P(S.impact(1.6, 0.8), 53.0, -7, 0, 0.4); [P(slurp(0.45, 160, 420, 20 + i), 53.85 + 0.17 * i, -13, -0.6 + 0.2 * i, 0.3) for i in range(6)]; [P(S.pop(450 + 60 * i, 1200, 0.07), HEADS + 0.02 + 0.05 * i, -13, -0.6 + 0.2 * i, 0.4) for i in range(7)]; P(S.hiss(1.0), HEADS + 0.1, -16, 0, 0.4)
    P(S.whoosh(0.45, 1500, 300), 55.75, -9, 0, 0.3); P(S.whoosh(0.9, 250, 1300, 1.2), 57.2, -10, 0.2, 0.3); P(S.impact(1.2, 0.6), 57.9, -8, 0.1, 0.4); P(Y.jingle(6, 0.35, 11), 59.0, -14, 0.3, 0.3); P(Y.clunk(1.0, 0.7), HAND, -4, 0, 0.3); P(S.thud(0.4), HAND, -9)
    # 6. grab it, look at the sun, choose, smash
    P(S.whoosh(0.35, 400, 2200), 61.02, -6, 0.1, 0.2); P(Y.clunk(0.9, 0.5), GRAB, -5, 0.1, 0.25); P(Y.jingle(12, 0.5, 12), GRAB + 0.02, -9, 0.2, 0.25); steps([61.55 + 0.21 * i for i in range(4)], -9, 0.3); steps([62.34, 62.55], -10); P(S.thud(0.4), 62.75, -13)
    P(X.creak(0.35, 460, 6), 64.02, -11); P(slurp(0.6, 180, 360, 15), 64.4, -13, -0.1, 0.3); twinkle(65.2, 1.0, -10, 2300, 12); P(Y.clunk(1.3, 0.4), 66.22, -11); P(S.whoosh(1.9, 420, 90, 1.0), 66.4, -11, 0, 0.5); [P(S.pop(380 + 50 * i, 800 + 60 * i, 0.06), 66.8 + 0.22 * i, -18, 0.6 * (-1) ** i, 0.5) for i in range(8)]; P(Y.knock(1.0), 69.1, -12, 0, 0.5); P(Y.knock(1.05), 69.35, -13, 0, 0.5)
    twinkle(71.25, 1.1, -12, 2000, 14); P(S.whoosh(0.8, 160, 420, 1.0), 72.45, -12); P(Y.jingle(5, 0.35, 13), 72.7, -15, 0, 0.3); P(S.whoosh(0.24, 300, 2600), 73.64, -4)
    P(Y.glass_break(2.0, 190, 7), SMASH, -1, 0, 0.3); P(S.impact(1.8, 1.0), SMASH, -1, 0, 0.35); P(Y.clunk(0.6, 0.9), SMASH, -5, 0, 0.3); P(S.magic_sweep(1.2), SMASH + 0.05, -8, 0, 0.45)
    # 7. hundreds of them
    P(Y.wind(3.0, 8), 74.0, -7, 0, 0.2); [P(slurp(0.6, 180 + 40 * (i % 5), 420 + 60 * (i % 4), 30 + i), 74.1 + 0.19 * i, -11, 0.75 * (-1) ** i, 0.3) for i in range(13)]; [P(S.whoosh(0.5, 300 + 70 * i, 1500), 74.3 + 0.42 * i, -13, 0.6 * (-1) ** i, 0.3) for i in range(6)]
    [P(S.pop(300 + 40 * (i % 6), 700, 0.07), 77.15 + 0.085 * i, -13, 0.6 * (-1) ** i, 0.25) for i in range(13)]; P(Y.cheer(2.0, 22, 6, 0.2), 77.45, -13, 0, 0.3); P(S.pop(320, 800, 0.1), 79.5, -10, 0, 0.3); twinkle(79.5, 1.1, -12, 2300, 16); [P(S.thud(0.25), t, -17) for t in (81.25, 81.62)]; twinkle(81.8, 2.2, -17, 1900, 17); P(Y.wind(3.2, 9), 81.9, -20, 0, 0.3)
    # 8. night
    [P(Y.lamp_off(), t, g, p, 0.35) for t, g, p in ((86.9, -8, -.3), (87.2, -10, .3), (87.45, -10, 0))]; steps([87.2, 87.75, 88.3, 88.85], -12, 0.2); P(X.creak(0.35, 430, 9), 88.0, -11, 0.2); steps([88.0, 88.3, 88.6], -17, -0.4); P(X.cricket(1.5, 1), 89.4, -22, -0.6, 0.3); P(S.rumble_rise(1.6), 90.6, -8, 0, 0.3); P(Y.jingle(10, 0.35, 14), 91.2, -17, -0.2, 0.3)
    P(S.whoosh(1.4, 120, 900, 1.0), 91.7, -9, 0, 0.6); P(S.pop(300, 900, 0.16), 93.78, -7, 0, 0.6); P(S.impact(2.0, 1.0), GIANT, -2, 0, 0.4); P(Y.roar(1.6, 50, 4), GIANT + 0.05, -10, 0, 0.4); P(S.rumble_rise(1.2), GIANT + 0.05, -7, 0, 0.3); P(S.whoosh(1.2, 90, 500, 1.0), GIANT + 0.1, -7, 0, 0.4); P(S.pop(300, 1000, 0.14), 95.15, -9, 0, 0.5); P(S.whoosh(0.6, 120, 700), 95.85, -9, -0.3, 0.4)
    P(S.whoosh(0.22, 200, 1400), 96.42, -5); P(S.impact(1.0, 0.8), FIST, -4, 0, 0.3); P(X.slide_up(300, 900, 0.24), 96.66, -11, 0.1, 0.2); P(X.slide_down(1100, 260, 0.2), 97.05, -10, -0.1, 0.2); P(S.pop(300, 1500, 0.10), 97.22, -5, -0.1, 0.2); P(Y.clunk(0.8, 0.7), LID, -2, -0.1, 0.3); [P(Y.knock(1.6 + 0.1 * i), 97.4 + 0.09 * i, -13 - i, -0.1, 0.2) for i in range(3)]
    P(S.whoosh(1.2, 700, 160, 1.0), 97.55, -13, 0, 0.5); twinkle(97.7, 1.4, -14, 2100, 19); P(S.thud(0.5), LAND, -8, 0, 0.3); P(S.magic_sweep(0.9), LAND, -14, 0, 0.5); steps([98.95, 99.12, 99.28, 99.44], -13, -0.4); P(X.rustle(0.3, 8), 99.62, -12, -0.1); P(S.pop(500, 1200, 0.07), 99.38, -15, 0.1, 0.3)
    # 9. morning, and the last joke
    P(X.bird(1, 4), 100.6, -15, -0.5, 0.3); P(X.bird(3, 3), 102.3, -17, 0.5, 0.3); steps([100.62, 100.98, 101.34], -14); P(X.honk(0.14, 440), 101.9, -21, 0.5, 0.3); [P(S.thud(0.2), t, -19, 0.2) for t in (102.72, 103.25)]
    P(S.pop(350, 800, 0.09), 103.45, -10); [P(X.swish(0.15, 300, 700), 103.7 + 0.45 * i, -17, 0.3 * (-1) ** i) for i in range(4)]; P(S.pop(500, 1300, 0.08), 104.5, -11, 0, 0.2); P(S.pop(350, 800, 0.09), 105.62, -10); P(Y.snap(), 106.18, -9, 0.1, 0.2); P(S.pop(350, 800, 0.09), 106.85, -10); P(S.boing(0.5), HOPP, -8, 0, 0.15)
    P(S.whoosh(0.35, 500, 160), 108.45, -13); P(X.swish(0.3, 300, 1100), 109.1, -10, -0.2); P(slurp(0.4, 150, 420, 16), 109.65, -5, 0.3, 0.25); [P(X.swish(0.16, 420, 820), 109.75 + 0.35 * i, -18, -0.2) for i in range(3)]; [P(slurp(0.2, 200, 330, 40 + i), 110.3 + 0.35 * i, -14, 0.3, 0.2) for i in range(3)]; P(X.swish(0.3, 1000, 300), 111.7, -13, -0.2); P(slurp(0.4, 420, 150, 17), 112.2, -8, 0.3, 0.2)
    P(S.pop(500, 1300, 0.09), 112.48, -8, 0.3, 0.3); [P(X.swish(0.14, 420, 900), 112.6 + 0.2 * i, -16, 0.3) for i in range(4)]; P(X.swish(0.25, 300, 1200), 113.45, -10, 0); P(S.pop(900, 400, 0.08), 113.56, -9, 0.3, 0.2); P(S.pop(500, 1300, 0.09), 114.32, -7, 0.3, 0.3)
    y = b.out(2.0, 5600)
    # give way to the voice (line by line, until it stands 13 dB above the effects in the speech band), except for the biggest hits
    t = np.arange(N) / SR; g = np.zeros(N, np.float32); sv, sy = speech(vo), speech(y.mean(0))
    for c in C:
        i, j = int(c['t'] * SR), int((c['t'] + c['d']) * SR); near = level(sv[i:j]) - (level(sy[i:j]) - 5); cut = -np.clip(max(5.5, 13 - near), 5.5, 16)
        g = np.minimum(g, cut * np.clip(np.minimum((t - c['t'] + 0.08) / 0.12, (c['t'] + c['d'] + 0.15 - t) / 0.25), 0, 1)).astype(np.float32)
    big = np.zeros(N, np.float32)
    for h, d in ((FLOP, 0.35), (OPEN, 0.5), (SHUT, 0.4), (HEADS, 0.3), (HAND, 0.4), (GRAB, 0.35), (SMASH, 0.5), (GIANT, 0.6), (FIST, 0.2), (LID, 0.3), (LAND, 0.25), (HOPP, 0.2), (109.65, 0.3)): big = np.maximum(big, np.clip(np.minimum((t - h + 0.03) / 0.03, (h + d - t) / 0.3), 0, 1))
    y *= db(g * (1 - 0.7 * big))
    return np.where(np.abs(y) > 0.75, np.sign(y) * (0.75 + 0.23 * np.tanh((np.abs(y) - 0.75) / 0.23)), y).astype(np.float32)


def step_back(y, vo, C, base, margin, most):
    """Where a word would be covered, turn y down (smoothly, at most `most` dB) until the voice stands `margin` dB above it in the speech band."""
    w = 6000; k = N // w; e = lambda x: 10 * np.log10(np.mean(speech(x)[:k * w].reshape(k, w) ** 2, 1) + 1e-12)
    v, b = e(vo), e(y.mean(0)) + base; near = np.array([v[max(0, i - 2):i + 3].max() for i in range(k)]); t = (np.arange(k) + 0.5) * w / SR
    talk = np.array([any(c['t'] - 0.1 < x < c['t'] + c['d'] + 0.05 for c in C) for x in t]); cut = np.where(talk, np.clip(near - margin - b, -most, 0), 0.0)
    cut = np.minimum(cut, 0.6 * np.minimum(np.roll(cut, 1), np.roll(cut, -1))); return (y * db(np.interp(np.arange(N) / SR, t, cut))).astype(np.float32)


def main():
    t0 = time.time(); C = cues(); vo = narration(C); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx, C, vo); mu, fx = jm.result(), js.result()      # both at the same time
    fx = step_back(fx, vo, C, -5, 14, 9); mu = step_back(mu, vo, C, -14, 15, 6)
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
