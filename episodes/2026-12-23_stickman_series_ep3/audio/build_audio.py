"""STICKMAN ANIME BATTLE SERIES EP.3 THE FIRST INVASION: music + SFX, all self-made with ohm_synth.py (numpy only), then the OHM mix.

    node formats/stickman_battle/series/render.mjs episodes/2026-12-23_stickman_series_ep3/episode.html --events episodes/2026-12-23_stickman_series_ep3/audio/events.json
    python3 episodes/2026-12-23_stickman_series_ep3/audio/build_audio.py          (music | sfx | mix: only that part;  only=222.4-245: new sound just there)

EP.2's builder is loaded as a module (it loads EP.1's): same band, same two motifs (heroes / villain), same fight sounds, same mix and master.
New here: the music of this episode (music.py), RAVEN's guitar riff, chains, the ten awakened powers and one recipe for every new event name (sounds below).
SFX times come from events.json (exported from the scenes), so picture and sound can not drift apart. No narration in this episode.
Outputs: audio/music.wav, audio/sfx_bed.wav, audio/mix.wav (exactly 300 s)
"""
import json, sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from band import A, E, S, SR, N, ROOT, blank, rg                                             # EP.2's builder and EP.1's inside it
import music as M

AUD = Path(__file__).resolve().parent
EV = sorted(json.loads((AUD / 'events.json').read_text())['events'], key=lambda e: (e['t'], e.get('sfx') != 'silence'))
A.AUD = E.AUD = AUD; A.EV = E.EV = EV
A.BLACK = (292.5, 293.1)                                                                     # the cut to black before the first text: the last note dies away in 0.16 s, then no sound at all
mixd, boom, sub, punch, swish, beam, monster, crackle, reverse, drop, distort = A.mixd, A.boom, A.sub, A.punch, A.swish, A.beam, A.monster, A.crackle, A.reverse, A.drop, E.distort
nz, env, hump, ramp, burst, swell, slide, tone, wind, energy, debris, metal, creak, shards, feet, chirps, flap, glitch = (getattr(A, k) for k in 'nz env hump ramp burst swell slide tone wind energy debris metal creak shards feet chirps flap glitch'.split())
at = lambda d, *p: np.interp(S.t_(d), *zip(*p)).astype(np.float32)                           # a volume curve: at(length, (time, level), ...)


# ================================================================ SFX: building blocks of this episode
def links(n, d, seed=1, f=1500, a=1.0, b=1.0):
    """Chain links: small bright metal clicks. a, b = where most of them fall (1, 3 = early)."""
    r = rg(seed); x = blank(d)
    for _ in range(n):
        k, L = f * r.uniform(0.7, 1.5), r.uniform(0.04, 0.12); c = sum(S.sine(k * q, L) * env(L, L / 4) / (1 + 0.6 * i) for i, q in enumerate((1, 1.58, 2.76)))
        S.place(x, S.place(c.astype(np.float32), S.highpass(S.noise(0.008), 3000) * env(0.008, 0.002), 0, 0.8), r.beta(a, b) * (d - L), r.uniform(0.25, 1))
    return nz(x)


def whirl(d, hz, lo, hi, seed=1):
    """Something turns: a whoosh that passes hz times per second."""
    w = lambda u: 0.5 - 0.5 * np.cos(2 * np.pi * hz * u + seed)
    return nz(S.sweep_filter(S.noise(d), lambda u: lo * (hi / lo) ** w(u), 1.1) * (0.3 + 0.7 * w(S.t_(d))))


def murmur(d, seed=1, n=9):
    """People far away: soft vowels without words."""
    r = rg(seed); x = blank(d)
    for _ in range(int(n * d)):
        L = r.uniform(0.12, 0.35); f = r.uniform(105, 240); v = S.saw(S.glide(f, f * r.uniform(0.85, 1.12), L), L); a, b = r.choice(((730, 1090), (530, 1840), (570, 840), (440, 1020)))
        S.place(x, (S.bandpass(v, a, 5) + 0.6 * S.bandpass(v, b, 7)) * np.hanning(int(L * SR)), r.uniform(0, d - L), r.uniform(0.2, 1))
    return S.fade(nz(x), 0.3, 0.5)


