"""FLAT STYLE — the sound of the fights. Everything is made with ohm_synth.py (numpy only, the channel's own sounds, free for commercial use).

    import sound as F
    F.setup(audio_folder, seconds)          # reads audio_folder/events.json (node render.mjs events episode.html audio/events.json)
    F.run(music)                            # music() -> A.Bus; writes music.wav, sfx_bed.wav, mix.wav (exactly `seconds` long)

The band (instruments, motifs, room, limiter, mix) is the one of the series (EP.1-3). New here: dry, short, close fight sounds.
The picture gives every sound its moment: contacts from s.fx(..., sfx), steps and slides from the feet, the air in front of a blow from the arm or leg.
Event names: dash swing block hit heavy huge clash slam stomp thump grab jump blade chain power + step slide strike (automatic);
powers and places: shot boomS boom far bolt rock rockhit quake dome domehit wall glass wave light title slow dark cloak gate gateout brake crowd,
and with the length of the picture's effect: ignite charge beam grav sun storm ribbon (a hero's name in the event gives him his own voice and note).
"""
import importlib.util, json, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
_sp = importlib.util.spec_from_file_location('band', ROOT / 'episodes/2026-12-23_stickman_series_ep3/audio/band.py')
band = importlib.util.module_from_spec(_sp); sys.modules['band'] = band; _sp.loader.exec_module(band)
A, E, S, SR, rg = band.A, band.E, band.S, band.SR, band.rg
boom, sub, swish, beam, crackle, reverse, drop = A.boom, A.sub, A.swish, A.beam, A.crackle, A.reverse, A.drop


def tail(x, sec=0.05):
    """The last moment of a sound goes down to zero: a tail that just stops is heard as a click."""
    x = np.array(x, dtype=np.float32); n = min(x.shape[-1] // 7, int(sec * SR))
    if n > 1: x[..., -n:] *= np.cos(np.linspace(0, np.pi / 2, n, dtype=np.float32)) ** 2
    return x


def head(x, sec=0.001):
    """... and it does not begin with a step either (one millisecond: the blow stays hard)."""
    n = int(sec * SR); x[..., :n] *= np.linspace(0, 1, n, dtype=np.float32); return x


mixd = lambda d, *parts: tail(A.mixd(d, *((tail(x), t, g) for x, t, g in parts)), 0.012)
nz, env, hump, ramp, burst, swell, wind, energy, debris, metal, flap = (getattr(A, k) for k in 'nz env hump ramp burst swell wind energy debris metal flap'.split())
blank = lambda sec: np.zeros(int(sec * SR), dtype=np.float32)
EV, AUD, SEC = [], None, 0.0


def setup(aud, sec):
    """The series' builder works with one global length: set it to this film."""
    global EV, AUD, SEC
    AUD, SEC = Path(aud), sec; EV = sorted(json.loads((AUD / 'events.json').read_text())['events'], key=lambda e: e['t'])
    for m in (A, E): m.AUD, m.EV, m.TOTAL, m.N, m.blank = AUD, EV, sec, int(round(sec * SR)), (lambda s=sec: np.zeros(int(round(s * SR)), dtype=np.float32))


# ================================================================ building blocks
def air(d, lo, hi, pk=0.75, q=1.1, p=2.2):
    """Air in front of a fist: grows until pk * d (there the blow lands), then breaks off."""
    a = pk * d; t = S.t_(d); x = S.sweep_filter(S.noise(d), lambda u: lo * (hi / lo) ** min(1, u / a) if u < a else hi * (0.35 ** ((u - a) / (d - a + 1e-6))), q, 0.004)
    return nz(x * np.where(t < a, (t / a) ** p, np.exp(-(t - a) / (0.22 * (d - a) + 0.004))))


def links(n, d, seed=1, f=1500, a=1.0, b=1.0):
    r = rg(seed); x = blank(d)
    for _ in range(n):
        k, L = f * r.uniform(0.7, 1.5), r.uniform(0.04, 0.12); c = sum(S.sine(k * q, L) * env(L, L / 4) / (1 + 0.6 * i) for i, q in enumerate((1, 1.58, 2.76)))
        S.place(x, S.place(c.astype(np.float32), S.highpass(S.noise(0.008), 3000) * env(0.008, 0.002), 0, 0.8), r.beta(a, b) * (d - L), r.uniform(0.25, 1))
    return nz(x)


def knock(v=0, low=1.0, hard=1.0):
    """Forearm on forearm: short and dry."""
    r = rg(300 + v); f = r.uniform(0.88, 1.14) * low
    return nz(S.soft_clip(mixd(0.2, (S.sine(S.glide(290 * f, 105 * f, 0.09), 0.09) * env(0.09, 0.02), 0, 0.6), (burst(0.06, 900 * f, 0.9, 0.013), 0, 1.35), (burst(0.05, 2100 * f, 0.8, 0.008), 0, 0.7), (S.highpass(S.noise(0.014), 2800) * env(0.014, 0.0035), 0, 0.75 * hard), (S.lowpass(S.noise(0.18), 1300) * env(0.18, 0.034), 0, 0.3)), 2.2))


def fist(v=0, low=1.0, hard=1.0):
    """Fist or foot in a body: a deep push with a slap on it."""
    r = rg(320 + v); f = r.uniform(0.9, 1.12) * low
    return nz(S.soft_clip(mixd(0.36, (S.sine(S.glide(185 * f, 50 * f, 0.2), 0.2) * env(0.2, 0.062), 0, 1.25), (burst(0.09, 1550 * f, 0.7, 0.017), 0, 1.15 * hard), (burst(0.14, 560 * f, 0.8, 0.032), 0, 0.85), (S.highpass(S.noise(0.01), 3500) * env(0.01, 0.0025), 0, 0.5 * hard), (S.lowpass(S.noise(0.34), 700) * env(0.34, 0.07), 0, 0.4)), 2.6))


def scrape(d, p, v=0):
    """A shoe over stone."""
    r = rg(340 + v); t = S.t_(d); g = 0.65 + 0.35 * np.sign(np.sin(2 * np.pi * r.uniform(31, 47) * t + 2 * np.sin(9 * t)))
    return nz(S.sweep_filter(S.noise(d) * g, lambda u: r.uniform(0.97, 1.03) * (1900 - 1000 * u / d) * (0.8 + 0.25 * p), 0.8, 0.008) * np.minimum(1, t / 0.018) * (1 - t / d) ** 0.8)


def flameloop(d):
    t = S.t_(d); return S.fade(nz(mixd(d, (nz(S.bandpass(S.noise(d), 520, 0.6) * (0.65 + 0.35 * np.sin(2 * np.pi * 11 * t + 2 * np.sin(5 * t)))), 0, 1.0), (nz(S.bandpass(S.noise(d), 2400, 0.8) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 7.3 * t)))), 0, 0.35), (crackle(int(34 * d), d), 0, 0.4), (nz(S.sine(S.glide(82, 164, d), d) + 0.5 * S.sine(S.glide(123.6, 247, d), d)), 0, 0.5)) * (0.45 + 0.55 * ramp(d, 0.8))), 0.03, 0.04)


