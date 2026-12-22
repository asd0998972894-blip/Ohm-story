"""Spin Battle sound kit: animals, weapons and hits that ohm_synth.py does not have. Made from scratch with numpy, owned by the channel.

    sys.path.insert(0, 'formats/spin_battle/sound'); import battle_sfx as B
    S.write('meow.wav', B.meow())
All functions return float32 mono arrays at 48 kHz, peak about 0.8. Import ohm_synth first (it must be on sys.path).
"""
from functools import lru_cache
import numpy as np
import ohm_synth as S

SR = S.SR
_r = np.random.default_rng(23)


def blank(dur):
    return np.zeros(int(dur * SR), dtype=np.float32)


def curve(dur, pts):
    """Smooth line through [(time 0..1, value), ...]."""
    x = np.linspace(0, 1, int(dur * SR)); t, v = zip(*pts)
    k = np.interp(x, t, np.arange(len(t))); i = np.minimum(k.astype(int), len(t) - 2); f = k - i; f = f * f * (3 - 2 * f); v = np.asarray(v, dtype=np.float64)
    return v[i] * (1 - f) + v[i + 1] * f


def voice(f0, formants, tilt=1.1, n=26, width=0.16):
    """A mouth: harmonics of f0(t) shaped by moving formants [(freq(t), gain), ...]."""
    ph = 2 * np.pi * np.cumsum(f0) / SR; out = np.zeros(len(f0))
    for k in range(1, n + 1):
        f = k * f0; g = sum(a * np.exp(-0.5 * (np.log2(np.maximum(f, 1) / fc) / width) ** 2) for fc, a in formants) + 0.03
        out += np.sin(k * ph) * g * k ** -tilt * np.clip((15000 - f) / 3000, 0, 1)
    return out.astype(np.float32)


# ---------------------------------------------------------------- the cat
@lru_cache(None)
def meow(dur=0.62, pitch=1.0, mood='call'):
    """mood: call (mi-aow), warn (loud and sharp), attack (short and rough), yawn (long and falling), soft"""
    P = {'call': [(0, 520), (0.22, 760), (0.5, 800), (1, 470)], 'warn': [(0, 640), (0.15, 1010), (0.6, 1040), (1, 700)], 'attack': [(0, 900), (0.2, 1180), (0.6, 900), (1, 520)], 'yawn': [(0, 420), (0.3, 640), (0.55, 560), (1, 300)], 'soft': [(0, 560), (0.3, 700), (1, 520)]}[mood]
    t = S.t_(dur); f0 = curve(dur, P) * pitch * (1 + 0.012 * np.sin(2 * np.pi * 7 * t))
    a = curve(dur, [(0, 620), (0.3, 1250), (0.6, 1150), (1, 640)]); b = curve(dur, [(0, 3300), (0.25, 2500), (0.6, 1900), (1, 1150)])   # mi - a - ow
    x = voice(f0, [(a, 1.0), (b, 0.34), (4200, 0.08)], 1.05)
    rough = {'attack': 0.45, 'warn': 0.15}.get(mood, 0.0); x = x * (1 - rough + rough * np.sin(2 * np.pi * 46 * t))
    x += S.bandpass(S.noise(dur), 3600, 1.4)[: len(x)] * (0.10 if mood in ('attack', 'yawn') else 0.03)
    return S.norm(S.reverb(x * curve(dur, [(0, 0), (0.12, 0.8), (0.4, 1), (0.75, 0.7), (1, 0)]).astype(np.float32), 0.5, 0.16), 0.8)


@lru_cache(None)
def lick():
    d = 0.11; return S.norm(S.sweep_filter(S.noise(d), lambda u: 1500 + 9000 * u, 2.4) * S.adsr(int(d * SR), 0.02, 0.03, 0.6, 0.05), 0.5)


@lru_cache(None)
def slash(big=False):
    """three claws in a row, with a bright ring"""
    out = blank(1.5 if big else 0.6)
    for i in range(3):
        d = 0.16 + 0.05 * big; S.place(out, S.sweep_filter(S.noise(d), lambda u: 8500 - 26000 * u, 1.1) * S.env_exp(int(d * SR), 0.035 + 0.02 * big), i * (0.028 + 0.012 * big), 1.0)
        S.place(out, S.highpass(S.noise(0.012), 5000), i * 0.03, 0.6)
    if big:
        for f, a in ((3150, 0.35), (4730, 0.25), (6910, 0.15)): S.place(out, S.sine(f, 1.1) * S.env_exp(int(1.1 * SR), 0.24), 0.03, a)
        out = S.reverb(out, 1.2, 0.3)[: int(1.8 * SR)]
    return S.norm(out, 0.85)