# every power has its own voice, for any length: used when a hero wakes up, in his close-up and while he charges his ultimate
COL = {
    'BLUE': lambda d: mixd(d, (S.zap(d, 5), 0, 0.7), (tone(64, d, 2600, 0.03), 0, 0.35)),
    'RED': lambda d: mixd(d, (S.roar(d), 0, 0.7), (distort(tone(40, d, 900, 0.02), 3), 0, 0.5)),
    'CYAN': lambda d: mixd(d, *[(swish(0.2, 900, 7000), u, 0.5) for u in np.arange(0, d - 0.2, 0.11)], (S.zap(d, 11), 0, 0.3)),
    'PURPLE': lambda d: mixd(d, (S.sine(S.glide(70, 130, d), d) * hump(d, 0.6), 0, 0.8), (debris(int(10 * d) + 2, d, 17), 0, 0.5), (tone(50, d, 1100, 0.1), 0, 0.4)),
    'VOID': lambda d: mixd(d, (links(int(24 * d), d, 19), 0, 0.7), (tone(45, d, 1300, 0.03), 0, 0.45)),
    'YELLOW': lambda d: mixd(d, (S.sine(S.glide(110, 55, d), d) * hump(d, 0.5), 0, 0.9), (S.bell(1319, d), 0, 0.3), (S.bell(988, d), 0.06, 0.25)),
    'GREEN': lambda d: mixd(d, (metal(1480, d, 23), 0, 0.5), (swish(min(0.4, d), 1500, 8000), 0, 0.7), (swish(min(0.35, d), 2600, 900), min(0.2, d / 3), 0.5)),
    'MAGENTA': lambda d: mixd(d, (S.shimmer(d, 1800, int(34 * d), 27), 0, 0.5), (whirl(d, 3.2, 500, 3200, 5), 0, 0.6), (A.flute(83, d), 0, 0.2)),
    'WHITE': lambda d: mixd(d, (S.bell(1976, d), 0, 0.4), (S.bell(1480, d), 0.04, 0.35), (S.shimmer(d, 3000, int(26 * d), 31), 0, 0.4)),
    'ORANGE': lambda d: mixd(d, (S.roar(d), 0, 0.8), (crackle(int(40 * d), d), 0, 0.5), (swish(min(0.4, d), 300, 3600), 0, 0.4)),
}
IDS = list(COL)
bell = lambda c, d, up=12: S.bell(S.mtof(A.NOTE[c] + up), d)
def awake(c): return mixd(2.2, (boom(1.9, 0.8), 0, 0.9), (nz(COL[c](1.3)), 0, 0.7), (swish(0.5, 250, 6000), 0, 0.5), (bell(c, 1.6), 0.02, 0.25), (tone(A.NOTE[c], 1.6), 0, 0.4))
def flash(c): return mixd(1.0, (swish(0.25, 300, 5200), 0, 0.6), (S.thud(0.35), 0, 0.8), (nz(COL[c](0.85)), 0.02, 0.9), (bell(c, 0.9), 0.02, 0.18))
def charge(c): return mixd(2.45, (swish(0.35, 260, 5200), 0, 0.5), (S.thud(0.45), 0, 0.8), (nz(COL[c](2.4)) * (0.35 + 0.65 * ramp(2.4, 1)), 0, 0.8), (energy(2.4, IDS.index(c), 46 + 3 * IDS.index(c), 0.25, 1.0) * ramp(2.4, 1.3), 0, 0.7), (bell(c, 1.2), 0.02, 0.18))
def orb(v, d=0.5): return mixd(d, (S.whoosh(d * 0.9, 3400 - 300 * v, 260, 1.1), 0, 0.8), (drop(420 - 40 * v, 90, d * 0.8), 0, 0.25))
def small(v, d=0.8, big=0.55): return mixd(d, (boom(d - 0.05, big), 0, 1), (burst(0.2, 1500 + 200 * v, 0.6, 0.05), 0, 0.5), (crackle(9 + v, d - 0.1), 0.03, 0.4))     # a small explosion


# ================================================================ SFX: long sounds (level, length of each use in seconds, recipe)
A.BED.update({
    'hallhum': (0.3, (3.9, 3.9, 3.9, 2.7, 2.7, 4.6), A.BED['hallhum'][2]), 'windred': (0.34, (6.3, 3.9, 4.6, 5.0, 2.7, 2.7), A.BED['windred'][2]), 'windcold': (0.42, (3.5,), A.BED['windcold'][2]),
    'windwarm': (0.13, (5.5,), A.BED['windwarm'][2]), 'windhigh': (0.3, (0.8,), A.BED['windhigh'][2]), 'surgeloop': (0.42, (1.6, 1.7), A.BED['surgeloop'][2]), 'auraloop': (0.32, (2.4, 2.6), A.BED['auraloop'][2]),
    'awakenrise': (0.5, (1.35, 1.35), A.BED['awakenrise'][2]), 'auraslow': (0.5, (1.25, 2.4), A.BED['auraslow'][2]), 'stormrise': (0.5, (2.5,), lambda d, k: mixd(d, (wind(d, 260, 1900, 44, 0.9, 0.25) * ramp(d, 0.6), 0, 1), (whirl(d, 5, 300, 2600, 3) * ramp(d, 0.7), 0, 0.7), (S.lowpass(S.noise(d), 110) * hump(d), 0, 1.2))),
    'cloakburn': (0.5, (2.5,), lambda d, k: mixd(d, (S.roar(d) * at(d, (0, 0.2), (1.2, 1), (d, 0.5)), 0, 0.8), (crackle(90, d), 0, 0.6), (energy(d, 61, 44, 0.3, 0.9) * ramp(d, 1.2), 0, 0.7))),
    'gateloop': (0.42, (2.5,), lambda d, k: mixd(d, (energy(d, 62, 41, 0.3), 0, 0.7), (whirl(d, 1.6, 180, 1100, 2), 0, 0.8), (nz(S.sine(55, d) + 0.7 * S.sine(58.3, d)), 0, 0.5))),
    'gatefly': (0.85, (1.3,), lambda d, k: mixd(d, (swell(d, 240, 5200, 1.1), 0, 1), (whirl(d, 5.5, 200, 1800, 4), 0, 0.7), (energy(d, 63, 60, 0.3, 1.4) * ramp(d, 0.8), 0, 0.6))),
    'cityday': (0.26, (2.6,), lambda d, k: S.fade(mixd(d, (S.lowpass(S.noise(d), 420) * 1.5, 0, 0.5), (chirps(6, d, 9), 0, 0.5), (murmur(d, 5, 7), 0, 0.35), (wind(d, 500, 1500, 71), 0, 0.25)), 0.05, 0.3)),
    'streethum': (0.34, (3.8,), lambda d, k: S.fade(mixd(d, (S.lowpass(S.noise(d), 300), 0, 1.6), (S.lowpass(S.saw(62, d) + S.saw(66.4, d), 320), 0, 0.35), (murmur(d, 6, 14), 0, 0.5)), 0.05, 0.6)),
    'riserred': (0.5, (2.0, 2.6, 1.05, 0.79, 1.28, 1.9, 0.9), lambda d, k: mixd(d, (E.riser(round(d, 3), 6000), 0, 0.8), (energy(d, 64 + k, 44, 0.4, 1.4) * ramp(d, 1.6), 0, 0.8))),
    'riserblue': (0.55, (3.22,), lambda d, k: mixd(d, (E.riser(d, 9000), 0, 0.8), (S.zap(d, 13) * ramp(d, 1.2), 0, 0.6), (tone(52, d, 2200, 1.5) * ramp(d, 1), 0, 0.5))), 'riserjade': (0.55, (1.34,), lambda d, k: mixd(d, (E.riser(d, 7000), 0, 0.7), (nz(S.howl(d))[:int(d * SR)] * ramp(d, 1), 0, 0.5))),
    'chargebig': (0.7, (1.85, 2.9, 0.62), lambda d, k: mixd(d, (energy(d, 66, 55, 0.5, 1.7) * ramp(d, 1.0), 0, 0.9), (S.zap(d, 15) * ramp(d, 0.7), 0, 0.6), (S.shimmer(d, 2000, int(30 * d), 16) * ramp(d, 0.7), 0, 0.4), (S.rumble_rise(d), 0, 0.4))),
    'beamloop': (0.62, (1.87, 2.5, 1.6, 2.05, 1.03, 0.86, 1.05), lambda d, k: S.fade(mixd(d, (beam(d, (52, 50, 88, 92, 48, 86, 98)[k]), 0, 0.8), (energy(d, 67 + k, (46, 48, 70, 66, 44, 58, 76)[k], 0.5), 0, 0.6), (S.bandpass(S.noise(d), 2600, 0.6), 0, 0.3)), 0.03, 0.2)),
    'columnloop': (0.36, (1.1, 1.3), lambda d, k: S.fade(mixd(d, (tone(64, d, 2600, 0.05), 0, 0.5), (tone(71, d, 2600, 0.05), 0, 0.4), (S.shimmer(d, 2300, int(40 * d), 18), 0, 0.5), (energy(d, 72, 82, 0.15), 0, 0.5)), 0.05, 0.3)),
    'floatloop': (0.32, (1.5,), lambda d, k: S.fade(mixd(d, (nz(S.sine(S.glide(98, 147, d), d) + 0.6 * S.sine(S.glide(148, 221, d), d)), 0, 0.7), (S.shimmer(d, 1700, 40, 19), 0, 0.5)), 0.2, 0.4)),
    'gravityloop': (0.5, (2.95, 2.65), lambda d, k: S.fade(mixd(d, (S.sine(48 * (1 + 0.04 * np.sin(2 * np.pi * 2.4 * S.t_(d))), d) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.4 * S.t_(d)) ** 2), 0, 1.2), (S.lowpass(S.saw(48, d), 260), 0, 0.5), (S.shimmer(d, 1300, int(14 * d), 21), 0, 0.2)), 0.05, 0.4)),
    'speedloop': (0.4, (2.2, 4.2, 0.9, 2.8, 1.2, 2.05, 0.7, 0.5, 2.05), lambda d, k: S.fade(whirl(d, (7, 8, 6, 5, 3, 3, 6, 6, 8)[k], 500, 4200, k), 0.05, 0.2)), 'speedup': (0.6, (0.94,), lambda d, k: mixd(d, (swell(d, 500, 7000, 0.9), 0, 0.8), (S.sine(S.glide(220, 1760, d), d) * ramp(d, 1), 0, 0.3), (S.zap(d, 24) * ramp(d, 1), 0, 0.4))),
    'afterwind': (0.34, (4.9, 3.6, 2.3, 2.5, 2.3, 2.8, 2.8, 3.1), lambda d, k: mixd(d, (wind(d, 240, 900, 73 + k, 1.0, 0.15), 0, 0.8), (crackle(int(7 * d), d), 0, 0.25))),
    'birds': (0.14, (4.6,), lambda d, k: S.fade(chirps(9, d, 14), 0.4, 0.8)), 'people': (0.13, (2.3,), lambda d, k: murmur(d, 8, 12)),
})

