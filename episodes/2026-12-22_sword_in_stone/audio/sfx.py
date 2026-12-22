"""Sound effects for this episode, all synthesised here (numpy only). fx() returns the full-length stereo effects track.
Times are video seconds and mirror the shots in engine/episodes/sword_in_stone/scene*.js; change them together."""
import numpy as np
from orchestra import *  # noqa: F401,F403
import orchestra as O
S = O.S
LEN = 121.64
R = np.random.default_rng(23)


def n1(x, p=0.9):
    return S.norm(np.asarray(x, np.float32), p)


def smooth(n, hz_):
    """slow random curve, about hz_ changes a second"""
    k = max(2, int(n / SR * hz_) + 2); return np.interp(np.arange(n), np.linspace(0, n, k), R.normal(0, 1, k))


def ee(n, a, r):
    return env(n, a, r)


# ------------------------------------------------------------------ people
def voice(f0, dur, v1='a', v2=None, scale=1.0, breath=.1, jit=.012, tilt=2600):
    t = tt(dur); n = len(t); f = np.asarray(f0(t / dur), float) * (1 + jit * smooth(n, 18)); x = filt(polysaw(f, dur, R.random()), lp(tilt, 2)) + breath * R.normal(0, 1, n); y = formant(x.astype(np.float32), v1, scale)
    if v2:
        k = np.clip((t / dur - .15) / .5, 0, 1); k = k * k * (3 - 2 * k); y = y * (1 - k) + formant(x.astype(np.float32), v2, scale) * k
    return n1(y)


PEOPLE = [(128, 1.0), (150, 1.0), (236, 1.14), (172, 1.03), (268, 1.17), (345, 1.32), (112, .95), (205, 1.1), (300, 1.22), (390, 1.36)]


def crowd(kind, n=14, spread=.25, dur=1.2):
    out = np.zeros((int((dur + spread + .8) * SR), 2), np.float32)
    for i in range(n):
        b, sc = PEOPLE[i % 10]; b *= 1 + R.normal(0, .06); d = dur * (0.7 + .5 * R.random()); t0 = R.random() * spread; pan = R.uniform(-.85, .85)
        if kind == 'cheer': x = voice(lambda u: b * (1.25 + .75 * np.sin(np.pi * np.minimum(1, u * 1.25)) ** 1.2 + .02 * np.sin(38 * u)), d, 'e', 'a', sc); x *= ee(len(x), .05, .3)
        elif kind == 'scream': x = voice(lambda u: b * (1.7 + .6 * np.sin(np.pi * np.minimum(1, u * 1.6)) + .05 * np.sin(TAU * 7 * d * u)), d, 'a', 'a', sc, .16); x *= ee(len(x), .04, .35)
        elif kind == 'heave': x = voice(lambda u: b * (1.35 - .35 * u), .3, 'e', 'i', sc, .15); x *= ee(len(x), .02, .16)
        elif kind == 'strain': x = voice(lambda u: b * (1.1 + .25 * u + .03 * np.sin(60 * u)), d, 'i', 'e', sc, .22); x *= ee(len(x), .06, .1)
        elif kind == 'gasp': x = formant(R.normal(0, 1, int(.42 * SR)).astype(np.float32), 'a', sc) * np.linspace(0, 1, int(.42 * SR)) ** 1.4; x = S.fade(n1(x), .01, .04)
        elif kind == 'ooh': x = voice(lambda u: b * (1.1 + .5 * np.sin(np.pi * u)), d, 'u', 'o', sc); x *= ee(len(x), .12, .35)
        elif kind == 'oof': x = voice(lambda u: b * (1.4 - .7 * u), .2, 'u', None, sc, .3); x *= ee(len(x), .008, .12)
        elif kind == 'laugh':
            r = 4.8 + R.random() * 1.6; x = voice(lambda u: b * (1.55 - .35 * u) * (1 + .18 * np.exp(-((u * d * r) % 1) / .25)), d, 'a', 'e' if i % 3 else 'a', sc, .3); q = (tt(d)[:len(x)] * r) % 1; x = x * np.exp(-q / .28) * np.clip(q / .06, 0, 1) * ee(len(x), .02, .3)
        else: x = voice(lambda u: b * (1 + .1 * np.sin(TAU * (1.3 * u + R.random()))), d, 'o', 'e', sc, .1) * np.clip(smooth(int(d * SR), 6), 0, 1)                     # murmur
        x = ste(x, pan); j = int(t0 * SR); out[j:j + len(x)] += x[:len(out) - j]
    m = np.abs(out).max(); return out / m * .9