# ================================================================ one recipe per event: (level, number of takes, time of the contact inside the sound, recipe(take))
R = {
    'block': (0.7, 6, 0, lambda v: mixd(0.42, (knock(v), 0, 1), (fist(v, 1.35, 0.6), 0, 0.28), (burst(0.3, 1500, 0.6, 0.05), 0.004, 0.12))),
    'hit': (0.85, 5, 0, lambda v: mixd(0.6, (fist(v), 0, 1), (sub(0.5, 120, 40), 0, 0.35))),
    'heavy': (1.05, 5, 0, lambda v: mixd(1.3, (fist(10 + v, 0.86, 1.1), 0, 1.1), (boom(1.2, 0.75), 0, 0.62), (swish(0.34, 3200, 260), 0.015, 0.3), (debris(4, 0.7, 350 + v), 0.05, 0.12))),
    'huge': (1.5, 2, 0, lambda v: mixd(3.0, (fist(20 + v, 0.72, 1.2), 0, 1.0), (boom(2.8, 1.6), 0, 1.25), (E.distort(burst(0.4, 420, 0.7, 0.09), 3), 0, 0.5), (S.whoosh(1.1, 4800, 150, 0.9), 0.01, 0.5), (S.roar(1.4), 0.02, 0.3), (metal(104, 1.8, 352 + v), 0, 0.2), (debris(14, 1.8, 354 + v, 1.4), 0.1, 0.25))),
    'clash': (1.05, 3, 0, lambda v: mixd(1.4, (knock(20 + v, 0.8, 1.2), 0, 1.1), (fist(30 + v, 0.8), 0, 0.6), (boom(1.2, 0.7), 0, 0.6), (metal(390 + 50 * v, 0.9, 356 + v), 0, 0.13), (swish(0.5, 4200, 240), 0.01, 0.35))),
    'slam': (1.25, 3, 0, lambda v: mixd(1.9, (boom(1.7, 1.0), 0, 1.0), (fist(40 + v, 0.62, 0.8), 0, 0.8), (S.crunch(3), 0, 0.35), (debris(18, 1.6, 360 + v, 1.3), 0.02, 0.5))),
    'stomp': (0.92, 3, 0, lambda v: mixd(1.2, (boom(1.0, 0.6), 0, 0.8), (knock(30 + v, 0.55, 0.8), 0, 0.8), (S.crunch(2), 0, 0.3), (debris(10, 1.0, 364 + v, 1.2), 0.02, 0.45))),
    'thump': (0.6, 3, 0, lambda v: mixd(0.6, (S.thud(0.4), 0, 1), (burst(0.2, 520, 0.7, 0.05), 0, 0.6), (debris(4, 0.5, 368 + v), 0.05, 0.25))),
    'grab': (0.7, 4, 0, lambda v: mixd(0.4, (burst(0.06, 1250 + 120 * v, 0.8, 0.013), 0, 1), (burst(0.14, 480, 0.8, 0.03), 0, 0.8), (S.thud(0.2), 0, 0.45), (burst(0.09, 2300, 0.8, 0.03), 0.045, 0.25))),
    'jump': (0.5, 3, 0.03, lambda v: mixd(0.5, (S.thud(0.2), 0.02, 0.7), (air(0.42, 240, 2600, 0.45, 1.0, 1.2), 0, 0.8), (flap(v, 0.4), 0.03, 0.25))),
    'dash': (0.62, 5, 0.03, lambda v: mixd(0.6, (S.thud(0.22), 0.02, 0.7), (air(0.5, 230 + 30 * v, 4300 + 300 * v, 0.34, 0.9, 1.2), 0, 1.0), (burst(0.2, 1500, 0.7, 0.05), 0.02, 0.3), (flap(v, 0.4), 0.05, 0.2))),
    'swing': (0.5, 6, 0.15, lambda v: air(0.3, 280 + 40 * v, 3000 + 260 * v, 0.5, 1.0, 1.8)),
    'blade': (0.84, 4, 0, lambda v: mixd(1.1, (metal((1480, 1710, 1320, 1890)[v], 0.9, 372 + v), 0, 0.75), (metal((2790, 3160, 2510, 3380)[v], 0.6, 376 + v), 0.002, 0.4), (knock(40 + v, 1.1), 0, 0.5), (S.bandpass(S.noise(0.14), 5200, 1.2) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 90 * S.t_(0.14)))) * ramp(0.14, 0.5)[::-1], 0, 0.3))),
    'chain': (0.84, 4, 0, lambda v: mixd(0.9, (metal(820 + 120 * v, 0.6, 380 + v), 0, 0.5), (links(16, 0.7, 384 + v, 1500, 1, 2.4), 0, 0.7), (knock(50 + v, 1.2), 0, 0.6), (S.highpass(S.noise(0.05), 2400) * env(0.05, 0.009), 0, 0.5))),
    'power': (0.62, 1, 0, lambda v: mixd(1.6, (swish(0.4, 220, 5200), 0, 0.6), (S.thud(0.4), 0, 0.6), (S.zap(0.5, 5), 0, 0.35), (S.roar(1.0), 0, 0.5))),
    'step': (0.2, 9, 0, lambda v: mixd(0.16, (S.sine(S.glide(130, 62, 0.09), 0.09) * env(0.09, 0.024), 0, 1), (burst(0.05, 1300 + 170 * v, 0.7, 0.011), 0, 0.6), (burst(0.07, 3600, 0.9, 0.012), 0.012, 0.15))),
}