# ================================================================ SFX: short sounds (level, how many different takes, recipe(take))
R = {
    # 1: RAVEN throws off his disguise, the gate, the city
    'swordbreak': (0.9, 1, lambda v: mixd(1.6, (metal(620, 1.2, 81), 0, 0.8), (S.crunch(4), 0, 0.6), (shards(18, 0.9, 82, 1500), 0.03, 0.5), (S.thud(0.4), 0, 0.7))),
    'armorgrow': (0.6, 1, lambda v: mixd(1.3, *[(metal(240 + 70 * i, 0.4, 83 + i), 0.11 * i, 0.5 + 0.05 * i) for i in range(8)], (S.crunch(5), 0, 0.5), (S.growl(0.9), 0.1, 0.35))),
    'ravenreveal': (1.4, 1, lambda v: mixd(3.0, (boom(2.8, 1.4), 0, 1.2), (monster(1.9), 0, 0.7), (energy(1.8, 85, 50, 0.4), 0, 0.6), (metal(140, 1.9, 86), 0, 0.4), (swish(0.6, 200, 4200), 0, 0.5))),
    'chainrattle': (0.3, 4, lambda v: links(9 + 2 * v, 0.8, 87 + v, 1300 + 120 * v)), 'chainspread': (0.6, 3, lambda v: mixd(1.5, (S.whoosh(0.6, 200, 3000), 0, 0.7), (links(30, 1.2, 91 + v, 1300), 0.05, 0.8), *[(metal(360 + 90 * i, 0.5, 92 + i), 0.12 * i, 0.3) for i in range(4)])),
    'chainthrow': (0.62, 3, lambda v: mixd(0.95, (swish(0.4, 260 + 60 * v, 4600), 0, 0.9), (links(18, 0.7, 95 + v, 1400 + 150 * v, 1, 1.6), 0.02, 0.8), (S.thud(0.25), 0, 0.5))), 'chainwhip': (0.6, 4, lambda v: mixd(0.7, (swish(0.24, 500 + 90 * v, 6200), 0, 1), (S.highpass(S.noise(0.05), 2200) * env(0.05, 0.011), 0.13, 0.9), (links(8, 0.5, 98 + v, 1600, 1, 2), 0.1, 0.6))),
    'chainwhirl': (0.55, 2, lambda v: mixd(1.3, (whirl(1.25, 4.5, 300, 2600, 6 + v), 0, 0.9), (links(24, 1.2, 102 + v, 1400), 0, 0.55))), 'chainbreak': (0.8, 4, lambda v: mixd(1.1, (metal(760 + 110 * v, 0.6, 104 + v), 0, 0.7), (S.crunch(3), 0, 0.7), (links(14, 0.9, 106 + v, 1700, 1, 2), 0.04, 0.6), (S.thud(0.3), 0, 0.7))),
    'gatecrack': (0.75, 1, lambda v: mixd(1.4, (S.crunch(6), 0, 0.9), (S.zap(0.7, 31), 0, 0.5), (S.rumble_rise(0.9), 0, 0.4))), 'gateopen': (1.25, 1, lambda v: mixd(3.0, (boom(2.8, 1.3), 0, 1.1), (S.gong(2.4), 0, 0.5), (energy(2.0, 33, 46, 0.4), 0, 0.6), (S.whoosh(1.4, 150, 2400, 0.9), 0, 0.7))),
    'gateenter': (0.8, 1, lambda v: mixd(1.1, (reverse(S.whoosh(0.4, 250, 5200)), 0, 0.9), (sub(0.8, 120, 30), 0.3, 0.9), (S.zap(0.5, 34), 0.28, 0.4))), 'dayopen': (0.42, 1, lambda v: mixd(1.8, (S.bell(1568, 1.6), 0, 0.3), (S.bell(1976, 1.4), 0.08, 0.25), (S.shimmer(1.2, 2600, 26, 35), 0, 0.3), (S.whoosh(0.6, 5200, 700), 0, 0.5))),
    'skydark': (1.0, 1, lambda v: mixd(2.6, (S.gong(2.4), 0, 0.7), (boom(2.4, 0.9), 0, 0.9), (S.whoosh(1.8, 1800, 120, 0.9), 0, 0.7), (monster(1.4), 0.1, 0.25))), 'pushin': (0.72, 1, lambda v: mixd(1.28, (swell(1.24, 160, 5200, 1.5), 0, 1), (S.sine(S.glide(60, 240, 1.24), 1.24) * ramp(1.24, 1.4), 0, 0.5))),
    'gather': (0.55, 4, lambda v: mixd(0.5, (reverse(S.whoosh(0.44, 300 + 60 * v, 5600)), 0, 0.9), (S.sine(S.glide(160 + 20 * v, 640, 0.42), 0.42) * ramp(0.42, 1.2), 0, 0.4))), 'skyblast': (1.8, 1, lambda v: mixd(4.0, (boom(3.8, 1.9), 0, 1.4), (boom(2.4, 1.0), 0.14, 0.8), (S.roar(2.8), 0, 0.8), (distort(beam(1.4, 44), 3), 0, 0.5), (crackle(50, 2.8), 0.2, 0.35))),
    'tyres': (0.4, 1, lambda v: mixd(1.1, (nz(S.bandpass(S.saw(S.glide(900, 620, 0.8), 0.8) + 0.8 * S.saw(S.glide(1130, 760, 0.8), 0.8) + S.noise(0.8), 1500, 1.4) * at(0.8, (0, 1), (0.5, 0.8), (0.8, 0))), 0, 0.8), (burst(0.4, 2600, 0.6, 0.15), 0, 0.5), (S.thud(0.3), 0.72, 0.6))),
    'horn': (0.3, 1, lambda v: mixd(0.7, (nz(S.lowpass(S.square(392, 0.55) + S.square(494, 0.55), 2300) * S.adsr(int(0.55 * SR), 0.01, 0.05, 0.9, 0.08)), 0, 1))), 'horn2': (0.3, 1, lambda v: mixd(0.9, *[(nz(S.lowpass(S.square(311, 0.26) + S.square(370, 0.26), 1900) * S.adsr(int(0.26 * SR), 0.01, 0.05, 0.9, 0.05)), t, 1) for t in (0, 0.34)])),
    'crowdrun': (0.45, 3, lambda v: mixd(1.9, (feet(30, 1.8, 111 + v), 0, 0.8), (murmur(1.8, 113 + v, 16), 0, 0.5))), 'fallin': (0.8, 1, lambda v: mixd(0.9, (S.whoosh(0.86, 3800, 170, 0.9) * ramp(0.86, 0.5), 0, 1), (drop(520, 60, 0.85), 0, 0.3))),
    'ravenland': (1.7, 1, lambda v: mixd(3.0, (boom(2.8, 1.7), 0, 1.4), (metal(110, 2.0, 115), 0, 0.5), (S.crunch(6), 0, 0.8), (debris(26, 2.2, 116, 1.6), 0.05, 0.6))),
    # 2: the signal, ten heroes wake up
    'land': (0.4, 1, lambda v: mixd(0.4, (S.thud(0.3), 0, 0.9), (burst(0.15, 1200, 0.7, 0.04), 0, 0.5))), 'alarmred': (1.1, 1, lambda v: mixd(2.8, (boom(2.4, 1.0), 0, 1), (S.lowpass(S.saw(S.glide(62, 55, 2.2), 2.2) + S.saw(S.glide(65.7, 58, 2.2), 2.2), 700) * at(2.2, (0, 0), (0.05, 1), (2.2, 0)), 0, 0.5), (reverse(S.whoosh(0.4, 200, 2600)), 0, 0.4))),
    'redcolumn': (1.15, 1, lambda v: mixd(3.0, (boom(2.8, 1.2), 0, 1.1), (S.lowpass(beam(2.3, 48), 900), 0, 0.7), (S.whoosh(1.2, 120, 1800, 0.9), 0, 0.6))),
    **{f'awake{c}': (1.0, 1, lambda v, c=c: awake(c)) for c in IDS}, **{f'flash{c}': (0.95, 1, lambda v, c=c: flash(c)) for c in IDS}, **{f'charge{c}': (0.8, 1, lambda v, c=c: charge(c)) for c in IDS},
    'teamawake': (1.6, 1, lambda v: mixd(4.0, (boom(3.8, 1.6), 0, 1.2), (nz(E.choir((52, 59, 64, 71, 76), 2.8, 1.8)), 0, 0.5), *[(bell(c, 1.5), 0.04 * i, 0.12) for i, c in enumerate(IDS)], (S.whoosh(0.8, 240, 6800), 0, 0.6), (S.roar(1.8), 0, 0.4), (S.shimmer(2.2, 2400, 90, 117), 0.05, 0.35))),
    'teamrun': (0.55, 2, lambda v: mixd(1.8, (feet(40, 1.7, 118 + v), 0, 0.7), (S.whoosh(1.0, 260, 4600), 0, 0.7), (energy(1.4, 120 + v, 74, 0.2), 0, 0.35))), 'heroland': (0.62, 5, lambda v: mixd(0.95, (S.thud(0.45), 0, 1), (swish(0.3, 3800 - 300 * v, 300), 0, 0.5), (burst(0.25, 900 + 160 * v, 0.6, 0.06), 0.01, 0.5), (bell(IDS[(3 * v + 1) % 10], 0.8), 0.02, 0.14), (debris(5, 0.7, 122 + v), 0.03, 0.35))),
    # 3-4: RAVEN against everyone
    'surgewave': (1.45, 2, lambda v: mixd(2.6, (boom(2.4, 1.5), 0, 1.2), (S.whoosh(1.3, 2600, 120, 0.8), 0, 0.9), (distort(energy(1.4, 127 + v, 42, 0.4), 2), 0, 0.5), (S.roar(1.6), 0, 0.5))), 'surgenear': (0.95, 2, lambda v: mixd(1.3, (swell((0.86, 1.26)[v], 140, 2600, 1.3), 0, 1), (S.lowpass(S.noise((0.86, 1.26)[v]), 160) * ramp((0.86, 1.26)[v], 1.2), 0, 2.0))),
    'comet': (0.7, 2, lambda v: mixd(1.1, (S.whoosh((0.6, 1.05)[v], 5200, 260, 0.9), 0, 1), (S.roar((0.6, 1.05)[v]), 0, 0.5), (drop(700, 90, (0.6, 1.05)[v]), 0, 0.25))), 'domeup': (0.85, 1, lambda v: mixd(2.2, (S.bell(784, 2.0), 0, 0.4), (S.bell(1175, 1.8), 0.05, 0.35), (S.bell(1568, 1.5), 0.1, 0.25), (S.whoosh(0.6, 260, 5200), 0, 0.7), (S.thud(0.5), 0, 0.8), (tone(55, 1.6, 2000), 0, 0.4))),
    'domehit': (1.2, 3, lambda v: mixd(2.0, (boom(1.8, 1.0), 0, 1), (S.bell((740, 830, 659)[v], 1.6), 0, 0.35), (metal(420 + 40 * v, 1.0, 131 + v), 0, 0.25), (S.shimmer(0.9, 2800, 24, 134 + v), 0.02, 0.3), (S.whoosh(0.5, 300, 4600), 0, 0.4))),
    'palmcatch': (1.0, 2, lambda v: mixd(0.9, (punch(1.4), 0, 1), (S.thud(0.45), 0, 0.9), (metal(180 + 40 * v, 0.7, 136 + v), 0, 0.4), (S.whoosh(0.25, 4000, 500), 0, 0.4))), 'beamraven': (1.05, 3, lambda v: mixd(1.7, (distort(beam(0.85, 50 + 5 * v), 3), 0, 0.9), (boom(1.5, 1.0), 0, 0.9), (S.screech(0.4), 0, 0.15), (S.whoosh(0.5, 400, 5200), 0, 0.4))),
    'timeslow': (0.7, 2, lambda v: mixd(1.4, (drop(640, 48, 1.0), 0, 0.5), (S.whoosh(1.0, 4200, 140, 0.9), 0, 0.8), (sub(1.2, 80, 28), 0.05, 0.6))), 'towerfall': (0.95, 4, lambda v: mixd(2.8, (creak(0.5, 48 + 5 * v, v), 0, 0.3), (boom(2.0, 1.1), 0.35, 1), (debris(34, 2.3, 141 + v, 1.9), 0.25, 0.9), (S.lowpass(S.noise(2.4), 200) * hump(2.4), 0.2, 1.2), (shards(14, 1.4, 145 + v, 1500), 0.4, 0.25))),
    'glassfall': (0.42, 4, lambda v: mixd(1.6, (shards(34, 1.5, 151 + v, 1900 + 180 * v), 0, 0.8), (S.crunch(2), 0, 0.4))), 'carcrash': (0.95, 3, lambda v: mixd(1.6, (metal(170 + 40 * v, 1.0, 155 + v), 0, 0.8), (S.crunch(5), 0, 0.8), (shards(16, 1.0, 158 + v, 1700), 0.04, 0.4), (S.thud(0.5), 0, 1), (debris(8, 1.0, 161 + v), 0.1, 0.4))),
    'allcharge': (0.7, 1, lambda v: mixd(1.0, (S.shimmer(0.9, 1800, 50, 165) * ramp(0.9, 0.8), 0, 0.6), (energy(0.9, 166, 60, 0.4, 1.6) * ramp(0.9, 1), 0, 0.8), (swell(0.9, 300, 5200), 0, 0.6))), 'smokeclear': (0.72, 1, lambda v: mixd(1.6, (S.whoosh(1.4, 180, 1700, 0.9), 0, 1), (swish(0.4, 300, 3000), 0, 0.5))),
    'orbrise': (0.62, 1, lambda v: mixd(2.8, *[(S.sine(S.glide(110 + 14 * i, 220 + 34 * i, 0.5), 0.5) * hump(0.5), 0.12 * i, 0.35) for i in range(18)], (energy(2.6, 167, 44, 0.3, 0.8) * ramp(2.6, 0.9), 0, 0.7), (swell(2.6, 200, 2400, 1.2), 0, 0.5))), 'orbfall': (0.34, 4, orb), 'orbfly': (0.4, 3, lambda v: mixd(0.5, (swish(0.4, 2600 + 400 * v, 500), 0, 0.9), (drop(600 - 80 * v, 160, 0.4), 0, 0.3))), 'orbhit': (0.62, 4, small),
    'liftdebris': (0.6, 3, lambda v: mixd(1.8, (S.sine(S.glide(46, 98 + 8 * v, 1.6), 1.6) * hump(1.6), 0, 0.9), (debris(24, 1.6, 171 + v, 1.4), 0.05, 0.7), (tone(50 + v, 1.5, 900, 0.4), 0, 0.3))), 'ribbonspin': (0.42, 3, lambda v: mixd(1.1, (whirl(1.0, 3.5 + v, 600, 4200, 8 + v), 0, 0.9), (S.shimmer(0.9, 2200 + 200 * v, 22, 175 + v), 0, 0.4), (A.flute((83, 86, 88)[v], 0.6), 0, 0.1))),
    'gravitydrop': (1.15, 3, lambda v: mixd(2.0, (sub(1.8, 130 - 12 * v, 22), 0, 1.2), (boom(1.8, 1.2), 0.02, 0.9), (drop(260 - 30 * v, 34, 0.9), 0, 0.35), (debris(12, 1.4, 181 + v, 1.6), 0.04, 0.4))), 'debrisfall': (0.45, 3, lambda v: mixd(2.4, (debris(38, 2.2, 185 + v, 1.3), 0, 0.9), (S.lowpass(S.noise(2.2), 240) * at(2.2, (0, 1), (2.2, 0)), 0, 0.8))),
    # 5: they fight as one
    'multiply': (0.7, 1, lambda v: mixd(1.2, *[(swish(0.26, 500 + 90 * i, 4400 + 250 * i), 0.055 * i, 0.5) for i in range(10)], (S.zap(0.7, 191), 0, 0.4), (S.shimmer(0.8, 2600, 24, 192), 0.1, 0.3))), 'fireshot': (0.55, 3, lambda v: mixd(0.8, (S.roar(0.6), 0, 0.6), (swish(0.4, 320 + 60 * v, 3600), 0, 0.8), (S.thud(0.25), 0, 0.5))),
    'beamblue': (1.6, 1, lambda v: mixd(2.6, (beam(1.9, 98), 0, 0.8), (boom(2.4, 1.5), 0, 1.2), (S.zap(1.4, 193), 0, 0.5), (S.shimmer(1.5, 2300, 50, 194), 0, 0.3), (S.whoosh(0.7, 300, 7000), 0, 0.5))),
    # 6: the true power
    'pulse': (0.62, 3, lambda v: mixd(0.5, (S.sine(S.glide(98, 49, 0.3), 0.3) * env(0.3, 0.09), 0, 1), (S.bell((659, 784, 988)[v], 0.45), 0, 0.14), (burst(0.1, 1600, 0.7, 0.03), 0, 0.2))), 'pulsebig': (1.0, 4, lambda v: mixd(1.2, (boom(1.0, 0.7), 0, 1), (S.bell((659, 784, 880, 988)[v], 1.1), 0, 0.25), (swish(0.4, 300, 3600 + 700 * v), 0, 0.5))),
    'aurapop': (0.7, 9, lambda v: mixd(1.0, (S.thud(0.3), 0, 0.7), (S.bell(S.mtof((64, 67, 69, 71, 74, 76, 79, 81, 83)[v] + 5), 0.9), 0, 0.35), (swish(0.3, 300, 4200), 0, 0.6))), 'ringopen': (0.6, 4, lambda v: mixd(0.7, (S.sine(S.glide(140 + 20 * v, 420 + 60 * v, 0.3), 0.3) * hump(0.3), 0, 0.7), (S.bell((988, 1109, 1175, 1319)[v], 0.6), 0.05, 0.3), (swish(0.22, 700, 4600), 0, 0.5))),
    'bloom': (0.7, 1, lambda v: mixd(1.6, (S.shimmer(1.4, 2000, 60, 201), 0, 0.6), (S.whoosh(0.7, 300, 5600), 0, 0.8), (S.bell(1245, 1.3), 0, 0.25), (S.thud(0.4), 0, 0.6))), 'platelock': (0.5, 8, lambda v: mixd(0.4, (burst(0.04, 2300 + 150 * v, 1.0, 0.009), 0, 0.9), (S.bell(S.mtof((76, 78, 79, 81, 83, 86, 88, 91)[v]), 0.38), 0.01, 0.4), (S.thud(0.15), 0, 0.4))),
    # 7: ten ultimate attacks
    'sunfall': (1.1, 2, lambda v: mixd(1.9, (S.whoosh(1.6, 1300, 90, 0.8), 0, 1), (S.roar(1.6), 0, 0.7), (S.lowpass(S.noise(1.7), 130) * ramp(1.7, 0.8), 0, 1.8), (distort(energy(1.5, 203 + v, 38, 0.3), 2), 0, 0.4))), 'shockblast': (1.25, 2, lambda v: mixd(2.2, (boom(2.0, 1.4), 0, 1.2), (S.whoosh(0.8, 3800, 160, 0.9), 0, 0.8), (S.shimmer(1.1, 2300, 30, 205 + v), 0.02, 0.25))),
    'beamclash': (1.35, 1, lambda v: mixd(2.4, (boom(2.2, 1.4), 0, 1.1), (metal(210, 1.6, 207), 0, 0.4), (distort(beam(1.6, 70), 3), 0, 0.5), (S.zap(1.6, 208), 0, 0.6), (crackle(50, 1.8), 0, 0.5))), **{f'join{i}': (0.62, 1, lambda v, i=i: mixd(1.1, (swish(0.4, 300 + 60 * i, 4600 + 300 * i), 0, 0.7), (S.bell(S.mtof((69, 72, 74, 76, 79, 81, 84, 86, 88)[i]), 1.0), 0.03, 0.4), (tone((57, 60, 62, 64, 67, 69, 72, 74, 76)[i], 0.7, 2600, 0.02), 0, 0.4), (S.thud(0.25), 0, 0.5))) for i in range(9)},
    'prismbeam': (1.35, 2, lambda v: mixd(2.0, *[(beam(1.5, f), 0, 0.35) for f in (110, 131, 165, 220)], (boom(1.8, 1.2), 0, 1), (S.shimmer(1.5, 2400, 70, 211 + v), 0, 0.45), (S.whoosh(0.7, 300, 7000), 0, 0.6))), 'lightrelease': (0.8, 1, lambda v: mixd(3.2, (S.shimmer(3.0, 2200, 110, 213), 0, 0.6), (nz(E.choir((60, 64, 67, 72, 76), 2.8, 1.5)), 0, 0.5), (S.whoosh(2.2, 5600, 260, 0.9), 0, 0.6))),
    'ash': (0.36, 1, lambda v: mixd(1.8, (S.hiss(1.6), 0, 0.5), (crackle(60, 1.6), 0, 0.5), (S.whoosh(1.4, 1800, 300), 0, 0.5))), 'aurafade': (0.42, 1, lambda v: mixd(1.8, (S.shimmer(1.6, 1700, 40, 215) * at(1.6, (0, 1), (1.6, 0.1)), 0, 0.6), (drop(330, 80, 1.4), 0, 0.25), (S.whoosh(1.4, 2400, 200), 0, 0.6))),
    # 8: the ending
    'auraglow': (0.36, 1, lambda v: mixd(2.2, (tone(60, 2.0, 1500, 0.6), 0, 0.5), (tone(67, 2.0, 1500, 0.6), 0, 0.4), (S.shimmer(1.9, 2000, 36, 217), 0, 0.4))), 'screenoff': (0.6, 1, lambda v: mixd(0.9, (drop(900, 40, 0.5), 0, 0.7), (S.tick(), 0, 0.7), (burst(0.2, 3200, 0.6, 0.05), 0, 0.4), (sub(0.6, 90, 30), 0.05, 0.6))),
    'ghostfire': (0.7, 1, lambda v: S.fade(mixd(1.5, (nz(S.howl(1.4)), 0, 0.5), (wind(1.45, 300, 1700, 219, 1.4, 0.5), 0, 0.8), (S.hiss(1.4), 0, 0.3)), 0.05, 0.1)), 'textout': (0.25, 1, lambda v: mixd(0.4, (S.whoosh(0.36, 2200, 200), 0, 1))),
}
A.R.update(R); [A.BED.pop(k, None) for k in R]
A.PAN.update({'orbfall': 0.6, 'orbhit': 0.5, 'heroland': 0.55, 'orbfly': 0.5, 'glassfall': 0.45, 'carcrash': 0.5, 'towerfall': 0.5, 'chainrattle': 0.35, 'chainthrow': 0.3, 'chainwhip': 0.35, 'ringopen': 0.5, 'platelock': 0.45, 'aurapop': 0.5, 'debrisfall': 0.3, 'crowdrun': 0.35, 'horn': -0.5, 'horn2': 0.6, 'bindtight': 0.3, 'dash': 0.3, 'fireshot': 0.4, 'slash': 0.25,
              **{f'join{i}': (-0.6, 0.6, -0.45, 0.45, -0.3, 0.3, -0.7, 0.7, 0)[i] for i in range(9)}, **{f'awake{c}': p for c, p in zip(IDS, (0, 0.15, 0.45, -0.75, 0.75, -0.6, -0.3, -0.45, 0.3, 0.6))}})
