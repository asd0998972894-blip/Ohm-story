"""The 100th hero, part 1: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-29_hero_100_ep1/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/hero_100_ep1/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
New music for this episode: the "promise" in D (re la ti-flat la fa sol mi). In D major on a music box it is Phupha in the memory; in D minor it is
the castle; slow on the piano it is the hand that says stop; on low horns, turned upside down, it is the crown.
Helpers (Bus, narration, mend ...) come from the dragon episode; no tune of another episode is used.
"""
import importlib.util, json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
_sp = importlib.util.spec_from_file_location('dragon_fire_audio', AUD.parents[1] / '2026-12-26_dragon_fire/audio/build_audio.py')
H0 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(H0)
X, Y, S, SR, env, db, grid = H0.X, H0.Y, H0.S, H0.SR, H0.env, H0.db, H0.grid
ENG = ROOT / 'engine/episodes/hero_100_ep1'
SC, CUES, TOTAL, *KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, k.K1, k.K2, k.K3, k.K4, k.K5, k.K6, k.K7, k.K8, k.K9, k.K10]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
OATH = [(0, 62, 1), (1, 69, 1.5), (2.5, 70, .5), (3, 69, 1), (4, 65, 1), (5, 67, 1), (6, 64, 2)]       # the promise in D minor
WARM = [(0, 62, 1), (1, 69, 1.5), (2.5, 71, .5), (3, 69, 1), (4, 66, 1), (5, 67, 1), (6, 64, 1), (7, 62, 2)]
DARK = [(0, 62, 1), (1, 55, 1.5), (2.5, 54, .5), (3, 55, 1), (4, 59, 1), (5, 57, 1), (6, 61, 2)]       # turned upside down


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=OATH, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=38): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low - 12, dur, 0.02, 0.4), t, 0.6 * g)
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                    # sixteenths in 3 + 3 + 2
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 8) % len(bars)]; p = (0, 12, third + 12, 0, 7, 12, 0, 7)[s]; ac = s in (0, 3, 6)
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(52 if s == 0 else 64, 0.45), t, 0.65 * g, 0, 0.2); A(S.bass(r - 12, e * 2.4, 620), t, 0.50 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 4: A(Sn, t, 0.42 * g, 0.05, 0.2)
            if drums and s % 2: A(Ht, t, 0.20 * g, 0.4)
    def march(t0, t1, p, g=0.7, root=38):                                                           # slow heavy steps of a stairway
        for i, t in grid(t0, t1, p): A(Y.taiko(44 if i % 2 == 0 else 50, 1.0), t, g * (1 if i % 2 == 0 else 0.65), 0, 0.35); i % 2 == 0 and A(S.bass(root - 12, p * 1.2, 320), t, 0.5 * g, 0, 0.05)
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1800, 0.05, 0.12)
    DM, GM, BB, AA, FF, EO, CC = [50, 57, 62, 65], [43, 55, 58, 62], [46, 53, 58, 62], [45, 57, 61, 64], [41, 53, 57, 60], [40, 55, 58, 61], [48, 55, 60, 64]
    D, G, A7, BM = [50, 57, 62, 66], [43, 55, 59, 62], [45, 55, 61, 64], [47, 54, 59, 62]
    ODD = [38, 50, 56, 62]                                                                          # D and G sharp: the colour of the crown
    # ---- 1. the castle
    m.at('s1'); hit(0, DM, 0.95, 1.2); A(Y.braam(2.0, 38), 0.02, 0.7, rv=0.35); run(0.5, K1['none'], 0.135, [(38, 3), (46, 4)], 0.75); pad(DM + [69], 0.3, K1['none'], 0.5, 2000, 0.4, 0.2, 9); tune(0.5, 0.35, low, 0.62)
    pad(EO, K1['none'], K1['who'] + 0.1, 0.5, 1000, 0.1, 0.3); A(Y.choir([62, 65, 69], 1.6, 'a', 0.3, 0.4), K1['none'], 0.42, rv=0.5); [A(Y.piano(n, 1.8, 0.5), t, 0.6, 0.1, 0.45) for n, t in ((69, 3.5), (65, 3.95), (62, 4.35))]
    A(Y.rise(0.95, 160, 5200), K1['ohm'] - 0.95, 0.36, rv=0.2); hit(K1['ohm'], DM, 1.0, 1.2); pad(DM + [69, 74], K1['ohm'], K1['len'], 0.55, 2500, 0.02, 0.3, 11)
    # ---- 2. the wall of lives
    m.at('s2'); w = K2; pad(BB, 0, 2.5, 0.40, 1300, 0.6); pad(FF, 2.4, w['out'], 0.40, 1300, 0.4); tune(0.15, 0.58, Y.box, 0.70, OATH, 12, 1.8); pad(GM, w['out'] - 0.1, w['mem'], 0.42, 900, 0.2, 0.3); [A(Y.glass([86 - 2 * i], 0.9, 0.02, 0.6, 0.5), w['out'] + 0.08 + 0.11 * i, 0.34, 0.5 * np.sin(1.9 * i), 0.5) for i in range(8)]; A(Y.piano(62, 2.2, 0.5), w['one'] + 0.4, 0.7, 0, 0.45)
    a, b = w['mem'], w['back']; harp([62, 66, 69, 74, 78, 81], a - 0.1, 0.05, 0.5); pad(D, a, (a + b) / 2, 0.50, 1800, 0.2, 0.3); pad(G, (a + b) / 2, b, 0.50, 1800, 0.3, 0.2); tune(a + 0.05, (b - a) / 9, Y.box, 0.8, WARM, 12, 1.8); tune(a + 0.05, (b - a) / 9, X.flute, 0.38, WARM, 12, 0.95)
    pad(DM, b, w['red'], 0.42, 1200, 0.2, 0.1); A(Y.braam(1.7, 38), w['red'], 0.72, rv=0.35); pad(ODD, w['red'], w['face'], 0.52, 1500, 0.2, 0.2, 7); [A(X.heart(), t, 0.55) for t in np.arange(w['red'] + 0.3, w['len'] - 0.4, 0.92)]; pad(EO + [67], w['face'], w['never'], 0.46, 1100, 0.3, 0.2); pad(GM, w['never'], w['len'] + 0.1, 0.46, 1100, 0.2, 0.4); tune(w['never'] - 0.2, 0.36, piano, 0.72, OATH[:5])
    # ---- 3. the sword
    m.at('s3'); w = K3; A(Y.rise(0.5, 300, 5200), 0.0, 0.3, rv=0.2); run(0.12, w['stop'] - 0.15, 0.118, [(38, 3), (43, 3), (46, 4)], 0.72); pad(DM + [69, 74], 0.2, w['stop'], 0.55, 2600, 0.5, 0.05, 12); hit(w['stop'], D, 0.75, 1.0); A(Y.choir([62, 66, 69, 74], 1.7, 'a', 0.1, 0.5), w['stop'], 0.48, rv=0.5); harp([74, 78, 81, 86, 90, 93], w['stop'], 0.06, 0.45)
    pad(BM, w['touch'], w['squeeze'], 0.40, 1300, 0.4, 0.2); tune(w['touch'] + 0.05, 0.30, Y.box, 0.62, WARM[:5], 12, 1.8); A(Y.choir([59, 62, 66], 1.2, 'a', 0.1, 0.5), w['squeeze'], 0.4, rv=0.5); pad(G, w['khim'], 9.0, 0.42, 1500, 0.3); pad(BM, 8.9, w['vow'], 0.42, 1500, 0.3); pad(D + [69], w['vow'] - 0.05, w['len'] + 0.1, 0.52, 2000, 0.2, 0.4); tune(w['khim'] + 0.15, 0.40, piano, 0.68, WARM); tune(w['vow'] + 0.1, 0.29, lambda n, d: Y.strings([n, n + 12], d, 3600, 0.05, 0.12), 0.42, WARM[:7])
    # ---- 4. ninety-nine
    m.at('s4'); w = K4; A(Y.drone(26, w['chill'], 0.6, 0.6), 0, 0.6); march(0.05, w['chill'], 0.62, 0.62); pad(DM, 0, w['odd'], 0.40, 1000, 0.6); pad(EO, w['odd'], w['count'], 0.44, 1100, 0.3); pad(DM, w['count'], w['chill'], 0.36, 1000, 0.3); tune(0.3, 0.42, lambda n, d: Y.pizz(n, 0.4, 0.75), 0.75, OATH); A(Y.choir([56, 62, 68], 1.6, 'a', 0.5, 0.6), w['odd'] + 0.7, 0.42, rv=0.5)
    [A(Y.pizz(74 + (i % 4) * (1 if i % 8 < 4 else -1), 0.12, 0.7), t, 0.42, 0.3 * (-1) ** i, 0.2) for i, t in grid(w['count'], w['last'] + 0.9, 0.206)]
    A(Y.glass([74, 75, 80], 1.9, 0.3, 0.7, 0.5), w['chill'], 0.62, rv=0.55); pad([50, 51, 56, 62], w['chill'], w['n99'], 0.56, 2200, 0.8, 0.05, 13); A(Y.rise(1.1, 140, 5200), w['n99'] - 1.1, 0.4, rv=0.2); hit(w['n99'], ODD, 1.0, 1.5); A(Y.braam(2.2, 38), w['n99'], 0.95, rv=0.35); A(Y.choir([62, 65, 68, 74], w['len'] - w['n99'], 'a', 0.05, 0.6), w['n99'], 0.65, rv=0.55); tune(w['n99'] + 0.9, 0.2, low, 0.55, DARK)
    # ---- 5. they are the heroes
    m.at('s5'); w = K5; pad(GM, 0, w['who'], 0.44, 900, 0.3); [A(Y.piano(n, 2.4, 0.5), t, 0.72, 0.1, 0.45) for n, t in ((70, 0.3), (69, 0.95), (65, 1.6), (62, 2.4))]; pad(BB, w['who'], w['think'], 0.46, 1100, 0.2); A(Y.choir([58, 62, 65], 2.0, 'a', 0.4, 0.5), w['who'], 0.42, rv=0.55); pad(EO, w['think'], w['crystal'], 0.42, 1000, 0.3); [A(X.heart(), t, 0.5) for t in np.arange(w['think'] + 0.2, w['go'], 0.85)]; pad(FF + [65], w['crystal'], w['go'], 0.50, 1700, 0.3, 0.05, 6); A(Y.rise(0.9, 180, 5000), w['go'] - 0.9, 0.36, rv=0.2)
    hit(w['go'], DM, 0.8, 0.6); run(w['go'], w['len'] - 0.02, 0.118, [(38, 3), (43, 3), (46, 4), (45, 4)], 0.95); pad(DM + [69, 74], w['go'], w['len'] + 0.1, 0.60, 2700, 0.3, 0.1, 13); tune(w['go'] + 0.05, 0.40, lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95), 0.58)
    # ---- 6. one hand
    m.at('s6'); w = K6; run(0, w['king'] - 0.05, 0.110, [(38, 3), (39, 4)], 1.0); pad(DM + [69, 74], 0, w['king'], 0.58, 2800, 0.1, 0.02, 14); hit(w['king'], ODD, 1.0, 1.0); A(Y.braam(1.8, 38), w['king'], 1.0, rv=0.35); pad(ODD, w['king'] + 0.1, w['swat'], 0.50, 1300, 0.2, 0.05, 8); hit(w['swat'], ODD, 0.9, 0.5); hit(w['wall'], ODD, 0.85, 0.7)
    A(Y.braam(2.0, 31), w['fire'], 1.0, rv=0.35); A(Y.choir([50, 56, 62, 65], w['last'] - w['fire'], 'a', 0.2, 0.3), w['fire'], 0.62, rv=0.5); march(w['fire'] + 0.1, w['last'], 0.44, 0.95); tune(w['fire'] + 0.1, 0.27, low, 0.66, DARK); pad([50, 51, 56, 62], w['eyes'], w['stop'], 0.60, 2600, 1.2, 0.02, 14); A(Y.rise(1.1, 140, 5600), w['stop'] - 1.1, 0.42, rv=0.2)
    A(Y.glass([74, 81], 1.4, 0.02, 0.8, 0.5), w['stop'], 0.6, rv=0.6); [A(X.heart(), t, 0.6) for t in (w['stop'] + 0.15, w['stop'] + 0.8)]; pad(BB, w['door'], w['say'] + 0.3, 0.46, 1500, 0.3, 0.3); harp([58, 62, 65, 70, 74, 77], w['door'] + 0.15, 0.09, 0.45); pad(GM, w['say'] + 0.2, w['len'] + 0.1, 0.44, 1200, 0.3, 0.3); tune(w['say'] + 0.05, 0.40, piano, 0.80, WARM)
    # ---- 7. the door
    m.at('s7'); w = K7; pad(DM, 0, w['walk'], 0.42, 1000, 0.4); [A(X.heart(), 0.05 + 1.0526 * i, 0.55) for i in range(4)]; tune(0.3, 0.42, Y.box, 0.6, OATH, 12, 1.8); pad(BB, w['walk'], 4.9, 0.46, 1700, 0.3); pad(FF, 4.8, w['leave'], 0.46, 1700, 0.3); tune(w['walk'] + 0.1, 0.34, X.flute, 0.55, WARM, 12, 0.95); pad(GM, w['leave'], w['look'], 0.46, 1100, 0.2); tune(w['leave'] + 0.1, 0.33, piano, 0.75, OATH[:5])
    pad(AA + [69], w['look'], w['dark'], 0.58, 2200, 0.8, 0.02, 9); [A(Y.taiko(46, 0.8), t, 0.35 + 0.09 * i, 0, 0.3) for i, t in enumerate(np.arange(w['shut'], w['dark'] - 0.1, 0.21))]; A(Y.rise(1.0, 160, 4600), w['dark'] - 1.0, 0.34, rv=0.2); hit(w['dark'], DM, 1.0, 1.4); pad(DM + [69], w['dark'], w['len'] + 0.1, 0.5, 2000, 0.05, 0.1, 10); tune(w['dark'] + 0.35, 0.17, lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95), 0.55, OATH[:5])
    # ---- 8. the mask
    m.at('s8'); w = K8; run(0, w['slash'], 0.110, [(38, 3)], 1.0); hit(w['slash'], DM, 1.0, 0.7); A(Y.crash(), w['slash'], 0.4); hit(w['fall'] + 0.55, DM, 0.7, 0.9); pad(DM, w['fall'], w['easy'], 0.40, 1000, 0.2); pad([50, 56, 62], w['easy'], w['mask'], 0.42, 900, 0.5, 0.2, 5); [A(Y.pizz(n, 0.4, 0.7), w['easy'] + 0.25 + 0.42 * i, 0.55, 0.2, 0.3) for i, n in enumerate((62, 69, 68, 62, 69))]
    pad([50, 51, 56, 62, 68], w['mask'], w['off'], 0.55, 2400, 0.6, 0.02, 13); hit(w['off'], ODD, 0.6, 0.5); A(Y.choir([56, 62, 68], w['face'] - w['off'], 'a', 0.5, 0.1), w['off'] + 0.1, 0.45, rv=0.55); [A(X.heart(), t, 0.65) for t in (6.5, 7.15)]; hit(w['face'], BB, 0.95, 1.6, 34); A(Y.choir([58, 62, 65, 70], w['len'] - w['face'] + 0.2, 'a', 0.05, 0.5), w['face'], 0.6, rv=0.55); pad(BB + [65, 70], w['face'], w['len'] + 0.2, 0.6, 2200, 0.05, 0.4); tune(w['face'] + 0.45, 0.30, Y.box, 0.85, WARM[:6], 12, 1.8)
    # ---- 9. go home
    m.at('s9'); w = K9; pad(GM, 0, w['say'], 0.42, 1200, 0.4); pad(D, w['say'], w['hand'], 0.44, 1300, 0.3); pad(BM, w['hand'], w['stone'], 0.46, 1300, 0.3); tune(0.2, 0.36, piano, 0.82, WARM); tune(w['say'] + 0.3, 0.42, piano, 0.72, WARM); tune(w['say'] + 0.3, 0.42, lambda n, d: Y.strings([n], d, 3200, 0.08, 0.15), 0.42, WARM); pad(GM + [67], w['stone'], w['town'], 0.60, 2200, 0.4, 0.2, 5); A(Y.choir([62, 67, 70], w['town'] - w['stone'], 'a', 0.4, 0.4), w['stone'], 0.55, rv=0.55); [A(Y.piano(n, 2.4, 0.55), w['stone'] + 0.3 + 0.5 * i, 0.75, 0, 0.45) for i, n in enumerate((70, 69, 62))]
    pad([50, 51, 57, 62], w['town'], w['boom'], 0.50, 2000, 0.9, 0.02, 12); [A(X.heart(), t, 0.65) for t in np.arange(w['town'] + 0.1, w['boom'] - 0.2, 0.5)]; hit(w['boom'], DM, 1.0, 1.0); pad(DM, w['boom'] + 0.1, w['len'] + 0.2, 0.46, 1100, 0.1, 0.4); A(Y.choir([57, 62, 65], w['len'] - w['boom'], 'a', 0.2, 0.5), w['boom'], 0.5, rv=0.55); [A(Y.piano(n, 2.2, 0.5), t, 0.7, 0.1, 0.45) for n, t in ((69, 11.4), (65, 11.95), (62, 12.5))]
    # ---- 10. the crown, and number ninety-nine
    m.at('s10'); w = K10; E = TOTAL - SC['s10']; A(Y.drone(26, w['law'], 0.5, 0.5), 0, 0.75); pad(ODD, 0, w['shadow'], 0.42, 1000, 0.8, 0.2, 5); tune(w['crown'], 0.34, low, 0.62, DARK); A(Y.glass([74, 80, 86], 1.9, 0.3, 0.7, 0.5), w['crown'], 0.5, rv=0.55); A(Y.braam(2.0, 38), w['horn'], 0.95, rv=0.35); pad(ODD + [68], w['shadow'], w['law'], 0.55, 1900, 0.6, 0.2, 11); march(w['law'], w['next'], 0.55, 0.85); pad(DM, w['law'], w['next'], 0.52, 1500, 0.3, 0.05, 6); A(Y.choir([50, 57, 62, 65], w['next'] - w['law'], 'a', 0.3, 0.2), w['law'], 0.5, rv=0.5)
    hit(w['next'], ODD, 1.0, 0.9); A(Y.braam(1.6, 31), w['next'], 0.9, rv=0.35); A(Y.drone(26, E - w['wait'], 0.4, 0.4), w['wait'], 0.6); [A(Y.bigtick(i % 2 == 0), t, 0.42, 0.1, 0.35) for i, t in grid(w['wait'] + 0.05, w['glint'], 0.5)]; pad(EO, w['wait'], w['hood'], 0.42, 1000, 0.3, 0.2, 5); tune(w['wait'] + 0.2, 0.32, Y.box, 0.68, OATH, 12, 1.8); pad([50, 51, 56, 62], w['hood'], w['glint'] + 0.4, 0.55, 2300, 1.0, 0.05, 13); A(Y.rise(1.2, 140, 5200), w['glint'] - 0.75, 0.38, rv=0.2)
    hit(w['glint'] + 0.45, ODD, 1.0, 1.6); A(Y.braam(2.2, 38), w['glint'] + 0.45, 0.95, rv=0.4); A(Y.choir([62, 65, 68, 74], E - w['glint'] - 0.6, 'a', 0.05, 0.5), w['glint'] + 0.45, 0.6, rv=0.55); tune(E - 2.1, 0.27, Y.box, 0.7, OATH[:4], 12, 2.0); A(Y.taiko(40, 0.9), E - 0.7, 0.9, rv=0.35)
    return m.out()


