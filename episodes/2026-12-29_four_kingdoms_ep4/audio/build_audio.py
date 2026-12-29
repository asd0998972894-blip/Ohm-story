"""Four kingdoms EP.4: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-29_four_kingdoms_ep4/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/four_kingdoms_ep4/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
New music for this episode in E minor: FLAME (mi sol ti la sol fa mi) is the fire and the king. MIRROR is the same tune upside down: the man with
Ohm's face. GLORY is the flame in E major when the city burns again. The bell of the ten strikes is an E, so it rings inside the music.
Helpers (Bus, narration ...) come from the dragon episode; no tune of another episode is used.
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
ENG = ROOT / 'engine/episodes/four_kingdoms_ep4'
SC, CUES, TOTAL, *KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, k.K1, k.K2, k.K3, k.K4, k.K5, k.K6, k.K7, k.K8, k.K9, k.K10]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
FLAME = [(0, 64, 1), (1, 67, 1), (2, 71, 1.5), (3.5, 69, .5), (4, 67, 1), (5, 66, 1), (6, 64, 2)]       # beat, note, length
MIRROR = [(0, 71, 1), (1, 67, 1), (2, 64, 1.5), (3.5, 66, .5), (4, 67, 1), (5, 70, 1), (6, 71, 2)]      # upside down
GLORY = [(0, 64, 1), (1, 68, 1), (2, 71, 1.5), (3.5, 73, .5), (4, 76, 1), (5, 75, 1), (6, 71, 2)]


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.5, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=FLAME, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=40): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low - 12, dur, 0.02, 0.4), t, 0.6 * g)
    def war(t0, t1, e, bars, g=1.0, drums=True):                                                    # galloping twelves: long short short, long short short, long short, long short
        for i, t in grid(t0, t1, e):
            s = i % 12; r, third = bars[(i // 12) % len(bars)]; ac = s in (0, 3, 6, 8, 10); p = (0, 12, 7, 0, 12, third + 12, 0, 12, 0, 7, 0, third)[s]
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 2900), t, 0.75 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(50 if s == 0 else 62, 0.5), t, 0.72 * g, 0, 0.22); A(S.bass(r - 12, e * 2.2, 600), t, 0.45 * g, 0, 0.03)
            if drums and s in (0, 6): A(K, t, 0.75 * g, rv=0.03)
            if drums and s in (3, 10): A(Sn, t, 0.36 * g, 0.05, 0.2)
            if drums and s % 2: A(Ht, t, 0.18 * g, 0.4)
    def march(t0, t1, p, g=0.7, root=40):
        for i, t in grid(t0, t1, p): A(Y.taiko(44 if i % 2 == 0 else 50, 1.0), t, g * (1 if i % 2 == 0 else 0.65), 0, 0.35); i % 2 == 0 and A(S.bass(root - 12, p * 1.2, 320), t, 0.5 * g, 0, 0.05)
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def hearts(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1800, 0.05, 0.12)
    horn = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95)
    high = lambda n, d: Y.strings([n, n + 12], d, 3600, 0.05, 0.12)
    EM, AM, CC, BB, GG, DD, FS = [52, 55, 59, 64], [45, 57, 60, 64], [48, 55, 60, 64], [47, 54, 57, 63], [43, 55, 59, 62], [50, 57, 62, 66], [42, 54, 57, 60]
    E1, A1, B1, CS = [52, 56, 59, 64], [45, 57, 61, 64], [47, 54, 59, 63], [49, 56, 61, 64]
    ODD = [40, 52, 58, 64]                                                                          # E and A sharp: the wrong face in the mirror
    eB = [(40, 3), (45, 3), (48, 4), (47, 4)]
    # ---- 1. the same face
    m.at('s1'); w = K1; A(Y.drone(28, w['len'], 0.05, 0.5), 0, 0.7); hit(0, EM, 0.7, 1.2); tune(0.35, 0.33, low, 0.55); pad(EM, 0.2, w['b'], 0.46, 1500, 0.5, 0.2, 5); pad(CC, w['b'], w['c'], 0.46, 1300, 0.3); [A(Y.taiko(46, 0.9), t, 0.45, 0, 0.35) for t in (0.75, 1.5, 2.25, 3.0)]
    pad([52, 53, 58, 64], w['c'], w['hood'] + 0.1, 0.5, 2300, 0.3, 0.02, 12); A(Y.rise(0.9, 150, 5200), w['hood'] - 0.8, 0.36, rv=0.2); hit(w['d'], ODD, 1.0, 1.3); A(Y.braam(1.6, 40), w['d'], 0.85, rv=0.35); A(Y.choir([64, 67, 70, 76], w['len'] - w['d'], 'a', 0.05, 0.4), w['d'], 0.55, rv=0.55); tune(w['d'] + 0.1, 0.16, lambda n, d: Y.glass([n + 12], d + 0.4, 0.02, 0.4, 0.5), 0.6, MIRROR)
    # ---- 2. the mirror, the king who looks away, the ten strikes
    m.at('s2'); w = K2; pad(ODD, 0, w['mir'], 0.44, 1100, 0.4, 0.2, 5); A(Y.choir([64, 70], w['mir'], 'a', 0.5, 0.4), 0, 0.35, rv=0.55); hearts(0.3, w['mir'], 0.8)
    a, b = w['mir'], w['back']; tune(a + 0.05, (b - a) / 8.4, Y.box, 0.75, MIRROR, 12, 1.8); pad(GG, a, (a + b) / 2, 0.40, 1500, 0.2); pad(FS, (a + b) / 2, b, 0.42, 1500, 0.2, 0.1)
    pad(EM, b, w['king'], 0.46, 1200, 0.1, 0.2, 7); pad(AM, w['king'], w['shout'], 0.44, 1000, 0.3); [A(Y.piano(n, 2.2, 0.5), w['king'] + t, 0.68, 0.1, 0.45) for n, t in ((72, 0.15), (71, 0.65), (69, 1.15))]
    hit(w['shout'], EM, 0.9, 0.9); march(w['shout'], w['bell'], 0.46, 0.62); pad([52, 55, 58, 64], w['shout'], w['point'], 0.48, 1700, 0.2, 0.1, 8); pad(CC, w['point'], w['bell'], 0.5, 1700, 0.1, 0.1, 9); tune(w['shout'] + 0.2, 0.29, low, 0.52, MIRROR); A(Y.rise(0.8, 160, 4800), w['ring'] - 0.8, 0.28, rv=0.2)
    pad(EM, w['ring'], w['burn'], 0.40, 1000, 0.05, 0.2); march(w['burn'], w['last'], 0.42, 0.72); pad([52, 53, 58, 64], w['burn'], w['last'], 0.52, 2300, 0.6, 0.05, 13); A(Y.choir([52, 58, 64, 67], w['last'] - w['burn'], 'a', 0.3, 0.2), w['burn'], 0.45, rv=0.5); hit(w['last'], ODD, 0.95, 1.4); A(Y.braam(1.8, 40), w['last'], 0.8, rv=0.35)
    # ---- 3. the only one who stood by Ohm; then the sky falls
    m.at('s3'); w = K3; pad(EM, 0, w['hand'], 0.40, 1100, 0.4); pad(CC, w['hand'], w['king'], 0.42, 1500, 0.3); tune(0.15, 0.42, piano, 0.72); harp([64, 67, 71, 76, 79, 83], w['hand'] + 0.1, 0.07, 0.42); pad(GG, w['king'], 6.1, 0.46, 1700, 0.3); pad(DD, 6.1, w['front'], 0.46, 1700, 0.3); tune(w['king'] + 0.1, 0.38, X.flute, 0.5, FLAME, 12, 0.95)
    pad(EM, w['front'], w['bell'], 0.5, 1800, 0.2, 0.1); [A(Y.taiko(50, 0.6), t, 0.4 + 0.08 * i, 0, 0.25) for i, t in enumerate(np.arange(w['front'], w['bell'], 0.23))]; pad(ODD, w['bell'], w['rain'], 0.44, 1200, 0.1, 0.1, 6); A(Y.rise(0.95, 150, 5400), w['rain'] - 0.95, 0.4, rv=0.2)
    hit(w['rain'], EM, 1.0, 0.7); war(w['rain'], w['up'], 0.092, eB, 1.0); pad(EM + [71], w['rain'], w['up'], 0.56, 2700, 0.1, 0.05, 13); tune(w['rain'], 0.2, horn, 0.55); hit(w['up'], CC, 1.0, 1.1); pad(CC + [72], w['up'], w['wide'], 0.58, 2700, 0.05, 0.1); A(Y.choir([60, 64, 67, 72], w['gone'] - w['up'], 'a', 0.1, 0.4), w['up'], 0.62, rv=0.5); hit(w['wide'], DD, 0.9, 1.2); pad(DD + [74], w['wide'], w['gone'], 0.58, 2700, 0.05, 0.1); hit(w['gone'], E1, 1.0, 1.2); harp([76, 80, 83, 88], w['gone'], 0.06, 0.45)
    # ---- 4. every fire goes out
    m.at('s4'); w = K4; war(0, w['city'], 0.094, [(40, 4), (45, 4), (49, 3), (47, 4)], 0.92); pad(E1 + [68], 0, w['one'], 0.52, 2500, 0.05, 0.1); pad(A1, w['one'], w['two'], 0.52, 2500, 0.05, 0.1); pad(B1, w['two'], w['city'], 0.52, 2500, 0.05, 0.1); tune(0.05, 0.29, horn, 0.55, GLORY); hit(w['one'], A1, 0.7, 0.5); hit(w['two'], B1, 0.7, 0.5)
    pad(EM, w['city'], w['bell'], 0.5, 1300, 0.2, 0.2); pad(FS, 5.1, w['bell'] + 0.2, 0.4, 1200, 0.6, 0.2, 6); tune(w['city'] + 0.1, 0.3, low, 0.45); [A(Y.glass([88 - 2 * i], 0.9, 0.02, 0.6, 0.5), w['city'] + 0.15 + 0.24 * i, 0.34, 0.5 * np.sin(1.9 * i), 0.5) for i in range(9)]; pad(ODD, w['bell'], w['fall'], 0.40, 1000, 0.1, 0.1)
    hit(w['fall'] + 0.55, AM, 0.7, 1.0); pad(AM, w['fall'], w['thread'], 0.42, 1000, 0.2); hearts(w['fall'] + 0.9, w['len'] - 0.4, 1.05); tune(w['fall'] + 0.7, 0.36, piano, 0.75, FLAME[:5]); pad(CC, w['thread'], w['hall'], 0.44, 1300, 0.3); A(Y.choir([60, 64, 67], w['hall'] - w['thread'], 'a', 0.4, 0.4), w['thread'], 0.4, rv=0.55); pad(BB, w['hall'], w['len'] + 0.15, 0.44, 1100, 0.3, 0.3, 5); tune(w['hall'], 0.32, Y.box, 0.65, FLAME[:6], 12, 1.8)
    # ---- 5. it was Ohm
    m.at('s5'); w = K5; A(Y.drone(28, w['back'], 0.5, 0.4), 0, 0.5); hearts(0.2, w['back'], 0.92, 0.65); tune(w['palm'] + 0.1, 0.42, Y.box, 0.7, FLAME, 12, 1.8); pad(EM, w['palm'], w['back'], 0.32, 1000, 0.8); pad([52, 53, 58, 64], w['back'], w['all'], 0.5, 2100, 0.9, 0.03, 11); [A(Y.piano(n, 1.6, 0.6), w['back'] + t, 0.6, 0, 0.45) for n, t in ((64, 0.1), (65, 0.75), (70, 1.4))]
    hearts(w['all'] + 0.1, w['suck'] - 0.2, 0.42, 0.7); A(Y.rise(0.9, 130, 5600), w['suck'] - 0.9, 0.44, rv=0.2); hit(w['suck'], ODD, 1.0, 1.4); A(Y.braam(2.0, 40), w['suck'], 1.0, rv=0.35); pad(ODD + [67, 70], w['suck'], w['man'], 0.58, 2600, 0.05, 0.1, 13); A(Y.choir([58, 64, 67, 70], w['man'] - w['suck'], 'a', 0.05, 0.3), w['suck'], 0.6, rv=0.5)
    pad(FS, w['man'], w['orbs'], 0.46, 1300, 0.2, 0.2); march(w['man'], w['orbs'], 0.52, 0.55); tune(w['man'] + 0.1, 0.26, low, 0.55, MIRROR); pad(EM, w['orbs'], w['face'], 0.44, 1500, 0.2, 0.1, 6); harp([64, 67, 71, 76], w['orbs'] + 0.1, 0.3, 0.55); hit(w['face'], EM, 0.8, 1.3); [A(Y.piano(n, 2.2, 0.55), w['face'] + t, 0.75, 0, 0.45) for n, t in ((71, 0.05), (67, 0.45), (64, 0.9))]
    # ---- 6. he was already inside
    m.at('s6'); w = K6; war(0, w['wait'] - 0.1, 0.100, [(40, 3), (42, 3)], 0.72); pad(EM, 0, w['wait'], 0.48, 1900, 0.1, 0.05, 10); hit(w['wait'] + 0.05, ODD, 0.85, 1.2); A(Y.glass([76, 82, 88], 1.7, 0.2, 0.7, 0.5), w['wait'] + 0.2, 0.5, rv=0.55); pad(ODD, w['wait'] + 0.2, w['door'], 0.42, 1000, 0.3, 0.2, 5)
    [A(Y.pizz(n, 0.4, 0.75), w['door'] + 0.05 + 0.3 * i, 0.62, 0.25 * (-1) ** i, 0.3) for i, n in enumerate((71, 67, 64, 66, 67, 70, 71, 67, 64))]; pad(EM, w['door'], w['hand'], 0.36, 900, 0.3); pad([52, 58, 64], w['hand'], w['close'], 0.46, 1500, 0.4, 0.2, 5); tune(w['hand'] + 0.1, 0.30, high, 0.40, MIRROR); A(Y.choir([64, 67, 71], w['ohm'] - w['close'] + 0.4, 'a', 0.3, 0.5), w['close'], 0.5, rv=0.6); pad(CC, w['close'], w['ohm'], 0.44, 1500, 0.2); pad(BB, w['ohm'], w['len'] + 0.1, 0.46, 1400, 0.3, 0.2, 7); hearts(w['ohm'] + 0.1, w['len'] - 0.2, 0.75)
    # ---- 7. the choice
    m.at('s7'); w = K7; pad(EM, 0.6, w['hand'], 0.36, 900, 0.3); pad(CC, w['hand'], w['power'], 0.46, 1700, 0.3, 0.1); A(Y.rise(0.7, 200, 5200), w['power'] - 0.7, 0.34, rv=0.2); hit(w['power'], CC, 0.9, 1.0); pad(DD + [74], w['power'] + 0.5, w['king'], 0.55, 2600, 0.1, 0.1, 9); A(Y.choir([60, 66, 69, 74], w['king'] - w['power'], 'a', 0.1, 0.2), w['power'], 0.55, rv=0.5); tune(w['power'], 0.2, horn, 0.5, MIRROR)
    pad(AM, w['king'], w['fire'], 0.44, 900, 0.1, 0.3); [A(Y.piano(n, 2.4, 0.5), w['king'] + t, 0.75, 0.1, 0.45) for n, t in ((72, 0.1), (69, 0.6), (64, 1.1))]; pad(CC, w['fire'], w['gone'], 0.44, 1400, 0.2); tune(w['fire'] + 0.05, 0.31, Y.box, 0.7, FLAME, 12, 1.8); pad(FS, w['gone'], w['alone'], 0.42, 1000, 0.2); tune(w['alone'] + 0.05, 0.36, piano, 0.78); pad(EM, w['alone'], w['eyes'], 0.40, 1000, 0.3); pad(BB, w['eyes'], w['len'] + 0.1, 0.50, 2000, 0.6, 0.1, 9)
    # ---- 8. the fire comes home
    m.at('s8'); w = K8; tune(0.05, 0.27, piano, 0.7, GLORY); pad(EM, 0, 1.25, 0.38, 1100, 0.3); pad(CC, 1.25, w['slam'], 0.42, 1500, 0.2); A(Y.rise(0.95, 120, 6000), w['hit'] - 0.95, 0.46, rv=0.2); hit(w['hit'], E1, 1.0, 1.4); A(Y.crash(), w['hit'], 0.45); pad(E1 + [68, 71], w['hit'], w['burst'], 0.58, 2600, 0.1, 0.1, 13); [A(Y.taiko(52, 0.5), t, 0.5 + 0.06 * i, 0, 0.25) for i, t in enumerate(np.arange(w['hit'] + 0.4, w['burst'], 0.17))]
    hit(w['burst'], E1, 1.05, 1.0); A(Y.crash(), w['burst'], 0.5); war(w['burst'], w['bell'], 0.098, [(40, 4), (45, 4), (49, 3), (47, 4)], 0.95); q = (w['bell'] - w['burst']) / 16; ch = [E1, A1, CS, B1]
    for i, c in enumerate(ch): t = w['burst'] + 4 * q * i; pad(c + [c[-1] + 12 - (c[-1] > 62) * 5], t, t + 4 * q, 0.60, 2900, 0.05, 0.15); A(Y.choir([n + 12 if n < 56 else n for n in c], 4 * q, 'a', 0.08, 0.3), t, 0.66, rv=0.5)
    tune(w['burst'], q, horn, 0.66, GLORY); tune(w['burst'], q, high, 0.42, GLORY, 12); tune(w['burst'] + 8 * q, q, horn, 0.66, GLORY); tune(w['burst'] + 8 * q, q, high, 0.42, GLORY, 12)
    pad(A1 + [69], w['bell'], w['ring'], 0.55, 2400, 0.1, 0.2); harp([64, 69, 73, 76, 81, 85], w['bell'] + 0.1, 0.09, 0.5); hit(w['ring'], E1, 1.0, 2.0); pad(E1 + [68, 76], w['ring'], w['len'] + 0.1, 0.55, 2400, 0.05, 0.6); A(Y.choir([64, 68, 71, 76], w['len'] - w['ring'], 'a', 0.1, 0.7), w['ring'], 0.62, rv=0.55); harp([64, 68, 71, 76, 80, 83, 88], w['ring'] + 0.2, 0.12, 0.45)
    # ---- 9. he is not angry
    m.at('s9'); w = K9; pad(E1, 0, w['ohm'], 0.34, 1100, 0.5); tune(0.15, 0.40, X.flute, 0.42, MIRROR, 0, 0.95); pad(CS, w['ohm'], w['say'], 0.36, 1000, 0.3); [A(Y.pizz(n, 0.4, 0.7), w['ohm'] + 0.2 + 0.32 * i, 0.5, 0.2, 0.3) for i, n in enumerate((64, 67, 70, 71))]; pad(CC, w['say'], w['fire'], 0.44, 1300, 0.3); tune(w['say'] + 0.1, 0.33, piano, 0.78, MIRROR); tune(w['say'] + 0.1, 0.33, high, 0.30, MIRROR)
    pad(AM, w['fire'], w['go'], 0.46, 1500, 0.3, 0.2, 5); tune(w['fire'] + 0.1, 0.24, Y.box, 0.65, FLAME[:5], 12, 1.8); pad([52, 53, 58, 64], w['go'], w['len'], 0.48, 1900, 0.6, 0.4, 9); A(Y.choir([64, 65, 70], w['len'] - w['go'], 'a', 0.5, 0.6), w['go'], 0.42, rv=0.6); A(Y.braam(2.0, 40), w['smoke'], 0.55, rv=0.4); hearts(w['smoke'] + 0.8, w['len'] - 0.2, 0.8)
    # ---- 10. a thousand years ago
    m.at('s10'); w = K10; E = TOTAL - SC['s10']; pad(AM, 0, w['past'], 0.38, 1000, 0.5); tune(0.3, 0.44, piano, 0.75); hearts(0.2, 1.2, 0.8, 0.4)
    [(A(Y.glass([n, n + 7], 1.6, 0.03, 0.8, 0.5), w['past'] + t, 0.55, p, 0.55), A(X.harp(n, 1.6), w['past'] + t, 0.7, p, 0.4)) for n, t, p in ((76, 0.08, -.4), (79, 0.58, -.15), (83, 1.18, .15), (86, 1.68, .4))]; pad(EM, w['past'], w['man'], 0.42, 1500, 0.4); pad(CC, w['man'], w['kings'], 0.46, 1700, 0.2); tune(w['past'] + 1.7, 0.27, X.flute, 0.45, FLAME, 0, 0.95); A(Y.choir([60, 64, 67, 71], w['kings'] - w['man'] + 0.3, 'a', 0.4, 0.3), w['man'], 0.5, rv=0.55)
    march(w['kings'], w['tear'], 0.42, 0.75); pad([52, 55, 58, 64], w['kings'], w['steal'], 0.5, 1600, 0.2, 0.1, 6); pad([52, 53, 58, 64, 70], w['steal'], w['tear'] + 0.2, 0.55, 2500, 0.6, 0.03, 13); tune(w['kings'], 0.2, low, 0.55); A(Y.rise(1.2, 130, 5600), w['two'] - 1.3, 0.42, rv=0.2); hit(w['two'] - 0.1, ODD, 1.0, 1.3); A(Y.choir([58, 64, 67, 70], 1.6, 'a', 0.03, 0.5), w['two'] - 0.1, 0.62, rv=0.55)
    pad(ODD, w['silver'] - 0.3, w['other'], 0.42, 1200, 0.2, 0.1, 5); tune(w['silver'] - 0.2, 0.15, lambda n, d: Y.glass([n + 12], d + 0.4, 0.02, 0.4, 0.5), 0.6, MIRROR); A(Y.rise(0.9, 130, 6000), w['you'] - 0.95, 0.4, rv=0.2)
    hit(w['you'], EM, 1.1, 0.9); A(Y.braam(2.2, 40), w['you'], 1.0, rv=0.4); A(Y.choir([64, 67, 71, 76], 2.2, 'a', 0.03, 0.8), w['you'], 0.62, rv=0.55); A(Y.drone(28, w['side'] - w['you'], 0.1, 0.4), w['you'], 0.6); [A(Y.piano(n, 2.4, 0.55), w['who'] + t, 0.75, 0, 0.45) for n, t in ((64, 0.1), (67, 0.6), (71, 1.1), (70, 1.7))]; pad(FS, w['who'], w['side'], 0.42, 1100, 0.4)
    pad(EM, w['side'], w['man2'], 0.44, 1300, 0.2); tune(w['side'] + 0.05, 0.24, horn, 0.42, FLAME); pad(ODD, w['man2'], w['end'], 0.46, 1400, 0.1, 0.1, 6); tune(w['man2'], 0.14, high, 0.40, MIRROR); hit(w['end'], EM, 0.75, 1.4); pad(EM + [71], w['end'], E + 0.1, 0.46, 1700, 0.2, 0.5, 7); tune(w['end'] + 0.35, 0.27, Y.box, 0.75, FLAME[:4] + [(4, 70, 3)], 12, 2.0); A(Y.taiko(40, 1.0), E - 0.75, 0.8, rv=0.35)
    return m.out()


# ================================================================ sound effects
def flames(dur, seed=5):
    """A low fire that breathes, with a few crackles."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 330); x = x / np.abs(x).max() * (0.7 + 0.3 * np.sin(2 * np.pi * 2.3 * t + np.sin(3.1 * t))); c = S.bandpass(r.standard_normal(n).astype(np.float32) * (r.random(n) > 0.9994), 1900, 0.8); return (x + 0.6 * c / (np.abs(c).max() + 1e-6)).astype(np.float32)