# ================================================================ powers. Every hero has one note (E minor) and one voice; RAVEN's power is low, rough and always a little out of tune
NOTE = dict(BLUE=64, RED=57, CYAN=76, PURPLE=62, VIOLET=59, GOLD=72, GREEN=67, PINK=71, WHITE=74, ORANGE=69, REAPER=70)
ding = lambda m, d=1.0: S.bell(S.mtof(m), d)
tone = lambda m, d, cut=1500, att=0.04: nz(S.lowpass(S.saw(S.mtof(m) * 0.997, d) + S.saw(S.mtof(m) * 1.003, d), cut) * S.adsr(int(d * SR), att, 0.2, 0.7, d * 0.4))


def whirl(d, hz, lo, hi, seed=1):
    """Something turns: air that passes hz times per second."""
    w = lambda u: 0.5 - 0.5 * np.cos(2 * np.pi * hz * u + seed); return nz(S.sweep_filter(S.noise(d), lambda u: lo * (hi / lo) ** w(u), 1.1) * (0.3 + 0.7 * w(S.t_(d))))


def murmur(d, seed=1, n=9):
    """Frightened people: vowels without words."""
    r = rg(seed); x = blank(d)
    for _ in range(int(n * d)):
        L = r.uniform(0.12, 0.35); f = r.uniform(130, 300); v = S.saw(S.glide(f, f * r.uniform(0.9, 1.25), L), L); a, b = r.choice(((730, 1090), (530, 1840), (570, 840), (440, 1020)))
        S.place(x, (S.bandpass(v, a, 5) + 0.6 * S.bandpass(v, b, 7)) * np.hanning(int(L * SR)), r.uniform(0, d - L), r.uniform(0.2, 1))
    return S.fade(nz(x), 0.1, 0.4)