def steps(dur, n, grow=None):
    out = np.zeros((int((dur + .2) * SR), 2), np.float32)
    for _ in range(n):
        d = .07; x = (S.lowpass(S.noise(d), 420 + 500 * R.random()) * S.env_exp(int(d * SR), .014) * 2 + S.bandpass(S.noise(d), 2200, 1) * S.env_exp(int(d * SR), .006) * .6); u = R.random(); g = (.4 + .6 * R.random()) * (grow(u) if grow else 1); x = ste(x * g, R.uniform(-.8, .8)); j = int(u * dur * SR); out[j:j + len(x)] += x
    return out / np.abs(out).max() * .9


# ------------------------------------------------------------------ the dragon
def beast(f0, dur, v1='a', v2='o', scale=.62, rough=.5, rate=27, breath=.25, drive=2.2):
    t = tt(dur); n = len(t); f = np.asarray(f0(t / dur), float) * (1 + .015 * smooth(n, 14)); x = polysaw(f, dur) + .8 * polysaw(f * .502, dur, .3) + breath * R.normal(0, 1, n); x *= 1 - rough * (.5 + .5 * np.sin(TAU * rate * t + 2 * smooth(n, 9)))
    y = formant(x.astype(np.float32), v1, scale); k = np.clip(t / dur * 1.4 - .3, 0, 1); y = y * (1 - k) + formant(x.astype(np.float32), v2, scale) * k; return n1(S.soft_clip(n1(y, 1), drive))


def roar_big():
    d = 1.5; y = beast(lambda u: 62 + 62 * np.sin(np.pi * np.minimum(1, u * 1.2)) ** .8, d, 'a', 'a', .7, .55, 31, .5, 3.5); z = beast(lambda u: 210 + 160 * np.sin(np.pi * np.minimum(1, u * 1.3)), d, 'a', 'e', 1.0, .7, 43, .6, 3); n = S.sweep_filter(S.noise(d), lambda q: 500 + 1500 * np.sin(np.pi * min(1, q / d)), .8)
    x = (y + .42 * z + .35 * n1(n)) * ee(len(y), .06, .5); s = np.sin(TAU * np.cumsum(48 + 14 * np.sin(np.pi * tt(d) / d)) / SR) * ee(int(d * SR), .05, .5); return n1(S.reverb(n1(x + .6 * s), 2.2, .3, 3500))


def sob(k=0):
    d = [.62, .5, .42, .36][k % 4]; b = [372, 350, 330, 300][k % 4]; x = beast(lambda u: b * (1.18 - .42 * u) * (1 + .05 * np.sin(TAU * 6.5 * d * u)), d, 'a', 'o', .82, .12, 20, .12, 1.4); return x * ee(len(x), .05, .2)


def whimper(b=520, d=.42):
    t = tt(d); u = t / d; f = b * (1 + .22 * np.sin(np.pi * np.minimum(1, u * 1.6)) - .25 * u) * (1 + .02 * np.sin(TAU * 7 * t)); p = TAU * np.cumsum(f) / SR; x = np.sin(p) + .4 * np.sin(2 * p) + .15 * np.sin(3 * p) + .06 * R.normal(0, 1, len(t)); return n1(S.lowpass(x.astype(np.float32), 3000) * ee(len(t), .04, .16), .8)


def yelp(b=250, d=.42):
    x = beast(lambda u: b * (1 + 1.15 * np.sin(np.pi * np.minimum(1, u * 1.35)) ** .8), d, 'o', 'i', .85, .15, 22, .1, 1.6); return x * ee(len(x), .02, .18)