def clang(f=880, dur=1.5, seed=1, soft=0.0):
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); x = sum(a * np.sin(2 * np.pi * f * k * (1 + 0.002 * r.standard_normal()) * t + r.uniform(0, 6)) * np.exp(-t * d) for k, a, d in ((1, 1, 3.0), (2.76, .7, 4.5), (5.40, .45, 7), (8.93, .28, 11), (1.51, .3, 3.5))); c = S.highpass(r.standard_normal(n).astype(np.float32), 2500) * np.exp(-t * 70); y = x / np.abs(x).max() + (1 - soft) * 0.8 * c / np.abs(c).max(); return (y * np.minimum(1, t / 0.001) / 1.5).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi, M, F1, F2 = Y.wind(14), Y.murmur(voices=16), flames(9.0), flames(7.0, 9)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def bell(t, g=-2, dur=5.0): P(Y.tower_bell(164.8, dur), t, g, 0, 0.5); P(clang(659, 1.6, 3, 0.5), t, g - 15, 0, 0.5); P(S.thud(0.4), t, g - 10, 0, 0.4)
    def fireball(t, g, pan=0.0, d=1.0, s=1): P(S.whoosh(d, 1800, 220), t, g, pan, 0.3); P(flames(d, s), t, g - 5, pan, 0.2)
    def out(t, g, pan=0.0): P(S.hiss(0.6), t, g, pan, 0.35); P(X.slide_down(900, 240, 0.35), t, g - 8, pan, 0.4)
    # 1
    b.at('s1'); w = K1; bed(Wi, 0, w['len'], -17, 0.1, 0.3); bed(F1, 0, w['b'], -12, 0.1, 0.3); P(S.whoosh(0.8, 300, 1600), w['a'] - 0.4, -14, 0, 0.25); steps(np.arange(w['b'] + 0.1, w['c'], 0.55), -11, 0, 0.3); P(X.rustle(0.4, 5), w['hood'] - 0.25, -8, 0, 0.2); P(S.whoosh(0.5, 300, 2200), w['hood'] - 0.15, -10, 0, 0.25); P(S.impact(1.6, 1.0), w['d'], -5, 0, 0.35); [P(X.swish(0.25), t - 0.08, -10) for t in (w['e'],)]
    # 2
    b.at('s2'); w = K2; bed(Wi, 0, w['mir'], -20); hearts((0.3, 1.1, 1.9), -8); P(Y.ice(0.8, 4), w['mir'], -17, 0, 0.5); P(S.shimmer(1.6, 1500, 26, 4), w['mir'] + 0.1, -19, 0, 0.5); [P(X.bird(k, 2 + k), w['mir'] + t, -25, p, 0.4) for t, p, k in ((0.4, -.5, 1), (1.5, .5, 2))]; P(Y.murmur(1.8, 20, 9), w['back'] + 0.1, -15, 0, 0.2); [P(Y.clunk(1.3, 0.4), w['back'] + t, -16, p, 0.3) for t, p in ((0.15, -.4), (0.4, .3))]; P(X.rustle(0.4, 7), w['king'] + 0.7, -13); P(X.swish(0.4), w['away'], -14)
    bed(Wi, w['shout'], w['len'], -18, 0.2, 0.3); P(S.whoosh(0.5, 400, 2600), w['point'] + 0.02, -9, 0, 0.25); P(X.creak(0.8, 60, 5), w['bell'] + 0.05, -14, 0, 0.45); bell(w['ring'], -2, 4.2); P(S.whoosh(0.8, 160, 1400), w['burn'], -7, 0, 0.25); bed(F2, w['burn'] + 0.1, w['last'], -8, 0.2, 0.1); P(S.impact(1.6, 1.0), w['last'], -6, 0, 0.35); hearts((w['last'] + 0.55, w['last'] + 1.15), -7)
    # 3
    b.at('s3'); w = K3; bed(Wi, 0, w['bell'], -22); P(S.shimmer(1.8, 1300, 30, 6), w['hand'] + 0.05, -17, 0, 0.45); P(X.rustle(0.3, 3), w['king'] + 0.4, -15); steps((w['king'] + 0.7, w['king'] + 1.25), -12, 0.2); steps((w['front'] + 0.1, w['front'] + 0.5), -8); P(X.creak(0.6, 62, 6), w['bell'], -15, 0, 0.45); bell(w['ring'], -3, 3.4)
    P(S.rumble_rise(1.2), w['rain'] - 0.7, -8, 0, 0.3); [fireball(w['rain'] + 0.05 + 0.17 * i, -9, 0.7 * np.sin(2.3 * i), 1.0, i + 1) for i in range(9)]; P(S.whoosh(0.5, 300, 3400), w['up'] - 0.05, -5, 0, 0.2); P(S.impact(1.6, 1.0), w['up'] + 0.12, -5, 0, 0.35); P(Y.suck(1.3, True), w['up'] + 0.1, -6, 0, 0.3); P(Y.suck(1.4, True), w['wide'], -4, 0, 0.3); P(S.shimmer(2.0, 900, 40, 9), w['up'] + 0.2, -14, 0, 0.45); P(S.pop(500, 1200, 0.1), w['gone'], -8, 0, 0.3); P(S.shimmer(1.2, 1800, 26, 2), w['gone'], -14, 0, 0.5)
    # 4
    b.at('s4'); w = K4; P(Y.cheer(3.0, 30, 8), 0.0, -9, 0, 0.25); [(fireball(t - 0.35, -9, p, 0.6, 5), P(Y.suck(0.5, True), t, -7, p, 0.3), P(S.pop(500, 1200, 0.1), t + 0.42, -11, p, 0.3)) for t, p in ((w['one'], -.3), (w['two'], .3))]; [out(w['city'] + 0.12 + 0.24 * i, -13 + 0.4 * i, 0.7 * np.sin(2.1 * i)) for i in range(9)]; bed(Wi, w['city'], w['len'], -18, 0.8, 0.3); P(X.creak(0.6, 58, 7), w['bell'] + 0.1, -15, 0, 0.45); bell(w['ring'], -3, 4.2)
    P(X.rustle(0.5, 4), w['fall'] + 0.35, -8); P(S.thud(0.5), w['fall'] + 0.62, -4, 0, 0.3); P(clang(1100, 1.0, 5, 0.7), w['fall'] + 0.66, -15, 0.2, 0.4); P(Y.ice(1.2, 8), w['fall'] + 1.1, -14, 0, 0.4); hearts(np.arange(w['fall'] + 0.9, w['len'] - 0.3, 1.05), -7); P(S.shimmer(2.0, 1100, 34, 3), w['thread'] + 0.1, -17, 0, 0.5); bed(F1, w['hall'], w['len'], -13, 0.3, 0.4); P(S.hiss(1.4), w['hall'] + 0.5, -17, 0, 0.4)
    # 5
    b.at('s5'); w = K5; bed(Wi, 0, w['back'], -23); hearts(np.arange(0.2, w['back'], 0.92), -5); P(X.rustle(0.3, 6), 0.2, -14); P(flames(3.2, 3), w['palm'], -17, 0, 0.2); P(S.shimmer(1.6, 1700, 24, 7), w['palm'] + 0.1, -18, 0, 0.5); fireball(w['back'] + 0.1, -10, -0.3, 1.6, 7); P(Y.suck(1.0, True), w['back'] + 0.9, -9, 0, 0.3); hearts((w['all'] + 0.1, w['all'] + 0.5), -4); P(Y.suck(1.2, True), w['suck'] - 0.35, -2, 0, 0.35); P(S.impact(1.8, 1.0), w['suck'], -4, 0, 0.35); [out(w['suck'] + 0.1 + 0.13 * i, -14, 0.7 * np.sin(2.1 * i)) for i in range(7)]; P(S.rumble_rise(1.2), w['suck'] - 0.1, -10, 0, 0.3)
    bed(Wi, w['man'], w['orbs'], -18); P(X.swish(0.4), w['man'] + 0.2, -14); [P(S.shimmer(0.9, 1000 + 260 * i, 16, 20 + i), w['orbs'] + 0.1 + 0.33 * i, -14, 0.4 * (-1) ** i, 0.45) for i in range(4)]; P(S.impact(1.4, 0.8), w['face'], -8, 0, 0.4); hearts((w['face'] + 0.4, w['face'] + 1.0), -5)
    # 6
    b.at('s6'); w = K6; steps(np.arange(0.02, w['wait'] - 0.1, 0.22), -7, 0, 0.4); bed(F2, w['wait'] - 0.2, w['door'], -15, 0.3, 0.1); P(S.whoosh(0.5, 200, 1200), w['wait'] - 0.1, -13, 0, 0.35); P(X.rustle(0.4, 8), w['wait'] + 0.8, -13, 0, 0.3); steps(np.arange(w['door'] + 0.15, w['hand'] - 0.1, 0.42), -9, 0, 0.3); [P(Y.clunk(1.2, 0.4), w['door'] + 0.45 + 0.1 * i, -13, p, 0.35) for i, p in enumerate((-.4, .4))]; bed(F2, w['hand'], w['len'], -16, 0.2, 0.2); P(X.swish(0.45, 300, 900), w['hand'] + 0.1, -11, 0.2, 0.3); P(Y.sparkle(1.4, 1500, 26, 3), w['close'] + 0.1, -21, 0, 0.5); hearts(np.arange(w['ohm'] + 0.1, w['len'] - 0.2, 0.75), -6)
    # 7
    b.at('s7'); w = K7; bell(0.75, -2, 3.6); P(X.creak(0.5, 60, 8), 0.1, -15, 0, 0.45); bed(F2, w['hand'], w['power'], -16, 0.2, 0.1); P(X.swish(0.5, 300, 900), w['hand'] + 0.2, -13); P(S.transform(True), w['power'] - 0.05, -13, 0, 0.35); P(S.impact(1.6, 1.0), w['power'], -6, 0, 0.35); bed(S.shimmer(1.6, 900, 40, 5), w['power'], w['king'], -14, 0.1, 0.1); bed(Wi, w['king'], w['fire'], -14, 0.1, 0.1); hearts((w['king'] + 0.4,), -10); P(X.swish(0.3), w['fire'] + 0.1, -14); P(flames(1.5, 4), w['gone'] - 0.1, -16, 0, 0.3); out(w['gone'] + 0.5, -10); bed(Wi, w['alone'], w['len'], -19); steps((w['alone'] + 0.2, w['alone'] + 0.9), -16, 0, 0.55); hearts((w['eyes'] + 0.1, w['eyes'] + 0.75), -5)
    # 8
    b.at('s8'); w = K8; hearts((0.1, 0.9, 1.7), -6); P(flames(1.4, 5), 0, -17, 0, 0.25); P(S.whoosh(0.7, 300, 3200), w['slam'] + 0.1, -6, 0, 0.2); P(S.impact(2.0, 1.2), w['hit'], 1, 0, 0.4); P(S.whoosh(1.4, 160, 1500), w['hit'], -4, 0, 0.3); bed(F1, w['hit'], w['out'], -4, 0.05, 0.1); P(S.rumble_rise(1.6), w['burst'] - 1.6, -5, 0, 0.3); P(S.impact(2.4, 1.2), w['burst'], 2, 0, 0.45); P(X.cracks(1.2, 5), w['burst'] + 0.02, -6, 0, 0.35); P(S.whoosh(1.6, 200, 2600), w['burst'], -4, 0, 0.3); bed(F1, w['burst'], w['len'], -9, 0.1, 0.6)
    [(P(S.whoosh(0.45, 260, 1900), w['wave'] + 0.05 + 0.19 * i, -9, 0.7 * np.sin(2.1 * i), 0.3), P(S.shimmer(0.6, 1200, 12, 30 + i), w['wave'] + 0.08 + 0.19 * i, -17, 0.7 * np.sin(2.1 * i), 0.4)) for i in range(10)]; P(Y.murmur(2.3, 24, 12), w['flee'], -9, 0, 0.25); steps(np.arange(w['flee'] + 0.05, w['bell'], 0.11), -11, 0, 0.3); [P(Y.clunk(0.9 + 0.2 * (i % 3), 0.5), w['flee'] + 0.2 + 0.31 * i, -15, 0.7 * np.sin(1.7 * i), 0.3) for i in range(7)]; bell(w['ring'], 0, 5.0); P(Y.cheer(2.4, 30, 9), w['ring'] - 0.9, -11, 0, 0.35)
    # 9
    b.at('s9'); w = K9; bed(F1, 0, w['go'] + 0.4, -14, 0.4, 0.4); steps((0.5, 1.2), -15, 0.3, 0.4); P(X.rustle(0.3, 3), w['ohm'] + 0.2, -16); P(X.rustle(0.3, 5), w['say'] + 0.2, -16); P(S.whoosh(0.8, 200, 900), w['fire'], -13, 0, 0.3); P(S.whoosh(1.7, 1400, 180), w['go'] + 0.1, -7, 0.3, 0.35); P(Y.suck(0.9, True), w['smoke'] + 0.1, -9, 0.3, 0.4); P(S.hiss(1.6), w['smoke'], -14, 0.3, 0.4); steps((w['smoke'] - 0.1, w['smoke'] + 0.2), -9, -0.2, 0.35); P(X.swish(0.3), w['smoke'] + 0.05, -12)
    # 10
    b.at('s10'); w = K10; E = TOTAL - SC['s10']; bed(Wi, 0, w['past'], -22); P(X.rustle(0.4, 3), w['wake'] - 0.1, -14); P(X.gulp(), w['wake'] + 0.05, -18, 0, 0.3); P(S.whoosh(0.7, 300, 2600), w['past'] - 0.4, -10, 0, 0.4); P(S.whoosh(0.5, 200, 1500), w['past'] + 0.08, -10, -.4, 0.3); P(S.water_blast(0.7), w['past'] + 0.58, -17, -.15, 0.3); P(S.whoosh(0.7, 700, 3000), w['past'] + 1.18, -13, .15, 0.35); P(S.thud(0.5), w['past'] + 1.68, -7, .4, 0.3); P(X.cracks(0.4, 3), w['past'] + 1.7, -14, .4, 0.3); P(S.shimmer(1.8, 900, 34, 8), w['man'] - 0.3, -14, 0, 0.5)
    steps(np.arange(w['kings'] + 0.05, w['steal'], 0.2), -10, 0, 0.35); P(Y.suck(1.4, True), w['steal'] - 0.1, -6, 0, 0.35); bed(S.shimmer(1.6, 800, 40, 6), w['steal'], w['tear'], -13, 0.2, 0.1); P(S.zap(1.1, 3), w['tear'] + 0.1, -8, 0, 0.3); P(X.tear(1.0, 1.0, 9), w['tear'] + 0.2, -7, 0, 0.3); P(S.impact(2.0, 1.1), w['two'] - 0.1, -1, 0, 0.45); P(X.swish(0.35), w['silver'] - 0.1, -12, -0.2, 0.3); P(Y.suck(0.7, True), w['you'] - 0.65, -8, 0, 0.35); P(S.impact(2.2, 1.2), w['you'], 1, 0, 0.45); hearts((w['you'] + 0.5, w['you'] + 1.2, w['you'] + 1.9, w['you'] + 2.6), -6); bed(Wi, w['who'], E, -20, 0.5, 0.4)
    P(X.rustle(0.3, 4), w['side'] + 0.4, -16); P(X.swish(0.3), w['man2'] - 0.05, -11); hearts(np.arange(w['end'] + 0.1, E - 0.5, 0.8), -7); P(X.swish(0.25), w['end'] + 1.05, -14)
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
    rel = lambda n: (AUD / n)
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made, see build_audio.py; the end lies after the film so that the last note is not faded)\n0,{TOTAL + 2},{rel("music.wav")},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db (self-made, see build_audio.py)\n0,{rel("sfx_bed.wav")},-5\n')
    if '--no-mix' in sys.argv: return
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tail', '0', '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)
    print(f'total {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
