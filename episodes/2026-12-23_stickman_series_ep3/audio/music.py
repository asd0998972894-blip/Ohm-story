"""The music of EP.3 THE FIRST INVASION (300 s). Two tempos that meet every 5 seconds: 96 BPM for the story, 144 BPM for the fight.

Heroes: their motif from EP.1. Villain: his motif from EP.1. New: RAVEN's riff (two distorted guitars), made from the villain's notes E F Bb.
In scenes 3-4 the riff cuts off the heroes' theme every time; in scene 5 the theme gets one more player per hero;
in scene 7 the key climbs with every pair of ultimate attacks (Em, Fm, F#m, Gm, Am); after the last blast the music sinks into the dark:
the broken city, their theme alone in E minor - and somebody is watching.
"""
from functools import lru_cache
import numpy as np
from band import A, E, S, SR, N, blank

strings, flute, glass, MEL4, MEL2, VD = A.strings, A.flute, A.glass, A.MEL4, A.MEL2, A.VD
q, b_ = 0.15625, 0.625                                                                       # sixteenth and beat at 96 BPM
B4 = 5 / 12; u = B4 / 4; BAR = 4 * B4                                                        # beat, sixteenth and bar at 144 BPM

# music level over time: quiet scenes stay quiet, but not so quiet that a phone speaker loses them
AUTO = [(0, 1.1), (6.1, 1.1), (6.25, 1), (12.45, 1), (12.5, 1.45), (14.95, 1.45), (15.0, 1.1), (17.5, 1), (30, 1), (30.05, 0.95), (35.4, 0.95), (35.5, 1.15), (41, 1.15), (42.4, 1.05), (42.5, 1), (59.9, 1), (60, 1.16), (86, 1.16), (87, 1.18), (90, 1.1), (94.6, 1.1), (95, 1.1),
        (124.8, 1.1), (125.6, 1.2), (129, 1.2), (130, 1.1), (170.4, 1.1), (175, 1.05), (176.5, 1.2), (184, 1.2), (187.5, 1.05), (190, 1), (219.9, 1), (220, 1.22), (266.6, 1.2), (270, 1.1), (273, 1.2), (281.5, 1.25), (283.1, 1.2), (290.5, 1.2), (290.7, 1), (300, 1.05)]


@lru_cache(None)
def gtr(m, dur, side=0, mute=False):
    """RAVEN's instrument: a distorted power chord (root, fifth, octave). side = left or right guitar, each tuned a little differently."""
    x = sum(g * S.saw(S.mtof(m + k) * (1 + d), dur) for k, g in ((0, 1.0), (7, 0.7), (12, 0.45)) for d in ((-0.0035, 0.0018), (-0.0012, 0.0041))[side])
    n = len(x); x = S.soft_clip(x * (S.env_exp(n, dur / 2.2) if mute else 1.0), 3.0)
    return S.norm(S.lowpass(S.highpass(x, 95), 3400, 3) * S.adsr(n, 0.003, 0.05, 0.85, min(0.06, dur * 0.25)), 0.9)


@lru_cache(None)
def horn(m, dur, cut=1500): return (0.75 * E.brass((m,), dur, cut) + 0.4 * strings((m,), dur, cut, 0.12)).astype(np.float32)


RIFF = {0: 28, 2: 28, 4: 34, 6: 28, 8: 29, 10: 28, 13: 34, 14: 33, 16: 28, 18: 28, 20: 34, 22: 28, 24: 35, 26: 34, 28: 29, 30: 28}                      # RAVEN: 2 bars, sixteenth steps
CALL = {0: (52, 4), 4: (53, 2), 6: (52, 2), 8: (58, 6), 14: (57, 2), 16: (52, 4), 20: (53, 2), 22: (55, 2), 24: (58, 4), 28: (59, 4)}                      # and his call over it
_k = sorted(RIFF) + [32]; RLEN = {a: b - a for a, b in zip(_k, _k[1:])}