# ---------------------------------------------------------------- the frog
@lru_cache(None)
def croak(pitch=1.0):
    """rib-bit: a slow pulse train through a hollow throat"""
    out = blank(0.42)
    for t0, d, rate, f in ((0.0, 0.15, 62, 620), (0.18, 0.17, 78, 860)):
        n = int(d * rate)
        for i in range(n):
            g = blank(0.03); tt = S.t_(0.03); g += (np.sin(2 * np.pi * f * pitch * tt) + 0.5 * np.sin(2 * np.pi * f * 2.45 * pitch * tt)) * np.exp(-tt / 0.006)
            S.place(out, g, t0 + i / rate, 0.4 + 0.6 * np.sin(np.pi * (i + 0.5) / n))
    return S.norm(S.lowpass(out, 3200), 0.8)


@lru_cache(None)
def tongue():
    out = blank(0.4); S.place(out, S.whoosh(0.13, 900, 5000, 2), 0, 0.7); S.place(out, S.splat(), 0.12, 0.8); S.place(out, S.sine(S.glide(300, 900, 0.09), 0.09) * S.env_exp(int(0.09 * SR), 0.03), 0.14, 0.4)
    return S.norm(out, 0.8)


# ---------------------------------------------------------------- เรด
@lru_cache(None)
def shout(dur=1.7):
    """a demon's shout: low, rough and wide"""
    t = S.t_(dur); f0 = curve(dur, [(0, 120), (0.1, 210), (0.6, 195), (1, 105)]) * (1 + 0.02 * np.sin(2 * np.pi * 6.5 * t))
    x = voice(f0, [(820, 1.0), (1250, 0.8), (2700, 0.35)], 0.7, 40, 0.22) + 0.6 * voice(f0 * 0.5, [(420, 1.0), (900, 0.6)], 0.9, 30, 0.3)
    x = x * (0.62 + 0.38 * np.sign(np.sin(2 * np.pi * 38 * t)) * np.abs(np.sin(2 * np.pi * 38 * t)) ** 0.5) + S.bandpass(S.noise(dur), 1500, 0.8) * 0.35
    x = S.soft_clip(S.norm(x) * curve(dur, [(0, 0), (0.05, 1), (0.7, 0.9), (1, 0)]).astype(np.float32), 2.6)
    return S.norm(S.reverb(x, 1.5, 0.32, 3500), 0.9)


@lru_cache(None)
def chuckle(n=4):
    out = blank(0.17 * n + 0.2)
    for i in range(n):
        d = 0.11; S.place(out, voice(curve(d, [(0, 175 - 9 * i), (1, 130 - 9 * i)]), [(560, 1.0), (1050, 0.5)], 0.9, 24, 0.24) * np.sin(np.pi * np.linspace(0, 1, int(d * SR))) ** 0.7, i * 0.165, 1 - i * 0.12)
    return S.norm(S.reverb(out, 0.6, 0.2), 0.7)


# ---------------------------------------------------------------- weapons
@lru_cache(None)
def bat_hit(crit=False):
    """wood on jelly: a crack, a body, a wet slap"""
    out = blank(1.6 if crit else 0.6)
    for f, a, tau in ((560, 0.9, 0.022), (1020, 0.7, 0.014), (1740, 0.4, 0.009)): S.place(out, S.sine(f, 0.15) * S.env_exp(int(0.15 * SR), tau), 0, a)
    S.place(out, S.highpass(S.noise(0.02), 2500) * S.env_exp(int(0.02 * SR), 0.004), 0, 0.9); S.place(out, S.kick(0.3, 170, 55), 0, 0.9); S.place(out, S.splat(), 0.012, 0.5)
    if crit: S.place(out, S.impact(1.5, 1.3), 0.0, 1.0); S.place(out, S.crunch(3), 0.03, 0.4)
    return S.norm(S.soft_clip(out, 1.6), 0.92)


@lru_cache(None)
def bow_shot():
    out = blank(0.5); d = 0.34; tt = S.t_(d); S.place(out, S.lowpass(S.saw(190 * (1 + 0.25 * np.exp(-tt / 0.02)), d), 2400) * S.env_exp(int(d * SR), 0.06), 0, 0.7); S.place(out, S.whoosh(0.2, 1500, 5200, 2.2), 0.0, 0.7)
    return S.norm(out, 0.75)


@lru_cache(None)
def arrow_hit():
    out = blank(0.35); S.place(out, S.thud(0.2), 0, 0.6); S.place(out, S.bandpass(S.noise(0.05), 2300, 1.0) * S.env_exp(int(0.05 * SR), 0.01), 0, 0.9); tt = S.t_(0.3); S.place(out, np.sin(2 * np.pi * 240 * tt) * np.sin(2 * np.pi * 23 * tt) * np.exp(-tt / 0.07), 0.01, 0.35)
    return S.norm(out, 0.8)