def runners(n, d, seed=1):
    r = rg(seed); x = blank(d); [S.place(x, mixd(0.16, (S.thud(0.14), 0, 0.8), (burst(0.06, r.uniform(1400, 2600), 0.7, 0.015), 0, 0.6)), r.uniform(0, d - 0.17), r.uniform(0.3, 1)) for _ in range(n)]; return nz(x)


VOICE = {
    'BLUE': lambda d: mixd(d, (S.zap(d, 5), 0, 0.7), (tone(64, d, 2600), 0, 0.4)), 'RED': lambda d: mixd(d, (S.roar(d), 0, 0.7), (E.distort(tone(40, d, 900), 3), 0, 0.5)),
    'CYAN': lambda d: mixd(d, *[(swish(0.18, 900, 7000), u, 0.5) for u in np.arange(0, max(0.1, d - 0.2), 0.1)], (S.zap(d, 11), 0, 0.3)), 'PURPLE': lambda d: mixd(d, (S.sine(S.glide(70, 140, d), d) * hump(d, 0.6), 0, 0.8), (debris(int(10 * d) + 2, d, 17), 0, 0.5), (tone(50, d, 1100), 0, 0.4)),
    'VIOLET': lambda d: mixd(d, (links(int(26 * d), d, 19), 0, 0.8), (tone(47, d, 1300), 0, 0.45)), 'GOLD': lambda d: mixd(d, (S.sine(S.glide(120, 55, d), d) * hump(d, 0.5), 0, 0.9), (ding(88, d), 0, 0.3), (ding(83, d), 0.05, 0.25)),
    'GREEN': lambda d: mixd(d, (metal(1480, d, 23), 0, 0.5), (swish(min(0.4, d), 1500, 8000), 0, 0.7), (swish(min(0.3, d), 2600, 900), min(0.2, d / 3), 0.5)), 'PINK': lambda d: mixd(d, (S.shimmer(d, 1800, int(34 * d), 27), 0, 0.5), (whirl(d, 3.2, 500, 3200, 5), 0, 0.7)),
    'WHITE': lambda d: mixd(d, (ding(95, d), 0, 0.4), (ding(90, d), 0.04, 0.35), (S.shimmer(d, 3000, int(26 * d), 31), 0, 0.4)), 'ORANGE': lambda d: mixd(d, (S.roar(d), 0, 0.8), (crackle(int(40 * d), d), 0, 0.5), (swish(min(0.4, d), 300, 3600), 0, 0.4)),
}
evil = lambda d, seed=1, f=44: nz(mixd(d, (energy(d, seed, f, 0.35), 0, 0.8), (nz(S.sine(f, d) + 0.7 * S.sine(f * 1.06, d)), 0, 0.6)))
R.update({
    'shot': (0.42, 6, 0, lambda v: mixd(0.24, (drop(900 - 80 * v, 170, 0.17), 0, 0.45), (swish(0.2, 3600 - 200 * v, 600), 0, 0.8), (S.thud(0.12), 0, 0.4))),
    'boomS': (0.46, 6, 0, lambda v: mixd(0.75, (boom(0.7, 0.42), 0, 1), (burst(0.18, 1200 + 160 * v, 0.6, 0.045), 0, 0.6), (crackle(7 + v, 0.6), 0.03, 0.35))),
    'boom': (1.0, 4, 0, lambda v: mixd(1.8, (boom(1.6, 1.0), 0, 1), (fist(50 + v, 0.7), 0, 0.5), (S.roar(1.2), 0, 0.4), (S.whoosh(0.6, 3600, 180), 0, 0.4), (debris(10, 1.3, 400 + v, 1.3), 0.06, 0.25))),
    'far': (0.95, 1, 0, lambda v: S.lowpass(mixd(3.4, (boom(3.0, 1.5), 0, 1.2), (S.lowpass(S.noise(3.2), 160) * env(3.2, 0.9), 0.05, 2.2), (S.whoosh(1.6, 900, 90, 0.8), 0.1, 0.5)), 900)),
    'farS': (0.55, 3, 0, lambda v: S.lowpass(mixd(1.4, (boom(1.2, 0.8), 0, 1), (burst(0.3, 900 + 150 * v, 0.7, 0.07), 0, 0.4)), 1500)),
    'ten': (1.75, 1, 0, lambda v: mixd(5.2, (boom(4.2, 1.9), 0, 1.4), (boom(2.4, 1.0), 0.12, 0.8), (S.roar(2.4), 0, 0.45), (S.whoosh(1.4, 5200, 160, 0.9), 0, 0.6), (nz(crackle(150, 3.6) * np.interp(S.t_(3.6), (0, 0.5, 3.6), (0, 1, 0))), 0.5, 0.4), (S.shimmer(3.4, 2300, 90, 402), 0.3, 0.35))),
    'bolt': (0.8, 3, 0, lambda v: mixd(1.3, (S.highpass(S.noise(0.12), 1800) * env(0.12, 0.022), 0, 1), (S.zap(0.4, 60 + v), 0, 0.6), (boom(1.1, 0.7), 0.03, 0.7), (S.lowpass(S.noise(1.1), 420) * env(1.1, 0.3), 0.06, 0.8))),
    'rock': (0.42, 4, 0, lambda v: mixd(0.95, (S.sine(S.glide(46, 104 + 8 * v, 0.9), 0.9) * hump(0.9), 0, 0.9), (debris(9, 0.8, 410 + v, 1.3), 0, 0.8), (S.whoosh(0.6, 160, 1300), 0, 0.4))),
    'rockhit': (0.9, 4, 0, lambda v: mixd(1.2, (fist(60 + v, 0.75), 0, 0.8), (boom(0.9, 0.5), 0, 0.7), (S.crunch(3), 0, 0.5), (debris(14, 1.0, 420 + v, 1.2), 0.01, 0.8))),
    'quake': (0.5, 3, 0, lambda v: mixd(1.5, (S.lowpass(S.noise(1.5), 130) * np.interp(S.t_(1.5), (0, 0.12, 1.5), (0.2, 1, 0)), 0, 2.4), (debris(9, 1.3, 430 + v), 0.05, 0.35), (S.thud(0.4), 0, 0.7))),
    'dome': (0.75, 2, 0, lambda v: mixd(1.7, (ding(79, 1.5), 0, 0.4), (ding(86, 1.3), 0.04, 0.3), (S.whoosh(0.5, 260, 5200), 0, 0.7), (S.thud(0.4), 0, 0.8), (tone(55, 1.4, 2000), 0, 0.4))),
    'wall': (0.85, 2, 0, lambda v: mixd(1.8, (ding(74, 1.6), 0, 0.4), (ding(81, 1.4), 0.04, 0.35), (ding(90, 1.1), 0.08, 0.2), (S.whoosh(0.45, 220, 5600), 0, 0.7), (knock(70 + v, 0.6), 0, 0.8), (boom(1.2, 0.6), 0, 0.5))),
    'domehit': (1.1, 3, 0, lambda v: mixd(1.7, (boom(1.5, 1.0), 0, 1), (fist(70 + v, 0.7), 0, 0.5), (S.bell((740, 830, 659)[v], 1.4), 0, 0.35), (metal(420 + 40 * v, 0.9, 440 + v), 0, 0.25), (S.shimmer(0.8, 2800, 20, 443 + v), 0.02, 0.3))),
    'glass': (0.6, 3, 0, lambda v: mixd(1.4, (A.shards(30, 1.3, 446 + v, 2000 + 200 * v), 0, 0.8), (S.crunch(3), 0, 0.5), (S.whoosh(0.4, 500, 5200), 0, 0.4))),
    'wave': (1.05, 3, 0, lambda v: mixd(1.9, (boom(1.8, 1.3), 0, 1), (S.whoosh(1.1, 2800, 120, 0.8), 0, 0.9), (E.distort(energy(1.1, 450 + v, 42, 0.4), 2), 0, 0.45), (debris(10, 1.4, 453 + v), 0.1, 0.25))),
    'slow': (0.62, 1, 0, lambda v: mixd(1.2, (S.lowpass(drop(640, 48, 0.9), 2200), 0, 0.5), (S.whoosh(0.9, 4200, 140, 0.9), 0, 0.8), (sub(1.1, 80, 28), 0.05, 0.6))),
    'title': (0.66, 5, 0, lambda v: mixd(0.8, (swish(0.24, 700, 6400), 0, 0.8), (fist(80 + v, 0.75, 0.7), 0.05, 0.8), (metal((880, 988, 1175, 1319, 1480)[v], 0.6, 456 + v), 0.05, 0.22), (burst(0.05, 3200, 0.8, 0.01), 0.05, 0.6))),
    'dark': (0.85, 1, 0, lambda v: mixd(2.6, (S.gong(2.4), 0, 0.7), (boom(2.2, 0.9), 0, 0.8), (S.whoosh(1.8, 1800, 110, 0.9), 0, 0.7))),
    'coreoff': (0.75, 1, 0, lambda v: mixd(1.3, (S.lowpass(drop(240, 34, 1.1), 1600), 0, 0.8), (S.whoosh(0.8, 1600, 120), 0, 0.5), (sub(1.1, 70, 26), 0, 0.6))),
    'flicker': (0.8, 1, 0, lambda v: mixd(1.1, (evil(0.42, 460, 47) * hump(0.42), 0, 0.8), (E.heart(), 0.05, 0.9), (crackle(9, 0.4), 0, 0.3))),
    'cloak': (0.95, 1, 0, lambda v: mixd(2.2, (S.roar(1.6), 0, 0.6), (crackle(60, 1.8), 0, 0.4), (fist(90, 0.6), 0, 0.9), (boom(2.0, 1.0), 0, 0.9), (flap(9, 0.9), 0.05, 0.5), (links(28, 1.0, 461, 1300), 0.2, 0.55), (metal(140, 1.4, 462), 0.2, 0.3))),
    'gate': (0.95, 2, 0, lambda v: mixd(2.8, (boom(2.4, 1.1), 0, 1), (S.gong(2.4), 0, 0.5), (S.whoosh(1.3, 150, 2600, 0.9), 0, 0.7), (evil(2.0, 463 + v, 46) * env(2.0, 0.8), 0, 0.6))),
    'gateout': (0.8, 1, 0.4, lambda v: mixd(1.3, (reverse(S.whoosh(0.4, 250, 5200)), 0, 0.9), (sub(0.8, 120, 30), 0.38, 0.9), (S.zap(0.3, 34), 0.36, 0.3))),
    'screenoff': (0.6, 1, 0, lambda v: mixd(0.7, (drop(1300, 70, 0.4), 0, 0.6), (S.square(1180, 0.05), 0, 0.12), (S.thud(0.3), 0, 0.7), (S.highpass(S.noise(0.3), 3000) * env(0.3, 0.05), 0, 0.4))),
    'brake': (0.32, 3, 0, lambda v: mixd(0.9, (nz(S.bandpass(S.saw(S.glide(940 - 90 * v, 640, 0.6), 0.6) + 0.8 * S.saw(S.glide(1180 - 80 * v, 790, 0.6), 0.6) + S.noise(0.6), 1500, 1.4) * np.interp(S.t_(0.6), (0, 0.05, 0.4, 0.6), (0, 1, 0.8, 0))), 0, 0.8), (S.thud(0.3), 0.55, 0.6))),
    'crowd': (0.4, 3, 0, lambda v: mixd(2.3, (runners(44 if v else 12, 2.2, 470 + v), 0, 0.7), (murmur(2.0, 473 + v, 15), 0, 0.6))),
})
# (level, sound(seconds, voice)) for as long as the effect is in the picture
T = {
    'ignite': (0.72, lambda d, w: (lambda L: mixd(L, (fist(95, 0.7), 0, 0.5), (boom(1.1, 0.6), 0, 0.55), (nz(VOICE.get(w, VOICE['BLUE'])(round(L - 0.2, 2))) * env(round(L - 0.2, 2), 0.5), 0, 0.9), (swish(0.4, 260, 5600), 0, 0.5), (ding(NOTE.get(w, 64) + 12, 1.0), 0.02, 0.22)))(1.4)),
    'charge': (0.5, lambda d, w: S.fade(mixd(d, (energy(d, 480, 44, 0.45, 1.5) * ramp(d, 1.3), 0, 0.9), (swell(d, 160, 3600, 1.4), 0, 0.7), (S.rumble_rise(d), 0, 0.4)) if w in ('RAVEN', None) else mixd(d, (nz(VOICE[w](d)) * ramp(d, 1.0), 0, 0.8), (S.sine(S.glide(S.mtof(NOTE[w] - 12), S.mtof(NOTE[w] + 12), d), d) * ramp(d, 1.2), 0, 0.3), (swell(d, 300, 5600, 1.3), 0, 0.6)), 0.01, 0.02)),
    'beam': (0.8, lambda d, w: mixd(d + 0.45, (S.fade(mixd(d + 0.4, (beam(d + 0.4, 52 if w == 'RAVEN' else 78), 0, 0.8), (energy(d + 0.4, 481, 47 if w == 'RAVEN' else 70, 0.4), 0, 0.6), (S.bandpass(S.noise(d + 0.4), 2500, 0.6), 0, 0.3)), 0.01, 0.35), 0, 1), (boom(min(1.6, d + 0.4), 1.0), 0, 0.9), (S.whoosh(0.5, 300, 6400), 0, 0.5))),
    'grav': (0.55, lambda d, w: mixd(d + 0.5, (sub(min(1.4, d + 0.4), 130, 24), 0, 1.0), (S.fade(S.sine(46 * (1 + 0.04 * np.sin(2 * np.pi * 2.4 * S.t_(d + 0.4))), d + 0.4) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.4 * S.t_(d + 0.4)) ** 2), 0.05, 0.4), 0, 0.9), (ding(76, 1.2), 0, 0.14), (S.shimmer(d + 0.3, 1300, int(12 * d) + 4, 482), 0, 0.2))),
    'sun': (0.75, lambda d, w: S.fade(mixd(d, (S.roar(d), 0, 0.7), (S.lowpass(S.noise(d), 130) * ramp(d, 0.7), 0, 1.8), (S.whoosh(d, 1400, 110, 0.8), 0, 0.7), (E.distort(energy(d, 483, 38, 0.3), 2) * ramp(d, 0.6), 0, 0.5)), 0.02, 0.03)),
    'storm': (0.62, lambda d, w: S.fade(mixd(d + 0.4, (whirl(d + 0.4, 4.8, 300, 3400, 6), 0, 1), (wind(d + 0.4, 260, 1700, 484), 0, 0.5), *[(metal(1500 + 240 * (i % 4), 0.4, 485 + i % 4), 0.25 * i, 0.12) for i in range(int(d / 0.25))]), 0.03, 0.4)),
    'ribbon': (0.42, lambda d, w: S.fade(mixd(d + 0.3, (whirl(d + 0.3, 3.4, 600, 4400, 8), 0, 0.9), (S.shimmer(d + 0.2, 2200, int(20 * d) + 6, 489), 0, 0.4)), 0.02, 0.3)),
}
PUNCH = lambda v: air(0.17, 420 + 40 * v, 3300 + 220 * v, 0.82, 1.0)
KICK = lambda v: air(0.25, 210 + 20 * v, 2100 + 160 * v, 0.84, 0.9)
EDGE = lambda v: mixd(0.4, (air(0.2, 1500, 7600 + 300 * v, 0.8, 1.2), 0, 1), (metal(3050 + 210 * v, 0.24, 390 + v), 0.1, 0.07))
BLADES = {'GREEN'}                                                                           # their blows cut the air
HEAVY = {'RAVEN': 0.74}                                                                      # deeper steps and blows for the big ones
DUCK = {'huge': 0.42, 'slam': 0.62, 'heavy': 0.78, 'clash': 0.72, 'boom': 0.72}                            # the music steps back for them