A.TRIM.update({'heart': 0.62, 'boomdeep': 0.9, 'slash': 0.48, 'dash': 0.58, 'whoosh': 0.6, 'grind': 0.5, 'titleboom': 0.55, 'explode': 0.72, 'explodebig': 0.85, 'megablast': 0.8, 'fire': 0.7, 'zap': 0.7, 'jump': 0.8})   # these come very often here: small, so that the big blows stay big
for _n, _g in {'rockbreak': 0.65, 'clash': 0.62, 'bindtight': 0.65, 'heavystep': 0.7, 'shieldhit': 0.8, 'firepunch': 0.8, 'shockpunch': 0.75, 'liftdebris': 0.85, 'orbfall': 0.75, 'orbhit': 0.7, 'chainthrow': 0.8, 'chainwhip': 0.75, 'gravitydrop': 0.75, 'towerfall': 0.75, 'domehit': 0.85, 'debrisfall': 0.8, 'carcrash': 0.75, 'platelock': 0.8}.items(): A.R[_n] = (A.R[_n][0] * _g, *A.R[_n][1:])
A.DUCK.update({'skyblast': 0.35, 'surgewave': 0.5, 'ravenland': 0.4, 'ravenreveal': 0.6, 'gateopen': 0.6, 'beamblue': 0.6, 'prismbeam': 0.7, 'towerfall': 0.75, 'gravitydrop': 0.6, 'domehit': 0.6, 'shockblast': 0.6, 'beamraven': 0.65, 'titleboom': 0.8, 'explode': 0.75, 'finalboom': 0.7})
WITHBAND = ((42.4, 42.7), (52.4, 52.7), (215, 215.2), (266.6, 266.8))                        # here the band is part of the blow: it does not step back