@lru_cache(None)
def rock_hit(big=False):
    out = blank(1.4 if big else 0.8); S.place(out, S.impact(1.3 if big else 0.7, 0.9), 0, 1.0)
    for i in range(12 if big else 7):
        d = 0.05; S.place(out, S.bandpass(S.noise(d), 700 + 1500 * _r.random(), 1.2) * S.env_exp(int(d * SR), 0.012), 0.04 + _r.random() * (0.6 if big else 0.35), 0.5 * _r.random() + 0.15)
    return S.norm(out, 0.88)


@lru_cache(None)
def clang():
    out = blank(1.5)
    for f, a, tau in ((318, 0.7, 0.32), (742, 1.0, 0.26), (1215, 0.8, 0.2), (1968, 0.6, 0.15), (3240, 0.45, 0.1), (4870, 0.3, 0.06)): S.place(out, S.sine(f, 1.4) * S.env_exp(int(1.4 * SR), tau), 0, a)
    S.place(out, S.highpass(S.noise(0.02), 3000), 0, 0.9); tt = S.t_(len(out) / SR); out = out * (0.8 + 0.2 * np.sin(2 * np.pi * 27 * tt)); S.place(out, S.kick(0.3, 140, 50), 0, 0.6)
    return S.norm(S.reverb(out.astype(np.float32), 0.9, 0.22), 0.85)


# ---------------------------------------------------------------- slime, stone, shell
@lru_cache(None)
def slime(up=True):
    d = 0.42; tt = S.t_(d); f = (S.glide(140, 520, d) if up else S.glide(480, 130, d)) * (1 + 0.22 * np.sin(2 * np.pi * 17 * tt)); x = S.sine(f, d) * S.adsr(int(d * SR), 0.02, 0.08, 0.7, 0.12); y = S.sweep_filter(S.noise(d), lambda u: 500 + 1700 * abs(np.sin(u * 30)), 2.2) * S.env_exp(int(d * SR), 0.13)
    return S.norm(x * 0.8 + y * 0.9, 0.8)


@lru_cache(None)
def shatter(dur=1.2):
    out = blank(dur); S.place(out, S.highpass(S.noise(0.16), 2600) * S.env_exp(int(0.16 * SR), 0.035), 0, 1.0)
    for _ in range(46):
        f = 1700 + 5200 * _r.random(); d = 0.07 + 0.16 * _r.random(); S.place(out, S.sine(f, d) * S.env_exp(int(d * SR), d / 4), _r.random() ** 2 * dur * 0.7, 0.12 + 0.35 * _r.random())
    return S.norm(S.reverb(out, 0.8, 0.22), 0.8)


@lru_cache(None)
def stone_rise(dur=0.5, n=9):
    out = blank(dur + 0.4); S.place(out, S.rumble_rise(dur), 0, 0.8)
    for i in range(n): S.place(out, S.crunch(1), dur * i / n, 0.35 + 0.5 * i / n)
    return S.norm(out, 0.88)


# ---------------------------------------------------------------- tension and drums
@lru_cache(None)
def heart():
    x = blank(0.55)
    for t0, f, g in ((0, 78, 1.0), (0.2, 70, 0.72)): S.place(x, S.sine(S.glide(f, f * 0.56, 0.2), 0.2) * S.env_exp(int(0.2 * SR), 0.06), t0, g)
    return S.soft_clip(x, 2.0)


@lru_cache(None)
def riser(dur, top=6500):
    t = S.t_(dur); return S.norm(S.sweep_filter(S.noise(dur), lambda u: 220 + (top - 220) * (u / dur) ** 2.1, 1.6) * (t / dur) ** 1.7 * 1.3 + 0.32 * S.saw(S.glide(75, 400, dur), dur) * (t / dur) ** 2.3, 0.8)


@lru_cache(None)
def drum(f=66, dur=0.8):
    return S.soft_clip(S.sine(S.glide(f * 1.9, f, dur), dur) * S.env_exp(int(dur * SR), 0.2) + 0.3 * S.lowpass(S.noise(dur), 900) * S.env_exp(int(dur * SR), 0.05), 1.7)


@lru_cache(None)
def crash(dur=2.0):
    return (S.highpass(S.noise(dur), 4300) * S.env_exp(int(dur * SR), 0.5) * 0.6).astype(np.float32)


@lru_cache(None)
def step(heavy=False):
    return S.norm(S.kick(0.16, 120 if heavy else 170, 50 if heavy else 80, 0.6) + S.lowpass(S.noise(0.16), 1400) * S.env_exp(int(0.16 * SR), 0.018) * 0.5, 0.7)


@lru_cache(None)
def tok():
    """a tiny stone on a forehead"""
    d = 0.12; return S.norm((S.sine(1150, d) + 0.5 * S.sine(1790, d)) * S.env_exp(int(d * SR), 0.014), 0.7)
