"""Countdown time stop: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-23_countdown_time_stop/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, trimmed, x1.12) + engine/episodes/countdown_time_stop/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds and mirror the scene files s1.js ... s8.js; change them together. The New Year wishes (scene s7w.js) were
put in later: 8 s at 97.2. The older parts are still written on the clock from before that, and `late` moves everything after
97.2 to its place on the final timeline. The functions wish_music and wish_sfx are written on the final timeline.
"""
import json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(AUD))
import story_synth as Y  # noqa: E402
from story_synth import S, SR, db, T  # noqa: E402

WISH_AT, WISH, END = 97.2, 8.0, 120.6                     # where the wishes went in, how long they are, the end of the clip before that
HOLD, FREE = 103.36, 104.8                                # inside the wishes (final timeline): the good moment hangs in the air, then time runs on
TOTAL = END + WISH
N = int(TOTAL * SR)


def late(t):
    return t + WISH if t >= WISH_AT - 1e-6 else t


DIGITS = [24.6, 25.31, 26.06]
JUMP, STOP, BITE, REVEAL, SNAP, RUN = 26.42, 26.8, 40.32, 46.27, 55.28, 57.12
GLASS, PUNCH, SEAL, TWELVE, VANISH, TAP = 76.1, 80.42, 90.42, 92.86, 114.42, 119.72


class Bus:
    """Stereo track with its own reverb send. shift: times are from before the wishes went in (see `late`)."""
    def __init__(self, shift=True):
        self.shift = shift; self.d = np.zeros((2, N), np.float32); self.w = np.zeros((2, N), np.float32)

    def add(self, x, t, g=1.0, pan=0.0, rv=0.18):
        if x.ndim == 1:
            a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)]) * 1.19
        i = int(round((late(t) if self.shift else t) * SR)); s = max(0, -i); i = max(0, i); j = min(N, i + x.shape[1] - s)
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
    js = ROOT / 'engine/episodes/countdown_time_stop/vo_cues.js'
    return json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))


def level(x):
    """Loudness of the spoken parts only (dB RMS of the louder 50 ms pieces)."""
    w = 2400; e = np.array([np.mean(x[i:i + w] ** 2) for i in range(0, max(1, len(x) - w), w)]) + 1e-12; return 10 * np.log10(np.mean(e[e > e.max() * 10 ** -2.2]))


def speech(x):
    """Keep only the band that carries speech (300 - 4000 Hz)."""
    return S.lowpass(S.highpass(x, 300), 4000)


