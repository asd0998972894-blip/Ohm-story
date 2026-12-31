"""Rift king, episode 3 (the end): narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-31_rift_king_ep3/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/rift_king_ep3/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (b.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
The tunes and the finger snap are those of episodes 1 and 2: SWING in E major is father and the old swing, KING is the same tune in E minor. Here the two
meet (scene 8), and the music box plays SWING to its real end for the first time (scene 10, HOME).
"""
import importlib.util, json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]


def load(name, path):
    sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp); sys.modules[name] = m; sp.loader.exec_module(m); return m


R1 = load('rift_king_1_audio', AUD.parents[1] / '2026-12-30_rift_king_ep1/audio/build_audio.py'); H0, H1 = R1.H0, R1.H1
X, Y, S, SR, env, db, grid, thunder, SWING, KING, chain, dome, finger_snap = R1.X, R1.Y, R1.S, R1.SR, R1.env, R1.db, R1.grid, R1.thunder, R1.SWING, R1.KING, R1.chain, R1.dome, R1.finger_snap
ENG = ROOT / 'engine/episodes/rift_king_ep3'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, [1,2,3,4,5,6,7,8,9,10].map((i) => k['K' + i])]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N
HOME = SWING + [(8, 64, 1), (9, 73, 1.5), (10.5, 71, .5), (11, 76, 1), (12, 73, 1), (13, 71, 1), (14, 76, 3)]    # the tune with its answer: it comes home to the high E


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
    def run(t0, t1, e, bars, g=1.0, drums=True):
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
    def rise(t, d=1.0, g=0.36, top=5200): A(Y.rise(d, 140, top), t - d, g, rv=0.2)
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1700, 0.05, 0.12)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95)
    viol = lambda n, d: Y.strings([n], d, 3000, 0.10, 0.15)
    EM, CC, AM, BB7, GG, DD = [40, 52, 55, 59, 64], [48, 55, 60, 64], [45, 52, 57, 60], [47, 54, 57, 63], [43, 55, 59, 62], [50, 57, 62, 66]
    EE, AA, BB, CM = [40, 52, 56, 59, 64], [45, 52, 57, 61], [47, 54, 59, 63], [49, 56, 61, 64]
    ODD = [40, 52, 58, 64]
    # ---- 1. the mask, and the boy who broke it
    m.at('s1'); w = K1; A(Y.drone(28, w['ohm'], 0.05, 0.3), 0, 0.8); pad(ODD, 0, w['crack'], 0.50, 1300, 0.05, 0.05, 7); tune(0.15, 0.42, low, 0.72); beats(0.3, w['mask'], 0.8, 0.6); rise(w['crack'], 1.1); hit(w['crack'], ODD, 0.95, 0.7); pad(AM + [64], w['ohm'], w['never'], 0.46, 1300, 0.1, 0.2); pad(EM, w['never'], w['len'] + 0.1, 0.44, 1100, 0.3); keys([(76, w['ohm'] + 0.05), (74, w['ohm'] + 0.75), (72, w['ohm'] + 1.45), (71, w['never'] + 0.05), (67, w['never'] + 0.75)], 0.72)
    # ---- 2. what happened before
    m.at('s2'); w = K2; pad(EE + [68], 0, w['gone'], 0.44, 1700, 0.1); tune(0.05, 0.36, Y.box, 0.85, SWING, 12, 1.9); hit(w['snap'], EE, 0.4, 0.5); pad(CM, w['gone'], w['grown'], 0.42, 1200, 0.2); tune(w['gone'], 0.36, piano, 0.65, SWING); run(w['grown'], w['back'], 0.125, [(40, 4)], 0.75); pad(EE, w['grown'], w['back'], 0.45, 2200, 0.05, 0.05)
    hit(w['back'], EM, 1.0, 1.0); run(w['back'] + 0.1, w['same'], 0.117, [(40, 3), (45, 3)], 0.95); pad(EM + [67], w['back'], w['same'], 0.56, 2300, 0.05, 0.05, 11); tune(w['back'] + 0.15, 0.30, low, 0.66); hit(w['same'] + 0.6, ODD, 0.85, 0.8); pad(ODD, w['same'], w['see'], 0.50, 1500, 0.1, 0.1, 8); tune(w['same'] + 0.1, 0.20, Y.box, 0.6, KING, 12, 1.8)
    A(Y.drone(28, 2.5, 0.3, 0.3), w['see'], 0.55); aah([52, 58, 64], w['see'], w['power'], 0.48, 0.3); pad(EM, w['see'], w['power'], 0.44, 1200, 0.2, 0.1, 5); run(w['power'], w['go'], 0.125, [(40, 4), (45, 4)], 0.8); pad(EE + [68, 71], w['power'], w['go'], 0.52, 2300, 0.1, 0.05, 6); tune(w['power'] + 0.05, 0.28, brass, 0.6, SWING); pad(BB + [66, 71], w['go'], w['snap2'], 0.55, 2500, 0.1, 0.01, 12); hit(w['snap2'] + 0.03, EE, 0.95, 1.2); aah([56, 59, 64, 68, 71], w['snap2'], w['len'], 0.55, 0.05, 0.3); rise(w['len'], 0.8, 0.3)
    # ---- 3. no chain in this circle
    m.at('s3'); w = K3; A(Y.drone(28, w['open'], 0.3, 0.4), 0, 0.65); pad(EM, 0, w['pull'], 0.46, 1100, 0.3, 0.2, 5); aah([52, 59, 64, 67], 0.3, w['weak'] + 0.5, 0.45, 0.6); keys([(67, w['weak']), (66, w['weak'] + 0.6), (64, w['weak'] + 1.2), (59, w['weak'] + 1.8)], 0.62); march(w['pull'], w['no'], 0.42, 0.7); pad(ODD, w['pull'], w['open'], 0.50, 1500, 0.1, 0.03, 9); hit(w['open'] + 0.1, EE, 0.9, 1.0)
    run(w['open'] + 0.15, w['snap'] - 0.35, 0.117, [(40, 4), (45, 4), (47, 4)], 0.85); pad(EE + [68], w['open'], w['none'], 0.54, 2300, 0.1, 0.05, 7); tune(w['open'] + 0.3, 0.30, brass, 0.62, SWING); pad(BB + [66, 71], w['none'], w['snap'], 0.58, 2700, 0.1, 0.01, 14); rise(w['snap'], 0.9); hit(w['snap'], AA, 0.7, 0.8, 45); hit(w['burst'], EE, 1.15, 1.7); A(Y.crash(), w['burst'], 0.42, rv=0.3); aah([56, 59, 64, 68, 71, 76], w['burst'], w['len'] + 0.1, 0.66, 0.03, 0.6); harp([64, 68, 71, 76, 80, 83, 88], w['burst'] + 0.4, 0.07, 0.45)
    # ---- 4. "I have been waiting for you"
    m.at('s4'); w = K4; pad(EE, 0, w['clap'], 0.42, 1500, 0.1, 0.02); tune(0.1, 0.22, X.flute, 0.42, SWING, 12, 0.95); A(Y.drone(28, w['wait'] - w['clap'], 0.05, 0.3), w['clap'], 0.7); beats(w['dark'], w['wait'], 0.4, 0.6); hit(w['wait'], EM, 1.05, 1.5); A(Y.braam(2.4, 40), w['wait'], 0.9, rv=0.35); aah([52, 59, 64, 67], w['wait'], w['rift'], 0.58, 0.1); march(w['says'], w['since'], 0.55, 0.85); tune(w['says'] + 0.1, 0.42, low, 0.80); pad(EM + [67], w['wait'], w['since'], 0.52, 1500, 0.1, 0.05, 7)
    run(w['since'], w['want'], 0.108, [(40, 3), (48, 4)], 0.85); pad(CC + [67], w['since'], w['want'], 0.54, 2300, 0.05, 0.05, 11); hit(w['army'] + 0.75, EE, 0.7, 0.6); hit(w['want'], ODD, 0.95, 1.2); A(Y.braam(2.0, 35), w['want'], 0.8, rv=0.35); march(w['want'] + 0.2, w['bait'], 0.45, 0.8); pad(ODD, w['want'], w['bait'], 0.54, 1700, 0.1, 0.02, 9); tune(w['want'] + 0.2, 0.34, low, 0.72); hit(w['bait'], [40, 52, 53, 58, 64], 0.95, 1.0)
    # ---- 5. he loses
    m.at('s5'); w = K5; hit(w['open'], EE, 0.95, 0.6); run(0.2, w['walk'], 0.108, [(40, 4), (45, 4)], 1.05); pad(EE + [68], 0.1, w['walk'], 0.56, 2700, 0.03, 0.05, 11); tune(0.25, 0.22, brass, 0.6, SWING); march(w['walk'], w['warp'], 0.42, 1.0); pad([40, 52, 53, 58, 64], w['walk'], w['warp'], 0.56, 1900, 0.1, 0.02, 11); tune(w['walk'] + 0.05, 0.24, low, 0.75); run(w['warp'], w['wait'], 0.10, [(40, 3)], 0.9); hit(w['wait'], ODD, 1.0, 0.9); A(Y.drone(28, 1.4, 0.05, 0.2), w['wait'] + 0.1, 0.7); beats(w['wait'] + 0.5, w['red'], 0.45, 0.65)
    hit(w['red'], EM, 1.1, 1.0); A(Y.braam(2.2, 40), w['red'], 0.9, rv=0.35); hit(w['press'], ODD, 1.05, 0.9); pad(ODD, w['press'], w['violet'], 0.55, 1500, 0.05, 0.1, 10); pad(AM, w['violet'], w['flow'], 0.48, 1200, 0.2, 0.1, 4); pad(EM, w['flow'], w['len'] + 0.2, 0.46, 1000, 0.2, 0.3, 4); [A(Y.piano(n, 1.8, 0.55), w['violet'] + 0.42 * i, 0.68, 0, 0.45) for i, n in enumerate((76, 74, 72, 71, 69, 67, 66, 64))]
    # ---- 6. ten hands
    m.at('s6'); w = K6; A(Y.drone(28, w['hand'], 0.3, 0.8), 0, 0.6); pad(EM, 0, w['almost'], 0.42, 1000, 0.3, 0.1); tune(0.2, 0.44, low, 0.55); pad(AM, w['almost'], w['hand'], 0.44, 1000, 0.2, 0.2); keys([(69, w['almost'] + 0.1), (67, w['almost'] + 0.6), (64, w['almost'] + 1.1)], 0.68)
    keys([(64, w['hand']), (73, w['grab'] - 0.1), (71, w['grab'] + 0.7), (68, w['two'] - 0.5), (69, w['two']), (66, w['two'] + 0.45), (64, w['ten'] + 0.35)], 0.78); pad([52, 56, 59, 64], w['hand'], w['two'], 0.42, 1300, 0.5); pad(AA, w['two'], w['stand'], 0.46, 1500, 0.3); pad(CM, w['stand'], w['lend'], 0.48, 1500, 0.2); keys([(68, w['stand']), (64, w['stand'] + 0.5), (61, w['stand'] + 1.0)], 0.6)
    pad(AA + [64], w['lend'], w['know'], 0.54, 1900, 0.2, 0.1, 5); [A(X.harp(64 + n, 1.8), w['lend'] + 0.10 * i, 0.55, 0.5 * np.sin(i), 0.4) for i, n in enumerate((0, 4, 7, 9, 12, 16, 19, 21, 24, 28))]; aah([57, 61, 64, 69], w['lend'], w['know'], 0.48, 0.5); pad(EE + [68, 71], w['know'], w['five'], 0.54, 2100, 0.2, 0.1, 6); tune(w['know'], 0.42, viol, 0.60, SWING); tune(w['know'], 0.42, X.flute, 0.42, SWING, 12, 0.95)
    march(w['five'], w['len'] - 0.1, 0.45, 0.62); pad(CM + [68], w['five'], 16.4, 0.56, 2200, 0.1, 0.05, 7); pad(BB + [66, 71], 16.4, w['len'], 0.62, 2700, 0.1, 0.02, 13); aah([59, 63, 66, 71], 16.4, w['len'], 0.56, 0.4, 0.1); rise(w['len'], 1.5, 0.42, 6200)
    # ---- 7. the new form
    m.at('s7'); w = K7; hit(w['burst'], EE, 1.15, 1.2); A(Y.crash(), w['burst'], 0.40, rv=0.3); run(0.25, w['up'], 0.108, [(40, 4), (45, 4), (49, 3), (47, 4)], 1.05); pad(EE + [68, 71], w['burst'], w['suit'], 0.60, 2700, 0.03, 0.1, 9); pad(AA + [64, 69], w['suit'], w['wing'], 0.60, 2700, 0.05, 0.1, 9); aah([56, 59, 64, 68, 71], w['burst'], w['wing'], 0.60, 0.1); tune(w['burst'] + 0.1, 0.44, brass, 0.76, SWING)
    hit(w['wing'], AA, 1.0, 1.1, 45); aah([57, 61, 64, 69, 73, 76], w['wing'], w['up'], 0.66, 0.05); harp([69, 73, 76, 81, 85, 88], w['crown'], 0.06, 0.55); pad(CM + [68, 73], w['wing'] + 0.6, w['up'], 0.58, 2700, 0.1, 0.1, 9); pad(BB + [66, 71, 75], w['up'], w['snap'] - 0.04, 0.62, 2900, 0.1, 0.01, 14); [A(Y.taiko(48, 0.5), t, 0.40 + 0.05 * i, 0, 0.25) for i, t in enumerate(np.arange(w['up'] + 0.1, w['snap'] - 0.35, 0.13))]; rise(w['snap'], 1.2, 0.42, 6200)
    hit(w['ring'], EE, 1.2, 1.6); A(Y.crash(), w['ring'], 0.45, rv=0.3); run(w['ring'] + 0.05, w['stop'], 0.104, [(40, 4), (45, 4), (49, 3), (47, 4)], 1.1); pad(EE + [68, 71, 76], w['ring'], w['open'], 0.62, 2900, 0.03, 0.1, 9); pad(AA + [64, 69, 73], w['open'], w['world'], 0.62, 2900, 0.03, 0.1, 9); pad(BB + [66, 71, 75], w['world'], w['stop'], 0.64, 3000, 0.03, 0.03, 12); aah([56, 59, 64, 68, 71, 76], w['ring'], w['stop'], 0.72, 0.05); tune(w['ring'] + 0.05, 0.37, brass, 0.80, SWING); tune(w['ring'] + 0.05, 0.37, viol, 0.45, SWING, 12)
    hit(w['stop'], ODD, 1.0, 0.4); hit(w['erase'], AM, 1.0, 0.7, 45); pad(BB + [66, 71], w['erase'] + 0.3, w['face'] - 0.05, 0.60, 2900, 0.1, 0.01, 14); beats(w['fist'], w['face'] - 0.2, 0.3, 0.75); rise(w['face'], 1.1, 0.42, 6400); hit(w['face'], EE, 1.25, 2.0); A(Y.crash(), w['face'], 0.5, rv=0.3); aah([56, 59, 64, 68, 71, 76], w['face'], w['len'] + 0.1, 0.72, 0.03, 0.6); hit(w['once'], EE, 0.8, 0.9)
    # ---- 8. father: the king's tune turns into the tune of the swing
    m.at('s8'); w = K8; A(Y.drone(28, w['smile'], 0.05, 0.8), 0, 0.55); pad(EM, 0, w['who'], 0.36, 900, 0.1, 0.3); tune(0.3, 0.50, lambda n, d: Y.piano(n, max(1.6, d), 0.45), 0.60, KING); beats(w['arm'], w['smile'], 0.65, 0.6)
    pad([52, 56, 59, 64], w['smile'], w['is'], 0.40, 1300, 0.4); tune(w['smile'] + 0.1, 0.50, Y.box, 0.95, SWING, 12, 1.9); A(Y.piano(52, 3.0, 0.6), w['dad'], 0.75, 0, 0.5); A(Y.piano(64, 3.0, 0.6), w['dad'], 0.75, 0, 0.5); pad(CM + [68], w['dad'], w['tell'], 0.50, 1700, 0.2, 0.2); keys([(76, w['dad'] + 0.45), (73, w['dad'] + 0.9)], 0.62)
    pad(EE + [68], w['tell'], w['won'], 0.50, 2000, 0.1, 0.1, 6); tune(w['tell'] + 0.1, 0.24, brass, 0.50, SWING); hit(w['won'], EE, 0.85, 0.8); A(Y.drone(28, w['once'] - w['dead'], 0.3, 0.4), w['dead'], 0.7); pad(ODD, w['dead'], w['took'], 0.50, 1300, 0.3, 0.05, 8); aah([52, 53, 58, 64], w['dead'], w['saw'], 0.50, 0.6); rise(w['took'], 1.2, 0.32); hit(w['took'], ODD, 0.95, 1.0); tune(w['took'] + 0.1, 0.24, low, 0.66); pad([40, 52, 53, 58, 64], w['took'], w['saw'], 0.52, 1700, 0.1, 0.05, 10); hit(17.02, EM, 0.8, 0.6)
    pad(AM, w['saw'], w['once'], 0.42, 1100, 0.2); keys([(69, w['saw']), (72, w['saw'] + 0.5), (71, w['saw'] + 1.0)], 0.62); pad(CC, w['once'], w['swing'], 0.42, 1200, 0.3); pad(EE, w['swing'], w['shard'], 0.42, 1300, 0.3); tune(w['once'] + 0.1, 0.48, Y.box, 0.90, SWING, 12, 1.9)
    pad(ODD, w['shard'], w['hold'], 0.46, 1300, 0.2, 0.1, 7); beats(w['shard'] + 0.1, w['hold'], 0.6, 0.6); pad(AA, w['hold'], w['free'], 0.48, 1500, 0.3); keys([(64, w['hold']), (73, w['hold'] + 0.6), (71, w['hold'] + 1.5), (68, w['hold'] + 1.8), (69, w['hold'] + 2.2)], 0.75); pad(BB, w['free'], w['len'] + 0.1, 0.46, 1400, 0.2, 0.2); keys([(66, w['free']), (64, w['free'] + 0.6)], 0.75)
    # ---- 9. the last snap
    m.at('s9'); w = K9; pad(AM, 0, w['but'], 0.44, 1200, 0.3, 0.1); tune(0.1, 0.44, piano, 0.72, KING); pad(CC + [67], w['but'], w['cry'], 0.46, 1400, 0.2); keys([(76, w['but'] + 0.1), (74, w['but'] + 0.7), (72, w['but'] + 1.3), (71, w['but'] + 1.9)], 0.70); pad(AA, w['cry'], w['then'], 0.48, 1600, 0.3, 0.3); tune(w['cry'] + 0.1, 0.40, viol, 0.55, SWING); tune(w['cry'] + 0.1, 0.40, Y.box, 0.65, SWING, 12, 1.8)       # then nothing at all, and the snap
    hit(w['ring'], CM, 0.85, 1.6, 49); aah([56, 61, 64, 68, 73], w['ring'], w['join'], 0.60, 0.1); pad(CM + [68, 73], w['ring'], w['join'], 0.56, 2300, 0.05, 0.1, 6); harp([61, 64, 68, 73, 76, 80, 85], w['ring'] + 0.1, 0.07, 0.5); march(w['join'], w['fire'], 0.32, 0.9); pad(AA + [64, 69], w['join'], 13.2, 0.60, 2500, 0.1, 0.05, 9); pad(BB + [66, 71, 75], 13.2, w['fire'] - 0.03, 0.64, 2900, 0.1, 0.01, 14); rise(w['fire'], 1.6, 0.44, 6400)
    hit(w['fire'], EE, 1.25, 1.6); A(Y.crash(), w['fire'], 0.5, rv=0.3); run(w['fire'] + 0.05, w['burst'], 0.104, [(40, 4), (49, 3), (45, 4), (47, 4)], 1.05); tune(w['fire'] + 0.05, 0.40, brass, 0.82, SWING); tune(w['fire'] + 0.05, 0.40, viol, 0.50, SWING, 12); aah([56, 59, 64, 68, 71, 76], w['fire'], w['burst'], 0.74, 0.05); pad(EE + [68, 71], w['fire'], w['shadow'], 0.62, 2900, 0.03, 0.1, 9); pad(CM + [68, 73], w['shadow'], 16.4, 0.62, 2900, 0.05, 0.1, 9); pad(BB + [66, 71, 75], 16.4, w['burst'], 0.64, 3000, 0.05, 0.02, 13)
    hit(w['burst'], CM, 1.15, 0.8, 49); hit(w['world'], AA, 1.25, 1.8, 45); A(Y.crash(), w['world'], 0.5, rv=0.3); aah([57, 61, 64, 69, 73, 76], w['burst'], w['len'] + 0.4, 0.72, 0.03, 1.0); pad(AA + [64, 69], w['world'], w['len'] + 0.5, 0.52, 2300, 0.05, 1.0)
    # ---- 10. "only a moment": the music box plays its tune to the end
    m.at('s10'); w = K10; pad([57, 61, 64], 0.3, w['home'], 0.32, 1100, 0.8, 0.4); keys([(69, 1.2), (68, 1.9), (64, w['none'] + 0.1)], 0.62); pad(CM, w['home'], w['eve'], 0.40, 1100, 0.4); keys([(68, w['home']), (66, w['home'] + 0.6), (64, w['home'] + 1.2)], 0.60); pad(AA, w['eve'], w['move'] - 0.6, 0.38, 1100, 0.4, 0.5); keys([(64, w['eve'] + 0.1), (61, w['sit'] + 0.1), (59, w['sit'] + 1.0)], 0.56)
    q = 0.545; t0 = w['move']; tune(t0, q, Y.box, 1.0, HOME, 12, 1.9); tune(t0 + 4 * q, q, piano, 0.42, [(b - 4, n, d) for b, n, d in HOME if b >= 4]); pad([52, 56, 59, 64], t0, w['hands'], 0.36, 1400, 0.8); pad(AA + [64], w['hands'], w['voice'], 0.44, 1700, 0.3); pad(CM + [68], w['voice'], w['told'], 0.50, 1900, 0.3); pad(AA + [64, 69], w['told'], w['back'], 0.52, 2100, 0.2); pad(BB + [66], w['back'], 16.5, 0.50, 2100, 0.2, 0.2); pad(EE + [68, 71], 16.5, w['len'] - 0.2, 0.54, 2100, 0.2, 0.9); aah([56, 59, 64, 68], w['told'], w['len'] - 0.4, 0.44, 0.8, 1.0); harp([64, 68, 71, 76, 80, 83, 88], 16.6, 0.10, 0.45)
    return m.out()


