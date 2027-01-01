"""The house with one too many: narration track, music and SFX for the whole film (all self-made), then the OHM mix.

    python3 episodes/2027-01-01_count_the_house/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/count_the_house/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
New tune for this film, "the count": sol la ti re, one note for every person at the table. In G major on a music box it is home; in G minor it is the town
that forgets. One finger on the table = one note, so the FIFTH person (scene 1) and the SEVENTH (scene 10) are wrong notes, and the music stops there.
The bell of the tower is tuned to the same G, so every toll sits inside the music. Helpers come from older episodes; no tune of another episode is used.
"""
import importlib.util, json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]


def load(name, path):
    sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp); sys.modules[name] = m; sp.loader.exec_module(m); return m


H1 = load('hero_100_audio', AUD.parents[1] / '2026-12-29_hero_100_ep1/audio/build_audio.py'); H0 = H1.H0
X, Y, S, SR, env, db, grid = H0.X, H0.Y, H0.S, H0.SR, H0.env, H0.db, H0.grid
ENG = ROOT / 'engine/episodes/count_the_house'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, [1,2,3,4,5,6,7,8,9,10].map((i) => k['K' + i])]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N
HOME = [(0, 67, 1), (1, 69, 1), (2, 71, 1), (3, 74, 1), (4, 76, 1.5), (5.5, 74, .5), (6, 71, 1), (7, 67, 1)]      # the count, at home (G major)
LOST = [(0, 67, 1), (1, 69, 1), (2, 70, 1), (3, 74, 1), (4, 75, 1.5), (5.5, 74, .5), (6, 70, 1), (7, 67, 1)]      # the same count in the town that forgets (G minor)
T7 = [0.35 + 1.496 * i for i in range(11)]                                                                       # the bell in the fog, as it swings in s7.js
T8 = [1.25, 1.9, 2.35, 3.1, 4.4, 5.8, 7.2, 10.0, 11.4, 12.8, 14.2]                                               # s8.js


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def aah(ch, t0, t1, g=0.5, a=0.3, r=0.4): A(Y.choir(ch, max(0.3, t1 - t0), 'a', a, r), t0, g, rv=0.55)
    def tune(t0, q, inst, g=0.9, notes=HOME, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=43): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, g, rv=0.35); A(Y.drone(low - 12, dur, 0.02, 0.4), t, 0.6 * g)
    def run(t0, t1, e, bars, g=1.0):                                                                # feet: two long, two short
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 16) % len(bars)]; p = (0, 7, 12, 7, 0, third + 12, 12, 7)[s]; ac = s in (0, 3, 6)
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(50 if s == 0 else 62, 0.45), t, 0.6 * g, 0, 0.2); A(S.bass(r - 12, e * 2.4, 620), t, 0.48 * g, 0, 0.03)
            if s in (0, 4): A(K, t, 0.7 * g, rv=0.03)
            if s == 4: A(Sn, t, 0.36 * g, 0.05, 0.2)
            if s % 2: A(Ht, t, 0.18 * g, 0.4)
    def groove(t0, t1, e, bars, g=0.8, drums=1.0):                                                  # somebody is looking for something: plucks on tiptoe
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 16) % len(bars)]; p = (0, 12, 7, 12, third + 12, 12, 7, 11)[s]
            A(Y.pizz(r + 12 + p, 0.3, 0.85 if s in (0, 4) else 0.5), t, 0.58 * g, 0.3 * (-1) ** i, 0.2)
            if s in (0, 3, 6): A(S.bass(r - 12 if r > 45 else r, e * 2, 520), t, 0.45 * g, 0, 0.03)
            if s in (0, 5): A(K, t, 0.5 * g * drums, rv=0.03)
            if s == 4: A(S.clap(), t, 0.17 * g * drums, 0.05, 0.25)
            if s % 2: A(Ht, t, 0.14 * g * drums, 0.4)
    def march(t0, t1, p, g=0.7, root=43): [(A(Y.taiko(44 if i % 2 == 0 else 50, 1.0), t, g * (1 if i % 2 == 0 else 0.65), 0, 0.35), i % 2 == 0 and A(S.bass(root - 12, p * 1.2, 320), t, 0.5 * g, 0, 0.05)) for i, t in grid(t0, t1, p)]
    def tick(t0, t1, p, g=0.4): [A(Y.bigtick(i % 2 == 0), t, g, 0.1, 0.3) for i, t in grid(t0, t1, p)]
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def beats(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def keys(ns, g=0.7, d=2.2): [A(Y.piano(n, d, 0.5), t, g, 0.1, 0.45) for n, t in ns]
    def rise(t, d, g=0.36): A(Y.rise(d, 150, 5200), t - d, g, rv=0.2)
    box = lambda n, d: Y.box(n, max(0.9, d), 0.7)
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1700, 0.05, 0.12)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95)
    fid = lambda n, d: Y.strings([n], d, 3000, 0.10, 0.15)
    GG, CC, DD, EM = [43, 55, 59, 62, 67], [48, 55, 60, 64], [50, 57, 62, 66], [40, 52, 55, 59, 64]
    GM, EB, CM, D7 = [43, 55, 58, 62, 67], [51, 55, 58, 63], [48, 55, 60, 63], [50, 57, 60, 66]
    ODD = [43, 55, 61, 67]                                                                          # G and D flat: one too many
    # ---- 1. four notes for four people - and a fifth one that is wrong
    m.at('s1'); w = K1; pad(GG, 0, 1.45, 0.42, 1500, 0.05, 0.2); pad(CC, 1.4, w['plate'], 0.40, 1500, 0.2); pad(GG, w['plate'], w['five'] - 0.05, 0.42, 1500, 0.2, 0.04)
    [A(box(n + 12, 1.0), t, 0.75, 0.1, 0.4) for n, t in ((67, 0.05), (71, 0.40), (74, 0.75), (79, 1.10))]; [(A(box(n + 12, 1.2), t, 1.0, 0.1, 0.4), A(Y.pizz(n, 0.5, 0.9), t, 0.8, 0, 0.3)) for n, t in zip((67, 69, 71, 74), w['count'])]; [A(box(n + 12, 1.1), w['plate'] + 0.25 * i, 0.6, 0.1, 0.4) for i, n in enumerate((76, 74, 71, 67))]
    hit(w['five'], ODD, 0.95, 1.1); A(Y.glass([79, 85], 2.2, 0.02, 1.0, 0.5), w['five'], 0.6, rv=0.6); A(Y.drone(31, w['len'] - w['five'], 0.1, 0.4), w['five'], 0.6); beats(w['five'] + 0.75, w['len'] - 0.2, 0.55, 0.6); pad(ODD, w['all'], w['len'] + 0.1, 0.46, 1300, 0.4, 0.2, 7)
    # ---- 2. the rule
    m.at('s2'); w = K2; tick(0.1, w['tolls'][0], 0.31, 0.45); pad(GM, 0, w['plate'], 0.48, 1100, 0.3, 0.3); tune(w['tolls'][0] + 0.35, 0.36, low, 0.55, LOST[:5]); pad(EB, w['plate'], w['send'], 0.46, 1300, 0.3); keys([(74, w['plate'] + 0.2), (70, w['plate'] + 0.8)], 0.65); march(w['send'], w['shut'] - 0.1, 0.40, 0.65); pad(CM, w['send'], 6.0, 0.48, 1400, 0.2, 0.2, 5); pad(D7, 5.95, w['shut'], 0.52, 1700, 0.2, 0.03, 9); hit(w['shut'], GM, 0.8, 0.5)
    pad(ODD, w['shut'] + 0.5, w['vanish'], 0.5, 1700, 0.3, 0.02, 11); rise(w['vanish'], 0.7); hit(w['vanish'], ODD, 0.9, 1.0); A(Y.braam(1.6, 38), w['vanish'], 0.65, rv=0.4)
    f = w['faces']; pad(GG, w['table'], f[2], 0.42, 1300, 0.3); pad(CC, f[2] - 0.1, f[4], 0.42, 1300, 0.3); pad(EM, f[4] - 0.1, w['stare'], 0.42, 1300, 0.3); [(A(box(n + 12, 1.6), t, 0.95, 0.1, 0.45), A(piano(n, 1.6), t, 0.55, 0.1, 0.45)) for n, t in zip((67, 69, 71, 74, 79), f)]; pad(GM, w['stare'], w['len'] + 0.1, 0.46, 1100, 0.4, 0.1, 5); A(Y.glass([79, 80], 2.2, 0.5, 0.4, 0.5), w['stare'], 0.42, rv=0.6); beats(w['stare'] + 0.1, w['len'] - 0.2, 0.62, 0.5)
    # ---- 3. looking for the fifth
    m.at('s3'); w = K3; G = [(43, 3), (48, 3)]; groove(0.0, w['ask'] - 0.05, 0.14, G, 1.05); pad(GM, 0, w['photo'], 0.34, 1300, 0.3); [A(Y.pizz(n + 12, 0.4, 0.9), t, 0.75, 0.2, 0.3) for n, t in zip((67, 69, 70, 74, 75), w['c5'])]; [A(box(n + 12, 0.8), t, 0.85, -0.2, 0.3) for n, t in zip((67, 69, 70, 74, 75), w['g5'])]; pad(EB, w['photo'], w['ask'], 0.42, 1600, 0.2, 0.05, 6); tune(w['photo'] + 0.1, 0.25, X.flute, 0.42, LOST, 12, 0.95)
    tick(w['ask'] + 0.1, w['ans'][0] - 0.1, 0.5, 0.55); pad(D7, w['ask'], w['ans'][0], 0.44, 1400, 0.3, 0.05, 8); [(A(Y.pizz(n, 0.5, 0.9), t, 0.8, 0, 0.3), A(box(n + 12, 0.8), t, 0.7, 0, 0.3)) for n, t in zip((71, 74, 79), w['ans'])]; hit(w['pu'], ODD, 0.7, 0.8); pad(GM, w['pu'] + 0.5, w['give'], 0.40, 1000, 0.3)
    pad(EB, w['give'] - 0.1, w['go'], 0.42, 1100, 0.3); pad(CM, w['go'] - 0.1, w['len'] + 0.3, 0.42, 1000, 0.3, 0.3); tune(w['look'] + 0.1, 0.56, piano, 0.80, LOST); tune(w['look'] + 0.1, 0.56, fid, 0.30, LOST)
    # ---- 4. nobody remembers
    m.at('s4'); w = K4; A(Y.drone(31, w['who'], 0.3, 0.4), 0.1, 0.5); pad(GM, 0.1, w['mom'] + 0.4, 0.36, 900, 0.3); tune(w['mom'], 0.30, box, 0.62, LOST[:6], 12); A(Y.glass([74, 80], 2.4, 0.4, 0.5, 0.5), w['who'], 0.46, rv=0.6); pad(ODD, w['who'], w['chair'], 0.40, 1100, 0.3, 0.1, 6); pad(EB, w['chair'], w['photo'], 0.42, 1200, 0.3); [A(piano(n, 1.5), w['photo'] + 0.3 * i, 0.65, 0, 0.45) for i, n in enumerate((79, 75, 74, 70))]; pad(CM, w['photo'], w['ohm'] + 0.1, 0.44, 1300, 0.2); beats(w['ohm'], w['torch'] - 0.1, 0.62, 0.65); pad(GM, w['ohm'], w['torch'], 0.42, 1100, 0.3, 0.1, 6)
    pad(EB, w['torch'], w['aim'], 0.44, 1500, 0.3); groove(w['torch'], w['aim'] - 0.05, 0.14, G, 0.75, 0.3); pad([50, 57, 60, 66, 69], w['aim'], w['three'] - 0.02, 0.54, 2400, 0.9, 0.01, 12); beats(w['aim'] + 0.1, w['melt'], 0.5, 0.6); rise(w['three'], 1.3, 0.42); hit(w['three'], ODD, 1.0, 1.2); A(Y.braam(1.8, 38), w['three'], 0.85, rv=0.35)
    # ---- 5. it was never one too many
    m.at('s5'); w = K5; P = w['peel']; run(0, w['face'] - 0.02, 0.125, [(43, 3), (46, 4), (48, 3), (50, 4)], 0.8)
    for i, (a, b) in enumerate(P): up = (0, 1, 3, 5)[i]; pad([c + up for c in GM], a, b, 0.52, 1900 + 250 * i, 0.1, 0.02, 10); hit(b, [c + up for c in GM], 0.55 + 0.12 * i, 0.35, 43 + up); A(box(91 + up, 0.8), b, 0.6, 0.1, 0.4)
    A(Y.glass([79, 85], 2.0, 0.05, 0.8, 0.5), w['face'], 0.55, rv=0.6); pad(EM, w['face'] + 0.3, w['down'], 0.42, 1100, 0.3); tune(w['face'] + 0.4, 0.30, piano, 0.66, HOME[:5]); [(hit(t, [c - i for c in GM], 0.62, 0.35, 43 - i), A(piano(79 - 2 * i, 1.2), t, 0.6, 0, 0.4)) for i, t in enumerate(w['drop'])]
    hit(w['street'], ODD, 0.9, 1.0); A(Y.braam(2.2, 36), w['street'], 0.75, rv=0.35); march(w['street'], w['one'], 0.40, 0.85); aah([55, 58, 62, 67], w['street'], w['one'] + 0.3, 0.55, 0.3); pad(GM, w['street'], w['one'], 0.52, 1600, 0.2, 0.1, 8); tune(w['street'] + 0.1, 0.33, low, 0.66, LOST); pad(CM, w['one'], w['len'] + 0.1, 0.40, 900, 0.3, 0.3); [A(box(n + 12, 1.4), w['shut'] + 0.1 + 0.42 * i, 0.7, 0.1, 0.5) for i, n in enumerate((67, 69, 70))]
    # ---- 6. four people, number three
    m.at('s6'); w = K6; pad(GM, 0, w['four'], 0.50, 1200, 0.1, 0.1, 7); A(Y.drone(31, w['plate'], 0.1, 0.3), 0, 0.5); [A(Y.pizz(n, 0.5, 0.9), t, 0.85, 0, 0.3) for n, t in zip((67, 69, 70, 74), (2.6, 2.78, 2.96, 3.14))]; hit(w['plate'], ODD, 0.75, 0.9); pad(CM, w['plate'] + 0.5, w['think'], 0.46, 1300, 0.3, 0.2, 5); tune(w['send'], 0.28, low, 0.50, LOST[:7]); pad(EB, w['think'], w['me'], 0.46, 1300, 0.3); keys([(75, w['think'] + 0.1), (74, w['think'] + 0.6)], 0.7)
    pad([50, 57, 62, 66], w['me'], w['mom'], 0.52, 1900, 0.3, 0.1, 6); aah([62, 66, 69], w['me'], w['mom'] + 0.2, 0.42, 0.5); tune(w['me'] + 0.1, 0.30, brass, 0.46, HOME[:4]); q = 0.60; t0 = w['mom'] - 0.05; tune(t0, q, piano, 0.85, HOME); tune(t0, q, fid, 0.32, HOME)
    for ch, a, b in ((GG, 0, 2), (EM, 2, 4), (CC, 4, 6), (D7, 6, 8)): pad(ch, t0 + a * q, t0 + b * q + 0.1, 0.40, 1200, 0.3)
    pad(CC, w['open'] - 0.2, w['len'] + 0.2, 0.46, 1700, 0.4, 0.1, 5); aah([60, 64, 67, 72], w['open'], w['len'] + 0.2, 0.40, 0.5)
    # ---- 7. who are you looking for?   (the music lets go of his hand)
    m.at('s7'); w = K7; A(Y.glass([79, 86], 2.4, 0.02, 1.2, 0.5), w['step'], 0.55, rv=0.6); pad(CC, 0, w['step'] + 0.2, 0.42, 1500, 0.05, 0.2); pad([55, 59, 62], w['step'] + 0.6, w['mom'] + 0.3, 0.32, 900, 0.4, 0.4); tune(w['mom'] - 0.1, 0.46, box, 0.72, HOME[:5], 12)
    A(piano(70, 2.6), w['me'] + 0.55, 0.75, 0, 0.5); hit(w['slam'], GM, 0.55, 0.6); pad(EB, w['slam'] + 0.4, w['run'], 0.46, 1200, 0.3); tune(w['slam'] + 0.5, 0.34, fid, 0.55, LOST[:5]); tune(w['slam'] + 0.5, 0.34, piano, 0.65, LOST[:5]); rise(w['run'], 0.8)
    run(w['run'], w['wide'], 0.125, [(43, 3), (51, 4), (48, 3), (50, 4)], 1.0); pad(GM + [70], w['run'], w['pass'], 0.52, 2200, 0.05, 0.1, 9); pad(EB + [67], w['pass'], w['wide'], 0.52, 2000, 0.1, 0.1, 9); tune(w['run'] + 0.1, 0.25, brass, 0.46, LOST); hit(w['wide'], GM, 0.85, 1.3); aah([55, 58, 62, 67, 70], w['wide'], w['kid'] + 0.3, 0.60, 0.1); pad(CM, w['wide'], w['kid'], 0.50, 1400, 0.1, 0.2, 5); march(w['wide'], w['kid'] - 0.1, 0.5, 0.7); tune(w['wide'] + 0.25, 0.27, low, 0.55, LOST); pad(GM, w['kid'], w['len'] + 0.1, 0.38, 900, 0.3, 0.3); tune(w['kid'] + 0.1, 0.42, box, 0.80, LOST[:5], 12)
    # ---- 8. a name
    m.at('s8'); w = K8; rise(w['grab'], 0.6, 0.3); hit(w['grab'], GM, 0.8, 0.4); run(w['grab'] + 0.2, w['fling'], 0.115, [(43, 3), (46, 4)], 1.05); pad(GM + [70], 0, w['fling'], 0.56, 2500, 0.05, 0.03, 12); hit(w['fling'], ODD, 1.0, 0.6); hit(w['land'], GM, 0.85, 0.5); A(Y.braam(1.6, 38), w['fling'], 0.7, rv=0.35)
    pad(CM, w['hand'], w['sweep'], 0.42, 1000, 0.3, 0.1, 6); A(Y.glass([79, 80], 2.4, 0.3, 0.6, 0.5), w['hand'] + 0.6, 0.45, rv=0.6); [A(box(n + 12, 1.2), w['hand'] + 0.25 + 0.42 * i, 0.65, 0.1, 0.45) for i, n in enumerate((74, 70, 69, 67))]; beats(w['hand'], w['found'], 0.55, 0.6); pad(EB, w['sweep'], w['found'], 0.46, 1500, 0.2, 0.1, 8); pad([50, 57, 62, 66, 69], w['found'], w['shout'] - 0.12, 0.58, 2700, 0.4, 0.01, 13); rise(w['shout'] - 0.10, 1.2, 0.42)
    hit(w['shout'], GG, 0.75, 0.6); pad([55, 62, 67], w['shout'] + 0.5, w['eyes'], 0.32, 1000, 0.3); keys([(67, w['shout'] + 0.7), (69, 9.45), (71, 9.9)], 0.7)
    a = w['open']; harp([67, 71, 74, 79, 83, 86, 91], a, 0.07, 0.55); pad(GG, a - 0.1, w['n'][0], 0.52, 1900, 0.2); aah([55, 59, 62, 67], a, w['call'] + 0.3, 0.50, 0.2)
    for i, (t, n, ch) in enumerate(zip([w['call']] + w['n'], (67, 69, 71, 74, 76), (GG, CC, EM, DD, CC))): e = (w['n'] + [w['town']])[i]; pad([c for c in ch], t, e, 0.46 + 0.04 * i, 1700 + 200 * i, 0.05, 0.1); A(box(n + 12, 1.2), t, 0.95, 0.1, 0.4); A(brass(n, 0.5), t, 0.34 + 0.07 * i, 0, 0.3); A(Y.taiko(50, 0.9), t, 0.5 + 0.1 * i, 0, 0.3); A(X.harp(n + 24, 1.4), t + 0.08, 0.5, 0.2, 0.4)
    run(w['call'], w['town'], 0.125, [(43, 4)], 0.55); run(w['town'], w['burst'] - 0.05, 0.11, [(43, 4), (48, 4), (50, 4)], 1.05); hit(w['town'], GG, 0.85, 1.0); aah([59, 62, 67, 71, 74], w['town'], w['burst'], 0.66, 0.1); pad(GG + [71, 74], w['town'], w['crack'], 0.58, 2600, 0.05, 0.1, 9); tune(w['town'] + 0.02, 0.23, brass, 0.66, HOME[:6]); pad(D7 + [69, 72], w['crack'], w['burst'] - 0.03, 0.62, 2900, 0.1, 0.01, 14); rise(w['burst'], 1.2, 0.46)
    hit(w['burst'], GG, 1.2, 1.8); A(Y.crash(), w['burst'], 0.5, rv=0.3); aah([59, 62, 67, 71, 74, 79], w['burst'], w['len'] + 0.5, 0.72, 0.03, 0.7); pad(GG + [71, 74], w['burst'], w['len'] + 0.4, 0.56, 2700, 0.03, 0.4); tune(w['burst'] + 0.25, 0.30, brass, 0.62, HOME)
    # ---- 9. everybody comes home
    m.at('s9'); w = K9; pad(CC + [67], 0, w['doors'], 0.50, 1900, 0.3, 0.1); harp([67, 72, 74, 76, 79, 84, 88], w['clear'], 0.11, 0.5); q = 0.335; t0 = w['doors']
    tune(t0, q, X.flute, 0.50, HOME, 12, 0.95); tune(t0, q, fid, 0.42, HOME); tune(t0 + 8 * q, q, brass, 0.50, HOME); tune(t0 + 8 * q, q, fid, 0.44, HOME, 12)
    for i, ch in enumerate((GG, EM, CC, DD, GG, EM, CC, DD)): a = t0 + 2 * q * i; pad(ch, a, a + 2 * q + 0.06, 0.50, 2100, 0.1, 0.1); [A(Y.pizz(ch[j % len(ch)] + 12, 0.4, 0.75), a + q * 0.5 * j, 0.5, 0.3 * (-1) ** j, 0.25) for j in range(4)]; A(S.bass(ch[0] - (12 if ch[0] > 45 else 0), q * 1.7, 520), a, 0.5, 0, 0.03); A(K, a, 0.5, rv=0.03); A(S.clap(), a + q, 0.16, 0.05, 0.2)
    aah([59, 62, 67, 71], w['hug'], w['pu'] + 0.2, 0.46, 0.2); pad(EM, w['pu'] + 0.02, w['she'] + 0.1, 0.44, 1600, 0.2); tune(w['pu'] + 0.1, 0.30, lambda n, d: Y.pizz(n + 12, 0.45, 0.85), 0.62, HOME[:4])
    pad(CC, w['she'], w['smile'], 0.40, 1200, 0.3); A(Y.glass([79, 83], 2.4, 0.4, 0.8, 0.5), w['she'] + 0.2, 0.40, rv=0.6); keys([(76, w['she'] + 0.2), (74, w['she'] + 0.8), (71, w['she'] + 1.3)], 0.6); pad(GG, w['smile'], w['say'], 0.42, 1300, 0.3); tune(w['smile'] + 0.05, 0.44, box, 0.85, HOME[:6], 12); tune(w['smile'] + 0.05, 0.44, piano, 0.5, HOME[:6]); hit(w['sis'], EM, 0.42, 0.9, 40); pad(EM, w['sis'], w['len'] + 0.2, 0.44, 1400, 0.1, 0.3); A(box(83, 1.5), w['sis'] + 0.1, 0.8, 0.1, 0.5); A(box(86, 1.5), w['sis'] + 0.5, 0.8, 0.1, 0.5)
    # ---- 10. six notes for six people - and a seventh one
    m.at('s10'); w = K10; E_ = TOTAL - SC['s10']; q = 0.335; tune(0.1, q, box, 0.85, HOME, 12); tune(0.1, q, lambda n, d: Y.pizz(n, 0.45, 0.8), 0.55, HOME)
    for i, ch in enumerate((GG, EM, CC, DD)): pad(ch, 0.1 + 2 * q * i, 0.1 + 2 * q * (i + 1) + 0.05, 0.42, 1700, 0.1, 0.15); A(S.bass(ch[0] - (12 if ch[0] > 45 else 0), q * 1.7, 520), 0.1 + 2 * q * i, 0.42, 0, 0.03)
    pad(CC, w['turn'] - 0.05, w['six'], 0.42, 1500, 0.2); keys([(76, w['turn'] + 0.2), (79, w['turn'] + 0.9)], 0.6); pad(GG, w['six'], w['plate'], 0.42, 1700, 0.1, 0.02); [(A(box(n + 12, 1.1), t, 1.0, 0.1, 0.4), A(Y.pizz(n, 0.5, 0.9), t, 0.8, 0, 0.3)) for n, t in zip((67, 69, 71, 74, 76, 79), w['c6'])]
    hit(w['seven'], ODD, 1.1, 1.3); A(Y.braam(2.0, 36), w['seven'], 0.9, rv=0.35); A(Y.glass([79, 85], 2.6, 0.02, 1.2, 0.5), w['seven'], 0.6, rv=0.6); A(Y.drone(31, w['knock'][0] - w['seven'], 0.1, 0.5), w['seven'], 0.5)                                                     # then nothing: only the door
    A(Y.drone(31, E_ - w['knob'] + 0.3, 0.5, 0.05), w['knob'] - 0.5, 0.55); [A(box(n + 12, 1.2), w['knob'] - 0.35 + 0.27 * i, 0.8, 0.1, 0.55) for i, n in enumerate((67, 69, 71))]; A(Y.glass([85, 86], 1.4, 0.3, 0.1, 0.5), w['knob'] + 0.1, 0.45, rv=0.6)
    return m.out()