def bed(ev=None):
    """All sounds of the picture on one stereo bus. Before a huge blow the tails of everything older are pushed down: it lands in a clean space."""
    B, cache, cnt, last = A.Bus(), {}, {}, {}
    def get(k, f):
        if k not in cache: S._rng = rg(sum(map(ord, str(k)))); cache[k] = head(tail(f(), 0.012))
        return cache[k]
    ev = EV if ev is None else ev; miss = {e['sfx'] for e in ev} - set(R) - set(T) - {'strike', 'slide', 'silence', 'flame', 'light'}; many = {}
    if miss: raise SystemExit(f'no recipe for: {sorted(miss)}')
    for e in ev:
        t, n, p, pan, v = e['t'], e['sfx'], e.get('p', 1), float(np.clip(0.62 * e['pan'], -0.85, 0.85)), cnt.get(e['sfx'], 0); cnt[n] = v + 1; who = e.get('id')
        if n == 'silence': B.cut(t, 0.08, 1 - p); continue
        if n in ('huge', 'slam'): B.cut(max(0, t - 0.035), 0.035, 0.4 if n == 'huge' else 0.6)
        if n == 'strike':
            k = 'E' if who in BLADES and not e.get('kick') else 'K' if e.get('kick') else 'P'; x = get((k, v % 5), lambda: {'E': EDGE, 'K': KICK, 'P': PUNCH}[k](v % 5)); at = {'E': 0.16, 'K': 0.21, 'P': 0.14}[k]
            if who in HEAVY: x = get((k, v % 5, 'low'), lambda: nz(S.lowpass(np.interp(np.arange(0, len(x), HEAVY[who]), np.arange(len(x)), x).astype(np.float32), 5200))); at /= HEAVY[who]; B.put(get(('rattle', v % 4), lambda: links(7, 0.4, 330 + v % 4, 1700)), t - 0.05, 0.05 * p, pan)
            B.put(x, t - at, 0.3 * p, pan)
        elif n == 'slide':
            if t - last.get(('s', who), -9) < 0.12: continue
            d = round(min(1.1, 0.1 + e['n'] / 24), 2); last[('s', who)] = t + d - 0.1; B.put(get((n, d, round(p, 1), v % 3), lambda: scrape(d, p, v % 3)), t - 0.02, 0.12 * p, pan)
        elif n == 'step':
            low = HEAVY.get(who, 1); x = get((n, v % 9, low), lambda: nz(R['step'][3](v % 9)) if low == 1 else nz(np.interp(np.arange(0, int(0.16 * SR), low), np.arange(int(0.16 * SR)), R['step'][3](v % 9)).astype(np.float32))); B.put(x, t, R['step'][0] * (0.35 + 0.65 * p) * (1 if low == 1 else 1.35), pan)
        elif n in T: d = round(max(0.3, (e.get('n') or 14) / 24), 2) + 1e-7; who = who if who in NOTE or who == 'RAVEN' else None; B.put(get((n, d, who), lambda: nz(T[n][1](d, who))), t, T[n][0] * (0.55 + 0.45 * p), pan * 0.6)
        elif n == 'light': m = NOTE.get(who, (76, 79, 83, 86, 88)[v % 5]) + (12 if NOTE.get(who, 99) < 72 else 0); B.put(get((n, m), lambda: nz(mixd(1.6, (ding(m, 1.5), 0, 0.7), (ding(m + 7, 1.0), 0.03, 0.2), (S.shimmer(0.8, 2600, 12, 490), 0, 0.2)))), t, 0.34 * p, pan)
        elif n == 'flame': B.put(get((n, e['n']), lambda: flameloop(e['n'] / 24)), t, 0.4 * p, pan)
        else:
            n = {'far': 'ten' if p >= 1.75 else 'farS' if p <= 1 else n, 'dark': 'flicker' if p <= 0.5 else 'coreoff' if p <= 0.7 else n, 'gateout': 'screenoff' if p <= 0.6 else n}.get(n, n); lv, takes, c, f = R[n]
            if n in ('shot', 'boomS', 'quake', 'chain', 'blade', 'slam'): lv *= 0.62 if t - many.get(n, -9) < 0.07 else 1; many[n] = t      # many at once: not louder and louder
            B.put(get((n, v % takes), lambda: nz(f(v % takes))), t - c, lv * (0.55 + 0.45 * p), pan * (0.5 if n in ('huge', 'slam') else 1))
    return B


