"""Rift king, episode 1: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-30_rift_king_ep1/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/rift_king_ep1/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
New music for this episode: the "swing" (mi do ti sol la fa-sharp mi), a tune that rocks. In E major on a music box it is the hill with father; in E minor on
low horns it is the king. It is the SAME tune on purpose: a hidden hint, nobody says it. The three finger snaps (father, Ohm, king) are also one and the same sound.
Helpers (Bus, narration, mend ...) come from the dragon episode, thunder() and under() from the hero 100 episode; no tune of another episode is used.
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
X, Y, S, SR, env, db, grid, thunder = H0.X, H0.Y, H0.S, H0.SR, H0.env, H0.db, H0.grid, H1.thunder
ENG = ROOT / 'engine/episodes/rift_king_ep1'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, [1,2,3,4,5,6,7,8,9,10].map((i) => k['K' + i])]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N
SHUT = 2.95                                                                                         # the rift closes (s10.js)
SWING = [(0, 64, 1), (1, 73, 1.5), (2.5, 71, .5), (3, 68, 1), (4, 69, 1), (5, 66, 1), (6, 64, 2)]    # with father, in E major
KING = [(0, 64, 1), (1, 72, 1.5), (2.5, 71, .5), (3, 67, 1), (4, 69, 1), (5, 66, 1), (6, 64, 2)]     # the same tune in E minor


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def aah(ch, t0, t1, g=0.5, a=0.3, r=0.4): A(Y.choir(ch, max(0.3, t1 - t0), 'a', a, r), t0, g, rv=0.55)
    def tune(t0, q, inst, g=0.9, notes=KING, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=40): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low - 12, dur, 0.02, 0.4), t, 0.6 * g)
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                    # twelve eighths: 3 + 3 + 3 + 3, a gallop
        for i, t in grid(t0, t1, e):
            s = i % 6; r, third = bars[(i // 12) % len(bars)]; p = (0, 12, 7, third + 12, 7, 12)[s]; ac = s in (0, 3)
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(50 if s == 0 else 62, 0.45), t, 0.65 * g, 0, 0.2); A(S.bass(r - 12, e * 2.6, 620), t, 0.50 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 3: A(Sn, t, 0.42 * g, 0.05, 0.2)
            if drums and s in (2, 5): A(Ht, t, 0.22 * g, 0.4)
    def march(t0, t1, p, g=0.7, root=40): [(A(Y.taiko(44 if i % 2 == 0 else 50, 1.0), t, g * (1 if i % 2 == 0 else 0.65), 0, 0.35), i % 2 == 0 and A(S.bass(root - 12, p * 1.2, 320), t, 0.5 * g, 0, 0.05)) for i, t in grid(t0, t1, p)]
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def beats(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def keys(ns, g=0.7, d=2.2): [A(Y.piano(n, d, 0.5), t, g, 0.1, 0.45) for n, t in ns]
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1700, 0.05, 0.12)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95)
    EM, CC, AM, B7, GG, DD = [40, 52, 55, 59, 64], [48, 55, 60, 64], [45, 52, 57, 60], [47, 54, 57, 63], [43, 55, 59, 62], [50, 57, 62, 66]
    EE, AA, BB, CM = [40, 52, 56, 59, 64], [45, 52, 57, 61], [47, 54, 59, 63], [49, 56, 61, 64]
    ODD = [40, 52, 58, 64]                                                                          # E and B flat: the colour of the rift
    # ---- 1. the torn sky
    m.at('s1'); w = K1; A(Y.taiko(42, 1.5), 0.04, 0.55, rv=0.35); pad(EE + [68], 0.02, w['tear'] - 0.25, 0.56, 2000, 0.25, 0.35); aah([56, 59, 64], 0.2, w['tear'] - 0.4, 0.34, 0.5, 0.5); harp([64, 68, 71, 76, 80, 83, 88], 0.30, 0.22, 0.55); A(Y.rise(0.6, 200, 5200), w['tear'] - 0.55, 0.32, rv=0.2); hit(w['tear'], ODD, 1.0, 1.4); A(Y.braam(2.2, 40), w['tear'], 0.85, rv=0.35); pad(EM, w['tear'], w['king'], 0.5, 1700, 0.1, 0.2, 9); hit(w['king'], EM, 0.9, 1.0); aah([52, 59, 64, 67], w['king'], w['army'] + 0.3, 0.52, 0.1); tune(w['king'] + 0.25, 0.20, low, 0.66)
    run(w['army'], w['len'] - 0.05, 0.125, [(40, 3), (48, 4)], 0.82); pad(EM + [67, 71], w['army'], w['len'] + 0.05, 0.55, 2500, 0.3, 0.15, 11)
    # ---- 2. the hill
    m.at('s2'); w = K2; pad(CM, -0.1, w['came'], 0.40, 1300, 0.3); keys([(68, .25), (66, .8)], 0.6); pad(ODD, w['came'], w['push'], 0.46, 1300, 0.2, 0.2, 7); A(Y.braam(1.5, 40), w['came'], 0.45, rv=0.4)
    a, b = w['push'], w['go']; harp([64, 68, 71, 76, 80, 83], a - 0.15, 0.05, 0.5); pad(EE, a, a + 1.6, 0.48, 1800, 0.2); pad(AA, a + 1.5, w['turn'], 0.46, 1800, 0.3); tune(a + 0.05, 0.36, Y.box, 0.8, SWING, 12, 1.8); tune(a + 0.05, 0.36, X.flute, 0.34, SWING, 12, 0.95); pad(CM, w['turn'], w['wait'] + 0.2, 0.46, 1500, 0.2); pad(BB, w['wait'] + 0.1, b, 0.46, 1500, 0.3, 0.2); tune(w['turn'] + 0.1, 0.40, piano, 0.72, SWING)
    pad(ODD + [70], b, w['snap'], 0.52, 2200, 0.5, 0.02, 12); A(Y.rise(0.7, 180, 5200), w['snap'] - 0.7, 0.34, rv=0.2); hit(w['snap'], EE, 0.85, 1.4); aah([52, 59, 64, 68], w['snap'], w['gone'] + 0.6, 0.5, 0.05); harp([88, 83, 80, 76, 71, 68, 64], w['snap'] + 0.1, 0.10, 0.4)
    pad(AA, w['gone'], w['saved'] + 0.2, 0.40, 1200, 0.3); pad(CM, w['saved'], w['never'], 0.42, 1100, 0.3); pad(AM, w['never'] - 0.1, w['now'] + 0.1, 0.44, 1000, 0.2); tune(w['saved'] + 0.1, 0.37, Y.box, 0.62, SWING, 12, 1.8); pad(EM, w['now'], w['where'], 0.46, 1200, 0.2); beats(w['now'] + 0.1, w['len'] - 0.3, 0.85, 0.55); pad(B7, w['where'], w['len'] + 0.1, 0.48, 1500, 0.3, 0.2, 5); keys([(71, w['where'] + 0.15), (67, w['where'] + 0.7), (66, w['where'] + 1.25)], 0.65)
    # ---- 3. the ten
    m.at('s3'); w = K3; pad(EM, 0, w['family'], 0.42, 1600, 0.1); pad(CC + [67], w['family'], w['form'], 0.50, 2000, 0.2, 0.05, 7); A(Y.rise(0.8, 180, 5200), w['form'] - 0.8, 0.36, rv=0.2); hit(w['form'], EE, 1.0, 0.8); harp([76, 80, 83, 88, 92, 95], w['form'], 0.05, 0.45); run(w['form'] + 0.3, w['king'], 0.108, [(40, 4), (45, 4)], 1.0); pad(EE + [68, 71], w['form'], w['king'], 0.58, 2700, 0.05, 0.05, 12); tune(w['form'] + 0.35, 0.24, brass, 0.60, SWING)
    hit(w['king'], ODD, 0.9, 1.0); A(Y.braam(1.8, 40), w['king'], 0.8, rv=0.35); pad(ODD, w['king'], w['raise'], 0.46, 1000, 0.1, 0.1, 6); pad([52, 53, 58, 64], w['raise'], w['chain'], 0.56, 2400, 0.6, 0.02, 13); hit(w['chain'], EM, 1.0, 0.7); hit(w['bind'], ODD, 1.0, 1.0); A(Y.braam(2.0, 35), w['bind'], 0.9, rv=0.35); pad(EM, w['bind'], w['order'], 0.48, 1100, 0.2, 0.1, 6); beats(w['stuck'], w['order'] - 0.2, 0.6, 0.6)
    march(w['order'], w['len'], 0.40, 0.85); tune(w['order'] + 0.05, 0.27, low, 0.70); aah([52, 58, 64], w['order'], w['len'] + 0.1, 0.52); A(Y.rise(1.0, 140, 5400), w['len'] - 0.95, 0.40, rv=0.2)
    # ---- 4. Ohm
    m.at('s4'); w = K4; hit(w['land'], EM, 1.05, 0.9); A(Y.braam(1.5, 40), w['land'], 0.75, rv=0.35); run(w['land'] + 0.35, w['hand'], 0.112, [(40, 3)], 0.9); pad([52, 58, 64, 70], w['hand'], w['snap'], 0.5, 2400, 0.3, 0.01, 14); hit(w['snap'], EE, 0.95, 1.1); A(Y.glass([76, 83], 1.6, 0.02, 0.8, 0.5), w['open'], 0.5, rv=0.5); pad(EE, w['open'], w['freeze'], 0.50, 2000, 0.1); aah([56, 59, 64, 71], w['open'], w['gone'], 0.5, 0.1); hit(w['gone'], EE, 0.8, 0.9); harp([64, 68, 71, 76, 80, 83, 88], w['gone'], 0.06, 0.45)
    pad(CM, w['gone'] + 0.3, w['breath'], 0.42, 1300, 0.2); pad(ODD, w['breath'], w['flood'], 0.52, 1700, 0.6, 0.02, 9); A(Y.rise(1.1, 140, 5000), w['flood'] - 1.1, 0.36, rv=0.2); hit(w['flood'], ODD, 0.95, 1.0); run(w['flood'] + 0.2, w['len'], 0.120, [(40, 3), (41, 4)], 0.95); pad(EM + [67], w['flood'], w['len'] + 0.05, 0.56, 2500, 0.1, 0.1, 12); tune(w['full'], 0.2, low, 0.62)
    # ---- 5. wait
    m.at('s5'); w = K5; [A(Y.bigtick(i % 2 == 0), t, 0.40 + 0.012 * i, 0.1, 0.3) for i, t in grid(0.1, w['decide'], 0.5)]; pad(EM, 0, w['wait'], 0.44, 1100, 0.3); A(S.bass(28, 1.6, 300), 0.1, 0.5); aah([52, 59, 64], w['all'], w['wait'], 0.40, 0.4); pad(CC, w['wait'], w['chain'], 0.44, 1200, 0.3); tune(w['wait'] + 0.1, 0.28, lambda n, d: Y.pizz(n, 0.4, 0.75), 0.72)
    pad(AM, w['chain'], w['minute'], 0.48, 1500, 0.2, 0.2, 5); keys([(76, w['chain'] + 0.1), (72, w['chain'] + 0.6), (69, w['chain'] + 1.1), (71, w['chain'] + 1.7)], 0.68); pad(B7, w['minute'], w['end'], 0.50, 1700, 0.3, 0.1, 7); beats(w['minute'], w['fist'], 0.62, 0.55); pad(CC, w['end'], w['fist'], 0.46, 1200, 0.2); pad([47, 54, 57, 63, 66], w['fist'], w['decide'], 0.54, 2100, 0.5, 0.02, 11); hit(w['decide'], EM, 0.95, 1.3); pad(EM + [67], w['decide'], w['len'] + 0.05, 0.5, 1900, 0.1, 0.1, 8)
    # ---- 6. ten thousand
    m.at('s6'); w = K6; hit(w['n5'], EM, 0.75, 0.6); hit(w['n8'], ODD, 0.85, 0.6); march(0.1, w['last'], 0.42, 0.85); pad(EM, 0, w['lights'], 0.52, 1700, 0.1, 0.1, 9); pad(AM + [64], w['lights'], w['last'], 0.52, 1500, 0.3, 0.1, 6); [A(X.harp(n, 1.6), w['lights'] + 0.22 * i, 0.55, 0.5 * (-1) ** i, 0.5) for i, n in enumerate((88, 84, 83, 81, 79, 76, 72, 71, 69))]; aah([57, 64, 69], w['lights'], w['last'], 0.42)
    pad([52, 57, 64, 71], w['last'], w['step'], 0.44, 1200, 0.1, 0.1); keys([(76, w['last'] + 0.1), (71, w['last'] + 0.5)], 0.7); beats(w['last'], w['foot'] - 0.3, 0.55, 0.62); hit(w['foot'], ODD, 1.0, 1.2); A(Y.braam(1.7, 40), w['foot'], 0.95, rv=0.35)
    pad([52, 58, 64, 70, 76], w['hand'], w['snap'] - 0.02, 0.60, 2800, 1.4, 0.01, 14); run(w['hand'], w['close'], 0.100, [(40, 3)], 0.8, False); A(Y.rise(1.5, 120, 6000), w['snap'] - 1.52, 0.44, rv=0.15); [A(Y.taiko(48, 0.5), t, 0.4 + 0.06 * i, 0, 0.25) for i, t in enumerate(np.arange(w['close'], w['snap'] - 0.15, 0.12))]
    hit(w['snap'], EE, 1.1, 0.5); A(Y.glass([76, 83, 88], 2.4, 0.05, 1.2, 0.5), w['snap'] + 0.4, 0.45, rv=0.6)
    # ---- 7. ZERO DOMAIN
    m.at('s7'); w = K7; A(Y.glass([64, 71, 76], 2.4, 0.5, 0.8, 0.5), 0.0, 0.55, rv=0.6); keys([(88, w['hush'] + 0.3), (83, w['hush'] + 1.0)], 0.42); pad([52, 59, 64, 68, 71], w['ring'], w['sky'], 0.56, 2300, 0.9, 0.3); aah([52, 59, 64, 68, 71], w['ring'], w['sky'] + 0.3, 0.66, 0.8); harp([64, 68, 71, 76, 80, 83, 88, 92], w['ring'], 0.11, 0.5); hit(w['wide'], EE, 0.85, 1.6); tune(w['wide'] + 0.1, 0.33, brass, 0.56, SWING); hit(w['sky'], AA, 0.9, 1.2, 45); aah([57, 61, 64, 69, 73], w['sky'], w['freeze'], 0.62, 0.1)
    A(Y.freeze(2.4), w['freeze'], 0.55, rv=0.4); A(Y.glass([76, 77, 83], 2.6, 0.2, 0.9, 0.5), w['freeze'], 0.5, rv=0.6); pad(CM, w['still'], w['rule'], 0.42, 1100, 0.4); pad(EM, w['rule'], w['one'], 0.48, 1200, 0.3); tune(w['rule'] + 0.05, 0.31, piano, 0.75); march(w['rule'], w['vanish'], 0.62, 0.55); pad([47, 54, 57, 63, 66, 71], w['one'], w['burst'] - 0.03, 0.60, 2600, 1.6, 0.01, 13); A(Y.rise(1.2, 140, 6000), w['burst'] - 1.2, 0.42, rv=0.2)
    hit(w['burst'], EE, 1.1, 2.0); A(Y.crash(), w['burst'], 0.45, rv=0.3); aah([56, 59, 64, 68, 71, 76], w['burst'], w['snow'] + 0.4, 0.7, 0.03, 0.7); pad(EE + [68, 71], w['burst'], w['snow'] + 0.2, 0.58, 2700, 0.03, 0.4); pad(AA, w['snow'], w['snow'] + 1.5, 0.46, 1800, 0.3); pad(BB, w['snow'] + 1.4, w['len'] + 0.1, 0.46, 1800, 0.3); tune(w['snow'] - 0.4, 0.36, Y.box, 0.82, SWING, 12, 1.8); harp([95, 92, 88, 83, 80, 76, 71], w['snow'], 0.16, 0.36)
    # ---- 8. he walks around it
    m.at('s8'); w = K8; pad(EE + [68], 0, w['smile'], 0.52, 2300, 0.05, 0.2); [A(Y.pizz(n, 0.4, 0.8), 0.1 + 0.18 * i, 0.55, 0.2 * (-1) ** i, 0.25) for i, n in enumerate((64, 68, 71, 76, 71, 68, 69, 73, 76))]; pad(CM, w['smile'], w['who'], 0.42, 1200, 0.2); pad(ODD, w['who'], w['king'], 0.46, 1200, 0.6, 0.1, 6); beats(w['who'] + 0.1, w['king'] - 0.2, 0.75, 0.6)
    hit(w['king'], ODD, 1.0, 1.2); A(Y.braam(2.0, 40), w['king'], 0.85, rv=0.35); march(w['king'] + 0.3, w['swing'] - 0.2, 0.62, 0.85); pad(EM, w['king'] + 0.8, w['thru'], 0.48, 1200, 0.3); tune(w['drag'], 0.40, low, 0.68); pad(CC, w['thru'], w['flat'], 0.48, 1300, 0.3); tune(w['thru'] + 0.9, 0.35, low, 0.62, KING[:6]); [hit(w['flat'] + 0.35 + 0.4 * i, EM, 0.55, 0.3) for i in range(4)]
    A(Y.glass([76, 83], 2.6, 0.4, 0.8, 0.5), w['swing'], 0.42, rv=0.6); tune(w['swing'] + 0.2, 0.52, Y.box, 0.88, SWING, 12, 2.0); pad([52, 59, 64], w['around'], w['len'] + 0.1, 0.36, 900, 0.8, 0.3)
    # ---- 9. two people in the world
    m.at('s9'); w = K9; run(0, w['open'] + 0.3, 0.105, [(40, 3)], 1.0); hit(w['wall'], EE, 1.0, 0.9); pad(EE, w['wall'], w['but'], 0.54, 2300, 0.05, 0.1, 9); pad(ODD, w['but'], w['snap'], 0.50, 1500, 0.4, 0.01, 10); hit(w['snap'], ODD, 1.05, 0.7); pad([52, 58, 64, 70, 76], w['crack'], w['shatter'], 0.58, 2700, 0.5, 0.01, 14); hit(w['shatter'], EM, 1.1, 1.1); A(Y.crash(), w['shatter'], 0.4, rv=0.3)
    A(Y.glass([83, 84], 2.6, 0.1, 1.0, 0.5), w['numb'] - 0.2, 0.5, rv=0.6); pad(EM, w['numb'], w['pose'], 0.38, 800, 0.4); beats(w['numb'], w['ohm'] - 0.2, 0.9, 0.62); pad(CC, w['pose'], w['two'] + 0.6, 0.44, 1100, 0.3); pad(AM, w['two'] + 0.5, w['ohm'], 0.46, 1200, 0.3); keys([(64, w['pose'] + 0.1), (72, w['pose'] + 0.5), (71, w['pose'] + 1.1), (67, w['two'] + 0.4), (69, w['two'] + 1.0)], 0.7); pad(B7 + [66], w['ohm'], w['and'], 0.50, 1800, 0.4, 0.1, 6)
    harp([64, 68, 71, 76, 80, 83], w['and'] + 0.35, 0.06, 0.45); pad([52, 56, 59, 64], w['dad'] - 0.1, w['len'] + 0.2, 0.50, 1700, 0.2, 0.3); aah([56, 59, 64], w['dad'], w['len'] + 0.1, 0.46, 0.2); tune(w['dad'] + 0.05, 0.30, Y.box, 0.9, SWING[:6], 12, 1.9)
    # ---- 10. the swing, and one question
    m.at('s10'); w = K10; E = TOTAL - SC['s10']; pad(ODD + [67], 0, SHUT, 0.52, 1900, 0.3, 0.05, 11); tune(0.35, 0.34, low, 0.62); A(Y.rise(1.0, 160, 5000), SHUT - 1.0, 0.36, rv=0.2); hit(SHUT, EM, 0.95, 0.8); A(Y.glass([76, 83], 2.0, 0.2, 0.9, 0.5), SHUT + 0.2, 0.35, rv=0.6)
    tune(w['swing'] + 0.1, 0.40, Y.box, 0.85, SWING, 12, 2.0); pad([49, 56, 61], w['swing'], w['vow'], 0.34, 900, 0.6, 0.2); hit(w['vow'], EM, 0.8, 0.9); pad(CC + [67], w['vow'], w['bring'], 0.50, 1900, 0.1, 0.1); pad(DD + [69], w['bring'], w['ask'], 0.54, 2300, 0.1, 0.2, 9); tune(w['vow'] + 0.05, 0.29, brass, 0.58)
    pad(AM, w['ask'], w['king'], 0.42, 1000, 0.3); keys([(76, w['ask'] + 0.1), (72, w['ask'] + 0.7), (69, w['ask'] + 1.3)], 0.65); beats(w['ask'] + 0.2, E - 1.4, 0.95, 0.5); pad(ODD, w['king'], w['end'], 0.50, 1600, 0.8, 0.1, 8); tune(w['king'] + 0.1, 0.42, low, 0.60); tune(w['king'] + 0.1, 0.42, Y.box, 0.42, KING, 12, 1.8); pad([52, 58, 64, 70], w['know'], w['end'] + 0.2, 0.44, 2200, 1.2, 0.05, 12)
    hit(w['end'], ODD, 0.95, 1.2); A(Y.braam(1.4, 40), w['end'], 0.8, rv=0.4); A(Y.box(88, 1.2, 0.7), E - 0.75, 0.6, 0.1, 0.5)
    return m.out()


# ================================================================ sound effects
def finger_snap():
    """The one snap of the story: father, Ohm and the king all sound like this."""
    x = np.zeros(int(0.5 * SR), np.float32); S.place(x, Y.snap(), 0.0, 1.0); S.place(x, S.bandpass(S.noise(0.12), 1700, 3) * S.env_exp(int(0.12 * SR), 0.014), 0.001, 0.9); S.place(x, S.sine(S.glide(300, 90, 0.2), 0.2) * S.env_exp(int(0.2 * SR), 0.05), 0.0, 0.8); return S.norm(x, 0.95)


def chain(dur, seed=1, dense=34):
    """Heavy links that run over each other."""
    n = int(dur * SR); r = np.random.default_rng(seed); y = np.zeros(n + SR, np.float32)
    for h in np.sort(r.uniform(0, dur, int(dur * dense))):
        L = int(0.22 * SR); t = np.arange(L) / SR; f = r.uniform(900, 2100); c = sum(a * np.sin(2 * np.pi * f * k * t + k) * np.exp(-t * d) for k, a, d in ((1, 1, 26), (1.52, .7, 34), (2.71, .5, 48), (4.1, .3, 70))); S.place(y, (c + 0.5 * r.standard_normal(L) * np.exp(-t * 300)).astype(np.float32), h, r.uniform(0.25, 1))
    x = y[:n] + 0.8 * S.lowpass(y, 500)[:n]; return (x / np.abs(x).max() * env(n, 0.02, min(0.15, dur / 3))).astype(np.float32)


def horde(dur, seed=1, size=1.0):
    """Thousands of demons: a low rumble of feet and rough throats far and near."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; y = S.lowpass(r.standard_normal(n).astype(np.float32), 170) * 5 * (0.75 + 0.25 * np.sin(2 * np.pi * 2.4 * t))
    for h in r.uniform(0, dur, int(dur * 15 * size)): S.place(y, Y.step(0.7), h, r.uniform(0.15, 0.5))
    for h in np.arange(0, dur, 0.55): S.place(y, Y.roar(0.9, r.uniform(44, 78), int(r.integers(1, 99))), h + r.uniform(0, 0.4), r.uniform(0.15, 0.45))
    x = S.lowpass(y, 2600); return (x / np.abs(x).max() * env(n, 0.15, 0.25)).astype(np.float32)


