"""Score for "the sword nobody could pull out": one through-composed track that follows the picture.

Sections (video seconds): hook 0 | village 9.4 | comic attempts 22 | night 36.9 | sneaking 41.6 | gentle pull 53.8 | party 59 |
rumble 61.8 | dragon 68.7 | alone 71 | menace 77.2 | tears 84.8 | sword theme 88.1 | splinter (silence) 92.5 | memory 93.8 |
friends 103.7 | flight 109.1 | crooked 112.9 | one more! 117.6 | outro 118.4.  All self-made, see orchestra.py.
"""
from functools import lru_cache
import numpy as np
from orchestra import *  # noqa: F401,F403
import orchestra as O
S = O.S

LEN = 121.64
C_ = lru_cache(maxsize=None)
pz, hp, mb, xy, ce, gl, mbx, fl = map(C_, (pizz, harp, marimba, xylo, celesta, glock, musicbox, flute))
TK, TK2, CR, SN, TB, SH, TR = taiko(), taiko(0.7, 84), crash(), snare(), tamb(), shaker(), triangle()
TP = C_(timp)
CH = {'D': [50, 57, 62, 66], 'Dm': [50, 57, 62, 65], 'Bb': [46, 53, 58, 62], 'C': [48, 55, 60, 64], 'G': [43, 55, 59, 62], 'A': [45, 57, 61, 64], 'Gm': [43, 55, 58, 62], 'A7': [45, 55, 61, 64]}


def mel(b, inst, t, beat, notes, g=1.0, pan=0.0, send=0.35, gate=0.92, up=0):
    """notes = [(midi or None, beats), ...]"""
    for m, d in notes:
        if m is not None:
            for q in (m if isinstance(m, (list, tuple)) else [m]):
                b.add(t, inst(q + up, max(0.05, d * beat * gate)), g, pan, send)
        t += d * beat
    return t


def chord(b, inst, t, dur, ms, g=1.0, send=0.4, **k):
    for i, m in enumerate(ms):
        b.add(t, inst(m, dur, **k), g / len(ms) ** 0.5, 0.0 if len(ms) < 2 else -0.4 + 0.8 * i / (len(ms) - 1), send)


def hook():
    b = Bus(0, 8.62, cut=True, rt=2.0); q = 4.77 / 8
    b.add(0, TK, 1.0, 0, .4); b.add(0, CR, .35, .2, .5)
    osti = [50, 50, 57, 50, 58, 50, 57, 50, 50, 50, 57, 50, 60, 50, 58, 57]
    for i in range(32):                                                          # driving low strings
        root = [0, -4, -2][0 if i < 16 else 1 if i < 24 else 2]; m = osti[i % 16] + (root if osti[i % 16] == 50 else 0); b.add(i * q / 4, spicc(m), .42 + .012 * i, -.35, .2)
        if i % 2 == 0: b.add(i * q / 4, spicc(m - 12), .4 + .01 * i, .35, .2)
    chord(b, choir, 0, 4 * q, CH['Dm'], .55); chord(b, choir, 4 * q, 2 * q, CH['Bb'], .6); chord(b, choir, 6 * q, 1.95 * q, CH['C'], .7)
    for m, a, d in [(38, 0, 4), (34, 4, 2), (36, 6, 2)]: b.add(a * q, strings(m, d * q, bright=1500), .7, 0, .25)
    mel(b, horn, 0, q, [(62, 1.5), (69, 1.5), (67, .5), (65, .5), (67, 1), (70, 1), (72, 1), (76, 1)], .62)
    mel(b, brass, 4 * q, q, [(58, 1), (62, 1), (64, 1), (67, 1)], .3)
    for a in (1.5, 2, 3, 3.5, 4, 5, 5.5, 6, 6.5, 7, 7.25, 7.5, 7.75): b.add(a * q, TK2 if a % 1 else TK, .45 + .05 * a, .15, .3)
    b.add(3.4, swell(1.37), .5, -.2, .3)
    t = 4.77                                                                     # it comes out!
    b.add(t, TK, 1.2, 0, .5); b.add(t, TP(38), .9, 0, .4); b.add(t, CR, .75, .1, .5); chord(b, choir, t, 1.1, [50, 57, 62, 66, 69, 74], 1.0); chord(b, brass, t, 1.05, [62, 66, 69, 74], .9); b.add(t, tuba(38, 1.0), .6)
    for i, m in enumerate([74, 78, 81, 86, 90, 93]): b.add(t + i * .06, hp(m), .35, .4, .5)
    t = 5.94; s = q / 4; run = [62, 63, 62, 65, 62, 63, 62, 68, 63, 64, 63, 66, 63, 64, 63, 69]            # everybody runs
    for i in range(18):
        m = run[i % 16]; b.add(t + i * s, spicc(m), .6, -.4, .2); b.add(t + i * s, spicc(m + 12), .38, .4, .25)
        if i % 2 == 0: b.add(t + i * s, SN, .25 + .012 * i, .1, .2); b.add(t + i * s, tuba(38 if i % 4 == 0 else 44, .12), .55)
        if i % 4 == 0: b.add(t + i * s, TK2, .8, -.1, .3)
    for i, a in enumerate((0, 6, 10, 14)): chord(b, brass, t + a * s, .16, [n + i for n in (56, 62, 65, 68)], .8, .35)
    b.add(7.9, timp_roll(38, .7), .8, 0, .3); chord(b, strings, 8.0, .6, [49, 50, 56, 62], .7, .3, trem=15)
    return b


