"""The dragon that stole the fire: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-26_dragon_fire/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/dragon_fire/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
All times are seconds on the final timeline and mirror the scene files s1.js ... s8.js; change them together.
The tune of the story is a lullaby, D F A G F E D: a music box plays it for the crying young one, the whole orchestra in D major for the mother.
Helpers (Bus, narration, mend ...) are the same as in gravity_gone.
"""
import json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(AUD.parents[1] / '2026-12-24_gravity_gone/audio'))
import extra_synth as X  # noqa: E402
from extra_synth import Y, S, SR, env  # noqa: E402

db = Y.db
TOTAL = 121.6
N = int(round(TOTAL * SR))
STEPS = [22.75, 23.70, 24.05, 24.40, 25.40, 26.50, 27.60, 28.70, 29.80]      # the beats in the ground, as THUMPS in s3.js
LIT, SLIDE, HIT, HEART, THROW, IN, DIE, OPEN, ROAR, BLOW = 35.85, 38.7, 46.25, 56.3, 82.25, 83.15, 88.45, 93.9, 95.25, 99.9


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
    js = ROOT / 'engine/episodes/dragon_fire/vo_cues.js'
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
    m = Bus(); A = m.add; K, H, Sn = S.kick(), S.hat(), S.snare()
    TUNE = [(0, 74, 1), (1, 77, 1), (2, 81, 1.5), (3.5, 79, .5), (4, 77, 1), (5, 76, 1), (6, 74, 2)]
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, t1 - t0 + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def run(notes, t0, step, inst=X.harp, g=0.6, dur=1.4): [A(inst(n, dur), t0 + i * step, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(notes)]
    def lullaby(t0, q, inst=Y.box, g=0.9, tune=TUNE, up=0, dur=1.7): [A(inst(n + up, dur), t0 + b * q, g, 0.15, 0.45) for b, n, d in tune]
    def gallop(t0, t1, beat, bars, vel=1.0, drums=True):
        pat = [0, 0, 3, 0, 7, 0, 3, 0, 8, 0, 7, 0, 3, 0, 2, 0]; q = beat / 4
        for i, t in grid(t0, t1, q):
            s = i % 16; r, third = bars[(i // 16) % len(bars)]; p = pat[s]; p = third if p == 3 else p
            A(Y.spicc(r + p, 0.13, 0.95 if s % 4 == 0 else 0.6, 3000), t, 0.85 * vel, -0.35, 0.12); A(Y.spicc(r + p + 12, 0.12, 0.6, 3600), t, 0.38 * vel, 0.4, 0.15)
            if not drums: continue
            if s in (0, 3, 6, 8, 11, 14): A(K, t, 0.8 * vel, rv=0.03)
            if s in (4, 12): A(Sn, t, 0.55 * vel, 0.05, 0.18); A(Y.taiko(72, 0.4), t, 0.45 * vel)
            if s % 2 == 0: A(S.bass(r - 24 + (12 if s in (6, 14) else 0), 0.15, 700), t, 0.5 * vel, 0, 0.03); A(H, t, 0.24 * vel, 0.4)
    # ---- 1. hook: a big bad dragon... and then it cries
    A(Y.horns([38, 45, 50, 53], 1.7, 1900, 0.01, 0.3), 0, 0.85, rv=0.3); A(Y.strings([38, 50, 57, 62, 65], 1.9, 2300, 0.01, 0.15, trem=9), 0, 0.8, rv=0.3); A(Y.taiko(44, 1.4), 0, 1.0, rv=0.35); A(Y.drone(26, 2.0, 0.02, 0.2), 0, 0.8)
    for i, t in enumerate((0.62, 1.05, 1.27, 1.48, 1.7)): A(Y.taiko(52 + 3 * i, 0.5), t, 0.55 + 0.08 * i, 0, 0.25)
    pad([50, 57, 62, 65], 2.3, 5.5, 0.42, 1100); lullaby(2.45, 0.42, g=0.95)
    # ---- 2. the stolen fire
    A(Y.strings([38, 45, 53, 57], 2.6, 1300, 0.05, 0.4, trem=7), 5.6, 0.75, rv=0.3); A(Y.horns([38, 50], 1.4, 1300, 0.02, 0.5), 5.6, 0.6, rv=0.3); A(Y.taiko(46, 1.2), 5.6, 0.8, rv=0.3)
    gallop(7.0, 10.4, 0.44, [(38, 3), (34, 4)], 0.62, False); [A(Y.taiko(50, 0.7), t, 0.45, 0, 0.25) for _, t in grid(7.0, 10.3, 0.88)]
    pad([46, 53, 58, 62], 10.5, 13.0, 0.5); lullaby(10.6, 0.46, X.harp, 0.8, TUNE[:5], 0, 1.8)
    pad([43, 50, 55, 58], 13.0, 15.4, 0.55, 1000); pad([45, 49, 52, 55], 15.4, 18.5, 0.6, 1100, 0.5, 0.5, 5); [A(Y.piano(n, 2.2, 0.5), t, 0.75, 0.1, 0.4) for n, t in ((70, 13.1), (69, 13.9), (67, 14.7), (64, 15.5), (61, 16.4), (57, 17.3))]; A(Y.glass([81, 88], 3.0, 1.0, 0.8, 0.4), 15.4, 0.6, rv=0.5)
    # ---- 3. the climb: brave steps, then the ground answers
    b = 0.47
    for i, t in grid(18.7, 22.4, b): r = (38, 38, 46, 48)[(i // 2) % 4]; A(Y.pizz(r, 0.45, 0.95), t, 0.9, -0.1, 0.15); A(Y.taiko(56, 0.5), t, 0.45, 0, 0.2); [A(Y.pizz(n, 0.25, 0.6), t + b / 2, 0.32, p, 0.2) for n, p in ((r + 12, -0.4), (r + 19, 0.4))]
    for q, n, d in ((0, 62, 1.5), (1.5, 65, .5), (2, 69, 2), (4, 70, 1), (5, 69, 1), (6, 72, 1.8)): A(Y.horns([n], d * b, 2200, 0.03, 0.1), 18.7 + q * b, 0.7, 0.1, 0.3)
    A(Y.drone(26, 4.4, 0.8, 0.5), 22.4, 0.9); pad([38, 45, 51, 57], 22.4, 26.1, 0.55, 800, 0.8, 0.4, 5)
    A(Y.glass([74, 81, 88], 4.4, 0.8, 0.8, 0.45), 26.1, 0.8, rv=0.5); pad([50, 57, 64, 66], 26.1, 28.3, 0.5, 1300, 0.6); pad([48, 55, 62, 66], 28.3, 30.6, 0.55, 1500, 0.4); run([62, 66, 69, 73, 76, 78, 81], 28.3, 0.16, Y.box, 0.5, 1.6)
    # ---- 4. tiptoe, a spark, and run
    for i, t in grid(30.8, 35.6, 0.4): A(Y.pizz((38, 45, 41, 44, 38, 45, 46, 45)[i % 8], 0.35, 0.8), t, 0.72, -0.1, 0.15); (i % 2) and A(Y.xylo((74, 77, 76, 73)[(i // 2) % 4], 0.25, 0.6), t, 0.24, 0.3, 0.3)
    pad([50, 53, 57], 33.0, 35.7, 0.35, 900, 1.0, 0.1, 6); A(Y.strings([62, 65, 69, 74], 0.4, 3800, 0.01, 0.2), LIT, 0.7, rv=0.3)
    gallop(36.2, SLIDE, 0.40, [(50, 3), (46, 4)]); A(Y.rise(1.3, 160, 4200), 37.35, 0.4, rv=0.2)
    A(Y.horns([26, 38, 45, 51], 1.8, 1700, 0.01, 0.4), 39.25, 0.9, rv=0.3); A(Y.crash(), 39.25, 0.5); A(Y.braam(2.6, 26), 39.25, 0.55, rv=0.25)
    gallop(39.3, 42.5, 0.40, [(38, 3), (41, 3)], 0.95); pad([50, 56, 62, 65], 39.3, 42.6, 0.6, 2300, 0.05, 0.1, 11)
    # ---- 5. the rock, the wing, the child, the heart
    pad([57, 60, 63, 66], 42.6, HIT - 0.12, 0.7, 2600, 0.3, 0.05, 12); A(Y.rise(2.2, 140, 5200), HIT - 2.3, 0.45, rv=0.2); [A(Y.taiko(50 + 2 * i, 0.5), 43.0 + i * 0.4, 0.4 + 0.06 * i, 0, 0.2) for i in range(8)]
    A(Y.strings([46, 53, 58, 62, 65, 70], 2.0, 3200, 0.01, 1.0), HIT, 0.95, rv=0.4); A(Y.horns([34, 46, 53, 58], 1.5, 2200, 0.01, 0.7), HIT, 0.8, rv=0.3); A(Y.taiko(42, 1.5), HIT, 1.0, rv=0.35)
    pad([50, 57, 62, 65], 48.1, 51.0, 0.42, 1000); lullaby(48.2, 0.40, g=0.95)
    A(Y.drone(26, 5.2, 0.6, 0.3), 51.0, 0.9); pad([38, 45, 52, 53], 51.0, 53.6, 0.45, 700, 0.8, 0.3, 4); pad([39, 46, 51, 55], 53.6, 56.2, 0.75, 1100, 0.8, 0.05, 6); A(Y.rise(1.4, 110, 3000), 54.85, 0.35, rv=0.2)
    for i, (ch, r) in enumerate((([50, 57, 62, 66, 69], 38), ([46, 53, 58, 62, 65], 34))): t = HEART + 1.8 * i; A(Y.strings(ch + [c + 12 for c in ch[1:]], 2.0, 2900, 0.05, 0.6), t, 0.95, rv=0.4); A(Y.choir([c + 12 for c in ch[1:4]], 2.0, 'a', 0.08, 0.6), t, 0.9, rv=0.5); A(Y.horns([r, r + 12, ch[1]], 1.6, 1700, 0.03, 0.5), t, 0.65, rv=0.3)
    A(Y.taiko(40, 1.6), HEART, 1.0, rv=0.4); A(Y.crash(), HEART, 0.35)
    def keys(t0, t1, lh, arp, mel, g=1.0):
        [A(Y.piano(n, 2.6, 0.55), t0 + 0.018 * k, 0.7 * g, -0.25, 0.3) for k, n in enumerate(lh)]; [A(Y.piano(n, 1.6, 0.4), t0 + (t1 - t0) * k / len(arp), 0.5 * g, 0.15, 0.32) for k, n in enumerate(arp)]; [A(Y.piano(n, 2.2, 0.72), t, 0.75 * g, 0.2, 0.35) for t, n in mel]
    keys(59.9, 62.0, [38, 45], [57, 62, 65, 69, 65, 62], [(59.9, 74), (60.6, 77), (61.3, 81)]); keys(62.0, 64.0, [34, 46], [53, 58, 62, 65, 62, 58], [(62.0, 79), (62.7, 77), (63.4, 76)]); keys(64.0, 66.1, [43, 50], [55, 58, 62, 67, 62, 58], [(64.0, 74), (64.7, 70), (65.4, 69)]); keys(66.1, 68.3, [45, 52], [57, 61, 64, 69, 64, 61], [(66.1, 67), (66.8, 65), (67.5, 64)])
    for ch, a, c in (([50, 57, 62, 65], 59.9, 62), ([46, 53, 58, 62], 62, 64), ([43, 50, 58, 62], 64, 66.1), ([45, 52, 57, 61], 66.1, 68.4)): pad(ch, a, c, 0.34, 1000, 0.6)
    # ---- 6. the choice: a clock in the strings
    A(Y.drone(26, 7.6, 1.0, 0.4), 68.4, 0.8)
    for i, t in grid(69.0, 80.0, 0.50): A(Y.spicc((50, 50, 53, 50, 51, 50, 48, 49)[i % 8] - 12 * (i % 2), 0.2, 0.75, 1700), t, 0.55 + 0.02 * i, -0.2, 0.2); A(Y.tick(i % 2 == 0), t, 0.09, 0.4, 0.3)
    pad([50, 57, 62], 71.0, 73.9, 0.36, 1000); lullaby(72.2, 0.45, g=0.5, tune=TUNE[:4]); pad([46, 53, 57, 62], 73.9, 76.0, 0.48, 1100); pad([43, 50, 56, 62], 76.0, 78.0, 0.6, 1400, 0.4, 0.3, 6); pad([45, 51, 57, 61], 78.0, 80.0, 0.7, 1800, 0.4, 0.08, 8)
    A(Y.glass([74, 81, 86], 2.2, 0.3, 0.6, 0.45), 80.05, 0.9, rv=0.5); pad([50, 57, 62, 66], 80.05, 82.0, 0.55, 1500, 0.3); run([62, 66, 69, 74, 78], 80.1, 0.3, Y.box, 0.7, 1.8)
    A(Y.strings([46, 53, 58, 62, 69], 1.05, 2600, 0.03, 0.1), 82.2, 0.75, rv=0.35); A(Y.strings([48, 55, 60, 64, 67, 72], 1.3, 3000, 0.01, 0.6), IN, 0.85, rv=0.4); A(Y.choir([72, 76, 79], 1.3, 'a', 0.03, 0.6), IN, 0.7, rv=0.5); A(Y.taiko(44, 1.2), IN, 0.8, rv=0.3)
    pad([50, 56, 59, 62], 84.4, 86.9, 0.65, 1900, 0.2, 0.3, 9); [A(Y.taiko(54, 0.5), t, 0.5, 0, 0.2) for t in (84.4, 84.8, 85.2, 85.4, 86.0, 86.4)]; A(Y.horns([38, 44, 50], 1.2, 1400, 0.02, 0.4), 85.4, 0.55, rv=0.3)
    [A(Y.box(n, 2.2, 0.55), t, 0.85, 0.1, 0.6) for n, t in ((74, 87.1), (77, 87.55), (81, 88.05))]; pad([50, 53], 87.0, 88.4, 0.3, 700, 0.5, 0.15)
    A(Y.drone(26, 3.6, 1.5, 0.2, vel=0.4), 89.3, 0.35)          # everything is silent: hardly more than air
    # ---- 7. she wakes: D major, the lullaby for the whole orchestra
    A(Y.braam(2.4, 26), OPEN, 0.75, rv=0.3); A(Y.taiko(40, 1.6), OPEN, 1.0, rv=0.4); A(Y.rise(1.25, 120, 5200), 94.0, 0.45, rv=0.2)
    q = 0.52; t7 = ROAR
    prog = [([50, 57, 62, 66], 38, 0, 2), ([47, 54, 59, 62], 35, 2, 2), ([43, 55, 59, 62], 31, 4, 2), ([45, 57, 61, 64], 33, 6, 2), ([50, 57, 62, 66], 38, 8, 1), ([43, 55, 59, 62], 31, 9, 2), ([45, 57, 61, 64], 33, 11, 2), ([50, 57, 62, 66], 38, 13, 2.2)]
    for i, (ch, r, a, d) in enumerate(prog):
        t = t7 + a * q; soft_ = 0.62 if a >= 9 else 1.0; A(Y.strings(ch + [c + 12 for c in ch[1:]], d * q + 0.12, 3500, 0.02, 0.15), t, 0.95 * soft_, rv=0.3); A(Y.choir([c + 12 for c in ch[1:]], d * q + 0.12, 'a', 0.05, 0.2), t, 0.9 * soft_, rv=0.45); A(Y.horns([r, r + 12, ch[1]], d * q, 1900, 0.02, 0.1), t, 0.6 * soft_)
        if a < 9: A(Y.taiko(46, 1.0), t, 0.85, rv=0.3); [A(K, t + k * q, 0.75, rv=0.04) for k in range(int(d))]; [A(Y.taiko(66, 0.4), t + (k + 0.5) * q, 0.4, 0.3) for k in range(int(d))]
    A(Y.crash(), t7, 0.6, 0.1); A(Y.crash(), t7 + 4 * q, 0.4, -0.2)
    for b_, n, d in ((0, 74, 1), (1, 78, 1), (2, 81, 1.5), (3.5, 79, .5), (4, 78, 1), (5, 76, 1), (6, 81, 1), (7, 85, 1), (8, 86, 1), (9, 83, 1), (10, 81, 1), (11, 79, 1), (12, 76, 1), (13, 78, 2)): t = t7 + b_ * q; A(Y.horns([n - 12], d * q, 3000, 0.02, 0.08, 0.95), t, 0.78 if b_ < 9 else 0.45, 0.1, 0.25); A(Y.strings([n, n + 12], d * q, 4500, 0.03, 0.08), t, 0.45, -0.1, 0.3)
    run([62, 66, 69, 74, 78, 81, 86, 90, 93, 98], 101.1, 0.17, g=0.65); run([74, 78, 81, 86, 90, 93], 101.3, 0.28, Y.box, 0.5, 1.6)
    pad([50, 57, 62, 66], 103.3, 104.8, 0.45, 1500, 0.4)
    bt = 0.42
    for i, t in grid(104.7, 108.4, bt):
        r, ch = ((38, [62, 66, 69]), (45, [62, 66, 69]), (43, [62, 67, 71]), (45, [61, 64, 69]))[(i // 2) % 4]; A(Y.pizz(r, 0.45, 0.9), t, 0.85, -0.1, 0.15); [A(Y.pizz(n, 0.28, 0.6), t + bt / 2, 0.32, p, 0.2) for n, p in zip(ch, (-0.4, 0, 0.4))]; A(Y.shaker(), t + bt / 2, 0.28, 0.35); A(Y.strings(ch, bt * 1.2, 1600, 0.08, 0.2), t, 0.26, rv=0.35)
    for b_, n, d in ((0, 78, 1), (1, 81, .5), (1.5, 83, .5), (2, 81, 1), (3, 78, 1), (4, 79, 1), (5, 83, .5), (5.5, 81, .5), (6, 76, 1), (7, 78, 1.6)): A(X.flute(n, d * bt * 0.96), 104.7 + b_ * bt, 0.7, 0.15, 0.3); A(Y.box(n + 12, 0.8, 0.5), 104.7 + b_ * bt, 0.28, -0.2, 0.4)
    # ---- 8. a quiet morning on a hill
    b8 = 0.45
    for i, t in grid(109.0, 114.3, b8): r = (38, 45, 43, 45, 38, 45, 40, 45)[i % 8]; A(X.harp(r + 12, 1.2, 0.7), t, 0.6, -0.2, 0.3); A(X.harp((66, 69, 71, 69)[i % 4], 0.9, 0.5), t + b8 / 2, 0.45, 0.2, 0.3)
    for b_, n, d in ((0, 81, 1.5), (1.5, 78, .5), (2, 74, 2), (4, 79, 1.5), (5.5, 78, .5), (6, 76, 2), (8, 78, 1), (9, 77, 1), (10, 74, 1.6)): A(X.flute(n, d * b8 * 0.95), 109.0 + b_ * b8, 0.6, 0.15, 0.35)
    pad([50, 57, 62], 109.0, 112.6, 0.28, 1100); pad([50, 57, 60, 65], 112.6, 114.4, 0.4, 900, 0.5, 0.1)
    # wait a moment...
    for n, t in ((50, 115.7), (53, 116.05), (56, 116.4), (55, 116.75), (50, 117.4), (53, 117.75), (56, 118.1)): A(Y.pizz(n, 0.35, 0.85), t, 0.85, 0, 0.18); A(Y.pizz(n - 12, 0.35, 0.8), t, 0.5)
    A(Y.drone(26, 3.2, 1.2, 0.1), 115.6, 0.7); A(Y.strings([62, 65, 68, 71], 0.75, 2600, 0.6, 0.05, trem=10), 118.05, 0.5, rv=0.3)
    A(Y.horns([26, 38, 44, 50], 0.9, 1700, 0.01, 0.5), 118.8, 0.85, rv=0.35); A(Y.taiko(40, 1.4), 118.8, 1.0, rv=0.4); A(Y.strings([50, 56, 62, 65, 71], 2.6, 1900, 0.01, 0.9, trem=9), 118.8, 0.6, rv=0.35)
    [A(Y.box(n, 1.6, 0.6), t, 0.75, 0.1, 0.55) for n, t in ((74, 119.7), (77, 120.0), (80, 120.35))]
    return m.out()


# ================================================================ sound effects
def sfx(C, vo):
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [(P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan), P(S.crunch(1), t, g - 6, pan)) for i, t in enumerate(times)]
    W = Y.wind(14); M = Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * env(n, fi, fo); P(y, t0, g, rv=0.1)
    def fire(t0, t1, g, fi=0.2, fo=0.2):
        n = int((t1 - t0) * SR); r = np.random.default_rng(int(t0 * 10)); x = S.lowpass(r.standard_normal(n).astype(np.float32), 420) * 0.5; c = np.zeros(n, np.float32); k = r.integers(0, max(1, n - 500), int((t1 - t0) * 16)); e = np.exp(-np.arange(400) / 60)
        for q in k: c[q:q + 400] += (r.standard_normal(400) * e * r.uniform(0.2, 1))[:len(c[q:q + 400])]
        P((x + 0.7 * S.highpass(c, 900)) * env(n, fi, fo)[:n], t0, g, 0, 0.12)
    def hearts(ts, g): [P(X.heart(1.0, 0.75, 0.8), t - 0.02, (g(t) if callable(g) else g) - 6, 0, 0.12) for t in ts]
    fire(0, 5.55, -19, 0.02); bed(W, 5.6, 18.6, -23); bed(W, 18.6, 30.6, -21); fire(30.6, 37.4, -17); bed(W, 37.4, 54.7, -24); bed(W, 54.7, 68.4, -20); bed(W, 62.0, 65.0, -16); bed(W, 68.4, 88.5, -23); bed(W, 88.7, 93.6, -27, 0.8, 0.3); fire(68.5, 82.2, -26); bed(M, 104.8, 108.9, -24); bed(W, 109, TOTAL, -33)
    # 1
    P(Y.roar(1.7, 58, 2), 0.02, -7, 0, 0.3); P(S.growl(0.8), 0.1, -12); P(X.gulp(), 2.35, -15); [P(X.plop(0.5, i), t, -20, 0.2) for i, t in enumerate((2.9, 3.6, 4.4, 5.0))]; P(X.flutter(0.8, 9, 3), 0.2, -14)
    # 2: wings in the sky, windows go dark, the last candle, ice
    P(X.flutter(1.6, 5, 4), 6.0, -14, -0.3, 0.3); P(Y.roar(1.2, 70, 5), 6.4, -17, 0.3, 0.5); [P(S.whoosh(0.4, 300, 1400), t, -18, p) for t, p in ((7.6, -.6), (8.1, .5), (8.6, -.2), (9.1, .4))]; P(Y.lamp_off(), 9.4, -13); P(Y.ice(1.4), 13.4, -15, -0.2, 0.3); P(Y.ice(1.2, 5), 16.6, -13, 0.2, 0.3)
    # 3
    steps(np.arange(18.9, 22.6, 0.42), -17); hearts(STEPS, -4); [P(S.thud(0.5), t, -13, 0, 0.3) for t in STEPS[1:4]]; steps(np.arange(26.2, 27.9, 0.42), -18); P(S.hiss(1.6), 28.7, -24); P(Y.sparkle(1.4, 1800, 24, 3), 28.6, -21, 0, 0.5)
    # 4
    P(X.snore(1.75), 31.2, -14, -0.4, 0.4); P(X.snore(1.75, 5), 33.3, -14, -0.4, 0.4); [P(X.rustle(0.2, i), t, -22) for i, t in enumerate((33.4, 33.95, 34.5, 35.05))]; P(S.whoosh(0.5, 300, 2600), LIT, -9); fire(LIT, 38.6, -20); P(Y.chomp(), 36.2, -20); steps(np.arange(36.3, 38.7, 0.21), -14)
    P(S.rumble_rise(1.0), 38.1, -10); r = Y.roar(2.0, 34, 8); [P(r, t, g, p, 0.2) for t, g, p in ((38.75, -13, -0.3), (40.1, -11, 0.3), (41.4, -13, 0))]; P(X.cracks(1.2), 38.8, -9, 0, 0.3); [P(S.impact(1.1, 0.8), t, g, p, 0.25) for t, g, p in ((39.5, -6, -0.5), (40.7, -8, 0.5), (41.8, -8, -0.4))]; steps(np.arange(40.4, 42.6, 0.2), -17)
    # 5
    P(X.slide_down(1100, 160, 2.6), 43.0, -19, 0, 0.3); P(S.whoosh(0.9, 200, 1800), 45.0, -9, -0.5, 0.2); P(X.flutter(0.7, 8, 2), 45.1, -10, -0.3); P(S.impact(1.8, 1.0), HIT, -2, 0, 0.3); P(X.cracks(1.1, 7), HIT, -7, 0, 0.3); [P(S.thud(0.4), HIT + 0.9 + 0.13 * i, -14, 0.4 * (-1) ** i) for i in range(5)]
    [P(X.plop(0.5, i), t, -19, 0.2) for i, t in enumerate((48.5, 49.1, 49.6))]; P(X.rustle(0.4), 50.1, -17); hearts([t for _, t in grid(51.3, 59.8, 1.1)], lambda t: -5 if t < 53.5 else -1.5); hearts([54.8 + 0.2], -3)
    P(S.rumble_rise(1.0), 55.2, -13); hearts([59.95, 61.4, 62.9, 64.6], lambda t: -5 - 2.2 * (t - 59.9)); P(X.flutter(1.1, 6, 3), 64.95, -14, 0.3); fire(65.0, 68.4, -21); P(X.plop(0.5, 9), 67.0, -21)
    # 6
    P(Y.lamp_off(), 68.6, -12); P(S.hiss(1.2), 68.6, -21); hearts([68.7, 70.2, 71.7, 73.2, 74.8, 76.6, 78.6], lambda t: -8 - 0.7 * (t - 68.6)); P(Y.sparkle(1.3, 1900, 24, 6), 80.3, -21, 0, 0.5)
    P(S.whoosh(0.7, 250, 1900), THROW - 0.05, -9, 0.2); P(S.whoosh(1.1, 160, 900), IN, -8); P(Y.sparkle(1.2, 1500, 36, 2), IN, -16, -0.2, 0.4); hearts([IN + 0.3, 84.5], -5)
    steps(np.arange(84.1, 85.3, 0.17), -17, 0.4); bed(Y.murmur(3.2, 26, 9), 84.2, 88.0, -13, 0.2, 0.7); P(S.hiss(0.8), DIE, -13, 0.1, 0.3); P(X.power_down(1.4), DIE + 0.05, -20, 0, 0.4); hearts([92.7], -10)
    # 7
    P(X.cracks(1.0, 3), OPEN - 0.05, -7, 0, 0.3); P(S.impact(1.8, 1.0), OPEN, -4, 0, 0.3); r2 = Y.roar(2.6, 40, 11); P(r2, ROAR, -3, 0, 0.4); P(Y.roar(2.2, 30, 4), 94.6, -9, 0, 0.3); P(X.cracks(1.2, 9), 94.7, -9, 0.3, 0.3); P(S.whoosh(1.6, 90, 700), 97.2, -7, 0, 0.3); P(S.whoosh(1.4, 80, 600), 98.3, -9, 0, 0.3)
    P(S.whoosh(2.0, 180, 1500), BLOW, -6, 0, 0.3); P(Y.sparkle(2.4, 1500, 60, 4), 100.8, -13, 0, 0.5); [P(S.pop(420 + 60 * i, 900 + 60 * i, 0.07), 101.1 + 0.16 * i, -19, 0.6 * np.sin(i * 2)) for i in range(11)]; P(S.whoosh(0.3, 400, 1800), 103.15, -17); P(Y.cheer(2.6), 101.5, -17, 0, 0.3); P(Y.cheer(3.2), 104.7, -15, 0, 0.3); P(X.flutter(0.9, 7, 3), 105.0, -17)
    # 8
    [P(X.bird(k, 2 + k % 3), t, -23, p, 0.4) for t, p, k in ((109.2, -0.6, 1), (110.6, 0.5, 2), (112.0, -0.3, 3), (113.6, 0.6, 4))]; steps([109.0, 109.35, 109.7, 110.05], -19); P(X.rustle(0.4), 110.4, -17); [P(X.rustle(0.15, i), t, -19) for i, t in enumerate((113.1, 113.7, 114.2))]
    hearts([114.62, 114.95], -1); hearts([116.3, 117.6], -5); P(S.rumble_rise(1.0), 117.85, -11); P(X.cracks(0.8, 5), 118.75, -11, 0, 0.3); P(S.impact(1.5, 0.8), 118.8, -6, 0, 0.3); hearts([119.8, 120.9], -3); P(X.gulp(), 120.35, -13); P(S.pop(300, 760, 0.09), 119.25, -14)
    return b.out()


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