def purr(d=1.1):
    t = tt(d); p = np.exp(-((t * 25) % 1) / .16); x = S.lowpass((p * (np.sin(TAU * 82 * t) + .8 * R.normal(0, 1, len(t)))).astype(np.float32), 420); return n1(x * ee(len(t), .15, .3), .8)


def chirp(d=.34):
    x = beast(lambda u: 210 + 330 * u ** 1.5, d, 'u', 'i', .8, .5, 24, .1, 1.3); return x * ee(len(x), .04, .1)


def snore_in(d=.95):
    t = tt(d); r = np.exp(-((t * (19 + 5 * t / d)) % 1) / .22); x = S.bandpass(S.noise(d), 330, 1.1) * 1.5 + S.bandpass(S.noise(d), 900, 2) * .4; return n1((x * r + .35 * np.sin(TAU * 58 * t) * r) * (t / d) ** .9 * ee(len(t), .05, .07), .9)


def snore_out(d=.85):
    t = tt(d); w = np.sin(TAU * np.cumsum(760 - 330 * t / d + 20 * np.sin(TAU * 6 * t)) / SR) * .28; x = S.bandpass(S.noise(d), 520, .9); return n1((n1(x) * .8 + w) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .8, .8)


# ------------------------------------------------------------------ things
def shing(d=.9, base=2700):
    t = tt(d); x = sum(a * np.sin(TAU * base * r * t * (1 + .01 * t)) * np.exp(-t / k) for r, a, k in [(1, .5, .3), (1.47, .4, .25), (1.92, .35, .2), (2.56, .25, .15), (3.1, .2, .1)]); x += S.highpass(S.noise(d), 5000) * np.exp(-t / .05) * .6; return n1(S.fade(x.astype(np.float32), .004, .1), .8)


def clink(p=1.0, d=.5):
    t = tt(d); return n1(S.fade(sum(a * np.sin(TAU * f * p * t) * np.exp(-t / k) for f, a, k in [(1480, .6, .16), (2210, .5, .13), (3170, .4, .1), (4420, .3, .07), (5860, .2, .05)]).astype(np.float32), .0008, .05), .8)


def rip(d=.42):
    t = tt(d); q = (np.cumsum(70 + 150 * t / d) / SR) % 1; x = S.bandpass(S.noise(d), 3400, .8) * (np.exp(-q / .25) * .8 + .2); return n1(x * np.linspace(.5, 1, len(t)) * ee(len(t), .004, .03) + .4 * S.bandpass(S.noise(d), 900, 1) * ee(len(t), .01, .05))


def creak(d=1.25):
    t = tt(d); q = np.cumsum(16 + 46 * (t / d) ** 1.6 + 5 * smooth(len(t), 9)) / SR; k = np.diff(np.floor(q), prepend=0) > 0; x = np.zeros(len(t), np.float32); x[k] = .6 + .4 * R.random(int(k.sum())); y = filt(x, lambda f: np.exp(-.5 * ((f - 640) / 90) ** 2) + .8 * np.exp(-.5 * ((f - 1150) / 120) ** 2) + .4 * np.exp(-.5 * ((f - 2100) / 200) ** 2)); return n1(y * (.35 + .65 * t / d))


def snap():
    d = .5; t = tt(d); return n1(S.highpass(S.noise(d), 1800) * np.exp(-t / .006) * 1.6 + S.bandpass(S.noise(d), 900, .8) * np.exp(-t / .03) + np.sin(TAU * np.cumsum(60 + 160 * np.exp(-t / .02)) / SR) * np.exp(-t / .07) * .8, .98)


def cork():
    """the 'pok' of the sword leaving the hill"""
    d = .3; t = tt(d); f = 330 + 900 * np.clip(t / .06, 0, 1) ** 1.5; x = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-np.maximum(0, t - .045) / .014) * np.clip(t / .004, 0, 1); x += S.bandpass(S.noise(d), 1300, .9) * np.exp(-t / .008) * .7; return n1(S.reverb(x.astype(np.float32), .7, .22), .98)


def buzzer(d=.42):
    return n1(S.lowpass(S.square(118, d) + S.square(124.5, d), 1900) * ee(int(d * SR), .005, .04), .7)