def village():
    b = Bus(9.42, 22.0, cut=True, rt=1.3); q = (22.0 - 9.42) / 24; t0 = 9.42
    prog = [(43, [59, 62, 67]), (48, [60, 64, 67]), (50, [60, 62, 66]), (43, [59, 62, 67]), (48, [60, 64, 67]), (50, [60, 62, 66])]
    tune = [[(74, .5), (71, .5), (74, .5), (79, 1), (78, .5), (76, .5), (74, .5)], [(76, .5), (72, .5), (76, .5), (81, 1), (79, .5), (78, .5), (76, .5)],
            [(78, 1), (74, .5), (76, .5), (78, .5), (81, .5), (79, .5), (78, .5)], [(79, 1), (83, .5), (81, .5), (79, 1), (74, 1)]]
    for k, (r, c) in enumerate(prog):
        t = t0 + k * 4 * q
        if k < 5:
            for j, m in enumerate((r, None, r + 7 if k != 2 else r - 5, None)):
                if m: b.add(t + j * q, pz(m), .8, -.1, .2)
                else:
                    for n, z in enumerate(c): b.add(t + j * q + .008 * n, pz(z), .34, .35, .25)
            for j in range(8): b.add(t + j * q / 2, SH, .22 if j % 2 else .34, .5, .1)
            for j in (1, 3): b.add(t + j * q, TB, .2, -.45, .15)
            chord(b, strings, t, 4 * q, [c[0] - 12 + 12 * (c[0] < 60), c[1]], .12, bright=1500)
        if k < 4:
            mel(b, fl, t, q, tune[k], .55, .12); mel(b, mb, t, q, tune[k], .26, -.3, .3, up=-12)
            b.add(t + (3.5 if k % 2 else 1.5) * q, gl(tune[k][3][0] + 12, 1.0), .12, .5, .5)
    t = 18.36                                                                     # the crown: a tiny royal fanfare
    for i, (a, m, d) in enumerate([(0, 67, .13), (.16, 67, .13), (.32, 67, .13), (.48, 72, .34), (.86, 76, .22), (1.1, 79, .4)]): b.add(t + a, brass(m, d), .7, -.1, .4); b.add(t + a, brass(m - 5 if i < 3 else m - 8, d), .4, .2, .4)
    b.add(t + .1, TR, .3, .5, .5); b.add(t + .48, TP(36), .35)
    t = t0 + 20 * q; sc = [50, 54, 57, 60, 62, 66, 69, 72, 74, 78, 81, 84, 86, 90, 93, 96]                 # day after day: time flies
    for i, m in enumerate(sc): b.add(t + i * q / 4, pz(min(m, 90)), .45 + .02 * i, -.5 + i / 16, .25); b.add(t + i * q / 4, xy(max(62, min(m, 93))), .16, .3, .25); b.add(t + i * q / 4, SN, .06 + .012 * i, 0, .15)
    b.add(t, strings(50, 4 * q, bright=2200, trem=14), .3); b.add(t, strings(62, 4 * q, bright=2200, trem=14), .22); b.add(20.7, swell(1.28), .32, .2, .3)
    return b