# ================================================================ sound effects
def thunder(dur=2.6, seed=1, near=1.0):
    """A crack that rolls away."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 420) * np.exp(-t * 1.7) * (0.55 + 0.45 * np.sin(2 * np.pi * (1.7 * t + 0.4 * np.sin(5 * t)))); c = S.highpass(r.standard_normal(n).astype(np.float32), 900) * np.exp(-t * 22); return (x / np.abs(x).max() + near * 0.5 * c / np.abs(c).max()).astype(np.float32) * np.minimum(1, (dur - t) / 0.3).astype(np.float32)


def clang(f=880, dur=1.5, seed=1, soft=0.0):
    """Steel on steel."""
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); x = sum(a * np.sin(2 * np.pi * f * k * (1 + 0.002 * r.standard_normal()) * t + r.uniform(0, 6)) * np.exp(-t * d) for k, a, d in ((1, 1, 3.0), (2.76, .7, 4.5), (5.40, .45, 7), (8.93, .28, 11), (1.51, .3, 3.5))); c = S.highpass(r.standard_normal(n).astype(np.float32), 2500) * np.exp(-t * 70); y = x / np.abs(x).max() + (1 - soft) * 0.8 * c / np.abs(c).max(); return (y * np.minimum(1, t / 0.001) / 1.5).astype(np.float32)


def grindstone(dur, seed=3):
    """Flesh turns to stone: dry crackling that climbs."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; g = np.zeros(n, np.float32); hits = np.sort(r.uniform(0, dur, int(dur * 70)))
    for h in hits: i = int(h * SR); L = min(n - i, int(0.03 * SR)); g[i:i + L] += (r.uniform(.3, 1) * r.standard_normal(L) * np.exp(-np.arange(L) / (0.004 * SR))).astype(np.float32)
    x = S.bandpass(g, 1500, 0.6) + 0.5 * S.lowpass(r.standard_normal(n).astype(np.float32), 240); return (x / np.abs(x).max() * np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.12)).astype(np.float32)


