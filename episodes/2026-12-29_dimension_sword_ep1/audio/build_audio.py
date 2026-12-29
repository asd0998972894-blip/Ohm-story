"""The dimension sword, episode 1: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-29_dimension_sword_ep1/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/dimension_sword_ep1/{vo_cues,times}.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock) and mirror the scene files; the key moments come from times.js.
New music for this series, two tunes:
  SWORD  la mi fa mi, do re ti   (A minor)  the purple sword; the stranger of scene 10 gets the same tune, because it is the same sword
  HOME   mi sol do ti sol la sol (C major)  noodles with Pan; at "what noodles?" one note of it is wrong
Helpers (Bus, narration, under ...) come from the earlier episodes; no tune of those episodes is used.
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
ENG = ROOT / 'engine/episodes/dimension_sword_ep1'
SC, CUES, TOTAL, KK = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, k]))"]))
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
LEN = {s: b - a for (s, a), b in zip(SC.items(), [*list(SC.values())[1:], TOTAL])}
SWORD = [(0, 69, 1.5), (1.5, 76, 1.5), (3, 77, .5), (3.5, 76, .5), (4, 72, 1), (5, 74, 1), (6, 71, 2)]
HOME = [(0, 64, .5), (.5, 67, .5), (1, 72, 1), (2, 71, .5), (2.5, 67, .5), (3, 69, 1), (4, 67, 1.5), (6, 64, .5), (6.5, 67, .5), (7, 74, 1), (8, 72, 2)]


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]; return KK['K' + scene[1:]], LEN[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=SWORD, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=33): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low - 7, dur, 0.02, 0.4), t, 0.6 * g)
    def stroll(t0, t1, q, bars, g=1.0):
        for i, t in grid(t0, t1, q / 2):
            r, ch = bars[(i // 8) % len(bars)]; s = i % 8
            if s % 2 == 0: A(Y.pizz(r + (0, 7, 4, 7)[s // 2], 0.45, 0.95), t, 0.85 * g, -0.1, 0.15)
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
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    hn = lambda lo=-12, cut=2400: (lambda n, d: Y.horns([n + lo, n], d, cut, 0.03, 0.1))
    vn = lambda n, d: Y.strings([n, n + 12], d, 4200, 0.03, 0.1)
    AM, FM, DM, EM, E7, CC, GG, BD = [45, 57, 60, 64], [41, 53, 57, 60], [50, 57, 62, 65], [40, 55, 59, 64], [40, 56, 59, 62], [48, 55, 60, 64], [43, 55, 59, 62], [47, 53, 59, 62]
    ODD = [45, 51, 57, 63]                                                                          # A and D sharp: the colour of the rift
    # ---- 1. everybody runs away, one runs in
    w, L = m.at('s1'); hit(0, AM, 1.0, 0.7); run(0.02, w['face'], 0.108, [(45, 3), (41, 4), (43, 4), (40, 4)], 0.95); pad(AM + [69], 0, 2.05, 0.45, 2400, 0.05, 0.2, 11); tune(w['ohm'], 0.215, hn(), 0.62, SWORD); pad(FM + [65], w['ohm'], w['face'], 0.42, 2200, 0.2); A(Y.rise(0.65, 200, 5200), w['leap'] - 0.65, 0.35, rv=0.2); pad(E7 + [68], w['face'], w['leap'], 0.55, 2600, 0.2, 0.05, 13); hit(w['leap'], AM, 1.0, 0.75); A(Y.crash(), w['leap'], 0.35)
    # ---- 2. five minutes ago: noodles
    w, L = m.at('s2'); c = w['crack']; stroll(0.05, c - 0.1, 0.40, [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62])], 1.0); tune(0.25, 0.40, X.flute, 0.70, HOME[:-1], 12, 0.9); pad(CC, 0, 2.2, 0.26, 1500); pad(FM, 2.2, c - 0.2, 0.26, 1500)
    A(X.slide_down(620, 170, 0.45), c - 0.05, 0.28, 0, 0.3); hit(c, ODD, 0.75, 0.9); A(Y.glass([75, 81, 87], 1.6, 0.05, 0.6, 0.5), c + 0.05, 0.6, rv=0.5); pad(ODD + [69], c + 0.2, w['fall'], 0.5, 1700, 0.6, 0.05, 9); A(Y.rise(0.8, 140, 4200), w['fall'] - 0.8, 0.35, rv=0.2); hit(w['fall'], AM, 0.8, 0.6); run(w['fall'] + 0.05, w['turn'], 0.112, [(45, 3), (46, 3)], 0.75)
    A(Y.drone(33, 1.6, 0.05, 0.6), w['turn'], 0.8); [A(Y.piano(n, 2.0, 0.55), w['turn'] + t, 0.8, 0.1, 0.45) for n, t in ((64, 0.1), (63, 0.6))]; pad(FM + [68], w['run'], w['up'], 0.44, 1300, 0.3); pad(E7 + [68], w['up'], L, 0.55, 2000, 0.3, 0.1, 9); tune(w['run'] + 0.05, 0.30, Y.box, 0.62, [(b, n - (n in (64, 71, 76)), d) for b, n, d in HOME[:7]], 12, 1.8); [A(Y.taiko(46, 0.8), t, 0.5, 0, 0.3) for t in (w['up'], w['up'] + 0.6, w['up'] + 1.05)]
    # ---- 3. three minutes
    w, L = m.at('s3'); A(Y.drone(33, w['lid'], 0.3, 0.5), 0, 0.8)
    for i, t in grid(0.05, w['lid'] - 0.05, 0.25): A(Y.bigtick(i % 2 == 0), t, 0.26 + 0.05 * (i % 4 == 0), 0.2, 0.2); i % 4 == 0 and A(Y.pizz((45, 45, 46, 44, 45, 41)[(i // 4) % 6], 0.5, 0.9), t, 0.8, -0.1, 0.2); i % 8 == 6 and A(Y.taiko(48, 0.7), t, 0.45, 0, 0.25)
    pad(AM, 0, 2.4, 0.40, 1100, 0.6); pad(BD, 2.4, w['crowd'], 0.46, 1300, 0.4, 0.3, 6); pad(E7, w['crowd'], w['lid'], 0.40, 1000, 0.4); [A(Y.reed(n, 0.45, 0.6), w['crowd'] + t, 0.42, -0.2, 0.3) for n, t in ((64, 0.1), (63, 0.55), (62, 1.0))]
    a = w['lid']; [A(X.tuba(n, 0.22, 0.95), a + 0.28 * i, 0.85, -0.1, 0.2) for i, n in enumerate((45, 48, 50, 52))]; [A(Y.pizz(n, 0.2, 0.8), a + 0.14 + 0.28 * i, 0.6, 0.3, 0.2) for i, n in enumerate((64, 67, 69, 72))]; hit(w['clang'], AM, 0.55, 0.45)
    run(w['run'] - 0.45, L - 0.35, 0.106, [(45, 3), (48, 4), (41, 4), (40, 4)], 1.0); pad(AM + [69, 72], w['run'], w['slide'] + 0.7, 0.5, 2600, 0.1, 0.1, 12); tune(w['run'], 0.27, hn(), 0.66, SWORD); pad(E7 + [68], w['slide'] + 0.7, L - 0.3, 0.55, 2800, 0.1, 0.1, 13); hit(L - 0.32, AM, 0.6, 0.4)
    # ---- 4. floor seven
    w, L = m.at('s4'); A(Y.drone(33, w['see'] + 0.2, 0.6, 0.6), 0, 0.85); pad(FM, 0, w['push'], 0.38, 900, 0.8); [A(Y.piano(n, 2.2, 0.5), t, 0.8, 0.1, 0.5) for n, t in ((72, 0.45), (71, 1.15), (67, 1.75), (64, 2.35))]; pad(DM + [62], w['push'], 4.3, 0.55, 1500, 0.7, 0.1, 8); pad(E7 + [64], 4.3, w['see'] - 0.35, 0.6, 2000, 0.3, 0.05, 11); [A(Y.taiko(44 + 2 * i, 0.8), w['push'] + 0.5 * i, 0.45 + 0.06 * i, 0, 0.3) for i in range(5)]
    A(Y.glass([69, 76, 81, 88], w['grab'] - w['see'] + 1.0, 0.3, 0.8, 0.6), w['see'], 0.95, rv=0.6); A(Y.choir([57, 64, 69], w['grab'] - w['see'] + 0.6, 'o', 0.6, 0.5), w['see'], 0.6, rv=0.55); tune(w['see'] + 0.1, 0.36, Y.box, 0.95, SWORD, 0, 2.2); A(Y.drone(28, w['pull'] - w['see'], 0.6, 0.2), w['see'], 0.7)
    pad(AM + [69, 72], w['grab'], w['pull'], 0.62, 2400, 0.6, 0.03, 13); A(Y.rise(0.85, 160, 5400), w['pull'] - 0.85, 0.42, rv=0.2); hit(w['pull'], AM, 0.95, 1.0); A(Y.crash(), w['pull'], 0.3); harp([69, 72, 76, 81, 84, 88], w['pull'] + 0.02, 0.05, 0.5); pad(ODD, w['pull'] + 0.4, L, 0.5, 1500, 0.4, 0.1, 7)
    # ---- 5. the sword was a lock
    w, L = m.at('s5'); o = w['open']; hit(w['rip'], ODD, 1.0, 1.1); A(Y.braam(1.4, 33), w['rip'], 0.8, rv=0.35); pad(ODD + [69], 0, w['rip'], 0.5, 2000, 0.3, 0.02, 14); run(w['rip'] + 0.1, w['why'], 0.112, [(45, 3)], 0.6)
    A(Y.drone(33, 3.0, 0.4, 0.4), w['why'], 0.8); pad(FM, w['why'], 3.4, 0.42, 1000, 0.5, 0.4); pad(BD, 3.4, 5.0, 0.46, 1200, 0.5, 0.25, 6); tune(w['why'] + 0.1, 0.40, Y.piano, 0.75, SWORD[:6], -12, 2.0)      # and then nothing at all, until the word "door"
    hit(o, ODD, 1.15, 1.5, 28); A(Y.braam(2.2, 28), o, 1.2, rv=0.4); A(Y.choir([57, 63, 69], 2.2, 'a', 0.05, 0.6), o, 0.7, rv=0.55); A(Y.crash(), o, 0.45); [(hit(t, BD, 0.7, 0.5, 30), A(X.tuba(33, 0.4, 0.95), t, 0.8)) for t in (w['hand'], w['hand2'])]
    d = (w['top'] - w['climb']) / 5
    for i, r in enumerate((33, 34, 36, 37, 39)): t = w['climb'] + i * d; A(Y.horns([r, r + 7, r + 12], d * 0.95, 1300 + 220 * i, 0.03, 0.1), t, 0.72 + 0.05 * i, rv=0.3); A(Y.taiko(42 + i, 1.0), t, 0.8, 0, 0.3); A(Y.taiko(50 + i, 0.6), t + d / 2, 0.55, 0, 0.3)
    pad(ODD + [69, 75], w['climb'], w['roof'], 0.5, 2400, 1.8, 0.05, 11); A(Y.rise(0.9, 140, 4800), w['roof'] - 0.9, 0.4, rv=0.2); hit(w['roof'], ODD, 1.1, 1.5, 28); A(Y.braam(1.6, 28), w['roof'], 1.05, rv=0.4); A(Y.choir([57, 60, 63, 69], 1.6, 'a', 0.03, 0.4), w['roof'], 0.6, rv=0.5)
    # ---- 6. like cutting air
    w, L = m.at('s6'); run(0, w['hit'], 0.104, [(45, 3)], 1.0); pad(AM + [69], 0, w['hit'], 0.5, 2600, 0.6, 0.03, 12); tune(0.1, 0.15, hn(), 0.6, SWORD[:4]); hit(w['hit'], AM, 0.7, 0.3); A(Y.glass([75, 81, 87], 2.4, 0.3, 1.0, 0.5), w['hit'] + 0.3, 0.7, rv=0.6); A(Y.drone(28, w['swat'] - w['pass'], 0.4, 0.3), w['pass'], 0.9); pad(ODD, w['pass'], w['swat'] - 0.1, 0.42, 900, 0.8, 0.1, 5); [A(Y.piano(n, 2.0, 0.5), t, 0.7, 0.1, 0.5) for n, t in ((69, 2.0), (63, 2.75), (62, 3.6))]
    hit(w['swat'], ODD, 1.0, 0.6); run(w['swat'] + 0.12, w['door'], 0.10, [(45, 3), (44, 4)], 0.8); hit(w['door'], AM, 1.05, 0.9); A(Y.drone(28, L - w['door'], 0.1, 0.5), w['door'], 0.95); [(A(X.tuba(n, 0.5, 0.95), t, 0.95, 0, 0.25), A(Y.taiko(40, 1.1), t, 0.75, 0, 0.35)) for n, t in zip((33, 34, 33, 36), np.arange(w['turn'], L - 0.3, 0.78))]; pad(BD + [65], w['turn'], L + 0.1, 0.55, 1700, 1.6, 0.15, 9); tune(w['turn'] + 0.6, 0.33, Y.box, 0.55, [(b, n - (n in (64, 71)), d) for b, n, d in HOME[:7]], 12, 1.9)
    # ---- 7. the deal: the music holds its breath
    w, L = m.at('s7'); A(Y.drone(33, w['door'], 0.8, 0.8), 0, 0.55); A(Y.glass([69, 75, 81], w['door'] - 0.2, 1.0, 0.8, 0.5), w['eye'] - 0.4, 0.7, rv=0.65); A(Y.choir([45, 52, 57], w['door'] - w['ask'] + 0.5, 'o', 0.4, 0.6), w['ask'] - 0.1, 0.75, rv=0.6); tune(w['ask'] + 0.1, 0.33, Y.box, 0.55, SWORD, -12, 2.2)
    pad(DM, w['door'], w['pan'], 0.30, 900, 0.7); [A(Y.piano(n, 2.4, 0.45), t, 0.7, 0.1, 0.5) for n, t in ((69, w['door'] + 0.1), (65, w['door'] + 0.75), (64, w['door'] + 1.4))]; pad(FM, w['pan'], 7.6, 0.36, 1100, 0.4); pad(GG, 7.6, w['shout'], 0.42, 1500, 0.3); tune(w['pan'] + 0.05, 0.27, lambda n, d: Y.piano(n, max(1.4, d), 0.55), 0.95, HOME[:7])
    pad(AM + [69], w['shout'], 9.4, 0.55, 2000, 0.3, 0.2, 9); pad(FM + [65, 69], 9.4, w['all'], 0.6, 2600, 0.2, 0.05, 12); [A(Y.taiko(44 + 2 * i, 0.7), w['shout'] + 0.33 * i, 0.5 + 0.07 * i, 0, 0.3) for i in range(5)]; A(Y.rise(1.5, 120, 5600), w['all'] - 1.5, 0.46, rv=0.25); hit(w['all'], AM, 1.0, 1.3); A(Y.choir([57, 64, 69, 72], L - w['all'] + 0.3, 'a', 0.05, 0.4), w['all'], 0.7, rv=0.5)
    # ---- 8. one cut
    w, L = m.at('s8'); harp([57, 64, 69, 72, 76, 81, 84, 88, 93], w['light'], 0.05, 0.6); pad(AM + [69, 72, 76], w['light'], w['dash'], 0.65, 2800, 0.1, 0.1); tune(w['light'], 0.26, hn(-12, 2800), 0.8, SWORD); tune(w['light'], 0.26, vn, 0.5, SWORD); [A(Y.taiko(44, 1.1), w['light'] + 0.52 * i, 0.75, 0, 0.35) for i in range(4)]; run(w['dash'], w['cut'], 0.09, [(45, 3)], 1.0); A(Y.rise(0.9, 200, 6000), w['cut'] - 0.9, 0.45, rv=0.2); hit(w['cut'], AM, 0.9, 0.25)
    A(Y.glass([81, 88, 93], w['two'] - w['cut'] + 0.3, 0.05, 0.3, 0.6), w['cut'] + 0.25, 0.8, rv=0.6); hit(w['two'], AM, 1.15, 1.2); A(Y.crash(), w['two'], 0.6); A(Y.choir([57, 64, 69, 76], 1.6, 'a', 0.03, 0.4), w['two'], 0.75, rv=0.5); run(w['two'] + 0.55, w['close'], 0.100, [(41, 4), (43, 4), (45, 3), (40, 4)], 1.0); pad(FM + [69, 72], w['two'] + 0.9, w['suck'] + 0.8, 0.62, 2800, 0.2, 0.1, 13); pad(E7 + [68, 74], w['suck'] + 0.8, w['close'], 0.68, 3000, 0.2, 0.03, 14); tune(w['suck'], 0.28, hn(-12, 2800), 0.72, SWORD); hit(w['close'], AM, 1.0, 0.5)
    pad(CC + [67, 72], w['lift'], w['out'], 0.5, 2400, 0.2, 0.05); A(Y.rise(0.6, 200, 5600), w['out'] - 0.55, 0.36, rv=0.2); pad(GG + [67, 71, 74], w['out'], w['land'], 0.62, 3000, 0.05, 0.05); tune(w['lift'], 0.30, hn(-12, 2600), 0.72, HOME[:7]); hit(w['fall'], FM, 0.9, 1.1, 29); run(w['fall'] + 0.1, 12.1, 0.106, [(41, 4), (43, 4)], 0.95); pad(FM + [65, 69], w['fall'] + 0.3, 11.3, 0.6, 2800, 0.1, 0.1, 12); pad(GG + [67, 71], 11.3, 12.15, 0.65, 3000, 0.1, 0.05, 12); hit(12.15, CC, 0.95, 1.2, 36); pad(CC + [67, 72, 76], 12.15, L + 0.2, 0.55, 2400, 0.03, 0.7); harp([60, 64, 67, 72, 76, 79, 84], 12.2, 0.07, 0.5)
    # ---- 9. what noodles?
    w, L = m.at('s9'); q = 0.5; pad(CC + [67], 0, 2.05, 0.44, 1900, 0.6); pad(FM + [65], 2.05, 4.05, 0.42, 1700, 0.3); pad(GG, 4.05, 5.05, 0.42, 1700, 0.3); pad(CC + [67], 5.05, 6.6, 0.44, 1900, 0.3); pad(FM + [65], 6.6, 8.1, 0.42, 1700, 0.3, 0.6); tune(0.15, q, X.flute, 0.75, HOME, 12, 0.95); [A(X.harp(n, 1.6), t, 0.5, -0.2, 0.4) for n, t in ((48, 0.1), (55, 0.6), (60, 1.1), (41, 2.1), (48, 2.6), (53, 3.1), (43, 4.1), (50, 4.6), (48, 5.1), (55, 5.6), (60, 6.1), (41, 6.6), (48, 7.1))]; tune(w['smile'] + 0.1, 0.36, Y.box, 0.7, HOME[:7], 12, 1.9)
    pad([44, 57, 60], w['ask'], 9.45, 0.30, 800, 0.6, 0.3); [A(Y.box(n, 2.2, 0.75), t, 0.95, 0.1, 0.5) for n, t in ((76, 9.0), (79, 9.25), (78, 9.55))]; A(Y.box(85, 2.4, 0.7), 9.56, 0.4, -0.2, 0.55); A(Y.glass([75, 78, 81], 2.2, 0.4, 0.6, 0.5), 9.6, 0.7, rv=0.6); A(Y.drone(33, L - 9.6, 0.8, 0.2), 9.6, 0.8); [A(Y.piano(n, 2.0, 0.45), t, 0.7, 0.1, 0.5) for n, t in ((64, 10.4), (63, 10.95))]
    # ---- 10. the same sword
    w, L = m.at('s10'); A(Y.drone(28, w['rip'], 0.3, 0.1), 0, 0.95); pad(BD, 0, w['open'], 0.44, 1200, 0.6, 0.1, 6); hit(w['open'], ODD, 0.6, 0.6); pad(ODD + [69, 75], w['open'], w['rip'], 0.7, 2800, 0.7, 0.02, 14); A(Y.rise(1.0, 120, 5600), w['rip'] - 1.0, 0.45, rv=0.25); hit(w['rip'], ODD, 1.2, 1.1, 28); A(Y.braam(2.0, 28), w['rip'], 1.25, rv=0.45); A(Y.crash(), w['rip'], 0.55); A(Y.drone(28, 1.9, 0.2, 0.9), 3.0, 0.5)
    a, b = w['man'], w['sword']; A(Y.choir([45, 52, 57, 60], b - a + 0.6, 'o', 0.8, 0.5), a - 0.1, 0.95, rv=0.6); A(Y.drone(33, w['say'] - a, 0.8, 0.5), a, 0.8); tune(a + 0.1, 0.42, hn(-24, 1500), 0.62, SWORD[:4]); pad(AM, b, w['say'], 0.46, 1500, 0.4, 0.3, 6); [A(Y.box(n, 2.4, 0.75), b + 0.1 + 0.42 * i, 0.8, (-0.5, 0.5)[i % 2], 0.6) for i, n in enumerate((69, 69, 76, 76, 77))]; A(Y.glass([69, 76, 81, 88], 2.6, 0.4, 0.8, 0.6), b, 0.8, rv=0.6)
    A(Y.choir([45, 51, 57], w['who'] - w['say'] + 0.4, 'o', 0.3, 0.3), w['say'], 0.7, rv=0.6); A(Y.taiko(40, 1.4), w['say'], 0.8, 0, 0.35); pad(BD + [65, 68], w['who'] - 0.2, 11.2, 0.6, 2400, 0.7, 0.03, 12); hit(11.2, AM, 1.0, 0.9, 33); A(Y.braam(1.5, 33), 11.2, 0.9, rv=0.4); A(Y.choir([57, 60, 64, 69], 1.4, 'a', 0.03, 0.6), 11.2, 0.7, rv=0.55)
    f = 12.1; end = L - 0.22
    for i, t in grid(f, end - 0.2, 0.55): A(Y.taiko(40, 1.0), t, 0.55 + 0.03 * i, 0, 0.3); A(S.bass(33, 0.4, 320), t, 0.45, 0, 0.05); i > 4 and A(Y.taiko(52, 0.5), t + 0.275, 0.35 + 0.03 * i, 0, 0.3)
    pad(AM, f, 14.2, 0.44, 1300, 0.6, 0.3, 6); pad(FM + [65], 14.2, 15.8, 0.52, 1800, 0.3, 0.2, 9); pad(E7 + [68, 74, 77], 15.8, end, 0.72, 3200, 0.5, 0.01, 14); tune(f + 0.2, 0.34, hn(-24, 1700), 0.55, SWORD); tune(15.0, 0.33, hn(-12, 2700), 0.7, SWORD[:5]); A(Y.rise(1.5, 120, 6000), end - 1.5, 0.5, rv=0.1)          # cut off: to be continued
    return m.out()


# ================================================================ sound effects
def rip(dur=1.0, seed=1, low=1.0):
    """The air is torn like cloth: a run of quick snaps that gets faster, over a low groan."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR; k = t / dur; pul = np.zeros(n, np.float32); q = 0.0
    while q < dur - 0.01: i = int(q * SR); pul[i:i + 60] += (0.5 + 0.5 * r.random()) * np.hanning(60)[: max(0, min(60, n - i))]; q += (0.012 - 0.008 * q / dur) * (0.6 + 0.8 * r.random())
    x = S.bandpass(r.standard_normal(n).astype(np.float32) * (0.15 + pul), 2100, 0.6); x = x / np.abs(x).max(); g = np.sin(2 * np.pi * np.cumsum(70 - 34 * k) / SR) * low; return ((x + 0.7 * g) * np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.12) * 0.8).astype(np.float32)


