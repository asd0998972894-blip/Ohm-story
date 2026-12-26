"""The day Ohm's shadow ran away: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-26_shadow_ran_away/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, x1.12, pauses tightened) + engine/episodes/shadow_ran_away/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
All times are seconds on the final timeline and mirror the scene files s1.js ... s8.js; change them together.
The tune of the story: Ohm plays four notes, and his shadow answers with the same four a moment later. When the shadow is gone the answer
is missing. In the end there are two answers: his own shadow, and a tiny one that is always late.
"""
import json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(ROOT / 'episodes/2026-12-24_gravity_gone/audio'))
import extra_synth as X  # noqa: E402  (instruments of an earlier episode)
from extra_synth import Y, S, SR, env  # noqa: E402

db = Y.db
TOTAL = 110.4
N = int(round(TOTAL * SR))
STOP, EYES, RUN, CLICK, HORNS, PEEL, EAT, HUG, PULL, LIGHT, BOOM, NAME, OPEN, BACK = 1.98, 3.62, 5.06, 27.08, 35.09, 36.95, 38.45, 66.36, 69.0, 69.55, 71.97, 89.08, 90.72, 91.85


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
    js = ROOT / 'engine/episodes/shadow_ran_away/vo_cues.js'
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
TUNE = [[76, 81, 83, 84], [84, 83, 79, 81], [79, 84, 86, 88], [88, 86, 83, 79]]                        # one call per bar; the answer is the same notes, half a bar later
CH = [(45, [57, 60, 64, 69]), (41, [57, 60, 65, 69]), (48, [55, 60, 64, 67]), (43, [55, 59, 62, 67])]     # Am F C G