def scratch():
    d = .3; x = S.sweep_filter(S.noise(d), lambda q: 700 + 3400 * abs(np.sin(np.pi * 1.6 * q / d)), 2.2); return n1(x * ee(len(x), .005, .06), .9)


def tape(d=.8):
    t = tt(d); x = np.zeros(len(t))
    for i in range(7): x += np.sin(TAU * np.cumsum(900 + 420 * i + 700 * smooth(len(t), 24) + 900 * t / d) / SR) * (.5 + .5 * np.sin(TAU * (17 + 3 * i) * t + i))
    return n1(S.highpass(x.astype(np.float32), 500) * .16 + S.whoosh(d, 700, 5200, 1.1)[:len(t)] * .7, .8)


def rocks(d, rate=14, low=1.0):
    n = int(d * SR); x = S.lowpass(S.noise(d), 95, 3) * 7 * low * (1 + .35 * smooth(n, 7)) + S.bandpass(S.noise(d), 210, 1) * .5; x = np.asarray(x, np.float32)
    for _ in range(int(d * rate)): k = .05 + .08 * R.random(); S.place(x, S.bandpass(S.noise(k), 380 + 1300 * R.random(), 1.6) * S.env_exp(int(k * SR), .012) * 2.4, R.random() * (d - .1), .3 + .7 * R.random())
    return n1(x)


def boom():
    d = 2.6; t = tt(d); x = S.lowpass(S.noise(d), 700) * np.exp(-t / .35) * 1.6 + S.lowpass(S.noise(d), 3000) * np.exp(-t / .07) + np.sin(TAU * np.cumsum(34 + 70 * np.exp(-t / .06)) / SR) * np.exp(-t / .5) * 1.8; x = np.asarray(x, np.float32)
    for _ in range(46): k = .06 + .1 * R.random(); S.place(x, S.bandpass(S.noise(k), 300 + 1100 * R.random(), 1.4) * S.env_exp(int(k * SR), .016) * 2, .15 + 1.6 * R.random() ** 1.3, .25 + .6 * R.random())
    return n1(S.soft_clip(n1(x, 1), 2.4), .98)


def wind(d, g=1):
    n = int(d * SR); x = S.sweep_filter(S.noise(d), lambda q: 480 + 190 * np.sin(1.7 * q) + 90 * np.sin(4.1 * q), 3.2); return n1(x * (.65 + .35 * np.sin(TAU * .4 * tt(d))) * ee(n, .5, .6), .6) * g


def crickets(d):
    x = np.zeros(int(d * SR), np.float32); c = np.sin(TAU * 4350 * tt(.018)).astype(np.float32) * np.hanning(int(.018 * SR)).astype(np.float32); c2 = np.sin(TAU * 3700 * tt(.02)).astype(np.float32) * np.hanning(int(.02 * SR)).astype(np.float32); q = .1
    while q < d - .3: [S.place(x, c, q + i * .034, .8) for i in range(3)]; [S.place(x, c2, q + .31 + i * .04, .45) for i in range(2)]; q += .56 + .1 * R.random()
    return x


def birds(d, n=5):
    x = np.zeros(int(d * SR), np.float32)
    for i in range(n):
        q = (i + .5 * R.random()) * d / n
        for j in range(2 + int(3 * R.random())): k = .06 + .05 * R.random(); f = 3100 + 1500 * R.random(); S.place(x, S.sine(S.glide(f, f * (.75 + .6 * R.random()), k), k) * np.hanning(int(k * SR)).astype(np.float32), q + j * .11, .5)
    return x


def splash(d, dens=26):
    x = S.bandpass(S.noise(d), 3000, .7) * (.7 + .3 * smooth(int(d * SR), 9)); x = np.asarray(x * .6, np.float32)
    for _ in range(int(d * dens)): k = .05; f = 500 + 900 * R.random(); S.place(x, S.sine(S.glide(f, f * 2.1, k), k) * S.env_exp(int(k * SR), .012), R.random() * max(.01, d - .1), .9 * R.random())
    return n1(x * ee(len(x), .06, .25), .8)


def plop(f=620):
    k = .09; return n1(S.fade(S.sine(S.glide(f, f * 2.3, k), k) * S.env_exp(int(k * SR), .022), .002, .01), .8)