E.HITS[1] = lambda: mixd(0.4, (punch(1.3), 0, 1.7), (S.impact(0.3, 0.6), 0, 0.5))              # quick combos must cut through the drums (as in the motion test)
E.HITS[2] = lambda: mixd(0.6, (punch(1.4), 0, 1.9), (S.impact(0.5, 0.8), 0, 0.8))
for _c in IDS: E.WHO[_c + '_A'] = lambda c=_c: mixd(0.6, (E.WHO[c](), 0, 1), (swish(0.3, 500, 4600), 0, 0.25), (S.zap(0.25, 3) if c in ('BLUE', 'CYAN') else S.roar(0.4) if c in ('RED', 'ORANGE') else S.bell(S.mtof(A.NOTE[c] + 12), 0.5), 0, 0.14))
E.WHO['RAVEN'] = lambda: mixd(0.6, (drop(130, 36, 0.45), 0, 0.5), (distort(S.bandpass(S.noise(0.25), 900, 0.8) * env(0.25, 0.06), 3), 0, 0.3), (metal(170, 0.5, 221), 0, 0.2))


def sfx_bed():
    """Long sounds and short sounds on two buffers. Every big blow first pushes the tails of the older short sounds down, so it hits into a clean space."""
    B, L, cache, cnt = A.Bus(), A.Bus(), {}, {}
    def get(k, f):
        if k not in cache: cache[k] = np.asarray(f(), dtype=np.float32)
        return cache[k]
    miss = {e['sfx'] for e in EV if 'sfx' in e} - {'silence'} - set(A.BED) - set(A.R) - set(E.R)
    if miss: raise SystemExit(f'no recipe for: {sorted(miss)}')
    big, clear = [e['t'] for e in EV if e.get('hit') == 4 or A.DUCK.get(e.get('sfx'), 1) <= 0.6], []
    for i, t in enumerate(big):
        if i == 0 or t - big[i - 1] > 0.3: clear.append(min(e['t'] for e in EV if t - 0.06 < e['t'] <= t))
    for e in EV:
        t, n = e['t'], e.get('sfx')
        while clear and t >= clear[0]: B.cut(clear.pop(0), 0.05, 0.42)
        if 'hit' in e:
            B.put(get(('h', e['hit']), E.HITS[e['hit']]), t, (0, 0.4, 0.52, 0.72, 1.0)[e['hit']])
            if e.get('who') in E.WHO: B.put(get(('w', e['who']), E.WHO[e['who']]), t, 0.3 + 0.12 * e['hit'], 0.2)
            continue
        if n == 'silence': B.cut(t, 0.14, 1 - e['g']); L.cut(t, 0.14, 1 - e['g']); continue  # a silence ends the tails of everything before it
        k = cnt[n] = cnt.get(n, -1) + 1; pan = A.PAN.get(n, 0) * (-1) ** k
        if n in A.BED: lv, ds, f = A.BED[n]; L.put(nz(f(ds[k % len(ds)], k % len(ds))), t, lv * e['g'], pan)
        elif n in A.R: lv, takes, f = A.R[n]; B.put(get((n, k % takes), lambda: nz(f(k % takes))), t, lv * e['g'], pan)
        else: B.put(get(n, E.R[n]), t, 0.8 * e['g'] * A.TRIM.get(n, 1), pan)
    B.x += L.x
    return B