def music():
    B = A.Bus(); P, cut = B.put, B.cut
    r4 = lambda x: round(x, 4)
    def gt(t, m, d, g, mute=False): P(gtr(m, r4(d), 0, mute), t, g, -0.75); P(gtr(m, r4(d), 1, mute), t, g, 0.75)

    def heroic(t0, t1, bpm=144, lay='kshbpram', power=1.0, bar0=0, voice=E.lead, vg=1.0, oct_=0, begin=0.0, bus=B, tr=0):
        """The heroes' theme. lay = who plays: k kick, s snare, h hats, b bass, p pad, r brass, a arpeggio, m melody, o melody one octave up, c choir, t tom fills, v strings, g guitars, x running strings. tr = key."""
        put, dt = bus.put, 60 / bpm / 4
        for i in range(int(round((t1 - t0) / dt))):
            t, s, bar = t0 + i * dt, i % 16, i // 16 + bar0
            if t < begin - 1e-6: continue
            ch, rt = E.HERO[bar % 4]; ch = [c + tr for c in ch]; rt += tr; ch4 = tuple(ch) + (ch[0] + 12,); bl = r4(min(16 * dt, t1 - t + 0.3))
            if 'k' in lay and (s in (0, 8) or (power > 0.9 and s in (6, 11))): put(E.KICK, t, 0.9)
            if 's' in lay and s in (4, 12): put(E.SNARE, t, 0.62); put(E.CLAP, t, 0.2 * power)
            if 'h' in lay:
                put(E.HAT, t, 0.24 if s % 4 == 2 else 0.11, 0.25)
                if s == 14: put(E.OHAT, t, 0.12, 0.25)
            if 'b' in lay and s % 2 == 0: put(E.bass(rt + (12 if s in (6, 14) else 0), r4(2 * dt * 0.92)), t, 0.52)
            if s == 0:
                if 'p' in lay: put(E.pad(ch4, bl, 2100), t, 0.42)
                if 'v' in lay: put(strings(tuple(c + 12 for c in ch), bl, 2600, 0.3), t, 0.24 * power)
                if 'c' in lay: put(E.choir(tuple(c + 12 for c in ch), bl, 1.4), t, 0.3 * power)
            if 'r' in lay and s in (0, 3, 6): put(E.brass(tuple(ch), r4(2.2 * dt), 2800), t, 0.24 * power)
            if 'g' in lay and s in (0, 3, 6, 8, 10, 12, 14): d = r4((3 if s in (0, 3) else 2) * dt * 0.95); [put(gtr(rt, d, k, s not in (0, 6, 12)), t, 0.1 * power, (-0.75, 0.75)[k]) for k in (0, 1)]
            if 'a' in lay: put(E.pluck(ch4[(s * 3) % 4] + 12, r4(dt * 1.6)), t, 0.14, (-0.55, 0.55)[i % 2])
            if 'x' in lay: put(strings((ch4[(0, 1, 2, 3, 2, 1, 2, 3)[s % 8]] + 12,), r4(dt * 1.25), 3200, 0.015), t, 0.15 * power, (-0.4, 0.4)[i % 2])
            if 't' in lay and bar % 4 == 3 and s >= 12: put(S.tom(150 - 16 * (s - 12), 0.25), t, 0.5, (s - 13.5) * 0.35)
            if (bar % 4) * 16 + s in MEL4:
                m, L = MEL4[(bar % 4) * 16 + s]; m += tr; d = r4(min(L * dt * 1.05, t1 - t))
                if 'm' in lay: put(voice(m - 12 + oct_, d), t, 0.24 * power * vg)
                if 'o' in lay: put(E.lead(m + oct_, d, 7000), t, 0.1)

    def raven(t0, t1, bpm=144, power=1.0, lay='dbgmc', begin=0.0, bar0=0):
        """RAVEN's theme. d drums, b bass, g guitars, m his call (brass), c choir, s nervous strings."""
        dt = 60 / bpm / 4
        for i in range(int(round((t1 - t0) / dt))):
            t, s, bar = t0 + i * dt, i % 16, i // 16 + bar0; k = (bar % 2) * 16 + s
            if t < begin - 1e-6: continue
            if 'd' in lay:
                if s in (0, 3, 6, 8, 11, 14): P(E.KICK, t, 0.9)
                if s in (4, 12): P(E.SNARE, t, 0.66); P(E.CLAP, t, 0.2)
                if s % 2 == 0: P(E.HAT, t, 0.15, 0.25)
                if s in (0, 8): P(E.taiko(50), t, 0.5 * power)
            if k in RIFF:
                d = r4(min(RLEN[k] * dt * 0.95, t1 - t))
                if 'g' in lay: gt(t, RIFF[k] + 12, d, 0.17 * power, RIFF[k] == 28 and k % 16)
                if 'b' in lay: P(E.bass(RIFF[k], d, 900, 4.0), t, 0.5)
            if 'm' in lay and k in CALL: m, L = CALL[k]; P(E.brass((m - 12, m, m + 7 if m != 58 else m + 6), r4(min(L * dt * 0.95, t1 - t)), 1900), t, 0.32 * power)
            if 'c' in lay and s == 0: P(E.choir((52, 53, 58) if bar % 2 == 0 else (52, 55, 58, 64), r4(min(16 * dt, t1 - t + 0.3)), 1.3), t, 0.3 * power)
            if 's' in lay: P(strings((((64, 65, 64, 70, 69, 65, 64, 58)[s % 8]),), r4(dt * 1.2), 3000, 0.012), t, 0.16 * power, (-0.4, 0.4)[i % 2])

    def vill(t0, dt, g=1.0, cut_=1500, upto=99.0, up=0):                                     # the villain's motif alone, any speed
        for s, m in E.VILL:
            if s * dt < upto: P(E.brass((m + up, m + 12 + up), r4(dt * 2.6), cut_), t0 + s * dt, 0.42 * g)

    def pn(t, m, g, d=2.6, pan=0.0): P(E.piano(m, d), t, g, pan); P(E.piano(m + 12, d), t, g * 0.28, pan)
    def roll(t0, t1, n, x, g0, g1, bend=1.6):                                                # n hits from t0 to t1, faster and louder
        for i in range(n): k = i / (n - 1); P(x, t0 + (t1 - t0) * (1 - (1 - k) ** bend), g0 + (g1 - g0) * k)

    def hit(t, ch, dur=1.6, g=1.0, low=28, cut_=2600):                                       # the whole band on one chord
        P(E.crash(), t, 0.5 * g); P(E.choir(tuple(ch), r4(dur + 0.3), 1.5), t, 0.6 * g); P(E.brass((low + 12, *ch[:3]), r4(dur * 0.8), cut_), t, 0.45 * g); P(E.taiko(44, 1.4), t, 0.9 * g); P(E.pad((low, low + 12, low + 19), r4(dur + 0.2), 700), t, 0.5 * g)

    def card(t, tr, dur=1.25, g=1.0):
        """A skill name on the screen: the groove stops, one huge chord, then the drums pull into the first blow."""
        hit(t, (52 + tr, 59 + tr, 64 + tr, 67 + tr, 71 + tr), dur - 0.1, g, 28 + tr if tr < 5 else 33); gt(t, 40 + tr if tr < 5 else 45, dur * 0.7, 0.15 * g)
        P(E.lead(76 + tr, 0.3), t, 0.2 * g); P(E.riser(r4(dur * 0.62), 9000), t + dur * 0.38, 0.34); roll(t + dur - 2 * B4, t + dur - 0.05, 8, E.SNARE, 0.12, 0.42, 1.0)
        for i in range(4): P(S.tom(150 - 20 * i, 0.25), t + dur - B4 + i * u, 0.5, (i - 1.5) * 0.3)

    # ================================================================ 1. THE INVASION BEGINS (0-30), 96 BPM
    P(E.brass((28, 40, 46), 1.4, 1500), 0.0, 0.7); P(E.taiko(38, 1.8), 0.0, 0.9)            # EP.2's last chord: the story goes on right there
    P(E.pad((28, 35, 40), 4.2, 460), 0.0, 0.95); P(E.choir((40, 47, 52), 3.9, 0.7), 0.1, 0.42); vill(0.625, q, 0.85, 950)
    for t, g in ((1.25, 0.4), (2.5, 0.8), (3.6, 0.9)): P(E.taiko(42, 1.5), t, g)
    P(strings((52, 53), 2.4, 1100, 1.8), 1.5, 0.26)
    P(E.pad((28, 34, 41), 2.7, 700), 3.75, 0.85); P(E.choir((52, 53, 58), 2.5, 1.2), 3.8, 0.42); P(E.riser(2.44, 7000), 3.78, 0.36)                          # his disguise burns
    for i in range(16): P(strings(((52, 53, 52, 58, 57, 53, 52, 47)[i % 8] + (12 if i > 7 else 0),), 0.19, 2600, 0.015), 3.75 + i * q, 0.12 + 0.012 * i, (-0.4, 0.4)[i % 2])
    roll(5.0, 6.18, 12, E.taiko(56, 0.7), 0.3, 0.8, 1.4); cut(6.2, 0.04)
    hit(6.25, (52, 58, 64, 65, 70), 1.4, 1.2); raven(6.25, 7.5, 96, 1.25, 'bg')                                                                             # RAVEN
    raven(7.5, 11.25, 96, 0.9, 'bgms'); [P(E.taiko(46, 1.2), 7.5 + i * b_, 0.55 + 0.05 * i) for i in range(6)]; [P(E.KICK, 7.5 + i * b_, 0.8) for i in range(6)]
    hit(8.75, (52, 53, 59, 64), 2.2, 0.8); cut(11.22, 0.05); P(E.pad((28, 29, 40), 1.3, 900), 11.25, 0.7); P(E.riser(1.22, 9000), 11.26, 0.5); roll(11.3, 12.44, 14, E.taiko(60, 0.6), 0.25, 0.7, 1.5); cut(12.47, 0.03)
    # one bar of a normal, happy day
    P(E.pad((48, 55, 60, 64), 1.3, 1900), 12.5, 0.3); P(E.pad((53, 57, 60, 65), 1.3, 1900), 13.75, 0.3)
    for s, m, L in ((0, 76, 2), (2, 79, 2), (4, 84, 3), (7, 83, 1), (8, 81, 2), (10, 79, 2), (12, 76, 2), (14, 79, 2)): P(flute(m, r4(L * q * 1.05)), 12.5 + s * q, 0.2, 0.2); P(E.pluck(m - 12, 0.3), 12.5 + s * q, 0.14, -0.3)
    for i in range(16): P(E.pluck(((60, 64, 67, 72) if i < 8 else (57, 60, 65, 69))[(i * 3) % 4] + 12, 0.24), 12.5 + i * q, 0.09, (-0.5, 0.5)[i % 2])
    cut(14.98, 0.05)
    P(E.taiko(40, 1.8), 15.0, 1.0); P(E.pad((28, 29, 34), 2.6, 520), 15.0, 0.95); P(E.choir((40, 46, 53), 2.5, 1.0), 15.05, 0.5); P(strings((64, 65, 70), 2.4, 2600, 2.0), 15.1, 0.34); P(E.riser(1.2, 8000), 16.26, 0.45); roll(16.25, 17.44, 12, E.taiko(58, 0.6), 0.2, 0.75, 1.4); cut(17.47, 0.03)
    hit(17.5, (52, 53, 58, 64, 70), 2.0, 1.2); raven(17.5, 20.0, 96, 1.1, 'dbgc')
    raven(20.0, 23.75, 96, 0.8, 'bs'); [(P(E.KICK, 20 + i * b_, 0.85), P(E.taiko(52, 0.9), 20 + i * b_, 0.4), P(E.taiko(70, 0.5), 20 + (i + 0.75) * b_, 0.3)) for i in range(6)]                 # panic in the street
    P(strings((76, 77), 3.6, 2600, 3.0), 20.1, 0.16); P(E.brass((40, 46), 0.5, 1500), 21.25, 0.3); P(E.brass((41, 47), 0.5, 1700), 22.5, 0.34); cut(23.72, 0.06)
    for i, (ch, rt) in enumerate((((52, 59, 64, 67), 28), ((53, 56, 60, 65), 29), ((52, 58, 62, 70), 34))):                                               # he comes down like a king
        t = 23.75 + i * 1.25; P(E.choir(ch, 1.45, 1.4), t, 0.62); P(E.brass((rt + 12, *ch[:3]), 1.2, 1900), t, 0.42); P(E.pad((rt, rt + 7), 1.35, 420), t, 0.7); P(E.taiko(42, 1.6), t, 0.9); P(E.taiko(50, 0.8), t + b_, 0.45); P(E.crash(), t, 0.22)
    P(E.riser(0.85, 7000), 26.64, 0.4); cut(27.46, 0.04)
    hit(27.52, (52, 53, 58, 64), 1.5, 1.2); raven(27.5, 30.0, 96, 1.2, 'dbgm', begin=27.6); cut(29.96, 0.06)

    # ================================================================ 2. THE HEROES RESPOND (30-60), 144 BPM
    heroic(30, 35.4, 144, 'khbpa', 0.75); heroic(30, 35.4, 144, 'm', 0.75, voice=flute, vg=1.25, oct_=12); [P(E.SNARE, 30 + i * B4, 0.3) for i in (1, 3, 5, 7, 9, 11)]
    x = E.lead(66, 0.6) * 0.5 + E.brass((50, 54, 57), 0.6) * 0.5                             # the light turns red: the band sinks like a slowed tape
    cut(35.42, 0.05); P(np.interp(np.cumsum(np.linspace(1, 0.1, len(x) * 2)), np.arange(len(x)), x).astype(np.float32), 35.42, 0.5)
    P(E.pad((28, 29, 34), 3.0, 480), 35.5, 0.85); P(strings((52, 53), 2.7, 1000, 1.4), 35.7, 0.32); vill(36.25, u, 0.5, 700); P(E.taiko(44, 1.4), 36.67, 0.45); P(E.taiko(44, 1.4), 37.5, 0.55)
    P(E.brass((28, 34, 40), 1.6, 1500), 38.35, 0.5); P(E.choir((52, 53, 58), 2.5, 1.1), 38.36, 0.46); P(E.pad((28, 34, 40), 2.6, 620), 38.35, 0.8)
    for i in range(3): P(E.taiko(44, 1.4), 38.3333 + i * 2 * B4, 0.8 - 0.1 * i)
    P(strings((52, 59, 64, 71), 1.72, 2800, 1.5), 40.75, 0.46); P(E.riser(1.6, 9000), 40.86, 0.36); roll(41.25, 42.44, 14, E.SNARE, 0.08, 0.5, 1.5); [(P(E.lead(m - 12, 0.4), t, 0.24), P(strings((m,), 0.5, 3000, 0.05), t, 0.22)) for t, m in ((41.25, 71), (41.6667, 74), (42.0833, 75))]; cut(42.46, 0.04)
    hit(42.5, (52, 59, 64, 71, 76), 1.6, 1.25); heroic(42.5, 44.1667, 144, 'bp', 1.0); P(E.lead(64, 0.8), 42.5, 0.3)
    for i, m in enumerate((64, 67, 71, 74, 76, 79, 83, 86, 88)): P(strings((m,), 0.7, 3400, 0.02), 42.92 + 0.0955 * i, 0.16 + 0.012 * i, (-0.5, 0.5)[i % 2]); P(E.taiko(56 + 3 * i, 0.5), 42.92 + 0.0955 * i, 0.3 + 0.03 * i)   # nine lights go on, one after the other
    roll(43.75, 44.12, 5, E.SNARE, 0.2, 0.5, 1.0); P(E.crash(), 44.1667, 0.55); heroic(44.1667, 52.5, 144, 'kshbpramtvg', 1.12, bar0=1)
    for i in range(10): P(E.brass(((48, 55, 60, 64), (55, 62, 67, 71), (50, 57, 62, 66), (52, 59, 64, 67), (48, 55, 60, 64))[i // 2], 0.3, 3400), 44.1667 + i * 2 * B4, 0.3); i % 2 and P(E.crash(), 44.1667 + i * 2 * B4, 0.22)      # one blow for every close-up
    P(E.riser(0.8, 9000), 51.68, 0.36); hit(52.5, (55, 62, 67, 71, 79), 1.8, 1.25, 31); heroic(52.5, 60.0, 144, 'kshbpramoctvg', 1.25, bar0=6); P(E.crash(), 55.0, 0.4); P(E.crash(), 57.5, 0.45); cut(59.96, 0.06)

    # ================================================================ 3. RAVEN ATTACKS THE CITY (60-95)
    raven(60.0, 62.5, 144, 0.9, 'bgm'); [P(E.taiko(48, 1.0), 60 + i * B4, 0.4 + 0.08 * i) for i in range(6)]; P(E.riser(1.0, 8000), 61.46, 0.4); cut(62.46, 0.04)
    hit(62.52, (52, 53, 58, 64, 70), 1.7, 1.2); raven(62.5, 64.1667, 144, 1.1, 'dbs'); P(strings((76, 77, 82), 2.3, 3600, 1.9), 62.7, 0.26); P(E.riser(0.82, 9000), 64.17, 0.5); roll(64.17, 64.96, 10, E.SNARE, 0.15, 0.5, 1.2); cut(64.98, 0.03)
    P(E.choir((60, 64, 67, 71, 76), 2.5, 1.6), 65.04, 0.62); P(strings((72, 76, 79, 84), 2.4, 3400, 0.1), 65.04, 0.34); P(E.pad((36, 48, 55), 2.4, 900), 65.04, 0.55); [P(glass(m, 2.0), 65.06 + 0.07 * i, 0.16, (-0.5, 0.5)[i % 2]) for i, m in enumerate((84, 88, 91, 95))]                      # CELESTIAL GUARD: a bright chord ...
    P(E.brass((28, 29, 34), 1.8, 1700), 65.42, 0.4); roll(65.42, 67.2, 17, E.taiko(50, 0.7), 0.6, 0.35, 1.0)                                                   # ... against the red wave
    P(E.crash(), 67.27, 0.5); P(E.brass((43, 55, 62, 67), 0.9, 3000), 67.27, 0.45); P(E.choir((62, 67, 71, 74), 1.1, 1.6), 67.27, 0.5); [P(S.tom(100 + 9 * i, 0.3), t, 0.5, (i - 4) * 0.15) for i, t in enumerate((67.42, 67.5, 67.58, 67.62, 67.7, 67.75, 67.8, 67.85, 67.9))]; roll(67.92, 68.3, 5, E.SNARE, 0.25, 0.5, 1.0)
    P(E.crash(), 68.3333, 0.5); heroic(68.3333, 70.42, 144, 'kshbpramg', 1.15); cut(70.42, 0.03); P(E.pad((28, 29), 0.5, 400), 70.44, 0.6); P(E.riser(0.36, 8000), 70.46, 0.35)                                 # his hand stops the punch - and the band
    raven(70.0, 71.6667, 144, 1.2, 'dbgm', begin=70.82); heroic(71.6667, 73.5, 144, 'kshbpramg', 1.15, bar0=2); cut(73.5, 0.03); raven(73.3333, 76.6667, 144, 1.2, 'dbgmc', begin=73.53)
    heroic(76.6667, 79.27, 144, 'kshbpamox', 1.15); [P(E.HAT, 76.6667 + i * u / 2, 0.07, -0.3) for i in range(48)]
    x = E.lead(76, 0.6) * 0.5 + E.brass((52, 55, 59), 0.6) * 0.5; cut(79.27, 0.05); P(np.interp(np.cumsum(np.linspace(1, 0.12, len(x) * 2)), np.arange(len(x)), x).astype(np.float32), 79.27, 0.42); P(E.pad((28, 34), 1.1, 500), 79.4, 0.6); P(E.riser(0.6, 7000), 79.8, 0.4); cut(80.4, 0.02)
    raven(80.0, 83.3333, 144, 1.2, 'dbgmc', begin=80.41); P(E.crash(), 80.42, 0.5); cut(83.31, 0.04)
    heroic(83.3333, 84.1667, 144, 'bpx', 1.1); roll(83.3333, 84.12, 9, E.SNARE, 0.15, 0.5, 1.2); P(E.riser(0.8, 9000), 83.36, 0.4)
    for i, m in enumerate((52, 55, 57, 59, 62, 64, 67, 69, 71, 74, 76)): P(E.brass((m - 12, m), 0.16, 3400), 84.1667 + i * u, 0.34 + 0.012 * i); P(E.taiko(56 + 3 * i, 0.5), 84.1667 + i * u, 0.45)                                               # seven attacks, one step higher each
    hit(85.417, (52, 59, 64, 71, 76), 1.3, 1.2); cut(86.6, 0.7, 0.0)
    P(E.pad((28, 35), 5.2, 340), 87.0, 0.8); P(glass(83, 2.4), 87.3, 0.13, -0.4); P(glass(82, 2.4), 88.1, 0.13, 0.4); P(strings((52, 53, 58), 3.0, 1300, 2.2), 88.4, 0.34)                                                                      # smoke. is it over?
    for t, ch, g in ((88.98, (28, 40), 0.4), (89.38, (29, 41), 0.42), (89.78, (28, 40), 0.45), (90.18, (34, 46), 0.5), (91.15, (28, 40, 46), 0.62)): P(E.brass(ch, 0.5, 1300), t, g); P(E.taiko(42, 1.5), t, g + 0.25)
    raven(91.6667, 95.0, 144, 0.8, 'bs'); P(E.choir((52, 53, 58), 1.8, 1.0), 91.67, 0.4); P(E.choir((53, 54, 59, 65), 1.6, 1.3), 93.33, 0.5); [P(E.taiko(50, 0.9), 91.6667 + i * B4, 0.35 + 0.07 * i) for i in range(8)]; P(E.riser(2.6, 9000), 92.1, 0.42); cut(94.7, 0.05)

    # ================================================================ 4. RAVEN OVERWHELMS THE TEAM (95-130): his riff cuts off every hero's theme
    P(E.crash(), 95.0, 0.6); raven(95.0, 98.3333, 144, 1.3, 'dbgmc'); cut(98.32, 0.05)
    P(E.crash(), 98.3333, 0.35); heroic(98.3333, 101.66, 144, 'kshbpvcm', 0.95, voice=horn, vg=1.5); cut(101.66, 0.02); hit(101.667, (52, 53, 58, 64), 0.5, 1.0); raven(101.6667, 103.3333, 144, 1.25, 'dbgm', begin=101.9)
    P(E.crash(), 103.3333, 0.35); heroic(103.3333, 106.66, 144, 'kshbprmx', 1.0, bar0=2); cut(106.66, 0.02); hit(106.667, (52, 53, 58, 64), 0.6, 1.0); raven(106.6667, 108.3333, 144, 1.25, 'dbgm', begin=106.75, bar0=1)
    P(E.crash(), 108.3333, 0.4); heroic(108.3333, 111.66, 144, 'kshbpramog', 1.2); cut(111.66, 0.03); P(E.pad((28, 29), 0.7, 420), 111.7, 0.7); P(E.riser(0.55, 7000), 111.72, 0.4); raven(111.6667, 113.3333, 144, 1.25, 'dbgmc', begin=112.28)
    heroic(113.3333, 115.18, 144, 'khbpa', 0.85, bar0=2); heroic(113.3333, 115.18, 144, 'm', 0.85, bar0=2, voice=flute, vg=1.4, oct_=12); cut(115.18, 0.03); raven(115.0, 116.6667, 144, 1.2, 'dbgm', begin=115.24, bar0=1); cut(116.64, 0.05)
    P(E.choir((40, 47, 52, 59), 1.0, 1.0), 116.67, 0.4); P(E.riser(0.78, 5000), 116.7, 0.35); hit(117.5, (48, 55, 60, 64), 2.3, 1.1, 24, 1800)                                                                                               # gravity: half the speed, twice the weight
    for i in range(6): P(E.taiko(40, 1.6), 117.5 + i * B4, 0.8 if i % 2 == 0 else 0.35); P(E.bass(24 if i < 4 else 26, 0.38, 600, 3.0), 117.5 + i * B4, 0.5)
    P(strings((60, 64, 67, 72), 2.4, 2400, 0.4), 117.5, 0.36); vill(119.1667, u, 1.0, 1700, upto=1.3); raven(120.0, 121.6667, 144, 1.25, 'dbgmc', begin=120.61); cut(121.64, 0.05)
    P(E.crash(), 121.6667, 0.45); heroic(121.6667, 123.75, 144, 'kshbpramg', 1.25, bar0=1); cut(123.75, 0.05); P(E.pad((28, 29), 0.5, 420), 123.77, 0.6); P(E.riser(0.28, 7000), 123.77, 0.4)
    hit(124.063, (40, 52, 53, 58, 64), 1.6, 1.25); cut(125.2, 1.3, 0.0)
    P(E.pad((28, 35), 4.4, 340), 125.4, 0.7)                                                 # all ten are down. The theme, one finger on the piano
    for t, m, g in ((126.25, 64, 0.3), (126.77, 62, 0.28), (127.08, 59, 0.32), (127.5, 62, 0.3), (127.9167, 64, 0.34), (128.3333, 67, 0.38), (128.75, 66, 0.4), (129.1667, 71, 0.46), (129.5833, 74, 0.5)): pn(t, m, g, 1.9)
    P(strings((40, 47, 52, 59), 3.8, 1700, 2.8), 126.2, 0.4); P(strings((64, 71, 76), 1.6, 3000, 1.3), 128.4, 0.36); P(E.riser(1.4, 9000), 128.56, 0.3); roll(128.75, 129.95, 13, E.SNARE, 0.06, 0.45, 1.5)

    # ================================================================ 5. TEAM COMBINATION (130-180): one more player for every hero
    # combo B, the team as a shield: his riff breaks on WHITE's bright chord, GOLD makes them light as a feather, PINK sends the blast back, then everybody strikes
    P(E.crash(), 130.0, 0.4); raven(130.0, 131.2, 144, 1.15, 'dbg'); P(E.riser(0.95, 8000), 130.22, 0.42); cut(131.19, 0.02)
    P(E.crash(), 131.21, 0.45); P(E.choir((60, 64, 67, 71, 76), 2.0, 1.6), 131.21, 0.56); P(strings((72, 76, 79, 84), 2.0, 3400, 0.06), 131.21, 0.32); P(E.pad((36, 48, 55), 2.0, 1000), 131.21, 0.5); heroic(130.0, 133.3333, 144, 'khb', 1.0, begin=131.24)
    for i in range(4): P(E.brass((28 + i % 2, 34 + i % 2), 0.38, 1900), 131.6667 + i * B4, 0.36); P(E.taiko(46, 1.2), 131.6667 + i * B4, 0.6)
    heroic(133.3333, 135.8, 144, 'bpav', 0.9, bar0=2); heroic(133.3333, 135.8, 144, 'm', 0.8, bar0=2, voice=flute, vg=1.2, oct_=12); [P(E.KICK, 134.5833 + i * B4, 0.8) for i in range(3)]; P(E.riser(0.84, 8000), 134.96, 0.34); cut(135.81, 0.02)
    hit(135.833, (55, 62, 67, 71), 0.5, 1.05, 31); roll(136.02, 136.62, 8, E.SNARE, 0.15, 0.55, 1.2); [P(S.tom(150 - 18 * i, 0.25), 136.25 + i * u, 0.5, (i - 1.5) * 0.3) for i in range(4)]
    P(E.crash(), 136.6667, 0.5); heroic(136.6667, 140.6, 144, 'kshbpramvx', 1.15); cut(140.6, 0.03)
    hit(140.625, (40, 52, 53, 58), 0.4, 1.0); roll(140.8, 141.22, 8, E.SNARE, 0.25, 0.6, 1.2); P(E.riser(0.4, 9000), 140.83, 0.4); hit(141.25, (52, 59, 64, 71), 0.5, 1.15); cut(141.64, 0.05)
    # combo A, speed and restraint: quick hats for CYAN's images, a hard stop for every chain, the stones, GREEN - and RAVEN breaks out
    P(E.crash(), 141.6667, 0.4); heroic(141.6667, 145.18, 144, 'kshbpamox', 1.1, bar0=3); [P(E.HAT, 142.9167 + i * u / 2, 0.08, -0.3) for i in range(43)]; cut(145.18, 0.03)
    hit(145.208, (52, 59, 64, 67), 0.45, 0.95); P(E.brass((31, 43, 50), 0.35, 2400), 145.833, 0.5); P(E.taiko(46, 1.2), 145.833, 0.8); hit(146.25, (55, 62, 67, 71), 0.4, 1.0, 31)
    P(E.crash(), 146.6667, 0.4); heroic(146.6667, 150.0, 144, 'kshbpramv', 1.1, bar0=2); P(E.brass((36, 48, 55), 0.4, 2600), 148.3333, 0.42); P(E.taiko(46, 1.2), 148.3333, 0.8); P(strings((52, 59, 64), 1.42, 2600, 1.2), 148.56, 0.3)
    P(E.crash(), 150.0, 0.45); heroic(150.0, 153.1, 144, 'kshbpramvc', 1.15); cut(153.1, 0.02); hit(153.125, (52, 59, 64, 71, 76), 0.3, 1.15)
    heroic(153.3333, 154.97, 144, 'kshbpramvcot', 1.25, bar0=2); cut(154.98, 0.03); P(E.pad((28, 29), 0.8, 420), 155.0, 0.7); [P(E.brass((40 + i, 46 + i), 0.24, 2400), 155.0 + i * B4 / 2, 0.36 + 0.07 * i) for i in range(4)]; P(E.riser(0.76, 8000), 155.04, 0.45); cut(155.81, 0.02)
    hit(155.833, (40, 52, 53, 58, 64), 0.8, 1.3); gt(155.84, 28, 0.6, 0.2); roll(156.25, 156.64, 7, E.SNARE, 0.2, 0.55, 1.2)
    P(E.crash(), 156.6667, 0.5); heroic(156.6667, 160.0, 144, 'kshbpramvcog', 1.3)                                                             # ORANGE
    cut(160.0, 0.05); P(E.riser(0.8, 9000), 160.02, 0.55); roll(160.0, 160.8, 10, E.SNARE, 0.2, 0.6, 1.2); P(E.choir((55, 62, 67), 0.9, 1.4), 160.0, 0.4)                                                                                  # RED: three blows, three chords
    hit(160.833, (52, 59, 64, 71), 0.4, 1.1); hit(161.25, (55, 62, 67, 74), 0.4, 1.1, 31); hit(161.667, (57, 64, 69, 76), 1.7, 1.3, 33); cut(163.2, 0.3)
    heroic(163.3333, 166.25, 144, 'bpxv', 1.1, bar0=0); [P(E.KICK, 163.3333 + i * B4, 0.8) for i in range(7)]; P(E.choir((52, 59, 64, 67), 2.9, 1.3), 163.3333, 0.44); roll(164.0, 166.2, 26, E.SNARE, 0.05, 0.6, 1.7); P(E.riser(2.8, 10000), 163.4, 0.42); cut(166.22, 0.03)                    # BLUE charges
    hit(166.25, (48, 55, 60, 64, 72), 0.6, 1.3, 24); heroic(166.6667, 169.5, 144, 'kshbpramoctvg', 1.4, bar0=1); cut(169.4, 0.2, 0.0)
    P(strings((64, 65, 70, 71), 1.2, 3600, 1.0), 169.2, 0.4); [P(E.brass((40 + i, 46 + i, 52 + i), 0.22, 2600), 169.5833 + i * B4 / 2, 0.5 + 0.06 * i) for i in range(4)]; cut(170.39, 0.02)                                                                         # he breaks the chains: E F F# G
    hit(170.417, (40, 52, 53, 58, 64), 2.6, 1.4); gt(170.42, 28, 1.6, 0.22); gt(170.42, 40, 1.6, 0.16); [P(E.taiko(40, 1.8), 170.417 + i * 2 * B4, 1.0 - 0.15 * i) for i in range(4)]
    P(E.riser(1.2, 8000), 173.36, 0.42); P(strings((64, 65, 70), 1.3, 2800, 1.1), 173.3, 0.3); cut(174.56, 0.03); P(E.choir((60, 64, 67, 71, 76), 1.7, 1.6), 174.57, 0.6); P(strings((72, 76, 79, 84), 1.7, 3400, 0.08), 174.57, 0.34); P(E.brass((28, 29, 34), 1.0, 1700), 174.8, 0.42); P(E.taiko(42, 1.6), 174.8, 0.9)   # WHITE again
    P(E.pad((28, 35), 5.0, 330), 175.8, 0.8); P(strings((40, 47), 4.0, 700, 1.6), 176.3, 0.3); [pn(t, m, g, 2.8) for t, m, g in ((177.5, 71, 0.2), (178.125, 67, 0.2), (178.75, 64, 0.22), (179.375, 59, 0.2))]

    # ================================================================ 6. TRUE POWER (180-220), 96 BPM: the theme comes back, first alone, then everybody
    P(E.pad((28, 35), 2.6, 380), 180.0, 0.6)
    for s, m, L in E.MEL:
        t = 180 + s * q; pn(t, m - 12, 0.34 if s < 16 else 0.3, 2.0)
        if s >= 16: P(strings((m - 12,), r4(L * q + 0.3), 2600, 0.1), t, 0.26, 0.2)
    P(strings((40, 47, 52, 55), 2.6, 1500, 1.4), 180.0, 0.26); P(strings((36, 48, 55, 60), 2.6, 2000, 0.8), 182.5, 0.34)
    for i, m in enumerate((60, 64, 67, 72, 76, 79, 84, 88, 91)): P(glass(m, 1.4), 182.86 + 0.08 * i, 0.12, (-0.5, 0.5)[i % 2])
    for s, m, L in MEL2: t = 185 + s * q; P(E.brass((m - 12,), r4(L * q * 1.05), 2300), t, 0.3); P(strings((m - 12, m), r4(L * q + 0.2), 3000, 0.08), t, 0.22, 0.2)
    P(E.choir((55, 59, 62, 67), 2.7, 1.1), 185.0, 0.42); P(E.pad((43, 50, 55), 2.6, 1100), 185.0, 0.5); P(E.choir((57, 62, 66, 69), 2.6, 1.4), 187.5, 0.5); P(E.pad((38, 50, 57), 2.4, 1300), 187.5, 0.55)
    for i in range(12): P(E.taiko(50 if i % 3 == 0 else 66, 0.8), 185 + i * b_ / 3, 0.55 if i % 3 == 0 else 0.26)
    for i in range(4): P(E.taiko(44, 1.4), 187.5 + i * b_, 0.7 + 0.1 * i); P(E.KICK, 187.5 + i * b_, 0.9); P(E.brass((38, 50, 57 + (0, 0, 2, 5)[i]), 0.5, 2000 + 300 * i), 187.5 + i * b_, 0.3 + 0.04 * i)
    roll(188.75, 189.96, 14, E.SNARE, 0.08, 0.55, 1.5); P(E.riser(1.2, 9000), 188.76, 0.4); cut(189.97, 0.02)
    # ten charges, one bar each: BLUE RED CYAN PURPLE VIOLET GOLD GREEN PINK WHITE ORANGE
    TEN = [E.HERO[i % 4] for i in range(8)] + [([48, 52, 55], 36), ([47, 51, 54], 35)]; X = {128 + s: (m, L) for s, m, L in ((0, 76, 3), (3, 79, 1), (4, 84, 4), (8, 83, 2), (10, 79, 2), (12, 76, 4), (16, 75, 3), (19, 78, 1), (20, 83, 4), (24, 87, 4), (28, 90, 4))}
    for i in range(160):
        t, s, bar = 190 + i * q, i % 16, i // 16; ch, rt = TEN[bar]; ch4 = ch + [ch[0] + 12]; k = bar / 9
        P(strings((ch4[(0, 1, 2, 3, 2, 1, 2, 3)[s % 8]] + 12,), 0.19, 3000 + 60 * bar, 0.015), t, 0.13 + 0.06 * k, (-0.4, 0.4)[i % 2])
        if s in (0, 6, 10): P(E.KICK, t, 0.92)
        if s == 8: P(E.SNARE, t, 0.72); P(E.CLAP, t, 0.3); P(E.taiko(48, 1.1), t, 0.6)
        if s in (0, 3, 11, 14): P(E.taiko(58, 0.8), t, 0.36 + 0.14 * k)
        if s % 2 == 0: P(E.HAT, t, 0.13, 0.25); P(E.bass(rt, 0.28, 760, 2.6), t, 0.46)
        if s == 0: P(E.crash(), t, 0.36 + 0.12 * k); P(E.brass((rt + 12, *ch), 1.0, 2300 + 120 * bar), t, 0.34 + 0.08 * k); P(E.pad(tuple(ch4), 2.6, 1700 + 80 * bar), t, 0.34); P(E.choir(tuple(c + 12 for c in ch), 2.6, 1.2 + 0.4 * k), t, 0.24 + 0.2 * k); bar >= 4 and gt(t, rt + 12 if rt < 38 else rt, 1.1, 0.1 + 0.03 * k)
        mm = MEL4.get(i % 64) if bar < 8 else X.get(i)
        if mm:
            m, L = mm; d = r4(L * q * 1.03); P(E.brass((m - 12,), d, 2500 + 100 * bar), t, 0.28); P(strings((m - 12,), d, 3200, 0.03), t, 0.2)
            if bar >= 4: P(E.lead(m - 12, d), t, 0.16 + 0.06 * k); P(E.lead(m, d, 7000), t, 0.07 + 0.04 * k)
    roll(213.75, 214.96, 18, E.SNARE, 0.1, 0.62, 1.5); P(E.riser(1.9, 10000), 213.08, 0.42); cut(214.98, 0.03)
    hit(215.04, (52, 59, 64, 68, 76), 2.4, 1.45); P(strings((64, 71, 76, 80, 83, 88), 2.4, 3600, 0.05), 215.04, 0.5); P(E.brass((40, 52, 59, 64, 68), 2.0, 3000), 215.04, 0.4); [P(glass(m, 1.6), 215.1 + 0.06 * i, 0.13, (-0.5, 0.5)[i % 2]) for i, m in enumerate((64, 68, 71, 76, 80, 83, 88, 92, 95, 100))]
    for i in range(8): P(E.taiko(46 if i % 4 == 0 else 58, 1.0), 215.04 + i * b_ / 2, 0.75 if i % 4 == 0 else 0.4)
    cut(217.45, 0.08); raven(217.5, 220.0, 96, 1.2, 'dbgmc'); P(E.riser(1.6, 8000), 218.1, 0.4); roll(219.0, 219.95, 12, E.SNARE, 0.15, 0.55, 1.4)

    # ================================================================ 7. FINAL TEAM ATTACK (220-275), 144 BPM
    ALL = 'kshbpramvcg'
    def ult(t, end, tr, bar0=0, lay=ALL, name=1.25, power=1.25, g=1.0):                      # the name is one huge chord, then the theme in its key until the last blow of the attack. The bars keep the grid of the picture
        card(t, tr, name, g); P(E.crash(), t + name, 0.5); heroic(t, end, 144, lay, power, bar0=bar0, begin=t + name - 0.01, tr=tr); cut(end - 0.03, 0.03)
    # PHANTOM CROSS: ten cuts, a breath, all cuts open at once
    ult(220.0, 223.33, 0, 0, 'kshbpramoxcg', power=1.3); [P(E.HAT, 221.25 + i * u / 2, 0.08, -0.3) for i in range(40)]; P(E.pad((40, 47, 52), 0.78, 1100), 223.35, 0.5); P(E.riser(0.76, 9000), 223.38, 0.45); hit(224.1667, (52, 59, 64, 67, 76), 0.8, 1.35); cut(224.97, 0.03)
    # INFINITY CHAIN LOCK: chain after chain, then four pulls, one chord higher each: Em G Am C
    ult(225.0, 228.33, 0, 2, 'kshbpramvcg', name=1.0417); [(P(E.brass((rt + 12, *ch), 0.36, 2600), t, 0.42), P(E.choir(ch, 0.5, 1.4), t, 0.3), P(E.taiko(44, 1.3), t, 0.85), P(E.crash(), t, 0.25), gt(t, rt + 12, 0.34, 0.13)) for t, rt, ch in ((228.35, 28, (52, 59, 64, 67)), (228.75, 31, (55, 62, 67, 71)), (229.1667, 33, (57, 64, 69, 72)), (229.5833, 36, (60, 64, 67, 72)))]; cut(229.97, 0.03)
    # GOLDEN GRAVITY BREAK: half the speed, twice the weight. He gets up once more - and is pressed flat
    card(230.0, 1, 1.4583, 1.05); hit(231.4583, (49, 56, 61, 65), 0.6, 1.35, 25, 1900); hit(232.0833, (51, 58, 63, 67), 0.7, 1.2, 27, 1900)
    for i, r in enumerate((25, 25, 27, 27, 29, 29)): t = 231.4583 + (0, 1.5, 2.5, 4.5, 5.5, 7.5)[i] * B4; P(E.taiko(40, 1.7), t, 0.95 if i % 2 == 0 else 0.55); P(E.KICK, t, 0.9); P(E.brass((r + 12, r + 24), 0.34, 1700), t, 0.4); gt(t, r + 12, 0.36, 0.14)
    P(E.brass((28, 34, 40), 1.1, 1700), 232.9167, 0.46); P(strings((64, 65, 70), 1.2, 2800, 1.0), 232.95, 0.32); P(E.riser(0.8, 7000), 233.34, 0.36); cut(234.14, 0.02); hit(234.1667, (51, 58, 63, 67, 70), 0.8, 1.45, 27, 2200); P(E.choir((63, 67, 70), 0.8, 1.5), 234.1667, 0.4); cut(234.97, 0.03)
    # VOID CRUSH: a blow for every ring that closes, a breath, the burst
    ult(235.0, 238.54, 1, 2, 'kshbprmvcgt'); [(P(E.taiko(46, 1.2), t, 0.75), P(E.brass((29, 41, 48), 0.24, 2300), t, 0.36)) for t in (236.875, 237.2917, 237.7083, 238.125)]; P(E.riser(0.4, 9000), 238.54, 0.5); hit(238.958, (53, 60, 65, 68, 72), 1.0, 1.35, 29); cut(239.97, 0.03)
    # EMERALD STORM: up and up, the cross in the sky, and down
    ult(240.0, 243.32, 2, 0, 'kshbpramoxcgt', power=1.3); P(E.pad((42, 49, 54), 0.42, 1100), 243.33, 0.5); P(E.riser(0.4, 9000), 243.34, 0.45); hit(243.75, (54, 61, 66, 69, 73), 0.8, 1.4, 30); P(E.taiko(40, 1.7), 244.61, 0.9); P(E.pad((30, 37), 0.4, 420), 244.61, 0.6); cut(244.97, 0.03)
    # INFERNO FINAL IMPACT: three explosions, his fist against the red wall, the wall breaks
    ult(245.0, 247.08, 2, 2, 'kshbpramocgt', name=1.0417, power=1.35); P(E.riser(0.38, 9000), 247.1, 0.45); P(strings((66, 67, 72), 0.4, 3400, 0.3), 247.1, 0.36); hit(247.5, (57, 61, 64, 69, 76), 1.1, 1.45, 33); [P(E.taiko(44, 1.4), 247.5 + i * B4, 0.8) for i in range(3)]; hit(248.75, (54, 61, 66, 69), 0.4, 1.1, 30); P(E.riser(0.38, 8000), 248.77, 0.4); cut(249.14, 0.03)
    # CRIMSON METEOR FIST: the fall, no beat at all. Then smoke - and his light comes back
    card(249.1667, 3, 1.0417, 1.15); P(E.riser(1.05, 10000), 250.21, 0.5); P(strings((67, 70, 74, 79), 1.1, 3600, 0.9), 250.18, 0.5); P(E.choir((55, 62, 67), 1.1, 1.4), 250.18, 0.5); cut(251.28, 0.02); hit(251.31, (55, 62, 67, 70, 74), 1.2, 1.5, 31)
    raven(251.6667, 253.3333, 144, 1.0, 'bgm', begin=252.68, bar0=1); P(E.riser(0.6, 7000), 252.7, 0.35); raven(253.3333, 254.36, 144, 1.3, 'dbgmc'); cut(254.355, 0.02)
    # CELESTIAL WALL: the bright chord, the sun beats on it three times, the wall strikes back
    card(254.375, 3, 1.0417, 1.1); P(E.choir((63, 67, 70, 74, 79), 1.3, 1.6), 255.4167, 0.6); P(strings((75, 79, 82, 87), 1.3, 3400, 0.05), 255.4167, 0.36); P(E.pad((39, 51, 58), 1.3, 1200), 255.4167, 0.5)
    for i, t in enumerate((255.54, 255.8333, 256.25)): P(E.brass((28 + i, 34 + i, 40 + i), 0.36, 2200), t, 0.5); P(E.taiko(42, 1.4), t, 0.9)
    P(E.riser(0.38, 9000), 256.27, 0.4); hit(256.667, (58, 65, 70, 74, 82), 0.4, 1.25, 34); hit(257.0833, (57, 62, 66, 69, 74), 0.4, 1.4, 26); cut(257.47, 0.03)
    # PINK AETHER DANCE: a dance between his attacks, the spiral
    ult(257.5, 260.2, 3, 0, 'kshbpramoxc'); P(E.pad((43, 50, 55), 0.6, 1100), 260.21, 0.5); P(E.riser(0.6, 9000), 260.21, 0.45); hit(260.833, (55, 62, 67, 70, 74), 0.7, 1.4, 31); P(E.taiko(42, 1.5), 261.39, 0.8); cut(261.63, 0.03)
    # BLUE NOVA BREAKER: blue against red, all the others join in, then it goes through
    card(261.6667, 5, 1.0417, 1.2); hit(262.7083, (57, 64, 69, 72, 76), 0.4, 1.2, 33); P(E.brass((28, 34, 40), 0.3, 2200), 263.057, 0.5); P(E.taiko(42, 1.4), 263.057, 0.9); heroic(263.3333, 266.0, 144, 'kshbpramoctvgx', 1.5, bar0=1, tr=5); P(E.crash(), 263.3333, 0.5); P(E.crash(), 265.2083, 0.5)
    for i, m in enumerate((69, 72, 74, 76, 79, 81, 84, 86, 88)): P(strings((m, m - 12), 0.8, 3600, 0.02), 264.32 + 0.104 * i, 0.2 + 0.015 * i, (-0.5, 0.5)[i % 2])
    roll(265.4, 266.0, 10, E.SNARE, 0.2, 0.6, 1.2); hit(266.0417, (57, 64, 69, 72, 76), 0.5, 1.3, 33); roll(266.1, 266.6, 9, E.SNARE, 0.3, 0.7, 1.2); P(E.riser(1.2, 11000), 265.42, 0.5); cut(266.62, 0.03)
    # the great light - and then the dark. A minor, sinking: they have won, but the city lies broken in the night
    hit(266.667, (57, 64, 69, 72, 76), 3.0, 1.5, 33, 3000); P(E.brass((33, 45, 52, 57, 60), 2.6, 3000), 266.667, 0.45); P(strings((57, 64, 69, 72, 76, 81), 3.2, 3600, 0.05), 266.667, 0.55); P(E.crash(), 266.667, 0.5)
    for i, m in enumerate((100, 96, 95, 91, 88, 84, 83, 79)): P(glass(m, 2.2), 267.97 + 0.15 * i, 0.125 - 0.006 * i, (-0.5, 0.5)[i % 2])                        # the red light goes out
    P(strings((41, 53, 57, 60, 65), 2.0, 1900, 0.7), 268.9, 0.42); P(E.choir((53, 57, 60), 2.0, 0.9), 268.9, 0.34); P(horn(64, 0.9, 1200), 269.2, 0.32); P(horn(62, 0.7, 1100), 270.0, 0.3); P(horn(59, 1.0, 1000), 270.5, 0.3); P(strings((40, 47, 52), 1.6, 1300, 0.5), 270.2, 0.32)
    P(E.pad((28, 35), 4.0, 340), 271.0, 0.75)                                                # RAVEN falls: his riff runs down like a machine without power
    for t, m, d, g in ((271.1, 40, 0.3, 0.4), (271.42, 40, 0.3, 0.34), (271.76, 46, 0.36, 0.3), (272.14, 41, 0.42, 0.24)): P(horn(m, d, 900), t, g); P(gtr(m, d, 0), t, 0.1 * g, -0.5); P(gtr(m, d, 1), t, 0.1 * g, 0.5)
    P(E.taiko(38, 1.9), 272.5, 0.6); pn(272.5, 40, 0.32, 2.6)
    P(strings((40, 47, 52, 55), 2.2, 1400, 0.9), 273.0, 0.36); [pn(t, m, g, 2.4) for t, m, g in ((273.125, 71, 0.25), (273.75, 67, 0.23), (274.375, 64, 0.24))]

    # ================================================================ 8. ENDING (275-300), 96 BPM
    for i, (rt, ch) in enumerate(((40, (47, 52, 55)), (36, (48, 52, 55)), (45, (52, 57, 60)), (47, (54, 59, 63)))):                                          # their theme, slow and alone over the dark city: Em C Am B
        t = 275 + i * 1.25; P(strings((rt, *ch), 1.7, 1400, 0.5), t, 0.36); P(E.piano(rt, 2.2), t, 0.28); P(E.pad((rt - 12, rt), 1.45, 360), t, 0.36); [P(E.piano(ch[(0, 1, 2, 1)[k]], 1.4), t + k * 2 * q, 0.1, -0.25) for k in range(4)]
    for t, m, g in ((275.0, 64, 0.3), (275.9375, 62, 0.25), (276.25, 59, 0.28), (276.875, 62, 0.26), (277.5, 64, 0.3), (278.125, 67, 0.3), (278.75, 66, 0.3), (279.375, 71, 0.32)): pn(t, m, g, 2.4, 0.15)
    P(horn(54, 0.6, 1400), 278.75, 0.3); P(horn(59, 0.75, 1700), 279.375, 0.34); [P(glass(m, 2.4), t, 0.1, p) for t, m, p in ((276.3, 83, -0.4), (278.95, 82, 0.4))]                                                                             # BLUE looks to the horizon
    T = A.Bus()                                                                              # the ten stand together: horns, low and earnest - until the picture turns out to be the villain's screen
    for bus, end in ((B, 282.5), (T, 285.6)):
        for i, (rt, ch) in enumerate(((40, (52, 59, 64)), (36, (52, 55, 60)), (45, (52, 57, 60)), (47, (54, 59, 63)))): t = 280 + i * 1.25; t < end and (bus.put(strings((rt, *ch), 1.6, 2000, 0.25), t, 0.44), bus.put(E.choir(ch, 1.4, 0.9), t, 0.24), bus.put(E.taiko(46, 1.2), t, 0.34))
        for s, m, L in ((0, 64, 3), (3, 62, 1), (4, 59, 4), (8, 62, 3), (11, 64, 1), (12, 67, 4), (16, 66, 3), (19, 64, 1), (20, 71, 6), (26, 69, 2), (28, 67, 4)): t = 280 + s * q; t < end and bus.put(horn(m, r4(L * q * 1.05), 1900), t, 0.36)
    P(E.brass((28, 40), 0.6, 900), 281.25, 0.3); P(E.brass((29, 41), 0.45, 900), 281.875, 0.34)                                                              # two low notes that do not belong to them: he is watching
    cut(282.3, 0.12); i0, i1 = int(282.2 * SR), int(286 * SR); y = S.bandpass(T.x.mean(0)[i0:i1], 1500, 1.3); y *= np.interp(np.arange(len(y)) / SR + 282.2, (282.25, 282.4, 283.2, 285.6), (0, 1, 0.75, 0)); P(y.astype(np.float32), 282.2, 0.6, 0.15)
    P(E.pad((28, 35, 40), 4.2, 430), 283.12, 0.9); P(E.choir((40, 47, 52), 4.0, 0.7), 283.2, 0.36); vill(283.75, q, 0.7, 850); vill(285.625, q * 0.8, 0.6, 1000, upto=1.5); P(E.taiko(42, 1.6), 283.125, 0.6); P(E.taiko(42, 1.6), 285.625, 0.6)            # he stays calm
    cut(287.19, 0.05); P(E.pad((28, 29), 3.4, 300), 287.3, 0.75); P(strings((40, 41), 2.2, 600, 1.6), 288.2, 0.34); [P(glass(m, 2.4), t, 0.12, p) for t, m, p in ((288.4, 76, -0.4), (288.95, 82, 0.4), (289.5, 77, -0.2))]
    P(strings((64, 70, 71), 1.2, 2600, 1.1), 289.4, 0.38); P(E.riser(1.15, 5000), 289.45, 0.3); cut(290.6, 0.02)
    P(E.crash(), 290.625, 0.5); P(E.brass((28, 40, 46), 1.5, 2000), 290.625, 0.6); P(E.choir((52, 58, 64, 70, 76), 1.8, 1.7), 290.625, 0.75); P(E.taiko(38, 1.8), 290.625, 1.1); P(E.pad((28, 34, 40), 1.9, 700), 290.625, 0.8)                             # the reaper: cold bells over the villain's chord
    [P(glass(m, 1.4), 290.7 + 0.156 * i, 0.15, (-0.5, 0.5)[i % 2]) for i, m in enumerate((88, 94, 95, 89, 94, 88, 82, 83, 88, 94, 100))]; P(E.riser(1.3, 9000), 291.15, 0.5); roll(291.25, 292.46, 14, E.taiko(58, 0.6), 0.25, 0.75, 1.5); cut(292.48, 0.02)
    P(E.brass((28, 35, 40, 47), 2.4, 1700), 293.13, 0.95); P(E.pad((28, 35, 40), 3.0, 560), 293.13, 0.9); P(E.choir((40, 47, 52, 55, 59), 2.8, 1.2), 293.13, 0.6); P(E.taiko(38, 1.9), 293.13, 1.1); pn(294.375, 71, 0.22, 1.8); pn(295.0, 67, 0.2, 1.8); cut(296.0, 0.25)
    P(E.brass((28, 40, 46, 53), 2.4, 2000), 296.26, 1.0); P(E.pad((28, 29, 40), 3.4, 560), 296.26, 0.95); P(E.choir((40, 46, 52, 58, 64), 3.2, 1.4), 296.26, 0.7); P(E.taiko(36, 1.9), 296.26, 1.15); vill(297.5, q * 0.72, 0.75, 1000); P(E.taiko(40, 1.7), 297.5, 0.7); cut(298.6, 1.2, 0.0)
    return B