def music():
    m = Bus(); A = m.add; K, H, Sn = S.kick(), S.hat(), S.snare()
    def run(notes, t0, step, inst=X.harp, g=0.6, dur=1.4, rv=0.4, spread=0.5): [A(inst(n, dur), t0 + i * step, g, spread * np.sin(1.3 * i), rv) for i, n in enumerate(notes)]
    def call(t0, bt, bar, inst, g=0.6, up=0, pan=0.15, rv=0.35, long=1.4, notes=4):
        for i, n in enumerate(TUNE[bar % 4][:notes]): A(inst(n + up, bt * (0.5 if i < 3 else long)), t0 + i * bt / 2, g, pan, rv)
    def walk(t0, bars, bt, first=0, lead=X.flute, answer=Y.reed, g=1.0, third=False, beats=99):          # friendly walking tune: call, answer
        for b in range(bars):
            t = t0 + 4 * b * bt; r, ch = CH[(first + b) % 4]
            for i in range(4):
                if 4 * b + i >= beats: return
                tt = t + i * bt; A(Y.pizz(r if i % 2 == 0 else r + 7 if r < 45 else r - 5, 0.45, 0.9), tt, 0.85 * g, -0.1, 0.15); [A(Y.pizz(n, 0.28, 0.6), tt + bt / 2, 0.30 * g, p, 0.2) for n, p in zip(ch[1:], (-0.4, 0, 0.4))]; A(Y.shaker(), tt + bt / 2, 0.26 * g, 0.35)
            A(Y.strings(ch[:3], 4 * bt * 1.02, 1300, 0.12, 0.2), t, 0.20 * g, rv=0.3); call(t, bt, first + b, lead, 0.62 * g); call(t, bt, first + b, lambda n, d: Y.box(n, d + 0.4, 0.5), 0.26 * g, 12, -0.2, 0.4, 1.2)
            if answer: call(t + 2 * bt, bt, first + b, answer, 0.55 * g, -12, -0.45, 0.25, 0.9)
            if third: call(t + 2.75 * bt, bt, first + b, lambda n, d: Y.xylo(n, 0.3), 0.30 * g, 12, 0.6, 0.3, 0.6)
    def gallop(t0, t1, beat, bars, vel=1.0, drums=True):
        pat = [0, 0, 3, 0, 7, 0, 3, 0, 8, 0, 7, 0, 3, 0, 2, 0]; q = beat / 4
        for i, t in grid(t0, t1, q):
            s = i % 16; r, third = bars[(i // 16) % len(bars)]; p = pat[s]; p = third if p == 3 else p
            A(Y.spicc(r + p, 0.13, 0.95 if s % 4 == 0 else 0.6, 3000), t, 0.85 * vel, -0.35, 0.12); A(Y.spicc(r + p + 12, 0.12, 0.6, 3600), t, 0.38 * vel, 0.4, 0.15)
            if not drums: continue
            if s in (0, 3, 6, 8, 11, 14): A(K, t, 0.85 * vel, rv=0.03)
            if s in (4, 12): A(Sn, t, 0.60 * vel, 0.05, 0.18); A(Y.taiko(72, 0.4), t, 0.45 * vel)
            if s % 2 == 0: A(S.bass(r - 24 + (12 if s in (6, 14) else 0), 0.15, 700), t, 0.55 * vel, 0, 0.03); A(H, t, 0.26 * vel, 0.4)
    def lead(t0, bt, bars, g=1.0, answer=True):                                                          # the tune, big: horns call, strings answer
        for b in bars:
            t = t0 + 4 * (b - bars[0]) * bt
            for i, n in enumerate(TUNE[b % 4]): d = bt * (0.5 if i < 3 else 0.55); A(Y.horns([n - 12, n - 24], d, 2700, 0.02, 0.08), t + i * bt / 2, 0.72 * g, 0.1, 0.25); A(Y.strings([n], d, 4200, 0.02, 0.08), t + i * bt / 2, 0.36 * g, -0.1, 0.3); answer and A(Y.strings([n - 12, n], d, 3600, 0.02, 0.08), t + 2 * bt + i * bt / 2, 0.5 * g, -0.4, 0.3)
    def keys(t0, t1, lh, arp, mel, g=1.0):
        [A(Y.piano(n, 2.6, 0.60), t0 + 0.018 * k, 0.72 * g, -0.25, 0.3) for k, n in enumerate(lh)]
        for k, n in enumerate(arp): A(Y.piano(n, 1.7, 0.42), t0 + (t1 - t0) * k / len(arp) + 0.004 * (k % 3), 0.55 * g, 0.15, 0.32)
        for t, n in mel: A(Y.piano(n, 2.4, 0.74), t, 0.74 * g, 0.2, 0.35)
    def snares(t0, t1, n, a=0.10, b=0.45): [A(Sn, t0 + (t1 - t0) * k, a + (b - a) * k, 0, 0.15) for k in np.linspace(0, 1, n) ** 0.85]
    # ---- 1. he waves, the tune calls... and nobody answers
    bt = 0.40; walk(0.02, 2, bt, 0, answer=None, beats=5)
    A(Y.strings([57, 58, 64, 65], 1.45, 2300, 0.05, 0.10, trem=9), STOP + 0.10, 0.55, rv=0.35); A(Y.pizz(45, 0.4, 0.95), STOP + 0.10, 0.9)
    A(Y.glass([81, 82, 88], 1.35, 0.05, 0.3, 0.5), EYES, 0.95, rv=0.5); A(Y.drone(33, 1.3, 0.2, 0.15), EYES, 0.8); A(Y.pizz(57, 0.35, 0.9), 4.05, 0.7); A(Y.pizz(56, 0.35, 0.9), 4.35, 0.7); A(Y.rise(0.55, 240, 3000), 4.5, 0.25)
    b1 = 0.36; gallop(RUN, 7.55, b1, [(45, 3), (41, 4)], 0.75, False)
    for i, t in grid(RUN, 7.55, b1 / 2): A(Y.tick(i % 2 == 0), t, 0.10, 0.4, 0.2); (i % 4 == 2) and A(Y.snap(), t, 0.25, 0.4, 0.2); (i % 4 == 0) and A(X.tuba((33, 40, 33, 36)[i // 4 % 4], 0.16), t, 0.62, 0, 0.08)
    for q, n in ((0, 76), (.5, 81), (1, 83), (1.5, 84), (2.5, 83), (3, 81), (3.5, 83), (4, 84), (4.5, 88), (5, 86), (5.5, 84), (6, 83)): A(Y.xylo(n), RUN + q * b1, 0.42, 0.3, 0.2); A(Y.reed(n - 12, 0.16, 0.7), RUN + q * b1, 0.40, -0.3, 0.2)
    A(X.tuba(33, 0.4), 7.58, 0.95, 0, 0.1); A(Y.pizz(45, 0.4), 7.58, 0.7)
    # ---- 2. "who are you?"
    walk(8.12, 1, 0.46, 2, answer=None, g=0.8, beats=3)
    A(Y.glass([76, 83, 84], 2.0, 0.4, 0.3, 0.4), 9.5, 0.8, rv=0.5); A(Y.piano(69, 2.4, 0.5), 9.55, 0.7, 0.1, 0.45); A(Y.piano(71, 2.0, 0.5), 10.1, 0.65, 0.1, 0.45)
    A(Y.strings([45, 52, 59, 60], 3.6, 850, 0.5, 0.4), 11.6, 0.65, rv=0.4); run([88, 84, 83, 76, 72, 71, 64], 11.95, 0.19, g=0.5); A(Y.glass([83, 88], 2.4, 0.6, 0.6, 0.35), 12.3, 0.8, rv=0.5)
    A(Y.strings([41, 48, 56, 59], 2.1, 900, 0.4, 0.2, trem=6), 13.4, 0.65, rv=0.3); run([84, 80, 77, 71, 68, 65], 14.55, 0.13, g=0.45)
    for i, t in grid(15.5, 18.75, 0.27): A(Y.tick(i % 2 == 0), t, 0.24, -0.3 if i % 2 else 0.3, 0.3); A(Y.spicc((45, 45, 46, 45, 48, 45, 50, 48)[i % 8], 0.18, 0.9 if i % 4 == 0 else 0.6, 1900), t, 0.75 + 0.02 * i, -0.2, 0.15)
    A(Y.strings([57, 60, 63, 66], 3.2, 2100, 2.4, 0.08, trem=9), 15.5, 0.75, rv=0.3); A(Y.horns([33, 45, 52], 1.35, 1000, 0.05, 0.5), 17.3, 0.6, rv=0.35); A(Y.taiko(44, 1.3), 17.3, 0.8, rv=0.35)
    keys(18.82, 20.1, [41, 48], [57, 60, 64, 65], [(18.85, 76), (19.2, 81), (19.55, 83), (19.95, 84)]); keys(20.1, 21.1, [40, 47], [56, 59, 64], [(20.4, 83)], 0.95); A(Y.strings([53, 57, 60, 64], 2.2, 1000, 0.6, 0.4), 18.8, 0.30, rv=0.4)
    # ---- 3. the chase (A minor, 160 beats a minute), then the torch
    b3 = 0.375; A(Y.crash(), 21.12, 0.45, 0.2); gallop(21.12, 25.3, b3, [(45, 3), (41, 4), (48, 4)]); lead(21.12, b3, [0, 1])
    A(Y.horns([79 - 12, 79 - 24], 0.5, 2700, 0.02, 0.1), 21.12 + 8 * b3, 0.7, 0.1, 0.25); [A(Y.xylo(n), 24.24 + 0.09 * i, 0.4, 0.3) for i, n in enumerate((88, 86, 84, 83, 81, 79, 76, 74, 72))]
    for i, (n, t) in enumerate(((45, 25.45), (48, 25.75), (47, 26.05), (44, 26.35))): A(Y.pizz(n, 0.4, 0.9), t, 0.85, 0, 0.18); A(X.tuba(n - 12, 0.2), t, 0.55, 0, 0.1)
    for i, t in grid(27.3, 29.1, 0.30): A(Y.pizz((48, 55, 52, 55, 48, 47)[i % 6], 0.35, 0.9), t, 0.8); (i % 2 == 0) and A(Y.horns([(72, 76, 79)[i // 2 % 3] - 12], 0.24, 2200, 0.02, 0.06), t, 0.38, 0.1, 0.25); A(Y.shaker(), t + 0.15, 0.2, 0.3)
    A(Y.strings([45, 52, 57, 58, 63], 4.05, 2200, 3.4, 0.05, trem=10), 29.15, 1.0, rv=0.3); A(Y.drone(33, 4.0, 2.5, 0.05), 29.15, 0.9); A(Y.choir([57, 58, 64], 4.0, 'o', 3.2, 0.05), 29.15, 0.6, rv=0.4)
    for k in np.linspace(0, 1, 16) ** 0.8: A(Y.taiko(52, 0.6), 29.3 + 3.7 * k, 0.18 + 0.6 * k, 0, 0.25)
    A(Y.rise(1.7, 140, 5000), 31.45, 0.5, rv=0.2)
    # ---- 4. wait. It has horns
    A(Y.drone(29, 1.7, 0.4, 0.1), 33.45, 0.8); A(Y.strings([76, 77], 1.6, 4200, 0.8, 0.03, trem=12), 33.45, 0.30, rv=0.4)
    A(Y.braam(2.6, 33), HORNS, 1.0, 0, 0.3); A(Y.taiko(40, 1.5), HORNS, 1.0, rv=0.35); A(Y.choir([57, 60, 63], 2.0, 'a', 0.05, 0.6), HORNS, 0.6, rv=0.45)
    def march(t0, t1, st, g=1.0):                                                                        # the horned one walks
        for i, t in grid(t0, t1, st):
            r = (33, 33, 34, 33, 36, 33, 34, 32)[i % 8]; A(Y.horns([r, r + 7, r + 12], st * 0.62, 1300, 0.02, 0.1), t, 0.85 * g, 0, 0.25); A(Y.taiko(46, 0.9), t, 0.85 * g, 0, 0.3); A(Y.spicc(r + 24, 0.16, 0.8, 1800), t + st / 2, 0.6 * g, -0.3, 0.2); A(Y.spicc(r + 25, 0.16, 0.7, 1800), t + st * 0.75, 0.45 * g, 0.3, 0.2)
    march(37.64, 39.95, 0.44); A(Y.choir([57, 58, 64], 2.3, 'o', 0.4, 0.2), 37.64, 0.6, rv=0.45)
    # and this is his own shadow. It answers the tune at last
    A(Y.strings([53, 60, 65, 69, 72], 1.4, 2600, 0.03, 0.5), 41.0, 0.95, rv=0.4); A(Y.horns([41, 53, 60], 1.2, 2200, 0.02, 0.4), 41.0, 0.6, rv=0.35); A(Y.taiko(44, 1.3), 41.0, 0.8, rv=0.35); A(Y.strings([45, 52], 1.0, 900, 0.3, 0.1, trem=7), 40.0, 0.7, rv=0.3); A(Y.crash(), 41.0, 0.35)
    keys(42.35, 43.6, [41, 48], [57, 60, 65, 69], [(42.35, 76), (42.65, 81), (42.95, 83), (43.25, 84)]); A(Y.strings([57, 60, 65, 69], 1.4, 1500, 0.3, 0.2), 42.35, 0.45, rv=0.4)
    for i, n in enumerate(TUNE[0]): A(Y.strings([n - 12, n], 0.32 if i < 3 else 0.7, 3200, 0.03, 0.12), 43.6 + 0.3 * i, 0.55, -0.3, 0.35); A(Y.horns([n - 24], 0.32 if i < 3 else 0.7, 2000, 0.03, 0.1), 43.6 + 0.3 * i, 0.4, 0.3, 0.3)
    keys(43.6, 44.9, [48, 55], [60, 64, 67, 72], []); keys(44.9, 46.0, [43, 50], [59, 62, 67], [(44.9, 83), (45.42, 79)]); A(Y.strings([55, 59, 62, 67], 1.25, 1700, 0.2, 0.35), 44.85, 0.55, rv=0.4); A(Y.choir([67, 71, 74], 1.2, 'o', 0.3, 0.4), 44.85, 0.4, rv=0.5)
    # ---- 5. a town without shadows
    A(Y.strings([45, 52, 57, 60], 3.4, 850, 0.7, 0.4), 46.05, 0.6, rv=0.4); [A(Y.box(n, 1.8, 0.55), 46.3 + 0.62 * i, 0.7, 0.15, 0.5) for i, n in enumerate((76, 81, 83, 84))]; A(Y.glass([76, 77], 1.8, 0.6, 0.4, 0.3), 47.5, 0.7, rv=0.5)
    A(Y.strings([41, 48, 53, 60, 64], 1.8, 1500, 0.5, 0.2), 49.35, 0.7, rv=0.4); A(Y.choir([64, 69, 72], 1.75, 'o', 0.5, 0.2), 49.35, 0.55, rv=0.5); [A(Y.tick(i % 2 == 0), t, 0.22, 0.3 * (-1) ** i, 0.3) for i, t in grid(49.5, 51.05, 0.26)]
    b5 = 0.36; A(Y.crash(), 51.12, 0.45, -0.2); gallop(51.12, 54.4, b5, [(45, 3), (41, 4), (43, 4)]); lead(51.12, b5, [0, 1]); A(Y.strings([55, 59, 62, 67, 74], 0.75, 3600, 0.02, 0.3), 51.12 + 8 * b5, 0.7, rv=0.35)
    A(Y.pizz(64, 0.35, 0.9), 54.58, 0.7); A(Y.pizz(65, 0.35, 0.9), 54.78, 0.7); run([72, 76, 79, 84, 88], 54.95, 0.06, Y.box, 0.6, 1.2, 0.45); A(Y.glass([84, 88], 0.6, 0.05, 0.3, 0.5), 55.0, 0.7, rv=0.5)
    A(Y.strings([45, 52, 57], 1.6, 900, 0.3, 0.2), 55.38, 0.45, rv=0.35); [A(X.harp(n, 1.4, 0.8), 55.4 + 0.26 * i, 0.7, 0.2, 0.4) for i, n in enumerate((57, 64, 69, 72, 76, 72))]
    lamps = [60, 64, 67, 69, 72, 76, 79, 81, 84, 88, 91, 93]; [A(X.harp(n, 1.6, 0.8), 57.0 + (0 if i == 0 else i * 0.105 + 0.1), 0.7, 0.6 * (-1) ** i, 0.4) for i, n in enumerate(lamps)]; A(Y.strings([48, 55, 60, 64, 67], 2.7, 2300, 1.4, 0.4), 57.0, 0.75, rv=0.4); A(Y.choir([67, 72, 76, 79], 1.9, 'o', 0.7, 0.5), 57.9, 0.6, rv=0.5); A(Y.box(96, 2.0, 0.5), 58.6, 0.5, 0.3, 0.6)
    keys(59.86, 61.2, [45, 52], [57, 60, 64, 69], [(59.9, 84), (60.35, 83), (60.8, 79)]); keys(61.2, 62.1, [41, 48], [56, 60, 65], [(61.2, 77)]); keys(62.1, 63.6, [40, 47], [56, 59, 64], [(62.15, 76), (62.8, 74), (63.3, 71)], 0.9); A(Y.strings([57, 60, 64], 1.5, 900, 0.5, 0.4), 59.86, 0.3, rv=0.4); A(Y.strings([56, 60, 65], 1.0, 900, 0.3, 0.3), 61.2, 0.3, rv=0.4); A(Y.strings([52, 56, 59, 64], 1.6, 900, 0.4, 0.4), 62.1, 0.32, rv=0.4)
    # ---- 6. a nod... and it runs
    [A(Y.piano(n, 2.2, 0.66), 63.95 + 0.26 * i, 0.74, 0.2, 0.4) for i, n in enumerate((76, 81, 83, 84))]; A(Y.strings([53, 57, 60, 65], 1.6, 1200, 0.4, 0.2), 63.9, 0.4, rv=0.4); A(Y.rise(0.7, 200, 4500), 64.95, 0.35)
    b6 = 0.355; A(Y.crash(), 65.62, 0.5, 0.2); gallop(65.62, 67.95, b6, [(45, 3), (41, 4)]); lead(65.62, b6, [0, 1])
    A(Y.strings([50, 57, 62, 65, 69], 1.05, 2600, 0.6, 0.03, trem=11), 67.98, 0.85, rv=0.3); A(Y.rise(1.0, 180, 6000), 68.0, 0.5, rv=0.15); snares(68.05, 68.95, 16)
    A(Y.strings([36, 48, 55, 60, 64, 67, 72, 76, 84], 2.35, 4400, 0.01, 0.2), LIGHT, 1.0, rv=0.35); A(Y.choir([60, 67, 72, 76, 84], 2.35, 'a', 0.02, 0.2), LIGHT, 1.0, rv=0.45); A(Y.horns([36, 48, 55, 60, 64], 2.0, 2600, 0.015, 0.4), LIGHT, 0.85, rv=0.3); A(Y.crash(), LIGHT, 0.65, 0.15); A(K, LIGHT, 1.0, rv=0.05); A(Y.taiko(42, 1.4), LIGHT, 1.0, rv=0.35)
    for i, n in enumerate(TUNE[2]): A(Y.horns([n - 12], 0.3 if i < 3 else 0.8, 3000, 0.02, 0.1), 70.15 + 0.29 * i, 0.7, 0.1, 0.3); A(Y.strings([n, n + 12], 0.3 if i < 3 else 0.8, 4400, 0.02, 0.1), 70.15 + 0.29 * i, 0.45, -0.1, 0.35)
    snares(71.15, 71.92, 14, 0.1, 0.5); A(Y.rise(0.95, 260, 7000), 71.0, 0.45)
    A(Y.strings([41, 53, 60, 65, 69, 72, 77], 0.85, 4300, 0.01, 0.4), BOOM, 1.0, rv=0.4); A(Y.choir([65, 72, 77, 81], 0.85, 'a', 0.02, 0.4), BOOM, 0.95, rv=0.5); A(Y.crash(), BOOM, 0.7, -0.1); A(Y.taiko(40, 1.5), BOOM, 1.0, rv=0.35)
    w = 0.245                                                                                           # the shadows fly home: harp waves going up, one more for every shadow
    for j, (r, ch) in enumerate(((41, [65, 69, 72, 77]), (43, [67, 71, 74, 79]), (45, [69, 72, 76, 81]))):
        t = 72.8 + j * 4 * w; A(Y.strings([r, r + 12] + ch, 4 * w * 1.05, 2900 + 500 * j, 0.06, 0.12), t, 0.75, rv=0.35); A(Y.choir(ch[1:], 4 * w * 1.05, 'a', 0.1, 0.15), t, 0.5, rv=0.45); run(ch + [n + 12 for n in ch], t, w / 2, g=0.5, dur=0.9); A(K, t, 0.8, rv=0.04); A(K, t + 2 * w, 0.6, rv=0.04); A(Sn, t + w * 2, 0.35, 0, 0.2)
        A(X.flute((84, 86, 88)[j], 4 * w * 0.95), t, 0.55, 0.15, 0.4)
    # everyone... except him
    A(Y.piano(45, 3.4, 0.55), 75.78, 0.85, -0.1, 0.45); A(Y.piano(57, 3.0, 0.4), 75.8, 0.6, 0.1, 0.45); A(Y.piano(64, 3.0, 0.4), 76.4, 0.55, 0.1, 0.45)
    # ---- 7. he goes, and the tune has no answer
    for i, n in enumerate((76, 81, 83, 84)): A(Y.piano(n, 2.6, 0.62), 77.05 + 0.42 * i, 0.74, 0.15, 0.45)
    A(Y.piano(41, 3.0, 0.45), 77.05, 0.6, -0.2, 0.4); A(Y.strings([53, 57, 60], 3.4, 800, 1.2, 0.8), 77.1, 0.24, rv=0.45)
    for i, n in enumerate((84, 83, 79)): A(Y.piano(n, 2.8, 0.55 - 0.06 * i), 78.95 + 0.5 * i, 0.7, 0.15, 0.5)
    A(Y.piano(43, 3.0, 0.4), 78.95, 0.5, -0.2, 0.4)
    [A(Y.box(n, 2.0, 0.55), 80.75 + 0.5 * i, 0.75, 0.15, 0.5) for i, n in enumerate((79, 84, 86, 88))]; A(Y.strings([48, 55, 60], 2.6, 850, 0.8, 0.5), 80.75, 0.26, rv=0.4)
    [A(Y.box(n, 2.0, 0.5), t, 0.7, 0.15, 0.5) for n, t in ((88, 83.2), (86, 83.7), (83, 84.2))]; A(Y.strings([43, 50, 59], 1.8, 800, 0.5, 0.4), 83.1, 0.26, rv=0.4)
    for i, t in grid(85.0, 87.45, 0.205): A(X.harp((57, 64, 69, 72, 53, 60, 65, 69, 55, 62, 67, 71)[i % 12], 1.0, 0.55 + 0.03 * i), t, 0.62, 0.25 * (-1) ** i, 0.35)      # she does not know why her hand does this
    A(Y.strings([57, 60, 64, 69], 2.6, 1700, 2.0, 0.25), 84.95, 0.6, rv=0.4); A(Y.choir([69, 72, 76], 1.5, 'o', 1.0, 0.3), 86.1, 0.4, rv=0.5)
    A(Y.glass([88], 1.4, 0.7, 0.5, 0.22), 87.75, 0.7, rv=0.5)
    A(Y.piano(64, 2.6, 0.45), 89.85, 0.6, 0, 0.5); A(Y.drone(41, 1.9, 1.2, 0.1), 89.9, 0.5)
    A(Y.strings([53, 60, 65, 69, 72], 1.2, 2500, 1.1, 0.03, trem=7), OPEN, 0.8, rv=0.35); A(Y.choir([65, 69, 72, 77], 1.2, 'o', 1.0, 0.05), OPEN, 0.7, rv=0.5); run([72, 77, 81, 84, 89, 93, 96], OPEN + 0.3, 0.115, g=0.55)
    A(Y.strings([36, 48, 55, 60, 64, 67, 72], 2.6, 3300, 0.02, 0.8), BACK, 0.95, rv=0.4); A(Y.choir([60, 64, 67, 72, 76], 2.6, 'a', 0.05, 0.8), BACK, 0.85, rv=0.5); A(Y.horns([36, 48, 55, 60], 2.0, 1900, 0.02, 0.7), BACK, 0.5, rv=0.3); A(Y.taiko(46, 1.3), BACK, 0.7, rv=0.35)
    for i, n in enumerate(TUNE[2]): t = BACK + 0.15 + 0.30 * i; A(Y.strings([n - 12, n], 0.32 if i < 3 else 1.0, 3800, 0.03, 0.2), t, 0.60, -0.2, 0.35); A(X.harp(n, 1.6, 0.8), t, 0.6, 0.2, 0.35); A(X.harp(n - 12, 1.6, 0.8), t, 0.55, -0.3, 0.35)      # call and answer together
    [A(Y.piano(n, 2.2, 0.6), 93.35 + 0.25 * i, 0.6, 0.15, 0.4) for i, n in enumerate((84, 83, 79, 84))]
    # ---- 8. one is left over
    for n, t in ((57, 94.65), (56, 94.95), (57, 95.25), (52, 95.55), (53, 95.85), (52, 96.12)): A(Y.pizz(n, 0.35, 0.85), t, 0.8, 0, 0.18); A(Y.pizz(n - 12, 0.35, 0.8), t, 0.5)
    A(Y.reed(64, 0.24, 0.8), 96.45, 0.5, 0.1, 0.2); A(Y.reed(63, 0.30, 0.8), 96.72, 0.5, 0.1, 0.2)
    for i, n in enumerate((76, 81, 83, 84)): A(Y.box(n - 12, 1.8, 0.6), 97.6 + 0.4 * i, 0.8, 0.1, 0.5)
    for i, n in enumerate((84, 83, 79, 81)): A(Y.box(n - 12, 1.8, 0.55), 99.2 + 0.36 * i, 0.75, 0.1, 0.5)
    A(Y.strings([45, 52, 60], 1.6, 800, 0.5, 0.3), 97.55, 0.35, rv=0.4); A(Y.strings([41, 48, 57], 1.5, 800, 0.4, 0.4), 99.15, 0.35, rv=0.4)
    keys(100.66, 101.9, [48, 55], [60, 64, 67, 72], [(100.7, 79), (101.0, 84), (101.3, 86), (101.6, 88)]); [A(Y.xylo(n), 102.05 + 0.11 * i, 0.36, 0.4, 0.3) for i, n in enumerate((79, 84, 86, 88, 91))]; keys(101.9, 103.05, [43, 50], [59, 62, 67, 71], [(102.0, 83)]); A(Y.strings([55, 60, 64, 67], 2.4, 1500, 0.3, 0.3), 100.66, 0.42, rv=0.4)
    walk(103.1, 4, 0.42, 2, third=True, beats=16)
    A(Y.pizz(43, 0.4, 0.95), 109.36, 0.8); A(X.tuba(36, 0.36), 109.82, 0.95, 0, 0.12); A(Y.pizz(48, 0.4), 109.82, 0.8); run([72, 76, 79, 84], 109.82, 0.05, Y.xylo, 0.35, 0.3, 0.3); A(Y.xylo(96), 110.12, 0.32, 0.6, 0.25)       # the tiny one, late
    x = m.out(2.2, 5200)
    # ---- the music stops dead on shocks and jokes, and each part gets its own loudness (dB RMS, before the -14 dB mix level)
    dead = [(STOP - 0.02, STOP + 0.08), (3.42, EYES - 0.01), (7.98, 8.10), (10.56, 10.72), (27.0, 27.28), (33.12, 33.42), (34.98, HORNS - 0.01), (36.78, 36.93), (68.98, LIGHT - 0.01), (75.62, 75.76), (88.85, 89.78), (110.28, TOTAL)]
    tt = np.arange(N) / SR; c = np.ones(N, np.float32)
    for a, b in dead: c = np.minimum(c, np.clip(np.maximum((a - tt) / 0.03, (tt - b) / 0.008), 0, 1)).astype(np.float32)
    x *= c
    parts = [(0, 1.95, -19), (2.06, 3.4, -21), (3.63, 5.0, -21), (5.06, 7.9, -19), (8.1, 9.4, -21), (9.5, 11.5, -24), (11.6, 15.4, -21), (15.5, 18.75, -19), (18.82, 21.05, -20), (21.12, 25.3, -16.5), (25.45, 26.95, -21), (27.3, 29.1, -20.5), (29.2, 31.0, -22), (31.6, 33.1, -16.5), (33.45, 34.95, -24),
             (HORNS, 36.75, -16), (37.64, 39.95, -17), (40.0, 40.95, -21), (41.0, 42.3, -17.5), (42.35, 43.55, -20), (43.6, 45.95, -18.5), (46.05, 49.3, -22.5), (49.35, 51.05, -20), (51.12, 54.4, -16.5), (54.55, 55.3, -20), (55.4, 56.9, -21), (57.0, 58.2, -20), (58.4, 59.7, -18.5), (59.86, 63.6, -21),
             (63.9, 65.5, -20), (65.62, 67.95, -15.5), (68.0, 68.95, -17), (LIGHT, 71.9, -13.5), (BOOM, 72.7, -13.5), (72.8, 75.6, -15.5), (75.78, 80.6, -22.5), (80.7, 84.9, -23), (85.0, 86.2, -21.5), (86.4, 87.5, -19), (87.7, 88.8, -27), (89.85, 90.7, -26), (90.8, 91.8, -18), (BACK, 93.2, -15.5), (93.3, 94.5, -19),
             (94.6, 97.3, -21), (97.6, 100.5, -23), (100.7, 103.0, -20), (103.1, 109.3, -20), (109.4, 110.25, -18.5)]
    pts = []
    for a, b, want in parts:
        seg = x[:, int(a * SR):int(b * SR)]; r = np.sqrt(np.mean(seg ** 2)) + 1e-9; g = db(want) / r; pts += [(a + 0.02, g), (b - 0.02, g)]
    x *= np.exp(np.interp(tt, [p[0] for p in pts], [np.log(p[1]) for p in pts])).astype(np.float32)
    x[:, tt < 1.5] *= (1 / np.maximum(tt[tt < 1.5] / 1.5, 0.30)).astype(np.float32)          # ohm_mix.py fades the first 1.5 s in: the hook must be there at once
    return np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.28 * np.tanh((np.abs(x) - 0.7) / 0.28)), x).astype(np.float32)


# ================================================================ sound effects
def chalk(dur=0.3, seed=1, f=3400):
    """One stroke of chalk on the ground: dry, grainy noise with a little squeak."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR; x = S.bandpass(r.standard_normal(n).astype(np.float32), f, 1.2); grain = np.interp(t, np.arange(0, dur + 0.02, 0.004), r.random(len(np.arange(0, dur + 0.02, 0.004))) ** 1.6)
    return (x / (np.abs(x).max() + 1e-9) * grain * env(n, 0.02, 0.06) + 0.03 * np.sin(2 * np.pi * (f * 0.62 + 120 * np.sin(9 * t)) * t) * env(n, 0.05, 0.1)).astype(np.float32)


def slither(dur=0.6, seed=1, lo=170, hi=520):
    """A shadow sliding over the ground: soft, low cloth-like breath that wobbles."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR; x = S.lowpass(S.highpass(r.standard_normal(n).astype(np.float32), lo), hi); return (x / (np.abs(x).max() + 1e-9) * (0.65 + 0.35 * np.sin(2 * np.pi * 7 * t + seed)) * env(n, dur * 0.35, dur * 0.4)).astype(np.float32)


def sfx(C, vo):
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(t0, t1, period, g, pan=0.0, rv=0.12): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in grid(t0, t1, period)]
    W = Y.wind(14); M = Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5):
        n = int((t1 - t0) * SR); y = np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * env(n, fi, fo); P(y, t0, g, rv=0.1)
    bed(M, 0, 8.0, -31, 0.1, 0.3); bed(W, 11.6, 21.1, -29, 1.0, 0.4); bed(M, 21.1, 25.3, -29, 0.2, 0.2); bed(W, 25.4, 37.6, -26, 0.4, 0.3); bed(W, 40.0, 42.3, -23, 0.2, 0.2); bed(W, 46.0, 55.3, -23, 0.6, 0.4); bed(W, 59.8, 69.0, -25, 0.6, 0.2); bed(W, 75.7, 94.5, -28, 0.4, 0.5); bed(W, 97.5, 100.6, -24, 0.3, 0.3); bed(M, 103.1, 110.2, -32, 0.4, 0.2)
    for t, p, k in ((0.35, 0.6, 1), (2.3, -0.5, 2), (8.3, 0.5, 3), (42.6, -0.6, 4), (103.3, 0.6, 5), (105.6, -0.5, 6), (109.0, 0.5, 7)): P(X.bird(k, 2 + k % 3), t, -25, p, 0.4)
    for t in (81.4, 84.0, 88.0, 94.9, 100.8): P(X.cricket(1.6, int(t)), t, -30, 0.6 * (-1) ** int(t), 0.3)
    # 1. chalk, a wave, two eyes, gone
    for i, t in enumerate((0.05, 0.42, 0.80, 1.15)): P(chalk(0.28, i), t, -19, 0.6, 0.15)
    for i, t in enumerate((0.55, 0.84, 1.12)): P(X.swish(0.2, 500, 1100), t, -23, -0.3)
    P(Y.rewind(0.4, 10, 26, 8), 1.86, -15, 0, 0.2); P(X.bloop(500, 1500, 0.10), EYES - 0.02, -10, 0, 0.4); P(X.bloop(700, 1900, 0.08), EYES + 0.17, -12, 0, 0.4); P(S.ding(), EYES + 0.17, -15, 0, 0.5); P(X.whip(0.10, 900, 2200), 4.26, -21)
    P(X.creak(0.4, 260, 3), 4.62, -15, 0, 0.2); P(X.twang(50, 0.6, 1.2), RUN - 0.03, -8, 0.1, 0.2); P(slither(0.9, 2, 300, 1600), RUN, -7, 0.4, 0.2); P(X.slide_up(420, 1500, 0.35), RUN, -17, 0.4, 0.2); P(S.thud(0.4), 5.44, -12, -0.1)
    for i, t in grid(RUN + 0.1, 6.6, 0.13): P(X.thump(120, 0.05), t, -15 - 1.2 * i, 0.4, 0.2)
    P(X.swish(0.35, 300, 900), 5.8, -18, -0.2)
    # 2. who are you?
    P(X.swish(0.3, 260, 900), 8.35, -20); steps(8.5, 9.0, 0.3, -20); P(S.pop(420, 300, 0.09), 9.95, -18, 0.2); P(Y.sparkle(1.4, 2600, 40, 5), 12.1, -14, 0, 0.6); P(Y.ice(1.2, 4), 12.2, -19, 0, 0.5); P(X.swish(0.9, 900, 220), 14.55, -18, 0, 0.5)
    P(S.whoosh(1.7, 200, 1500, 1.1), 15.5, -13, 0, 0.3); P(Y.bigtick(True), 15.5, -13); P(Y.bigtick(False), 16.05, -13); P(Y.bigtick(True), 16.6, -12); P(S.impact(1.4, 0.8), 17.3, -9, 0, 0.35); P(Y.sparkle(1.5, 2000, 44, 6)[::-1], 17.4, -16, 0, 0.6); P(X.swish(0.3, 400, 1600), 20.4, -18)
    # 3. chase and torch
    steps(21.15, 22.05, 0.165, -11); steps(22.64, 23.7, 0.17, -11, 0.1); [P(slither(0.7, int(t * 10), 300, 1500), t, -12, p, 0.2) for t, p in ((21.3, 0.4), (22.0, 0.3), (22.7, -0.3), (23.2, -0.3))]
    P(X.swish(0.4, 260, 1500), 22.02, -11); P(S.impact(0.9, 0.7), 22.42, -6, 0, 0.2); P(S.crunch(2), 22.44, -13); P(X.whip(0.2, 800, 2600), 23.78, -12); P(S.thud(0.5), 23.95, -5, 0, 0.2); P(S.splat(), 23.97, -10); P(S.slip(), 24.25, -9, -0.2, 0.2); P(X.slide_up(360, 1300, 0.55), 24.25, -15, -0.2, 0.25); P(slither(0.7, 9, 300, 1500), 24.3, -9, -0.3, 0.2)
    steps(25.42, 26.35, 0.19, -14, 0.1, 0.35); P(S.impact(0.7, 0.4), 26.0, -14, 0, 0.35); P(X.rustle(0.3, 3), 26.55, -17, 0.2); P(X.whip(0.18, 600, 1800), 26.72, -18, 0.2)
    P(Y.clunk(2.4, 0.22), CLICK - 0.02, -5, 0.1, 0.25); P(Y.buzz(0.14, 3), CLICK, -15, 0.1); P(Y.clunk(2.8, 0.16), CLICK + 0.13, -9, 0.1, 0.25); P(S.ding(), CLICK + 0.16, -17, 0, 0.4); P(X.bloop(700, 1800, 0.08), 28.25, -19)
    steps(29.4, 31.3, 0.42, -14, 0.1, 0.35); P(S.rumble_rise(3.2), 29.6, -8, 0, 0.3); P(slither(2.4, 11, 80, 420), 30.7, -5, 0, 0.3); P(X.creak(0.8, 90, 6), 31.6, -13, -0.3, 0.4); P(X.creak(0.8, 74, 7), 32.3, -11, 0.3, 0.4)
    # 4. horns
    for t in (33.5, 34.25): P(X.heart(1.3, 0.75, 0.6), t, -5, 0, 0.2)
    P(S.impact(1.8, 1.2), HORNS, -3, 0, 0.4); P(Y.roar(1.3, 46, 3), 36.9, -7, 0, 0.35); P(Y.lamp_off(), 36.9, -8, 0.1, 0.2); P(S.impact(1.4, 1.1), PEEL + 0.1, -4, 0, 0.4); P(S.crunch(3), PEEL + 0.1, -12)
    P(slither(2.3, 12, 80, 600), 37.6, -7, 0, 0.3); [(P(Y.suck(0.45, True), t - 0.05, -10, p, 0.2), P(S.pop(500, 220, 0.10), t + 0.38, -12, p, 0.3)) for t, p in ((38.42, 0.3), (38.62, -0.4), (39.1, 0.4), (39.4, -0.2))]; P(Y.chomp(), 39.5, -10, 0, 0.2)
    P(slither(0.6, 13, 300, 1600), 40.0, -9, -0.4, 0.2); P(S.impact(1.2, 0.8), 41.0, -6, 0, 0.35); P(X.whip(0.22, 500, 1800), 40.8, -12); P(S.growl(0.8), 41.5, -15, 0, 0.35); P(X.bloop(600, 1300, 0.1), 41.95, -17, 0, 0.4)
    P(Y.rewind(0.5, 24, 10, 6), 42.2, -14, 0, 0.3); P(slither(1.2, 14, 80, 600), 42.4, -11, -0.3, 0.3); P(X.bloop(500, 1500, 0.1), 42.85, -13, 0.2, 0.4); P(X.twang(50, 0.6, 1.2), 43.6, -11, 0.2, 0.2); P(slither(0.9, 15, 300, 1600), 43.65, -10, 0.3, 0.2); P(slither(1.3, 16, 80, 600), 44.2, -9, 0.2, 0.3); P(Y.roar(0.9, 60, 5), 44.0, -17, 0.2, 0.4)
    # 5. running out of time
    P(X.swish(0.3, 260, 800), 46.5, -20); P(X.swish(0.3, 260, 800), 46.95, -20); P(S.gong(2.4), 49.4, -16, 0, 0.4); steps(51.15, 52.3, 0.16, -11); P(slither(1.2, 17, 80, 600), 51.1, -6, 0, 0.3); P(Y.roar(1.1, 52, 6), 51.25, -10, 0.1, 0.35)
    P(S.whoosh(1.8, 180, 1500, 1.1), 52.35, -11, 0, 0.3); steps(52.35, 54.0, 0.18, -20, 0, 0.3); P(Y.roar(1.0, 48, 7), 53.6, -15, 0, 0.45); P(S.ding(), 54.98, -10, 0.1, 0.5); P(Y.sparkle(0.9, 2600, 26, 8), 55.0, -17, 0.1, 0.5)
    P(Y.clunk(1.9, 0.35), 55.42, -8, -0.2, 0.3); P(Y.buzz(0.4, 4), 55.44, -20, -0.2, 0.2); P(slither(0.5, 18, 200, 900), 55.5, -14)
    for i in range(1, 12): P(Y.clunk(1.7 + 0.08 * i, 0.3), 57.12 + i * 0.105, -13 + 0.2 * i, 0.7 * np.sin(2.4 * i), 0.3)
    P(Y.sparkle(1.4, 2400, 40, 9), 58.55, -16, 0, 0.6); P(Y.sparkle(1.6, 1700, 50, 10)[::-1], 60.4, -14, 0.3, 0.6); P(X.swish(1.2, 900, 160), 60.6, -15, 0.3, 0.5); P(X.swish(1.3, 700, 130), 62.2, -16, 0, 0.5); P(Y.sparkle(1.2, 2200, 40, 11)[::-1], 62.3, -17, 0, 0.6); P(X.whip(0.2, 500, 1600), 63.42, -17)
    # 6. the leap, the switch, the light
    P(Y.roar(1.4, 44, 8), 64.0, -19, 0, 0.5); P(X.swish(0.2, 300, 800), 64.55, -20, -0.2); steps(65.64, 66.0, 0.11, -12, 0.2); P(S.whoosh(0.5, 300, 3200, 1.2), 65.9, -7, 0.1, 0.2); P(S.impact(1.3, 1.0), HUG, -3.5, 0, 0.3); P(Y.roar(1.5, 50, 9), HUG + 0.1, -7, 0, 0.35); [P(S.thud(0.5), t, -9, p, 0.3) for t, p in ((66.9, -0.3), (67.35, 0.3), (67.8, -0.2))]
    P(X.creak(0.5, 170, 8), 68.2, -14, -0.1, 0.15); P(X.heart(1.2, 0.75, 0.7), 68.05, -9); P(X.creak(0.25, 240, 9), 68.82, -9); P(Y.clunk(0.7, 0.8), PULL + 0.04, -1.5, 0, 0.3); P(S.thud(0.5), PULL + 0.04, -5); P(Y.buzz(0.42, 5), PULL + 0.12, -10, 0, 0.2)
    P(S.impact(2.0, 1.2), LIGHT, -2, 0, 0.4); [P(Y.clunk(1.2 + 0.07 * i, 0.35), LIGHT + 0.012 * i, -9, 0.75 * np.sin(2.4 * i), 0.3) for i in range(8)]; P(S.zap(1.2, 3), LIGHT + 0.05, -14, 0, 0.3); P(Y.roar(1.6, 58, 10), 69.95, -9, 0, 0.4); P(X.cracks(0.95, 4), 71.0, -7, 0, 0.25); P(X.bloop(600, 1400, 0.1), 71.1, -15, 0, 0.4)
    P(S.impact(2.0, 1.3), BOOM, -1.5, 0, 0.45); P(Y.glass_break(1.6, 120, 4), BOOM, -9, 0, 0.35); P(Y.sparkle(1.6, 2300, 70, 12), BOOM + 0.1, -12, 0, 0.6); P(Y.lamp_off(), 72.52, -12, 0, 0.3)
    for i in range(8): p = 0.75 * np.sin(2.1 * i); P(X.whip(0.3, 500 + 60 * i, 2400), 72.76 + 0.05 * i, -15, p, 0.3); P(S.pop(420 + 40 * i, 1000 + 60 * i, 0.09), 73.45 + 0.19 * i + 0.4, -11, p, 0.3)
    P(Y.cheer(2.0, 24, 8, 0.4), 73.7, -14, 0, 0.3)
    # 7. chalk
    P(X.swish(1.6, 700, 120), 78.8, -17, 0, 0.6); P(Y.sparkle(1.9, 2000, 50, 13)[::-1], 78.7, -15, 0, 0.6); steps(80.8, 82.1, 0.26, -20, 0.3); P(X.rustle(0.3, 5), 85.35, -18, -0.2); P(S.pop(500, 700, 0.05), 85.62, -19, -0.2)
    P(chalk(0.35, 20, 2600), 85.8, -11, -0.1, 0.12); P(chalk(0.35, 21, 2900), 86.12, -11, 0.1, 0.12); [P(chalk(0.15, 22 + i, 2400 + 300 * (i % 3)), t, -9.5, 0.2 * (-1) ** i, 0.12) for i, t in grid(86.45, 87.42, 0.125)]
    P(X.bloop(420, 1300, 0.12), OPEN, -9, 0, 0.45); P(X.bloop(620, 1800, 0.09), OPEN + 0.2, -11, 0, 0.45); P(Y.sparkle(1.3, 1800, 60, 14), OPEN + 0.2, -13, 0, 0.6); P(S.magic_sweep(1.1), BACK - 0.35, -10, 0, 0.4); P(S.impact(1.6, 0.6), BACK, -8, 0, 0.45); P(Y.sparkle(1.5, 2400, 60, 15), BACK + 0.05, -14, 0, 0.6); steps(93.22, 93.65, 0.12, -16, 0.2); P(X.rustle(0.4, 8), 93.72, -13, 0.1); P(S.thud(0.35), 93.7, -15)
    # 8. the little one
    [P(X.bloop(900 + 80 * i, 500, 0.06), t, -19, 0.4, 0.2) for i, t in enumerate((94.75, 95.0, 95.25, 95.5))]; P(X.bloop(800, 1700, 0.08), 96.05, -16, 0.2, 0.3); P(X.slide_down(1100, 620, 0.35), 96.85, -20, 0.2, 0.3); steps(97.6, 100.4, 0.33, -21, -0.4, 0.2); P(X.slide_down(800, 420, 0.5), 99.4, -20, 0, 0.4)
    P(X.rustle(0.3, 9), 100.7, -19, -0.2); P(X.bloop(700, 1900, 0.10), 101.6, -13, 0.2, 0.3); [P(X.bloop(900, 1700, 0.07), t, -16, 0.2, 0.3) for t in (101.85, 102.05)]; P(X.slide_up(500, 1500, 0.35), 102.15, -16, 0.2, 0.3); P(S.pop(420, 980, 0.1), 102.7, -11, 0, 0.3); P(Y.sparkle(0.9, 2600, 26, 16), 102.72, -18, 0, 0.5)
    steps(103.15, 104.1, 0.24, -18); [P(X.swish(0.2, 500, 1100), t, -22, -0.3) for t in (104.9, 105.25, 105.6, 105.95)]; P(X.bloop(500, 1500, 0.1), 106.5, -12, 0, 0.4); P(X.bloop(700, 1800, 0.08), 108.36, -14, 0.1, 0.4); P(S.ding(), 108.4, -17, 0.1, 0.4); P(X.bloop(900, 2000, 0.07), 110.0, -17, 0.4, 0.3)
    y = b.out(2.0, 5600)
    # give way to the voice (line by line, until it stands 13 dB above the effects in the speech band), except for the biggest hits
    t = np.arange(N) / SR; g = np.zeros(N, np.float32); sv, sy = speech(vo), speech(y.mean(0))
    for c in C:
        i, j = int(c['t'] * SR), int((c['t'] + c['d']) * SR); near = level(sv[i:j]) - (level(sy[i:j]) - 5); cut = -np.clip(max(5.5, 13 - near), 5.5, 16)
        g = np.minimum(g, cut * np.clip(np.minimum((t - c['t'] + 0.08) / 0.12, (c['t'] + c['d'] + 0.15 - t) / 0.25), 0, 1)).astype(np.float32)
    big = np.zeros(N, np.float32)
    for h, d in ((EYES, 0.25), (RUN, 0.3), (CLICK, 0.25), (HORNS, 0.4), (PEEL, 0.4), (HUG, 0.3), (PULL, 0.4), (LIGHT, 0.6), (BOOM, 0.6), (OPEN, 0.3), (BACK, 0.3)): big = np.maximum(big, np.clip(np.minimum((t - h + 0.03) / 0.03, (h + d - t) / 0.2), 0, 1)).astype(np.float32)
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
