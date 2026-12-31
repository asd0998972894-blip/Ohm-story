"""What if the earth stopped: narration track, music and SFX for the whole film (all self-made), then the OHM mix.

    python3 episodes/2026-12-31_earth_stops/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/earth_stops/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
New music for this film: the "round" (sol do re mi sol mi re do), a tune that goes round and comes home, in C major. While the earth turns it rocks in three;
when the earth stops it is cut off in the middle; at the door without a house it comes back slowly on the piano; on the bicycle it runs again, because now Ohm turns.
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
ENG = ROOT / 'engine/episodes/earth_stops'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, Array.from({{ length: 11 }}, (_, i) => k['K' + (i + 1)])]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10, K11 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N
ROUND = [(0, 67, 1), (1, 72, 1), (2, 74, 1), (3, 76, 2), (5, 79, 1), (6, 76, 1), (7, 74, 1), (8, 72, 3)]       # the round, in three
LOW = [(b, n - 3 if n in (76, 79) else n, d) for b, n, d in ROUND]                                              # its shadow, darker


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def aah(ch, t0, t1, g=0.5, a=0.3, r=0.4): A(Y.choir(ch, max(0.3, t1 - t0), 'a', a, r), t0, g, rv=0.55)
    def tune(t0, q, inst, g=0.9, notes=ROUND, up=0, ring=1.0, pan=0.1, until=1e9): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes if t0 + b * q < until]
    def hit(t, ch, g=1.0, dur=1.4, low=36): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35)
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def beats(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def keys(ns, g=0.7, d=2.2): [A(Y.piano(n, d, 0.5), t, g, 0.1, 0.45) for n, t in ns]
    def waltz(t0, t1, q, chords, g=1.0):                                                            # plucked: low, high, high
        for i, t in grid(t0, t1, q):
            c = chords[(i // 3) % len(chords)]; A(Y.pizz(c[0] if i % 3 == 0 else c[1 + (i % 2)], 0.4, 0.8 if i % 3 == 0 else 0.5), t, 0.62 * g, 0.25 * (-1) ** i, 0.22)
            if i % 3 == 0: A(S.bass(c[0] - 12, q * 1.8, 500), t, 0.38 * g, 0, 0.03)
    def run(t0, t1, e, roots, g=1.0, drums=True):                                                   # eighths that push forward
        for i, t in grid(t0, t1, e):
            s = i % 8; r = roots[(i // 8) % len(roots)]; A(Y.spicc(r + (0, 12, 7, 12, 0, 12, 7, 15)[s], 0.11, 0.9 if s in (0, 3, 6) else 0.5, 2900), t, 0.75 * g, -0.35 if i % 2 else 0.3, 0.12)
            if s in (0, 3, 6): A(Y.taiko(50 if s == 0 else 64, 0.45), t, 0.55 * g, 0, 0.2); A(S.bass(r - 12, e * 2.4, 620), t, 0.45 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.7 * g, rv=0.03)
            if drums and s == 4: A(Sn, t, 0.36 * g, 0.05, 0.2)
            if drums and s % 2: A(Ht, t, 0.18 * g, 0.4)
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    box = lambda n, d: Y.box(n, max(1.2, d), 0.7)
    pizz = lambda n, d: Y.pizz(n, 0.42, 0.8)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1600, 0.05, 0.14)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.1, 0.9)
    C, F, G, AM, EM, DM = [48, 55, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62], [45, 52, 57, 60], [40, 52, 55, 59], [38, 50, 57, 62]
    CM, AB, BB, FM = [48, 55, 60, 63], [44, 51, 56, 60], [46, 53, 58, 62], [41, 53, 56, 60]
    ODD = [36, 48, 54, 63]                                                                          # C, F sharp, E flat: something is wrong
    # ---- 1. the earth turns, and stops in the middle of the tune
    m.at('s1'); w = K1; A(Y.taiko(48, 1.2), 0.03, 0.5, rv=0.35); pad(C + [67], 0.02, w['stop'] - 0.02, 0.5, 2200, 0.1, 0.02); tune(0.05, 0.21, box, 0.8, ROUND, 12, 1.5, until=w['stop'] - 0.05); aah([60, 64, 67], 0.1, w['stop'] - 0.05, 0.34, 0.3, 0.05); hit(w['stop'], ODD, 1.05, 0.9); A(Y.braam(1.7, 36), w['stop'], 0.85, rv=0.35); A(Y.rise(0.65, 200, 5200), w['land'] - 0.65, 0.30, rv=0.2)
    hit(w['land'], CM, 0.6, 0.5); [A(X.harp(n, 1.4), t, 0.7, p, 0.4) for n, t, p in ((79, w['h1'], -.3), (84, w['h2'], 0), (91, w['h3'], .3))]; pad(CM, w['land'] + 0.1, w['stand'], 0.46, 1400, 0.2, 0.2, 5); waltz(w['where'], w['len'], 0.22, [(48, 63, 67), (44, 60, 63)], 0.8); pad(AB, w['stand'], w['len'] + 0.05, 0.42, 1500, 0.2, 0.2)
    # ---- 2. the brake
    m.at('s2'); w = K2; waltz(0, w['feet'], 0.215, [(48, 64, 67), (45, 60, 64), (41, 60, 65), (43, 59, 65)], 1.0); pad(CM, 0, w['dog'], 0.40, 1300, 0.1, 0.1, 5); pad(F, w['dog'], w['hug'], 0.40, 1500, 0.2); tune(w['dog'] + 0.05, 0.215, pizz, 0.70, ROUND, 0); pad(G, w['hug'], w['feet'], 0.42, 1500, 0.2, 0.1)
    run(w['feet'], w['brake'] - 0.05, 0.125, [48, 44, 46, 43], 0.75); pad(CM + [67], w['feet'], w['fast'], 0.46, 1700, 0.2, 0.1, 8); pad([48, 55, 60, 63, 67, 72], w['fast'], w['brake'] - 0.03, 0.56, 2600, 0.8, 0.02, 13); A(Y.rise(1.4, 140, 5600), w['brake'] - 1.4, 0.40, rv=0.2)
    hit(w['brake'], ODD, 1.15, 0.8); A(Y.braam(2.0, 36), w['brake'], 0.95, rv=0.35); run(w['fly'], w['life'], 0.108, [36, 37], 1.0); pad([48, 54, 60, 63, 66], w['fly'], w['life'], 0.55, 2500, 0.1, 0.05, 13); aah([48, 54, 63, 66], w['no'], w['house'], 0.52, 0.2); hit(w['life'], CM, 0.9, 0.7); pad(CM, w['life'], w['house'], 0.5, 1700, 0.1, 0.1, 10); hit(w['house'], ODD, 0.85, 0.6)
    pad([48, 55, 63], w['lot'] - 0.2, w['len'] + 0.1, 0.36, 900, 0.3, 0.2); keys([(75, w['lot'] + 0.15), (72, w['lot'] + 0.7)], 0.66)
    # ---- 3. up in the air
    m.at('s3'); w = K3; waltz(0, w['sky'], 0.18, [(48, 64, 67), (43, 62, 67)], 1.0); pad(C, 0, w['sky'], 0.40, 1900, 0.1, 0.1); A(Y.rise(1.0, 200, 5000), w['up'] - 0.9, 0.26, rv=0.2); hit(w['sky'], F, 0.65, 1.0); pad(F + [65, 69], w['sky'], w['safe'], 0.50, 2300, 0.1, 0.2); tune(w['sky'] + 0.05, 0.235, brass, 0.50, ROUND, 0); aah([60, 65, 69], w['sky'], w['safe'], 0.36); harp([72, 76, 79, 84, 88, 91], w['safe'], 0.05, 0.5); pad(C + [67], w['safe'], w['land'], 0.48, 2300, 0.05, 0.05)
    A(Y.braam(1.2, 36), w['land'] + 0.05, 0.45, rv=0.35); run(w['land'] + 0.1, w['circle'], 0.112, [36, 39], 0.92); pad(ODD, w['land'], w['circle'], 0.50, 2100, 0.3, 0.05, 12); hit(w['touch'], ODD, 0.8, 0.5); pad(FM, w['circle'], w['empty'], 0.42, 1300, 0.1, 0.1); [A(Y.bigtick(i % 2 == 0), t, 0.45, 0.1, 0.3) for i, t in grid(w['circle'], w['last'], 0.21)]; pad([41, 53, 56, 62], w['empty'], w['last'] + 0.05, 0.42, 1300, 0.2, 0.02, 6)
    A(X.slide_down(1500, 240, 1.4), w['last'] + 0.95, 0.20, 0, 0.4); hit(w['last'] + 1.35, CM, 0.85, 0.8); pad(CM, w['last'] + 1.2, w['len'] + 0.05, 0.44, 1200, 0.1, 0.1)
    # ---- 4. the pole
    m.at('s4'); w = K4; pad(AM, 0, w['spin'], 0.36, 1200, 0.2); waltz(w['spin'], w['pole'], 0.26, [(45, 60, 64), (41, 60, 65), (48, 64, 67), (43, 62, 67)], 0.85); tune(w['spin'] + 0.05, 0.26, box, 0.68, ROUND, 12, 1.6); pad(F, w['spin'], w['look'] + 1.2, 0.36, 1300, 0.3); pad(G, w['look'] + 1.1, w['pole'], 0.40, 1500, 0.3, 0.2); harp([67, 72, 76, 79, 84, 88], w['pole'] + 0.35, 0.06, 0.5); pad(C, w['pole'], w['snow'], 0.46, 1900, 0.1, 0.2); waltz(w['pole'] + 0.1, w['snow'], 0.26, [(48, 64, 67), (41, 60, 65)], 0.8)
    hit(w['snow'], CM, 0.55, 1.0); pad(CM, w['snow'], w['three'], 0.46, 1300, 0.2, 0.1, 5); aah([60, 63, 67], w['snow'], w['three'], 0.34, 0.5); [(A(Y.taiko(46, 1.0), t, 0.9, 0, 0.35), A(Y.bigtick(True), t, 0.6, 0, 0.3)) for t in (w['three'], w['two'], w['one'])]; pad([48, 54, 60, 63, 66], w['three'], w['stop'] - 0.02, 0.54, 2500, 1.1, 0.01, 13); A(Y.rise(1.4, 130, 5600), w['stop'] - 1.4, 0.38, rv=0.2)
    hit(w['stop'], ODD, 1.1, 0.8); A(Y.braam(1.5, 36), w['stop'], 0.85, rv=0.35); A(Y.glass([72, 79], 1.6, 0.2, 0.6, 0.4), w['stop'] + 0.4, 0.4, rv=0.6); [A(Y.pizz(n, 0.4, 0.9), w['step'] + t, 0.8, 0.1, 0.25) for n, t in ((55, 0.02), (60, 0.36), (67, 1.0), (72, 1.18), (76, 1.36))]; pad(C, w['step'] + 0.9, w['len'] + 0.05, 0.40, 2000, 0.05, 0.1)
    # ---- 5. the water
    m.at('s5'); w = K5; [A(Y.pizz(n, 0.4, 0.7), t, 0.55, 0.1, 0.25) for n, t in ((60, 0.05), (63, 0.4), (60, 1.25), (66, 1.65))]; pad(CM, 0, w['cut'], 0.38, 1000, 0.2, 0.1, 4); pad(AB, w['cut'], w['km'], 0.46, 1500, 0.4, 0.2); waltz(w['cut'], w['none'], 0.27, [(44, 60, 63), (46, 62, 65)], 0.72); pad(BB, w['km'], w['none'], 0.48, 1700, 0.2, 0.1); pad(ODD, w['none'], w['back'], 0.52, 1800, 0.5, 0.1, 8); A(Y.rise(1.4, 120, 3800), w['run'] - 0.4, 0.28, rv=0.2)
    beats(w['back'], w['wall'], 0.5, 0.65); pad([36, 48, 54, 63, 66], w['back'], w['len'] - 0.02, 0.58, 2600, 1.6, 0.05, 13); run(w['wall'], w['len'] - 0.05, 0.105, [36, 37], 0.95); aah([48, 54, 63, 66, 72], w['sea'] - 0.2, w['len'], 0.6, 0.6); hit(w['sea'], ODD, 0.95, 0.8); A(Y.braam(2.0, 36), w['sea'], 0.85, rv=0.35)
    # ---- 6. a map with only one road
    m.at('s6'); w = K6; run(0, w['north'], 0.125, [45, 41], 0.8); pad(AM + [69], 0, w['north'], 0.5, 2300, 0.05, 0.2, 10); hit(w['north'], AM, 0.6, 1.0, 33); pad(AM, w['north'], 3.8, 0.46, 1300, 0.2); pad(EM, 3.7, w['map'], 0.46, 1200, 0.3); aah([57, 64, 69], w['north'], w['map'], 0.42, 0.5); tune(w['north'] + 0.3, 0.33, piano, 0.72, LOW, 0); pad(F, w['map'], w['thai'], 0.46, 1600, 0.3, 0.1); harp([60, 65, 69, 72, 77, 81, 84], w['map'] + 0.2, 0.17, 0.4)
    hit(w['thai'], C, 0.75, 1.0); A(S.bell(1568, 1.2), w['thai'], 0.35, 0, 0.5); pad(C + [67], w['thai'], w['ohm'], 0.48, 2100, 0.05); pad(AM, w['ohm'], w['turn'], 0.44, 1200, 0.2, 0.2, 5); beats(w['ohm'] + 0.1, w['turn'], 0.75, 0.5); pad(F + [69], w['turn'], w['turn'] + 1.3, 0.50, 1900, 0.4, 0.2); pad(G + [67, 71], w['turn'] + 1.2, w['len'] + 0.15, 0.54, 2200, 0.3, 0.3); aah([59, 62, 67], w['turn'] + 0.4, w['len'] + 0.2, 0.48, 0.7)
    # ---- 7. one door
    m.at('s7'); w = K7; pad(C, 0, w['walk'], 0.40, 1300, 0.1); waltz(w['walk'], w['door'], 0.30, [(48, 60, 64), (41, 60, 65)], 0.55); pad(F, w['walk'] - 0.1, w['door'], 0.40, 1400, 0.3); pad(AM, w['door'], w['only'] + 0.1, 0.42, 1200, 0.2); pad([43, 50, 59, 65], w['only'], w['sit'], 0.42, 1200, 0.3); keys([(76, w['door'] + 0.1), (72, w['door'] + 0.65), (69, w['only'] + 0.1), (67, w['only'] + 0.8)], 0.66)
    pad(F, w['sit'] - 0.1, w['hug'], 0.42, 1200, 0.4); pad(C, w['hug'], w['home'], 0.44, 1300, 0.3); pad(F, w['home'] - 0.1, w['home'] + 1.0, 0.44, 1300, 0.3); pad(C, w['home'] + 0.9, w['len'] + 0.2, 0.42, 1200, 0.3, 0.4); tune(w['sit'] + 0.1, 0.42, piano, 0.86, ROUND, 0); aah([60, 64, 67], w['hug'], w['len'], 0.30, 0.8)
    # ---- 8. the sun does not go down
    m.at('s8'); w = K8; pad([48, 55, 60, 66], 0, w['year'], 0.44, 1300, 0.4, 0.2, 5); A(Y.glass([79, 84], 2.0, 0.3, 0.7, 0.5), 0.1, 0.4, rv=0.6); [A(Y.bigtick(i % 2 == 0), t, 0.38, 0.1, 0.3) for i, t in grid(w['year'], w['hot'], 0.36)]; pad(AB, w['year'], w['hot'], 0.44, 1500, 0.3, 0.1); tune(w['year'] + 0.1, 0.29, box, 0.55, LOW, 12, 1.6); hit(4.40, AB, 0.5, 0.6)
    hit(w['hot'], CM, 0.7, 0.6); run(w['hot'], w['cold'], 0.125, [36, 37], 0.75); pad([48, 54, 60, 63], w['hot'], w['cold'], 0.48, 2300, 0.05, 0.05, 12); A(Y.glass([84, 85, 91], 1.9, 0.02, 0.5, 0.6), w['cold'], 0.65, rv=0.6); pad([48, 56, 63], w['cold'], w['ok'], 0.40, 900, 0.1, 0.2, 6); pad(F, w['ok'], w['away'], 0.46, 1500, 0.3, 0.2); aah([60, 65, 69], w['band'] - 0.2, w['away'] + 0.2, 0.42, 0.4); harp([72, 77, 81, 84, 89], w['band'], 0.10, 0.45)
    pad(FM, w['away'], w['home'], 0.48, 1500, 0.3, 0.1, 6); pad(CM, w['home'], w['len'] + 0.1, 0.46, 1200, 0.2, 0.3); keys([(72, w['away'] + 0.1), (68, w['away'] + 0.7), (67, w['home'] + 0.05), (63, w['home'] + 0.7)], 0.7); beats(w['home'], w['len'], 0.8, 0.5)
    # ---- 9. the key
    m.at('s9'); w = K9; pad(CM, 0, w['dog'], 0.40, 1000, 0.3); pad(AB, w['dog'] - 0.1, w['go'], 0.42, 1100, 0.3); pad(FM, w['go'] - 0.1, w['never'] + 0.1, 0.44, 1200, 0.3); pad(G, w['never'], w['lock'], 0.46, 1400, 0.3, 0.1, 6); keys([(67, 0.1), (72, 0.7), (75, 1.5), (74, 2.1), (72, 2.8), (68, 3.4), (67, 4.0)], 0.68); beats(w['key'], w['lock'], 0.45, 0.55); hit(w['lock'] + 0.18, C, 0.7, 1.0); pad([48, 55, 60], w['lock'] + 0.2, w['carry'], 0.38, 1000, 0.1, 0.2); keys([(76, w['house']), (72, w['house'] + 0.5)], 0.62)
    waltz(w['carry'], w['ride'], 0.22, [(41, 60, 65), (43, 62, 67)], 0.85); pad(F, w['carry'], w['ride'], 0.44, 1700, 0.3, 0.1); A(Y.rise(0.8, 180, 5000), w['ride'] - 0.8, 0.28, rv=0.2); hit(w['ride'], C, 0.75, 0.8); run(w['ride'], w['len'], 0.125, [48, 45, 41, 43], 0.72); pad(C + [67], w['ride'], w['len'] + 0.05, 0.52, 2300, 0.05, 0.1); tune(w['ride'] + 0.05, 0.25, brass, 0.60, ROUND, 0)
    # ---- 10. the one who may not stop
    m.at('s10'); w = K10; run(0, w['up'], 0.125, [45, 41, 48, 43], 0.72); pad(AM + [69], 0, 1.0, 0.48, 2000, 0.05); pad(F + [69], 1.0, 2.0, 0.48, 2000, 0.1); pad(C + [67], 2.0, 3.0, 0.48, 2200, 0.1); pad(G + [67], 3.0, w['up'], 0.50, 2300, 0.1, 0.05); tune(0.1, 0.25, pizz, 0.6, ROUND, 0); aah([57, 62, 67, 71], w['never'], w['up'], 0.42, 0.3)
    hit(w['up'], F, 0.85, 1.2); A(Y.glass([77, 84], 2.0, 0.1, 0.8, 0.4), w['up'], 0.4, rv=0.6); pad(F + [65, 69], w['up'], w['who'], 0.52, 1900, 0.1, 0.2); aah([53, 60, 65, 69], w['up'], w['who'] + 0.2, 0.5, 0.2); pad(G + [67], w['who'], w['ohm'] - 0.05, 0.50, 1700, 0.3, 0.1, 6); tune(w['who'] + 0.05, 0.23, box, 0.62, ROUND, 12, 1.6); A(Y.rise(0.7, 180, 5200), w['ohm'] - 0.7, 0.32, rv=0.2)
    hit(w['ohm'], AM, 0.95, 1.4, 33); A(Y.braam(1.6, 33), w['ohm'], 0.6, rv=0.35); pad(AM + [64, 69], w['ohm'], w['len'] + 0.15, 0.54, 2300, 0.05, 0.3, 7); aah([57, 64, 69, 72], w['ohm'], w['len'] + 0.1, 0.55, 0.1); tune(w['ohm'] + 0.1, 0.30, brass, 0.55, ROUND[:6], 0)
    # ---- 11. the real one still turns
    m.at('s11'); w = K11; E = TOTAL - SC['s11']; waltz(0, w['tomorrow'], 0.24, [(48, 64, 67), (45, 60, 64), (41, 60, 65), (43, 59, 65)], 0.95); pad(C, 0, w['ms'], 0.34, 1500, 0.2); tune(0.1, 0.24, box, 0.72, ROUND, 12, 1.6); tune(0.1 + 12 * 0.24, 0.24, box, 0.62, ROUND, 12, 1.6, until=w['tomorrow']); harp([84, 88, 91], 3.75, 0.08, 0.45); pad(F, w['ms'], w['tomorrow'], 0.34, 1300, 0.2, 0.1)
    waltz(w['sleep'] + 0.35, E - 1.0, 0.30, [(41, 60, 65), (43, 59, 65), (48, 64, 67)], 0.65); pad(F, w['sleep'], w['sleep'] + 1.0, 0.34, 1200, 0.3); pad(C, w['sleep'] + 0.9, E - 0.2, 0.36, 1200, 0.3, 0.8); tune(w['sleep'] + 0.35, 0.27, box, 0.72, ROUND, 12, 1.8); [A(Y.box(n, 1.2, 0.7), E - 0.75 + 0.05 * i, 0.5, 0.1 * i, 0.5) for i, n in enumerate((72, 79, 84))]
    return m.out()


# ================================================================ sound effects
def splash(dur=1.6, seed=1, big=1.0):
    """A body of water that falls: a dull hit, then foam."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; w = r.standard_normal(n).astype(np.float32); x = 1.6 * S.lowpass(w, 420) * np.exp(-t / (0.28 * big)) * 3 + 0.8 * S.bandpass(w, 1500, 0.7) * (1 - np.exp(-t / 0.05)) * np.exp(-t / (0.42 * dur)) + 0.3 * S.highpass(w, 4200) * np.exp(-t / (0.3 * dur)); return (x / np.abs(x).max() * env(n, 0.004, 0.3)).astype(np.float32)


