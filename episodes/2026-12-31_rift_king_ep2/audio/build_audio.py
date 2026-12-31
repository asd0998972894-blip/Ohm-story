"""Rift king, episode 2: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-31_rift_king_ep2/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/rift_king_ep2/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
The tunes and the finger snap are those of episode 1 on purpose (a hidden hint, nobody says it): SWING in E major is the old house and Ohm, KING is the
same tune in E minor. New here: water, the cart, the padlock, the great fireball.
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
ENG = ROOT / 'engine/episodes/rift_king_ep2'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, [1,2,3,4,5,6,7,8].map((i) => k['K' + i])]))"]))
K1, K2, K3, K4, K5, K6, K7, K8 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N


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
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                    # the gallop of episode 1
        for i, t in grid(t0, t1, e):
            s = i % 6; r, third = bars[(i // 12) % len(bars)]; p = (0, 12, 7, third + 12, 7, 12)[s]; ac = s in (0, 3)
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(50 if s == 0 else 62, 0.45), t, 0.65 * g, 0, 0.2); A(S.bass(r - 12, e * 2.6, 620), t, 0.50 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 3: A(Sn, t, 0.42 * g, 0.05, 0.2)
            if drums and s in (2, 5): A(Ht, t, 0.22 * g, 0.4)
    def groove(t0, t1, e, bars, g=0.8, full=lambda i: 1.0):                                          # training: light plucks in fours, the drums come in later
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 16) % len(bars)]; f = full(i); p = (0, 7, 12, third + 12, 7, 12, third + 12, 7)[s]
            A(Y.pizz(r + 12 + p, 0.32, 0.85 if s in (0, 3, 6) else 0.55), t, 0.55 * g, 0.3 * (-1) ** i, 0.2)
            if s in (0, 3, 6): A(S.bass(r - 12 if r > 45 else r, e * 2.2, 520), t, 0.45 * g, 0, 0.03)
            if s in (0, 4): A(K, t, 0.6 * g * f, rv=0.03)
            if s == 4: A(S.clap(), t, 0.22 * g * f, 0.05, 0.2)
            if s % 2: A(Ht, t, 0.16 * g * f, 0.4)
    def march(t0, t1, p, g=0.7, root=40): [(A(Y.taiko(44 if i % 2 == 0 else 50, 1.0), t, g * (1 if i % 2 == 0 else 0.65), 0, 0.35), i % 2 == 0 and A(S.bass(root - 12, p * 1.2, 320), t, 0.5 * g, 0, 0.05)) for i, t in grid(t0, t1, p)]
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def beats(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def keys(ns, g=0.7, d=2.2): [A(Y.piano(n, d, 0.5), t, g, 0.1, 0.45) for n, t in ns]
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1700, 0.05, 0.12)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95)
    EM, CC, AM, B7, GG, DD = [40, 52, 55, 59, 64], [48, 55, 60, 64], [45, 52, 57, 60], [47, 54, 57, 63], [43, 55, 59, 62], [50, 57, 62, 66]
    EE, AA, BB, CM = [40, 52, 56, 59, 64], [45, 52, 57, 61], [47, 54, 59, 63], [49, 56, 61, 64]
    ODD = [40, 52, 58, 64]
    # ---- 1. one snap, anywhere - but one place
    m.at('s1'); w = K1; groove(0.05, w['but'], 0.125, [(40, 4), (45, 4)], 1.05); pad(EE + [68], 0, w['but'], 0.50, 2300, 0.05, 0.1); tune(0.1, 0.20, X.flute, 0.45, SWING, 12, 0.95); harp([64, 68, 71, 76, 80, 83], w['snap'], 0.04, 0.5); harp([69, 73, 76, 81, 85, 88], w['hill'], 0.04, 0.45); A(Y.piano(64, 2.0, 0.5), w['but'], 0.6, 0, 0.45)
    A(Y.drone(28, w['len'] - w['but'], 0.4, 0.4), w['but'], 0.6); pad(ODD, w['black'], w['there'], 0.50, 1300, 0.4, 0.05, 7); A(Y.rise(0.9, 140, 4200), w['there'] - 0.9, 0.30, rv=0.2); hit(w['there'], EM, 0.8, 1.3); aah([52, 59, 64, 67], w['there'], w['len'] + 0.1, 0.52, 0.1); pad(EM + [67], w['there'], w['len'] + 0.1, 0.5, 1500, 0.1, 0.4, 6); tune(w['there'] + 0.4, 0.38, low, 0.60, KING)
    # ---- 2. seven nights
    m.at('s2'); w = K2; run(0, w['shut'], 0.125, [(40, 3), (48, 4)], 0.75); pad(EM + [67, 71], 0, w['shut'], 0.54, 2400, 0.05, 0.05, 11); A(Y.rise(0.9, 160, 5000), w['shut'] - 0.92, 0.34, rv=0.2); hit(w['shut'], EM, 0.95, 1.1); pad(EM, w['shut'] + 0.4, w['say'], 0.38, 900, 0.4, 0.2); keys([(64, w['late'] - 0.1), (72, w['late'] + 0.4)], 0.65)
    hit(w['say'], ODD, 0.75, 0.9); A(Y.braam(1.8, 40), w['say'], 0.55, rv=0.4); pad(ODD, w['say'], w['seven'], 0.46, 1100, 0.3, 0.1, 6); aah([52, 58, 64], w['moon'], w['seven'], 0.44, 0.5); tune(w['say'] + 0.9, 0.36, low, 0.58)
    [A(X.harp(76 + n, 1.6), w['seven'] + 0.12 + 0.12 * i, 0.55, 0.4 * np.sin(i), 0.4) for i, n in enumerate((0, 3, 7, 8, 7, 3, 12))]; pad(CC, w['seven'], w['home'], 0.44, 1300, 0.2); pad(CM, w['home'], w['lock'], 0.40, 1300, 0.4); pad(AA, w['lock'], w['train'], 0.40, 1200, 0.4); tune(w['home'] - 0.1, 0.46, Y.box, 0.78, SWING, 12, 1.9); tune(w['home'] - 0.1, 0.46, piano, 0.55, SWING)
    groove(w['train'], w['len'] - 0.02, 0.125, [(40, 3)], 0.8, lambda i: min(1, 0.4 + i * 0.05)); pad(EM + [67], w['train'], w['len'] + 0.1, 0.46, 1900, 0.4, 0.1)
    # ---- 3. training
    m.at('s3'); w = K3; Q = 0.125; groove(0, w['ten'] - 0.05, Q, [(40, 4), (45, 4)], 1.0); pad(EE, 0, w['pond'], 0.42, 1900, 0.1, 0.1); pad(AA, w['pond'], w['cart'], 0.40, 1700, 0.1); pad(BB, w['cart'], w['ten'], 0.44, 1900, 0.2, 0.05); tune(0.15, 0.25, lambda n, d: Y.pizz(n, 0.4, 0.8), 0.75, SWING, 12); tune(w['cart'] + 0.02, 0.24, X.flute, 0.46, SWING, 12, 0.95); [A(Y.pizz(n, 0.5, 0.8), w['wet'] - 0.05 + 0.12 * i, 0.6, 0.2, 0.3) for i, n in enumerate((71, 66, 64))]; hit(6.57, EE, 0.5, 0.4)
    pad(CC, w['ten'], w['dark'], 0.46, 1500, 0.2, 0.05, 5); A(Y.drone(28, w['rule'] - w['dark'] + 0.4, 0.2, 0.4), w['dark'], 0.65); pad(ODD, w['dark'], w['rule'], 0.48, 1100, 0.2, 0.2, 6); keys([(76, w['dark'] + 0.1), (70, w['dark'] + 0.55)], 0.55); groove(w['rule'], w['big'] - 0.05, Q, [(40, 3), (48, 4)], 0.9); pad(EM, w['rule'], w['see'], 0.42, 1500, 0.2); pad(CC + [67], w['see'], w['big'], 0.46, 1900, 0.2)
    run(w['big'], w['drain'], Q, [(40, 3), (43, 4)], 0.75); pad(EM + [67, 71], w['big'], w['drain'], 0.54, 2400, 0.5, 0.05, 10); tune(w['big'] + 0.1, 0.32, brass, 0.52, SWING); hit(w['wide'], EE, 0.75, 1.0); aah([52, 59, 64, 68], w['wide'], w['drain'], 0.45, 0.2); pad(AM, w['drain'], w['out'], 0.46, 1300, 0.1, 0.1, 5); [A(Y.piano(n, 1.6, 0.5), w['drain'] + 0.1 + 0.32 * i, 0.6, 0, 0.4) for i, n in enumerate((76, 74, 72, 71, 69, 67, 64))]; beats(w['out'], w['five'] - 0.2, 0.7, 0.55)
    march(w['five'], w['moon'] - 0.1, 0.40, 0.65); pad(ODD, w['five'], 23.3, 0.46, 1500, 0.3, 0.05, 7); pad([41, 53, 59, 65], 23.3, w['moon'], 0.50, 1900, 0.2, 0.05, 9); tune(w['five'] + 0.1, 0.26, low, 0.55, SWING[:6]); A(Y.rise(1.1, 140, 5000), w['moon'] - 1.1, 0.34, rv=0.2); hit(w['moon'], EM, 0.85, 1.5); aah([52, 59, 64, 67, 71], w['moon'], w['len'] + 0.1, 0.55, 0.1); pad(EM + [67], w['moon'], w['len'] + 0.2, 0.52, 1800, 0.05, 0.4, 7); tune(w['moon'] + 0.4, 0.30, Y.box, 0.65, KING, 12, 1.9)
    # ---- 4. the sound from the house
    m.at('s4'); w = K4; pad(EM, 0, w['calm'], 0.44, 1200, 0.4, 0.02, 6); beats(0.1, w['calm'] - 0.1, 0.75, 0.55); A(Y.glass([76, 77], 2.2, 0.6, 0.4, 0.5), w['up'] - 0.4, 0.42, rv=0.6); A(Y.drone(28, w['snap'] - w['calm'] + 0.3, 0.8, 0.2), w['calm'], 0.40)      # then the music holds its breath
    pad([52, 53, 58, 64], w['snap'] + 0.35, w['king'], 0.50, 1900, 0.8, 0.02, 12); beats(w['snap'] + 0.5, w['king'] - 0.2, 0.55, 0.65); hit(7.12, ODD, 1.0, 1.4); A(Y.braam(2.2, 40), 7.12, 0.90, rv=0.35); aah([52, 58, 64, 70], 7.12, w['face'], 0.55, 0.1); march(7.7, w['face'], 0.62, 0.7); tune(7.9, 0.34, low, 0.70); pad(ODD, 7.6, w['face'], 0.46, 1200, 0.3, 0.1, 6)
    pad(EM, w['face'], w['was'], 0.42, 1000, 0.3); tune(w['face'] + 0.1, 0.40, piano, 0.68, KING); pad([52, 58, 64], w['was'], w['len'] + 0.1, 0.42, 1000, 0.4, 0.2); tune(w['was'] - 0.1, 0.42, Y.box, 0.85, SWING, 12, 1.9); beats(w['was'] + 0.3, w['len'] - 0.6, 0.9, 0.55); A(Y.rise(0.8, 160, 5000), w['len'] - 0.8, 0.34, rv=0.2)
    # ---- 5. the fire comes back
    m.at('s5'); w = K5; run(0, w['his'], 0.108, [(40, 3), (45, 3)], 1.0); pad(EM + [67, 71], 0, w['his'], 0.56, 2700, 0.05, 0.03, 12); hit(w['snap'], EE, 0.8, 0.4); hit(2.09, EE, 0.85, 0.7); pad(ODD, w['his'], w['burst'], 0.55, 2300, 0.2, 0.01, 14); hit(3.85, ODD, 0.95, 0.5); hit(w['burst'], EM, 1.05, 0.9); A(Y.crash(), w['burst'], 0.35, rv=0.3); beats(5.2, w['fire'], 0.45, 0.6)
    march(w['fire'], w['plan'], 0.35, 1.0); aah([52, 58, 64, 70], w['fire'], w['plan'], 0.6, 0.2); pad([40, 52, 53, 58, 64], w['fire'], w['plan'], 0.58, 2300, 0.4, 0.02, 13); tune(w['fire'] + 0.05, 0.21, low, 0.70); A(Y.braam(1.8, 35), w['fire'], 0.85, rv=0.35)
    run(w['plan'], w['drop'], 0.104, [(40, 4), (45, 4), (47, 4)], 1.05); pad(EE + [68, 71], w['plan'], w['drop'], 0.56, 2700, 0.2, 0.05, 12); tune(w['plan'] + 0.05, 0.30, brass, 0.64, SWING); hit(9.12, EE, 0.9, 0.5); pad(BB + [66, 71], w['drop'], w['hit'], 0.60, 2700, 0.1, 0.02, 14); [A(Y.taiko(48, 0.5), t, 0.45 + 0.07 * i, 0, 0.25) for i, t in enumerate(np.arange(w['drop'] + 0.1, w['hit'] - 0.1, 0.13))]; A(Y.rise(1.2, 140, 6000), w['hit'] - 1.2, 0.42, rv=0.2)
    hit(w['hit'], EE, 1.15, 1.8); A(Y.crash(), w['hit'], 0.45, rv=0.3); aah([56, 59, 64, 68, 71, 76], w['hit'], w['len'] + 0.2, 0.7, 0.03, 0.6); pad(EE + [68, 71], w['hit'], w['len'] + 0.2, 0.55, 2600, 0.03, 0.4)
    # ---- 6. the friends or the town
    m.at('s6'); w = K6; run(0, w['mad'], 0.115, [(40, 4)], 0.75); pad(EE, 0, w['mad'], 0.48, 2000, 0.05, 0.05); tune(0.2, 0.30, brass, 0.48, SWING); pad(ODD, w['mad'], w['rip'], 0.52, 1700, 0.1, 0.02, 9); hit(w['rip'], ODD, 1.0, 1.0); A(Y.braam(2.0, 40), w['rip'], 0.8, rv=0.35); A(Y.braam(2.4, 35), w['disc'], 0.95, rv=0.35); march(w['disc'], w['inside'], 0.50, 1.0); aah([52, 53, 58, 64], w['disc'], w['inside'], 0.60, 0.3); tune(w['disc'] + 0.2, 0.28, low, 0.70)
    pad(CC, w['inside'], w['ten'], 0.46, 1500, 0.3); pad(EE + [68], w['ten'], w['power'], 0.52, 2000, 0.3, 0.2, 5); aah([56, 59, 64, 68], w['ten'], w['power'], 0.50, 0.4); tune(w['inside'] + 0.6, 0.40, Y.box, 0.65, SWING[:5], 12, 1.8); harp([64, 68, 71, 76, 80, 83], w['ten'], 0.06, 0.45); tune(w['ten'] + 0.15, 0.38, X.flute, 0.50, SWING, 12, 0.95)
    A(Y.drone(28, w['city'] - w['power'] + 0.5, 0.2, 0.4), w['power'], 0.6); beats(w['power'] + 0.1, w['city'], 0.62, 0.65); pad(EM, w['power'], w['city'], 0.40, 1000, 0.3); pad(AM + [64], w['city'], w['press'], 0.50, 1700, 0.2, 0.1, 6); march(w['press'], w['lose'], 0.40, 0.95); pad(ODD, w['press'], w['lose'], 0.54, 1900, 0.1, 0.05, 11); pad(CC + [67], w['lose'], w['faces'], 0.50, 1900, 0.2, 0.1, 7); keys([(76, w['lose'] + 0.1), (74, w['lose'] + 0.6), (72, w['lose'] + 1.1), (71, w['lose'] + 1.7)], 0.72)
    pad([45, 52, 57, 60, 64], w['faces'], w['turn'], 0.50, 1600, 0.2, 0.1); [A(Y.piano(n, 1.8, 0.55), w['faces'] + d, 0.75, 0, 0.45) for n, d in ((69, 0), (72, .40), (76, .78), (71, 1.12))]; pad([47, 54, 57, 63, 66, 71], w['turn'], w['hand'] + 0.25, 0.56, 2300, 0.7, 0.04, 12); beats(w['turn'], w['hand'], 0.5, 0.7); A(Y.rise(1.2, 140, 5200), w['hand'] - 0.98, 0.34, rv=0.2)
    hit(w['snap'], EE, 1.0, 0.7)                                                                    # nothing but a heart before this one
    # ---- 7. the widest circle
    m.at('s7'); w = K7; hit(0, EE, 1.0, 1.2); run(0.05, w['burst'], 0.108, [(40, 4), (45, 4), (49, 3), (47, 4)], 1.0); pad(EE + [68, 71], 0, w['wide'], 0.60, 2700, 0.03, 0.1, 9); aah([52, 59, 64, 68, 71], 0.1, w['wide'] + 0.2, 0.62, 0.2); tune(0.35, 0.36, brass, 0.70, SWING); pad(AA + [64, 69], w['wide'], w['push'], 0.60, 2700, 0.05, 0.1, 9); pad(BB + [66, 71], w['push'], w['burst'], 0.64, 2900, 0.1, 0.02, 14); aah([57, 61, 64, 69, 73], w['wide'], w['burst'], 0.64, 0.1); hit(w['wide'], AA, 0.85, 1.0, 45); A(Y.rise(1.3, 140, 6200), w['burst'] - 1.3, 0.44, rv=0.2)
    hit(w['burst'], EE, 1.2, 1.8); A(Y.crash(), w['burst'], 0.5, rv=0.3); aah([56, 59, 64, 68, 71, 76], w['burst'], w['king'] + 0.5, 0.72, 0.03, 0.7); pad(EE + [68, 71], w['burst'], w['king'], 0.56, 2600, 0.03, 0.4); pad(EM, w['king'], 9.0, 0.46, 1200, 0.3, 0.2, 5); tune(w['king'] + 0.1, 0.33, low, 0.58); hit(w['shut'], EM, 0.8, 1.0); pad(AM, w['shut'] + 0.5, w['fall'] + 0.6, 0.40, 1000, 0.3)
    pad(CC, w['fall'] + 0.4, w['alone'], 0.40, 1000, 0.4); pad(AM, w['alone'], 14.8, 0.40, 1000, 0.4); pad(EM, 14.7, w['len'] + 0.3, 0.40, 900, 0.4, 0.5); tune(w['fall'] + 0.1, 0.56, piano, 0.82, KING); tune(w['fall'] + 0.1, 0.56, lambda n, d: Y.strings([n], d, 3000, 0.10, 0.15), 0.34, KING)
    # ---- 8. they heard a snap
    m.at('s8'); w = K8; pad(AA, 0, w['smile'], 0.40, 1300, 0.3); keys([(69, 0.2), (68, 0.75), (64, 1.3)], 0.65); pad(EE + [68], w['smile'], w['power'], 0.46, 1700, 0.4); tune(w['smile'] + 0.5, 0.42, Y.box, 0.72, SWING, 12, 1.9); harp([64, 68, 71, 76, 80], 2.55, 0.07, 0.45); pad(CM, w['power'], 5.1, 0.46, 1700, 0.3); pad(AA + [64], 5.0, w['seen'], 0.50, 2000, 0.3); groove(w['power'], w['seen'], 0.25, [(49, 3), (45, 4)], 0.6, lambda i: 0.4)
    pad(ODD, w['seen'], w['full'], 0.50, 1500, 0.1, 0.05, 7); aah([52, 58, 64], w['seen'], w['full'], 0.50, 0.2); A(Y.rise(0.6, 180, 4600), w['full'] - 0.6, 0.30, rv=0.2); hit(w['full'], EE, 0.6, 0.6); run(w['full'], w['hand'] + 0.05, 0.125, [(40, 4), (45, 4)], 0.7); pad(EE + [68, 71], w['full'], w['hand'], 0.52, 2300, 0.2, 0.05, 6); tune(w['full'] + 0.05, 0.28, brass, 0.56, SWING); pad(BB + [66, 71], w['hand'], w['dark'] - 0.03, 0.58, 2700, 0.3, 0.01, 13); A(Y.rise(0.8, 160, 5600), w['dark'] - 0.8, 0.36, rv=0.15)
    A(Y.drone(28, w['last'] - w['dark'], 0.5, 0.5), w['dark'], 0.55); beats(w['dark'] + 0.4, w['up'] - 0.4, 0.8, 0.55); aah([52, 59, 64], w['dark'] + 0.3, w['up'], 0.34, 0.8); hit(w['up'], EM, 0.55, 0.9); pad([52, 59, 64, 68], w['up'], 15.0, 0.50, 1900, 0.4, 0.2); pad(AA + [64, 69], 14.95, 15.8, 0.52, 2100, 0.2, 0.1, 6); pad(BB + [66, 71], 15.75, w['last'] - 0.03, 0.58, 2700, 0.2, 0.01, 13); tune(w['up'] + 0.1, 0.38, X.flute, 0.50, SWING, 12, 0.95); tune(w['up'] + 0.1, 0.38, Y.box, 0.62, SWING, 12, 1.8); A(Y.rise(1.2, 140, 6000), w['last'] - 1.22, 0.40, rv=0.15)
    E = TOTAL - SC['s8']; hit(w['last'] + 0.03, EE, 1.1, 1.5); aah([56, 59, 64, 68, 71, 76], w['last'] + 0.05, E, 0.62, 0.05, 0.5); harp([64, 68, 71, 76, 80, 83, 88], w['last'] + 0.1, 0.07, 0.5); A(Y.box(88, 1.2, 0.7), E - 0.8, 0.6, 0.1, 0.5)
    return m.out()


# ================================================================ sound effects
def splash(dur=1.4, seed=3):
    """Somebody falls into a pond."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = 1.0 * S.lowpass(r.standard_normal(n).astype(np.float32), 900) * np.exp(-t * 7) * 3 + 0.5 * S.bandpass(r.standard_normal(n).astype(np.float32), 2600, 0.7) * np.exp(-t * 4.5) * (1 - np.exp(-t * 60))
    for h in r.uniform(0.25, dur - 0.25, 16): S.place(x, S.sine(S.glide(r.uniform(420, 800), r.uniform(900, 1700), 0.06), 0.06) * S.env_exp(int(0.06 * SR), 0.02), h, r.uniform(0.05, 0.16))
    return (x / np.abs(x).max() * env(n, 0.002, 0.3)).astype(np.float32)