# ================================================================ mix
VOL, CEIL = A.VOL, 0.62


def master():
    """The blows push the music down for a moment, then one limiter holds both together (the light touch of EP.3)."""
    m, s = A.eq(A.rd(AUD / 'music_raw.wav')), A.eq(A.rd(AUD / 'sfx_bed_raw.wav')); a, b = (10 ** (VOL[k] / 20) for k in ('music', 'sfx_bed')); N = A.N; h = SR // 200; k = N // h; pos = (np.arange(k) + 0.5) * h; t = np.arange(N)
    e = A.follow(np.sqrt(((s[:k * h] * b).reshape(k, h, 2) ** 2).mean((1, 2))), 0.12, h / SR); m *= np.interp(t, pos, 1 - 0.36 * np.clip(e / 0.2, 0, 1)).astype(np.float32)[:, None]
    A.N = k * h; over = np.maximum(1, A.true_peak((m * a + s * b)[:k * h], h) / CEIL); A.N = N; over = np.maximum.reduce([np.roll(over, -i) for i in range(-1, 4)]); G = 1 / (1 + A.follow(over - 1, 0.09, h / SR))
    print(f'limiter: works {np.mean(G < 0.98) * 100:.0f}% of the time, most {20 * np.log10(G.min()):.1f} dB'); G = np.interp(t, pos, G).astype(np.float32)[:, None]; S.write(AUD / 'music.wav', m * G); S.write(AUD / 'sfx_bed.wav', s * G)