def attempts():
    out = []
    b = Bus(22.0, 23.8, cut=True, rt=.9)                                          # knight: two heaves, then he slips
    for i, (t, m) in enumerate([(22.05, 43), (22.92, 44)]):
        b.add(t, tuba(m - 12, .34), .8); b.add(t, TP(m - 12), .5); b.add(t, pz(m), .7, -.2); b.add(t + .2, brass(m + 7, .5, swell=1), .3, .2)
        for n in (59 + i, 62 + i, 67 + i): b.add(t + .435, pz(n), .45, .3)
    for i in range(9): b.add(23.42 + i * .034, xy(86 - 2 * i), .32, .4 - i * .08, .2)
    b.add(23.72, reed(38, .2, odd=.3), .5); out.append(b)
    b = Bus(24.2, 26.98, cut=True, rt=.9)                                         # strongman: circus fanfare, three huge heaves
    chord(b, brass, 24.2, .12, [60, 64, 67], .8); chord(b, brass, 24.42, .42, [60, 65, 69, 72], 1.0); b.add(24.42, CR, .3, 0, .3); b.add(24.42, tuba(41, .4), .6)
    for i, t in enumerate((24.95, 25.27)): b.add(t, tuba(36 + 7 * (i % 2), .15), .6); b.add(t + .16, SN, .2); [b.add(t + .16, pz(n), .4, .3) for n in (60, 64, 67)]
    for i, t in enumerate((25.6, 26.1, 26.6)): b.add(t, tuba(36 + i, .4), .9); b.add(t, TP(36 + i), .8); chord(b, brass, t, .4, [55 + i, 60 + i, 64 + i], .65, swell=1); b.add(t, TK2, .4 + .15 * i)
    b.add(25.6, strings(67, 1.38, bright=3000, trem=15), .3); b.add(25.7, S.fade(timp_roll(43, 1.28), .01, .01), .5); out.append(b)
    b = Bus(27.55, 29.98, cut=True, rt=1.6)                                       # wizard: whole-tone mystery, then panic
    for i in range(8): m = 72 + 2 * i; b.add(27.6 + i * .105, ce(m), .4, -.4 + i * .1, .5); b.add(27.6 + i * .105, hp(m - 12), .4, .3, .4)
    chord(b, strings, 27.55, 1.1, [48, 54, 60], .3, trem=11); chord(b, choir, 28.42, .5, [66, 70, 76, 82], .55, vowel='u', att=.08); b.add(28.72, gl(98), .4, .3, .6); b.add(28.72, SN, .3)
    for i in range(12): m = [76, 77, 78, 79, 80, 81, 82, 81, 80, 79, 78, 77][i]; b.add(29.08 + i * .075, xy(m), .5, .5 * (-1) ** i, .2); b.add(29.08 + i * .075, pz(m - 24), .5, .2, .2)
    b.add(29.08, strings(64, .85, bright=3600, trem=17), .4); out.append(b)
    b = Bus(30.1, 30.5, tail=.05); b.add(30.14, reed(41, .26, odd=.3, bend=lambda t: 1 - .16 * np.clip(t / .26, 0, 1)), .75); out.append(b)      # womp
    b = Bus(30.42, 34.84, cut=True, rt=1.2); p = .645                             # the whole town pulls: a march that climbs
    for k in range(5):
        t = 30.5 + k * p; b.add(t, TK, .75 + .06 * k); b.add(t, tuba(38 + k, .42), .8); chord(b, brass, t, .42, [57 + k, 62 + k, 65 + k + (k > 2)], .55 + .06 * k)
        for a, g in ((.5, .3), (.75, .22)): b.add(t + a * p, SN, g + .03 * k, .15)
        chord(b, strings, t, p, [69 + k, 74 + k], .28 + .05 * k, trem=13, att=.04, rel=.08); b.add(t + p / 2, tuba(45 + k, .16), .4)
    b.add(33.72, TK, 1.0); b.add(33.72, tuba(43, 1.1), .8); chord(b, strings, 33.72, 1.12, [74, 75, 80, 86], .5, trem=17, bright=3600); b.add(33.75, timp_roll(43, 1.08), 1.0); b.add(33.6, swell(1.23), .5, .2); out.append(b)
    b = Bus(36.2, 36.9, tail=.4); [b.add(t, pz(m), .6, .1) or b.add(t, reed(m - 12, .12, odd=.3), .4) for t, m in ((36.22, 55), (36.5, 48))]; out.append(b)
    return out


def night():
    b = Bus(36.9, 41.62, tail=.5, rt=2.6)
    chord(b, strings, 36.9, 2.9, [45, 52, 57, 60], .34, att=.8, rel=.9, bright=900); chord(b, strings, 39.7, 1.7, [44, 50, 53, 59], .3, att=.5, rel=.5, bright=1000, trem=9)
    for i, m in enumerate([76, 81, 84, 83, 76, 80, 83, 81]): b.add(37.1 + i * .52, mbx(m), .42 - .02 * i, .25 * (-1) ** i, .7)
    for i in range(9): b.add(40.9 + i * .07, xy(74 + (i % 2) * 6), .16, .3, .3)                                                                # the watchman shivers
    return b