def fireball(dur, seed=5):
    """A sun that breathes: deep roar with crackle, growing."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 260); x = x / np.abs(x).max() * (0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * t + np.sin(5 * t))); c = S.bandpass(r.standard_normal(n).astype(np.float32) * (r.random(n) > 0.999), 1700, 0.7); return ((x + 0.45 * c / (np.abs(c).max() + 1e-6)) * (0.45 + 0.55 * t / dur) * env(n, 0.1, 0.06)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]; FS = finger_snap()
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def snap(t, g=0.0, pan=0.0, rv=0.55): P(FS, t, g, pan, rv)
    def crickets(t0, t1, g=-27): [P(X.cricket(1.4, 3 + i), t, g, 0.5 * (-1) ** i, 0.3) for i, t in enumerate(np.arange(t0, t1 - 0.8, 1.6))]
    # 1
    b.at('s1'); w = K1; bed(M, 0, w['hill'], -27, 0.02, 0.1); snap(w['snap'], 0); P(dome(1.0), w['snap'] + 0.05, -9, 0, 0.3); P(Y.suck(0.4, True), w['sky'] - 0.35, -11, 0, 0.3); P(S.pop(700, 160, 0.14), w['sky'], -9, 0, 0.4); P(S.whoosh(0.6, 400, 2600), w['sky'], -10, 0.2); P(S.pop(700, 160, 0.14), w['hill'], -8, 0, 0.4); P(S.whoosh(0.5, 2600, 400), w['hill'] - 0.15, -10); P(S.thud(0.4), w['hill'] + 0.35, -10); snap(w['but'] + 0.12, -3); P(dome(1.8), w['black'], -7, 0, 0.45); P(Y.suck(1.1, True), w['black'] + 0.3, -13, 0, 0.35); P(S.impact(1.6, 0.9), w['there'], -4, 0, 0.45); P(chain(2.4, 3, 18), w['there'] + 0.1, -9, 0, 0.45); bed(Wi, w['black'], w['len'], -17, 0.4, 0.3); hearts((w['there'] + 0.9, w['there'] + 1.8), -8)
    # 2
    b.at('s2'); w = K2; bed(Wi, 0, w['shut'], -13, 0.05, 0.3); P(chain(2.0, 7, 36), 0.1, -8, 0, 0.35); steps(np.arange(0.1, w['shut'], 0.18), -9); P(S.rumble_rise(1.5), w['shut'] - 1.6, -7, 0, 0.3); P(Y.suck(1.2, True), w['shut'] - 1.25, -8, 0, 0.35); P(thunder(1.9, 24), w['shut'], -2, 0, 0.4); P(S.thud(0.5), w['shut'] + 0.35, -7, 0, 0.3); bed(Wi, w['shut'] + 0.2, w['say'], -18, 0.4, 0.2)
    P(thunder(1.7, 31, 0.3), w['say'], -8, 0, 0.45); P(Y.roar(1.4, 38, 13), w['say'] + 0.1, -11, 0, 0.5); P(X.rope(0.28, 5), w['back'] + 0.7, -12); P(S.whoosh(0.7, 2200, 260), w['seven'] - 0.3, -12, 0, 0.35); [P(S.shimmer(0.4, 1500 + 130 * i, 10, 40 + i), w['seven'] + 0.12 * (i + 1), -19, 0.5 * np.sin(i), 0.4) for i in range(7)]; crickets(w['home'], w['train'], -25); steps(np.arange(w['home'] + 0.1, w['lock'], 0.42), -12); P(chain(0.7, 9, 12), w['lock'] + 0.3, -14, 0, 0.3); P(X.creak(0.8, 180, 5), w['lock'] + 0.9, -18, 0, 0.3)
    [(snap(t, -4 + i), P(dome(0.8), t + 0.04, -11 + i, 0, 0.35)) for i, t in enumerate((16.0, 16.72, 17.42))]
    # 3
    b.at('s3'); w = K3; snap(w['snap'], -2); P(dome(1.0), w['snap'] + 0.05, -9, 0, 0.35); P(S.whoosh(0.6, 2200, 500), w['pond'] + 0.2, -11); P(X.slide_down(1300, 380, 0.55), 3.02, -17); P(splash(), 3.60, -1, 0, 0.25); P(X.bloop(260, 900, 0.16), w['wet'] + 0.15, -11, 0.2); P(X.plop(0.8, 5), w['wet'] + 0.35, -13); snap(w['move'], -2); P(dome(1.0), w['move'] + 0.04, -8, 0, 0.35); P(X.creak(0.5, 160, 8), w['cart'] + 0.2, -14); P(S.pop(600, 150, 0.16), 6.05, -8, 0, 0.4); P(Y.clunk(0.8, 0.6), 6.57, -4, -0.2, 0.3); P(S.thud(0.5), 6.57, -3, -0.2, 0.3); P(X.creak(0.5, 200, 9), 6.68, -13)
    snap(7.71, -3); P(dome(1.8), 7.76, -7, 0, 0.45); P(Y.suck(1.0, True), w['dark'], -13, 0, 0.4); hearts((w['dark'] + 0.1, w['dark'] + 0.85), -8); snap(10.55, -4); P(dome(0.9), 10.6, -11, 0, 0.35); snap(13.06, -4); P(dome(0.9), 13.1, -10, 0, 0.35); snap(14.55, -1); P(dome(2.4), 14.6, -6, 0, 0.45); P(S.whoosh(1.2, 180, 1900), w['wide'] - 0.2, -7, 0, 0.35); P(S.impact(1.6, 0.9), w['wide'], -6, 0, 0.4); P(S.rumble_rise(1.0), w['wide'], -11)
    P(X.power_down(1.5), w['drain'] + 0.3, -11, 0, 0.3); P(Y.suck(1.0, False), w['drain'] + 0.1, -13, 0, 0.3); P(S.thud(0.45), w['out'] + 0.5, -7); P(X.rustle(0.35, 9), w['out'] + 0.45, -13); [(snap(t, -5 + 0.7 * i), P(Y.buzz(0.3, 6 + i) if i < 3 else X.cracks(0.4, 8), t + 0.06, -16, 0, 0.3)) for i, t in enumerate((22.15, 23.35, 24.0, 24.55))]; bed(Wi, w['moon'], w['len'], -17, 0.5, 0.2); P(S.shimmer(1.6, 1300, 26, 9), w['moon'], -17, 0, 0.5)
    # 4 (silence is the effect; then one snap that is not Ohm's)
    b.at('s4'); w = K4; bed(M, 0, w['calm'] - 0.2, -27, 0.2, 1.4); bed(Wi, 0.4, w['snap'] + 0.4, -20, 0.6, 0.4); crickets(w['calm'] - 0.4, w['snap'] - 0.6, -24); snap(w['snap'], 3); hearts((w['snap'] + 0.6, w['snap'] + 1.15), -6); P(chain(0.6, 5, 60), w['lock'], -7, 0, 0.3); P(H1.clang(700, 0.9, 20, 0.3), w['lock'], -9, 0, 0.35); P(Y.clunk(0.9, 0.5), 6.42, -6, 0, 0.35); P(X.creak(1.2, 70, 4), 7.02, -3, 0, 0.45); P(S.impact(1.8, 1.0), 7.12, -4, 0, 0.4); P(S.whoosh(1.6, 110, 700), 7.3, -7, 0, 0.35); P(Y.roar(1.4, 38, 13), 8.2, -10, 0, 0.45); [P(S.whoosh(1.2, 110, 520), t, -13, 0.25 * (-1) ** i, 0.35) for i, t in enumerate(np.arange(8.4, w['len'] - 1, 1.5))]; bed(fireball(4.0, 8), 7.2, w['len'], -22, 0.4, 0.3); hearts(np.arange(w['was'] + 0.2, w['len'] - 0.5, 0.9), -8)
    # 5
    b.at('s5'); w = K5; snap(w['snap'], 0); P(dome(0.9), w['snap'] + 0.04, -8, 0, 0.3); P(S.whoosh(0.5, 2800, 400), w['behind'] - 0.15, -7, -0.2, 0.25); P(S.pop(700, 160, 0.14), w['behind'], -8, -0.2, 0.4); snap(1.98, -2); P(dome(1.8), 2.09, -3, 0, 0.4); P(S.impact(1.2, 0.8), 2.09, -8, 0, 0.3); snap(3.85, 3); [P(Y.ice(0.6, 80 + i), w['crack'] - 0.12 + 0.1 * i, -5 - i % 2, 0.4 * (-1) ** i, 0.3) for i in range(5)]; P(Y.glass_break(1.8, 200, 14), w['burst'], 0, 0, 0.4); P(S.impact(1.6, 1.0), w['burst'], -2, 0, 0.35); P(S.thud(0.5), w['burst'] + 0.55, -6, 0, 0.3)
    P(fireball(4.15), w['fire'], -4, 0, 0.25); P(S.whoosh(2.0, 120, 900), w['fire'] - 0.1, -7, 0, 0.3); P(Y.murmur(1.7, 24, 9), w['fire'] + 0.1, -10, 0, 0.3); steps(np.arange(w['fire'] + 0.2, w['plan'], 0.15), -10, 0.2); snap(9.12, 1); P(dome(1.6), 9.17, -4, 0, 0.4); P(Y.suck(0.7, True), 9.75, -6, 0, 0.3); P(S.pop(500, 90, 0.2), 10.42, -5, 0, 0.45); P(fireball(1.3, 9), w['drop'], -2, 0, 0.25); P(S.whoosh(1.3, 1600, 150), w['drop'] + 0.05, -4, 0, 0.3); P(S.impact(2.2, 1.2), w['hit'], 2, 0, 0.45); P(thunder(1.7, 5), w['hit'] + 0.02, -5, 0, 0.35); P(Y.roar(1.4, 44, 3), w['hit'] + 0.2, -7, 0, 0.45)
    # 6
    b.at('s6'); w = K6; P(S.impact(1.6, 1.0), 0.0, -4, 0, 0.4); P(S.whoosh(1.6, 900, 160), 0.1, -6, 0, 0.35); bed(fireball(3.0, 12), 0, 2.4, -11, 0.02, 1.2); P(Y.roar(1.1, 40, 5), w['mad'] - 0.05, -5, 0, 0.45); P(X.tear(1.5, 1.3), w['rip'], -2, 0, 0.35); P(thunder(2.2, 1), w['rip'] - 0.03, 0, 0, 0.35); snap(w['disc'] - 0.12, 0); P(dome(2.6), w['disc'], -3, 0, 0.45); P(S.impact(2.0, 1.2), w['disc'] + 0.3, -5, 0, 0.45); bed(S.rumble_rise(2.4), w['disc'] + 0.4, w['inside'] + 0.2, -9, 0.3, 0.3); P(Y.murmur(1.7, 24, 9), w['disc'] + 0.6, -17, 0, 0.35)
    P(S.whoosh(0.5, 400, 2400), w['inside'] - 0.05, -13); P(chain(1.8, 13, 18), w['inside'] + 0.9, -13, 0, 0.45); P(chain(2.2, 15, 18), w['ten'] + 0.2, -10, 0, 0.4); hearts((w['ten'] + 0.3, w['ten'] + 1.1, w['ten'] + 1.9), -8); hearts(np.arange(w['power'] + 0.1, w['city'], 0.62), -6); P(Y.buzz(0.3, 6), w['power'] + 0.15, -18); [P(S.impact(1.3, 0.9), w['press'] + d, -7, p, 0.4) for d, p in ((0.02, -.2), (0.8, .3))]; P(X.cracks(0.9, 5), w['press'] + 0.1, -10, 0.2, 0.3); bed(S.rumble_rise(1.6), w['press'], w['lose'], -9, 0.1, 0.1)
    P(S.whoosh(2.0, 1800, 180), w['lose'] + 0.2, -9, 0, 0.4); P(chain(1.8, 17, 30), w['lose'] + 0.2, -11, 0, 0.45); [P(X.heart(1.0, 0.7, 0.85), w['faces'] + d, -5, 0, 0.2) for d in (0.0, 0.40, 0.78, 1.12)]; P(X.rustle(0.4, 3), w['turn'] + 0.4, -14); bed(Wi, w['turn'], w['len'], -19, 0.3, 0.05); P(X.rustle(0.3, 11), w['hand'] + 0.1, -12); hearts((w['hand'] + 0.12, w['hand'] + 0.68), -4); snap(w['snap'], 4); P(S.impact(1.6, 1.0), w['snap'] + 0.03, -5, 0, 0.5)
    # 7
    b.at('s7'); w = K7; P(dome(3.0), 0.02, 0, 0, 0.5); P(S.whoosh(1.4, 180, 3600), 0.0, -5, 0, 0.3); P(S.whoosh(1.6, 140, 2600), 1.45, -4, 0, 0.35); P(S.impact(1.8, 1.0), 1.5, -5, 0, 0.4); P(dome(2.6), w['wide'], -4, 0, 0.5); bed(S.rumble_rise(2.6), w['wide'], w['burst'], -6, 0.2, 0.03); P(S.impact(1.6, 1.1), w['push'], -3, 0, 0.4); [P(Y.ice(0.8, 30 + i), w['push'] + 0.2 * i, -7, 0.5 * (-1) ** i, 0.35) for i in range(6)]; P(Y.glass_break(2.2, 260, 14), w['burst'], 2, 0, 0.45); P(S.impact(2.2, 1.2), w['burst'], 1, 0, 0.45); P(thunder(1.8, 9), w['burst'] + 0.05, -5, 0, 0.35); [P(S.bell(2600 + 310 * i, 0.5), w['burst'] + 0.6 + 0.12 * i, -21, 0.6 * np.sin(2.1 * i), 0.4) for i in range(9)]; P(Y.cheer(1.6, 26), w['burst'] + 0.5, -14, 0, 0.4)
    P(S.whoosh(1.6, 600, 130), w['king'] + 0.2, -10, 0, 0.4); P(Y.roar(1.3, 36, 9), w['king'] + 0.1, -11, 0, 0.5); P(S.rumble_rise(1.4), w['shut'] - 1.45, -8, 0, 0.3); P(Y.suck(1.2, True), w['shut'] - 1.25, -8, 0, 0.35); P(thunder(1.9, 24), w['shut'], -2, 0, 0.4); bed(Wi, w['shut'] + 0.3, w['len'], -16, 0.6, 0.4); P(S.thud(0.5), w['fall'] + 0.62, -4, 0, 0.3); P(X.rustle(0.4, 9), w['fall'] + 0.5, -11); P(X.power_down(1.2), w['empty'] - 0.1, -15, 0, 0.35); P(S.thud(0.4), w['empty'] + 0.4, -10); crickets(w['alone'], w['len'], -27)
    # 8
    b.at('s8'); w = K8; steps(np.arange(0.05, 1.5, 0.12), -13, 0.1); bed(M, 0, w['power'], -27, 0.2, 0.6); [P(X.bird(k, 2 + k % 3), t, -20, p, 0.4) for t, p, k in ((0.5, -.5, 1), (2.7, .5, 2), (5.4, -.3, 3))]; P(X.rustle(0.4, 3), w['power'] + 0.55, -13); P(S.whoosh(0.4, 400, 2400), w['seen'] - 0.2, -13, 0, 0.35); P(chain(1.8, 21, 18), w['seen'] + 0.1, -12, 0, 0.45); P(S.whoosh(0.4, 2400, 400), w['full'] - 0.2, -13, 0, 0.35); P(S.magic_sweep(1.25), w['full'], -14, 0, 0.35); P(S.ding(), w['full'] + 1.25, -13, 0, 0.4); P(X.rustle(0.3, 11), w['hand'], -12); P(Y.suck(0.7, True), w['dark'] - 0.72, -10, 0, 0.3)
    bed(Wi, w['dark'], w['last'], -19, 0.4, 0.1); P(chain(2.0, 23, 9), w['dark'] + 0.3, -13, 0, 0.55); P(X.creak(0.9, 90, 5), w['dark'] + 1.4, -19, 0.4, 0.5); snap(w['up'] - 0.22, -7, 0, 0.9); P(chain(0.5, 25, 70), w['up'], -8, 0, 0.45); P(S.shimmer(1.8, 1300, 40, 7), w['up'] + 0.1, -15, 0, 0.5); hearts((14.6, 15.2, 15.8), -8); snap(w['last'], 4, 0, 0.8); P(dome(2.0), w['last'] + 0.05, -4, 0, 0.5); P(S.impact(1.8, 1.0), w['last'] + 0.03, -7, 0, 0.5)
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