def sea(dur, seed=1, rate=0.4, deep=1.0):
    """Waves that breathe."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; w = r.standard_normal(n).astype(np.float32); s = 0.55 + 0.45 * np.sin(2 * np.pi * rate * t + seed); x = deep * 3.2 * S.lowpass(w, 260) * (0.7 + 0.3 * s) + 0.9 * S.bandpass(w, 900, 0.6) * s + 0.25 * S.highpass(w, 3800) * s ** 2; return (x / np.abs(x).max() * env(n, 0.1, 0.2)).astype(np.float32)


def engine(dur, f=74, slow=0.0, seed=2):
    """A small propeller plane. slow: seconds before the end where it starts to cough and die."""
    n = int(dur * SR); t = np.arange(n) / SR; k = np.ones(n) if slow <= 0 else np.clip((dur - t) / slow, 0, 1) ** 0.6; ph = 2 * np.pi * np.cumsum(f * (0.35 + 0.65 * k)) / SR; x = sum(a * np.sin(h * ph + h) for h, a in ((1, 1), (2, .7), (3, .5), (4, .32), (6, .2), (8, .12))); x = x * (0.72 + 0.28 * np.sin(ph / 2)) + 0.35 * S.lowpass(np.random.default_rng(seed).standard_normal(n).astype(np.float32), 900) * (0.6 + 0.4 * np.sin(ph)); x = np.tanh(1.3 * x); x *= k if slow > 0 else 1; return (x / np.abs(x).max() * env(n, 0.05, 0.08)).astype(np.float32)


def alarm(dur):
    """Two little bells and a hammer."""
    n = int(dur * SR); y = np.zeros(n + SR, np.float32); [S.place(y, S.bell(2350 if i % 2 else 2010, 0.22), t, 0.8) for i, t in enumerate(np.arange(0, dur - 0.03, 0.052))]; x = y[:n]; return (x / np.abs(x).max() * env(n, 0.002, 0.02)).astype(np.float32)


def bike(dur, rate=9.0, seed=4):
    """Chain and freewheel, tyre on dry earth."""
    n = int(dur * SR); y = np.zeros(n + SR, np.float32); tk = S.highpass(S.noise(0.012), 2600) * S.env_exp(int(0.012 * SR), 0.003); [S.place(y, tk, t, 0.5 + 0.3 * (i % 2)) for i, t in enumerate(np.arange(0, dur, 1 / rate))]; w = np.random.default_rng(seed).standard_normal(n).astype(np.float32); x = y[:n] + 0.22 * S.bandpass(w, 700, 0.8) * (0.7 + 0.3 * np.sin(2 * np.pi * 1.4 * np.arange(n) / SR)); return (x / np.abs(x).max() * env(n, 0.05, 0.1)).astype(np.float32)


def crack_heart():
    x = np.zeros(int(0.9 * SR), np.float32); S.place(x, Y.glass_break(0.7, 40, 3), 0.0, 0.8); S.place(x, S.pop(420, 140, 0.16), 0.0, 0.9); S.place(x, S.bell(880, 0.4), 0.02, 0.3); S.place(x, S.bell(622, 0.6), 0.14, 0.35); return S.norm(x, 0.95)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def yap(t0, n, gap, g, pan=0.15): [P(S.bark(1, 430 + 25 * (i % 2)), t0 + gap * i + 0.05 * (i % 2), g, pan, 0.2) for i in range(n)]
    CH = crack_heart()
    # 1
    b.at('s1'); w = K1; P(S.whoosh(1.7, 240, 1000), 0.0, -14, 0, 0.35); P(S.shimmer(1.5, 1500, 40, 3), 0.1, -20, 0, 0.5); P(X.creak(0.5, 150, 4), w['stop'] - 0.22, -7, 0, 0.35); P(S.impact(1.8, 1.1), w['stop'], 0, 0, 0.4); P(S.rumble_rise(0.8)[::-1].copy(), w['stop'] + 0.05, -8, 0, 0.3); P(S.whoosh(0.8, 300, 3800), w['dive'] - 0.05, -5, 0, 0.25); [P(S.pop(480 + 130 * i, 1100 + 200 * i, 0.10), t, -7, 0.3 * (i - 1), 0.3) for i, t in enumerate((w['h1'], w['h2'], w['h3']))]; bed(M, w['land'], w['len'], -27, 0.1, 0.1); [P(X.bird(k, 2), t, -21, p, 0.4) for t, p, k in ((w['land'] + 0.5, -.5, 1), (w['stand'], .5, 2))]; P(S.whoosh(0.3, 500, 1500), w['where'], -18); P(S.whoosh(0.3, 500, 1500), w['where'] + 0.75, -18)
    # 2
    b.at('s2'); w = K2; bed(M, 0, w['feet'], -25, 0.05, 0.1); P(X.honk(), 0.5, -20, 0.5, 0.3); P(S.whoosh(0.3, 400, 1200), w['dog'], -16); yap(w['dog'] + 0.35, 2, 0.32, -12); P(X.rustle(0.4, 5), w['dog'] + 1.0, -12); P(X.slide_up(420, 1200, 0.35), w['dog'] + 0.95, -19); P(S.boing(0.45), w['pack'], -13, -0.1, 0.2); P(X.rustle(0.3, 8), w['pack'], -11); steps((w['hug'] - 0.2, w['hug'] - 0.02), -10); P(X.rustle(0.4, 9), w['hug'] + 0.1, -9); P(H1.clang(420, 0.5, 9, 0.5), w['hug'] + 0.12, -18, -0.1, 0.3)
    bed(Wi, w['feet'], w['brake'], -9, 0.5, 0.02); [P(S.whoosh(0.6, 300, 2600), t, -9 + 0.6 * i, 0.5 * (-1) ** i, 0.25) for i, t in enumerate(np.arange(w['feet'] + 0.2, w['brake'] - 0.4, 0.48))]; P(S.rumble_rise(1.6), w['brake'] - 1.6, -5, 0, 0.3)
    P(X.creak(0.5, 130, 5), w['brake'] - 0.12, -5, 0, 0.35); P(S.impact(2.2, 1.3), w['brake'], 2, 0, 0.4); P(X.cracks(0.9, 5), w['brake'] + 0.05, -5, 0, 0.3); P(S.screech(0.8), w['brake'] + 0.05, -14, 0.2, 0.3); bed(Wi, w['brake'], w['lot'] + 0.2, -2, 0.1, 0.4); [P(S.whoosh(0.7, 200, 2400), w['brake'] + 0.35 + 0.31 * i, -4 - i % 3, 0.7 * (-1) ** i, 0.25) for i in range(12)]; [P(H1.clang(300 + 70 * i, 0.9, 30 + i, 0.3), w['fly'] + 0.38 * i, -13, 0.6 * (-1) ** i, 0.35) for i in range(5)]; P(X.tear(1.5, 1.2, 3), w['fly'] + 0.2, -4, -0.3, 0.35); P(S.rumble_rise(2.6), w['fly'], -7, 0, 0.3); P(X.flutter(1.6, 19, 3), w['no'] - 0.3, -10, -0.1, 0.2)
    P(H1.clang(210, 1.0, 44, 0.3), w['life'] + 0.24, -5, 0, 0.35); P(X.rope(0.3, 6), w['life'] + 0.05, -8); P(X.slide_up(380, 1300, 0.7), w['life'] + 0.3, -16, 0.3, 0.4); P(CH, w['life'] + 0.62, 0, 0, 0.3); P(X.tear(1.3, 1.4, 6), w['house'] - 0.1, -1, 0, 0.35); P(S.whoosh(1.0, 150, 1600), w['house'], -4, 0.3, 0.3); bed(Wi, w['lot'], w['len'], -14, 0.2, 0.2); P(X.creak(0.8, 280, 9), w['lot'] + 0.3, -16, 0, 0.4)
    # 3
    b.at('s3'); w = K3; P(engine(w['land'] + 0.1, 84), 0, -13, 0, 0.1); P(S.whoosh(1.0, 250, 2600), w['up'] - 0.8, -10); P(S.whoosh(1.2, 400, 1600), w['sky'], -15, 0, 0.4); bed(Wi, w['sky'], w['land'], -18, 0.4, 0.1); yap(w['safe'] + 0.15, 2, 0.35, -14); P(Y.sparkle(1.0, 1700, 24, 5), w['safe'], -20, 0, 0.4)
    P(engine(w['empty'] - w['land'], 70, 0, 5), w['land'], -14, 0, 0.1); P(S.whoosh(0.8, 2400, 300), w['land'] - 0.1, -10); [P(S.whoosh(0.32, 700, 3200), t, -9, 0.7 * (-1) ** i, 0.15) for i, t in enumerate(np.arange(w['rush'] - 0.7, w['circle'], 0.19))]; [(P(S.screech(0.35), w['touch'] + 0.02 + 0.6 * i, -9, 0.2, 0.25), P(S.impact(0.6, 0.6), w['touch'] + 0.02 + 0.6 * i, -7, 0.2, 0.2), P(S.zap(0.3, 7 + i), w['touch'] + 0.04 + 0.6 * i, -17, 0.2, 0.2)) for i in range(2)]; P(S.whoosh(1.0, 300, 1300), w['circle'] - 0.2, -13)
    P(engine(w['last'] + 0.7 - w['empty'], 66, 1.1, 8), w['empty'], -13, 0, 0.1); [P(S.bell(1245, 0.18), t, -17, 0, 0.2) for t in np.arange(w['empty'] + 0.5, w['last'], 0.24)]; P(X.slide_down(900, 240, 0.55), w['empty'], -20); P(Y.clunk(0.7, 0.4), w['last'] + 0.55, -8, 0, 0.25); bed(Wi, w['last'] + 0.5, w['len'], -8, 0.6, 0.05); P(S.whoosh(1.4, 300, 3400), w['last'] + 1.0, -6, 0, 0.2); P(CH, w['last'] + 1.67, 0, 0, 0.3)
    # 4
    b.at('s4'); w = K4; [P(X.cricket(1.4, 3), 0.1, -28, 0.5, 0.3)]; [P(S.tick(), w['spin'] + t, -14 - 0.12 * i, 0.15, 0.2) for i, t in enumerate(np.cumsum(np.linspace(0.05, 0.22, 26)))]; P(S.whoosh(0.4, 500, 1800), w['spin'] - 0.05, -13); P(X.creak(0.4, 420, 6), 1.7, -20, 0.1, 0.2); [P(S.pop(500 + 160 * i, 1000 + 200 * i, 0.09), w['look'] + 0.12 + 0.25 * i, -15, 0.1, 0.3) for i in range(3)]; P(S.pop(760, 1500, 0.10), w['pole'] + 0.05, -10, 0, 0.3); yap(w['pole'] + 0.9, 1, 0.3, -17, -0.2)
    P(S.whoosh(0.5, 400, 2600), w['snow'] - 0.25, -10, 0, 0.3); bed(Wi, w['snow'], w['len'], -11, 0.3, 0.3); P(X.flutter(2.4, 10, 5), w['snow'], -18, 0.3, 0.2); [P(S.crunch(1), t, -12, 0, 0.1) for t in (w['snow'] + 0.15, w['snow'] + 0.6, w['snow'] + 1.05, w['snow'] + 1.5)]; [P(S.impact(0.9, 0.6), t, -7, 0, 0.35) for t in (w['three'], w['two'], w['one'])]; hearts((w['three'] + 0.28, w['two'] + 0.28, w['one'] + 0.2), -7)
    P(X.creak(0.4, 140, 8), w['stop'] - 0.1, -8, 0, 0.35); P(S.impact(2.0, 1.2), w['stop'], 1, 0, 0.4); P(Y.ice(1.0, 21), w['stop'] + 0.08, -10, 0, 0.35); P(X.rustle(0.6, 14), w['stop'] + 0.1, -10); P(S.crunch(2), w['step'] + 0.22, -5, 0.05, 0.15); P(S.boing(0.3), w['step'] + 0.02, -17); P(S.crunch(1), w['step'] + 0.7, -11, 0, 0.1); yap(w['step'] + 1.15, 2, 0.32, -13)
    # 5
    b.at('s5'); w = K5; bed(Wi, 0, w['cut'], -13, 0.05, 0.2); yap(0.45, 5, 0.38, -7, 0.1); P(S.whoosh(0.5, 400, 2600), w['cut'] - 0.25, -13, 0, 0.35); bed(sea(4.0, 3, 0.5, 0.6), w['cut'], w['back'], -21, 0.4, 0.2); P(X.slide_up(300, 700, 0.6), w['bulge'], -20, 0.3, 0.3); P(S.pop(500, 1100, 0.10), w['km'], -11, 0.3, 0.3); P(Y.suck(0.9, False), w['none'], -12, 0, 0.35); P(S.whoosh(1.7, 200, 1500), w['run'] - 0.3, -8, 0, 0.35); P(sea(1.9, 5, 0.8), w['run'] - 0.2, -9, 0, 0.3); P(S.pop(700, 1300, 0.10), w['run'] - 0.1, -13, 0, 0.3)
    L = w['len'] - w['back']; bed(Wi, w['back'], w['len'], -10, 0.1, 0.05); yap(w['back'] + 0.1, 3, 0.36, -10, 0.2); n = int(L * SR); P(sea(L, 7, 0.7, 1.4) * np.linspace(0.12, 1, n).astype(np.float32) ** 1.5, w['back'], 1, 0, 0.3); P(S.rumble_rise(2.2), w['wall'] - 0.6, -4, 0, 0.3); [P(S.crunch(1), t, -12, 0, 0.1) for t in np.arange(w['sea'] + 0.05, w['len'] - 0.2, 0.26)]; P(splash(1.9, 5, 1.6), w['len'] - 0.40, 1, 0, 0.35)
    # 6
    b.at('s6'); w = K6; bed(sea(5.0, 9, 0.55, 1.2), 0, w['map'], -9, 0.02, 0.2); bed(Wi, 0, w['map'], -13, 0.02, 0.2); P(engine(w['map'], 58, 0, 3), 0, -20, 0, 0.1); P(splash(1.2, 8), 0.75, -8, 0.3, 0.3); P(splash(1.0, 9), 1.75, -11, -0.3, 0.3); P(thunder(1.8, 5, 0.4), 0.3, -11, 0.4, 0.35); [P(Y.tower_bell(196, 2.6), w['north'] + 0.5, -15, 0.1, 0.55)]; P(S.whoosh(0.5, 400, 2600), w['map'] - 0.2, -12, 0, 0.35); P(sea(1.8, 11, 0.9), w['map'] + 0.1, -13, 0, 0.35); P(S.shimmer(1.4, 1300, 40, 6), w['map'] + 0.4, -19, 0, 0.5); P(S.ding(), w['thai'], -9, 0, 0.4); P(S.pop(520, 1200, 0.1), w['thai'], -9, 0, 0.3)
    bed(sea(4.4, 12, 0.4, 0.8), w['ohm'], w['len'], -15, 0.1, 0.4); hearts((w['ohm'] + 0.3, w['ohm'] + 1.05), -9); P(engine(w['len'] - w['turn'] + 0.4, 62, 0, 6), w['turn'] - 0.3, -16, 0, 0.1); P(S.whoosh(1.0, 300, 1500), w['turn'], -14, 0, 0.35); yap(w['turn'] + 1.6, 2, 0.32, -15); P(Y.sparkle(1.6, 1600, 30, 8), w['turn'] + 0.7, -21, 0, 0.5)
    # 7
    b.at('s7'); w = K7; n = int(1.0 * SR); P(S.bandpass(S.noise(1.0), 520, 0.7) * np.linspace(1, 0, n).astype(np.float32), 0, -6, 0, 0.2); P(S.thud(0.4), 0.92, -5, 0, 0.25); P(X.creak(0.7, 190, 7), 1.05, -14, 0.3, 0.35); bed(Wi, 0, w['len'], -20, 0.3, 0.4); steps(np.arange(w['walk'] + 0.1, w['door'], 0.39), -10); steps(np.arange(w['door'] + 0.05, w['door'] + 1.1, 0.39), -9); yap(w['walk'] + 0.9, 1, 0.3, -17); P(X.creak(0.9, 260, 3), w['only'] + 0.35, -14, 0, 0.45); P(X.rustle(0.6, 6), w['sit'], -9, 0, 0.2); P(S.thud(0.35), w['sit'] + 0.45, -9, 0, 0.25); P(X.rustle(0.5, 11), w['hug'] - 0.3, -11, 0, 0.2); hearts((w['hug'] + 0.3, w['hug'] + 1.15, w['hug'] + 2.0), -13); yap(w['home'] + 0.75, 1, 0.3, -15)
    # 8
    b.at('s8'); w = K8; bed(Wi, 0, w['year'], -16, 0.2, 0.2); P(S.whoosh(1.9, 500, 1400), 0.1, -17, 0, 0.4); P(S.whoosh(0.5, 400, 2600), w['year'] - 0.2, -13, 0, 0.35); P(S.shimmer(2.2, 1200, 30, 9), w['year'], -20, 0, 0.5); [P(S.pop(500 + 200 * i, 1100 + 250 * i, 0.1), t, -10, 0, 0.3) for i, t in enumerate((3.35, 4.40))]; P(S.hiss(1.6), w['hot'], -11, 0, 0.2); P(X.cracks(1.0, 7), w['crack'], -3, 0, 0.25); [P(st[i % 3], t, -10, 0.1, 0.1) for i, t in enumerate(np.arange(w['hot'] + 0.1, w['cold'], 0.185))]; P(S.whoosh(0.4, 2600, 400), w['hot'] - 0.15, -12)
    P(Y.freeze(1.4), w['cold'], -7, 0, 0.4); [P(Y.ice(0.7, 30 + i), w['cold'] + 0.3 * i, -11, 0.5 * (-1) ** i, 0.35) for i in range(4)]; bed(Wi, w['cold'], w['ok'], -8, 0.05, 0.1); P(S.whoosh(0.5, 400, 2600), w['ok'] - 0.2, -13, 0, 0.35); P(S.magic_sweep(1.0), w['band'] - 0.1, -17, 0, 0.4); P(S.whoosh(1.6, 900, 260), w['away'], -12, 0, 0.35); bed(Wi, w['home'], w['len'], -13, 0.2, 0.2); hearts((w['home'] + 0.2, w['home'] + 1.0), -10)
    # 9
    b.at('s9'); w = K9; bed(Wi, 0, w['len'], -17, 0.2, 0.2); P(X.rustle(0.3, 4), 0.35, -13); hearts((w['go'], w['go'] + 0.8, w['never'] + 0.1), -9); P(S.bell(3100, 0.3), w['key'] - 0.05, -13, 0.2, 0.3); P(S.bell(3600, 0.25), w['key'] + 0.08, -16, 0.2, 0.3); P(X.rope(0.2, 3), w['key'] + 0.4, -10); P(Y.clunk(1.5, 0.35), w['lock'] + 0.16, 0, 0, 0.3); P(S.tick(), w['lock'] + 0.13, -3, 0, 0.3); steps((w['house'] + 0.3, w['house'] + 0.75), -13); P(X.rustle(0.4, 8), w['carry'], -10); yap(w['carry'] + 0.4, 1, 0.3, -12); P(Y.clunk(1.2, 0.3), w['bike'], -13); P(S.bell(1760, 0.5), w['bike'] + 0.55, -11, 0, 0.3); P(S.bell(1760, 0.5), w['bike'] + 0.70, -12, 0, 0.3); P(bike(w['len'] - w['ride'], 11), w['ride'], -10, 0, 0.1); P(S.whoosh(1.2, 300, 1200), w['ride'], -15)
    # 10
    b.at('s10'); w = K10; P(bike(w['up'], 13, 5), 0, -11, 0, 0.1); bed(Wi, 0, w['up'], -17, 0.05, 0.2); P(X.cracks(0.9, 9), w['never'] + 0.2, -15, -0.6, 0.3); P(Y.ice(0.9, 44), w['never'] + 0.6, -16, 0.6, 0.35); P(S.whoosh(1.2, 2600, 260), w['up'] - 0.15, -8, 0, 0.4); P(S.impact(1.6, 0.9), w['up'] + 0.05, -9, 0, 0.4); P(bike(w['ohm'] - w['who'], 12, 6), w['who'], -17, 0, 0.3); P(S.whoosh(0.4, 400, 2800), w['ohm'] - 0.25, -10, 0, 0.3); P(bike(w['len'] - w['ohm'], 14, 7), w['ohm'], -12, 0, 0.1); bed(Wi, w['ohm'], w['len'], -15, 0.1, 0.2); hearts((w['ohm'] + 0.1, w['ohm'] + 0.9), -8)
    # 11
    b.at('s11'); w = K11; E = TOTAL - SC['s11']; [P(X.bird(k, 3), t, -20, p, 0.4) for t, p, k in ((0.1, -.5, 1), (1.9, .5, 2), (3.7, -.3, 3))]; [P(S.tick(), t, -22, 0.1, 0.2) for t in np.arange(0.2, w['ms'], 0.5)]; [P(S.pop(500 + 200 * i, 1100 + 250 * i, 0.1), t, -11, 0, 0.3) for i, t in enumerate((3.10, 3.75))]; P(X.snore(1.4, 3), w['ms'] + 0.05, -14, 0.1, 0.2); P(alarm(w['sleep'] - w['tomorrow']), w['tomorrow'], -11, -0.3, 0.15); P(X.rustle(0.4, 5), w['sleep'] - 0.5, -13); P(Y.clunk(1.3, 0.35), w['sleep'] - 0.03, -4, -0.3, 0.2); P(X.rustle(0.5, 9), w['sleep'] + 0.6, -14); [P(X.snore(1.5, 4 + i), t, -14, 0.1, 0.2) for i, t in enumerate((w['sleep'] + 1.25,))]; P(X.bird(4, 2), E - 1.3, -23, 0.5, 0.4)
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