def sneaking():
    out = []; b = Bus(41.62, 53.0, cut=True, rt=1.1); q = (53.76 - 41.62) / 24; t0 = 41.62
    for k, (bs, c) in enumerate([((50, 45), (65, 69)), ((50, 45), (65, 69)), ((43, 45), (62, 67))]):
        t = t0 + k * 4 * q
        for j in range(4): b.add(t + j * q, pz(bs[j % 2]), .8, -.15, .2); [b.add(t + (j + .5) * q, pz(n), .32, .4, .2) for n in c]; b.add(t + (j + .5) * q, wood(1100), .1, .5, .2)
    sn = [[(62, .4), (None, .6), (64, .4), (None, .6), (65, .5), (64, .5), (62, .5), (61, .5)], [(57, .4), (None, .6), (62, .4), (None, .6), (65, .75), (64, .25), (62, 1)], [(67, .4), (None, .6), (70, .4), (None, .6), (69, .5), (67, .5), (64, .5), (61, .5)]]
    for k, n in enumerate(sn): mel(b, lambda m, d: reed(m, d), t0 + k * 4 * q, q, n, .55, .15, .25); mel(b, lambda m, d: reed(m - 12, d, odd=.3), t0 + k * 4 * q, q, n, .3, -.25, .2)
    for i in range(8): b.add(43.25 + i * .19, xy([81, 79, 81, 77, 79, 76, 77, 74][i]), .2, .4, .25)                                            # giggles
    t = 47.69; chord(b, strings, t, 1.8, [46, 53, 62, 64], .4, att=.3, bright=1700); chord(b, strings, 49.45, 1.45, [48, 55, 64, 66], .45, att=.2, bright=2100)     # hm? it is tilted
    for i, m in enumerate([74, 76, 77, 81, 84, 88]): b.add(47.9 + i * .26, ce(m), .4, -.3 + .1 * i, .6)
    for i in range(12): b.add(49.62 + i * .055, hp([60, 64, 66, 70, 72, 76, 78, 82, 84, 88, 90, 94][i]), .18, -.5 + i * .09, .5)
    b.add(50.31, gl(93), .45, .3, .7); b.add(50.31, gl(88), .35, .3, .7)
    for i, t in enumerate((50.92, 51.68, 52.3)): b.add(t, tuba(38 + i, .5), .9); b.add(t, TP(38 + i), .7); chord(b, brass, t, .52, [57 + i, 62 + i, 66 + i], .6, swell=1); b.add(t, SN, .3)
    out.append(b)
    b = Bus(53.76, 56.2, cut=True, rt=2.2)                                        # softly, softly
    for i, m in enumerate([50, 57, 62, 66, 69, 74, 78, 81, 86]): b.add(53.8 + i * .262, hp(m), .62 - .03 * i, -.4 + i * .1, .6)
    chord(b, strings, 53.76, 2.2, [50, 57, 66], .22, att=.7, rel=.2, bright=1100); b.add(54.9, fl(81, 1.1), .2, .2, .7); out.append(b)
    b = Bus(57.44, 58.97, tail=.5, rt=2.4); t = 57.48                              # the blade in the sun
    chord(b, choir, t, 1.6, [50, 57, 62, 66, 69, 76], 1.0, att=.12); chord(b, strings, t, 1.6, [38, 50, 69, 74, 78], .6, att=.1, bright=3000); b.add(t, TP(38), .6); b.add(t, CR, .45, 0, .6)
    for i, m in enumerate([62, 66, 69, 74, 76, 78, 81, 86, 90, 93]): b.add(t + i * .045, hp(m), .45, -.5 + i * .1, .5)
    for i, m in enumerate([86, 90, 93, 98]): b.add(t + .1 + i * .16, ce(m), .35, .3, .7)
    b.add(58.1, swell(.86), .35); b.g = 1.35; out.append(b); return out


def party():
    b = Bus(58.97, 61.5, cut=True, rt=1.2); q = .336; t0 = 58.97
    mel(b, brass, t0, q, [(74, .5), (74, .5), (74, .5), (78, .5), (81, 1.5), (78, .5), (81, 1), (83, 1), (86, 2.4)], .8, -.1); mel(b, brass, t0, q, [(66, .5), (66, .5), (66, .5), (69, .5), (74, 1.5), (69, .5), (74, 1), (74, 1), (78, 2.4)], .55, .25)
    for j in range(8): r = [38, 45, 38, 45, 43, 38, 45, 38][j]; b.add(t0 + j * q, tuba(r, .16), .7); b.add(t0 + j * q, TK2 if j % 2 else TK, .5); b.add(t0 + (j + .5) * q, SN, .32); b.add(t0 + (j + .5) * q, TB, .3, .4); chord(b, horn, t0 + (j + .5) * q, .12, [57, 62, 66] if j not in (4,) else [55, 59, 62], .5)
    b.add(t0, CR, .6); b.add(t0 + 4 * q, CR, .5); mel(b, fl, t0 + 2 * q, q, [(86, .25), (90, .25), (93, .25), (90, .25), (86, .25), (90, .25), (93, .5), (95, .5), (93, .5), (90, .5), (93, .5), (98, 1.5)], .35, .4)
    return b