# ================================================================ sound effects
def wave(dur, seed=5):
    """All powers in one: a roar with a bright, turning shine on top."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; lo = S.lowpass(r.standard_normal(n).astype(np.float32), 300); lo /= np.abs(lo).max(); hi = S.bandpass(r.standard_normal(n).astype(np.float32), 2300, 0.8); hi /= np.abs(hi).max(); tone = sum(np.sin(2 * np.pi * f * t * (1 + 0.004 * np.sin(6 * t + i))) for i, f in enumerate((164.8, 207.7, 246.9, 329.6))) / 4
    return ((0.8 * lo * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * t)) + 0.35 * hi * (0.6 + 0.4 * np.sin(2 * np.pi * 5.3 * t)) + 0.30 * tone) * env(n, 0.05, 0.5)).astype(np.float32)


def clap(g=1.0):
    n = int(0.25 * SR); r = np.random.default_rng(3); t = np.arange(n) / SR; x = S.bandpass(r.standard_normal(n).astype(np.float32), 1100, 0.8) * (np.exp(-t * 55) + 0.6 * np.exp(-np.maximum(0, t - 0.012) * 45) * (t > 0.012)); return (g * x / np.abs(x).max()).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]; FS = finger_snap()
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi = Y.wind(14)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def snap(t, g=0.0, pan=0.0, rv=0.55): P(FS, t, g, pan, rv)
    def swing(ts, g=-17): [P(X.creak(0.7, 190 + 12 * (i % 2), 5 + i), t, g, 0, 0.3) for i, t in enumerate(ts)]
    # 1
    b.at('s1'); w = K1; bed(Wi, 0, w['len'], -18, 0.1, 0.4); hearts((0.4, 1.4, 2.4, 3.4), -8); [P(Y.ice(0.7, 30 + i), w['crack'] + 0.09 * i, -4 - i % 2, 0.4 * (-1) ** i, 0.35) for i in range(4)]; P(S.impact(1.4, 0.9), w['crack'], -7, 0, 0.4); P(S.whoosh(0.4, 2400, 400), w['ohm'] - 0.15, -12, 0, 0.3)
    # 2
    b.at('s2'); w = K2; swing((0.2,), -17); snap(w['snap'], 1); P(dome(1.4), w['snap'] + 0.05, -8, 0, 0.4); P(Y.suck(0.9, True), w['gone'] - 0.7, -10, 0, 0.35); P(S.pop(700, 160, 0.14), w['gone'], -9, 0, 0.4); P(S.whoosh(0.5, 400, 2400), w['grown'] - 0.2, -11); P(thunder(1.8, 24), w['back'], -3, 0, 0.4); P(chain(2.0, 7, 30), w['ten'], -6, 0, 0.4); P(S.whoosh(0.5, 2400, 400), w['same'] - 0.2, -11); snap(w['same'] + 0.6, 2); P(dome(1.0), w['same'] + 0.64, -8, 0, 0.4); P(chain(2.2, 15, 18), w['see'] + 0.1, -10, 0, 0.45); P(S.magic_sweep(1.25), w['power'], -14, 0, 0.35); snap(w['snap2'], 3); P(dome(1.8), w['snap2'] + 0.05, -4, 0, 0.45); P(S.whoosh(0.9, 300, 3200), w['follow'] + 0.35, -6, 0, 0.35)
    # 3
    b.at('s3'); w = K3; bed(Wi, 0, w['open'], -19, 0.4, 0.5); P(chain(2.2, 15, 14), 0.2, -9, 0, 0.5); P(chain(1.6, 21, 14), w['weak'], -12, 0, 0.5); [(P(chain(0.4, 5 + i, 60), w['pull'] + 0.05 + 0.74 * i, -5, -0.2, 0.3), P(X.creak(0.5, 110, 4 + i), w['pull'] + 0.1 + 0.74 * i, -12, -0.2, 0.3)) for i in range(2)]; P(X.rustle(0.3, 11), w['no'] - 0.1, -13); P(dome(2.2), w['open'] + 0.12, -3, 0, 0.5); P(S.whoosh(1.0, 200, 2600), w['open'], -7, 0, 0.35); hearts((w['none'], w['none'] + 0.45), -6); snap(w['snap'], 4); P(S.impact(1.2, 0.8), w['snap'] + 0.03, -7, 0, 0.45)
    P(Y.glass_break(2.0, 220, 14), w['burst'], -2, 0, 0.45); P(chain(2.4, 3, 70), w['burst'], 0, 0, 0.4); P(S.impact(1.8, 1.1), w['burst'], -3, 0, 0.4); [P(S.thud(0.45), w['burst'] + 0.5 + 0.09 * i, -9, 0.5 * (-1) ** i, 0.25) for i in range(6)]
    # 4
    b.at('s4'); w = K4; bed(Wi, w['clap'], w['since'], -19, 0.2, 0.3); C = clap(); [(P(C, t, -3 + 1.0 * i, 0, 0.75), P(S.whoosh(0.4, 200, 1500), t + 0.02, -12, 0.4 * (-1) ** i, 0.4)) for i, t in enumerate((2.05, 2.45, 2.85, 3.2, 3.5))]; P(S.impact(1.8, 1.0), w['wait'], -4, 0, 0.45); P(Y.roar(1.4, 38, 13), w['wait'] + 0.2, -12, 0, 0.5); P(S.whoosh(1.6, 600, 130), w['says'], -9, 0, 0.4); P(X.tear(1.0, 1.2), w['rift'], -10, 0, 0.35); P(S.whoosh(0.5, 400, 2400), w['since'] - 0.2, -10); P(Y.glass_break(1.6, 200, 14), w['army'] + 0.75, -7, 0, 0.45); P(S.whoosh(0.5, 2400, 400), w['want'] - 0.2, -10); hearts(np.arange(w['ten'], w['len'] - 0.3, 0.6), -7); P(S.impact(1.4, 0.9), w['bait'], -6, 0, 0.45)
    # 5
    b.at('s5'); w = K5; snap(w['open'] - 0.08, 1); P(dome(1.8), w['open'] + 0.05, -3, 0, 0.45); P(S.whoosh(1.0, 200, 2800), w['open'], -7, 0, 0.35); [P(S.thud(0.5), t, -8, 0, 0.4) for t in (w['walk'], w['walk'] + 0.6, w['walk'] + 1.2)]; [P(Y.ice(0.7, 60 + i), w['thru'] + 0.12 * i, -5, 0.4 * (-1) ** i, 0.35) for i in range(5)]; snap(w['warp'] - 0.06, 0); P(S.pop(700, 160, 0.14), w['warp'], -7, 0, 0.4); P(S.whoosh(0.5, 2600, 400), w['wait'] - 0.3, -9); P(Y.roar(1.0, 38, 13), w['wait'], -10, 0, 0.5); snap(w['red'] - 0.04, 2); P(dome(2.4), w['red'], -2, 0, 0.5)
    P(S.impact(2.0, 1.2), w['press'] + 0.12, 0, 0, 0.45); P(X.cracks(0.9, 5), w['press'] + 0.14, -7, 0, 0.3); bed(S.rumble_rise(1.6), w['press'], w['violet'] + 0.4, -10, 0.1, 0.3); P(Y.suck(1.4, True), w['violet'], -8, 0, 0.4); P(X.power_down(1.8), w['violet'] + 0.5, -9, 0, 0.35); bed(S.shimmer(3.0, 900, 40, 7), w['flow'] - 0.2, w['len'], -16, 0.3, 0.3)
    # 6
    b.at('s6'); w = K6; bed(Wi, 0, w['two'], -20, 0.4, 0.8); hearts(np.arange(w['almost'], w['hand'], 0.75), -6); steps(np.arange(w['hand'] - 0.9, w['hand'] - 0.1, 0.36), -12, -0.4, 0.3); P(X.rustle(0.35, 9), w['grab'] - 0.15, -7, -0.2, 0.2); [P(X.rustle(0.3, 20 + i), w['two'] + 0.12 * i, -11, 0.5 * (-1) ** i, 0.25) for i in range(8)]; steps(np.arange(w['two'] - 0.6, w['ten'] + 0.4, 0.14), -14, 0, 0.3); [P(S.shimmer(0.7, 1000 + 160 * i, 16, 30 + i), w['lend'] + 0.09 * i, -15, 0.6 * np.sin(2.1 * i), 0.45) for i in range(10)]; bed(S.shimmer(3.0, 1300, 40, 9), w['lend'] + 0.8, w['len'], -20, 0.6, 0.2); hearts((w['know'], w['know'] + 0.7), -7); P(X.rustle(0.4, 3), w['five'] + 0.8, -12); P(S.rumble_rise(1.5), w['len'] - 1.5, -10, 0, 0.3)
    # 7
    b.at('s7'); w = K7; [P(S.whoosh(0.7, 300 + 60 * i, 2600), w['burst'] + 0.05 * i, -12, 0.6 * (-1) ** i, 0.35) for i in range(6)]; P(S.impact(1.8, 1.1), w['burst'] + 0.35, -3, 0, 0.45); P(S.magic_sweep(1.3), w['suit'], -9, 0, 0.4); P(S.shimmer(1.4, 1600, 30, 11), w['suit'], -14, 0, 0.45); P(S.whoosh(0.8, 160, 1900), w['wing'] - 0.05, -2, 0, 0.35); P(S.impact(1.4, 0.9), w['wing'] + 0.05, -5, 0, 0.4); [P(S.bell(2093 * 2 ** (k / 12), 0.9), w['crown'] + 0.07 * i, -15, 0.2, 0.5) for i, k in enumerate((0, 4, 7, 12))]; P(S.whoosh(1.0, 200, 1100), w['up'], -11, 0, 0.35)
    snap(w['snap'], 5); P(dome(1.0), w['snap'] + 0.04, -6, 0, 0.45); P(dome(3.2), w['ring'], 1, 0, 0.5); P(S.whoosh(1.8, 140, 3800), w['ring'] - 0.05, -3, 0, 0.35); bed(S.rumble_rise(3.0), w['ring'] + 0.1, w['stop'], -7, 0.2, 0.03); P(S.impact(1.6, 1.0), w['world'] + 0.1, -5, 0, 0.45); P(Y.suck(0.35, True), w['stop'] - 0.3, -7, 0, 0.3); P(Y.glass_break(1.6, 260, 14), w['erase'], -4, 0, 0.4); P(X.power_down(1.0), w['erase'] + 0.1, -8, 0, 0.35); P(S.pop(700, 160, 0.14), w['fist'] - 0.08, -6, 0, 0.4); P(S.whoosh(0.5, 400, 3400), w['face'] - 0.4, -2, 0, 0.25); P(S.impact(2.4, 1.3), w['face'], 3, 0, 0.45); P(thunder(1.8, 9), w['face'] + 0.03, -3, 0, 0.35); [P(Y.ice(0.7, 90 + i), w['face'] + 0.25 + 0.16 * i, -8, 0.4 * (-1) ** i, 0.35) for i in range(5)]
    # 8
    b.at('s8'); w = K8; [P(Y.ice(0.8, 30 + i), w['crack'] + 0.2 * i, -4 - i % 2, 0.4 * (-1) ** i, 0.4) for i in range(7)]; P(Y.glass_break(2.0, 240, 14), w['off'], -1, 0, 0.5); [P(S.bell(1500 + 260 * (i % 4), 0.35), w['off'] + 0.7 + 0.2 * i, -20, 0.5 * (-1) ** i, 0.5) for i in range(8)]; P(S.whoosh(0.4, 400, 1800), w['arm'], -9, 0, 0.3); hearts((w['who'], w['who'] + 0.75), -5); bed(Wi, w['off'] + 1, w['tell'], -23, 0.8, 0.4); hearts((w['dad'] + 0.05, w['dad'] + 0.75), -6)
    snap(w['won'] - 0.12, 0); P(Y.glass_break(1.6, 220, 14), w['won'], -4, 0, 0.45); P(S.impact(1.4, 0.9), w['won'], -6, 0, 0.4); P(Y.roar(1.6, 34, 13), w['dead'] + 0.1, -7, 0, 0.55); bed(S.rumble_rise(2.6), w['dead'], w['took'] + 0.2, -9, 0.4, 0.1); P(S.whoosh(1.2, 200, 1600), w['took'] - 0.9, -6, 0, 0.35); P(Y.suck(1.0, True), w['took'], -5, 0, 0.4); P(S.impact(1.6, 1.0), 17.02, -4, 0, 0.45); P(chain(1.3, 13, 24), w['saw'], -9, 0, 0.45); bed(Wi, w['once'], w['shard'], -18, 0.3, 0.3); swing((w['once'] + 0.5, w['swing'] - 0.2, w['swing'] + 0.9), -15)
    [P(Y.ice(0.6, 50 + i), w['shard'] + 0.3 + 0.42 * i, -8 - i % 3, 0.4 * (-1) ** i, 0.35) for i in range(13)]; hearts(np.arange(w['shard'] + 0.2, w['hold'], 0.62), -7); P(X.rustle(0.4, 9), w['hold'] - 0.1, -8, 0, 0.2)
    # 9
    b.at('s9'); w = K9; bed(Wi, 0, w['then'], -21, 0.3, 0.6); [P(Y.ice(0.6, 70 + i), 0.5 + 0.8 * i, -11, 0.4 * (-1) ** i, 0.35) for i in range(4)]; hearts(np.arange(w['but'] + 0.2, w['raise'], 0.85), -8); P(X.rustle(0.4, 3), w['raise'], -10); hearts((w['then'] - 0.1, w['then'] + 0.35), -5); snap(w['snap'], 5, 0, 0.9); P(dome(3.0), w['ring'] - 0.1, -1, 0, 0.55); P(S.whoosh(1.4, 180, 3400), w['ring'] - 0.1, -6, 0, 0.35); [P(S.whoosh(0.7, 300 + 60 * i, 2600), w['join'] + 0.12 * i, -12, 0.6 * (-1) ** i, 0.35) for i in range(7)]; bed(S.rumble_rise(1.9), w['join'], w['fire'], -7, 0.2, 0.02)
    P(S.impact(2.2, 1.3), w['fire'], 2, 0, 0.45); P(wave(w['world'] - w['fire'] + 0.8), w['fire'], -3, 0, 0.3); P(S.whoosh(1.4, 160, 3800), w['fire'], -4, 0, 0.35); P(Y.roar(1.7, 36, 13), w['shadow'], -5, 0, 0.5); P(Y.roar(1.2, 46, 3), w['until'], -5, 0, 0.5); P(Y.glass_break(2.0, 200, 14), w['burst'], 1, 0, 0.45); P(S.impact(2.0, 1.2), w['burst'], 0, 0, 0.45); P(thunder(2.0, 9), w['world'], 0, 0, 0.4); P(Y.glass_break(2.2, 280, 14), w['world'], 2, 0, 0.5); [P(S.bell(2000 + 310 * (i % 6), 0.6), w['world'] + 0.5 + 0.13 * i, -20, 0.6 * np.sin(2.1 * i), 0.5) for i in range(12)]
    # 10
    b.at('s10'); w = K10; bed(Wi, 0.4, w['len'], -23, 1.0, 1.0); steps(np.arange(w['home'], w['eve'], 0.19), -17, 0, 0.1); [P(X.bird(k, 2 + k % 3), t, -21, p, 0.4) for t, p, k in ((3.2, -.5, 1), (7.4, .5, 2), (12.9, -.4, 3), (17.4, .3, 1))]; swing((w['move'], w['move'] + 1.5, w['hands'] + 0.35, w['voice'] + 0.4, 13.4, 14.9, 16.4, 17.9), -15); P(X.rustle(0.35, 9), w['hands'] - 0.1, -9, 0, 0.2); hearts((w['move'] + 0.4, w['move'] + 1.1), -11)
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