def build(kind):
    S._rng = rg(7 if kind == 'music' else 11)
    if kind == 'music':
        g = np.interp(np.arange(N) / SR, *zip(*M.AUTO)).astype(np.float32); x = M.music().x
        for e in EV:                                                                         # the music makes room for the biggest hits
            k = None if any(a < e['t'] < b for a, b in WITHBAND) else 0.45 if e.get('hit') == 4 else A.DUCK.get(e.get('sfx'))
            if k: i = int(e['t'] * SR); L = min(int(0.5 * SR), N - i); g[i:i + L] = np.minimum(g[i:i + L], g[i:i + L] * np.linspace(k, 1, L))
        y = A.room(S.soft_clip(x * g * 0.8, 1.2), 1.5, 0.22, 21)
    else: y = A.room(S.soft_clip(sfx_bed().x * 0.75, 1.3), 1.1, 0.15, 31)
    a, b = (int(t * SR) for t in A.BLACK); f = int(0.16 * SR); y[a:a + f] *= (np.linspace(1, 0, f) ** 2)[:, None]; y[a + f:b] = 0
    y[-int(0.25 * SR):] *= np.linspace(1, 0, int(0.25 * SR))[:, None]
    y = y / np.max(np.abs(y)) * 0.92; f = AUD / ('music_raw.wav' if kind == 'music' else 'sfx_bed_raw.wav')
    if A.ONLY: w = np.interp(np.arange(N) / SR, (A.ONLY[0] - 0.3, A.ONLY[0], A.ONLY[1], A.ONLY[1] + 0.6), (0, 1, 1, 0)).astype(np.float32)[:, None]; y = np.where(w > 0, A.rd(f) * (1 - w) + y * w, A.rd(f))
    S.write(f, y)
    return kind