def dome(dur=2.0):
    """The circle opens: a soft deep push, then a ringing hum that hangs."""
    n = int(dur * SR); t = np.arange(n) / SR; x = 0.8 * np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t / 0.25) + 58) / SR) * np.exp(-t / 0.5) + 0.25 * (np.sin(2 * np.pi * 392 * t) + np.sin(2 * np.pi * 587.5 * t + 1) + 0.6 * np.sin(2 * np.pi * 784 * t)) * (1 - np.exp(-t / 0.08)) * np.exp(-t / 0.7) * (1 + 0.3 * np.sin(2 * np.pi * 7 * t)); w = S.whoosh(min(dur, 0.8), 250, 4200); x[:len(w)] += 0.6 * w; return (x / np.abs(x).max() * env(n, 0.003, 0.2)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]; FS = finger_snap()
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    heavy = lambda t, g, pan=0.0: (P(S.thud(0.45), t, g, pan, 0.35), P(Y.clunk(0.6, 0.4), t + 0.02, g - 9, pan, 0.35))
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def snap(t, g=0.0, pan=0.0): P(FS, t, g, pan, 0.55)
    def swing(t0, t1, g, p=1.94, pan=0.0): [P(X.creak(0.8, 330 - 50 * (i % 2), 7 + i), t, g - (2 if i % 2 else 0), pan, 0.3) for i, t in enumerate(np.arange(t0, t1, p))]
    # 1
    b.at('s1'); w = K1; bed(Wi, 0, w['len'], -15, 0.05, 0.3); bed(M, 0, w['tear'], -26, 0.02, 0.1); P(thunder(2.4, 1), w['tear'] - 0.05, 0, 0, 0.35); P(X.tear(1.5, 1.2), w['tear'], -4, 0, 0.35); [P(X.bird(k, 2 + k), t, -17, p, 0.4) for t, p, k in ((0.35, -.5, 1), (1.25, .5, 2))]; P(S.whoosh(2.2, 900, 260), 0.1, -20, 0, 0.3); P(S.rumble_rise(1.0), w['tear'] - 1.0, -10); P(S.whoosh(0.8, 160, 900), w['king'] - 0.05, -8, 0, 0.35); P(S.impact(1.2, 0.8), w['king'] + 0.05, -5, 0, 0.35); P(Y.roar(1.4, 40, 3), w['king'] + 0.3, -9, 0, 0.45); P(horde(3.4, 2), w['army'], -5, 0, 0.25); steps(np.arange(w['run'], w['face'], 0.17), -9, -0.2); P(Y.murmur(1.6, 20, 9), w['run'], -14); P(thunder(1.6, 5, 0.5), w['face'] + 0.1, -9, 0.3, 0.3)
    # 2
    b.at('s2'); w = K2; P(S.whoosh(0.5, 2200, 300), -0.15, -13, 0, 0.35); P(thunder(1.7, 6, 0.4), w['came'], -10, 0, 0.4); P(S.whoosh(0.5, 400, 2400), w['push'] - 0.35, -16, 0, 0.35); [P(X.bird(k, 2 + k % 3), w['push'] + t, -22, p, 0.4) for t, p, k in ((0.3, -.5, 1), (1.7, .5, 2), (3.4, -.3, 3))]; swing(w['push'] + 0.1, w['turn'] + 0.4, -13, 0.97); P(X.rustle(0.4, 3), w['turn'], -17); P(X.rustle(0.3, 5), w['wait'], -19); bed(Wi, w['wait'] + 1.0, w['now'], -18, 0.8, 0.3); P(horde(1.4, 3, 0.5), w['go'] - 0.4, -15, 0, 0.4)
    snap(w['snap'], -1); P(dome(1.8), w['snap'] + 0.05, -7, 0, 0.4); P(Y.suck(0.9, True), w['gone'] - 0.75, -9, 0, 0.35); P(S.pop(700, 160, 0.14), w['gone'] + 0.05, -10, 0, 0.5); swing(w['alone'], w['now'] - 0.3, -13, 0.97); P(S.whoosh(0.4, 400, 2400), w['now'] - 0.2, -13, 0, 0.3); P(thunder(1.6, 8, 0.4), w['now'], -9, 0.2, 0.35); bed(Wi, w['now'], w['len'], -15, 0.1, 0.2); P(X.rope(0.24, 8), w['where'] + 0.3, -14); hearts((w['where'] + 0.5, w['where'] + 1.25), -9)
    # 3
    b.at('s3'); w = K3; steps(np.arange(0.05, w['family'] + 0.9, 0.2), -9, 0.1); P(S.rumble_rise(1.0), w['form'] - 1.0, -9); [P(S.shimmer(0.9, 1100 + 150 * i, 24, 10 + i), w['form'] - 0.35 + 0.06 * i, -16, 0.7 * np.sin(2.1 * i), 0.4) for i in range(10)]; P(S.impact(1.4, 1.0), w['form'], -3, 0, 0.35); [P(S.whoosh(0.55, 350, 3600), w['dash'] + 0.09 * i, -10, 0.7 * (-1) ** i, 0.25) for i in range(5)]; P(S.whoosh(0.8, 160, 900), w['king'] - 0.05, -8, 0, 0.35); P(S.impact(1.1, 0.8), w['king'] + 0.03, -6, 0, 0.35); P(dome(1.8), w['raise'] + 0.1, -9, 0, 0.4); P(Y.roar(1.1, 42, 5), w['king'] + 0.1, -9, 0, 0.45); P(S.whoosh(0.7, 200, 900), w['raise'], -11)
    P(chain(1.1, 3, 60), w['chain'] - 0.1, -4, 0, 0.25); P(S.whoosh(0.7, 200, 3400), w['chain'] - 0.05, -5); P(chain(0.8, 5, 90), w['bind'] - 0.2, -2, 0, 0.3); P(S.impact(1.5, 1.0), w['bind'], -2, 0, 0.35); [P(H1.clang(500 + 90 * i, 0.7, 20 + i, 0.3), w['bind'] + 0.05 + 0.05 * i, -13, 0.6 * (-1) ** i, 0.35) for i in range(6)]; P(chain(1.1, 7, 26), w['stuck'], -9, 0, 0.3); P(Y.roar(1.2, 36, 9), w['order'] + 0.1, -7, 0, 0.45); P(horde(w['len'] - w['order'], 5, 1.3), w['order'] + 0.3, -5, 0, 0.25)
    # 4
    b.at('s4'); w = K4; P(S.whoosh(0.7, 3000, 300), w['land'] - 0.68, -6, 0, 0.2); P(S.impact(1.8, 1.1), w['land'], 0, 0, 0.35); P(X.cracks(0.8, 5), w['land'] + 0.03, -7, 0, 0.25); bed(horde(3.0, 7), 0.1, w['snap'], -11, 0.05, 0.03); snap(w['snap'], 1); P(dome(2.0), w['snap'] + 0.35, -2, 0, 0.4); P(S.impact(1.2, 0.8), w['open'] - 0.24, -7, 0, 0.35); P(Y.freeze(1.6), w['freeze'], -9, 0, 0.35); P(S.shimmer(1.5, 1500, 70, 4), w['gone'] - 0.05, -9, 0, 0.45); P(Y.glass_break(1.2, 60, 5), w['gone'], -14, 0, 0.4); P(S.whoosh(0.5, 400, 200), w['breath'] + 0.1, -13)
    P(S.rumble_rise(1.3), w['flood'] - 1.3, -6, 0, 0.3); P(thunder(1.6, 14), w['flood'], -5, 0, 0.3); P(horde(w['len'] - w['flood'] + 0.1, 9, 1.4), w['flood'], -3, 0, 0.25)
    # 5
    b.at('s5'); w = K5; bed(horde(4.0, 11, 0.8), 0, w['chain'], -13, 0.1, 0.4); bed(horde(4.0, 12, 0.6), w['chain'], w['len'], -18, 0.3, 0.2); P(dome(1.4), 0.05, -12, 0, 0.4); [P(S.thud(0.4), t, -11, p, 0.3) for t, p in ((w['wait'] + 0.2, -.3), (w['wait'] + 0.85, .3), (w['wait'] + 1.5, 0))]; P(chain(1.5, 13, 24), w['chain'], -8, -0.2, 0.3); P(Y.suck(1.6, True), w['chain'] + 0.2, -11, 0, 0.35); [P(S.shimmer(0.7, 900, 16, 40 + i), w['chain'] + 0.6 + 0.5 * i, -18, 0.4 * (-1) ** i, 0.4) for i in range(3)]; P(chain(1.0, 15, 20), w['minute'], -12, 0.2, 0.3); hearts(np.arange(w['minute'], w['fist'], 0.62), -8); P(X.rope(0.3, 4), w['fist'], -7); P(X.rustle(0.35, 9), w['fist'] - 0.05, -11); P(S.impact(1.3, 0.8), w['decide'], -8, 0, 0.35)
    # 6
    b.at('s6'); w = K6; bed(horde(5.0, 17, 1.5), 0, w['last'], -5, 0.05, 0.5); heavy(w['n5'], -3); heavy(w['n8'], -2); [P(Y.lamp_off(), w['lights'] + 0.22 * i, -9 + 0.3 * i, 0.6 * (-1) ** i, 0.4) for i in range(9)]; P(chain(1.0, 19, 22), w['last'] + 0.1, -12, 0, 0.3); hearts((w['last'] + 0.1, w['last'] + 0.65), -6); bed(Wi, w['step'], w['hand'], -13, 0.2, 0.3); P(S.whoosh(0.8, 200, 700), w['foot'] - 0.8, -13); P(S.impact(2.0, 1.2), w['foot'], 1, 0, 0.4); P(X.cracks(0.5, 8), w['foot'] + 0.03, -10, 0, 0.3); P(Y.ding() if hasattr(Y, 'ding') else S.bell(1568, 1.0), w['foot'] + 0.08, -15, 0, 0.4); bed(horde(3.0, 21, 1.2), w['hand'] - 0.2, w['snap'] - 0.12, -11, 0.3, 0.05); P(X.rustle(0.3, 11), w['up'], -13); hearts((w['close'], w['close'] + 0.5), -4); snap(w['snap'], 3); P(S.impact(1.8, 1.2), w['snap'] + 0.03, -4, 0, 0.5)
    # 7
    b.at('s7'); w = K7; P(S.whoosh(1.6, 300, 1500), w['ring'] - 0.5, -10, 0, 0.4); P(dome(3.0), w['ring'], 0, 0, 0.5); P(S.shimmer(2.2, 1300, 70, 7), w['ring'] + 0.2, -13, 0, 0.5); P(S.impact(1.8, 1.0), w['wide'], -5, 0, 0.4); P(dome(2.4), w['wide'] + 0.05, -6, 0, 0.5); P(S.whoosh(1.4, 250, 3800), w['sky'] - 0.4, -6, 0, 0.35); bed(horde(3.0, 23, 1.0), w['wide'], w['freeze'], -13, 0.3, 0.02); P(Y.freeze(2.6), w['freeze'], -3, 0, 0.4); [P(Y.ice(0.8, 30 + i), w['freeze'] + 0.15 * i, -13, 0.6 * (-1) ** i, 0.4) for i in range(5)]; hearts(np.arange(w['still'], w['one'], 0.95), -10); steps(np.arange(w['rule'], w['one'] - 0.3, 0.62), -12, 0, 0.45)
    P(Y.suck(1.0, True), w['burst'] - 1.0, -7, 0, 0.35); P(S.impact(2.2, 1.2), w['burst'], 1, 0, 0.45); P(Y.glass_break(2.0, 200, 12), w['burst'] + 0.02, -8, 0, 0.45); [P(S.shimmer(2.0, 1200 + 260 * i, 80, 50 + i), w['burst'] + 0.12 * i, -10, 0.6 * (-1) ** i, 0.5) for i in range(4)]; P(Y.sparkle(2.6, 1700, 70, 5), w['snow'], -17, 0, 0.5); bed(Wi, w['snow'], w['len'], -19, 0.5, 0.3)
    # 8
    b.at('s8'); w = K8; P(Y.cheer(3.0, 30), 0, -5, 0, 0.25); bed(M, w['smile'], w['king'], -27, 0.2, 0.5); hearts((w['who'] + 0.1, w['who'] + 0.85, w['who'] + 1.6), -7); P(S.impact(1.2, 0.8), w['king'] + 0.03, -5, 0, 0.35); [P(S.whoosh(1.2, 110, 520), t, -10, 0.25 * (-1) ** i, 0.35) for i, t in enumerate(np.arange(w['king'] + 0.4, w['swing'], 1.24))]; P(Y.roar(1.2, 38, 13), w['king'] + 0.1, -10, 0, 0.45); [P(chain(1.0, 60 + i, 30), t, -8, 0.2 * (-1) ** i, 0.25) for i, t in enumerate(np.arange(w['drag'], w['swing'] - 0.4, 1.24))]; P(Y.sparkle(1.8, 1700, 40, 9), w['thru'], -20, 0, 0.5)
    [(P(S.impact(1.1, 0.9), w['flat'] + 0.42 + 0.38 * i, -3 - i % 2, 0.5 * (-1) ** i, 0.3), P(X.tear(0.8, 0.8, 70 + i), w['flat'] + 0.42 + 0.38 * i, -8, 0.5 * (-1) ** i, 0.25)) for i in range(4)]; P(H1.clang(420, 0.9, 71, 0.2), w['crush'] + 0.75, -10, 0.4, 0.3); bed(Wi, w['swing'], w['len'], -14, 0.4, 0.3); swing(w['swing'] + 0.25, w['len'], -10, 0.97); [P(S.whoosh(1.5, 100, 420), t, -14, 0.3, 0.35) for t in np.arange(w['around'] + 0.1, w['len'] - 1.0, 1.5)]; P(chain(1.6, 77, 14), w['around'] + 0.2, -16, 0.3, 0.35)
    # 9
    b.at('s9'); w = K9; steps(np.arange(0.02, 0.7, 0.16), -6); P(S.whoosh(0.6, 400, 2800), 0.68, -7); P(S.impact(1.4, 0.9), 1.30, -4, 0, 0.35); snap(1.36, -4); P(dome(1.8), w['wall'], -3, 0, 0.4); bed(dome(1.2), w['wall'] + 0.8, w['snap'], -20, 0.3, 0.05); P(S.whoosh(0.5, 200, 900), w['but'] + 0.05, -13); snap(w['snap'], 2); P(S.impact(1.6, 1.0), w['snap'] + 0.03, -7, 0, 0.5); [P(Y.ice(0.7, 80 + i), w['crack'] + 0.11 * i, -4 - i % 2, 0.4 * (-1) ** i, 0.3) for i in range(6)]; P(X.cracks(0.7, 6), w['crack'], -7); P(Y.glass_break(2.2, 220, 14), w['shatter'], 1, 0, 0.4); P(S.impact(1.8, 1.1), w['shatter'], -2, 0, 0.35); [P(S.bell(2600 + 310 * i, 0.5), w['shatter'] + 0.7 + 0.14 * i, -22, 0.6 * np.sin(2.1 * i), 0.4) for i in range(9)]
    hearts(np.arange(w['numb'], w['ohm'] - 0.2, 0.9), -5); bed(Wi, w['numb'], w['and'], -20, 0.4, 0.2); snap(w['pose'] + 0.18, -10); snap(w['ohm'] + 0.10, -6); P(S.whoosh(0.5, 400, 2400), w['and'] - 0.25, -14, 0, 0.35); snap(w['dad'] + 0.05, -5); P(dome(1.8), w['dad'] + 0.1, -13, 0, 0.5); P(X.bird(2, 3), w['dad'] + 0.7, -24, 0.4, 0.4)
    # 10
    b.at('s10'); w = K10; E = TOTAL - SC['s10']; steps(np.arange(0.05, 1.95, 0.17), -9); P(S.rumble_rise(1.6), SHUT - 1.7, -6, 0, 0.3); P(Y.suck(1.5, True), SHUT - 1.55, -7, 0, 0.35); P(chain(1.8, 91, 40), 0.9, -9, 0, 0.35); P(thunder(1.8, 24), SHUT, -2, 0, 0.4); P(S.thud(0.5), SHUT, -2, 0, 0.4); bed(Wi, SHUT + 0.1, E, -15, 0.3, 0.4); swing(w['swing'] + 0.1, w['vow'], -7, 0.97); steps((w['swing'] + 0.4, w['swing'] + 1.0, w['swing'] + 1.65, w['swing'] + 2.3), -16); [P(X.cricket(1.4, 3 + i), w['swing'] + 1.6 * i, -27, 0.5 * (-1) ** i, 0.3) for i in range(2)]
    P(X.rustle(0.3, 13), w['bring'] - 0.15, -10); P(X.rope(0.28, 5), w['bring'], -10); P(S.impact(1.2, 0.7), w['bring'] + 0.05, -10, 0, 0.35); hearts(np.arange(w['ask'] + 0.2, w['king'], 0.95), -9); swing(w['king'] + 0.2, w['end'], -16, 0.97); [P(thunder(1.6, 30 + i, 0.3), t, -13 + 2 * i, 0.3 * (-1) ** i, 0.4) for i, t in enumerate((w['king'] + 0.1, w['know'] + 0.6, w['end']))]; P(S.rumble_rise(1.0), w['end'] - 1.0, -11, 0, 0.3); snap(w['end'] + 0.02, -9)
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