def rumble():
    b = Bus(62.0, 68.72, cut=True, rt=2.4)
    for t, d, ms, g in [(62.0, 2.5, [26, 38, 39], .55), (64.3, 1.8, [27, 39, 45], .75), (66.01, 1.2, [26, 38, 44, 50], .9), (67.1, 1.62, [27, 39, 45, 51], 1.1)]: chord(b, strings, t, d, ms, g, trem=9 + g * 5, att=.5 if g < .9 else .06, bright=900 + 900 * g)
    for i, t in enumerate((62.6, 62.92, 63.75, 64.07, 64.8, 65.1, 66.6, 66.85, 67.2, 67.45, 67.7, 67.95)): b.add(t, TK, .3 + .05 * i, 0, .3)
    b.add(65.35, TP(37), .5); chord(b, brass, 66.01, .7, [50, 56, 62, 63], .9, att=.02); b.add(66.01, gl(97), .45, .2, .8); chord(b, strings, 66.01, .9, [74, 75, 80, 81], .4, att=.01, trem=16, bright=4200)
    n = 13                                                                       # rising strings
    for i in range(n): chord(b, spicc, 67.15 + i * .12, .12, [62 + i, 68 + i], .45 + .03 * i)
    b.add(67.3, timp_roll(38, 1.4), 1.0); b.add(67.1, swell(1.6), .7)
    h = Bus(68.72, 71.05, cut=True, rt=2.6); t = 68.72                             # THE HILL IS A DRAGON
    for a, g in ((0, 1.3), (.3, .7), (.6, .9), (1.2, 1.3), (1.5, .7), (1.8, .8), (1.95, .8), (2.1, .9)): h.add(t + a, TK, g, 0, .4)
    h.add(t, CR, .9, 0, .5); h.add(t + 1.2, CR, .7, .2, .5); h.add(t, TP(38), 1.0); h.add(t + 1.2, TP(32), 1.0)
    chord(h, brass, t, 1.1, [38, 45, 50, 53, 56], 1.3, att=.02); chord(h, brass, t + 1.2, 1.1, [37, 44, 50, 56, 59], 1.4, att=.02); chord(h, choir, t, 2.3, [50, 56, 62, 65, 68, 74], 1.3, att=.05); mel(h, horn, t, .6, [(62, 1), (69, 1), (68, 1.8)], .8); h.add(t, strings(26, 2.3, bright=900), 1.0)
    return [b, h]


def alone():
    b = Bus(71.3, 77.3, tail=.6, rt=1.6)
    for i in range(6): b.add(71.35 + i * .31, wood(760 if i % 2 else 980), .3, .3 * (-1) ** i, .3)                                             # frozen smiles ... tick, tock
    b.add(72.6, pz(86), .3, .2, .4); mel(b, lambda m, d: reed(m, d), 74.55, .5, [(69, 1), (65, .9), (64, .5), (62, 2)], .5, .1, .6); chord(b, strings, 74.4, 2.6, [38, 50, 57], .16, att=1, rel=.5, bright=700)
    c = Bus(77.2, 83.55, cut=True, rt=2.4)                                        # it comes down ... and opens its mouth
    for t, d, ms, g in [(77.2, 1.1, [38, 39], .55), (78.1, 1.1, [39, 40, 51], .7), (79.0, .9, [38, 44, 50, 56], .9), (79.88, .65, [37, 43, 49, 55, 61], 1.0), (81.95, 1.6, [38, 44], .45)]: chord(c, strings, t, d, ms, g, trem=12, att=.08, rel=.15, bright=1500)
    for i, t in enumerate((77.24, 78.1, 78.95, 79.4, 79.8)): c.add(t, TK, .5 + .12 * i, 0, .4); c.add(t, TP(38 + i % 2), .5)
    for i in range(10): chord(c, spicc, 79.2 + i * .066, .09, [62 + i, 68 + i], .35 + .03 * i)
    chord(c, choir, 79.2, 1.2, [50, 56, 59], .6, vowel='o', att=.3)
    for t, d, ms in [(80.5, .3, [50, 57, 62]), (80.86, .34, [57, 62, 69]), (81.25, .62, [62, 66, 69, 74])]: chord(c, brass, t, d, ms, 1.0, att=.025); c.add(t, TK2, .7)                        # the hero! ...
    c.add(81.25, CR, .5); bend = lambda t: 1 - .22 * np.clip(t / .5, 0, 1) ** 1.4
    c.add(81.95, reed(57, .5, odd=.2, cut=1600, bend=bend), .8, 0, .3); c.add(81.95, reed(50, .5, odd=.2, cut=1200, bend=bend), .6, 0, .3)                                                   # ... or not
    for i in range(17): c.add(82.25 + i * .073, xy(74 if i % 2 else 68), .34, .4, .2); c.add(82.25 + i * .073, wood(1500 if i % 2 else 1250), .1, -.3, .2)
    return [b, c]