VOL, CEIL = A.VOL, 0.62                                                                      # dB in the mix; limiter: highest true peak before the final volume step (higher than in EP.2: this episode is denser, its blows need the room)


def master():
    """EP.2's master with a lighter touch: the SFX push the music down less and let go sooner, so the theme stays there during the long fights."""
    m, s = A.eq(A.rd(AUD / 'music_raw.wav')), A.eq(A.rd(AUD / 'sfx_bed_raw.wav')); a, b = (10 ** (VOL[k] / 20) for k in ('music', 'sfx_bed')); h = SR // 200; k = N // h; pos = (np.arange(k) + 0.5) * h; t = np.arange(N)
    e = A.follow(np.sqrt(((s * b).reshape(k, h, 2) ** 2).mean((1, 2))), 0.14, h / SR); m *= np.interp(t, pos, 1 - 0.32 * np.clip(e / 0.2, 0, 1)).astype(np.float32)[:, None]
    over = np.maximum(1, A.true_peak(m * a + s * b, h) / CEIL); over = np.maximum.reduce([np.roll(over, -i) for i in range(-1, 4)]); G = 1 / (1 + A.follow(over - 1, 0.09, h / SR))
    print(f'limiter: works {np.mean(G < 0.98) * 100:.0f}% of the time, most {20 * np.log10(G.min()):.1f} dB'); G = np.interp(t, pos, G).astype(np.float32)[:, None]; S.write(AUD / 'music.wav', m * G); S.write(AUD / 'sfx_bed.wav', s * G)


if __name__ == '__main__':
    VOL.update(music=-3.0, sfx_bed=-6.6); A.build, A.master = build, master; A.main()