def ring(f=880, dur=1.8, seed=1):
    """The sword sings: glassy partials that beat against each other."""
    n = int(dur * SR); t = np.arange(n) / SR; y = sum(a * np.sin(2 * np.pi * f * q * t + q) * np.exp(-t / d) for q, a, d in ((1, 1.0, .7), (1.007, .8, .7), (2.76, .5, .4), (2.79, .35, .4), (5.4, .22, .2))); return (y / np.abs(y).max() * np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.1) * 0.7).astype(np.float32)


def whisper(dur=2.0, seed=1):
    """A voice without a voice: breath that is shaped like syllables (no words)."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR; x = r.standard_normal(n).astype(np.float32); y = np.zeros(n, np.float32); q = 0.02
    while q < dur - 0.16:
        d = 0.10 + 0.09 * r.random(); i, j = int(q * SR), int((q + d) * SR); f = 500 + 900 * r.random(); s = x[i:j]; y[i:j] += (S.bandpass(s, f, 3) * 2 + S.bandpass(s, f * 2.4, 3) + 0.25 * S.highpass(s, 4200)) * np.hanning(j - i); q += d * (1.05 + 0.4 * r.random())
    return (y / np.abs(y).max() * 0.8).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16); ar = np.arange
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    panic = lambda t0, t1, g: bed(Y.murmur(3.2, 26, 9), t0, t1, g, 0.2, 0.3); beast = lambda t, g, f=120, p=0.0, d=0.7, s=1: P(Y.roar(d, f, s), t, g, p, 0.3); heart = lambda ts, g: [P(X.heart(1.0, 0.75, 0.85), t, g, 0, 0.25) for t in ts]
    boom = lambda t, g, d=2.0: (P(S.impact(d, 1.0), t, g, 0, 0.35), P(S.thud(0.5), t, g - 2))
    # 1
    w, L = b.at('s1'); panic(0, L, -13); steps(ar(0.05, w['face'], 0.13), -15, -0.3); steps(ar(0.1, w['face'], 0.17), -16, 0.4); steps(ar(w['ohm'], w['leap'], 0.2), -9); beast(0.25, -10, 95, -0.4, 0.9, 2); beast(2.6, -13, 130, 0.4, 0.6, 3); [P(S.thud(0.4), t, -10, p, 0.2) for t, p in ((0.6, -.3), (1.2, .3), (1.8, -.2), (2.9, .2))]; P(S.whoosh(0.7, 300, 2400), w['leap'] - 0.1, -8, 0, 0.2); beast(w['leap'], -7, 82, 0, 0.9, 5)
    # 2
    w, L = b.at('s2'); c = w['crack']; bed(M, 0, c, -27); [P(X.bird(k, 2 + k % 3), t, -24, p, 0.4) for t, p, k in ((0.2, -.5, 1), (1.6, .5, 2), (2.9, -.3, 3))]; [P(Y.knock(1.8), t, -22, 0.2) for t in (1.0, 1.13, 2.2, 2.33, 3.2)]; bed(Wi, 0, L, -30)
    boom(c, -9, 1.2); P(rip(1.1, 3), c, -7, 0, 0.35); P(X.cracks(0.8, 5), c + 0.1, -11, 0.2, 0.3)
    for i, (t, p) in enumerate(((0.0, -.4), (0.45, .3), (0.95, -.1), (1.35, .5))): t += w['fall']; P(X.slide_down(1300, 260, 0.45), t - 0.42, -21, p, 0.25); P(S.impact(1.0, 0.8), t, -8 - i, p, 0.25); beast(t + 0.12, -14 - i, 110 + 25 * i, p, 0.5, i + 1)
    panic(w['fall'], w['turn'], -15); P(Y.knock(0.8), w['turn'] - 0.3, -14, -0.3); P(X.swish(0.3), w['turn'] - 0.2, -14); heart((w['turn'] + 0.15, w['turn'] + 0.8), -8); steps(ar(w['run'], w['up'], 0.17), -14, 0.3); [P(Y.step(0.6), w['up'] + 0.1 + 0.19 * i, -17 - i, 0.3, 0.4) for i in range(6)]; bed(Wi, w['turn'], L, -22)
    # 3
    w, L = b.at('s3'); bed(Wi, 0, L, -22); [P(X.creak(1.3, 74, 3 + i), t, -9, p, 0.35) for i, (t, p) in enumerate(((0.5, -.2), (1.9, .2), (3.2, 0)))]; P(S.rumble_rise(1.6), 0.7, -10, 0, 0.3); [P(S.thud(0.35), t, -13, p, 0.2) for t, p in ((1.6, .4), (2.2, -.4), (2.9, .3))]; bed(M, w['crowd'] - 0.2, w['lid'], -18); P(X.swish(0.3), w['lid'] + 0.2, -11); P(Y.clunk(3.0, 0.5), w['lid'] + 0.42, -9, 0, 0.3)
    P(S.whoosh(0.35, 1600, 300), w['clang'] - 0.32, -13); P(Y.clunk(2.4, 0.9), w['clang'], -5, 0, 0.35); P(ring(620, 1.2), w['clang'], -11, 0, 0.4); P(S.thud(0.4), w['clang'], -7); steps(ar(w['run'] - 0.4, w['slide'], 0.16), -8); P(S.whoosh(0.9, 600, 1800), w['slide'], -9, 0, 0.2); P(X.rustle(0.9, 4), w['slide'], -10); beast(w['slide'] + 0.1, -8, 88, 0.2, 0.9, 6); [P(S.thud(0.6), t, -6, p, 0.25) for t, p in ((w['run'], -.4), (w['slide'] + 0.55, .4))]; steps(ar(w['slide'] + 0.95, L, 0.16), -12)
    # 4
    w, L = b.at('s4'); bed(Wi, 0, L, -25); [P(X.creak(1.2, 66, 13 + i), t, -13, p, 0.4) for i, (t, p) in enumerate(((0.2, -.3), (2.1, .3), (4.9, 0), (7.4, -.3)))]; [P(S.thud(0.25), t, -18, p, 0.3) for t, p in ((0.9, .4), (1.5, -.4), (6.6, .3))]; steps((1.9, 2.15, 2.4), -13, -0.2); [P(X.creak(0.7, 120, 23 + i), w['push'] + 0.1 + 0.75 * i, -9, 0, 0.25) for i in range(3)]; P(S.thud(0.4), 5.2, -9)
    P(ring(660, 2.4, 2), w['see'], -10, 0.2, 0.6); P(whisper(1.7, 5), w['see'] + 0.9, -20, 0.4, 0.6); P(ring(660, 1.6, 3), 7.4, -14, 0.2, 0.6); steps((7.9, 8.15, 8.4), -13); P(Y.step(1.0), w['grab'], -9); P(S.rumble_rise(0.8), w['grab'] - 0.02, -9, 0, 0.3); P(X.creak(0.6, 260, 9), w['grab'] + 0.1, -11, 0, 0.3); P(X.whip(0.35, 900, 5000), w['pull'] - 0.1, -6, 0, 0.3); P(ring(990, 1.7, 4), w['pull'], -5, 0, 0.5); boom(w['pull'], -7, 1.4)
    # 5
    w, L = b.at('s5'); o = w['open']; P(rip(1.2, 7), w['rip'] - 0.1, -2, 0, 0.35); boom(w['rip'], -4, 1.5); P(X.cracks(1.0, 8), w['rip'] + 0.05, -7, 0, 0.3); bed(Wi, w['rip'], o - 0.5, -20, 0.3, 0.3); heart((3.2, 4.15, 5.0), -8); boom(o, 0, 2.4); P(rip(1.4, 9, 1.4), o, -3, 0, 0.4); P(Y.glass_break(1.2, 60, 4), o + 0.05, -11, 0, 0.4); bed(Wi, o, L, -13, 0.1, 0.3)
    [(P(S.impact(1.4, 1.0), t, -2, p, 0.3), P(X.cracks(0.6, 11), t + 0.03, -9, p, 0.3)) for t, p in ((w['hand'], -.4), (w['hand2'], .4))]; P(Y.roar(1.6, 52, 6), w['climb'], -5, 0, 0.4); P(S.rumble_rise(2.4), w['climb'], -6, 0, 0.3); [P(X.creak(0.9, 60, 31 + i), w['climb'] + 0.5 + 0.8 * i, -10, 0.3 * (-1) ** i, 0.3) for i in range(3)]; boom(w['roof'], 0, 2.0); P(X.cracks(0.9, 12), w['roof'] + 0.02, -5, 0, 0.3); [P(S.thud(0.35), w['roof'] + 0.45 + 0.13 * i, -8 - i, 0.5 * np.sin(2.1 * i), 0.25) for i in range(6)]; P(Y.roar(1.3, 46, 8), w['roof'] + 0.25, -4, 0, 0.45)
    # 6
    w, L = b.at('s6'); steps(ar(0.03, w['hit'] - 0.3, 0.16), -9); P(X.whip(0.4, 600, 4200), w['hit'] - 0.12, -4, 0, 0.25); P(ring(880, 1.0, 5), w['hit'], -11, 0, 0.4); P(S.whoosh(1.1, 1800, 240), w['hit'] + 0.1, -10, 0, 0.5); P(X.whip(0.4, 600, 3400), w['pass'] + 0.6, -10, 0.3, 0.4); P(X.whip(0.4, 600, 3000), w['pass'] + 1.4, -11, -0.3, 0.4); P(Y.roar(1.0, 50, 9), 3.7, -11, 0, 0.4)
    P(S.whoosh(0.5, 200, 1800), w['swat'] - 0.4, -4, 0, 0.2); boom(w['swat'], -2, 1.4); P(S.whoosh(0.9, 2200, 400), w['swat'] + 0.15, -8, 0.3, 0.2); boom(w['door'], 0, 1.4); P(Y.clunk(0.8, 0.9), w['door'], -3, 0.2, 0.35); P(ring(420, 1.0, 6), w['door'] + 0.3, -15, 0.3, 0.4); P(Y.clunk(2.8, 0.6), w['door'] + 0.42, -11, 0.4, 0.4); [P(S.impact(1.0, 0.8), t, -5, 0, 0.3) for t in (w['turn'] + 0.1, w['turn'] + 1.65)]; P(Y.roar(1.5, 44, 12), w['turn'] + 0.7, -7, -0.2, 0.45); bed(Wi, 0, L, -22)
    # 7
    w, L = b.at('s7'); heart((*ar(0.15, w['shout'] - 0.4, 0.95), *ar(w['shout'], w['all'] - 0.1, 0.55)), -4); P(ring(660, 2.0, 7), w['eye'], -9, 0.3, 0.6); P(X.gulp(), w['eye'] + 0.2, -22); P(whisper(1.0, 11), w['ask'], -16, 0.5, 0.65); P(whisper(1.0, 12), w['ask'] + 0.95, -16, -0.5, 0.65); P(whisper(0.7, 13), 4.0, -17, 0.4, 0.65); P(X.creak(0.8, 180, 41), w['door'] + 0.4, -15, 0.4, 0.4); bed(Wi, w['door'], w['pan'], -21); P(S.whoosh(0.5, 400, 1500), w['pan'] - 0.2, -17)
    P(X.whip(0.3, 700, 3600), w['shout'] + 0.75, -9, 0, 0.3); P(Y.step(1.0), w['shout'] + 0.8, -7); P(S.rumble_rise(1.5), w['all'] - 1.5, -6, 0, 0.3); boom(w['all'], -1, 1.6); P(ring(990, 1.6, 8), w['all'], -4, 0, 0.5); P(Y.sparkle(1.4, 1800, 40, 3), w['all'], -14, 0, 0.5)
    # 8
    w, L = b.at('s8'); P(ring(990, 2.0, 9), w['light'], -4, 0, 0.5); P(S.magic_sweep(1.4), w['light'], -11, 0, 0.4); P(Y.sparkle(1.6, 1700, 50, 5), w['light'], -14, 0, 0.5); steps(ar(w['dash'], w['cut'] - 0.2, 0.14), -7); P(S.whoosh(0.8, 300, 3600), w['dash'] + 0.1, -7); P(X.whip(0.5, 500, 6000), w['cut'] - 0.15, 0, 0, 0.3); P(ring(1320, 1.6, 10), w['cut'], -3, 0, 0.6)
    boom(w['two'], 1, 2.2); P(rip(1.3, 21, 1.3), w['two'], -1, 0, 0.4); P(Y.glass_break(1.5, 80, 6), w['two'] + 0.04, -6, 0, 0.45); [P(Y.clunk(0.7, 0.8), w['two'] + t, -5, p, 0.3) for t, p in ((0.32, -.5), (0.45, .1))]; P(Y.roar(2.2, 58, 14), w['suck'] - 0.2, -3, 0, 0.45); bed(Wi, w['suck'] - 0.5, w['close'], -5, 0.4, 0.05); P(Y.suck(1.5, True), w['close'] - 1.5, -5, 0, 0.3); P(X.slide_down(700, 90, 1.6), w['suck'] + 0.6, -16, 0, 0.4); boom(w['close'], -2, 1.3); P(Y.suck(0.3, False), w['close'], -8)
    steps((w['lift'] + 0.1, w['lift'] + 0.27, w['lift'] + 0.44, w['lift'] + 0.6), -7); P(Y.glass_break(0.9, 50, 9), w['out'] - 0.02, -7, 0, 0.35); bed(Wi, w['out'], w['land'], -7, 0.05, 0.05); P(S.whoosh(0.8, 300, 2400), w['out'], -8); P(S.boing(0.6), w['land'], -13, 0, 0.2); P(X.flutter(0.6), w['land'], -9); P(S.thud(0.4), w['land'], -5); P(S.thud(0.4), 10.85, -7); steps(ar(10.95, 12.3, 0.15), -8)
    boom(w['fall'] + 0.15, 0, 2.4); P(X.tear(2.6, 1.0, 5), w['fall'], -3, 0, 0.35); P(S.rumble_rise(1.4), w['fall'], -4, 0, 0.3); [P(S.impact(1.2, 0.9), w['fall'] + t, -4, p, 0.3) for t, p in ((0.6, -.3), (1.0, .3), (1.4, 0))]; bed(Wi, 11.0, L, -12, 0.3, 0.8); [P(S.thud(0.3), 12.2 + 0.17 * i, -13 - 1.5 * i, 0.5 * np.sin(2.3 * i), 0.3) for i in range(6)]
    # 9
    w, L = b.at('s9'); bed(Wi, 0, L, -28); [P(X.bird(k, 2 + k % 3), t, -23, p, 0.4) for t, p, k in ((0.5, -.5, 1), (2.6, .5, 2), (5.6, -.4, 3), (7.2, .5, 4))]; P(Y.cheer(1.6), 0.5, -24, 0.3, 0.4); P(Y.step(0.6), 0.85, -15); P(X.rustle(0.25, 3), w['arm'] + 0.1, -14); P(Y.clunk(3.4, 0.25), 2.8, -14, 0, 0.2); P(X.rustle(0.4, 5), w['pocket'], -12); P(S.pop(420, 900), w['pocket'] + 0.35, -17); P(ring(660, 1.4, 11), 8.35, -13, 0, 0.6); P(whisper(0.7, 21), 8.45, -20, 0.4, 0.65); P(ring(655, 1.6, 12), 9.55, -12, 0, 0.6); heart((10.2, 10.9), -9)
    # 10
    w, L = b.at('s10'); bed(Wi, 0, w['rip'], -13, 0.3, 0.1); P(S.rumble_rise(1.2), 0.2, -7, 0, 0.3); P(rip(0.9, 31), w['open'], -5, 0, 0.4); P(rip(1.7, 33, 1.6), w['rip'], 1, 0, 0.45); boom(w['rip'], 2, 2.6); P(Y.glass_break(1.6, 90, 8), w['rip'] + 0.05, -8, 0, 0.5); [P(S.zap(0.5, 3 + i), w['rip'] + t, -12, p, 0.4) for i, (t, p) in enumerate(((0.35, -.5), (0.7, .5), (1.05, 0)))]; panic(1.6, 3.2, -17); bed(Wi, w['rip'], L - 0.25, -17, 0.1, 0.02); heart((3.5, 4.1), -6)
    P(X.flutter(2.0), w['man'] + 0.1, -13, 0, 0.4); P(S.whoosh(1.6, 1200, 220), w['man'], -12, 0, 0.45); P(ring(660, 2.2, 13), w['sword'], -6, -0.4, 0.6); P(ring(664, 2.0, 14), 7.6, -6, 0.4, 0.6); P(whisper(0.9, 31), 7.0, -17, -0.5, 0.65); P(whisper(0.9, 32), 7.8, -17, 0.5, 0.65); P(X.whip(0.4, 500, 4200), w['say'] + 0.15, -6, 0, 0.4); P(X.flutter(1.6), w['say'] + 0.4, -16, 0, 0.4); boom(11.2, -4, 1.6)
    P(Y.step(1.0), 12.15, -8); P(X.whip(0.3, 600, 3200), 12.1, -9, 0.2, 0.3); heart(ar(12.4, L - 0.6, 0.55), -7); P(S.zap(0.5, 8), 12.6, -18, -0.5, 0.4); P(S.zap(0.5, 9), 14.4, -19, 0.5, 0.4); P(ring(664, 1.3, 15), 15.9, -8, 0, 0.5); P(S.rumble_rise(1.3), L - 1.55, -5, 0, 0.1); P(X.whip(0.25, 900, 6000), L - 0.42, -5, 0, 0.1)
    return b.out()


def under(vo, depth=11.0):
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