def run(music, ambience=None, vol=(-4.0, -4.5), fade=0.3, black=()):
    """music(): returns a Bus. ambience(bus): adds quiet long sounds of the place to the effects. black: [(from, to)] complete silence."""
    N = A.N; VOL.update(music=vol[0], sfx_bed=vol[1])
    def done(y, name):
        for a, b in black: i, j, f = int(a * SR), int(b * SR), int(0.12 * SR); y[i:i + f] *= (np.linspace(1, 0, f) ** 2)[:, None]; y[i + f:j] = 0
        y[-int(fade * SR):] *= np.linspace(1, 0, int(fade * SR))[:, None]; S.write(AUD / name, y / np.max(np.abs(y)) * 0.92)
    def build(kind):
        if kind == 'music':
            S._rng = rg(7); x = music().x; g = np.ones(N, dtype=np.float32)
            for e in EV:
                k = DUCK.get(e['sfx'])
                if k: i = int(e['t'] * SR); L = min(int(0.42 * SR), N - i); g[i:i + L] = np.minimum(g[i:i + L], np.linspace(k, 1, L))
            done(A.room(S.soft_clip(x * g * 0.8, 1.2), 1.4, 0.2, 21), 'music_raw.wav')
        else:
            B = bed()
            if ambience: S._rng = rg(5); ambience(B)
            done(A.room(S.soft_clip(B.x * 0.75, 1.3), 1.2, 0.13, 31), 'sfx_bed_raw.wav')
        return kind
    A.build, A.master = build, master; build_and_mix(build)


def build_and_mix(build):
    import subprocess
    from multiprocessing import get_context
    jobs = [get_context('fork').Process(target=build, args=(k,)) for k in ('music', 'sfx') if len(sys.argv) < 2 or k in sys.argv[1:]]      # "mix": only the mix of what is there
    for j in jobs: j.start()
    for j in jobs: j.join()
    if any(j.exitcode for j in jobs): raise SystemExit('sound could not be built')
    master(); S.write(AUD / 'silence.wav', np.zeros(int(round((SEC - 1.5) * SR)), dtype=np.float32))      # ohm_mix adds a 1.5 s tail
    rel = lambda f: (AUD / f).resolve().relative_to(ROOT)
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{SEC},{rel("music.wav")},{VOL["music"]}\n'); (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{rel("sfx_bed.wav")},{VOL["sfx_bed"]}\n')
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tp', '-2.0', '--out', str(AUD / 'mix.wav')], check=True, cwd=ROOT)
