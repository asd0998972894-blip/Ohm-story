"""Sound kit of "The last train" (parts 1 and 2): the music figures, the train, the fog. Everything is made here from code, nothing is sampled.

The tune of the story is the "lantern": la do mi re do si sol la. In A minor on a music box it is Nilin; the same steps in C major (do mi sol fa mi re la do)
are the morning, when nobody has to run any more. The rhythm under it is the rail: one carriage passes in 1.28 s, so all the running music uses 0.16 s notes.
Helpers (Bus, narration, mend ...) come from the dragon episode; no tune of another episode is used.
"""
import importlib.util, json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]
_sp = importlib.util.spec_from_file_location('dragon_fire_audio', HERE.parents[1] / '2026-12-26_dragon_fire/audio/build_audio.py')
H0 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(H0)
X, Y, S, SR, env, db, grid = H0.X, H0.Y, H0.S, H0.SR, H0.env, H0.db, H0.grid
LAMP = [(0, 69, 1), (1, 72, 1), (2, 76, 1.5), (3.5, 74, .5), (4, 72, 1), (5, 71, 1), (6, 67, 1), (7, 69, 2)]          # the lantern
DAWN = [(0, 72, 1), (1, 76, 1), (2, 79, 1.5), (3.5, 77, .5), (4, 76, 1), (5, 74, 1), (6, 69, 1), (7, 72, 2)]          # the same steps in the light
FOG = [(0, 69, 1), (1, 66, 1), (2, 63, 1.5), (3.5, 64, .5), (4, 66, 1), (5, 67, 1), (6, 70, 1), (7, 69, 2)]           # turned upside down: the fog
AM, FM, DM, EM, GM, CM, BD, ODD = [45, 57, 60, 64], [41, 53, 57, 60], [50, 57, 62, 65], [40, 56, 59, 64], [43, 55, 59, 62], [48, 55, 60, 64], [47, 53, 59, 62], [45, 57, 58, 63]
RAIL = 0.16


def load(ep, n):
    """Scene starts, voice cues, length and the K times of the pictures of one part."""
    eng = ROOT / f'engine/episodes/{ep}'; ks = ', '.join(f'k.K{i}' for i in range(1, n + 1))
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(eng / 'vo_cues.js').as_posix()}'), k = await import('{(eng / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, {ks}]))"]))


class Bus(H0.Bus):
    SC = {}; o = 0.0
    def at(self, scene): self.o = self.SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


def setup(sc, total, aud): Bus.SC = sc; H0.N, H0.TOTAL, H0.AUD = int(round(total * SR)), total, aud


# ================================================================ music figures
piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
low = lambda n, d: Y.horns([n - 24, n - 12], d, 1800, 0.05, 0.12)
horns = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95)
strings = lambda n, d: Y.strings([n, n + 12], d, 3600, 0.05, 0.12)