def flames(dur, seed=5):
    """The black fire: low, slow, breathing."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 330); x = x / np.abs(x).max() * (0.7 + 0.3 * np.sin(2 * np.pi * 2.3 * t + np.sin(3.1 * t))); c = S.bandpass(r.standard_normal(n).astype(np.float32) * (r.random(n) > 0.9994), 1900, 0.8); return (x + 0.6 * c / (np.abs(c).max() + 1e-6)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    heavy = lambda t, g, pan=0.0: (P(S.thud(0.45), t, g, pan, 0.35), P(Y.clunk(0.7, 0.4), t + 0.02, g - 9, pan, 0.35))
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    # 1
    b.at('s1'); w = K1; bed(Wi, 0, w['len'], -14, 0.05, 0.3); P(thunder(2.6, 1), 0.10, -3, -0.3, 0.3); P(thunder(1.8, 2, 0.6), 2.2, -9, 0.3, 0.3); P(thunder(1.6, 3, 0.5), 3.62, -9, -0.2, 0.35); steps(np.arange(0.35, w['none'], 0.62), -13); P(S.whoosh(0.7, 300, 1900), w['none'] - 0.35, -14, 0, 0.3); P(X.swish(0.4), w['who'] + 0.25, -11); P(clang(1250, 1.6, 4, 0.7), w['ohm'] - 0.05, -12, -0.2, 0.4); P(thunder(1.3, 5), w['ohm'], -5, 0.2, 0.3)
    # 2
    b.at('s2'); w = K2; bed(M, 0, w['mem'], -30); bed(Y.sparkle(2.0, 1500, 30, 3), 0, w['out'], -27, 0.4, 0.2); [P(X.slide_down(1500 - 60 * i, 500, 0.35), w['out'] + 0.1 + 0.085 * i, -19 + 0.4 * i, 0.7 * np.sin(2.3 * i), 0.4) for i in range(10)]; P(S.thud(0.5), w['one'], -10, 0, 0.35); hearts((w['one'] + 0.3, w['one'] + 1.05), -9)
    P(S.whoosh(0.5, 400, 2400), w['mem'] - 0.3, -15, 0, 0.35); [P(X.bird(k, 2 + k % 3), w['mem'] + t, -23, p, 0.4) for t, p, k in ((0.2, -.5, 1), (1.4, .5, 2))]; P(X.rustle(0.4, 3), w['mem'] + 0.8, -18); P(S.whoosh(0.4, 2200, 300), w['back'] - 0.2, -14, 0, 0.3)
    P(Y.suck(0.6, True), w['red'] - 0.4, -13, 0, 0.3); hearts(np.arange(w['red'] + 0.3, w['len'] - 0.3, 0.92), -7); [P(Y.ice(0.9, 5 + i), t, -9, p, 0.35) for i, (t, p) in enumerate(((w['crack'], 0), (w['crack'] + 0.55, .2), (w['crack'] + 1.1, -.2), (w['never'], 0)))]; P(X.cracks(0.6, 7), w['crack'] + 0.02, -13)
    # 3
    b.at('s3'); w = K3; P(S.whoosh(1.2, 300, 3200), 0.05, -8, 0.3, 0.25); P(S.whoosh(1.1, 3000, 500), 1.2, -9, -0.1, 0.25); P(clang(1500, 1.8, 2, 0.95), 0.2, -20, 0.2, 0.5); P(Y.murmur(2.6, 20, 9), 0.5, -21); P(clang(1700, 2.0, 3, 0.9), w['stop'], -13, -0.2, 0.5); P(Y.sparkle(1.6, 1700, 40, 5), w['stop'], -16, 0, 0.5); P(X.rustle(0.25, 5), w['touch'] - 0.1, -12); P(S.shimmer(1.6, 1500, 30, 4), w['warm'] - 0.2, -18, 0, 0.45); hearts((w['squeeze'], w['squeeze'] + 0.55), -6); P(X.rustle(0.3, 3), w['khim'] + 0.35, -15); P(X.swish(0.25), w['khim'] + 0.05, -17)
    # 4
    b.at('s4'); w = K4; bed(Wi, 0, w['len'], -17); steps(np.arange(0.1, w['last'], 0.58), -10, 0, 0.3); P(thunder(2.0, 7, 0.4), 1.0, -11, -0.4, 0.35); P(S.whoosh(0.6, 250, 1200), w['odd'] - 0.2, -15); [P(S.pop(600 + 25 * i, 900, 0.06), t, -19, 0.3 * (-1) ** i, 0.2) for i, t in grid(w['count'] + 0.1, w['last'], 0.37)]; P(thunder(1.8, 8, 0.3), 8.9, -12, 0.4, 0.35); P(X.swish(0.4), w['last'] + 0.4, -14); hearts((w['chill'] + 0.3, w['chill'] + 1.0), -6); P(S.whoosh(1.6, 200, 1700), w['reveal'], -10, 0, 0.3); P(S.impact(1.8, 1.0), w['n99'], -3, 0, 0.4); P(thunder(1.7, 9), w['n99'] + 0.8, -6, 0.2, 0.3)
    # 5
    b.at('s5'); w = K5; bed(Wi, 0, w['len'], -19); P(X.gulp(), 0.6, -17, 0, 0.5); P(X.rustle(0.3, 6), w['who'] - 0.1, -14); P(Y.clunk(1.8, 0.4), w['who'] + 0.55, -15, -0.2, 0.4); hearts(np.arange(w['think'] + 0.2, w['go'] - 0.2, 0.85), -8); P(clang(1300, 1.0, 5, 0.8), w['go'] - 0.35, -16, 0.2, 0.4); steps(np.arange(w['go'] + 0.05, w['len'], 0.23), -7, 0, 0.25); P(S.rumble_rise(1.6), w['len'] - 1.7, -9, 0, 0.3)
    # 6
    b.at('s6'); w = K6; bed(flames(4.0), 0, w['fire'], -23); steps(np.arange(0.02, w['slash'], 0.21), -7, 0, 0.35); P(S.whoosh(0.75, 300, 3200), w['slash'] - 0.05, -6, 0, 0.25); P(X.swish(0.3), w['king'] - 0.28, -7); P(clang(620, 1.8, 1), w['king'], 0, 0, 0.45); P(S.impact(1.4, 1.0), w['king'], -4, 0, 0.35); P(grindstone(1.5, 6), w['king'] + 0.15, -17); P(S.whoosh(0.5, 200, 2600), w['swat'] - 0.1, -4, -0.2, 0.2); P(S.thud(0.5), w['swat'], -3); P(S.impact(1.8, 1.1), w['wall'], 0, -0.4, 0.4); P(X.cracks(0.9, 4), w['wall'] + 0.03, -7, -0.4, 0.3); P(S.thud(0.4), w['wall'] + 0.7, -8, -0.4, 0.2); P(clang(980, 1.2, 8), w['wall'] + 0.45, -12, -0.2, 0.4)
    P(S.impact(2.0, 1.1), w['fire'], -3, 0, 0.35); P(S.whoosh(1.2, 120, 900), w['fire'], -5, 0, 0.25); bed(flames(5.0, 9), w['fire'], w['door'] + 0.9, -7, 0.2, 0.9); [heavy(t, -5, 0.2) for t in np.arange(w['fire'] + 0.35, w['eyes'] + 0.3, 0.42)]; hearts((w['eyes'] + 0.3, w['eyes'] + 0.95), -6); P(S.whoosh(0.75, 200, 3400), w['last'] + 0.1, -4, 0, 0.2); P(Y.suck(0.35, False), w['stop'] - 0.2, -9); [P(clang(1500, 0.25, 10 + i, 0.9), w['stop'] + 0.08 + 0.085 * i, -25, 0.2, 0.3) for i in range(9)]
    P(X.creak(1.3, 62, 4), w['door'] + 0.1, -5, 0, 0.45); P(S.rumble_rise(1.0), w['door'] + 0.1, -11, 0, 0.3); bed(Wi, w['door'] + 0.6, w['len'], -15, 0.6, 0.2)
    # 7
    b.at('s7'); w = K7; bed(Wi, 0, w['dark'], -16, 0.2, 0.05); hearts([0.05 + 1.0526 * i for i in range(4)], -7); steps(np.arange(w['walk'] + 0.2, w['leave'], 0.62), -11, 0, 0.35); steps(np.arange(w['look'] + 0.35, w['shut'] - 0.1, 0.5), -10, 0, 0.35); P(X.creak(1.1, 58, 9), w['shut'] + 0.15, -5, 0, 0.4); P(S.rumble_rise(1.0), w['dark'] - 1.0, -10, 0, 0.3); P(S.impact(2.2, 1.2), w['dark'], 1, 0, 0.45); P(Y.clunk(0.6, 0.7), w['dark'] + 0.05, -5, 0, 0.4); P(clang(1250, 1.2, 4, 0.6), w['dark'] + 0.75, -14, -0.2, 0.4); P(X.swish(0.3), w['dark'] + 0.45, -12)
    # 8
    b.at('s8'); w = K8; steps(np.arange(0.02, w['slash'] - 0.1, 0.19), -7, 0, 0.35); P(S.whoosh(0.45, 400, 4200), w['slash'] - 0.2, -4, 0, 0.2); P(clang(820, 1.6, 12), w['slash'] + 0.02, -2, 0, 0.4); P(S.impact(1.4, 1.0), w['slash'] + 0.03, -5, 0, 0.3); P(clang(700, 1.4, 14), w['fall'] + 0.05, -9, -0.4, 0.45); heavy(w['fall'] + 0.55, -2); P(S.impact(1.2, 0.8), w['fall'] + 0.55, -8, 0, 0.35); steps((w['easy'] + 0.2, w['easy'] + 0.75, w['easy'] + 1.4), -13, 0.2, 0.35); [P(Y.ice(0.7, 20 + i), w['mask'] + 0.02 + 0.17 * i, -6, 0.2 * (-1) ** i, 0.3) for i in range(4)]; P(Y.glass_break(1.2, 40, 6), w['off'], -6, 0, 0.35); P(S.impact(1.2, 0.8), w['off'], -8, 0, 0.3); [P(clang(f, 0.8, 30 + i), w['off'] + t, -14, p, 0.4) for i, (f, t, p) in enumerate(((760, 0.30, -.3), (980, 0.42, .4), (620, 0.62, .1)))]; hearts((w['who'], w['who'] + 0.65), -5); P(clang(980, 1.0, 40), w['who'] + 0.85, -15, 0.4, 0.4)
    # 9
    b.at('s9'); w = K9; P(X.rustle(0.4, 3), 0.3, -18); P(X.swish(0.5, 400, 1300), w['hand'] + 0.3, -15); P(Y.clunk(1.2, 0.4), w['hand'] + 1.2, -18, -0.2, 0.3); P(grindstone(1.85, 8), w['stone'] + 0.02, -6, 0, 0.3); P(S.shimmer(1.5, 1300, 26, 9), w['stone'] + 0.1, -18, 0, 0.45); P(S.thud(0.5), w['stone'] + 1.82, -4, 0, 0.35); P(X.cracks(0.4, 9), w['stone'] + 1.82, -11, 0, 0.3)
    hearts(np.arange(w['town'] + 0.1, w['boom'] - 0.2, 0.5), -6); [P(Y.ice(0.7, 40 + i), w['town'] + 0.3 + 0.42 * i, -10 + i, 0, 0.35) for i in range(4)]; P(Y.glass_break(2.0, 170, 11), w['boom'], 0, 0, 0.4); P(S.impact(1.8, 1.0), w['boom'], -3, 0, 0.35); [P(S.bell(2600 + 330 * i, 0.5), w['boom'] + 0.9 + 0.13 * i, -23, 0.6 * np.sin(2.1 * i), 0.4) for i in range(8)]; bed(Wi, w['boom'] + 0.3, w['len'], -18, 0.4, 0.3); P(X.rustle(0.25, 8), w['after'] + 0.5, -14)
    # 10
    b.at('s10'); w = K10; E = TOTAL - SC['s10']; P(S.shimmer(1.8, 900, 30, 3), w['crown'] - 0.2, -15, 0, 0.5); P(clang(1100, 2.0, 6, 0.95), w['crown'], -16, 0, 0.55); P(S.whoosh(1.0, 180, 900), w['crown'], -12, 0, 0.3); P(S.rumble_rise(1.1), w['horn'] - 0.1, -7, 0, 0.3); P(X.creak(1.0, 48, 6), w['horn'], -9, -0.3, 0.45); P(S.impact(1.6, 1.0), w['horn'] + 1.0, -7, 0, 0.4); hearts(np.arange(w['law'] + 0.1, w['next'] - 0.2, 0.7), -7); P(S.impact(2.0, 1.1), w['next'], -2, 0, 0.4); bed(flames(2.0, 3), w['next'], w['wait'], -9, 0.1, 0.05)
    P(thunder(1.6, 21), w['wait'] + 0.05, -6, 0.3, 0.3); P(S.whoosh(2.2, 250, 1500), w['wait'] + 0.2, -10, 0, 0.25); bed(Wi, w['wait'], E, -15, 0.1, 0.3); P(thunder(1.6, 22, 0.3), w['hood'] + 0.05, -10, -0.3, 0.35); hearts((w['hood'] + 0.4, w['hood'] + 1.05), -6); P(Y.suck(0.7, True), w['glint'] - 0.2, -10, 0, 0.35); P(S.impact(2.0, 1.1), w['glint'] + 0.45, -2, 0, 0.45); P(thunder(1.8, 23), w['glint'], -8, 0.2, 0.3); P(Y.roar(1.5, 52, 6), w['glint'] + 0.55, -14, 0, 0.5)
    return b.out()


def under(vo, depth=8.0):
    """Effects step back while the voice speaks (the mixer ducks only the music): up to `depth` dB, 40 ms in, 220 ms out, looking 60 ms ahead."""
    h = 480; x = np.pad(vo, (0, h - len(vo) % h)).reshape(-1, h); e = np.sqrt(np.mean(x ** 2, 1)); on = np.clip((20 * np.log10(e + 1e-6) + 46) / 14, 0, 1); on = np.maximum.reduce([np.roll(on, -k) for k in range(7)]); g = np.zeros(len(on)); a = 0.0
    for i, v in enumerate(on): a += (v - a) * (0.22 if v > a else 0.045); g[i] = a
    return (10 ** (-depth * np.interp(np.arange(N), np.arange(len(g)) * h + h / 2, g) / 20)).astype(np.float32)


def main():
    t0 = time.time(); vo = H0.narration(CUES); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx); mu, fx = jm.result(), js.result()
    fx = fx * under(vo)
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
