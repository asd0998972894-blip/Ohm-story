"""The porter of the hero party: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-27_porter/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/porter/vo_cues.js + T9 in s9.js, T12 in s12.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock) and mirror the scene files s1.js ... s12.js; change them together.
New music for this episode: the porter's walking song. Alone on a harp it is Ohm; in E minor it is the danger; with the whole orchestra in G major it is
what he hides. The hero has his own march (too loud, too proud); played by a tuba on tiptoe it tells the truth about him.
Helpers (Bus, narration, crackle, puff, under ...) come from the earlier episodes; no tune of those episodes is used.
"""
import importlib.util, json, re, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
_sp = importlib.util.spec_from_file_location('lie_audio', AUD.parents[1] / '2026-12-27_lie_comes_true/audio/build_audio.py')
L0 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(L0)
H0 = L0.H0; X, Y, S, SR, env, db, grid, crackle, puff = H0.X, H0.Y, H0.S, H0.SR, H0.env, H0.db, H0.grid, L0.crackle, L0.puff
ENG = ROOT / 'engine/episodes/porter'
SC, CUES, TOTAL = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION]))"]))
beats = lambda f, k: {a: float(b) for a, b in re.findall(r'(\w+): ([\d.]+)', re.search(rf'const {k} = \{{([^}}]*)\}}', (ENG / f).read_text())[1])}
W9, W12 = beats('s9.js', 'T9'), beats('s12.js', 'T12')
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; L0.N = N
WALK = [(0, 71, 1), (1, 72, .5), (1.5, 74, 1.5), (3, 79, 1), (4, 78, .5), (4.5, 76, 1), (5.5, 74, 2)]          # the walking song, G major
DARK = [(0, 67, 1), (1, 69, .5), (1.5, 71, 1.5), (3, 76, 1), (4, 74, .5), (4.5, 72, 1), (5.5, 71, 2)]          # the same steps in E minor
HERO = [(0, 67, .75), (.75, 67, .25), (1, 72, 1), (2, 76, .75), (2.75, 74, .25), (3, 72, 1), (4, 79, 1.5), (5.5, 77, .5), (6, 76, 1), (7, 72, 1)]


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    G, C, D, EM, AM, BM = [55, 59, 62, 67], [48, 60, 64, 67], [50, 57, 62, 66], [52, 55, 59, 64], [57, 60, 64, 69], [47, 54, 59, 62]
    B7, CM7, EB = [47, 51, 57, 59], [48, 55, 59, 64], [51, 55, 58, 63]
    KING = [40, 46, 52, 55]                                                                       # E and B flat: the thing in the bag
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, t1 - t0 + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=WALK, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=28): A(Y.horns([low + 12] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low, dur, 0.02, 0.4), t, 0.6 * g)
    def hop(t0, t1, q, bars, g=1.0, dark=False):                                                  # a sneaking two-step
        for i, t in grid(t0, t1, q / 2):
            r, ch = bars[(i // 8) % len(bars)]; s = i % 8
            if s % 4 == 0: A(Y.pizz(r if s == 0 else r + 7, 0.45, 0.95), t, 0.85 * g, -0.1, 0.15)
            elif s % 2 == 0: [A(Y.pizz(n, 0.22, 0.6), t, 0.32 * g, p, 0.2) for n, p in zip(ch, (-0.45, 0, 0.45))]
            elif not dark: A(Y.shaker(), t, 0.20 * g, 0.35)
    def march(t0, t1, q, bars, g=1.0):                                                            # oom-pah for a hero who loves himself
        for i, t in grid(t0, t1, q):
            r, ch = bars[(i // 4) % len(bars)]
            if i % 2 == 0: A(X.tuba(r if i % 4 == 0 else r - 5, q * 0.8, 0.85), t, 0.62 * g, -0.1, 0.15); A(K, t, 0.6 * g, rv=0.03)
            else: [A(Y.pizz(n, 0.18, 0.75), t, 0.40 * g, p, 0.15) for n, p in zip(ch, (-0.4, 0, 0.4))]; A(Sn, t, 0.36 * g, 0.05, 0.2)
            A(Sn, t + q * 0.75, 0.16 * g, 0.05, 0.2)
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                  # 3 + 3 + 2: the danger
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 8) % len(bars)]; p = (0, 12, third + 12, 0, 7, 12, 0, 7)[s]; ac = s in (0, 3, 6)
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(52 if s == 0 else 64, 0.45), t, 0.65 * g, 0, 0.2); A(S.bass(r - 12, e * 2.4, 620), t, 0.50 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 4: A(Sn, t, 0.42 * g, 0.05, 0.2)
            if drums and s % 2: A(Ht, t, 0.20 * g, 0.4)
    def ticks(t0, t1, q, g=0.4): [A(Y.pizz(76 if i % 2 else 71, 0.10, 0.8), t, g, 0.35, 0.1) for i, t in grid(t0, t1, q)]
    def sweep(t0, notes, step=0.07, g=0.5, dur=1.5): [A(X.harp(n, dur), t0 + step * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(notes)]
    hornq = lambda n, d: Y.horns([n - 12, n], d, 2700, 0.02, 0.08, 0.95)
    # ---- 1. hook: the bag must not touch the ground
    m.at('s1'); A(Y.rise(0.9, 160, 4600), 0.03, 0.5, rv=0.2); pad([52, 58, 64], 0, 0.92, 0.7, 2600, 0.5, 0.03, 14); hit(0.93, KING + [64], 1.0, 1.1, 28); A(Y.braam(1.5, 28), 0.95, 0.85, rv=0.3); ticks(1.25, 2.45, 0.15, 0.35)
    march(2.5, 5.0, 0.26, [(36, [55, 60, 64]), (43, [55, 59, 62])], 0.75); tune(2.5, 0.26, hornq, 0.52, HERO)
    [A(X.tuba(n, 0.3, 0.9), t, 0.7, -0.1, 0.2) for n, t in ((43, 5.05), (42, 5.32), (41, 5.6), (40, 5.9))]; pad([52, 55, 59], 5.05, 7.25, 0.34, 900, 0.4, 0.4); [A(X.harp(n, 1.6), t, 0.55, 0.1, 0.45) for n, t in ((71, 6.2), (67, 6.55), (64, 6.9))]
    # ---- 2. the famous party
    m.at('s2'); march(0.05, 4.95, 0.27, [(36, [60, 64, 67]), (43, [59, 62, 67]), (41, [60, 65, 69]), (43, [59, 62, 65])], 0.95); tune(0.05, 0.27, hornq, 0.62, HERO); tune(2.21, 0.27, hornq, 0.60, [(b, n + 2, d) for b, n, d in HERO[:5]]); tune(0.05, 0.27, X.flute, 0.35, HERO, 12, 0.9)
    A(Y.rise(0.5, 300, 5200), 2.4, 0.3, rv=0.2); hit(2.95, C, 0.7, 0.4, 24); [A(Y.xylo(n, 0.3), t, 0.5, 0.2, 0.2) for n, t in ((84, 3.42), (83, 3.52), (81, 3.62), (79, 3.72), (77, 3.82), (76, 3.95), (72, 4.1))]; hit(4.45, C, 0.5, 0.4, 24)
    pad([52, 55, 59, 64], 4.95, 7.4, 0.34, 1000, 0.3, 0.4); tune(5.0, 0.36, X.harp, 0.72, DARK[:5], 0, 2.2); [A(X.harp(n, 1.6), t, 0.45, -0.2, 0.4) for n, t in ((40, 5.0), (47, 5.7), (43, 6.4))]
    pad(G, 7.35, 9.5, 0.36, 1200, 0.4, 0.3); pad(C, 9.4, 11.7, 0.42, 1400, 0.3, 0.4); tune(7.45, 0.40, X.flute, 0.62, WALK, 0, 0.95); [A(X.harp(n, 1.6), 7.45 + 0.4 * i, 0.42, -0.2, 0.35) for i, n in enumerate((43, 55, 59, 62, 48, 55, 60, 64, 43, 55))]; [A(Y.box(n, 1.6, 0.5), t, 0.5, 0.2, 0.5) for n, t in ((79, 10.3), (83, 10.55), (86, 10.8))]
    # ---- 3. the last door
    m.at('s3'); A(Y.drone(28, 3.4, 0.4, 0.5), 0, 0.7); pad([40, 52, 55, 59], 0, 1.95, 0.42, 1000, 0.4, 0.3); [A(Y.taiko(48, 0.9), t, 0.55, 0, 0.3) for t in (0.1, 0.62, 1.14, 1.66)]
    [A(Y.horns([n - 12], 0.32, 2000, 0.02, 0.1), t, 0.5, 0.1, 0.25) for n, t in ((67, 1.95), (67, 2.2), (72, 2.4), (71, 2.75), (68, 3.05))]; march(3.4, 4.85, 0.26, [(36, [55, 60, 64])], 0.55)
    pad([45, 52, 57, 60], 4.9, 6.8, 0.40, 1000, 0.4, 0.3); hop(4.9, 6.75, 0.36, [(40, [59, 64, 67])], 0.7, True); ticks(6.8, 11.2, 0.25, 0.36)
    pad([52, 55, 60, 64], 6.75, 8.65, 0.46, 1300, 0.5, 0.2, 7); pad([51, 57, 60, 66], 8.55, 9.95, 0.62, 1900, 0.5, 0.05, 10); tune(6.95, 0.33, Y.box, 0.55, DARK[:5], 0, 1.8); A(Y.rise(1.4, 140, 4600), 8.55, 0.42, rv=0.2)
    hit(9.97, KING + [64], 0.9, 1.2, 28); A(Y.glass([76, 82, 88], 1.6, 0.1, 0.5, 0.5), 9.97, 0.6, rv=0.5)
    # ---- 4. what really happened
    m.at('s4'); hop(0.05, 4.1, 0.40, [(43, [55, 59, 62]), (40, [55, 59, 64])], 1.0); tune(0.25, 0.40, lambda n, d: X.tuba(n - 24, d * 0.7, 0.8), 0.55, HERO[:7]); [A(Y.reed(n, 0.3, 0.6), t, 0.42, 0.2, 0.2) for n, t in ((67, 2.0), (66, 2.4), (65, 2.8), (64, 3.2))]
    hop(4.1, 5.6, 0.36, [(38, [57, 60, 66])], 0.9, True); A(X.slide_up(330, 1100, 0.45), 5.2, 0.24, 0.1, 0.3); pad([57, 60, 66], 4.2, 5.7, 0.30, 1300, 0.6, 0.05, 9)
    [A(Y.pizz(n, 0.2, 0.9), t, 0.75, 0, 0.15) for n, t in ((62, 5.72), (66, 5.9), (74, 6.06))]; pad([50, 57, 62, 66], 5.95, 6.95, 0.42, 1800, 0.15, 0.05, 13); hit(6.94, C, 0.6, 0.4, 24); tune(7.0, 0.13, Y.xylo, 0.5, [(b, n, d) for b, n, d in HERO[4:]], 0)
    A(Y.braam(1.6, 28), 7.8, 0.8, rv=0.3); run(7.85, 11.0, 0.112, [(40, 3), (43, 4), (45, 3), (47, 4)], 0.72); pad([52, 55, 59, 64], 7.85, 10.05, 0.42, 1700, 0.5, 0.1, 9); A(Y.rise(1.0, 200, 4200), 9.9, 0.34, rv=0.2)
    # ---- 5. the bottom
    m.at('s5'); run(0.0, 1.9, 0.112, [(40, 3), (43, 4)], 0.9); tune(0.05, 0.27, hornq, 0.5, DARK)
    A(Y.braam(2.0, 28), 1.95, 1.0, rv=0.35); hit(1.95, EM + [67], 0.9, 1.3, 28); [A(Y.taiko(40, 1.2), t, 0.75, 0, 0.35) for t in (2.75, 3.15)]; pad([52, 55, 59, 64], 3.5, 6.2, 0.46, 1400, 0.4, 0.2, 7); [A(Y.piano(n, 2.0, 0.5), t, 0.6, 0.1, 0.4) for n, t in ((76, 3.6), (74, 4.1), (71, 4.6), (69, 5.1), (66, 5.6))]
    pad(CM7, 6.15, 8.35, 0.46, 1500, 0.4, 0.2); tune(6.3, 0.30, X.flute, 0.55, WALK[:5]); A(Y.choir([64, 67, 71], 2.0, 'a', 0.5, 0.2), 6.25, 0.4, rv=0.5)
    run(8.4, 9.8, 0.112, [(45, 3), (47, 4)], 0.72, False); A(Y.rise(1.2, 220, 5200), 9.15, 0.42, rv=0.2); [A(Y.pizz(n, 0.2, 0.9), t, 0.6, 0, 0.15) for n, t in ((64, 8.8), (67, 8.95), (76, 9.12))]
    [A(X.tuba(n, 0.3, 0.9), t, 0.75, -0.1, 0.2) for n, t in ((43, 10.45), (42, 10.72), (41, 10.98))]; A(Y.braam(1.3, 28), 11.12, 0.8, rv=0.3); pad(KING + [64], 11.1, 13.1, 0.62, 2100, 0.6, 0.05, 11); [A(Y.taiko(50, 0.5), 12.05 + 0.2 * i, 0.4 + 0.08 * i, 0, 0.2) for i in range(5)]
    # ---- 6. he kneels... to the bag
    m.at('s6'); [A(Y.taiko(38, 1.4), t, 0.95, rv=0.4) for t in (0.95, 1.7, 2.4)]; pad([40, 47, 52, 55], 0, 3.4, 0.55, 1100, 0.3, 0.05, 8); A(Y.horns([28, 40, 46], 2.9, 1300, 0.8, 0.1), 0.45, 0.6, rv=0.3); A(Y.rise(1.2, 120, 3800), 2.2, 0.36, rv=0.2); hit(3.42, EM, 0.7, 0.9, 28)
    pad([52, 55, 60], 4.05, 5.6, 0.30, 900, 0.3, 0.3); [A(Y.pizz(n, 0.3, 0.75), t, 0.65, 0, 0.2) for n, t in ((64, 4.35), (63, 4.75), (62, 5.1))]; A(Y.drone(28, 6.2, 1.2, 0.3), 5.6, 0.95); pad([40, 46, 52], 5.6, 9.5, 0.45, 800, 1.0, 0.2, 5); [A(Y.box(n, 1.9, 0.5), t, 0.6, 0.05, 0.6) for n, t in ((76, 6.35), (74, 6.75), (70, 7.15))]
    A(Y.choir([52, 58], 2.4, 'a', 0.9, 0.2), 7.7, 0.45, rv=0.6); [A(X.heart(), t, 0.6) for t in (8.0, 8.8, 9.4)]; A(Y.rise(0.85, 90, 4400), 9.45, 0.45, rv=0.2); A(Y.braam(1.9, 28), 10.3, 1.0, rv=0.35); hit(10.3, KING + [64], 1.0, 1.4, 28)
    # ---- 7. three years ago
    m.at('s7'); pad([40, 47, 52, 55], 0, 1.95, 0.42, 1100, 0.2, 0.05, 9); [A(Y.taiko(44, 1.0), t, 0.7, 0, 0.35) for t in (0.0, 0.5, 1.0, 1.5)]; tune(1.95, 0.24, hornq, 0.72, DARK); run(1.95, 3.9, 0.108, [(40, 3), (36, 4)], 0.9); hit(2.62, EM + [67], 0.8, 0.6, 28); A(Y.choir([64, 67, 71], 1.9, 'a', 0.05, 0.1), 2.0, 0.65, rv=0.5)
    for i, (t0, t1, ch, lo) in enumerate(((3.92, 4.7, CM7, 36), (4.7, 5.44, D, 38), (5.75, 7.4, EM + [71], 40))): pad(ch + [n + 12 for n in ch[1:]], t0, t1, 0.60 + 0.08 * i, 2400, 0.05, 0.1); A(Y.horns([lo - 12, lo], t1 - t0, 1600, 0.05, 0.1), t0, 0.5, rv=0.3); A(Y.taiko(44, 1.0), t0, 0.8, rv=0.35)
    pad([52, 55, 59, 64], 7.42, 9.4, 0.42, 1300, 0.3, 0.2, 6); [A(Y.taiko(50, 0.7), t, 0.5, 0, 0.3) for t in (7.47, 8.32)]; A(Y.glass([71, 76, 83], 1.5, 0.3, 0.5, 0.45), 8.3, 0.5, rv=0.5); A(Y.braam(1.1, 28), 9.38, 0.7, rv=0.3)
    pad([48, 55, 60, 64], 10.3, 12.8, 0.38, 1000, 0.4, 0.5); [A(Y.piano(n, 2.4, 0.5), t, 0.75, 0.1, 0.45) for n, t in ((71, 10.4), (72, 10.85), (74, 11.1), (71, 11.85))]
    # ---- 8. the last thread of sun
    m.at('s8'); pad([40, 47, 52, 58], 0, 2.4, 0.62, 2000, 0.3, 0.1, 12); [A(Y.taiko(44, 1.0), 0.1 + 0.55 * i, 0.55 + 0.05 * i, 0, 0.35) for i in range(4)]; A(Y.horns([28, 40, 46], 1.8, 1500, 0.4, 0.2), 0.3, 0.6, rv=0.3)
    A(Y.glass([76, 83], 2.4, 0.5, 0.8, 0.5), 2.36, 0.6, rv=0.55); pad([52, 59, 64], 2.36, 4.15, 0.34, 1100, 0.5, 0.2); ticks(2.5, 7.6, 0.30, 0.34); pad([51, 54, 60], 4.1, 5.9, 0.42, 1200, 0.3, 0.2, 8)
    pad(C, 5.8, 7.8, 0.42, 1200, 0.3, 0.4); tune(5.95, 0.33, Y.box, 0.72, WALK[:5], 0, 1.9); pad([45, 52, 57, 60], 7.75, 10.05, 0.38, 900, 0.4, 0.4); [A(X.harp(n, 2.0), t, 0.65, 0.1, 0.45) for n, t in ((71, 7.9), (72, 8.3), (74, 8.55), (69, 9.2), (64, 9.6))]
    A(Y.drone(28, 1.5, 0.8, 0.05), 10.1, 0.8); A(Y.rise(1.45, 70, 5200), 10.2, 0.45, rv=0.2)
    hit(11.7, EM + [67, 71], 0.55, 1.0, 28); A(Y.braam(1.4, 28), 11.95, 0.8, rv=0.35); A(Y.taiko(34, 2.0), 11.7, 1.0, rv=0.5); A(Y.crash(), 11.95, 0.45)
    # ---- 9. what he hides
    m.at('s9'); w = W9; E9 = SC['s10'] - SC['s9']
    A(Y.crash(), w['crack'], 0.5); hit(w['crack'], G, 0.9, 0.9, 31); pad(G + [71, 74], 0.1, w['float'], 0.62, 2600, 0.2, 0.1); q = (w['swing'] - w['float']) / 4
    for i, (ch, lo) in enumerate(((EM, 28), (C, 36), (G, 31), (D, 38))): t = w['float'] + i * q; pad(ch + [n + 12 for n in ch[1:]], t, t + q, 0.70 + 0.05 * i, 2600 + 250 * i, 0.04, 0.1); A(Y.choir([n + 12 for n in ch[1:]], q + 0.1, 'a', 0.08, 0.1), t, 0.7, rv=0.5); A(Y.horns([lo, lo + 12], q, 1700, 0.02, 0.1), t, 0.55); A(Y.taiko(44, 1.0), t, 0.85, rv=0.35)
    pad(KING + [64, 70], w['swing'], w['hit'], 0.72, 2800, 0.5, 0.02, 14); A(Y.rise(w['hit'] - w['swing'], 130, 5600), w['swing'], 0.48, rv=0.2); hit(w['hit'], EM + [67], 1.1, 0.35, 28)
    A(Y.glass([79, 86], 2.2, 0.3, 0.6, 0.4), w['finger'], 0.5, rv=0.55); pad([55, 62], w['finger'], w['aim'] + 0.2, 0.26, 900, 0.4, 0.4); ticks(w['finger'] + 0.2, w['aim'], 0.26, 0.40); [A(Y.pizz(n, 0.25, 0.9), t, 0.75, 0, 0.2) for n, t in ((67, w['aim']), (71, w['aim'] + 0.25), (74, w['aim'] + 0.5), (79, w['flick'] - 0.18))]
    t9, q = w['flick'], 0.42; end = w['sun'] - t9; hit(t9, G, 1.1, 0.8, 31); A(Y.crash(), t9, 0.7, 0.1)
    for ch, r, a, d in ((G, 31, 0, 2), (D, 38, 2, 1.5), (EM, 28, 3.5, 1), (C, 36, 4.5, 2), (D, 38, 6.5, 2.4)):
        t = t9 + a * q
        if a * q > end: continue
        d = min(d * q, end - a * q + 0.1); A(Y.strings(ch + [n + 12 for n in ch[1:]], d + 0.12, 3600, 0.02, 0.2), t, 0.95, rv=0.3); A(Y.choir([n + 12 for n in ch[1:]], d + 0.12, 'a', 0.05, 0.2), t, 0.85, rv=0.45); A(Y.horns([r, r + 12, ch[1]], d, 1900, 0.02, 0.1), t, 0.6); A(Y.taiko(44, 1.0), t, 0.9, rv=0.3)
    [A(K, t, 0.75, rv=0.04) for _, t in grid(t9, t9 + end, q)]; [A(Sn, t + q / 2, 0.34, 0.05, 0.2) for _, t in grid(t9, t9 + end, q)]; tune(t9, q, hornq, 0.72, WALK); tune(t9, q, lambda n, d: Y.strings([n, n + 12], d, 4500, 0.03, 0.08), 0.5, WALK, 0, 1.0, -0.1); A(Y.crash(), w['cloud'], 0.45, -0.2)
    pad(C + [67, 72], w['sun'], w['free'], 0.58, 2300, 0.3, 0.2); A(Y.choir([72, 76, 79], w['free'] - w['sun'], 'a', 0.4, 0.2), w['sun'], 0.5, rv=0.5); sweep(w['sun'], (60, 64, 67, 72, 76, 79, 84, 88), 0.11); hit(w['free'], G, 0.65, 0.6, 31); pad(G + [71], w['free'], E9, 0.55, 2100, 0.05, 0.4); sweep(w['free'], (67, 71, 74, 79, 83, 86, 91), 0.06, 0.55)
    # ---- 10. the Demon King
    m.at('s10'); A(Y.drone(28, 1.9, 0.5, 0.1), 0, 0.9); pad([40, 46, 52], 0.0, 1.95, 0.55, 1500, 1.0, 0.05, 10); A(Y.rise(1.4, 90, 4200), 0.5, 0.42, rv=0.2)
    hit(1.95, KING + [64, 70], 1.1, 1.2, 28); A(Y.braam(2.2, 28), 1.97, 1.0, rv=0.35); [A(Y.horns([n - 12, n - 6, n], 0.22, 1800, 0.02, 0.08), t, 0.65, 0.1, 0.3) for n, t in ((52, 3.3), (51, 3.55), (50, 3.8), (49, 4.05))]; pad([40, 46, 52, 58], 3.2, 4.4, 0.55, 1700, 0.2, 0.1, 9)
    ticks(4.45, 5.9, 0.24, 0.42); pad([64, 65], 4.4, 5.85, 0.30, 2000, 0.6, 0.05, 12); [A(X.harp(n, 1.5), t, 0.6, 0.1, 0.4) for n, t in ((71, 5.13), (74, 5.35), (79, 5.55))]; A(Y.strings([76, 77, 82], 0.7, 4200, 0.01, 0.2, trem=16), 5.85, 0.55, rv=0.3)
    run(6.6, 7.65, 0.09, [(52, 3), (47, 4)], 0.75); A(X.slide_down(1500, 200, 1.0), 6.7, 0.30, 0.1, 0.3); hit(7.68, C, 0.55, 0.3, 24); hop(8.05, 9.0, 0.32, [(43, [55, 59, 62])], 0.8); [A(Y.pizz(n, 0.3, 0.9), t, 0.75, 0, 0.2) for n, t in ((67, 9.02), (71, 9.2), (67, 9.4))]; A(X.tuba(31, 0.5, 0.9), 9.62, 0.7, 0, 0.25)
    # ---- 11. nobody follows, but one
    m.at('s11'); pad([52, 59, 64], 0.0, 1.8, 0.26, 800, 0.8, 0.5); [A(Y.piano(n, 2.4, 0.45), t, 0.6, 0.1, 0.45) for n, t in ((71, 0.5), (67, 1.1))]; hop(1.75, 3.1, 0.36, [(40, [55, 59, 64])], 0.55, True); A(X.tuba(28, 0.4, 0.8), 3.16, 0.55, 0, 0.25); pad([52, 55, 59], 2.9, 4.0, 0.30, 900, 0.3, 0.4)
    pad(C, 3.9, 5.1, 0.34, 1000, 0.4, 0.3); pad([45, 52, 57, 60], 5.0, 6.45, 0.38, 1000, 0.3, 0.3); tune(4.35, 0.36, X.harp, 0.72, DARK[:6], 0, 2.2)
    pad(G + [71], 6.4, 7.8, 0.44, 1300, 0.4, 0.2); pad(C + [72], 7.75, 8.9, 0.50, 1500, 0.2, 0.2); pad(G + [71], 8.85, 10.5, 0.48, 1500, 0.2, 0.6); tune(6.5, 0.37, X.flute, 0.6, WALK, 0, 0.95); tune(6.5, 0.37, Y.box, 0.45, WALK, 12, 1.8); [A(X.harp(n, 1.7), 6.5 + 0.37 * i, 0.42, -0.2, 0.35) for i, n in enumerate((43, 55, 59, 62, 48, 55, 60, 64, 43, 55))]
    # ---- 12. the whisper
    m.at('s12'); w = W12; E12 = TOTAL - SC['s12']
    pad([43, 55, 59, 62], 0, w['bag'], 0.32, 900, 0.5, 0.4); [A(X.harp(n, 2.0), t, 0.55, 0.1, 0.45) for n, t in ((71, 0.15), (72, 0.55), (74, 0.8))]; A(Y.drone(28, w['also'] - w['bag'] + 0.4, 0.8, 0.4), w['bag'], 0.8); pad([40, 46, 52, 55], w['bag'], w['also'], 0.40, 900, 0.8, 0.4, 6)
    q = (w['smile'] - w['talk']) / 8; [A(Y.box(n, 1.9, 0.5), w['talk'] + 2 * q * i, 0.6, 0.05, 0.6) for i, n in enumerate((76, 74, 70, 67))]; pad([48, 54, 57, 63], w['also'], w['who'], 0.44, 1300, 0.8, 0.1, 8); ticks(w['also'], w['who'] - 0.1, 0.36, 0.30); tune(w['smile'], 0.30, Y.box, 0.5, WALK[:4], 12, 1.8); A(Y.rise(w['who'] - w['behind'], 110, 4000), w['behind'], 0.36, rv=0.2)
    A(Y.braam(1.7, 28), w['who'], 0.9, rv=0.35); hit(w['who'], KING + [64], 0.85, 1.0, 28); pad([40, 52, 55, 58], w['who'] + 0.9, w['comment'], 0.50, 1500, 0.4, 0.2, 9); A(Y.glass([76, 82, 88], 2.2, 0.6, 0.6, 0.5), w['who'] + 0.3, 0.5, rv=0.5)
    pad([48, 55, 60, 64], w['comment'], w['comment'] + 1.3, 0.50, 1500, 0.2, 0.2); pad([50, 57, 62, 66], w['comment'] + 1.25, E12, 0.52, 1600, 0.2, 0.25); tune(w['comment'] + 0.1, 0.30, Y.box, 0.75, WALK[:6], 12, 2.0); A(Y.taiko(40, 0.9), E12 - 0.55, 0.8, rv=0.35); A(Y.box(82, 0.9, 0.7), E12 - 0.55, 0.7, 0.05, 0.6)
    return m.out()


# ================================================================ sound effects
def chain(dur=0.7, seed=1, dense=16):
    """Iron links: many short bright rings that never line up."""
    n = int((dur + 0.3) * SR); y = np.zeros(n, np.float32); r = np.random.default_rng(seed)
    for _ in range(int(dense * dur) + 2):
        d = 0.05 + 0.12 * r.random(); t = np.arange(int(d * SR)) / SR; f = 1700 * 2 ** (1.3 * r.random()); x = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in ((1, 1), (1.51, .6), (2.76, .35))) * np.exp(-t * 6 / d); S.place(y, x.astype(np.float32), r.random() * dur, 0.2 + 0.5 * r.random())
    return y / (np.abs(y).max() + 1e-6)


def zipper(dur=0.5, up=True, seed=2):
    """Teeth that close faster and faster."""
    n = int((dur + 0.05) * SR); y = np.zeros(n, np.float32); r = np.random.default_rng(seed); t = 0.0; c = np.arange(int(0.006 * SR)) / SR
    while t < dur: u = t / dur; f = 2200 + 2200 * (u if up else 1 - u); S.place(y, ((np.sin(2 * np.pi * f * c) + 0.8 * r.standard_normal(len(c))) * np.exp(-c * 700)).astype(np.float32), t, 0.5 + 0.3 * r.random()); t += 0.013 - 0.006 * u
    return y / (np.abs(y).max() + 1e-6)


def rubble(dur=1.2, seed=1, dense=18, low=1.0):
    """Falling and rolling stone: dull knocks of many sizes over a gravel bed."""
    n = int((dur + 0.4) * SR); y = np.zeros(n, np.float32); r = np.random.default_rng(seed)
    for _ in range(int(dense * dur)):
        d = 0.05 + 0.14 * r.random(); t = np.arange(int(d * SR)) / SR; f = low * (90 + 420 * r.random() ** 2); S.place(y, ((np.sin(2 * np.pi * f * t) + 0.7 * r.standard_normal(len(t)) * np.exp(-t * 90)) * np.exp(-t * 5 / d)).astype(np.float32), r.random() ** 1.3 * dur, 0.2 + 0.7 * r.random() ** 2)
    y = S.lowpass(y, 2600); return y / (np.abs(y).max() + 1e-6)


def grind(dur=1.0, seed=3, f=46):
    """Stone moves on stone."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 520); g = 0.55 + 0.45 * np.sin(2 * np.pi * (17 + 4 * np.sin(5 * t)) * t); x = x / np.abs(x).max() * g + 0.4 * np.sin(2 * np.pi * f * t); return (x * env(n, 0.08, 0.15)[:n]).astype(np.float32)


def clang(dur=1.6, f=520):
    """A very big sword is stopped."""
    t = np.arange(int(dur * SR)) / SR; return (sum(a * np.sin(2 * np.pi * f * k * t + k) * np.exp(-t * dk) for k, a, dk in ((1, 1, 3), (1.48, .8, 4), (2.09, .7, 5), (2.94, .5, 7), (4.17, .4, 10), (5.6, .3, 16))) / 3.7).astype(np.float32)


def flick():
    """A finger lets go of a pebble."""
    t = np.arange(int(0.12 * SR)) / SR; return (np.sin(2 * np.pi * (700 + 1500 * np.exp(-t * 90)) * t) * np.exp(-t * 60) + 0.5 * np.random.default_rng(1).standard_normal(len(t)) * np.exp(-t / 0.002)).astype(np.float32) * 0.7


def laugh(seed=1, f=74):
    """The king laughs: six deep vowels, each a little lower."""
    out = np.zeros(int(1.6 * SR), np.float32)
    for i in range(6): x = Y.roar(0.34, f * (1.15 - 0.05 * i), seed + i); x = x if x.ndim == 1 else x.mean(0); S.place(out, x / (np.abs(x).max() + 1e-6) * env(len(x), 0.02, 0.10)[:len(x)], 0.235 * i, 0.9)
    return out


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def giant(ts, g): [(P(Y.taiko(36, 1.2), t, g, 0, 0.35), P(S.thud(0.5), t, g - 3, 0, 0.3), P(rubble(0.5, int(t * 10), 14), t + 0.03, g - 9, 0.2, 0.3)) for t in ts]
    hearts = lambda ts, g: [P(X.heart(1.0, 0.7, 0.9), t, g) for t in ts]
    hum = lambda t0, t1, g, f=27: P(Y.drone(f, t1 - t0, 0.25, 0.25), t0, g, 0, 0.3)
    # 1: caught in time
    b.at('s1'); P(S.whoosh(0.7, 1500, 200), 0.15, -9); P(chain(0.7, 1), 0.2, -14, 0.2); steps((0.32, 0.5, 0.66), -14, -0.3); P(S.impact(1.5, 0.95), 0.93, -4, 0, 0.3); P(X.cracks(0.9, 4), 0.95, -8, 0, 0.3); P(chain(0.6, 2, 22), 0.95, -12, 0.2, 0.3); P(rubble(0.8, 5), 1.0, -13, 0.2, 0.3); hum(1.1, 2.4, -13); hearts((1.35, 1.95), -9)
    P(S.whoosh(0.3, 400, 1600), 3.85, -16, 0.2); bed(Y.murmur(3.2, 26, 9), 4.0, 5.0, -24, 0.2, 0.2); P(X.rustle(0.4), 5.3, -19); P(chain(0.4, 3, 8), 5.95, -21, 0.2)
    # 2: the parade
    b.at('s2'); P(Y.cheer(2.4), 0.0, -15, 0, 0.3); bed(M, 0, 4.9, -25); steps(np.arange(0.1, 2.0, 0.27), -18); P(S.whoosh(0.4, 400, 3000), 2.85, -8, -0.2); P(Y.sparkle(0.6, 2400, 16, 3), 2.95, -18, 0, 0.3); [(P(S.pop(300 + 60 * i, 900 - 70 * i, 0.12), t, -13, 0.5 * np.sin(2.1 * i)), P(S.thud(0.3), t + 0.12, -14, 0.5 * np.sin(2.1 * i))) for i, t in enumerate((3.42, 3.52, 3.62, 3.72, 3.82, 3.95, 4.1))]; P(Y.cheer(1.2), 4.1, -18, 0, 0.3)
    steps(np.arange(5.0, 7.4, 0.42), -16); [P(chain(0.3, 5 + i, 9), t, -23, 0.2) for i, t in enumerate((5.2, 6.05, 6.9))]; steps(np.arange(7.35, 8.2, 0.16), -21, 0.4); P(S.pop(500, 1100), 9.0, -19); P(X.rustle(0.3, 4), 9.95, -18, 0.1); [P(X.heart(1.0, 0.7, 0.9), t, -13) for t in (10.4, 11.1)]; P(Y.sparkle(1.0, 1900, 18, 4), 10.45, -21, 0.2, 0.5); [P(X.bird(k, 2 + k % 3), t, -26, p, 0.4) for t, p, k in ((5.6, -.5, 1), (7.8, .5, 2), (9.4, -.4, 3))]
    # 3: the door, the sign, the sun
    b.at('s3'); bed(Wi, 0, 11.2, -22); P(grind(1.7, 3), 0.25, -8, 0, 0.35); steps(np.arange(0.15, 1.9, 0.33), -20); P(S.whoosh(0.3, 400, 1500), 2.55, -17, 0.2); steps(np.arange(3.4, 4.85, 0.29), -18, -0.2); P(S.whoosh(0.5, 300, 1500), 6.7, -18); hum(8.6, 11.2, -19); P(grind(0.8, 5, 60), 9.5, -15, -0.3, 0.3); P(S.impact(1.3, 0.8), 9.97, -8, 0, 0.3); hearts((10.3, 10.8), -8)
    # 4: the pebble
    b.at('s4'); P(flick(), 0.88, -9, -0.2, 0.2); P(S.whoosh(0.35, 900, 3200), 0.95, -15); [P(S.whoosh(0.35, 300, 1300), t, -14, p) for t, p in ((1.75, -.3), (2.45, .3), (3.1, -.3), (3.7, .2))]; P(S.boing(0.4), 2.7, -23, 0.2); P(S.whoosh(0.35, 300, 1500), 5.25, -12); P(flick(), 6.06, -5, -0.1, 0.25); P(S.whoosh(0.5, 1200, 4200), 6.12, -12, 0.2); P(S.pop(260, 1200, 0.12), 6.92, -7, 0.2, 0.3); P(S.impact(0.8, 0.5), 6.92, -12, 0.2, 0.3); P(Y.sparkle(0.7, 2000, 18, 2), 6.95, -17, 0.2, 0.4); P(S.thud(0.3), 7.3, -14, 0.3)
    steps(np.arange(7.85, 11.1, 0.31), -21); P(X.gulp(), 8.7, -15); hearts((8.0, 8.7, 9.4), -10); steps(np.arange(10.1, 11.1, 0.17), -13); [P(chain(0.25, 9 + i, 12), t, -20, 0.2) for i, t in enumerate((10.15, 10.5, 10.85))]
    # 5: the bottom
    b.at('s5'); steps(np.arange(0.05, 1.9, 0.17), -14); [P(chain(0.25, 12 + i, 12), t, -20, 0.2) for i, t in enumerate((0.2, 0.7, 1.2, 1.6))]; bed(Wi, 0, 13.0, -28); hum(1.9, 13.0, -21, 24); giant((2.0,), -7); P(grind(1.0, 7), 2.6, -13, 0, 0.4); P(S.thud(0.5), 3.6, -10, -0.3, 0.3); P(S.thud(0.4), 3.8, -13, 0.3, 0.3); P(Y.clunk(1.4, 0.4), 3.95, -18, 0.3, 0.3)
    [P(crackle(1.0, 60 + i, 24, 0.0), t, -15, p, 0.3) for i, (t, p) in enumerate(((4.75, -.3), (5.3, .3), (5.9, 0)))]; P(grind(1.3, 9, 58), 4.9, -14, 0, 0.3); steps((6.3, 6.5), -17); P(X.swish(0.3), 6.75, -17); P(grind(0.9, 4), 7.25, -11, 0, 0.4); P(flick(), 9.12, -5, -0.1, 0.25); P(S.whoosh(0.9, 900, 4200), 9.2, -10, 0.1); P(X.plop(0.3, 3), 10.36, -14, 0, 0.4); P(S.pop(700, 300, 0.09), 10.36, -9, 0, 0.3); P(puff(0.7, 8), 10.4, -12, 0, 0.3)
    P(grind(0.9, 12, 40), 11.12, -7, 0, 0.4); P(S.zap(0.4), 11.9, -21); P(S.growl(0.8), 11.7, -13, 0, 0.4); P(X.gulp(), 12.45, -13)
    # 6: he kneels
    b.at('s6'); hum(0, 11.8, -21, 24); giant((0.95, 1.7, 2.4), -5); P(grind(0.8, 14, 40), 0.1, -12, 0, 0.4); P(clang(1.4, 300), 0.6, -24, 0, 0.5); P(grind(0.9, 15, 40), 2.5, -9, 0, 0.4); P(S.impact(1.6, 1.0), 3.42, -4, 0, 0.35); P(rubble(1.0, 16), 3.45, -10, 0, 0.35); steps((4.9, 5.1), -21); P(grind(1.0, 17, 40), 5.65, -13, 0, 0.4); P(S.growl(1.4), 7.75, -14, 0, 0.5); P(S.growl(0.9), 9.6, -14, 0, 0.5); hearts((8.0, 8.8), -8); P(chain(0.8, 20, 22), 10.3, -10, 0, 0.35); P(S.impact(1.5, 0.9), 10.3, -6, 0, 0.35)
    # 7: three years ago
    b.at('s7'); bed(Wi, 0, 10.3, -18, 0.05, 0.2); P(Y.roar(0.9, 46, 4), 0.0, -14, 0, 0.3); P(S.whoosh(0.7, 200, 2600), 1.95, -9); P(S.impact(1.7, 1.0), 2.62, -2, 0, 0.35); P(S.rumble_rise(0.6), 2.0, -9); P(Y.roar(0.9, 60, 7), 2.8, -13, 0, 0.35); steps((3.45,), -8); P(Y.suck(1.4), 4.05, -7, 0, 0.25); P(S.whoosh(1.4, 2600, 180), 4.1, -9, 0, 0.3); P(S.thud(0.5), 5.75, -4, 0, 0.3); P(zipper(0.4), 5.85, -16)
    P(Y.sparkle(1.2, 1700, 40, 5), 6.3, -14, 0, 0.5); P(chain(0.7, 24, 26), 6.45, -9, 0, 0.3); P(S.impact(1.0, 0.7), 6.5, -9, 0, 0.3); P(S.thud(0.4), 7.5, -12); P(S.whoosh(0.7, 200, 3000), 8.25, -10, 0, 0.3); P(Y.sparkle(1.0, 2000, 30, 6), 8.3, -14, 0, 0.5); P(Y.roar(1.0, 52, 9), 9.4, -8, 0, 0.35); P(S.whoosh(0.8, 160, 1800), 9.36, -10); bed(Y.murmur(3.2, 26, 9), 10.4, 12.4, -22, 0.4, 0.5); steps((11.35, 11.6, 11.85), -20, 0.2)
    # 8: the last light
    b.at('s8'); hum(0, 11.6, -20, 24); P(grind(1.1, 21, 40), 0.05, -7, 0, 0.4); P(S.growl(0.9), 0.4, -13, 0, 0.4); P(clang(1.8, 260), 1.0, -21, 0, 0.5); P(Y.sparkle(1.4, 2300, 14, 8), 2.45, -23, 0.2, 0.6); P(X.power_down(1.4), 2.6, -23, 0, 0.4); [P(crackle(0.9, 70 + i, 26, 0.0), t, -13, p, 0.3) for i, (t, p) in enumerate(((4.15, -.3), (4.75, .3), (5.3, 0)))]; P(grind(1.4, 22, 58), 4.2, -13, 0, 0.3); P(X.rustle(0.3), 6.0, -20); hearts((5.9, 6.9, 7.8, 8.8), -10); P(puff(0.9, 11), 9.2, -14, 0, 0.2); P(chain(0.5, 26, 9), 10.15, -15, 0.2, 0.3); P(X.creak(0.8, 160, 4), 10.5, -20, 0.2)
    P(S.impact(2.2, 1.0), 11.7, -4, 0, 0.4); P(Y.taiko(30, 2.0), 11.7, -2, 0, 0.4); P(X.cracks(1.0, 12), 12.0, -7, 0, 0.35); P(chain(0.9, 27, 30), 12.0, -12, 0, 0.4); P(S.whoosh(0.8, 120, 2400), 12.0, -8, 0, 0.3)   # the word itself stays on top, the stones come after it
    # 9: what he hides
    b.at('s9'); w = W9; E9 = SC['s10'] - SC['s9']; bed(Wi, 0, w['sun'], -19, 0.05, 0.6); P(X.cracks(1.2, 14), w['crack'], -4, 0, 0.35); P(rubble(1.6, 31, 22), w['crack'] + 0.1, -7, 0, 0.35); P(S.rumble_rise(1.4), w['crack'], -8); P(Y.sparkle(2.0, 1500, 50, 4), w['float'], -15, 0, 0.5); [P(grind(0.9, 33 + i, 50), t, -14, p, 0.4) for i, (t, p) in enumerate(((w['float'], -.4), (w['float'] + 0.7, .4)))]; hum(w['crack'], w['flick'], -15, 31)
    P(Y.roar(1.0, 44, 12), w['swing'], -10, 0, 0.4); P(S.whoosh(0.9, 140, 2600), w['hit'] - 0.75, -4, -0.2, 0.25); P(clang(2.2, 420), w['hit'], -5, 0, 0.5); P(S.impact(1.6, 1.0), w['hit'], -3, 0, 0.35); P(rubble(1.0, 35), w['hit'] + 0.1, -11, 0, 0.35); P(X.creak(0.8, 330, 6), w['finger'] + 0.5, -22, 0, 0.3); P(X.creak(0.5, 360, 7), w['aim'] + 0.1, -21, 0, 0.3)
    P(flick(), w['flick'] - 0.02, -1, 0, 0.3); P(S.impact(2.0, 1.0), w['flick'] + 0.03, -1, 0, 0.4); P(S.whoosh(1.4, 200, 4200), w['flick'] + 0.05, -4, 0, 0.3); k = np.linspace(0, 1, 13); [P(S.impact(0.6, 0.6), w['floors'] + (w['cloud'] - w['floors'] - 0.25) * u ** 0.8, -8 - 5 * u, 0.4 * (-1) ** i, 0.35) for i, u in enumerate(k)]; [P(rubble(0.5, 40 + i, 24), w['floors'] + 0.55 * i, -14, 0.3 * (-1) ** i, 0.3) for i in range(4)]
    P(puff(1.4, 13), w['cloud'], -7, 0, 0.4); P(S.whoosh(1.0, 2600, 500), w['cloud'], -11, 0.2, 0.4); P(X.slide_up(900, 2400, 0.7), w['cloud'] + 0.1, -25, 0.3, 0.5); P(Y.sparkle(1.8, 1900, 50, 9), w['sun'], -14, 0, 0.5); [P(rubble(0.6, 50 + i, 10), w['sun'] + 0.4 * i, -17, 0.3 * (-1) ** i, 0.3) for i in range(3)]; P(crackle(0.9, 81, 40, 0.9), w['free'], -5, 0, 0.3); P(rubble(0.8, 55), w['free'] + 0.05, -12, 0, 0.3); P(Y.sparkle(1.2, 2200, 40, 2), w['free'], -14, 0, 0.5)
    # 10: the Demon King
    b.at('s10'); P(zipper(0.9, True, 5), 0.55, -13); P(S.rumble_rise(1.5), 0.45, -7); P(S.whoosh(1.0, 90, 2200), 1.9, -4, 0, 0.3); P(S.impact(1.8, 1.0), 1.95, -3, 0, 0.35); P(Y.roar(1.1, 48, 3), 2.0, -8, 0, 0.35); P(laugh(3, 74), 3.25, -11, 0, 0.4); P(grind(0.5, 41, 60), 4.4, -17, 0, 0.3); P(Y.sparkle(0.5, 2600, 10, 3), 5.2, -20, 0.2, 0.4); P(X.gulp(), 5.95, -8, 0, 0.3); [P(X.plop(0.3, i), t, -21, 0.3) for i, t in enumerate((5.9, 6.2, 6.45))]
    P(S.whoosh(0.95, 2800, 180), 6.7, -5, 0, 0.3); P(Y.suck(0.9), 6.75, -9); P(S.thud(0.5), 7.68, -4, 0, 0.3); P(puff(0.8, 14), 7.68, -11, 0, 0.3); P(zipper(0.55, True, 7), 8.15, -7); P(chain(0.5, 44, 26), 8.95, -10, 0, 0.3); P(Y.clunk(1.2, 0.5), 9.02, -8, 0, 0.3)
    # 11: only one follows
    b.at('s11'); [P(X.plop(0.4, 3 + i), t, -26, 0.3, 0.6) for i, t in enumerate((0.6, 1.5))]; P(X.gulp(), 1.35, -15, 0.2, 0.4); steps((1.95, 2.25, 2.5, 2.75, 2.98), -16, 0.2); P(S.thud(0.4), 3.16, -8, 0, 0.3); P(rubble(0.5, 61, 10), 3.2, -17, 0, 0.3); P(X.rustle(0.4, 5), 3.95, -14); P(chain(0.6, 45, 14), 4.0, -14, 0.2, 0.3); steps(np.arange(5.0, 7.2, 0.46), -17); [P(X.cricket(1.6, 1 + i), 5.1 + 1.8 * i, -30, 0.5) for i in range(3)]; bed(Wi, 5.0, 10.3, -28); steps(np.arange(6.0, 7.25, 0.16), -18, 0.35); P(X.swish(0.3), 7.45, -19); P(X.rustle(0.3, 6), 8.5, -17); [P(X.heart(1.0, 0.75, 0.9), t, -12) for t in (8.9, 9.6)]; P(Y.sparkle(1.2, 1900, 20, 4), 8.95, -20, 0.2, 0.5)
    # 12: the whisper
    b.at('s12'); w = W12; E12 = TOTAL - SC['s12']; [P(crackle(1.5, 90 + i, 9), 1.45 * i, -21, -0.1, 0.1) for i in range(int(E12 / 1.45) + 1)]; [P(X.cricket(1.6, 3 + i), 0.2 + 2.3 * i, -30, 0.5 * (-1) ** i) for i in range(int(E12 / 2.3) + 1)]; P(chain(0.6, 46, 12), w['bag'] - 0.1, -13, 0.3, 0.3); P(X.creak(0.6, 120, 5), w['bag'] + 0.3, -19, 0.3); hum(w['bag'], w['also'], -18, 24); P(X.rustle(0.3), w['talk'], -20, 0.3); hearts((w['also'], w['also'] + 0.8, w['smile'], w['behind']), -9)
    P(Y.sparkle(1.0, 2300, 16, 5), w['behind'] + 0.3, -19, -0.2, 0.5); P(S.whoosh(1.0, 90, 700), w['who'] - 0.4, -8, 0, 0.4); P(S.impact(1.5, 0.9), w['who'], -6, 0, 0.35); bed(Wi, w['who'], E12, -20, 0.4, 0.2); P(X.gulp(), w['who'] + 1.5, -15); [P(S.pop(900, 500, 0.05), t, -20, 0, 0.4) for t in (w['comment'] + 0.3, w['comment'] + 0.42)]; P(S.growl(0.8), E12 - 1.1, -17, 0, 0.5)
    return b.out()


def main():
    t0 = time.time(); vo = H0.narration(CUES); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx); mu, fx = jm.result(), js.result()
    fx = fx * L0.under(vo)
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