class Band:
    """The figures the scenes are written with. All times are seconds from the start of the scene (m.at)."""
    def __init__(self): self.m = Bus(); self.K, self.Ht, self.Sn = S.kick(), S.hat(), S.snare()
    def at(self, s): self.m.at(s)
    def add(self, *a, **k): self.m.add(*a, **k)
    def pad(self, ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): self.add(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(self, t0, q, inst, g=0.9, notes=LAMP, up=0, ring=1.0, pan=0.1): [self.add(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def box(self, t0, q, g=0.8, notes=LAMP, up=12): self.tune(t0, q, Y.box, g, notes, up, 1.8)
    def hit(self, t, ch, g=1.0, dur=1.4, lo=33): self.add(Y.horns([lo] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); self.add(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); self.add(Y.taiko(42, 1.5), t, g, rv=0.35); self.add(Y.drone(lo - 7, dur, 0.02, 0.4), t, 0.6 * g)
    def rise(self, t, d=1.0, g=0.38): self.add(Y.rise(d, 150, 5200), t - d, g, rv=0.2)
    def choir(self, ch, t0, t1, g=0.5, a=0.3, r=0.4): self.add(Y.choir(ch, max(0.3, t1 - t0), 'a', a, r), t0, g, rv=0.55)
    def braam(self, t, g=0.8, n=33, d=2.0): self.add(Y.braam(d, n), t, g, rv=0.35)
    def harp(self, ns, t, d=0.07, g=0.5): [self.add(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def hearts(self, t0, t1, p=0.9, g=0.55): [self.add(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def notes(self, l, g=0.7, d=2.2): [self.add(Y.piano(n, d, 0.5), t, g, 0.1, 0.45) for n, t in l]
    def rail(self, t0, t1, bars, g=0.6, drums=False, bright=2400):
        """The wheels as music: da-dum, da-dum (long, short, rest) on eight notes a carriage."""
        A = self.add
        for i, t in grid(t0, t1, RAIL):
            s = i % 8; r, th = bars[(i // 8) % len(bars)]; p = (0, 7, None, 12, 0, 7, th + 12, 12)[s]; ac = s in (0, 1, 4, 5)
            if p is not None: A(Y.spicc(r + 12 + p, 0.12, 0.9 if ac else 0.5, bright), t, 0.72 * g, -0.3 if i % 2 else 0.3, 0.14)
            if s in (0, 1): A(Y.taiko(48 if s == 0 else 55, 0.5), t, (0.62 if s == 0 else 0.40) * g, 0, 0.2)
            if s in (0, 4): A(S.bass(r, RAIL * 3, 480), t, 0.52 * g, 0, 0.03)
            if drums and s in (0, 5): A(self.K, t, 0.72 * g, rv=0.03)
            if drums and s == 4: A(self.Sn, t, 0.40 * g, 0.05, 0.2)
            if drums and s % 2: A(self.Ht, t, 0.18 * g, 0.4)
    def pizz(self, t0, t1, ns, p=RAIL * 2, g=0.5): [self.add(Y.pizz(ns[i % len(ns)], 0.35, 0.72), t, g, 0.3 * (-1) ** i, 0.25) for i, t in grid(t0, t1, p) if ns[i % len(ns)]]
    def clock(self, t0, t1, p=0.64, g=0.4): [self.add(Y.bigtick(i % 2 == 0), t, g, 0.1, 0.35) for i, t in grid(t0, t1, p)]
    def out(self): return self.m.out()


# ================================================================ sounds
def rng(s): return np.random.default_rng(s)
def nz(n, s): return rng(s).standard_normal(n).astype(np.float32)
def unit(x): return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
def ends(x, a=0.01, r=0.05): n = len(x); t = np.arange(n) / SR; return (x * np.minimum(1, t / a) * np.minimum(1, (n / SR - t) / r)).astype(np.float32)


def train(dur, seed=1, speed=1.0, inside=False):
    """Wheels on rails: the low roll, the hiss of steel, and ta-tak ... ta-tak at every joint (two per 1.28 s). speed may be a function of time."""
    n = int(dur * SR); t = np.arange(n) / SR; sp = np.clip(speed(t) if callable(speed) else np.full(n, float(speed)), 0, 1.5); ph = np.cumsum(sp) / SR / 0.64; roll = unit(S.lowpass(nz(n, seed), 130)); hiss = unit(S.bandpass(nz(n, seed + 1), 2300, 0.7)); y = roll * (0.75 + 0.25 * np.sin(2 * np.pi * ph)) * np.sqrt(sp) + 0.10 * hiss * sp ** 1.5
    r = rng(seed + 2); w = int(0.16 * SR); k = np.arange(w) / SR
    for j in np.flatnonzero(np.diff(np.floor(ph)) > 0):
        v = sp[j]
        for d, g in ((0, 1.0), (int(0.105 * SR / max(v, 0.25)), 0.72)):
            i = j + d; m = min(w, n - i)
            if m > 0: c = np.sin(2 * np.pi * (96 + 6 * r.standard_normal()) * k) * np.exp(-k * 30) + 0.45 * np.sin(2 * np.pi * 640 * k) * np.exp(-k * 60) + 0.30 * r.standard_normal(w) * np.exp(-k * 160); y[i:i + m] += (g * 1.1 * min(1, v + 0.15) * c[:m]).astype(np.float32)
    return unit(S.lowpass(y.astype(np.float32), 700) if inside else y)


def whistle(dur=1.6, seed=1, fall=0.0):
    """A steam whistle: four pipes with breath."""
    n = int(dur * SR); t = np.arange(n) / SR; v = 1 + 0.004 * np.sin(2 * np.pi * 5.1 * t) - fall * np.maximum(0, t / dur - 0.55) ** 2; x = sum(a * np.sin(2 * np.pi * np.cumsum(f * v) / SR + p) for f, a, p in ((415, 1, 0), (523, .8, 1), (622, .7, 2), (784, .45, 3), (1046, .2, 1), (830, .22, 0))); return ends(unit(x + 0.5 * S.bandpass(nz(n, seed), 1500, 0.8)), 0.09, 0.35)


def snap(seed=1):
    """The coupling tears: a crack of iron, chain links, a groan."""
    n = int(1.8 * SR); t = np.arange(n) / SR; r = rng(seed); x = sum(a * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t * d) for f, a, d in ((210, 1, 6), (347, .8, 7), (560, .6, 9), (913, .5, 12), (1480, .35, 16))) + 1.4 * nz(n, seed + 5) * np.exp(-t * 55)
    for h in np.sort(r.uniform(0.08, 0.9, 9)): i = int(h * SR); m = n - i; k = np.arange(m) / SR; x[i:] += 0.35 * np.sin(2 * np.pi * r.uniform(1100, 2600) * k) * np.exp(-k * 38)
    return ends(unit(x), 0.001, 0.2)


def brakes(dur=2.0, seed=1):
    """Iron shoes on iron wheels: a scream that slides down to a groan."""
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur; f = 2350 * (1 - 0.35 * u) + 25 * np.sin(2 * np.pi * 23 * t); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(ph) + 0.6 * np.sin(1.503 * ph + 1) + 0.4 * np.sin(2.01 * ph) + 0.6 * S.bandpass(nz(n, seed), 2600, 2.5) + 0.7 * np.sin(2 * np.pi * np.cumsum(180 * (1 - 0.6 * u)) / SR) * u; return ends(unit(x * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t))), 0.12, 0.5)


def scratch(dur=0.5, seed=1):
    """A nail drawn down a board."""
    n = int(dur * SR); t = np.arange(n) / SR; g = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * (46 + 24 * t / dur) * t)); x = S.bandpass(nz(n, seed), 2100, 1.4) * g + 0.35 * S.bandpass(nz(n, seed + 1), 640, 2.0) * g; return ends(unit(x), 0.03, 0.08)


def growl(dur=3.0, seed=1, f=44):
    """The fog: a very low breath with something inside it."""
    n = int(dur * SR); t = np.arange(n) / SR; v = 1 + 0.10 * np.sin(2 * np.pi * 0.7 * t) + 0.02 * S.lowpass(nz(n, seed), 12) ; ph = 2 * np.pi * np.cumsum(f * v) / SR; x = (np.sin(ph) + 0.7 * np.sin(2 * ph + 1) + 0.5 * np.sin(3 * ph) + 0.35 * np.sin(5.03 * ph)) * (0.65 + 0.35 * np.sin(2 * np.pi * 17 * t + 2 * np.sin(3 * t))) + 1.0 * unit(S.lowpass(nz(n, seed + 1), 260)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.45 * t)); return ends(unit(x), 0.4, 0.6)


def glow(dur=1.4, f=660, seed=1, up=1.0):
    """A light that moves: soft glass partials that open."""
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur; r = rng(seed); x = sum(a * np.sin(2 * np.pi * np.cumsum(f * k * (1 + 0.06 * up * u) * (1 + 0.003 * np.sin(2 * np.pi * (4 + k) * t))) / SR + r.uniform(0, 6)) for k, a in ((1, 1), (1.5, .6), (2.0, .5), (3.01, .3), (4.02, .18))); return ends(unit(x * np.sin(np.pi * np.minimum(1, u * 1.02)) ** 0.7), 0.02, 0.1)


def boom(dur=2.2, seed=1):
    """The false light goes off: a flash with a body and falling sparks."""
    n = int(dur * SR); t = np.arange(n) / SR; x = 1.2 * np.sin(2 * np.pi * np.cumsum(38 + 90 * np.exp(-t * 14)) / SR) * np.exp(-t * 3.4) + 1.1 * S.lowpass(nz(n, seed), 1700) * np.exp(-t * 6) * 2.2 + 0.9 * nz(n, seed + 1) * np.exp(-t * 45); r = rng(seed)
    for h in np.sort(r.uniform(0.15, min(1.5, dur - 0.1), 34)): i = int(h * SR); m = min(n - i, int(0.03 * SR)); x[i:i + m] += 0.16 * r.standard_normal(m) * np.exp(-np.arange(m) / (0.004 * SR))
    return ends(unit(np.tanh(1.5 * x)), 0.001, 0.4)


class Foley:
    """Sound effects with the levels in dB; the same clock as the music."""
    def __init__(self): self.b = Bus(); self.st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def at(self, s): self.b.at(s)
    def __call__(self, x, t, g, pan=0.0, rv=0.12): self.b.add(x, t, db(g), pan, rv)
    def bed(self, x, t0, t1, g, fi=0.5, fo=0.5, rv=0.08): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); self(y if y.shape[0] == 2 else np.repeat(y, 2, 0), t0, g, rv=rv)
    def rails(self, t0, t1, g, fi=0.02, fo=0.02, seed=1, **k): self.bed(train(t1 - t0 + 0.05, seed, **k), t0, t1, g, fi, fo, 0.05)
    def steps(self, times, g, pan=0.0, rv=0.15): [self(self.st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    def hearts(self, ts, g=-7): [self(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def out(self): return self.b.out()


def under(vo, depth=8.0):
    """Effects step back while the voice speaks (the mixer ducks only the music): up to `depth` dB, 40 ms in, 220 ms out, looking 60 ms ahead."""
    h = 480; x = np.pad(vo, (0, h - len(vo) % h)).reshape(-1, h); e = np.sqrt(np.mean(x ** 2, 1)); on = np.clip((20 * np.log10(e + 1e-6) + 46) / 14, 0, 1); on = np.maximum.reduce([np.roll(on, -k) for k in range(7)]); g = np.zeros(len(on)); a = 0.0
    for i, v in enumerate(on): a += (v - a) * (0.22 if v > a else 0.045); g[i] = a
    return (10 ** (-depth * np.interp(np.arange(H0.N), np.arange(len(g)) * h + h / 2, g) / 20)).astype(np.float32)


def build(aud, total, cues, music, sfx):
    """Narration, music and effects, then the mix of the channel (ohm_mix.py, ducking, -14 LUFS)."""
    t0 = time.time(); vo = H0.narration(cues); S.write(aud / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx); mu, fx = jm.result(), js.result()
    fx = fx * under(vo); S.write(aud / 'music.wav', mu.T); S.write(aud / 'sfx_bed.wav', fx.T); print(f'music and sfx {time.time() - t0:.0f}s, peaks: voice {np.abs(vo).max():.2f} music {np.abs(mu).max():.2f} sfx {np.abs(fx).max():.2f}')
    (aud / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made, see build_audio.py; the end lies after the film so that the last note is not faded)\n0,{total + 2},{aud / "music.wav"},-14\n'); (aud / 'sfx.csv').write_text(f'# time,file,volume_db (self-made, see build_audio.py)\n0,{aud / "sfx_bed.wav"},-5\n')
    if '--no-mix' in sys.argv: return
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(aud / 'narration.wav'), '--music-cues', str(aud / 'music_cues.csv'), '--sfx', str(aud / 'sfx.csv'), '--tail', '0', '--tp', '-2.2', '--out', str(aud / 'mix.wav')], check=True); print(f'total {time.time() - t0:.0f}s')
