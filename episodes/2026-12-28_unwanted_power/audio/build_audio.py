"""The power nobody wants: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-28_unwanted_power/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/unwanted_power/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock) and mirror the scene files; scenes 4-9 take their moments from times.js.
New music for this episode: the "walking tune" in G (re sol ti la, sol mi re), the steps of two people hand in hand.
Light and bouncy it is Ploy, in G minor over a heartbeat it is the hungry city, alone on a piano the choice, with the whole orchestra the landing.
Helpers (Bus, narration, mend ...) come from the dragon episodes; no tune of those episodes is used.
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
ENG = ROOT / 'engine/episodes/unwanted_power'
SC, CUES, TOTAL, K4, K5, K6, K7, K8, K9 = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, k.K4, k.K5, k.K6, k.K7, k.K8, k.K9]))"]))
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
BEAT = 1.1                                                                                         # the heart on screen beats every 1.1 s (world.js), counted from the start of the scene
WALK = [(0, 62, 1), (1, 67, 1), (2, 71, 1.5), (3.5, 69, .5), (4, 67, 1), (5, 64, 1), (6, 62, 2)]    # re sol ti la sol mi re
GREY = [(0, 62, 1), (1, 67, 1), (2, 70, 1.5), (3.5, 69, .5), (4, 67, 1), (5, 63, 1), (6, 62, 2)]
HOME = WALK[:4] + [(4, 74, 1), (5, 71, 1), (6, 69, 1), (7, 67, 3)]


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=WALK, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=31): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low - 7, dur, 0.02, 0.4), t, 0.6 * g)
    def stroll(t0, t1, q, bars, g=1.0):                                                             # a walking bass with light chords after the beat
        for i, t in grid(t0, t1, q / 2):
            r, ch = bars[(i // 8) % len(bars)]; s = i % 8
            if s % 2 == 0: A(Y.pizz(r + (0, 4, 7, 9)[s // 2], 0.45, 0.95), t, 0.85 * g, -0.1, 0.15)
            else: [A(Y.pizz(n, 0.2, 0.6), t, 0.32 * g, p, 0.2) for n, p in zip(ch, (-0.45, 0, 0.45))]
            if s % 4 == 2: A(Y.shaker(), t, 0.25 * g, 0.35)
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                    # sixteenths in 3 + 3 + 2
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 8) % len(bars)]; p = (0, 12, third + 12, 0, 7, 12, 0, 7)[s]; ac = s in (0, 3, 6)
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(52 if s == 0 else 64, 0.45), t, 0.65 * g, 0, 0.2); A(S.bass(r - 12, e * 2.4, 620), t, 0.50 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 4: A(Sn, t, 0.42 * g, 0.05, 0.2)
            if drums and s % 2: A(Ht, t, 0.20 * g, 0.4)
    def pulse(t0, t1, g=0.7, root=31, p=BEAT, ph=0.06):                                             # the music breathes with the heart on screen
        for i in range(int(t1 / p) + 2):
            t = i * p + ph
            if t0 <= t < t1 - 0.1: A(Y.taiko(40, 1.0), t, g, 0, 0.3); A(Y.taiko(36, 0.7), t + 0.23, 0.65 * g, 0, 0.3); A(S.bass(root, 0.5, 300), t, 0.5 * g, 0, 0.05)
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    GM, CM, EB, BB, DD, FS = [43, 55, 58, 62], [48, 55, 60, 63], [51, 55, 58, 63], [46, 53, 58, 62], [50, 54, 57, 62], [42, 54, 57, 60]
    G, C, D, EM, AM, BM = [43, 55, 59, 62], [48, 55, 60, 64], [50, 57, 62, 66], [52, 55, 59, 64], [45, 57, 60, 64], [47, 54, 59, 62]
    ODD = [43, 49, 55, 61]                                                                          # G and C sharp: the colour of the heart
    # ---- 1. everybody flies, then everything falls
    m.at('s1'); hit(0, G, 0.8, 0.6); harp([67, 71, 74, 79, 83, 86, 91], 0.02, 0.05, 0.5); run(0.1, 2.0, 0.112, [(43, 4), (48, 4)], 0.7); tune(0.1, 0.235, lambda n, d: Y.strings([n, n + 12], d, 4200, 0.03, 0.08), 0.6, WALK); pad(G + [67], 0, 2.1, 0.4, 2200)
    pad(GM, 2.05, 5.1, 0.36, 900, 0.1, 0.3); [A(X.tuba(n, 0.3, 0.9), t, 0.8, -0.1, 0.2) for n, t in ((43, 2.5), (42, 2.95), (41, 3.4), (40, 3.85), (38, 4.3))]; [A(X.slide_down(900 - 120 * i, 260, 0.45), t, 0.22, p, 0.3) for i, (t, p) in enumerate(((2.45, -.4), (3.2, .4), (3.95, -.4)))]; [A(Y.reed(n, 0.25, 0.6), t, 0.42, 0.2, 0.2) for n, t in ((58, 2.72), (57, 3.18), (56, 3.62), (55, 4.08))]; hit(4.3, GM, 0.5, 0.5)
    # ---- 2. the market, and one hand
    m.at('s2'); stroll(0.05, 1.6, 0.40, [(43, [55, 59, 62])]); A(X.slide_down(700, 200, 0.4), 1.66, 0.25, 0, 0.3); [A(Y.reed(n, 0.3, 0.6), t, 0.45, -0.2, 0.2) for n, t in ((58, 1.9), (57, 2.15))]; pad(GM, 1.6, 3.2, 0.26, 900); stroll(2.42, 3.1, 0.36, [(48, [60, 63, 67])], 0.8); A(Y.rise(0.5, 300, 4000), 3.12, 0.28, rv=0.2); hit(3.62, GM, 0.6, 0.35)
    pad(C + [67], 4.2, 6.3, 0.46, 2000, 0.4, 0.3); harp([60, 64, 67, 72, 76, 79, 84, 88, 91], 4.25, 0.16, 0.5); A(Y.choir([67, 72, 76], 1.8, 'a', 0.4, 0.3), 4.3, 0.35, rv=0.45); [A(X.harp(n, 1.4), 6.3 + 0.05 * i, 0.55, 0.1, 0.4) for i, n in enumerate((67, 71, 74, 79))]
    stroll(6.35, 8.67, 0.36, [(43, [55, 59, 62]), (48, [60, 64, 67])], 1.0); tune(6.4, 0.30, X.flute, 0.62, WALK, 12, 0.9); pad(G, 6.3, 8.8, 0.30, 1500)
    # ---- 3. three days, white hair, everybody points
    m.at('s3'); pad(EM, 0, 1.35, 0.36, 900, 0.3); pad(AM, 1.3, 2.7, 0.36, 900, 0.3); tune(0.15, 0.36, Y.box, 0.72, GREY[:6], 12, 1.8); [A(Y.pizz(76 if i % 2 else 79, 0.12, 0.6), t, 0.3, 0.25 * (-1) ** i, 0.15) for i, t in grid(0.1, 2.5, 0.218)]
    pad([54, 57, 60, 63], 2.62, 3.65, 0.55, 2200, 0.5, 0.05, 12); hit(3.62, ODD, 0.65, 0.9); A(Y.drone(31, 1.8, 0.1, 0.5), 3.65, 0.7); A(Y.glass([74, 80, 86], 1.9, 0.2, 0.6, 0.5), 3.9, 0.6, rv=0.5); pad(GM, 3.8, 5.2, 0.38, 900)
    pad(EB, 5.1, 6.65, 0.46, 1100, 0.3, 0.3); [A(Y.piano(n, 2.0, 0.5), t, 0.72, 0.1, 0.45) for n, t in ((70, 5.15), (67, 5.55), (63, 5.95), (62, 6.3))]; hit(6.62, GM, 0.75, 0.5); run(6.65, 8.0, 0.115, [(43, 3), (44, 4)], 0.7); pad(FS, 7.6, 9.6, 0.5, 1500, 0.3, 0.4, 8); [A(Y.taiko(44, 1.0), t, 0.6, 0, 0.35) for t in (7.65, 8.3, 8.95)]; A(Y.drone(26, 1.6, 0.6, 0.2), 8.2, 0.9)
    # ---- 4. the heart
    m.at('s4'); w = K4; pulse(0, w['touch'] - 0.6, 0.85); A(Y.drone(31, w['out'] + 0.5, 0.4, 0.5), 0, 0.8); pad(ODD, 0, w['out'] + 0.1, 0.42, 1100, 1.0, 0.2, 5); A(Y.braam(1.6, 31), w['stop'] - 0.05, 0.75, rv=0.35); A(Y.choir([55, 61, 67], w['out'] - w['stop'] + 0.6, 'a', 0.5, 0.4), w['stop'], 0.5, rv=0.5)
    pad(GM + [70], w['out'], w['hand'], 0.55, 1700, 0.3, 0.3, 9); tune(w['out'] + 0.1, (w['hand'] - w['out']) / 8.0, lambda n, d: Y.horns([n - 24, n - 12], d, 1900, 0.05, 0.1), 0.62, GREY)
    pad([51, 55, 58], w['hand'], w['touch'], 0.36, 800, 0.4, 0.2); d = (w['touch'] - w['hand']) / 5.5; tune(w['hand'] + 0.15, d, Y.box, 0.7, GREY[:4], 0, 1.8); pad([54, 57, 60, 63], w['touch'] - 1.1, w['hit'], 0.62, 2600, 0.9, 0.03, 13); A(Y.rise(1.1, 140, 5200), w['hit'] - 1.12, 0.42, rv=0.2)
    hit(w['hit'], G, 1.0, 1.4); A(Y.crash(), w['hit'], 0.45); A(Y.choir([67, 71, 74], w['len'] - w['hit'], 'a', 0.05, 0.6), w['hit'], 0.55, rv=0.5); pad(G + [67, 71], w['hit'], w['len'], 0.60, 2400, 0.03, 0.5); harp([67, 71, 74, 79, 83, 86, 91, 95], w['hit'] + 0.05, 0.06, 0.55); tune(w['hit'] + 0.75, 0.24, lambda n, d: Y.horns([n - 12], d, 2600, 0.03, 0.1), 0.5, WALK[:4])
    # ---- 5. she is back, everybody else falls
    m.at('s5'); w = K5; run(0, w['grab'] - 0.05, 0.105, [(43, 4), (45, 3)], 0.85); A(Y.rise(0.7, 200, 5000), w['grab'] - 0.7, 0.32, rv=0.2); pad(G + [67], w['grab'], w['wake'] + 0.8, 0.55, 2000, 0.1, 0.3); harp([62, 67, 71, 74, 79, 83, 86], w['grab'], 0.07, 0.55); pad(C + [67], w['wake'] + 0.7, w['turn'], 0.45, 1900, 0.2, 0.1); tune(w['grab'] + 0.25, 0.27, X.flute, 0.55, WALK[:5], 12, 0.9)
    A(Y.braam(1.6, 31), w['turn'], 0.95, rv=0.35); hit(w['turn'], ODD, 0.9, 0.9); run(w['turn'] + 0.1, w['white'] + 0.1, 0.110, [(43, 3), (44, 4), (46, 3)], 0.8); pad(GM + [67, 70], w['turn'] + 0.1, w['white'], 0.6, 2500, 0.8, 0.1, 12); hit(w['white'], GM, 0.8, 0.6); pad(GM, w['white'], w['len'] + 0.2, 0.5, 1000, 0.1, 0.6); A(Y.glass([74, 79, 86], 2.4, 0.2, 0.8, 0.5), w['white'], 0.6, rv=0.55); A(Y.drone(31, w['len'] - w['white'], 0.2, 0.5), w['white'], 0.7)
    # ---- 6. the choice
    m.at('s6'); w = K6; pulse(0, w['ploy'], 0.45); pad(EM, 0, w['ploy'] + 0.1, 0.40, 1000, 0.5); [A(Y.piano(n, 2.4, 0.5), t, 0.75, 0.1, 0.45) for n, t in ((71, 0.4), (67, 1.1), (69, 1.8))]
    a, b = w['ploy'], w['squeeze']; pad(C, a, (a + b) / 2, 0.42, 1000, 0.4); pad(AM, (a + b) / 2, b + 0.1, 0.42, 1000, 0.3); tune(a + 0.15, (b - a) / 7.2, lambda n, d: Y.piano(n, max(1.4, d), 0.5), 0.8, GREY[:6]); pad(D, b, w['say'], 0.44, 1300, 0.4, 0.2); harp([62, 66, 69, 74], b + 0.35, 0.09, 0.45); [A(X.heart(), t, 0.4) for t in (b + 0.3, b + 1.2)]
    pad(G + [67], w['say'] - 0.05, w['len'] + 0.1, 0.60, 2000, 0.3, 0.4); tune(w['say'] + 0.1, 0.28, Y.box, 0.6, WALK, 12, 1.8); tune(w['say'] + 0.1, 0.28, lambda n, d: Y.strings([n], d, 3600, 0.05, 0.1), 0.45, WALK); A(Y.rise(0.7, 200, 4800), w['len'] - 0.7, 0.32, rv=0.2)
    # ---- 7. the jump, the fall, the stairs in the sky
    m.at('s7'); w = K7; run(0, w['grab'] - 0.02, 0.105, [(43, 4), (48, 4)], 0.95); pad(D + [69], 0.2, w['grab'], 0.55, 2600, 0.8, 0.02, 12); hit(w['grab'], ODD, 1.0, 0.7); A(Y.braam(1.8, 31), w['grab'], 1.0, rv=0.35)
    run(w['fall'], w['back'], 0.098, [(43, 3), (42, 3), (41, 4), (39, 4)], 1.0); pad(GM + [67, 70, 74], w['fall'], w['back'], 0.66, 3000, 0.1, 0.1, 14); A(Y.choir([62, 67, 70], w['back'] - w['fall'], 'a', 0.1, 0.1), w['fall'], 0.6, rv=0.45); tune(w['fall'], (w['back'] - w['fall']) / 8, lambda n, d: Y.horns([n - 12, n], d, 2500, 0.02, 0.08, 0.95), 0.62, GREY)
    ch = [G, C, AM, D]
    for i, t in enumerate(w['steps']): e = (w['steps'] + [w['out']])[i + 1]; pad(ch[i] + [ch[i][1] + 12], t, t + 0.34, 0.7, 3000, 0.01, 0.05); A(X.harp(ch[i][3] + 12, 1.0), t, 0.7, 0.2, 0.4); A(Y.taiko(42, 0.9), t + 0.34, 0.95, 0, 0.3); A(X.tuba(ch[i][0] - 12 if ch[i][0] > 44 else ch[i][0], 0.3, 0.95), t + 0.34, 0.85, -0.1, 0.2); [A(Y.spicc(ch[i][0], 0.1, 0.8, 2800), q, 0.6, 0.2, 0.12) for _, q in grid(t + 0.34, e, 0.11)]
    d = (w['land'] - w['out']) / 4; st = [(G, 43), (EM, 40), (C, 36), (D, 38)]
    for i, (c, r) in enumerate(st): t = w['out'] + i * d; pad(c + [n + 12 for n in c[1:]], t, t + d, 0.62 + 0.07 * i, 2500 + 300 * i, 0.05, 0.1); A(Y.taiko(46, 0.9), t, 0.7 + 0.05 * i, 0, 0.3); A(Y.horns([r, r + 12], d * 0.8, 1700, 0.02, 0.1), t, 0.5, rv=0.3); harp([c[1] + 12, c[2] + 12, c[3] + 12, c[1] + 24], t, d / 5, 0.45)
    tune(w['out'], (w['land'] - w['out']) / 8, lambda n, d: Y.horns([n - 12, n], d, 2700, 0.02, 0.08, 0.95), 0.6, WALK); A(Y.rise(1.2, 160, 5600), w['land'] - 1.2, 0.4, rv=0.2); hit(w['land'], G, 1.0, 1.4); A(Y.crash(), w['land'], 0.6); A(Y.choir([67, 71, 74, 79], w['len'] - w['land'] + 0.3, 'a', 0.02, 0.5), w['land'], 0.7, rv=0.5); pad(G + [67, 71, 74], w['land'], w['len'] + 0.2, 0.7, 3000, 0.02, 0.5)
    # ---- 8. grass, and hands
    m.at('s8'); w = K8; L8 = w['len']; q = (L8 - 0.3) / 16; stroll(0.05, L8 - 0.2, q * 2, [(43, [55, 59, 62]), (48, [60, 64, 67]), (45, [57, 60, 64]), (50, [57, 62, 66])], 0.9)
    for i, c in enumerate((G, C, AM, D)): pad(c + [c[1] + 12, c[2] + 12], 0.05 + i * q * 4, 0.05 + (i + 1) * q * 4, 0.46, 2300, 0.1, 0.2)
    tune(0.05, q, lambda n, d: Y.strings([n, n + 12], d, 4200, 0.04, 0.1), 0.55, HOME); tune(0.05 + 8 * q, q, X.flute, 0.6, WALK, 12, 0.9); [A(Y.box(n, 1.4, 0.6), w['hands'] + 0.25 * i, 0.5, 0.2, 0.4) for i, n in enumerate((79, 83, 86))]
    # ---- 9. a hundred hearts
    m.at('s9'); w = K9; pad([43, 50, 55, 59], 0, w['stars'] + 0.1, 0.38, 900, 0.6); tune(0.3, 0.30, Y.box, 0.62, WALK[:6], 12, 1.9); pulse(w['stars'] - 0.6, w['more'], 0.6, 31, BEAT, 0.46); pad(ODD, w['stars'], w['more'], 0.44, 1100, 0.8, 0.2, 6); A(Y.glass([74, 80, 86], 2.6, 0.6, 0.8, 0.5), w['stars'] + 0.2, 0.55, rv=0.55)
    A(Y.rise(0.8, 140, 4200), w['more'] - 1.0, 0.36, rv=0.2); A(Y.braam(1.7, 31), w['more'] - 0.2, 0.9, rv=0.35); hit(w['more'] - 0.2, ODD, 0.8, 1.0); pulse(w['more'], w['hand'], 0.85, 31, BEAT, 0.46); pad(GM + [67, 70], w['more'], w['hundred'], 0.5, 1700, 0.5, 0.1, 9); hit(w['hundred'] - 0.05, ODD, 0.8, 0.9); A(Y.choir([55, 61, 67, 73], w['hand'] - w['hundred'] + 0.5, 'a', 0.2, 0.4), w['hundred'] - 0.1, 0.7, rv=0.55); harp([62, 67, 73, 79, 85, 91], w['hundred'] - 0.5, 0.06, 0.45)
    E = TOTAL - SC['s9']; h = w['hand']; pulse(h, E - 0.2, 0.55, 31, BEAT, 0.46); pad(EM, h, h + (E - h) / 2, 0.46, 1300, 0.3); pad(D, h + (E - h) / 2, E, 0.55, 1800, 0.3, 0.25); tune(h + 0.2, (E - h - 0.9) / 7, Y.box, 0.75, WALK[:4] + [(4, 74, 2)], 12, 2.0); A(Y.taiko(40, 0.9), E - 0.6, 0.8, rv=0.35)
    return m.out()


# ================================================================ sound effects
def drain(dur, seed=1):
    """A thread drinks: a wet, wavering whistle that is sucked downwards."""
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); f = 520 - 260 * t / dur + 40 * np.sin(2 * np.pi * 6.5 * t); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + 0.8 * S.bandpass(r.standard_normal(n).astype(np.float32), 1400, 0.5); return (x / np.abs(x).max() * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.08) * (0.7 + 0.3 * np.sin(2 * np.pi * 13 * t))).astype(np.float32)


def off(seed=1, f=640):
    """A power goes out: a small tone that sags and dies."""
    n = int(0.42 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * np.cumsum(f * np.exp(-t * 4.2)) / SR) * np.exp(-t * 7) + 0.25 * np.sin(2 * np.pi * np.cumsum(2.01 * f * np.exp(-t * 5)) / SR) * np.exp(-t * 11)).astype(np.float32)


def splat(seed=2):
    """A melon bursts: a crack and a wet slap."""
    n = int(0.5 * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 1700) * np.exp(-t * 17); c = r.standard_normal(n) * np.exp(-t / 0.004); return (0.55 * x / np.abs(x).max() + 0.25 * c / np.abs(c).max() + 0.6 * np.sin(2 * np.pi * (60 + 150 * np.exp(-t * 28)) * t) * np.exp(-t * 12)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    panic = lambda t0, t1, g: bed(Y.murmur(3.2, 26, 9), t0, t1, g, 0.2, 0.3)
    def hearts(t0, t1, g, ph=0.0): [P(X.heart(1.0, 0.7, 0.85), i * BEAT + ph, g, 0, 0.2) for i in range(int(t1 / BEAT) + 2) if t0 <= i * BEAT + ph < t1]
    fall = lambda t, p=0.0, g=-19: P(X.slide_down(1300, 420, 0.5), t, g, p, 0.25)
    # 1
    b.at('s1'); bed(Wi, 0, 2.2, -19, 0.1, 0.3); [P(S.whoosh(0.7, 300, 1900), t, -15, p, 0.2) for t, p in ((0.05, -.4), (0.8, .4), (1.5, -.2))]; bed(M, 1.9, 5.05, -26); steps(np.arange(2.15, 5.0, 0.49), -15)
    for i, (t, h, p) in enumerate(((2.45, 0.59, -.4), (3.2, 0.60, .4), (3.95, 0.60, -.4))): P(off(i, 760), t, -13, p, 0.3); fall(t, p); P(S.thud(0.4), t + h, -7, p, 0.2)
    P(off(4, 520), 2.72, -11, 0.4, 0.3); P(S.whoosh(0.4, 1600, 300), 2.72, -16, 0.4); [P(off(5 + i, 900 - 90 * i), t, -14, p, 0.3) for i, (t, p) in enumerate(((3.42, .4), (4.1, -.4), (4.65, .3), (4.75, -.3)))]; [P(Y.clunk(1.4 + 0.2 * i, 0.3), t, -13, p) for i, (t, p) in enumerate(((3.95, .3), (4.02, .5), (4.09, .4), (5.0, -.3)))]
    # 2
    b.at('s2'); bed(M, 0, 8.7, -26); P(Y.sparkle(0.8, 700, 16, 3), 0.1, -22, 0, 0.3); steps(np.arange(0.1, 2.4, 0.3), -14); P(off(1, 560), 1.66, -8, 0, 0.3); P(S.whoosh(0.5, 1800, 250), 1.66, -12); P(S.whoosh(0.6, 400, 1600), 2.45, -15, -0.3); fall(3.12, 0.1, -15); P(off(2, 760), 3.12, -11, 0, 0.3); P(S.impact(1.0, 0.8), 3.62, -8, 0, 0.25); [P(splat(3 + i), 3.62 + 0.09 * i, -5 - 2 * i, 0.4 * (-1) ** i, 0.2) for i in range(4)]; [P(S.thud(0.3), t, -14, p) for t, p in ((4.0, .3), (4.1, -.2))]; panic(3.6, 4.4, -20)
    P(S.whoosh(1.1, 300, 2200), 4.3, -13, -0.3, 0.3); P(S.whoosh(1.0, 2200, 400), 5.2, -14, 0.3, 0.3); P(Y.sparkle(1.0, 1900, 26, 5), 6.35, -17, 0, 0.5); P(S.thud(0.25), 6.42, -16); P(S.pop(500, 1100), 6.62, -16); steps(np.arange(6.75, 8.6, 0.32), -15); [P(X.bird(k, 2 + k % 3), t, -26, p, 0.4) for t, p, k in ((4.8, -.5, 1), (7.4, .5, 2))]
    # 3
    b.at('s3'); [P(S.whoosh(0.7, 250, 1300), t, -17, p) for t, p in ((0.2, -.3), (1.05, .3), (1.9, -.3))]; [P(Y.bigtick(i % 2 == 0), t, -17, 0, 0.3) for i, t in grid(0.1, 2.5, 0.436)]; [P(drain(0.7, i), 2.75 + 0.1 * i, -17, p, 0.3) for i, p in enumerate((-.3, .3))]; P(S.whoosh(0.4, 1500, 200), 3.15, -14); P(S.thud(0.5), 3.62, -4, 0, 0.3); P(X.rustle(0.4, 4), 3.64, -14); P(Y.ice(1.2, 5), 3.9, -15, 0, 0.45); [P(X.heart(1.0, 0.7, 0.85), t, -10) for t in (4.0, 4.9, 5.9)]
    panic(6.55, 8.8, -13); steps((6.7, 6.95, 7.2, 7.45), -14); [P(X.swish(0.25), 6.65 + 0.11 * i, -16, 0.5 * (-1) ** i) for i in range(5)]; steps(np.arange(7.7, 9.5, 0.42), -11); P(S.rumble_rise(1.4), 8.1, -10, 0, 0.3); hearts(8.6, 9.5, -8)
    # 4
    b.at('s4'); w = K4; hearts(0, w['len'], -3, 0.05); bed(Wi, 0, w['len'], -24); steps(np.arange(0.1, w['stop'], 0.36), -13); [P(drain(1.4, 11 + i), w['out'] + t, -13, p, 0.35) for i, (t, p) in enumerate(((0.1, -.4), (0.9, .4), (1.7, 0)))]; P(S.whoosh(1.2, 200, 1400), w['out'] - 0.1, -13); P(drain(1.6, 21), w['touch'] - 1.7, -15, -0.3, 0.3); P(S.whoosh(0.6, 300, 2400), w['touch'] - 0.1, -13)
    P(S.impact(1.6, 1.0), w['hit'], -1, 0, 0.35); P(Y.glass_break(1.4, 70, 4), w['hit'] + 0.01, -7, 0, 0.4); P(Y.roar(0.9, 74, 6), w['hit'] + 0.1, -11, 0, 0.4); P(Y.sparkle(1.4, 1800, 30, 7), w['hit'] + 0.1, -16, 0, 0.5)
    # 5
    b.at('s5'); w = K5; steps(np.arange(0.05, w['grab'] - 0.4, 0.17), -10); P(X.swish(0.4), w['grab'] - 0.45, -12); P(S.pop(420, 1000), w['grab'], -12); P(Y.sparkle(1.4, 1700, 40, 3), w['grab'] + 0.02, -13, 0, 0.5); P(S.whoosh(0.9, 300, 1900), w['grab'], -15); P(X.gulp(), w['wake'], -20); P(S.pop(600, 1300), w['wake'] + 0.6, -18)
    P(S.rumble_rise(1.0), w['turn'] - 0.7, -8, 0, 0.3); [P(S.whoosh(0.35, 300, 2600), w['turn'] + 0.1 + 0.1 * i, -11, 0.6 * np.sin(2.1 * i), 0.2) for i in range(8)]; [P(drain(1.3, 31 + i), w['turn'] + 0.4 + 0.45 * i, -14, 0.5 * (-1) ** i, 0.3) for i in range(5)]; panic(w['turn'] + 0.2, w['white'], -13); hearts(w['turn'], w['len'], -6); P(Y.ice(1.6, 5), w['white'] - 0.3, -10, 0, 0.45); [P(S.thud(0.35), w['turn'] + 1.7 + 0.1 * i, -12, 0.5 * np.sin(2.1 * i), 0.2) for i in range(8)]
    # 6
    b.at('s6'); w = K6; bed(Wi, 0, w['len'], -24); hearts(0, w['ploy'], -7); hearts(w['ploy'], w['len'], -15); steps(np.arange(0.1, 1.05, 0.33), -14); P(S.whoosh(0.7, 500, 1300), w['ploy'] + 0.1, -20, 0.4); P(S.whoosh(0.8, 1200, 400), w['down'] - 0.5, -18, 0.3); P(S.thud(0.25), w['down'] + 0.3, -14, 0.2); steps((w['down'] + 0.6, w['down'] + 0.9), -17, 0.2); P(X.rustle(0.3, 3), w['squeeze'] + 0.3, -15); P(Y.sparkle(1.1, 1900, 26, 9), w['squeeze'] + 0.36, -19, 0, 0.5)
    # 7
    b.at('s7'); w = K7; steps(np.arange(0.03, w['grab'] - 0.6, 0.16), -9); P(S.whoosh(0.6, 300, 2200), w['grab'] - 0.62, -9); hearts(0, w['grab'] - 0.1, -6); P(S.impact(2.0, 1.0), w['grab'], 0, 0, 0.35); P(Y.suck(0.6, False), w['grab'], -6); P(off(3, 420), w['grab'] + 0.02, -3, 0, 0.4)
    P(S.rumble_rise(0.9), w['grab'] + 0.1, -6); bed(Wi, w['grab'] + 0.2, w['back'], -6, 0.3, 0.2); P(S.whoosh(w['back'] - w['fall'], 200, 3000), w['fall'], -6, 0, 0.2); panic(w['fall'], w['back'] + 0.1, -10); P(X.slide_down(1500, 260, w['back'] - w['fall']), w['fall'], -17, 0, 0.3); [P(X.creak(0.8, 80, 3 + i), w['fall'] + 0.2 + 0.5 * i, -9, 0.3 * (-1) ** i, 0.3) for i in range(3)]; bed(Wi, w['back'], w['out'], -14, 0.1, 0.2)
    for i, t in enumerate(w['steps']): P(S.pop(300, 900 + 80 * i, 0.12), t, -8, 0, 0.2); P(X.heart(1.0, 0.6, 1.0), t, -4); P(S.thud(0.4), t + 0.34, -4, 0, 0.25); P(off(i, 420), t + 0.34, -9, 0, 0.3); P(S.whoosh(0.34, 900, 200), t + 0.34, -13)
    d = (w['land'] - w['out']) / 4
    for i in range(4): P(S.whoosh(d * 0.7, 1400, 220), w['out'] + i * d, -10, 0, 0.25); i < 3 and P(S.impact(0.8, 0.6), w['out'] + (i + 0.62) * d, -13, 0, 0.3)
    P(S.impact(2.2, 1.0), w['land'], 1, 0, 0.35); P(S.thud(0.5), w['land'], -2); P(X.cracks(0.7, 5), w['land'] + 0.03, -11); P(X.creak(0.7, 70, 9), w['land'] + 0.25, -13, 0.2, 0.3); P(Y.cheer(1.6), w['land'] + 0.5, -16, 0, 0.35)
    # 8
    b.at('s8'); w = K8; L8 = w['len']; bed(Wi, 0, L8, -27); [P(X.bird(k, 2 + k % 3), t, -21, p, 0.4) for t, p, k in ((0.1, -.5, 1), (0.9, .5, 2), (2.0, -.3, 3), (3.3, .5, 4), (5.0, -.5, 5))]; [P(X.rustle(0.25, 2 + i), t, -14, 0.4 * np.sin(2.3 * i)) for i, t in enumerate(np.arange(0.15, w['walk'], 0.3))]; P(Y.cheer(1.6), 0.5, -18, 0, 0.3); P(Y.cheer(1.4), w['hands'] + 0.4, -20, 0, 0.3); [(P(S.pop(420, 900), w['hands'] + t, -12), P(Y.sparkle(0.7, 1900, 16, 3), w['hands'] + t, -20, 0, 0.4)) for t in (-0.25, 1.0, 2.2)]
    # 9
    b.at('s9'); w = K9; E = TOTAL - SC['s9']; [P(X.cricket(1.6, 3 + i), 0.2 + 2.3 * i, -27, 0.5 * (-1) ** i) for i in range(5)]; hearts(0.2, w['more'] - 0.2, -11, 0.42); hearts(w['more'] - 0.2, w['hand'], -3, 0.42); hearts(w['hand'], E - 0.3, -9, 0.42); P(S.whoosh(0.9, 200, 1800), w['more'] - 0.7, -10, 0, 0.3); P(S.impact(1.5, 0.9), w['more'] - 0.2, -5, 0, 0.35); P(S.impact(1.4, 0.8), w['hundred'] - 0.05, -8, 0, 0.35); [P(S.pop(260 + 25 * i, 700 + 40 * i, 0.1), w['hundred'] - 0.5 + 0.06 * i, -17, 0.7 * np.sin(2.3 * i), 0.4) for i in range(20)]; P(X.swish(0.4, 500, 1500), w['hand'] + 1.1, -14); P(Y.sparkle(1.4, 1700, 26, 9), w['hand'] + 1.6, -19, 0, 0.5)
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