def tears():
    out = []; b = Bus(83.55, 84.74, cut=True, rt=2.2); chord(b, strings, 83.55, 1.19, [38, 50, 75, 80, 81], .5, trem=16, att=.3, bright=3000); b.add(83.6, timp_roll(38, 1.1), .6); out.append(b)
    b = Bus(84.76, 86.95, tail=.15, rt=2.0); vln = lambda m, d: strings(m, d, .05, .12, 3400, voices=2) * 1.5                          # sobbing violins
    for i, (x, y) in enumerate([(81, 80), (79, 78), (77, 76), (76, 73)]): t = 84.8 + i * .52; b.add(t, vln(x, .2), .62, -.1, .5); b.add(t + .22, vln(y, .24), .5, -.1, .5); [b.add(t, pz(n), .4, .3) for n in ([50, 62, 65], [45, 61, 64], [50, 62, 65], [45, 61, 67])[i]]
    out.append(b)
    b = Bus(86.92, 88.14, cut=True, rt=1.2); p = .4245                            # wait, it is HAPPY
    for k in range(3): t = 86.92 + k * p; b.add(t, tuba(43 if k % 2 == 0 else 38, .15), .8); b.add(t, TK2, .5); [b.add(t + p / 2, pz(n), .5, .3) for n in (59, 62, 67)]; b.add(t + p / 2, TB, .35, -.4); b.add(t + p / 2, SN, .2)
    mel(b, fl, 86.92, p / 4, [(m, 1) for m in (79, 83, 86, 83, 91, 86, 83, 86, 88, 91, 95, 91)], .55, .15); mel(b, xy, 86.92, p / 2, [(79, 1), (83, 1), (86, 1), (88, 1), (91, 1), (91, 1)], .3, -.3); out.append(b)
    b = Bus(88.14, 92.46, cut=True, rt=2.4); q = .59; t = 88.14                    # the magic sword theme, as grand as it gets
    b.add(t, TK, 1.1); b.add(t, CR, .6); b.add(t, TP(38), .8); chord(b, choir, t, 2 * q, CH['Dm'] + [69], .9, att=.08); chord(b, choir, t + 2 * q, q, CH['Bb'] + [65], .9); chord(b, choir, t + 3 * q, q, CH['C'] + [67], .95)
    for i in range(16): r = [50, 50, 46, 48][i // 4]; b.add(t + i * q / 4, spicc([r, r, r + 7, r][i % 4]), .5, -.35); b.add(t + i * q / 4, spicc([r, r, r + 7, r][i % 4] + 12), .3, .35)
    mel(b, horn, t, q, [(62, .75), (69, 1.25), (70, .5), (69, .25), (67, .25), (72, 1)], .85); mel(b, brass, t, q, [(74, .75), (81, 1.25), (82, .5), (81, .25), (79, .25), (84, 1)], .4)
    for a in (1, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75): b.add(t + a * q, TK2, .5)
    t = 90.5; b.add(t, TK, .8); chord(b, strings, t, 1.96, [45, 57, 62, 64, 69, 76], .7, trem=14, att=.05, bright=2800); chord(b, choir, t, 1.9, [57, 62, 64, 69], .6, vowel='o', att=.2); b.add(90.8, timp_roll(33, 1.62), .9); b.add(90.7, swell(1.74), .55)
    for i in range(12): b.add(91.0 + i * .12, SN, .1 + .025 * i)
    out.append(b)
    b = Bus(92.55, 93.7, tail=.3); b.add(92.62, pz(86, .3), .8, .1, .25); b.add(93.02, pz(74, .3), .5, .1, .25); b.add(93.14, pz(81, .3), .5, .1, .25); out.append(b); return out


def memory():
    b = Bus(93.78, 103.72, tail=1.0, rt=2.8)                                       # what the snoring really was
    seg = [(93.78, 95.62, [38, 50, 57, 62, 65, 69, 65], 6), (95.62, 96.76, [34, 53, 57, 62, 65], 4), (96.76, 98.12, [31, 50, 58, 62, 67, 62], 5), (98.12, 99.4, [41, 57, 62, 65, 69], 4), (99.4, 100.76, [33, 55, 61, 64, 67, 64], 5), (100.76, 102.1, [42, 57, 62, 66, 69, 74], 5), (102.1, 102.91, [43, 59, 62, 66], 3), (102.91, 103.72, [38, 57, 62, 66], 3)]
    for a, z, ms, n in seg:
        b.add(a, piano(ms[0] + 12, 3.0), .62, -.1, .4)
        for i in range(n): b.add(a + i * (z - a) / n, piano(ms[1 + i % (len(ms) - 1)] + 12, 2.2, .55), .42, .1, .45)
        chord(b, strings, a, z - a, [ms[0] + 12, ms[1], ms[2]], .2, att=.35, rel=.45, bright=1300)
    solo = lambda m, d: strings(m, d, .16, .3, 3000, voices=3) * 1.25
    for t, m, d in [(93.9, 69, 1.7), (95.62, 74, 1.1), (96.76, 72, .66), (97.44, 70, .66), (98.12, 69, 1.25), (99.4, 67, .34), (99.76, 73, .62), (100.41, 76, .33), (100.76, 78, 1.3), (102.1, 79, .4), (102.5, 78, .4), (102.91, 81, 1.0)]: b.add(t, solo(m, d), .5, -.05, .6)
    for t in (99.76, 100.41): chord(b, strings, t, .3, [73, 74], .3, att=.01, bright=3600)
    for t, ms, d in [(100.76, [54, 62, 69], 1.35), (102.1, [55, 62, 71], .8), (102.91, [50, 62, 66, 74], 1.1)]: chord(b, strings, t, d, ms, .34, att=.2, bright=2000); 
    for i, m in enumerate([74, 78, 81, 86, 90]): b.add(102.6 + i * .11, ce(m), .3, .3, .7)
    return b


def friends():
    out = []; b = Bus(103.72, 109.1, tail=.2, rt=1.4); q = .538; t0 = 103.72
    prog = [(38, [57, 62, 66]), (43, [59, 62, 67]), (45, [57, 61, 64])]; tune = [(81, .5), (78, .5), (81, .5), (86, 1), (85, .5), (83, .5), (81, .5), (83, .5), (79, .5), (83, .5), (88, 1), (86, .5), (85, .5), (83, .5), (85, .5), (88, .5), (86, 1)]
    for j in range(10):
        r, c = prog[0 if j < 4 else 1 if j < 7 else 2 if j < 8 else 0]; t = t0 + j * q
        if j % 2 == 0: b.add(t, pz(r + 12), .8, -.1); b.add(t, tuba(r, .2), .28)
        else: [b.add(t, pz(n), .36, .35) for n in c]
        b.add(t, SH, .3, .5); b.add(t + q / 2, SH, .2, .5); b.add(t + q * (j % 2), TB, .16, -.4); chord(b, strings, t, q, [c[0], c[2]], .13, att=.05, bright=1700)
    mel(b, fl, t0, q, tune, .5, .1); mel(b, mb, t0, q, tune, .3, -.3, up=-12)
    for i, (a, m) in enumerate([(0, 69), (.11, 69), (.22, 69), (.33, 74)]): b.add(106.3 + a, brass(m, .1 if i < 3 else .4), .5, .2, .4)
    b.add(106.3, gl(93), .35, .3, .6); b.add(108.03, TK, 1.0); b.add(108.03, tuba(26, .5), 1.1); b.add(108.03, TP(26), .8); chord(b, horn, 108.03, .5, [50, 57, 62], .7); b.add(108.2, swell(.9), .45); out.append(b)
    b = Bus(109.1, 112.8, tail=.0, rt=2.2); q = .525; t = 109.1                    # flying home
    b.add(t, CR, .8); b.add(t, TK, 1.1); b.add(t, TP(38), .8)
    for i, m in enumerate([50, 54, 57, 62, 66, 69, 74, 78, 81, 86]): b.add(t - .0 + i * .035, hp(m), .4, -.5 + i * .1, .5)
    line = [(74, 1), (81, 1.5), (79, .25), (78, .25), (79, .5), (81, .5), (83, 1), (81, 2.5)]; mel(b, lambda m, d: strings(m, d, .06, .2, 3200), t, q, line, .75, -.2, .5); mel(b, horn, t, q, line, .75, .2, .5, up=-12); mel(b, fl, t, q, line, .22, .3, .6, up=12)
    for j, (c, bs) in enumerate([('D', 38), ('D', 38), ('G', 43), ('G', 43), ('A', 45), ('D', 38), ('D', 38)]):
        a = t + j * q; chord(b, choir, a, q, CH[c], .55, att=.1, rel=.25); b.add(a, tuba(bs, q * .8), .5); b.add(a, TK if j % 2 == 0 else TK2, .6); b.add(a + q / 2, SN, .2)
        for i in range(4): b.add(a + i * q / 4, spicc([CH[c][0], CH[c][1], CH[c][2], CH[c][1]][i] + 12), .42, .3); b.add(a + i * q / 4, hp(CH[c][i % 4] + 24, 1.0), .2, -.4, .5)
    out.append(b); return out


def crooked():
    out = []; b = Bus(112.9, 116.3, cut=True, rt=1.1); wob = lambda ph: (lambda t: 1 + .045 * np.sin(TAU * 1.5 * t + ph))
    for i, (t, m) in enumerate([(113.0, 50), (113.45, 49), (113.9, 48), (114.35, 47)]): b.add(t, reed(m, .4, odd=.25, cut=1300, bend=wob(i)), .75, .1, .25); b.add(t, tuba(m - 12, .2), .5); [b.add(t + .225, pz(n + 12 - i), .32, .35) for n in (50, 54)]
    for i, (t, m) in enumerate([(115.02, 69), (115.22, 70), (115.42, 71)]): b.add(t, reed(m, .16), .5, .1, .3); b.add(t, pz(m - 12), .4, -.2)
    b.add(115.71, gl(90), .5, .3, .6); b.add(115.71, gl(86), .35, .3, .6); b.add(115.71, pz(74), .5); out.append(b)
    b = Bus(116.24, 118.38, cut=True, rt=1.4); n = 18                                # drum roll ... ta-da!
    for i in range(n): b.add(116.35 + i * .07, SN, .12 + .022 * i, .1, .2)
    chord(b, strings, 116.24, 1.36, [50, 57, 63, 69], .45, trem=15, att=.3, bright=2400); b.add(116.3, swell(1.3), .4); t = 117.64
    chord(b, brass, t, .62, [62, 66, 69, 74, 78], 1.2, att=.015); b.add(t, tuba(38, .5), .9); b.add(t, TK, 1.0); b.add(t, CR, .7); b.add(t, TP(38), .7); chord(b, brass, t - .12, .08, [57, 62, 66], .6, att=.01); out.append(b)
    b = Bus(118.4, 121.64, tail=0, rt=1.2); q = .44; t0 = 118.4                      # outro
    tune = [(81, .5), (78, .5), (81, .5), (86, 1), (85, .5), (83, .5), (81, .5), (83, .5), (85, .5), (88, 1)]
    mel(b, fl, t0, q, tune, .5, .1); mel(b, mb, t0, q, tune, .32, -.3, up=-12)
    for j in range(6):
        r, c = [(38, [57, 62, 66]), (38, [57, 62, 66]), (43, [59, 62, 67]), (43, [59, 62, 67]), (45, [57, 61, 64]), (45, [55, 61, 64])][j]; t = t0 + j * q
        b.add(t, pz(r + 12), .7, -.1); [b.add(t + q / 2, pz(n), .36, .35) for n in c]; b.add(t, SH, .3, .5); b.add(t + q / 2, TB, .18, -.4)
    t = 121.04; chord(b, pz, t, .45, [50, 62, 66, 69, 74], 1.1); b.add(t, tuba(38, .2), .6); b.add(t, TP(38), .5); b.add(t, gl(98), .4, .2, .6); b.add(t, TR, .3, .4, .6); chord(b, brass, t, .3, [62, 66, 69, 74], .5); out.append(b); return out


def warp(y, t_stop, dur=.5):
    """tape stop: from t_stop the music slows down to nothing."""
    i = int(t_stop * SR); n = int(dur * SR); u = np.arange(n) / n; src = i + n * (u - u ** 2 / 2); k = np.arange(len(y))
    y[i:i + n] = np.stack([np.interp(src, k[i - 2:i + n + 2], y[i - 2:i + n + 2, c]) for c in (0, 1)], 1) * (1 - u ** 3)[:, None]; y[i + n:i + n + int(.6 * SR)] = 0; return y


# section balance (measured, then set by hand): tender parts lower, bright moments higher
GAIN = dict(hook=1.0, village=1.2, attempts=1.15, night=.75, sneaking=1.15, party=.95, rumble=.85, alone=1.1, tears=1.0, memory=.6, friends=1.0, crooked=1.2)


def build(names=None):
    tr = np.zeros((int(LEN * SR), 2), np.float32); parts = {'hook': hook, 'village': village, 'attempts': attempts, 'night': night, 'sneaking': sneaking, 'party': party, 'rumble': rumble, 'alone': alone, 'tears': tears, 'memory': memory, 'friends': friends, 'crooked': crooked}
    for k, f in parts.items():
        if names and k not in names: continue
        r = f()
        for b in (r if isinstance(r, list) else [r]):
            b.into(tr, GAIN.get(k, 1.0) * getattr(b, 'g', 1.0))
            if k == 'friends' and b.t0 > 109: warp(tr, 112.25)
            if k == 'hook':                                                       # rewind: the last seconds again, backwards and fast
                a = tr[int(3.4 * SR):int(8.62 * SR)][::-1]; n = int(.8 * SR); x = np.linspace(0, 1, n) ** 1.1 * (len(a) - 2); q = np.stack([np.interp(x, np.arange(len(a)), a[:, c]) for c in (0, 1)], 1); i = int(8.62 * SR); tr[i:i + n] += (q * .6 * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / 1200)[:, None]).astype(np.float32)
    return tr


def master(tr, drive=.56):
    """level + soft knee, so the big hits never clip"""
    x = tr * drive; a = np.abs(x); k = .7; return np.where(a < k, x, np.sign(x) * (k + (1 - k) * np.tanh((a - k) / (1 - k)))).astype(np.float32)