def flap(d=.62):
    t = tt(d); return n1(S.sweep_filter(S.noise(d), lambda q: 170 + 520 * np.sin(np.pi * min(1, q / d)), .9) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 + np.sin(TAU * 52 * t) * np.exp(-((t - d * .5) / .07) ** 2) * .4, .85)


def whistle(f0, f1, d, wob=0):
    t = tt(d); return n1(np.sin(TAU * np.cumsum(f0 * (f1 / f0) ** (t / d) * (1 + wob * np.sin(TAU * 6.5 * t))) / SR) * ee(len(t), .02, .08), .7)


def rattle(d, r0=15):
    x = np.zeros(int(d * SR), np.float32); q = 0; i = 0
    while q < d - .06: S.place(x, O.wood(1350 if i % 2 else 1050), q, .7 + .3 * R.random()); q += 1 / (r0 + 2 * np.sin(i)); i += 1
    return x


def pops(n, d):
    x = np.zeros((int((d + .3) * SR), 2), np.float32)
    for i in range(n): y = ste(S.norm(S.bandpass(S.noise(.09), 1500 + 900 * R.random(), .7) * S.env_exp(int(.09 * SR), .01) + S.pop(300, 900, .09)[:int(.09 * SR)] * .5, .8), R.uniform(-.8, .8)); j = int(R.random() ** 1.5 * d * SR); x[j:j + len(y)] += y
    return x