# ================================================================ sound effects
def bigbell(f=98.0, dur=4.5, bright=1.0, crack=0.0):
    """The bell of the tower: hum, prime, minor third, fifth, octave and the clang of the clapper. crack makes it rattle."""
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(4); x = np.zeros(n)
    for k, a, d in ((0.5, .55, .55), (1, .8, .8), (1.19, .75, 1.0), (1.5, .35, 1.5), (2.0, .9, 1.3), (2.52, .32, 2.2), (3.01, .4, 2.6), (4.17, .28, 3.8), (5.43, .2, 5.5), (6.8, .13, 7.5)): x += a * (bright if k > 2 else 1) * np.sin(2 * np.pi * f * k * t + k) * np.exp(-t * d) * (1 + 0.10 * np.sin(2 * np.pi * (1.1 + 0.4 * k) * t))
    x += 0.7 * S.bandpass(r.standard_normal(n).astype(np.float32), 1800, 0.8) * np.exp(-t * 55)
    if crack: x = x * (1 - crack * 0.5 * (1 + np.sign(np.sin(2 * np.pi * 37 * t))) * np.exp(-t * 1.5)) + crack * 0.5 * S.bandpass(r.standard_normal(n).astype(np.float32), 2600, 1.2) * np.exp(-t * 5)
    return (x / np.abs(x).max() * env(n, 0.001, 0.4)).astype(np.float32)


