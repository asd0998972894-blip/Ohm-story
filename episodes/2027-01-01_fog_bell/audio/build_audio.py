"""The bell that must not ring: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2027-01-01_fog_bell/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after tighten.py) + engine/episodes/fog_bell/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
New tune of this episode: LULL, a harbour lullaby in three (D minor = lost, D major = home). The music box plays it when the baby shoe is found and again
when the woman holds the other shoe; nobody says it. The pots and pans beat 2.4 times a second, as in the picture, and the music joins their beat.
Instruments and helpers come from the earlier episodes' synth files; no tune of another episode is used.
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
X, Y, S, SR, env, db, grid, thunder = R1.X, R1.Y, R1.S, R1.SR, R1.env, R1.db, R1.grid, R1.thunder
ENG = ROOT / 'engine/episodes/fog_bell'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, [1,2,3,4,5,6,7,8,9,10].map((i) => k['K' + i])]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N
LULL = [(0, 69, 1.5), (1.5, 74, 1), (2.5, 72, .5), (3, 69, 1.5), (4.5, 65, 1.5), (6, 67, 1), (7, 69, .5), (7.5, 65, 1.5), (9, 62, 3)]
HOME = [(b, {72: 73, 65: 66}.get(n, n), d) for b, n, d in LULL]
POT = 1 / 2.4


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def aah(ch, t0, t1, g=0.5, a=0.3, r=0.4): A(Y.choir(ch, max(0.3, t1 - t0), 'a', a, r), t0, g, rv=0.55)
    def tune(t0, q, inst, g=0.9, notes=LULL, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, lowest=38): A(Y.horns([lowest] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(lowest - 12, dur, 0.02, 0.4), t, 0.6 * g)
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                    # six eighths, 3 + 3: rowing hard
        for i, t in grid(t0, t1, e):
            s = i % 6; r, third = bars[(i // 12) % len(bars)]; p = (0, 7, 12, 7, third + 12, 7)[s]; ac = s in (0, 3)
            A(Y.spicc(r + 12 + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(50 if s == 0 else 60, 0.45), t, 0.65 * g, 0, 0.2); A(S.bass(r, e * 2.6, 620), t, 0.50 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 3: A(Sn, t, 0.40 * g, 0.05, 0.2)
            if drums and s in (2, 5): A(Ht, t, 0.20 * g, 0.4)
    def waltz(t0, t1, q, bars, g=0.6):                                                             # bass, chord, chord on soft plucks
        for i, t in grid(t0, t1, q):
            r, third = bars[(i // 3) % len(bars)]
            if i % 3 == 0: A(Y.pizz(r, 0.6, 0.8), t, 0.75 * g, -0.1, 0.25)
            else: [A(Y.pizz(r + 24 + p, 0.35, 0.5), t, 0.38 * g, 0.25, 0.3) for p in (0, third, 7)]
    def march(t0, t1, p, g=0.7, root=38): [(A(Y.taiko(44 if i % 2 == 0 else 50, 1.0), t, g * (1 if i % 2 == 0 else 0.65), 0, 0.35), i % 2 == 0 and A(S.bass(root - 12, p * 1.2, 320), t, 0.5 * g, 0, 0.05)) for i, t in grid(t0, t1, p)]
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def beats(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def keys(ns, g=0.7, d=2.2): [A(Y.piano(n, d, 0.5), t, g, 0.1, 0.45) for n, t in ns]
    def rise(t, d, g=0.34, top=5200): A(Y.rise(d, 140, top), t - d, g, rv=0.2)
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1700, 0.05, 0.12)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95)
    viol = lambda n, d: Y.strings([n], d, 3000, 0.10, 0.15)
    Dm, Gm, Bb, FF, A7, Am = [38, 50, 57, 62, 65], [43, 55, 58, 62], [46, 53, 58, 62, 65], [41, 53, 57, 60, 65], [45, 52, 55, 61], [45, 52, 57, 60]
    DM, GM, AM, BM = [38, 50, 57, 62, 66], [43, 55, 59, 62, 67], [45, 52, 57, 61, 64], [47, 54, 59, 62]
    ODD = [38, 50, 56, 62]
    # ---- 1. the rule, the bell, the ship
    m.at('s1'); w = K1; A(Y.drone(26, w['len'] + 0.3, 0.1, 0.4), 0, 0.6); pad(Dm, 0, w['ohm'], 0.46, 1200, 0.05, 0.1, 6); tune(0.1, 0.24, Y.box, 0.85, LULL[:7], 12, 1.9); march(0.05, w['ohm'] - 0.1, 0.62, 0.55); rise(w['ohm'], 0.9, 0.30)
    hit(w['ship'], Dm, 0.95, 1.4); A(Y.braam(2.4, 38), w['ship'], 0.80, rv=0.35); pad(ODD, w['ship'], w['len'] + 0.1, 0.50, 1500, 0.1, 0.3, 7); aah([50, 56, 62, 65], w['ship'] + 0.2, w['len'] + 0.2, 0.50, 0.5); tune(w['ship'] + 0.5, 0.30, low, 0.66, LULL[:5])
    # ---- 2. the last night in the house
    m.at('s2'); w = K2; Q = 0.30; waltz(0.1, w['dig'], Q, [(38, 3), (43, 3), (46, 4), (45, 4)], 0.75); pad(Dm, 0, 1.9, 0.38, 1300, 0.2); pad(Gm, 1.9, 2.8, 0.38, 1300, 0.2); pad(Bb, 2.8, 4.3, 0.40, 1300, 0.2); pad(A7, 4.3, w['dig'], 0.40, 1300, 0.2); tune(0.1, Q, piano, 0.80, LULL); pad(Dm, w['debt'], w['dig'], 0.26, 900, 0.3)
    for i, t in grid(w['dig'] + 0.05, w['find'] - 0.1, 0.18): A(Y.pizz((62, 65, 69, 65, 61, 64, 69, 64)[i % 8], 0.3, 0.7), t, 0.55, 0.3 * (-1) ** i, 0.25); i % 4 == 0 and A(Y.pizz(38 if (i // 4) % 2 == 0 else 45, 0.5, 0.8), t, 0.6, 0, 0.2)
    pad(Bb, w['find'], 10.4, 0.36, 1100, 0.4); pad(Gm, 10.4, w['ring'], 0.36, 1100, 0.3); tune(w['find'] + 0.05, 0.36, Y.box, 0.90, LULL, 12, 1.9); beats(w['ring'] + 0.1, w['hit'] - 0.2, 0.6, 0.5); rise(w['hit'], 1.0, 0.26); A(Y.drone(26, w['len'] - w['hit'] + 0.6, 0.6, 0.3), w['hit'], 0.75); pad([50, 51, 57, 62], w['hit'] + 0.7, w['len'] + 0.1, 0.42, 1000, 0.6, 0.2, 7)
    # ---- 3. the fog and the ship
    m.at('s3'); w = K3; pad([38, 45, 50, 51], 0, w['ship'], 0.50, 1300, 0.1, 0.05, 9); march(0.1, w['ship'], 0.50, 0.75); aah([50, 57, 62], 0.3, w['ship'], 0.42, 0.8); rise(w['ship'], 1.2, 0.34)
    hit(w['ship'], ODD, 1.0, 1.5); A(Y.braam(2.4, 38), w['ship'], 0.85, rv=0.35); march(w['ship'] + 0.5, w['deck'], 0.62, 0.85); tune(w['ship'] + 0.3, 0.30, low, 0.72, LULL); pad(Dm, w['ship'], w['deck'], 0.48, 1500, 0.2, 0.1, 6); pad([50, 51, 56, 62], w['deck'], w['flee'] - 0.02, 0.52, 1700, 0.2, 0.02, 11); aah([50, 56, 62, 68], w['deck'], w['flee'], 0.52, 0.5); beats(w['deck'] + 0.1, w['flee'] - 0.3, 0.55, 0.6); rise(w['flee'], 1.1, 0.34)
    run(w['flee'], w['dark'] - 0.05, 0.11, [(38, 3), (41, 4)], 0.95); pad(Dm + [69], w['flee'], w['dark'], 0.52, 2400, 0.03, 0.05, 12); hit(w['dark'], Dm, 0.75, 0.8); A(Y.drone(26, w['len'] - w['dark'] + 0.3, 0.2, 0.3), w['dark'], 0.6)
    # ---- 4. throw it away
    m.at('s4'); w = K4; run(0.02, w['offer'], 0.135, [(38, 3)], 0.62, False); pad(Dm, 0, w['offer'], 0.44, 1500, 0.1, 0.1, 7); pad(Bb, w['offer'], 3.9, 0.42, 1300, 0.2); pad(FF, 3.9, w['throw'], 0.44, 1500, 0.2); harp([65, 69, 72, 77, 81], 4.0, 0.07, 0.42); waltz(w['offer'] + 0.1, w['throw'], 0.27, [(46, 4), (41, 4)], 0.7)
    run(w['throw'], w['plop'] - 0.1, 0.115, [(38, 3), (43, 3)], 0.8); pad(A7 + [67], w['throw'], w['plop'] - 0.15, 0.50, 2100, 0.3, 0.03, 10); rise(w['plop'] - 0.1, 1.1, 0.30); A(Y.drone(26, 2.2, 0.5, 0.4), w['turn'] + 0.2, 0.6)                # the music stops with the bell
    hit(9.75, ODD, 0.85, 1.2); pad(ODD, 9.75, w['len'] + 0.1, 0.52, 1700, 0.1, 0.2, 9); march(10.1, w['len'], 0.45, 0.85); tune(9.95, 0.26, low, 0.70, LULL[:6])
    # ---- 5. they are not ghosts
    m.at('s5'); w = K5; A(Y.drone(26, w['face'], 0.5, 0.6), 0, 0.5); pad([50, 57, 62], 0.2, w['in'], 0.36, 1000, 0.6); aah([57, 62, 65], 0.8, w['in'] + 0.3, 0.40, 0.7); pad(Gm, w['in'], w['face'] - 0.1, 0.42, 1100, 0.5, 0.3, 5); aah([55, 62, 67, 70], w['in'] + 0.3, w['face'], 0.42, 0.7); keys([(74, 2.6), (72, 3.4), (69, 4.2)], 0.6)
    pad(Bb, w['face'], 7.9, 0.46, 1500, 0.4); pad(FF, 7.8, 9.0, 0.46, 1500, 0.3); pad(A7, 8.9, w['len'] + 0.1, 0.44, 1500, 0.3); tune(w['face'] + 0.1, 0.36, viol, 0.60, LULL); tune(w['face'] + 0.1, 0.36, piano, 0.62, LULL)
    # ---- 6. what he did that night
    m.at('s6'); w = K6; pad(ODD, 0, w['true'], 0.46, 1300, 0.1, 0.2, 8); beats(0.2, w['true'] - 0.2, 0.62, 0.6); keys([(62, 1.55), (68, 2.5), (65, 3.2)], 0.6); rise(w['true'], 0.8, 0.28)
    Q = 0.26; waltz(w['true'], w['he'], Q, [(38, 4), (43, 4), (45, 4), (38, 4)], 0.9); pad(DM, w['true'], 4.9, 0.46, 1900, 0.1); pad(GM, 4.8, 5.6, 0.46, 1900, 0.1); pad(AM, 5.55, 6.4, 0.46, 1900, 0.1); pad(DM, 6.35, w['he'], 0.48, 1900, 0.1); tune(w['true'] + 0.02, Q, X.flute, 0.55, HOME, 12, 0.95); tune(w['true'] + 0.02, Q, viol, 0.36, HOME); harp([62, 66, 69, 74, 78, 81], w['true'], 0.05, 0.45)
    pad(Gm, w['he'], w['sleep'], 0.40, 1000, 0.3); keys([(70, w['he'] + 0.05), (69, 8.4), (67, 9.3), (65, 9.8)], 0.68); A(Y.drone(26, w['rule'] - w['he'], 0.6, 0.3), w['he'], 0.45); pad(Dm, w['sleep'], w['rule'], 0.40, 900, 0.3); tune(w['sleep'] + 0.05, 0.42, Y.box, 0.70, LULL[:3], 12, 1.9)
    hit(w['rule'], Dm, 0.75, 0.9); march(w['rule'] + 0.5, w['len'], 0.5, 0.75); pad([38, 50, 51, 57], w['rule'], w['len'] + 0.1, 0.48, 1500, 0.1, 0.2, 7); tune(w['rule'] + 0.1, 0.27, low, 0.66, LULL)
    # ---- 7. what it will cost
    m.at('s7'); w = K7; run(0.0, w['gran'] - 0.1, 0.145, [(38, 3), (46, 4)], 0.60, False); pad(Dm, 0, 2.2, 0.46, 1600, 0.05, 0.1, 8); pad(Bb, 2.1, w['gran'], 0.46, 1600, 0.2, 0.1, 8); hit(2.75, Gm, 0.6, 0.8)
    pad(Bb, w['gran'], 5.4, 0.42, 1100, 0.2); pad(A7, 5.35, w['ship'], 0.42, 1100, 0.2); tune(w['gran'] + 0.05, 0.42, piano, 0.78, LULL[:5]); hit(w['ship'], ODD, 0.85, 0.8); pad([50, 51, 56, 62, 68], w['ship'], w['jump'] - 0.02, 0.56, 2100, 0.1, 0.02, 12); march(w['ship'] + 0.4, w['jump'], 0.35, 0.95); rise(w['jump'], 1.4, 0.40)
    run(w['jump'], 10.2, 0.105, [(38, 3), (43, 4)], 1.1); pad(Gm + [67], w['jump'], 9.5, 0.58, 2600, 0.03, 0.1, 12); pad(A7 + [67], 9.45, 10.28, 0.62, 2800, 0.05, 0.02, 14); tune(w['jump'] + 0.02, 0.26, brass, 0.66, LULL[:5]); rise(10.28, 0.8, 0.42, 6200)
    # ---- 8. the bell breaks, the town answers
    m.at('s8'); w = K8; A(Y.drone(26, w['ring'] + 0.3, 0.1, 0.1), 0, 0.7); pad([38, 50, 57], 0, w['ring'], 0.42, 500, 0.1, 0.05); beats(0.1, w['ring'] - 0.3, 0.5, 0.7); rise(w['ring'], 1.0, 0.36)
    run(w['ring'], w['crack'] - 0.03, 0.1042, [(38, 4), (43, 4)], 1.0); pad(DM + [69], w['ring'], w['ship'], 0.58, 2600, 0.03, 0.05, 10); pad(GM, w['ship'], w['broke'], 0.58, 2600, 0.05, 0.05, 10); pad(AM + [69], w['broke'], w['crack'] - 0.02, 0.62, 2800, 0.05, 0.01, 14); tune(w['ring'] + 0.02, 0.28, brass, 0.66, HOME[:7]); aah([62, 66, 69, 74], w['ship'], w['crack'], 0.5, 0.2)
    A(Y.drone(26, 1.6, 0.05, 0.8), w['crack'], 0.55)                                                # then nothing: only the sea
    G0 = np.ceil(w['all'] / POT) * POT; E = w['len']                                                # the pots' own beat; the band joins it
    for i, t in grid(w['all'] + (G0 - w['all']) % (POT / 2), E + 2.0, POT / 2):
        r, th = [(38, 4), (38, 4), (43, 4), (45, 4)][(i // 8) % 4]; s = i % 8; g = min(1, 0.55 + 0.03 * i)
        if s % 2 == 0: A(K, t, 0.8 * g, rv=0.03); A(S.bass(r, POT * 0.8, 620), t, 0.55 * g, 0, 0.03)
        if s in (2, 6): A(S.clap(), t, 0.42 * g, 0.1, 0.2); A(Y.taiko(56, 0.5), t, 0.6 * g, 0, 0.25)
        A(Y.spicc(r + 24 + (0, 7, 12, 7, th + 12, 7, 12, 7)[s], 0.13, 0.8, 3000), t, 0.75 * g, 0.3 * (-1) ** i, 0.15)
    for ch, a, b in ((DM + [69], G0, G0 + 4 * POT), (GM, G0 + 4 * POT, G0 + 6 * POT), (AM + [69], G0 + 6 * POT, G0 + 8 * POT), (DM + [69], G0 + 8 * POT, G0 + 12 * POT), (GM + [71], G0 + 12 * POT, G0 + 16 * POT)): pad(ch, a, b, 0.58, 2500, 0.06, 0.1); aah([n + 12 for n in ch[1:4]], a, b, 0.46, 0.15, 0.3)
    tune(G0, POT / 1.5, brass, 0.72, HOME); tune(G0, POT / 1.5, X.flute, 0.42, HOME, 12, 0.95)
    # ---- 9. midnight
    m.at('s9'); w = K9; rise(w['clock'], 1.2, 0.34); hit(w['clock'] + 0.08, DM, 0.95, 1.2); aah([62, 66, 69, 74], w['clock'] + 0.08, w['kneel'] + 0.1, 0.55, 0.05, 0.5)
    pad(BM, w['kneel'], 4.85, 0.44, 1300, 0.2); keys([(66, 3.3), (64, 3.9), (62, 4.5)], 0.68); pad(GM, w['tear'] - 0.05, w['run'], 0.48, 1700, 0.2); harp([67, 71, 74, 79, 83], w['tear'] + 0.1, 0.06, 0.45)
    Q = 0.235; waltz(w['run'], w['old'], Q, [(38, 4), (43, 4), (45, 4)], 0.95); pad(DM + [69], w['run'], 7.0, 0.54, 2300, 0.05); pad(GM, 6.95, 7.7, 0.54, 2300, 0.05); pad(AM, 7.65, w['old'] + 0.1, 0.52, 2200, 0.05); tune(w['run'] + 0.02, Q, viol, 0.66, HOME); tune(w['run'] + 0.02, Q, X.flute, 0.45, HOME, 12, 0.95); aah([62, 66, 69], w['run'], w['old'], 0.44, 0.1)
    pad([46, 53, 58, 62], w['old'] + 0.05, 9.7, 0.44, 1200, 0.3); keys([(77, w['old'] + 0.1), (74, 8.9), (70, 9.5)], 0.6); pad(Gm, 9.6, w['calm'], 0.44, 1200, 0.3, 0.2, 5); A(Y.glass([74, 77], 2.2, 0.6, 0.4, 0.5), 9.1, 0.36, rv=0.6)
    pad(Bb, w['calm'], 12.6, 0.46, 1500, 0.5); pad(DM, 12.5, w['len'] + 0.3, 0.46, 1500, 0.4, 0.5); aah([58, 62, 65, 70], w['calm'] + 0.2, 12.6, 0.42, 0.5); aah([57, 62, 66, 69], 12.5, w['len'] + 0.2, 0.42, 0.4); harp([62, 65, 70, 74, 77, 82], w['calm'] + 0.1, 0.12, 0.45); harp([62, 66, 69, 74, 78], 12.6, 0.12, 0.45)
    # ---- 10. the other shoe
    m.at('s10'); w = K10; E = w['len']; pad([50, 57, 62], 0, w['near'], 0.34, 900, 0.5, 0.3); keys([(69, 0.3), (74, 1.1), (72, 1.7)], 0.62); pad(Gm, w['near'], w['shoe'], 0.36, 1000, 0.3)
    pad(Bb, w['shoe'], w['ask'], 0.34, 1000, 0.3); tune(w['shoe'] + 0.02, 0.36, Y.box, 0.95, LULL, 12, 1.9); pad(Gm, w['ask'], w['pocket'], 0.38, 1100, 0.3, 0.2); pad(Dm, w['pocket'], 8.5, 0.42, 1300, 0.3, 0.1, 5); beats(w['ask'] + 0.2, w['name'], 0.85, 0.5); pad(A7 + [67], 8.45, w['ohm'] - 0.25, 0.54, 2300, 0.7, 0.02, 10); aah([57, 61, 64, 69], 8.7, w['ohm'] - 0.25, 0.46, 0.6); rise(w['ohm'] - 0.2, 1.3, 0.34)
    T = w['ohm'] + 0.02; hit(T, DM, 0.85, 1.6); pad(DM + [69, 74], T, E - 0.1, 0.60, 2300, 0.03, 0.8); aah([62, 66, 69, 74, 78], T, E - 0.1, 0.60, 0.05, 0.8); harp([62, 66, 69, 74, 78, 81, 86], T + 0.05, 0.06, 0.5); tune(T + 0.45, 0.24, Y.box, 0.95, HOME[:5], 12, 1.9); tune(T + 0.45, 0.24, viol, 0.55, HOME[:5], 12); A(Y.box(86, 1.2, 0.7), T + 2.2, 0.8, 0.1, 0.5)
    return m.out()


# ================================================================ sound effects
def hand_bell(f=622, dur=2.2, v=1.0, seed=1):
    """The old rusty hand bell: a strike, inharmonic partials and a slow beat between two close ones."""
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for k, a, d in ((0.5, .35, 1.3), (1, 1, 1.0), (1.004, .6, 1.0), (1.19, .45, .7), (1.5, .30, .55), (2.0, .55, .5), (2.52, .25, .3), (3.01, .30, .22), (4.1, .2, .12), (5.4, .15, .07)): x += a * np.sin(2 * np.pi * f * k * t + k * seed) * np.exp(-t / (d * dur * 0.42))
    r = np.random.default_rng(seed); c = S.bandpass(r.standard_normal(n).astype(np.float32), 3800, 0.8) * np.exp(-t * 90); x = x / np.abs(x).max() + 0.5 * c / np.abs(c).max(); return (v * x / np.abs(x).max() * env(n, 0.001, 0.2)).astype(np.float32)


def clank(f=700, dur=0.45, seed=1):
    """A wooden ladle on a pot or a pan: short, hollow, metal."""
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); x = sum(a * np.sin(2 * np.pi * f * k * t + r.uniform(0, 6)) * np.exp(-t / d) for k, a, d in ((1, 1, .11), (1.53, .7, .14), (2.31, .55, .09), (3.17, .4, .06), (4.62, .25, .04))); k = np.sin(2 * np.pi * 210 * t) * np.exp(-t * 60); c = S.bandpass(r.standard_normal(n).astype(np.float32), 2400, 0.7) * np.exp(-t * 120); x = x + 0.9 * k + c / np.abs(c).max() * 0.8; return (x / np.abs(x).max() * env(n, 0.001, 0.05)).astype(np.float32)


def sea(dur, seed=2):
    """Waves against a quay, two channels."""
    n = int(dur * SR); t = np.arange(n) / SR; out = []
    for c in (0, 1): r = np.random.default_rng(seed + c); a = S.lowpass(r.standard_normal(n).astype(np.float32), 420); b = S.bandpass(r.standard_normal(n).astype(np.float32), 1500, 0.5); sw = 0.5 + 0.5 * np.sin(2 * np.pi * t / 4.3 + c * 0.9 + 0.6 * np.sin(t * 0.37)); out.append(a / np.abs(a).max() * (0.5 + 0.5 * sw) + 0.38 * b / np.abs(b).max() * sw ** 2)
    return np.stack(out).astype(np.float32)


def splash(dur=1.6, seed=3):
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 900) * np.exp(-t * 6) * 3 + 0.5 * S.bandpass(r.standard_normal(n).astype(np.float32), 2600, 0.7) * np.exp(-t * 4) * (1 - np.exp(-t * 60))
    for h in r.uniform(0.25, dur - 0.25, 16): S.place(x, S.sine(S.glide(r.uniform(420, 800), r.uniform(900, 1700), 0.06), 0.06) * S.env_exp(int(0.06 * SR), 0.02), h, r.uniform(0.05, 0.16))
    return (x / np.abs(x).max() * env(n, 0.002, 0.3)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    Wi, M, SE = Y.wind(14), Y.murmur(voices=16), sea(16); B = [hand_bell(622, 2.2, 1, 1), hand_bell(617, 1.9, 0.85, 2)]; C = [clank(f, 0.45, i) for i, f in enumerate((640, 930, 510, 1180, 760, 1420))]
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def ring(ts, g, pan=0.0, rv=0.45): [P(B[i % 2], t, g - (i % 2), pan, rv) for i, t in enumerate(ts)]
    def pots(ts, g, pan=0.0, k=0): [P(C[(i + k) % 6], t, g, pan, 0.25) for i, t in enumerate(ts)]
    # 1
    b.at('s1'); w = K1; bed(SE, 0, w['len'], -17, 0.03, 0.3); bed(Wi, 0, w['len'], -20, 0.1, 0.3); bed(M, 0, w['ohm'] - 0.4, -28, 0.02, 0.5); ring(w['ring'] + np.arange(3) * 0.208, -4); P(X.creak(1.6, 70, 4), w['ship'] + 0.3, -7, 0.2, 0.45); P(S.whoosh(1.8, 120, 700), w['ship'] - 0.1, -7, 0, 0.35); P(Y.roar(1.8, 34, 13), w['ship'] + 0.15, -12, 0, 0.5); hearts((5.3, 6.0), -8)
    # 2
    b.at('s2'); w = K2; bed(SE, 0, w['in'], -20, 0.1, 0.3); [P(X.cricket(1.4, 3 + i), t, -27, 0.5 * (-1) ** i, 0.3) for i, t in enumerate((0.1, 3.5, 5.0))]; P(X.rustle(0.4, 3), 4.5, -15); steps(np.arange(w['debt'] + 0.1, 5.6, 0.5), -14); [P(X.rustle(0.35, 5 + i), t, -11, 0.3 * (-1) ** i) for i, t in enumerate((6.2, 6.9, 7.65))]; [P(Y.clunk(0.5, 0.6), t, -15, p, 0.3) for t, p in ((7.05, -.3), (7.8, .3))]; P(X.creak(0.8, 180, 5), w['find'] - 0.25, -14, 0, 0.3); P(S.shimmer(1.2, 1300, 18, 9), w['find'] + 0.2, -20, 0, 0.5); P(hand_bell(622, 0.5, 0.3, 3), w['ring'] - 0.1, -15, 0, 0.3); ring([w['hit']], -1, 0, 0.6); P(Y.suck(1.2, True), w['hit'] + 0.35, -13, 0, 0.35); bed(Wi, w['hit'] + 0.5, w['len'], -17, 0.6, 0.1)
    # 3
    b.at('s3'); w = K3; bed(Wi, 0, w['len'], -15, 0.1, 0.5); bed(SE, 0, w['flee'], -16, 0.4, 0.3); P(S.whoosh(2.2, 130, 900), 0.1, -6, 0, 0.35); P(X.creak(1.8, 62, 4), w['ship'] + 0.2, -6, 0.2, 0.45); P(S.impact(1.8, 1.0), w['ship'], -7, 0, 0.45); P(X.creak(1.4, 84, 9), w['deck'] - 0.6, -9, -0.2, 0.45); [P(S.howl(1.5), t, -22, p, 0.6) for t, p in ((w['deck'] + 0.5, -.4), (w['deck'] + 1.7, .4))]; hearts((w['deck'] + 0.3, w['deck'] + 1.0, w['deck'] + 1.7, w['deck'] + 2.4), -8)
    P(Y.murmur(2.0, 24, 9), w['flee'], -9, 0, 0.3); steps(np.arange(w['flee'] + 0.05, 11.1, 0.09), -9, 0.2); steps(np.arange(w['flee'] + 0.1, 11.0, 0.13), -11, -0.3); P(S.thud(0.5), 11.38, -2, 0.1, 0.35); [P(S.thud(0.4), t, -6, p, 0.4) for t, p in ((11.52, -.4), (11.80, .5), (12.0, -.2))]; P(Y.clunk(0.7, 0.5), 11.5, -8, 0.1, 0.3); [P(S.tick(), t, -14, p, 0.3) for t, p in ((11.46, 0), (11.79, -.4), (12.0, .4))]
    # 4
    b.at('s4'); w = K4; bed(Wi, 0, w['len'], -18, 0.3, 0.3); bed(SE, 0, w['len'], -18, 0.3, 0.3); steps(np.arange(0.05, 1.7, 0.2), -10, 0.1); P(X.rustle(0.35, 9), 3.8, -12); P(hand_bell(622, 0.5, 0.3, 3), 6.1, -15, 0, 0.3); P(S.whoosh(0.6, 400, 2400), w['go'] - 0.1, -7, 0, 0.25); P(splash(), w['plop'], -1, 0, 0.3); P(X.bloop(520, 190, 0.3), w['plop'] + 0.55, -12, 0, 0.3); P(X.creak(1.8, 60, 6), 9.4, -6, 0.2, 0.45); P(S.whoosh(1.4, 120, 600), 10.3, -9, 0, 0.35); hearts((11.0, 11.6), -7)
    # 5
    b.at('s5'); w = K5; bed(Wi, 0, w['face'] + 0.2, -19, 0.3, 0.6); bed(SE, 0, w['len'], -18, 0.3, 0.3); [P(S.howl(1.2), t, -25, p, 0.7) for t, p in ((0.6, .4), (3.4, -.3))]; P(X.creak(1.4, 74, 8), w['in'] + 0.5, -11, 0.2, 0.45); P(X.creak(1.2, 96, 3), w['face'] + 0.6, -15, -0.2, 0.4); bed(M, w['face'] - 0.3, w['len'], -23, 0.6, 0.3)
    # 6
    b.at('s6'); w = K6; bed(Wi, 0, w['true'], -19, 0.2, 0.2); bed(SE, 0, w['len'], -20, 0.3, 0.3); P(S.whoosh(0.7, 2600, 300), w['true'] - 0.35, -8, 0, 0.4); ring(w['true'] + 0.19 + np.arange(9) * 0.383, -8, 0, 0.5); P(Y.cheer(2.2, 26), w['true'] + 0.9, -20, 0.2, 0.5); bed(Wi, w['he'], w['rule'], -14, 0.2, 0.2); P(X.creak(0.9, 120, 5), w['he'] + 0.4, -17, 0, 0.3); P(Y.breath(1.0) if hasattr(Y, 'breath') else S.whoosh(0.8, 300, 700), 9.0, -18, 0, 0.3); P(X.creak(1.6, 62, 4), w['sleep'] + 0.1, -13, 0.3, 0.6); [P(Y.clunk(0.6, 0.9), t, -3, 0, 0.3) for t in (12.0, 12.5, 13.0, 13.35)]
    # 7
    b.at('s7'); w = K7; bed(Wi, 0, w['len'], -17, 0.3, 0.3); bed(SE, 0, w['len'], -18, 0.3, 0.3); P(S.thud(0.4), 2.75, -9); P(S.whoosh(0.6, 400, 2200), w['ship'] - 0.2, -12); P(X.creak(1.8, 58, 4), w['ship'] + 0.1, -4, 0.2, 0.4); P(S.impact(1.6, 0.9), w['ship'] + 0.05, -8, 0, 0.4); P(Y.murmur(1.8, 24, 9), w['ship'] + 0.3, -13, 0.2, 0.4); P(S.water_blast(1.6), w['ship'] + 0.5, -14, 0, 0.3); steps(np.arange(w['jump'] + 0.05, w['leap'], 0.13), -6); P(S.whoosh(0.8, 300, 1800), w['leap'], -7, 0, 0.3); P(splash(1.7, 7), 10.27, 2, 0, 0.35); P(S.impact(1.2, 0.7), 10.27, -7, 0, 0.3)
    # 8
    b.at('s8'); w = K8; P(S.lowpass(Y.wind(2.3)[0] if np.ndim(Y.wind(2.3)) == 2 else Y.wind(2.3), 300), 0, -8, 0, 0.3); [P(X.bloop(240 + 60 * i, 620 + 90 * i, 0.14), 0.15 + 0.23 * i, -13, 0.4 * (-1) ** i, 0.3) for i in range(8)]; P(hand_bell(560, 0.8, 0.4, 5), 1.05, -13, 0, 0.4); P(splash(1.2, 9), w['ring'] - 0.12, -5, 0, 0.3); ring(np.arange(w['ring'] + 0.06, w['crack'] - 0.06, 0.208), -3, -0.1, 0.5); bed(SE, w['ring'], w['len'], -19, 0.3, 0.3); P(X.creak(1.3, 64, 4), w['ship'] + 0.2, -9, 0.2, 0.4)
    P(hand_bell(430, 0.5, 1, 8), w['crack'], -1, 0, 0.3); P(Y.glass_break(1.3, 90, 7), w['crack'], -5, 0, 0.3); P(Y.clunk(0.8, 0.8), w['crack'], -3, 0, 0.3); [P(clank(420 + 90 * i, 0.4, 20 + i), w['crack'] + 0.72 + 0.11 * i, -8 - i, 0.2 * (-1) ** i, 0.35) for i in range(3)]; bed(Wi, w['crack'] + 0.8, w['pot'] + 0.4, -19, 0.5, 0.4); hearts((w['hush'] + 0.1, w['hush'] + 0.8), -6)
    pots((8.24, 8.52), -2); P(X.creak(0.5, 190, 5), 8.74, -14, -0.2); pots((9.48, 9.74, 10.0), -3, -0.2, 1); pots((9.61, 9.87, 10.13), -6, 0.2, 3)
    G = np.arange(np.ceil(w['all'] / POT) * POT, w['len'] + 1.9, POT); steps(np.arange(w['all'] - 0.3, 11.6, 0.1), -13, 0.2); pots(G, -3); pots(G[2:] + POT / 2, -7, 0.35, 2); pots(G[4:] + 0.012, -6, -0.4, 4); pots(G[6:] + POT / 2 - 0.01, -9, -0.25, 5); pots(G[6:] + POT / 4, -13, 0.5, 1); P(Y.cheer(3.4, 30), 11.2, -18, 0, 0.35); P(S.whoosh(1.5, 300, 1500), w['sea'] - 0.1, -11, 0, 0.5)
    # 9
    b.at('s9'); w = K9; P(X.creak(1.4, 66, 4), 0.2, -11, 0.2, 0.4); bed(SE, 0, w['len'], -19, 0.3, 0.5); P(Y.cheer(2.0, 30), 0.4, -17, 0.2, 0.4); [P(Y.tower_bell(164.8, 4.0), t, g, 0, 0.5) for t, g in ((2.1, -3), (2.75, -7))]; P(S.thud(0.5), 1.85, -6, 0, 0.3); P(S.thud(0.4), 3.72, -8); P(X.rustle(0.3, 3), 3.95, -14); P(X.tear(0.8, 1.2), w['tear'], -4, 0, 0.3); P(X.rustle(0.4, 7), 5.75, -15); steps(np.arange(w['run'] - 0.1, 8.0, 0.12), -12, 0.2); P(Y.cheer(2.2, 34), w['run'] - 0.1, -13, 0, 0.35); bed(M, w['run'], w['calm'], -26, 0.4, 0.6); P(S.shimmer(1.8, 1200, 30, 9), w['calm'] + 0.1, -18, 0, 0.5); P(S.whoosh(2.4, 900, 200), w['calm'], -17, 0, 0.4)
    # 10
    b.at('s10'); w = K10; bed(SE, 0, w['len'], -21, 0.5, 1.2); steps(np.arange(0.1, 3.3, 0.62), -12, 0.1, 0.3); hearts((6.0, 6.85, w['pocket'] + 0.05, 8.35), -9); P(X.rustle(0.4, 9), w['pocket'] + 0.35, -11); P(S.shimmer(1.4, 1500, 22, 6), w['name'] + 0.35, -18, 0, 0.5); hearts((9.3, 9.95), -7); P(S.shimmer(2.2, 1200, 40, 3), w['ohm'] + 0.05, -14, 0, 0.5)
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