# ------------------------------------------------------------------ the track
def fx():
    tr = np.zeros((int((LEN + .01) * SR), 2), np.float32)

    def put(t, x, g=.5, pan=0.0):
        x = ste(x, pan) if x.ndim == 1 else x; i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        j = min(len(tr), i + len(x)); tr[i:j] += x[:j - i] * g
    sh = lambda b=2300, d=1.0, seed=1: S.shimmer(d, b, 26, seed)
    # 1 hook
    put(.0, S.reverb(shing(1.0), 1.4, .3), .34); put(.34, sh(2600), .26, .3); put(1.24, sh(2200, .9, 2), .24, -.3)
    for t in (2.25, 2.72, 3.18): put(t, crowd('strain', 2, .04, .38), .20)
    put(4.74, cork(), .75); put(4.78, S.magic_sweep(1.0), .34); put(5.0, sh(2000, 1.1, 5), .3)
    put(5.88, crowd('gasp', 8, .1), .3); put(5.92, crowd('scream', 16, 1.3, .9), .36); put(5.95, steps(2.6, 130, lambda u: .4 + .8 * u), .45); put(8.05, S.growl(.6), .4)
    put(8.6, tape(), .62)
    # 2 village
    put(9.5, birds(5.5, 6), .10, .4); put(14.5, sh(2500, .9, 3), .2); put(15.44, sh(2900, .8, 4), .2); put(18.42, sh(2300, 1.1, 6), .3); put(18.9, clink(1.1), .16, .3)
    put(19.6, crowd('murmur', 9, .6, 1.8), .14); put(19.7, steps(2.2, 34), .16)
    # 3 comic attempts
    for t in (22.12, 22.98): put(t, crowd('strain', 1, 0, .4), .26, -.2)
    put(23.4, S.slip(), .34); put(23.74, S.thud(), .7); put(23.76, clink(.6), .4, .2); put(23.95, clink(.72), .24, .3)
    for t in (25.62, 26.12, 26.62): put(t, crowd('strain', 1, 0, .42), .26, .1)
    put(26.97, rip(), .95); put(27.36, wood(700), .35)
    put(27.65, sh(2700, .8, 8), .2); put(28.4, S.zap(.34), .3, -.2); put(28.72, clink(1.5), .5, .2); put(28.8, S.whoosh(.3, 2600, 700), .4); put(29.06, S.roar(.95), .5); put(29.1, crowd('scream', 1, 0, .8), .2); put(29.96, S.hiss(.8), .42); put(29.97, S.pop(240, 620, .12), .5)
    for k in range(5): put(30.5 + .645 * k, crowd('heave', 15, .07), .34 + .03 * k); put(30.6 + .645 * k, steps(.25, 16), .22)
    put(33.58, creak(), .85); put(33.6, crowd('strain', 9, .1, 1.15), .2); put(34.84, snap(), 1.0); put(34.9, S.whoosh(.45, 3200, 400), .5); put(34.92, crowd('scream', 13, .2, .7), .42)
    for i, t in enumerate((35.12, 35.3, 35.44, 35.62, 35.8, 36.02, 36.26)): put(t, S.thud(.35), .55 - .04 * i, (-1) ** i * .5); put(t + .02, crowd('oof', 2, .05), .24)
    put(35.6, S.boing(), .26, .4); put(36.4, clink(.9), .2, -.4)
    # night: the hill snores
    put(36.9, crickets(4.8), .085, .3)
    for p, g in ((38.66, .72), (40.79, 1)): put(p - .92, snore_in(), .62 * g, .1); put(p + .1, snore_out(), .40 * g, .1)
    put(38.0, steps(1.7, 5), .16); put(40.9, rattle(.62, 17), .14, -.2)
    # 4 Ohm looks closer
    put(43.18, crowd('laugh', 14, .35, 1.25), .34); put(45.2, crowd('laugh', 5, .5, .8), .10); put(46.7, steps(1.0, 4), .16)
    put(49.5, S.whoosh(.5, 500, 1500), .14); put(50.3, S.ding(), .34)
    for t in (50.94, 51.7): put(t, crowd('strain', 1, 0, .5), .24)
    put(52.95, buzzer(), .5); put(54.28, S.pop(500, 1200, .09), .4); put(54.4, S.sweep_filter(S.noise(1.75), lambda q: 2200 + 900 * q, 2.5) * ee(int(1.75 * SR), .3, .1), .10)
    put(56.84, cork(), 1.0); put(57.46, S.magic_sweep(1.1), .5); put(57.5, S.reverb(shing(1.0, 2500), 1.6, .35), .42); put(57.9, sh(2100, 1.2, 11), .3)
    # 5 party ... then the hill opens its eye
    put(58.98, crowd('cheer', 20, .3, 1.5), .55); put(59.02, pops(9, .5), .4); put(60.2, crowd('cheer', 14, .5, 1.1), .30); put(61.44, scratch(), .8)
    put(62.0, rocks(2.4, 12) * ee(int(2.4 * SR), .5, .2), .55); put(63.0, rattle(1.1, 12), .10, .4); put(64.3, rocks(1.2, 22), .55); put(64.4, crowd('gasp', 9, .15), .24)
    put(65.12, S.crunch(4), .6, .3); put(65.42, S.thud(.6), .8, .3); put(65.6, rocks(.6, 40, .4), .35, .3)
    put(65.98, S.splat(), .24, .2); put(66.02, S.reverb(shing(.8, 1900), 1.6, .4), .32); put(66.3, S.growl(.75), .5)
    put(67.1, rocks(1.7, 26) * np.linspace(.4, 1.2, int(1.7 * SR)), .75); put(68.7, boom(), 1.0); put(69.0, crowd('scream', 12, .5, .9), .22); put(69.86, roar_big(), 1.0)
    # 6 everybody is gone
    for i in range(7): put(73.2 + i * .035, S.whoosh(.24, 700, 4200), .34, -.8 + i * .27)
    put(73.26, S.pop(260, 900, .1), .4); put(73.76, clink(1.0), .5); put(73.95, clink(1.06), .3); put(74.08, clink(.97), .2); put(73.4, wind(4.0), .22)
    q = 74.24
    for i in range(17): put(q, clink(.93 + .05 * (i % 3), .3), .24 * (1 - i / 22), .25 + .01 * i); q += .13 * .93 ** i + .018
    put(77.3, S.whoosh(1.5, 110, 420, 1.0), .6); put(77.9, S.growl(.9), .55); put(78.95, S.thud(.7), .5); put(79.2, creak(.6), .28); put(79.3, beast(lambda u: 74 + 24 * u, .95, 'a', 'a', .6, .7, 21, .9, 2) * ee(int(.95 * SR), .15, .3), .42)
    put(80.62, S.reverb(shing(.9, 2400), 1.5, .3), .46); put(81.25, sh(2700, .7, 14), .28); put(81.97, whistle(980, 420, .42), .12); put(82.3, rattle(1.2, 15), .16)
    # 7 it cries
    put(83.6, beast(lambda u: 95 + 40 * u, .9, 'o', 'u', .7, .6, 16, .3, 1.4) * ee(int(.9 * SR), .3, .1), .30)
    for t, k, g in ((84.76, 0, .62), (85.28, 1, .34), (85.96, 2, .34), (86.42, 3, .30)): put(t, sob(k), g)
    put(84.8, splash(.86), .24); put(85.6, splash(1.4), .11); [put(85.75 + i * .16, plop(520 + 70 * (i % 4)), .16, (-1) ** i * .5) for i in range(7)]
    for i, t in enumerate((87.345, 87.77, 88.12)): put(t, S.thud(.4), .5); put(t + .03, chirp(), .28 if i < 2 else 0)
    put(88.2, S.reverb(shing(1.0, 2600), 1.6, .35), .34); put(88.7, sh(2500, .8, 15), .22, .2); put(89.7, sh(2100, .8, 16), .2, -.2)
    put(90.95, S.whoosh(.9, 150, 600, 1.0), .4); put(92.42, S.whoosh(.2, 900, 3800), .5); put(92.62, S.pop(900, 1900, .06), .55); put(93.0, S.pop(420, 1050, .09), .6); put(93.05, S.boing(.4), .22)
    put(93.78, crickets(1.9), .07); put(93.80, snore_out(.62), .26); put(94.72, snore_in(.92), .5); put(95.22, whimper(430, .4), .14); put(96.08, yelp(215, .55), .19)
    for t in (96.8, 97.45): put(t, crowd('strain', 2, .05, .5), .20)
    put(98.14, crowd('heave', 12, .07), .24); put(98.78, crowd('heave', 12, .07), .24); put(99.74, yelp(250, .4), .24); put(100.46, yelp(300, .5), .24)
    put(100.8, S.shimmer(1.2, 1900, 22, 17), .16); put(102.15, purr(1.4), .42); put(102.75, chirp(.4), .2); [put(102.62 + i * .17, S.pop(700 + 120 * i, 1300 + 160 * i, .06), .20, (-1) ** i * .3) for i in range(4)]
    # 8 friends
    put(105.7, S.whoosh(.5, 500, 1700), .34); put(106.29, clink(.9), .5, .2); put(106.32, sh(2400, .8, 18), .22, .2); put(106.42, chirp(.38), .3, .2); [put(106.95 + i * .17, S.pop(700 + 120 * i, 1300 + 160 * i, .06), .20, .2) for i in range(4)]
    put(108.0, S.thud(.8), .85); put(108.02, S.crunch(2), .2); put(108.2, crowd('ooh', 6, .2, .7), .20)
    put(109.0, S.whoosh(.9, 220, 1500, .9), .5); put(109.1, wind(12.5), .24)
    for i, t in enumerate(np.arange(109.33, 121.3, 1.2083)): put(t - .31, flap(), .46 if t < 112.5 else .30, -.2 + .1 * (i % 5))
    put(110.7, voice(lambda u: 235 * (1.2 + .8 * np.sin(np.pi * np.minimum(1, u * 1.2))), .95, 'u', 'u', 1.08) * ee(int(.95 * SR), .06, .3), .16)                                     # woohoo
    put(112.12, whistle(900, 420, .46, .03), .22); [put(t, whistle(520 + 60 * i, 420, .3, .07), .10) for i, t in enumerate((113.7, 114.3))]
    put(115.7, S.ding(), .30); put(116.24, S.whoosh(1.0, 260, 1500, 1.0), .42); put(117.62, S.reverb(shing(1.0, 2500), 1.5, .3), .5); put(117.66, S.boing(.7), .42)
    put(118.42, whimper(470, .42), .20); put(119.62, whimper(520, .5), .24); put(120.0, S.pop(520, 1300, .08), .5); put(121.06, S.reverb(shing(.55, 2700), .5, .2), .34); put(121.2, sh(2600, .5, 1), .26, .3)
    return tr[:int(LEN * SR)]