def scrape(dur, seed=1):
    """A spoon on old paint: short hard strokes."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; st = np.abs(np.sin(2 * np.pi * 4.2 * t)) ** 0.7; x = S.bandpass(r.standard_normal(n).astype(np.float32), 2900, 1.4) + 0.6 * S.bandpass(r.standard_normal(n).astype(np.float32) * (r.random(n) > 0.985), 4300, 0.9) * 3
    return (x / np.abs(x).max() * st * env(n, 0.02, 0.05)).astype(np.float32)


def knock(seed=0):
    """Knuckles on a thick wooden door."""
    n = int(0.35 * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); x = np.sin(2 * np.pi * 148 * t) * np.exp(-t * 24) + 0.6 * np.sin(2 * np.pi * 262 * t) * np.exp(-t * 34) + 0.35 * np.sin(2 * np.pi * 530 * t) * np.exp(-t * 60) + 0.35 * r.standard_normal(n) * np.exp(-t * 320)
    return (x / np.abs(x).max()).astype(np.float32)


def tap(f=1900):
    """A finger that counts."""
    n = int(0.12 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * f * t) * np.exp(-t * 70) + 0.8 * np.sin(2 * np.pi * 410 * t) * np.exp(-t * 60); return (x / np.abs(x).max()).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]; BELL, FAR, KN = bigbell(), S.lowpass(bigbell(98, 4.0, 0.5), 900), [knock(i) for i in range(3)]
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=10)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def poof(t, g=-8, pan=0.0): P(S.pop(700, 160, 0.14), t, g, pan, 0.4); P(S.whoosh(0.5, 2400, 300), t - 0.05, g - 3, pan, 0.35)
    def door(t, g=-4): P(S.thud(0.45), t, g, 0, 0.3); P(Y.clunk(0.7, 0.5), t + 0.02, g - 3, 0, 0.3)
    def latch(t, g=-10): P(Y.clunk(0.9, 0.3), t, g, 0, 0.25); P(X.creak(0.9, 150, 5), t + 0.15, g - 5, 0, 0.35)
    def dishes(ts, g=-17): [P(S.bell(2100 + 330 * (i % 4), 0.25), t, g - 3 * (i % 2), 0.4 * (-1) ** i, 0.2) for i, t in enumerate(ts)]
    # 1
    b.at('s1'); w = K1; bed(M, 0, w['five'], -27, 0.05, 0.03); dishes((0.3, 0.75, 1.15, 3.35, 3.9)); [P(tap(1500 + 150 * i), t, -7, 0.15 * (i - 1.5), 0.2) for i, t in enumerate(w['count'])]; P(S.whoosh(0.5, 500, 1800), w['pan'] - 0.1, -17); P(tap(900), w['five'], -3, 0, 0.5); P(S.impact(1.6, 0.9), w['five'], -6, 0, 0.45); P(Y.suck(0.5, True), w['five'] - 0.5, -12, 0, 0.3); bed(Wi, w['five'], w['len'], -19, 0.3, 0.2); hearts((w['five'] + 0.75, w['five'] + 1.3, w['five'] + 1.85, w['five'] + 2.4), -8)
    # 2
    b.at('s2'); w = K2; bed(Wi, 0, w['table'], -16, 0.3, 0.3); [P(BELL, t, 0 - 1.5 * i, 0, 0.55) for i, t in enumerate(w['tolls'])]; latch(w['send'] + 0.05); steps(np.arange(w['send'] + 0.45, w['shut'], 0.38), -10); door(w['shut']); [P(X.cracks(0.5, 5), w['gone'] + 0.05, -14, 0, 0.3)]; P(Y.suck(0.8, True), w['vanish'] - 0.75, -7, 0, 0.35); poof(w['vanish'], -3); P(S.impact(1.8, 1.0), w['vanish'], -6, 0, 0.45); [P(S.pop(500 + 90 * i, 200, 0.1), w['vanish'] + 0.08 * i, -14, 0.5 * np.sin(2 * i), 0.3) for i in range(5)]
    bed(M, w['table'], w['stare'], -28, 0.3, 0.3); dishes(np.arange(w['table'] + 0.2, w['stare'] - 0.2, 0.9), -19); hearts((w['stare'] + 0.1, w['stare'] + 0.72, w['stare'] + 1.34), -9)
    # 3
    b.at('s3'); w = K3; P(X.creak(0.5, 200, 8), 0.3, -17); [P(tap(700 + 60 * i), t, -9, 0.2 * (i - 2), 0.2) for i, t in enumerate(w['c5'])]; [P(S.bell(1500 + 160 * i, 0.5), t, -12, 0.2 * (i - 2), 0.25) for i, t in enumerate(w['g5'])]; P(S.whoosh(0.6, 500, 2200), w['photo'] - 0.15, -14); P(S.ding(), w['photo'] + 1.1, -16, 0, 0.3); [P(S.pop(420 + 120 * i, 900 + 120 * i, 0.08), t, -11, (-.3, 0, .3)[i], 0.2) for i, t in enumerate(w['ans'])]; P(S.impact(1.3, 0.7), w['pu'], -9, 0, 0.45); bed(Wi, w['pu'], w['len'], -21, 0.4, 0.3)
    P(X.rustle(0.4, 3), w['give'] + 0.3, -12); P(Y.clunk(0.9, 0.3), w['hand'], -11, 0, 0.2); latch(w['open'], -7); steps(np.arange(w['open'] + 0.5, w['len'], 0.52), -11)
    # 4
    b.at('s4'); w = K4; door(w['slam'], -2); P(FAR, w['slam'] + 0.3, -18, 0, 0.6); P(S.bell(1900, 0.5), w['take'], -13, 0.2, 0.25); P(Y.suck(0.5, True), w['photo'] + 0.1, -12, 0, 0.35); poof(w['photo'] + 0.45, -11); hearts(np.arange(w['ohm'] + 0.1, w['torch'], 0.62), -7); P(X.rustle(0.3, 9), w['torch'] + 0.2, -13); P(tap(2400), w['aim'] + 0.45, -4, 0.2, 0.15); P(S.whoosh(0.5, 400, 2400), w['hit'] - 0.3, -12); P(S.shimmer(1.6, 1300, 30, 9), w['hit'], -17, 0, 0.5)
    bed(S.rumble_rise(1.5), w['melt'] - 0.3, w['three'], -8, 0.1, 0.02); P(X.cracks(1.0, 5), w['melt'], -8, 0, 0.3); P(X.tear(1.0, 1.3), w['melt'] + 0.05, -13, 0, 0.3); P(S.impact(2.0, 1.1), w['three'], 0, 0, 0.45)
    # 5
    b.at('s5'); w = K5; [(P(scrape(q - a, 3 + i), a, -7, 0.15, 0.15), P(X.cracks(0.4, 6 + i), q - 0.05, -9, 0, 0.25), P(S.impact(1.0, 0.7), q, -8 + i, 0, 0.35)) for i, (a, q) in enumerate(w['peel'])]; P(scrape(0.9, 9), 0.05, -11, 0.15, 0.15); hearts((w['face'] + 0.2, w['face'] + 0.85, w['face'] + 1.45), -7); [(poof(t, -6), P(S.thud(0.4), t, -8, 0, 0.3)) for t in w['drop']]
    P(BELL, w['street'], -3, 0, 0.6); bed(Wi, w['street'], w['len'], -14, 0.1, 0.3); [P(X.creak(0.6, 130 + 17 * i, 5 + i), w['street'] + 0.1 + 0.09 * i, -17, 0.7 * np.sin(2.1 * i), 0.4) for i in range(5)]; [steps(np.arange(w['street'] + 0.5 + 0.07 * j, w['one'], 0.43 + 0.03 * j), -15, p, 0.3) for j, p in enumerate((-.6, .1, .6))]; door(w['shut'], -1); P(X.power_down(1.0), w['shut'] + 0.3, -13, 0, 0.35)
    # 6
    b.at('s6'); w = K6; [P(BELL, t, 0 if i == 0 else -4 if i == 1 else -13, 0, 0.55) for i, t in enumerate(w['tolls'])]; P(Y.bigtick(True), 0.05, -8, 0, 0.3); P(Y.bigtick(False), 0.42, -8, 0, 0.3); [P(X.cracks(0.5, 3 + i), t + 0.05, -17, 0.3 * (-1) ** i, 0.3) for i, t in enumerate(w['tolls'][:5])]; [P(tap(1500 + 150 * i), t, -8, 0.2 * (i - 1.5), 0.2) for i, t in enumerate((2.6, 2.78, 2.96, 3.14))]; P(S.impact(1.4, 0.8), w['plate'], -8, 0, 0.4); steps((w['send'] + 0.45, w['send'] + 0.8), -9, -0.2); P(X.rustle(0.4, 3), w['send'] + 1.05, -14, -0.1); hearts((w['think'] + 0.1, w['think'] + 0.75), -8)
    P(Y.suck(0.5, True), w['photo'] + 0.1, -11, 0, 0.35); poof(w['photo'] + 0.5, -10); P(X.rustle(0.5, 5), w['hug'] + 0.05, -11); P(X.rustle(0.6, 7), w['pat'] + 0.3, -14); latch(w['latch'], -5); bed(Wi, w['latch'] + 0.3, w['len'], -12, 0.5, 0.05)
    # 7
    b.at('s7'); w = K7; bed(Wi, 0, w['len'], -14, 0.05, 0.3); steps((w['step'], w['step'] + 0.72), -4); P(S.shimmer(1.4, 1100, 24, 5), w['step'], -15, 0, 0.5); [P(FAR, t, -12 if t < w['run'] else -8, 0, 0.65) for t in T7 if not (w['mom'] - 0.3 < t < w['shut'])]; P(X.creak(0.6, 130, 7), w['shut'], -9, 0, 0.35); door(w['slam'], 1); hearts((w['me'] + 0.2, w['me'] + 0.9), -7); P(X.rustle(0.3, 11), w['tear'] + 0.5, -14); steps(np.arange(w['run'] + 0.05, w['wide'], 0.21), -6, 0, 0.2); steps(np.arange(w['wide'], w['kid'], 0.26), -15, 0, 0.35); bed(Y.murmur(1.7, 24, 9), w['pass'], w['len'], -22, 0.6, 0.5); P(S.whoosh(1.2, 300, 1100), w['wide'] - 0.2, -12, 0, 0.4); steps((w['kid'] + 0.3, w['kid'] + 0.85, w['kid'] + 1.4), -13, -0.4)
    # 8
    b.at('s8'); w = K8; bed(Wi, 0, w['burst'], -15, 0.05, 0.1); steps((0.05, 0.22), -6); P(S.whoosh(0.5, 300, 1800), 0.2, -9); P(X.rope(0.3, 5), w['grab'], -3, 0, 0.25); P(X.creak(0.9, 110, 5), w['up'], -10, 0, 0.35); [P(BELL, t, -2 if t < 3.2 else -11, 0, 0.55) for t in T8]; P(S.whoosh(0.8, 2200, 260), w['fling'], -4, 0.2, 0.3); P(S.impact(1.4, 1.0), w['land'], -1, 0.1, 0.35); P(X.cracks(0.6, 5), w['land'], -7, 0.1, 0.3); P(X.slide_down(900, 250, 0.45) * 0.5, w['fling'] + 0.1, -20)
    P(S.shimmer(1.8, 1700, 40, 7), w['hand'] + 0.7, -12, 0, 0.5); P(X.power_down(1.4), w['hand'] + 0.7, -13, 0, 0.35); P(tap(2400), w['sweep'] + 0.02, -6, 0.2, 0.15); P(S.whoosh(0.9, 500, 1500), w['sweep'] + 0.1, -12); P(S.ding(), w['found'], -10, 0, 0.4); P(Y.suck(0.9, False), w['air'] + 0.1, -11, 0, 0.3); P(S.impact(1.6, 0.9), w['shout'], -5, 0, 0.5); P(S.whoosh(1.4, 250, 1500), w['shout'], -8, 0, 0.45); P(S.whoosh(1.2, 250, 1300), 8.95, -11, 0, 0.45)
    P(S.magic_sweep(1.25), w['open'], -11, 0, 0.35); [(P(S.pop(420 + 90 * i, 900 + 120 * i, 0.09), t + 0.1, -10, (-.3, .2, -.3, .1)[i], 0.25), P(S.shimmer(0.5, 1500 + 200 * i, 12, 40 + i), t, -14, (-.3, .2, -.3, .1)[i], 0.4)) for i, t in enumerate(w['n'])]; P(S.whoosh(1.4, 250, 3400), w['town'] - 0.1, -6, 0, 0.35); bed(Y.cheer(1.9, 40), w['town'], w['burst'], -15, 0.3, 0.05); P(bigbell(104, 1.2, 1.5, 0.9), w['crack'], -2, 0, 0.4); [P(Y.ice(0.6, 30 + i), w['crack'] + 0.1 * i, -8, 0.4 * (-1) ** i, 0.3) for i in range(6)]
    P(Y.glass_break(2.2, 260, 14), w['burst'], 1, 0, 0.45); P(S.impact(2.2, 1.2), w['burst'], 2, 0, 0.45); P(bigbell(196, 2.0, 1.6, 0.6), w['burst'], -5, 0, 0.5); [P(S.bell(2400 + 310 * (i % 7), 0.5), w['burst'] + 0.5 + 0.13 * i, -19, 0.6 * np.sin(2.1 * i), 0.4) for i in range(11)]; P(Y.cheer(1.9, 50), w['burst'] + 0.35, -11, 0, 0.4)
    # 9
    b.at('s9'); w = K9; P(S.whoosh(1.4, 1800, 250), w['clear'] - 0.1, -12, 0, 0.4); [P(X.bird(k, 2 + k % 3), t, -19, p, 0.4) for t, p, k in ((0.9, -.5, 1), (3.9, .5, 2), (7.3, -.3, 3), (10.3, .4, 1))]; [P(Y.clunk(0.9, 0.3), w['doors'] + 0.06 + 0.1 * i, -12, 0.6 * np.sin(2 * i), 0.3) for i in range(5)]; steps(np.arange(w['doors'] + 0.35, 3.2, 0.14), -13, 0.2); bed(Y.cheer(1.9, 30), w['doors'] + 0.7, w['mom'], -19, 0.4, 0.5); steps(np.arange(w['mom'] + 0.05, w['hug'], 0.17), -8, -0.2); P(X.rustle(0.5, 5), w['hug'], -8); P(S.thud(0.3), w['hug'], -13); steps(np.arange(w['pu'] + 0.1, w['smile'], 0.5), -13); P(X.rustle(0.5, 7), w['say'], -13); P(S.pop(420, 900, 0.1), w['sis'] + 0.15, -12, 0, 0.3); bed(M, w['pu'], w['len'], -29, 0.5, 0.3)
    # 10
    b.at('s10'); w = K10; bed(M, 0, w['seven'], -26, 0.3, 0.02); dishes((0.3, 0.8, 1.2, 1.75, 2.3, 2.7, 3.3, 4.1, 5.0, 6.1)); [P(tap(1500 + 130 * i), t, -7, 0.12 * (i - 2.5), 0.2) for i, t in enumerate(w['c6'])]; P(Y.suck(0.6, True), w['seven'] - 0.6, -8, 0, 0.35); P(S.impact(2.0, 1.1), w['seven'], -1, 0, 0.45); P(X.rustle(0.3, 9), w['still'] + 0.1, -13); hearts((w['still'] + 0.35, w['still'] + 1.0), -7); [(P(KN[i], t, 5, 0, 0.35), P(S.thud(0.3), t, -6, 0, 0.3)) for i, t in enumerate(w['knock'])]; hearts((w['knock'][2] + 0.45,), -6); P(Y.clunk(0.9, 0.3), w['knob'], -3, 0.1, 0.3); P(X.creak(0.85, 95, 4), w['knob'] + 0.12, -3, 0.1, 0.45); bed(Wi, w['knob'] + 0.15, w['len'], -11, 0.3, 0.02)
    return b.out()


def main():
    t0 = time.time(); vo = H0.narration(CUES); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx); mu, fx = jm.result(), js.result()
    fx = fx * H1.under(vo)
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