def narration(C):
    out = np.zeros(N, np.float32)
    lines = [S.read(AUD / 'vo_proc' / f"{c['id']}.wav") for c in C]; lv = [level(x) for x in lines]; mid = np.median([l for c, l in zip(C, lv) if c['id'][0] != 'w'])      # the wishes follow the level of the story
    for c, x, l in zip(C, lines, lv): S.place(out, x * db(np.clip(mid - l, -0.5, 3.5) + 1.0 if c['id'][0] == 'w' else np.clip(0.6 * (mid - l), -1.5, 3.0)), c['t'])
    # only the few sharpest peaks are held at 0.6 (look-ahead 4 ms), so the whole mix can reach -14 LUFS without distortion
    h = 192; pk = np.max(np.abs(np.pad(out, (h, h))[np.arange(0, N + 2 * h - h, h)[:, None] + np.arange(h)[None, :]].reshape(-1, h)), axis=1); need = np.minimum(1, 0.6 / np.maximum(pk, 1e-6))
    need = np.minimum(np.minimum(need, np.roll(need, 1)), np.roll(need, -1)); g = need.copy()
    for i in range(1, len(g)): g[i] = min(need[i], g[i - 1] + (1 - g[i - 1]) * 0.055)
    gain = np.interp(np.arange(N), np.arange(len(g)) * h - h + h / 2, g).astype(np.float32); print(f'voice peaks: limiter works {100 * np.mean(gain < 0.97):.1f}% of the time, most {20 * np.log10(gain.min()):.1f} dB')
    return np.clip(out * gain, -0.66, 0.66)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, H, C, Sn = S.kick(), S.hat(), S.clap(), S.snare()
    # ---- 1. the frozen town: cold ring, low drone (no beat: time stands still)
    A(Y.glass([81, 88, 95], 3.9, 0.05, 0.6, 0.55), 0, 1, rv=0.5); A(Y.drone(33, 3.9, 0.05, 0.6), 0, 0.8); [A(Y.box(n, 2.0, 0.35), t, 1, p, 0.6) for n, t, p in ((93, 0.9, -0.4), (88, 1.9, 0.4), (95, 2.75, 0.1))]
    # ---- 2a. the festive square: oom-pah, sleigh bells, glockenspiel, C - F G
    def party(t0, t1, big, A=A, first=0):
        bars = {0: [(36, [60, 64, 67])] * 2, 1: [(41, [60, 65, 69]), (43, [59, 62, 67])], 2: [(45, [60, 64, 69]), (41, [60, 65, 69])], 3: [(43, [59, 62, 67]), (43, [59, 65, 67])]}
        tune = [88, 91, 96, 91, 93, 91, 88, 86, 89, 93, 96, 93, 95, 91, 86, 91, 88, 93, 96, 100, 98, 96, 93, 89, 91, 95, 98, 95, 91, 89, 86, 83]
        for i, t in grid(t0, t1, 0.25):
            if i < first: continue
            bar, s = (i // 8) % 4, i % 8; root, ch = bars[bar][s // 4]
            if s % 4 == 0: A(Y.pizz(root, 0.5, 0.95), t, 0.75); A(S.bass(root, 0.22, 420), t, 0.26)
            if s % 4 == 2: A(Y.pizz(root + 7 if root < 43 else root - 5, 0.4, 0.8), t, 0.55); [A(Y.reed(n, 0.16, 0.5), t, 0.34, p, 0.2) for n, p in zip(ch, (-0.5, 0, 0.5))]
            if s % 4 == 0 and big: [A(Y.horns([n], 0.2, 1700), t, 0.16, p) for n, p in zip(ch, (-0.3, 0, 0.3))]
            A(Y.shaker(), t, 0.42 if s % 2 else 0.25, 0.35); A(Y.box(tune[(bar * 8 + s) % 32], 0.7, 0.62 if s % 2 == 0 else 0.45), t, 0.62, -0.25, 0.35)
            if big: A(Y.box(tune[(bar * 8 + s) % 32] - 12, 0.6, 0.5), t, 0.5, 0.25, 0.3)
            if big and s % 2 == 0: A(K, t, 0.62, rv=0.03)
            if big and s % 4 == 2: A(C, t, 0.42, 0.1, 0.2)
        for i, t in grid(t0, t1, 1.0): i * 4 >= first and A(Y.strings(bars[(i // 2) % 4][i % 2][1], min(1.25, t1 - t + 0.2), 1700, 0.10, 0.25), t, 0.34 if big else 0.24)
    party(4.9, 8.9, False)
    # ---- 2b. the stranger: the same bells in minor, a slow clock
    for ch, t, d in (([57, 60, 64, 71], 8.9, 2.3), ([53, 57, 60, 65], 10.9, 1.9)): A(Y.strings(ch, d, 950, 0.35, 0.5), t, 0.55, rv=0.35)
    for n, t in ((81, 9.15), (88, 9.65), (86, 10.15), (83, 10.65), (81, 11.15), (89, 11.65), (88, 12.15)): A(Y.box(n, 1.6, 0.6), t, 0.62, 0.2, 0.5)
    for i, t in grid(8.9, 12.4, 0.5): A(Y.tick(i % 2 == 0), t, 0.10, -0.3, 0.3); (i % 4 in (0, 3)) and A(Y.pizz((45, 41)[t > 10.8] + (0 if i % 4 == 0 else 7), 0.5, 0.8), t, 0.6)
    # ---- 2c. the watch floats across: wonder, then a shadow after the click
    A(Y.strings([64, 71, 76, 78], 1.35, 3200, 0.8, 0.12, trem=0), 12.35, 0.5, rv=0.5); [A(Y.box(n, 1.0, 0.45), 12.5 + i * 0.13, 0.6, (i % 3 - 1) * 0.5, 0.55) for i, n in enumerate((76, 78, 83, 88, 90, 95, 100, 102))]
    A(Y.strings([40, 47, 52, 53], 3.6, 700, 0.9, 0.3), 13.75, 0.75, rv=0.35); A(Y.strings([76, 77], 1.95, 2600, 0.7, 0.05, trem=8), 14.95, 0.24, rv=0.4); A(Y.taiko(48, 1.4), 15.95, 0.75, rv=0.4); A(Y.horns([40, 47], 1.0, 900, 0.03, 0.6), 15.95, 0.5, rv=0.35)
    # ---- 2d. the hands run backwards: the bells play backwards too, then a cheeky pizzicato slide
    for i, n in enumerate((83, 86, 88, 81, 80)): x = Y.box(n, 0.42, 0.7)[::-1]; A(x, 16.95 + i * 0.27, 0.75, (-1) ** i * 0.5, 0.45)
    for i, n in enumerate((64, 63, 62, 61)): A(Y.pizz(n, 0.35), 18.42 + i * 0.19, 0.85); A(Y.pizz(n - 24, 0.4), 18.42 + i * 0.19, 0.6)
    for n, t in ((55, 20.58), (60, 20.78), (64, 20.98), (67, 21.18)): A(Y.pizz(n, 0.4), t, 0.8); A(Y.xylo(n + 24), t, 0.35, 0.3)
    # ---- 3a. countdown: rising chords, faster and faster drums, one hit per number
    for ch, t in (([57, 60, 64, 69], 21.6), ([53, 60, 65, 69], 22.6), ([55, 62, 67, 71], 23.6)): A(Y.strings(ch, 1.1, 2600, 0.12, 0.12), t, 0.62); A(Y.strings([ch[-1] + 12], 1.05, 3200, 0.15, 0.1), t, 0.26)
    for i, t in grid(21.6, 24.5, 0.25): r = (45, 41, 43)[int((t - 21.6 + 1e-6) // 1)]; A(S.bass(r, 0.2, 520 + 60 * i), t, 0.42); (i % 2 == 0) and A(K, t, 0.8, rv=0.03); (i % 2) and A(H, t, 0.35, 0.3)
    for k in np.linspace(0, 1, 26) ** 0.8: A(Sn, 23.1 + 1.42 * k, 0.12 + 0.42 * k, 0, 0.15)
    A(Y.rise(1.9, 200, 5200), 22.65, 0.42, rv=0.2)
    for t, ch, g in zip(DIGITS, ([55, 59, 62, 67], [57, 60, 64, 69], [59, 62, 65, 71]), (0.85, 0.92, 1.0)): A(Y.taiko(58, 0.7), t, g); A(Y.horns(ch, 0.34, 2600, 0.01, 0.14), t, 0.75 * g); A(Y.strings([c + 12 for c in ch], 0.4, 3600, 0.01, 0.18), t, 0.6 * g); A(K, t, 0.9, rv=0.05)
    A(Y.strings([60, 64, 67, 72, 76, 84], 0.8, 4200, 0.02, 0.2), JUMP, 0.95); A(Y.horns([48, 60, 64, 67], 0.8, 2800, 0.01, 0.2), JUMP, 0.85); A(Y.crash(), JUMP, 0.6); A(K, JUMP, 1.0)
    # ---- 3b. silence, then the cold ring of the first scene comes back
    A(Y.glass([81, 88], 6.8, 1.6, 1.2, 0.42), 28.3, 1, rv=0.5); A(Y.drone(33, 6.8, 1.8, 1.0), 28.3, 0.6)
    for n, t, p in ((95, 30.9, -0.5), (100, 31.55, 0.5), (93, 32.3, -0.2), (88, 33.3, 0.4), (81, 34.3, -0.4)): A(Y.box(n, 2.2, 0.42), t, 0.9, p, 0.65)
    # ---- 3c. sneaking up on the ice cream
    bt = 0.26; walk = [45, None, 48, None, 52, None, 51, None, 50, None, 53, None, 57, None, 56, None]; wd = [None, None, None, 76, 75, 76, None, 72, None, None, None, 77, 76, 77, None, 74]
    def sneak(t0, t1, seed=0):
        for i, t in grid(t0, t1, bt):
            t += 0.05 * (i % 2)
            if walk[i % 16]: A(Y.pizz(walk[i % 16], 0.45, 0.9), t, 0.9, 0, 0.12)
            if i % 4 == 2: A(Y.snap(), t, 0.20, 0.45, 0.25)
            if wd[i % 16]: A(Y.xylo(wd[i % 16]), t, 0.55, 0.3, 0.2); A(Y.reed(wd[i % 16] - 12, 0.2, 0.6), t, 0.42, -0.3, 0.2)
    sneak(34.95, 40.0); A(Y.pizz(57, 0.4), 40.86, 0.8); A(Y.pizz(64, 0.5), 41.02, 0.9); A(Y.xylo(88), 41.02, 0.4, 0.3)
    # ---- 4. the Time Eater
    A(Y.drone(28, 13.6, 1.4, 0.7, 200), 41.9, 1.0); A(Y.strings([40, 41], 3.4, 420, 1.2, 0.5, trem=0.9), 42.1, 0.75)
    beat = lambda t, g=0.8: (A(Y.taiko(44, 0.5), t, g, 0, 0.1), A(Y.taiko(40, 0.5), t + 0.22, g * 0.7, 0, 0.1))
    for t in (42.95, 43.8, 44.6): beat(t)
    A(Y.horns([33, 34, 40], 1.35, 1500, 1.1, 0.06), 45.0, 0.75, rv=0.3); A(Y.rise(1.2, 90, 1600), 45.05, 0.45); A(Y.braam(3.0, 33), REVEAL, 0.95, rv=0.3); A(Y.strings([57, 58, 63, 64], 1.7, 2600, 0.01, 0.9, trem=9), REVEAL, 0.42, rv=0.3)
    ost = [45, 45, 46, 45, 45, 45, 48, 47]
    for i, t in grid(47.95, 54.0, 0.25): A(Y.spicc(ost[i % 8], 0.24, 0.9 if i % 4 == 0 else 0.65, 1500), t, 0.95, -0.2, 0.2); A(Y.spicc(ost[i % 8] - 12, 0.24, 0.8, 900), t, 0.8, 0.2, 0.15); (i % 2 == 0) and A(Y.tick(i % 4 == 0), t, 0.12, 0.4, 0.3); (i % 8 == 0) and A(Y.taiko(50, 0.8), t, 0.55)
    A(Y.choir([57, 64], 3.0, 'o', 1.0, 0.8), 47.9, 0.8, rv=0.5); A(Y.choir([58, 65], 3.6, 'o', 0.8, 0.8), 50.6, 0.8, rv=0.5)
    for n, t, d in ((76, 50.7, 0.95), (77, 51.6, 0.5), (76, 52.05, 0.5), (74, 52.5, 0.55), (72, 53.0, 0.55), (71, 53.5, 0.8)): A(Y.strings([n], d, 2400, 0.12, 0.22, 0.007, 4), t, 0.40, 0.25, 0.45)
    for t in (54.25, 54.85): beat(t, 0.7)
    A(Y.strings([88, 89, 94, 95], 0.75, 6000, 0.005, 0.4, trem=14), SNAP, 0.55, rv=0.45); A(Y.taiko(46, 1.2), SNAP, 0.95, rv=0.3); A(Y.horns([33, 39, 45], 0.8, 1500, 0.01, 0.5), SNAP, 0.7, rv=0.3)
    # ---- 5. chase: 156 BPM, A minor - F - G - E
    q = 60 / 156 / 4; pat = [0, 0, 3, 0, 7, 0, 3, 0, 8, 0, 7, 0, 3, 0, 2, 0]; roots = [(57, 3), (53, 4), (55, 4), (52, 4)]
    for i in range(5): A(Y.taiko(90 - 7 * i, 0.4), 56.68 + i * 0.088, 0.5 + 0.1 * i, 0.3 - 0.15 * i)
    def chase(t0, t1, vel=1.0):
        for i, t in grid(t0, t1, q):
            s = i % 16; r, third = roots[(i // 16) % 4]; p = pat[s]; p = third if p == 3 else p
            A(Y.spicc(r + p, 0.13, 0.95 if s % 4 == 0 else 0.6, 3000), t, 0.85 * vel, -0.35, 0.12); A(Y.spicc(r + p + 12, 0.12, 0.6, 3600), t, 0.38 * vel, 0.4, 0.15)
            if s in (0, 3, 6, 8, 11, 14): A(K, t, 0.85 * vel, rv=0.03)
            if s in (4, 12): A(Sn, t, 0.62 * vel, 0.05, 0.18); A(Y.taiko(72, 0.4), t, 0.45 * vel)
            if s % 2 == 0: A(S.bass(r - 24 + (12 if s in (6, 14) else 0), 0.15, 700), t, 0.55 * vel, 0, 0.03); A(H, t, 0.26 * vel, 0.4)
            if s in (0, 6): A(Y.horns([r - 12, r, r + third, r + 7], 0.24, 2400, 0.01, 0.1), t, 0.62 * vel, 0, 0.2)
    chase(RUN, 63.27); A(Y.taiko(48, 1.4), 63.42, 0.9, rv=0.4); A(Y.horns([40, 47, 52], 0.9, 1300, 0.01, 0.6), 63.42, 0.6, rv=0.35)
    # ---- 6a. the gear room: a puzzle that ticks (one strained tick every 0.46 s)
    puz = [([69, 72, 76, 80, 83, 80, 76, 72], 45, [57, 60, 64, 68]), ([69, 72, 76, 79, 83, 79, 76, 72], 41, [53, 57, 60, 64]), ([69, 74, 77, 81, 83, 81, 77, 74], 38, [50, 57, 62, 65]), ([68, 74, 77, 80, 83, 80, 77, 74], 40, [52, 56, 62, 65])]
    for i, t in grid(64.04, 72.78, 0.23):
        a, r, ch = puz[(i // 16) % 4 if t < 71.0 else 1]; A(Y.box(a[i % 8], 0.9, 0.5 if i % 2 == 0 else 0.36), t, 0.62, 0.35 * np.sin(i), 0.4)
        if i % 4 == 0: A(Y.pizz(r, 0.6, 0.9), t, 0.75, 0, 0.2)
        if i % 16 == 0: A(Y.strings(ch, min(3.9, 72.9 - t), 800, 0.6, 0.6), t, 0.5, rv=0.35)
    A(Y.strings([65, 69, 72, 76], 1.7, 2300, 0.2, 0.5), 71.02, 0.42, rv=0.4)
    A(Y.strings([52, 53, 56, 62], 2.45, 900, 0.7, 0.05, trem=7), 72.8, 0.62, rv=0.3); A(Y.glass([88, 89], 1.6, 1.2, 0.05, 0.5), 73.5, 0.8, rv=0.4); A(Y.drone(28, 1.6, 0.5, 0.3, 200), 75.1, 0.9); A(Y.rise(0.75, 80, 1500), 75.32, 0.42)
    # ---- 6b. it breaks through the glass
    A(Y.braam(2.4, 33), GLASS, 0.85, rv=0.3); A(Y.choir([57, 58, 64], 2.4, 'a', 0.5, 0.8), 76.7, 0.6, rv=0.5); A(Y.drone(33, 4.2, 0.4, 0.1, 260), 76.2, 0.8)
    for k, t in enumerate(np.cumsum(np.concatenate([[78.42], np.linspace(0.30, 0.10, 10)]))): (t < 80.36) and A(Y.taiko(54 + k * 3, 0.6), t, 0.5 + 0.045 * k, (-1) ** k * 0.3)
    for ch, t, d in (([52, 59, 64], 78.42, 0.72), ([53, 60, 65], 79.12, 0.62), ([56, 62, 68], 79.72, 0.68)): A(Y.horns(ch, d, 2100, 0.03, 0.06), t, 0.62); A(Y.strings([c + 12 for c in ch], d, 3000, 0.04, 0.05, trem=12), t, 0.5)
    A(Y.rise(1.25, 200, 6000), 79.13, 0.5)
    # ---- 6c. time runs backwards: starts small, ends huge. F - G - Am - C/G - F - G
    A(Y.strings([53, 60, 64, 69], 2.2, 1300, 0.7, 0.3), 82.0, 0.55, rv=0.4); A(Y.strings([55, 62, 67, 71], 2.2, 2300, 0.3, 0.25), 84.0, 0.75, rv=0.35); A(Y.choir([55, 62, 67], 2.1, 'o', 0.7, 0.2), 84.0, 0.7, rv=0.5)
    for i, t in grid(82.0, 86.0, 0.125): ar = ([65, 69, 72, 76, 77, 81, 84, 88] if t < 84 else [67, 71, 74, 79, 83, 86, 91, 95]); A(Y.box(ar[i % 8], 0.7, 0.34 + 0.010 * i), t, 0.6, 0.6 * np.sin(i * 0.8), 0.45); (i % 4 == 0) and A(Y.piano(ar[0] - 24, 0.9, 0.6), t, 0.4)
    for i, t in grid(84.0, 86.0, 0.5): A(Y.taiko(54, 0.7), t, 0.45 + 0.12 * i)
    for k in np.linspace(0, 1, 18) ** 0.85: A(Sn, 85.15 + 0.82 * k, 0.10 + 0.40 * k)
    A(Y.crash(2.0)[::-1], 84.0, 0.4)
    hero = [(86.0, 1.0, 45, [57, 64, 69, 72]), (87.0, 1.0, 43, [55, 64, 67, 72]), (88.0, 1.0, 41, [53, 60, 65, 69]), (89.0, 1.42, 43, [55, 62, 67, 74])]
    for t, d, r, ch in hero: A(Y.strings(ch + [c + 12 for c in ch[1:]], d + 0.12, 3600, 0.03, 0.12), t, 0.95, rv=0.25); A(Y.choir([c + 12 for c in ch[:3]], d + 0.15, 'a', 0.06, 0.2), t, 0.9, rv=0.4); A(Y.horns([r, ch[0], ch[1]], d, 1900, 0.02, 0.12), t, 0.6); [A(S.bass(r - 12, 0.23, 560), t + 0.25 * j, 0.5) for j in range(int(d / 0.25))]
    for n, t, d in ((76, 86.0, 0.72), (81, 86.75, 0.24), (84, 87.0, 0.48), (83, 87.5, 0.48), (81, 88.0, 0.72), (84, 88.75, 0.24), (89, 89.0, 0.46), (88, 89.5, 0.46), (86, 90.0, 0.44)): A(Y.horns([n - 12, n - 24], d, 3000, 0.02, 0.08, 0.95), t, 0.72, 0.1, 0.25); A(Y.strings([n, n + 12], d, 4600, 0.03, 0.08), t, 0.42, -0.1, 0.3)
    for i, t in grid(86.0, 90.4, 0.25): (i % 8 in (0, 3, 4)) and A(K, t, 0.95, rv=0.04); (i % 8 in (2, 6)) and A(Sn, t, 0.65, 0.05, 0.2); A(Y.taiko((58, 74)[i % 2], 0.4), t, 0.36, 0.3 * (-1) ** i)
    for t in (86.0, 88.0): A(Y.crash(), t, 0.55, 0.2)
    A(Y.taiko(50, 1.4), SEAL, 1.0, rv=0.45); A(Y.horns([43, 55, 62, 67], 0.5, 2300, 0.01, 0.3), SEAL, 0.7, rv=0.45)
    # ---- 7. midnight: the party for real
    for k in np.linspace(0, 1, 20): A(Y.taiko(66, 0.3), 91.75 + 1.05 * k ** 0.9, 0.10 + 0.40 * k, 0, 0.2)
    A(Y.rise(1.3, 200, 5600), 91.52, 0.42); A(Y.crash(), TWELVE, 0.7, -0.2); A(Y.strings([60, 64, 67, 72, 76, 84], 1.6, 4200, 0.01, 0.5), TWELVE, 0.8); A(Y.horns([48, 60, 64, 67], 1.0, 2800, 0.01, 0.4), TWELVE, 0.7)
    party(TWELVE, 97.1, True); A(Y.crash(), 94.86, 0.45, 0.2)
    for n, t, d in ((72, 93.36, 0.24), (76, 93.61, 0.24), (79, 93.86, 0.7), (77, 94.86, 0.24), (81, 95.11, 0.24), (79, 95.36, 0.24), (74, 95.61, 0.24), (76, 95.86, 0.9)): A(Y.horns([n - 12, n], d, 2900, 0.015, 0.06), t, 0.55, 0.15, 0.25)
    sneak(97.26, 99.3); [A(Y.pizz(n, 0.4), t, 0.55) for n, t in ((45, 99.95), (52, 100.47), (45, 100.99), (52, 101.3))]
    # ---- 8. who he was: piano, one new chord for every new thing he understands
    prog = [(101.9, 104.43, [45, 52], [57, 60, 64, 71, 72, 71, 64, 60]), (104.43, 107.2, [41, 48], [57, 60, 64, 69, 72, 69, 64, 60]), (107.2, 109.88, [38, 45], [53, 57, 60, 65, 69, 64, 60, 57]), (109.9, 112.7, [44, 52], [59, 62, 65, 68, 71, 68, 65, 62]),
            (112.7, 114.0, [41, 48], [57, 60, 64, 69, 72, 76, 72, 69]), (114.0, 115.2, [43, 50], [59, 62, 67, 71, 74, 79, 74, 71]), (115.2, 117.2, [48, 55], [60, 64, 67, 74, 76, 74, 67, 64]), (117.2, 118.4, [47, 55], [59, 62, 67, 71, 74, 71, 67, 62]), (118.4, 119.72, [45, 52], [60, 64, 69, 71, 76, 79, 83, 88])]
    for a, b, lh, rh in prog:
        [A(Y.piano(n, 2.6, 0.62), a + 0.02 * k, 0.72, -0.25, 0.3) for k, n in enumerate(lh)]
        for k in range(8): A(Y.piano(rh[k], 1.9, 0.48 + 0.12 * (k in (0, 4))), a + (b - a) * k / 8 + 0.004 * (k % 3), 0.62, 0.2, 0.32)
    for ch, t, d, g in (([57, 60, 64], 101.9, 2.6, 0.18), ([53, 60, 64], 104.4, 2.9, 0.24), ([50, 57, 65], 107.2, 2.75, 0.24), ([52, 56, 62, 65], 109.9, 2.85, 0.40), ([60, 64, 67, 74], 115.1, 2.3, 0.30), ([59, 62, 67, 74], 117.2, 1.4, 0.30), ([57, 64, 69, 71], 118.4, 1.5, 0.36)): A(Y.strings(ch, d, 1100, 0.7, 0.5), t, g, rv=0.4)
    A(Y.strings([53, 60, 64, 69, 76], 1.5, 2600, 0.10, 0.3), 112.7, 0.72, rv=0.4); A(Y.strings([55, 62, 67, 71, 79], 1.5, 2800, 0.15, 0.5), 114.0, 0.66, rv=0.4); A(Y.choir([64, 69, 72], 2.4, 'o', 0.3, 0.7), 112.7, 0.6, rv=0.5)
    for n, t in ((81, 112.75), (88, 113.15), (86, 113.55), (83, 113.95), (84, 114.35), (91, 115.0)): A(Y.box(n, 2.0, 0.6), t, 0.62, 0.25, 0.55)
    for i, t in grid(101.9, TAP, 0.5): A(Y.tick(i % 2 == 0), t, 0.055, -0.35, 0.3)
    x = m.out(2.2, 5200) + wish_music(party)
    # ---- the music stops dead on shocks and jokes, and each part gets its own loudness (dB RMS, before the -14 dB mix level)
    cut = [(0, 1), (19.18, 1), (19.22, 0), (20.5, 0), (20.55, 1), (STOP, 1), (STOP + 0.03, 0), (28.2, 0), (28.6, 1), (40.08, 1), (40.14, 0), (40.8, 0), (40.84, 1), (41.3, 1), (41.6, 0.3), (42.2, 1), (55.95, 1), (56.3, 0.12), (56.62, 1), (75.03, 1), (75.09, 0), (75.2, 1), (PUNCH, 1), (PUNCH + 0.03, 0), (81.95, 0), (82.0, 1), (99.32, 1), (99.38, 0), (99.9, 0), (99.94, 1), (101.6, 0.6), (101.88, 1), (TAP, 1), (TAP + 0.03, 0), (END, 0)]
    cut = [(late(t), v) for t, v in cut]
    tt = np.arange(N) / SR; x *= np.interp(tt, *zip(*cut)).astype(np.float32)
    parts = [(0, 4.1, -25), (4.9, 8.9, -19), (8.9, 12.4, -21), (12.4, 17.0, -21), (17.0, 21.6, -21.5), (21.6, 24.6, -18.5), (24.6, 26.8, -16), (28.6, 34.9, -25), (34.9, 41.3, -20), (41.9, 45.0, -21), (45.0, 47.9, -17), (47.9, 54.0, -19), (54.0, 56.6, -21), (56.65, 63.4, -16.5), (63.4, 72.8, -20.5), (72.8, 76.1, -21), (76.1, 78.4, -18), (78.4, 80.42, -17.5), (82.0, 84.0, -21), (84.0, 86.0, -18.5), (86.0, 91.2, -15.5), (91.2, 92.86, -20), (92.86, 97.2, -16), (97.2, 101.9, -21), (101.9, 109.9, -20.5), (109.9, 112.7, -20), (112.7, 115.2, -17.5), (115.2, 119.72, -19.5)]
    parts = sorted([(late(a), b if b <= WISH_AT + 1e-6 else late(b), w) for a, b, w in parts] + [(WISH_AT, HOLD, -17), (HOLD, WISH_AT + WISH, -18.5)])
    pts = [];
    for a, b, want in parts:
        seg = x[:, int(a * SR):int(b * SR)]; r = np.sqrt(np.mean(seg ** 2)) + 1e-9; g = db(want) / r; pts += [(a + 0.02, g), (b - 0.02, g)]
    x *= np.exp(np.interp(tt, [p[0] for p in pts], [np.log(p[1]) for p in pts])).astype(np.float32)
    return np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.28 * np.tanh((np.abs(x) - 0.7) / 0.28)), x).astype(np.float32)


def wish_music(party):
    """The wishes: the party plays on without a break, stops on the word "stop" and hangs on one warm chord (F, then C)."""
    m = Bus(False); A = m.add
    party(TWELVE, HOLD, True, A, 17); A(Y.strings([60, 64, 69], 1.05, 1700, 0.2, 0.25), 97.0, 0.34); [A(Y.crash(), t, g, 0.2) for t, g in ((98.86, 0.30), (100.86, 0.42))]
    for i, n in enumerate((72, 76, 79, 84, 88, 91, 96, 100)): A(Y.box(n, 0.8, 0.5), 100.36 + i * 0.0625, 0.5, (i % 3 - 1) * 0.5, 0.45)
    A(S.kick(), HOLD, 0.8, rv=0.1); A(Y.taiko(50, 1.3), HOLD, 0.55, rv=0.5); A(Y.crash(), HOLD, 0.28, -0.1, 0.5)
    for ch, low, t, d, a, r in (([53, 60, 65, 69, 72, 79], [41, 53, 60], HOLD, 1.25, 0.05, 0.4), ([55, 60, 64, 67, 72, 76], [36, 48, 55], HOLD + 1, 1.05, 0.22, 0.45)):
        A(Y.strings(ch, d, 3000, a, r), t, 0.9, rv=0.5); A(Y.choir(ch[2:5], d, 'a', a + 0.08, r), t, 0.75, rv=0.55); A(Y.horns(low, d, 1600, a, r), t, 0.5, rv=0.4)
    for i, n in enumerate((77, 81, 84, 89, 91, 93, 96, 101, 84, 88, 91, 96)): A(Y.box(n, 1.8, 0.55), HOLD + i * 0.125, 0.62, 0.6 * np.sin(i * 0.9), 0.55)
    return m.out(2.2, 5200)


# ================================================================ sound effects
def sfx(C, vo):
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0, rv=0.12): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    W = Y.wind(14)
    # crowd and air behind the scenes (quiet)
    M = Y.murmur(); L = M.shape[1] / SR
    def bed(x, t0, t1, g, fi=0.5, fo=0.5):
        n = int((late(t1) - late(t0)) * SR); y = np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * Y.env(n, fi, fo); P(y, t0, g, rv=0.1)
    bed(W, 0, 3.6, -21, 0.02, 0.4); bed(M, 5.6, 24.4, -29, 1.2, 0.6); bed(W, STOP + 0.1, 42.6, -20, 0.8, 0.8); bed(W, 42.0, 46.4, -19, 0.6, 0.5); bed(W, 53.8, 56.7, -22, 0.4, 0.3); bed(M, 95.8, 101.9, -27, 0.8, 0.5); bed(M, 101.9, TAP, -33, 0.6, 0.02); bed(W, TAP + 0.12, END, -21, 0.3, 0.02)
    # 1. frozen town: only his steps, one touch of confetti, then everything winds back
    P(Y.freeze(2.6), 0.0, -13, rv=0.3); steps([0.31, 0.94, 1.57, 2.13], -15, rv=0.4); P(Y.sparkle(1.0, 2600, 26), 2.34, -15, -0.3, 0.4); P(S.ding(), 2.34, -17, -0.3, 0.4); P(Y.rewind(2.45, 12, 44, 6), 3.32, -9, rv=0.2); P(Y.bigtick(), 5.76, -10, rv=0.4)
    # 2. the watch
    P(Y.rise(1.0, 600, 5000, False), 12.55, -19); P(Y.sparkle(1.3, 2000, 44), 12.6, -17, 0, 0.4); P(Y.knock(2.2), 13.55, -8); P(S.ding(), 13.57, -12, 0, 0.4); P(S.magic_sweep(1.1), 13.6, -12, 0, 0.3); P(Y.taiko(42, 1.2), 15.95, -9, 0, 0.3)
    for i, t in grid(17.02, 18.36, 0.21): P(Y.tick(i % 2 == 0)[::-1], t, -9, 0, 0.25)
    for i, t in grid(19.27, 20.2, 0.096): P(Y.jingle(3, 0.03, 40 + i), t, -14 if i % 2 else -11, 0.2)
    P(S.pop(300, 720, 0.1), 20.6, -13)
    # 3. countdown, silence, ice cream
    for i, t in enumerate(DIGITS): P(S.impact(1.0, 0.5), t, -9 + i, rv=0.2)
    P(Y.cheer(3.0, att=0.08), JUMP - 0.08, -8); [P(Y.firework(1.1, k), t, -9, p) for k, (t, p) in enumerate(((26.45, -0.6), (26.58, 0.5), (26.7, 0.0)))]
    x = b.d; i = int(STOP * SR); b.d[:, i:int(29.6 * SR)] *= 0; b.w[:, i:int(29.6 * SR)] *= 0      # the cheer is cut in the middle, like everything else
    bed(W, STOP + 0.1, 29.7, -20, 0.8, 0.1); P(Y.freeze(3.2), STOP, -2, rv=0.35)
    for t in (33.18, 33.40, 33.60, 33.80): P(S.whoosh(0.18, 500, 1500, 1.5), t, -21, -0.3)
    P(Y.knock(1.0), 34.22, -7, -0.3, 0.25); P(Y.knock(0.94), 34.55, -9, -0.3, 0.25); P(S.boing(0.7), 34.6, -19, -0.3)
    P(Y.pizz(79, 0.3), 38.55, -15, -0.5); P(Y.pizz(81, 0.3), 39.2, -15, 0.5); P(Y.chomp(), BITE, -7); P(S.ding(), 40.52, -17, 0.2, 0.3); [P(S.crunch(1), t, -20) for t in (40.72, 41.0, 41.24)]; P(Y.buzz(0.6), 41.28, -14)
    # 4. lamps die one after another, then it comes up
    for i, t in enumerate((42.2, 42.62, 43.0, 43.32, 43.6, 43.86, 44.1, 44.32)): P(Y.lamp_off(), t, -15 + 0.6 * i, 0.7 - 0.2 * i, 0.35)
    P(S.whoosh(1.7, 120, 520, 1.2), 43.0, -13, -0.4); P(S.rumble_rise(1.25), 45.02, -8, -0.3); P(Y.roar(1.4, 58), 46.2, -9, -0.15, 0.35); P(S.impact(1.6, 1.0), 46.18, -5, -0.2, 0.3); P(Y.roar(0.75, 64, 4), 47.38, -6, -0.15, 0.45)
    for i, t in grid(48.2, 53.9, 0.95): P(Y.suck(1.05), t, -15 + (1.5 if t > 50.5 else 0), 0.5 - 0.17 * i, 0.3); P(Y.sparkle(0.9, 1500, 16, 30 + i), t + 0.1, -23, 0.3, 0.4)
    P(Y.suck(1.1, False), 53.05, -13, 0, 0.3); P(Y.clunk(1.7), 55.24, -8, 0, 0.3); P(S.screech(0.7), 55.30, -14, 0, 0.4); P(S.growl(1.0), 55.62, -10, -0.2, 0.3)
    # 5. chase
    P(S.whoosh(0.4, 300, 2600), 56.95, -13); steps([57.14 + 0.256 * k for k in range(9)], -13); steps([59.45 + 0.213 * k for k in range(5)], -14, 0, 0.3)
    for t, p in ((57.62, -0.5), (58.3, 0.5), (58.95, -0.4)): P(S.whoosh(0.42, 240, 2400, 1.2), t - 0.2, -11, p)
    for t, p in ((57.95, -0.6), (58.5, 0.6), (59.05, -0.6)): P(Y.clunk(0.8, 0.9), t, -7, p, 0.2); P(S.crunch(3), t + 0.08, -13, p)
    P(Y.roar(1.1, 70, 5), 58.62, -14, 0, 0.3); P(S.whoosh(0.5, 150, 700, 1), 59.88, -13); P(Y.clunk(0.55, 1.0), 60.44, -8, 0, 0.4); P(S.impact(1.4, 1.0), 60.56, -4, 0, 0.35); P(S.crunch(4), 60.62, -10, 0, 0.3); P(Y.roar(1.3, 60, 6), 60.72, -9, 0, 0.6)
    steps([60.98 + 0.24 * k for k in range(10)], -12, 0, 0.6); P(S.whoosh(0.35, 400, 2600), 63.12, -14)
    # 6. gear room
    steps([63.44, 63.64, 63.86, 64.12], -13, 0, 0.35); P(Y.clunk(0.7), 63.42, -11, 0, 0.45)
    for i, t in grid(64.5, 75.5, 0.46): t = 0.1 + 0.46 * round((t - 0.1) / 0.46); P(Y.bigtick(i % 2 == 0), t, -9 if 64.9 <= t < 66.1 else (-15 if t < 72.6 else -18), 0.15 * (-1) ** i, 0.35)
    P(S.whoosh(0.7, 300, 1600), 67.5, -20); P(Y.box(76, 1.2, 0.7), 68.72, -13, 0, 0.5); P(Y.box(75, 1.4, 0.7), 68.9, -13, 0, 0.5)
    P(S.ding(), 71.72, -10, 0, 0.4); P(Y.sparkle(0.9, 2400, 24), 71.72, -16, 0, 0.4); P(S.whoosh(0.4, 300, 1300), 73.1, -18); P(Y.ice(1.42), 73.62, -8, 0.15, 0.3); P(Y.glass_break(0.8, 40, 5), 75.07, -13, 0.15, 0.25); P(S.rumble_rise(0.6), 75.5, -14)
    P(Y.glass_break(2.4, 240), GLASS, -1.5, 0, 0.3); P(S.impact(1.8, 1.2), GLASS, -3, 0, 0.3); P(Y.roar(2.0, 54, 9), GLASS + 0.12, -10, 0, 0.4); P(S.whoosh(1.5, 700, 130, 1), 76.7, -11); P(Y.sparkle(2.4, 3200, 40, 17), 76.6, -18, 0.2, 0.5)
    P(S.rumble_rise(0.9), 78.5, -14); P(Y.sparkle(0.8, 1700, 26, 19), 78.55, -17); P(S.whoosh(0.45, 700, 260, 1.4), 79.7, -13); P(S.whoosh(0.42, 260, 4200, 1.3), 80.02, -8); P(Y.roar(0.8, 78, 7), 79.62, -10, 0.2, 0.3)
    P(S.impact(1.5, 1.2), PUNCH, -1.5, 0, 0.35); P(Y.knock(1.9), PUNCH, -5); P(Y.clunk(1.0, 1.0), PUNCH, -4, 0, 0.35); P(S.ding(), PUNCH + 0.04, -15, 0, 0.6)
    for t, g in ((81.2, -9), (81.5, -7.5), (81.78, -6)): P(Y.clunk(1.25), t, g, 0, 0.35)
    k, t = 0, 82.0
    while t < 90.35: P(Y.bigtick(k % 2 == 0), t, -17, 0.3 * (-1) ** k, 0.25); t += 0.42 - 0.31 * min(1, (t - 82) / 3.4); k += 1
    P(S.rumble_rise(2.6), 82.0, -15); P(S.magic_sweep(1.6), 85.2, -8, 0, 0.4); P(Y.rewind(2.6, 14, 38, 26, 15), 85.3, -15, 0, 0.3)
    r = Y.glass_break(3.4, 260, 23)[::-1]; P(r, SEAL - 3.4, -7, 0, 0.3); P(Y.roar(1.9, 74, 12)[::-1], 88.1, -10, 0, 0.45); [P(Y.suck(1.0), t, g, p, 0.3) for t, g, p in ((88.3, -12, -0.3), (89.15, -5, 0.2))]; P(S.pop(700, 160, 0.16), 90.16, -7, 0, 0.5); P(S.impact(1.4, 0.8), SEAL, -4, 0, 0.45); P(Y.knock(2.6), SEAL, -8, 0, 0.5)
    # 7. midnight
    for i, t in enumerate((91.62, 92.04, 92.45)): P(Y.bigtick(i % 2 == 0), t, -5, 0, 0.4)
    P(Y.tower_bell(130.8, 6), TWELVE, -4, 0, 0.35); P(Y.tower_bell(130.8, 5), 95.92, -9, 0, 0.35); P(Y.tower_bell(130.8, 5), 98.4, -17, 0, 0.35); P(S.whoosh(1.1, 200, 3200, 1.2), 93.05, -10); P(Y.cheer(3.8), 93.3, -7, 0, 0.15); P(Y.cheer(3.0, 26, 18), 95.3, -10, 0, 0.15)
    for k, (t, p, g) in enumerate(((93.6, -0.7, -10), (94.0, 0.6, -12), (94.62, -0.3, -11), (95.2, 0.7, -10), (95.75, -0.6, -12), (96.3, 0.3, -10), (96.85, -0.5, -13), (97.6, 0.6, -19), (98.6, -0.5, -20), (99.9, 0.4, -21), (101.0, -0.4, -22))): P(Y.firework(1.0, 50 + k, k % 3 == 0), t, g, p, 0.25)
    steps([94.0, 94.26], -16); [P(st[1], t, -11) for t in (95.33, 96.16, 97.01)]
    P(Y.pizz(76, 0.35), 97.66, -12); P(Y.pizz(83, 0.35), 97.80, -12); P(Y.reed(64, 0.22, 0.8), 98.5, -13); P(Y.reed(71, 0.30, 0.8), 98.72, -13)
    P(Y.whistle([(79, 0, 0.16), (81, 0.18, 0.16), (83, 0.36, 0.32), (79, 0.72, 0.16), (76, 0.90, 0.36)]), 99.46, -20, -0.35, 0.3); P(Y.whistle([(79, 0, 0.14), (76, 0.16, 0.14), (72, 0.32, 0.4)]), 101.22, -17, -0.6, 0.3); P(S.slip(), 101.3, -24, -0.6)
    # 8. the lamp post, the necklace, the old man, the freeze
    steps([101.95 + 0.27 * k for k in range(6)], -15); P(Y.jingle(12, 0.35), 107.72, -11, 0.1, 0.3); P(Y.jingle(8, 0.3, 44), 108.75, -14, 0, 0.3); P(Y.taiko(46, 1.2), 109.91, -11, 0, 0.35); P(Y.sparkle(1.2, 1500, 30, 27), 109.93, -19, 0, 0.5)
    P(S.whoosh(0.5, 300, 900, 1.2), 112.72, -16); P(S.magic_sweep(1.1), 113.6, -14, 0, 0.4); P(Y.sparkle(1.5, 1700, 60, 28), VANISH, -11, 0, 0.5); P(S.whoosh(0.6, 2600, 500, 1.3), VANISH - 0.05, -14, 0, 0.4)
    P(S.pop(), 118.22, -13); P(S.pop(620, 1300), 118.42, -14); P(Y.freeze(3.0), TAP, -2, rv=0.35)
    y = b.out(2.0, 5600) + wish_sfx()
    # give way to the voice (line by line, until it stands 13 dB above the effects in the speech band), except for the biggest hits
    t = np.arange(N) / SR; g = np.zeros(N, np.float32); sv, sy = speech(vo), speech(y.mean(0))
    for c in C:
        i, j = int(c['t'] * SR), int((c['t'] + c['d']) * SR); near = level(sv[i:j]) - (level(sy[i:j]) - 5); cut = -np.clip(max(5.5, 13 - near), 5.5, 16)
        g = np.minimum(g, cut * np.clip(np.minimum((t - c['t'] + 0.08) / 0.12, (c['t'] + c['d'] + 0.15 - t) / 0.25), 0, 1)).astype(np.float32)
    big = np.zeros(N, np.float32)
    for h, d in ((DIGITS[0], 0.25), (DIGITS[1], 0.25), (DIGITS[2], 0.25), (STOP, 1.2), (REVEAL - 0.1, 0.12), (60.5, 0.4), (GLASS, 0.3), (PUNCH, 1.2), (TWELVE, 0.25), (SEAL, 0.5), (late(TAP), 0.9)): big = np.maximum(big, np.clip(np.minimum((t - h + 0.03) / 0.03, (h + d - t) / 0.4), 0, 1))
    y *= db(g * (1 - big))
    return np.where(np.abs(y) > 0.75, np.sign(y) * (0.75 + 0.23 * np.tanh((np.abs(y) - 0.75) / 0.23)), y).astype(np.float32)


def wish_sfx():
    """The wishes: palms together, a flex with a glint, a river and a rain of gold coins, a jump that hangs in the air."""
    b = Bus(False); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]

    def held(x, t):                                       # everything that belongs to the running world stops at HOLD
        n = int((HOLD - t) * SR)
        return x if x.shape[-1] <= n else x[..., :n] * np.clip((n - np.arange(n)) / (0.05 * SR), 0, 1).astype(np.float32)
    P(S.whoosh(0.2, 300, 900, 1.2), 97.24, -22); P(Y.box(84, 1.5, 0.6), 97.46, -17, -0.1, 0.5); P(Y.box(91, 1.6, 0.5), 97.56, -18, 0.1, 0.5)
    P(S.whoosh(0.34, 300, 2200, 1.2), 98.24, -16); P(Y.taiko(70, 0.5), 98.5, -9); P(S.pop(420, 980, 0.1), 98.5, -15); P(S.ding(), 98.54, -13, 0.5, 0.4); P(Y.sparkle(0.6, 2600, 16, 41), 98.54, -18, 0.5, 0.4)
    P(held(Y.coins(4.2, 26, 1.0, 71), 99.2), 99.2, -13, 0, 0.25); P(held(Y.coins(2.9, 44, 0.35, 72), 100.5), 100.5, -11, 0, 0.2); P(Y.coins(1.0, 22, 0.2, 73), 104.86, -16, 0, 0.2)
    P(S.whoosh(0.9, 400, 2600, 1.2), 99.95, -15, 0.3); P(Y.sparkle(0.9, 2000, 34, 42), 100.72, -15, 0, 0.4); P(S.ding(), 100.72, -15, 0, 0.4)
    for t, g, p in ((101.30, -12, 0), (102.60, -11, 0), (102.65, -15, -0.4), (102.71, -15, 0.4)): P(st[1], t, g, p)
    for t, d, n, k, g in ((100.55, 2.6, 26, 61, -11), (102.55, 2.4, 30, 62, -9)): P(held(Y.cheer(d, n, k), t), t, g, 0, 0.15)
    P(Y.cheer(2.4, 26, 63, 0.10), 104.8, -14, 0, 0.15)
    for k, (t, p, g) in enumerate(((97.5, 0.6, -14), (98.15, -0.5, -15), (98.85, 0.4, -14), (99.5, -0.6, -14), (100.15, 0.5, -13), (100.75, -0.3, -11), (101.35, 0.7, -13), (101.9, -0.6, -13), (102.45, 0.4, -12), (102.95, -0.4, -11), (103.12, 0.5, -11), (104.92, -0.4, -14))): P(held(Y.firework(1.0, 80 + k), t) if t < HOLD else Y.firework(1.0, 80 + k), t, g, p, 0.25)
    for t in (98.96, 102.0): P(Y.tower_bell(130.8, 5), t, -13, 0, 0.35)
    P(S.magic_sweep(1.1), HOLD - 0.06, -13, 0, 0.45); P(Y.sparkle(1.4, 2300, 44, 43), HOLD, -14, 0, 0.5); P(S.whoosh(0.42, 500, 2600, 1.2), FREE - 0.1, -14, 0, 0.2)
    return b.out(2.0, 5600)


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
