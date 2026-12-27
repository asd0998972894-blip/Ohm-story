"""Every lie comes true: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-27_lie_comes_true/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/lie_comes_true/vo_cues.js + cues7.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock), and mirror the scene files s1a.js ... s10.js; change them together.
New music for this episode: the "playground chant" every child knows how to tease with (sol mi, la sol mi).
Fast and cheeky it is the lie, in C minor the danger, slow on a music box the lonely boy, and with the whole orchestra in C major the friend.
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
ENG = ROOT / 'engine/episodes/lie_comes_true'
SC, CUES, TOTAL, W7 = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), c = await import('{(ENG / 'cues7.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, c.W7]))"]))
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
FLAT = [11.28, 11.86, 12.04, 12.62, 12.81, 13.36, 13.52]                                            # s4: the robot steps on the houses
RAIN = [2.95, 3.35, 3.72, 4.05, 4.28, 4.55, 4.72, 5.0, 5.6, 6.0, 6.4]                               # s5: meatballs land
CHANT = [(0, 67, 1), (1, 64, 1), (2, 67, .5), (2.5, 64, .5), (3, 69, 1), (4, 67, 1), (5, 64, 2)]    # sol mi, sol mi la sol mi
DARK = [(0, 67, 1), (1, 63, 1), (2, 67, .5), (2.5, 63, .5), (3, 68, 1), (4, 67, 1), (5, 63, 2)]
FULL = CHANT + [(7, 67, 1), (8, 72, 1), (9, 71, .5), (9.5, 69, .5), (10, 67, 1), (11, 69, 1), (12, 64, 1), (13, 62, 1), (14, 60, 3)]


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, t1 - t0 + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=CHANT, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=24): A(Y.horns([low + 12] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low, dur, 0.02, 0.4), t, 0.6 * g)
    def hop(t0, t1, q, bars, g=1.0, dark=False):                                                    # a sneaking two-step: bass, chord, bass, chord
        for i, t in grid(t0, t1, q / 2):
            r, ch = bars[(i // 8) % len(bars)]; s = i % 8
            if s % 4 == 0: A(Y.pizz(r if s == 0 else r + 7, 0.45, 0.95), t, 0.85 * g, -0.1, 0.15)
            elif s % 2 == 0: [A(Y.pizz(n, 0.22, 0.6), t, 0.32 * g, p, 0.2) for n, p in zip(ch, (-0.45, 0, 0.45))]
            elif not dark: A(Y.shaker(), t, 0.20 * g, 0.35)
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                    # sixteenths in 3 + 3 + 2: the chase
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 8) % len(bars)]; p = (0, 12, third + 12, 0, 7, 12, 0, 7)[s]; ac = s in (0, 3, 6)
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(52 if s == 0 else 64, 0.45), t, 0.65 * g, 0, 0.2); A(S.bass(r - 12, e * 2.4, 620), t, 0.50 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 4: A(Sn, t, 0.42 * g, 0.05, 0.2)
            if drums and s % 2: A(Ht, t, 0.20 * g, 0.4)
    def ticks(t0, t1, step, g=0.5): [A(Y.pizz(72 if i % 2 else 75, 0.12, 0.6), t, g, 0.25 * (-1) ** i, 0.15) for i, t in grid(t0, t1, step)]
    CM, FM, AB, G7, BD, DB = [48, 55, 60, 63], [53, 56, 60, 65], [56, 60, 63, 68], [55, 59, 62, 65], [47, 50, 53, 56], [49, 53, 56, 61]
    C, F, G, AM, DM, EM, BB = [48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [57, 60, 64, 69], [50, 57, 62, 65], [52, 55, 59, 64], [58, 62, 65, 70]
    LIE = [48, 54, 60, 66]                                                                          # C and F sharp: the colour of the crack
    # ---- 1. hook: run!
    m.at('s1'); hit(0, CM, 1.0, 0.9, 24); run(0.12, 2.24, 0.105, [(48, 3), (44, 4), (41, 3)], 0.9); tune(0.12, 0.23, lambda n, d: Y.horns([n - 12, n], d, 2600, 0.02, 0.08, 0.95), 0.6, DARK); A(Y.rise(1.0, 200, 4600), 1.3, 0.35, rv=0.2)
    A(Y.braam(1.5, 30), 2.33, 0.9, rv=0.3); hit(2.34, LIE, 0.9, 1.2, 30); A(Y.glass([72, 78, 84], 1.7, 0.1, 0.5, 0.6), 2.36, 0.7, rv=0.5); A(Y.taiko(44, 0.9), 3.1, 0.6, rv=0.3)
    pad([48, 55, 60], 3.8, 6.2, 0.30, 800, 0.3, 0.5); tune(3.92, 0.42, Y.box, 0.75, DARK[:5], 0, 1.8); A(Y.drone(24, 1.2, 0.8, 0.3), 5.0, 0.5)
    # ---- 2. the classroom
    m.at('s2'); hop(0.05, 3.3, 0.42, [(48, [60, 64, 67]), (53, [60, 65, 69])]); tune(0.05, 0.42, X.flute, 0.62, CHANT, 12, 0.9); pad(C, 0, 3.4, 0.24, 1200)
    pad([45, 52, 57, 60], 3.4, 5.55, 0.42, 1000, 0.3, 0.4); [A(Y.box(n, 1.8, 0.6), t, 0.72, 0.1, 0.5) for n, t in ((67, 3.5), (64, 4.05), (69, 4.62), (64, 5.1))]
    hop(5.55, 7.7, 0.40, [(43, [55, 59, 62]), (44, [56, 60, 63])], 0.9, True); [A(Y.reed(n, 0.3, 0.6), t, 0.5, -0.2, 0.2) for n, t in ((55, 5.95), (56, 6.35), (57, 6.75), (58, 7.15))]; pad([55, 59, 62], 5.55, 7.8, 0.24, 900)
    ticks(7.72, 9.75, 0.19, 0.42); pad([59, 62, 65, 68], 7.72, 9.8, 0.40, 1500, 0.8, 0.1, 9); A(X.slide_up(330, 990, 0.35), 8.9, 0.28, 0.1, 0.3)
    tune(9.85, 0.16, lambda n, d: Y.horns([n - 12], d, 2600, 0.02, 0.06, 0.9), 0.62, CHANT); hop(9.85, 10.9, 0.32, [(48, [60, 64, 67])]); A(Y.drone(24, 0.9, 0.35, 0.05), 10.6, 1.0); A(Y.rise(0.75, 90, 3200), 10.7, 0.40, rv=0.2)
    # ---- 3. the dog
    m.at('s3'); A(Y.taiko(40, 1.2), 0.1, 0.8, rv=0.35); pad([48, 54, 60, 63], 0.0, 1.9, 0.62, 2200, 0.8, 0.1, 12); A(Y.horns([24, 36, 42], 1.7, 1500, 0.6, 0.2), 0.3, 0.8, rv=0.3); A(Y.rise(1.5, 100, 4400), 0.35, 0.38, rv=0.2)
    hit(1.95, CM, 1.0, 0.8, 24); A(Y.braam(1.3, 24), 2.42, 0.8, rv=0.3); [A(X.tuba(n, 0.3, 0.9), t, 0.75, -0.1, 0.2) for n, t in ((36, 2.6), (35, 2.95), (34, 3.3), (33, 3.62))]; pad([55, 60, 63], 2.6, 4.1, 0.40, 1600, 0.4, 0.1, 9)
    hit(4.14, FM, 0.65, 0.4, 29); run(4.7, 7.6, 0.112, [(48, 3), (44, 4), (41, 3), (43, 4)], 0.85); tune(4.7, 0.30, lambda n, d: Y.horns([n - 12, n], d, 2300, 0.03, 0.1), 0.5, DARK); hit(5.15, CM, 0.6, 0.4, 24)
    run(7.65, 10.45, 0.108, [(48, 3), (49, 4), (50, 3)], 0.9); pad([60, 63, 67, 70], 7.7, 10.5, 0.52, 2500, 1.4, 0.06, 12); A(Y.rise(1.6, 140, 4800), 8.9, 0.40, rv=0.2)
    # ---- 4. one more lie: the robot
    m.at('s4'); hit(0, CM, 0.7, 0.5, 24); run(0.05, 1.9, 0.115, [(48, 3), (44, 4)], 0.85); hop(1.95, 4.6, 0.38, [(48, [60, 63, 67]), (44, [60, 63, 68])], 1.0, True); [A(X.harp(n, 1.2), t, 0.5, 0.2, 0.4) for n, t in ((67, 2.55), (72, 2.62), (75, 2.69), (79, 2.76))]; A(Y.reed(60, 0.3), 3.45, 0.45); A(Y.reed(63, 0.3), 3.85, 0.45); A(Y.reed(66, 0.5), 4.2, 0.5); pad([60, 63, 67], 1.9, 4.6, 0.26, 1000)
    hit(4.68, C, 0.75, 0.7, 24); run(4.7, 7.15, 0.115, [(48, 4), (53, 4), (55, 4)], 0.75); tune(5.72, 0.22, lambda n, d: Y.horns([n - 12, n], d, 2900, 0.02, 0.08, 0.95), 0.72, CHANT)
    pad([55, 59, 62, 67, 71], 7.2, 8.75, 0.72, 3000, 0.6, 0.04, 13); A(Y.choir([62, 67, 71], 1.5, 'a', 0.5, 0.05), 7.25, 0.75, rv=0.45); A(Y.rise(1.5, 150, 6000), 7.26, 0.5, rv=0.2); hit(8.78, C, 1.0, 0.9, 24); A(Y.crash(), 8.78, 0.5); [A(Y.horns([n - 12, n], d, 2800, 0.02, 0.1, 0.95), t, 0.7, 0.1, 0.25) for t, n, d in ((9.05, 60, .18), (9.25, 64, .18), (9.45, 67, .35))]
    [A(X.tuba(n, 0.22, 0.8), t, 0.8, -0.1, 0.2) for n, t in ((43, 9.85), (42, 10.1), (41, 10.35), (40, 10.6))]; pad([60, 66, 69], 9.8, 11.0, 0.46, 1900, 0.5, 0.1, 13); ticks(9.9, 11.0, 0.12, 0.35)
    run(11.02, 13.75, 0.098, [(48, 3), (49, 3), (50, 3), (51, 3)], 0.95); [hit(t, [48 + i, 54 + i, 60 + i], 0.42, 0.22, 24) for i, t in enumerate(FLAT[:-1])]; tune(11.05, 0.17, Y.xylo, 0.55, DARK + [(b + 7, n + 1, d) for b, n, d in DARK], 12)
    # ---- 5. and one more: meatballs
    m.at('s5'); hop(0.0, 2.4, 0.36, [(48, [60, 63, 67]), (43, [59, 62, 65])], 0.95, True); tune(0.25, 0.30, Y.reed, 0.45, DARK[:5]); pad([60, 63, 67], 0, 2.5, 0.25, 1000); A(Y.rise(0.95, 160, 3800), 1.95, 0.34, rv=0.2)
    for i, t in grid(2.95, 6.1, 0.30): r, ch = [(48, [60, 64, 67]), (53, [60, 65, 69]), (43, [59, 62, 67]), (48, [60, 64, 67])][(i // 3) % 4]; A(X.tuba(r - 12 if i % 2 == 0 else r - 5, 0.24, 0.85), t, 0.72, -0.1, 0.15); [A(Y.pizz(n, 0.18, 0.75), t + 0.15, 0.42, p, 0.15) for n, p in zip(ch, (-0.4, 0, 0.4))]
    tune(2.95, 0.15, Y.xylo, 0.62, CHANT + [(b + 7, n, d) for b, n, d in CHANT] + [(b + 14, n, d) for b, n, d in CHANT], 12); tune(2.95, 0.15, X.flute, 0.42, CHANT + [(b + 7, n, d) for b, n, d in CHANT], 12); pad(C, 2.9, 6.1, 0.30, 1300)
    hit(6.18, F, 0.7, 0.35, 29); pad([59, 62, 67, 71], 6.6, 8.15, 0.66, 2900, 0.5, 0.04, 13); A(X.slide_down(1400, 420, 1.25), 6.85, 0.22, 0.1, 0.3); A(Y.rise(1.5, 160, 5200), 6.65, 0.40, rv=0.2)
    hit(8.2, C, 0.65, 0.8, 24); pad(C + [67, 72], 8.2, 10.05, 0.70, 2400, 0.05, 0.3); tune(8.45, 0.27, Y.box, 0.7, CHANT[:6], 12, 1.6); [A(X.harp(n, 1.5), 8.25 + 0.07 * i, 0.5, 0.4 * np.sin(1.3 * i), 0.4) for i, n in enumerate((60, 64, 67, 72, 76, 79, 84))]
    pad([48, 54, 60], 10.0, 10.7, 0.45, 1000, 0.5, 0.04, 6); A(Y.braam(1.9, 30), 10.72, 1.0, rv=0.35); hit(10.72, LIE, 0.95, 1.3, 30); A(Y.glass([72, 78, 84, 90], 2.0, 0.05, 0.7, 0.7), 10.74, 0.8, rv=0.5)
    # ---- 6. the truth
    m.at('s6'); A(Y.drone(30, 2.6, 0.3, 0.3), 0, 0.8); pad(LIE, 0, 2.35, 0.55, 1400, 0.3, 0.2, 8); [A(Y.taiko(44, 1.0), t, 0.6, 0, 0.3) for t in (0.35, 1.16, 1.84)]; A(Y.glass([78, 84], 2.2, 0.8, 0.4, 0.5), 0.2, 0.5, rv=0.5)
    run(2.4, 3.95, 0.118, [(45, 3), (47, 3)], 0.6, False); pad([57, 60, 64], 2.35, 4.0, 0.42, 1600, 0.4, 0.1, 9)
    for i, (t, ch, lo) in enumerate(((4.05, AM, 33), (5.0, F, 29), (6.02, G, 31))): A(Y.taiko(46, 1.0), t, 0.7, rv=0.3); pad(ch, t, t + 0.95, 0.52 + 0.06 * i, 1700 + 300 * i, 0.03, 0.3); A(Y.horns([lo + 12, ch[1]], 0.7, 1700, 0.02, 0.3), t, 0.45, rv=0.3); [A(X.harp(n + 12, 1.2), t + 0.05 * k, 0.45, 0.4 * np.sin(k), 0.4) for k, n in enumerate(ch)]
    [A(Y.pizz(n, 0.3, 0.8), t, 0.7, -0.1, 0.2) for n, t in ((55, 6.55), (54, 6.85), (53, 7.12), (52, 7.4))]
    A(Y.rise(0.6, 300, 5200), 7.5, 0.30, rv=0.2); hit(8.06, C, 0.65, 0.8, 24); pad(C + [67], 8.06, 9.15, 0.62, 2300, 0.03, 0.2); [A(X.harp(n, 1.3), 8.08 + 0.05 * i, 0.55, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate((60, 64, 67, 72, 76, 79, 84, 88))]
    pad(LIE, 9.05, 10.7, 0.62, 1500, 0.4, 0.2, 7); A(Y.drone(30, 5.0, 0.4, 0.6), 9.05, 0.9); A(Y.glass([72, 78, 84], 2.2, 0.6, 0.5, 0.5), 9.15, 0.6, rv=0.5); A(Y.taiko(42, 1.3), 10.62, 0.8, rv=0.4); pad([45, 51, 57, 60], 10.65, 14.2, 0.46, 1000, 0.6, 0.5, 5); [A(Y.box(n, 1.9, 0.55), t, 0.7, 0.05, 0.6) for n, t in ((67, 11.75), (63, 12.35), (66, 12.95), (60, 13.5))]
    # ---- 7. seven years old
    m.at('s7'); w = W7; E7 = w['end']
    pad([45, 52, 57, 60], 0.0, w['seven'] + 0.2, 0.42, 1000, 0.5, 0.5); [A(Y.piano(n, 2.4, 0.5), t, 0.75, 0.1, 0.45) for n, t in ((69, 0.3), (72, 1.0), (71, 1.75), (64, 2.4))]
    q = (w['mum'] - w['seven']) / 7.0; pad([48, 55, 60], w['seven'], w['mum'] + 0.2, 0.34, 800, 0.5, 0.4); tune(w['seven'] + 0.05, q, Y.box, 0.78, CHANT, 0, 1.8); [A(Y.piano(n, 2.4, 0.4), w['seven'] + 0.05 + 2 * q * i, 0.5, -0.2, 0.4) for i, n in enumerate((48, 45, 41, 43))]
    q = (w['answer'] - w['mum']) / 4.0; [(pad(ch, w['mum'] + i * q, w['mum'] + (i + 1) * q + 0.1, 0.42, 1100, 0.2, 0.3), A(Y.piano(ch[2] + 12, 2.0, 0.45), w['mum'] + i * q, 0.6, 0.1, 0.4), A(Y.piano(ch[3] + 12, 1.8, 0.4), w['mum'] + (i + 0.5) * q, 0.5, 0.1, 0.4)) for i, ch in enumerate((F, EM, DM, G7))]
    a, b, c = w['answer'], w['name'], w['mek']; pad([55, 59, 62, 65], a, c, 0.55, 1900, (c - a) * 0.7, 0.03, 11); A(Y.rise(c - b, 160, 4200), b, 0.38, rv=0.2); [A(Y.taiko(50, 0.6), t, 0.4 + 0.1 * i, 0, 0.3) for i, t in enumerate((a, b, (b + c) / 2 + 0.05))]
    hit(c, AB, 0.8, E7 - c, 32); A(Y.glass([72, 75, 80, 84], E7 - c + 1.0, 0.05, 0.9, 0.6), c, 0.75, rv=0.55); tune(c + 0.1, 0.17, Y.box, 0.6, CHANT[:5], 12, 2.2)
    # ---- 8. the sky falls
    m.at('s8'); A(Y.braam(1.6, 24), 0.0, 0.9, rv=0.3); run(0.2, 2.15, 0.108, [(48, 3), (44, 4)], 0.8); pad(CM, 0.2, 2.2, 0.55, 2300, 0.3, 0.1, 12)
    pad(AB, 2.18, 4.25, 0.60, 1900, 0.15, 0.3); A(Y.horns([44, 60], 1.0, 1700, 0.05, 0.3), 2.18, 0.45, rv=0.3); A(Y.horns([43, 59], 0.9, 1700, 0.05, 0.3), 3.28, 0.45, rv=0.3); [A(Y.taiko(48, 0.8), t, 0.5, 0, 0.3) for t in (2.18, 2.72, 3.28, 3.8)]
    pad([45, 52, 57], 4.22, 6.2, 0.36, 800, 0.3, 0.4); tune(4.35, 0.33, Y.box, 0.72, DARK[:5], 0, 2.0); [A(X.heart(), t, 0.5) for t in (4.4, 5.3)]
    pad(FM + [68], 6.12, 7.6, 0.55, 1700, 0.2, 0.2); [A(Y.piano(n, 1.6, 0.6), t, 0.7, 0.1, 0.4) for n, t in ((68, 6.2), (67, 6.6), (65, 7.0), (63, 7.3))]
    for i, (t0, t1, ch, lo) in enumerate(((7.55, 8.5, AB, 32), (8.5, 9.4, BB, 34), (9.4, 10.3, CM + [67, 72], 36), (10.3, 11.2, G7 + [71, 74], 31))): pad([n + 12 for n in ch[1:]] + ch, t0, t1, 0.62 + 0.08 * i, 2200 + 350 * i, 0.12, 0.08, 0 if i < 2 else 12); A(Y.choir([n + 12 for n in ch[1:4]], t1 - t0 + 0.1, 'a', 0.15, 0.1), t0, 0.5 + 0.1 * i, rv=0.5); A(Y.horns([lo, lo + 12], t1 - t0, 1600, 0.05, 0.1), t0, 0.5, rv=0.3); A(Y.taiko(44, 1.0), t0, 0.7 + 0.08 * i, rv=0.35)
    A(Y.rise(2.0, 110, 6200), 9.18, 0.52, rv=0.2)
    # ---- 9. the truth, and a cloud
    m.at('s9'); A(Y.taiko(36, 1.8), 0.0, 0.8, rv=0.45); A(Y.glass([67, 72, 79], 3.6, 0.3, 1.0, 0.45), 0.0, 0.6, rv=0.55); pad([45, 52, 57, 60], 0.3, 3.3, 0.40, 900, 0.8, 0.4)
    [A(Y.piano(n, 2.4, 0.5), t, 0.78, 0.1, 0.45) for n, t in ((69, 0.45), (67, 1.05), (64, 1.65), (60, 2.35))]; pad([41, 53, 57, 60], 3.2, 4.95, 0.42, 1000, 0.3, 0.6); [A(Y.piano(n, 2.4, 0.5), t, 0.72, 0.1, 0.45) for n, t in ((69, 3.35), (65, 4.0), (64, 4.6))]
    pad([43, 55, 59, 62], 5.4, 7.15, 0.40, 1200, 0.6, 0.3); tune(5.62, 0.33, Y.box, 0.75, CHANT[:5], 0, 2.0); pad(C, 7.1, 8.4, 0.50, 1500, 0.3, 0.3); [A(X.harp(n, 1.8), 7.2 + 0.09 * i, 0.5, 0.4 * np.sin(1.3 * i), 0.45) for i, n in enumerate((60, 64, 67, 72, 76, 79))]
    for i, (t0, t1, ch) in enumerate(((8.3, 9.25, F), (9.25, 10.22, G))): pad(ch + [ch[1] + 12, ch[3] + 5], t0, t1, 0.62 + 0.12 * i, 2200 + 500 * i, 0.3, 0.1); A(Y.choir([n + 12 for n in ch[1:]], t1 - t0 + 0.1, 'a', 0.3, 0.1), t0, 0.55 + 0.15 * i, rv=0.5); [A(X.harp(n + 12 * (k // 4), 1.4), t0 + 0.11 * k, 0.45, 0.5 * np.sin(1.3 * k), 0.4) for k, n in enumerate(ch + ch)]
    A(Y.rise(1.6, 200, 6400), 8.6, 0.40, rv=0.2); [A(Y.taiko(52, 0.5), 9.4 + 0.2 * i, 0.4 + 0.08 * i, 0, 0.2) for i in range(4)]
    q = 0.40; t9 = 10.22
    for ch, r, a, d in ((C, 36, 0, 2), (AM, 33, 2, 1), (F, 29, 3, 1), (G, 31, 4, 1), (C, 36, 5, 4.4)): t = t9 + a * q; A(Y.strings(ch + [n + 12 for n in ch[1:]], d * q + 0.12, 3600, 0.02, 0.2), t, 0.95, rv=0.3); A(Y.choir([n + 12 for n in ch[1:]], d * q + 0.12, 'a', 0.05, 0.25), t, 0.9, rv=0.45); A(Y.horns([r, r + 12, ch[1]], d * q, 1900, 0.02, 0.1), t, 0.6); A(Y.taiko(44, 1.0), t, 0.9, rv=0.3)
    A(Y.crash(), t9, 0.6, 0.1); A(Y.crash(), 12.22, 0.45, -0.2); tune(t9, q, lambda n, d: Y.strings([n, n + 12], d, 4500, 0.03, 0.08), 0.55, CHANT, 0, 1.0, -0.1); tune(t9, q, lambda n, d: Y.horns([n - 12], d, 3000, 0.02, 0.08, 0.95), 0.75, CHANT); [A(X.harp(n, 1.5), 12.24 + 0.11 * i, 0.5, 0.6 * np.sin(1.3 * i), 0.4) for i, n in enumerate((72, 76, 79, 84, 88, 91, 96, 91, 88, 84))]
    # ---- 10. the photo
    m.at('s10'); pad([48, 55, 60, 64], 0.0, 2.95, 0.36, 900, 0.8, 0.4); tune(0.6, 0.36, Y.box, 0.7, CHANT, 0, 1.9); [A(Y.piano(n, 2.4, 0.4), t, 0.45, -0.2, 0.4) for n, t in ((48, 0.6), (53, 1.7))]
    pad([45, 51, 57, 60], 2.82, 5.5, 0.44, 1000, 0.6, 0.3, 5); A(Y.glass([72, 75, 81], 2.8, 0.8, 0.8, 0.45), 2.85, 0.6, rv=0.55); [A(Y.box(n, 2.0, 0.5), t, 0.65, 0.05, 0.6) for n, t in ((67, 3.57), (63, 4.2), (66, 4.75))]
    A(Y.drone(33, 4.2, 1.2, 0.05), 5.4, 0.8); pad([45, 52, 57, 60], 5.42, 8.75, 0.40, 1100, 0.8, 0.05, 6); ticks(6.1, 8.0, 0.38, 0.30); [A(Y.box(n, 1.8, 0.55), t, 0.65, 0.05, 0.6) for n, t in ((67, 7.24), (64, 7.72), (69, 8.2))]; A(Y.rise(0.65, 140, 3600), 8.14, 0.36, rv=0.2)
    A(Y.braam(1.3, 30), 8.81, 0.85, rv=0.35); hit(8.81, LIE, 0.8, 0.8, 30); pad([48, 54, 60, 63], 9.6, 11.6, 0.55, 1700, 0.8, 0.2, 10); [A(Y.taiko(50, 0.6), t, 0.45, 0, 0.3) for t in (9.65, 10.1, 10.55, 11.0)]; A(Y.glass([78, 84, 90], 2.2, 0.8, 0.6, 0.5), 9.75, 0.6, rv=0.5)
    E10 = TOTAL - SC['s10']; pad([44, 56, 60, 63], 11.5, 12.8, 0.50, 1500, 0.2, 0.3); pad([46, 58, 62, 65], 12.7, E10, 0.52, 1600, 0.2, 0.25); tune(11.55, 0.31, Y.box, 0.8, CHANT[:5], 12, 2.0); A(Y.box(66, 1.0, 0.7), 11.55 + 5 * 0.31 + 0.2, 0.8, 0.05, 0.6); A(Y.taiko(40, 0.9), E10 - 0.55, 0.8, rv=0.35)
    return m.out()


# ================================================================ sound effects
def crackle(dur, seed=1, dense=26, big=0.0):
    """Glass that splits: small sharp ticks that come faster, each with a short ring; `big` adds the deep snap at the start."""
    n = int((dur + 0.4) * SR); y = np.zeros(n, np.float32); r = np.random.default_rng(seed)
    for _ in range(int(dense * dur)):
        d = 0.02 + 0.10 * r.random(); t = np.arange(int(d * SR)) / SR; f = 1500 * 2 ** (2.1 * r.random()); x = (np.sin(2 * np.pi * f * t) * np.exp(-t / (d / 4)) + 0.6 * r.standard_normal(len(t)) * np.exp(-t / 0.0016)).astype(np.float32); S.place(y, x, r.random() ** 0.8 * dur, 0.15 + 0.6 * r.random() ** 2)
    if big: t = np.arange(int(0.5 * SR)) / SR; S.place(y, (big * (np.sin(2 * np.pi * (70 + 260 * np.exp(-t * 40)) * t) * np.exp(-t * 9) + 0.8 * r.standard_normal(len(t)) * np.exp(-t / 0.010))).astype(np.float32), 0.0, 1.0)
    return y / (np.abs(y).max() + 1e-6)


def squash(seed=2, big=1.0):
    """A very big meatball lands: a wet slap, a dull bounce."""
    n = int(0.55 * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 1300) * np.exp(-t * 15); b = np.sin(2 * np.pi * (52 / big + 110 * np.exp(-t * 24)) * t) * np.exp(-t * 10); w = np.sin(2 * np.pi * (300 + 500 * t) * t) * np.exp(-t * 26)
    return (0.45 * x / np.abs(x).max() + 0.8 * b + 0.15 * w).astype(np.float32)


def puff(dur=0.8, seed=3):
    """Something turns into cloud: soft air, no attack."""
    n = int(dur * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.bandpass(r.standard_normal(n).astype(np.float32), 900, 0.6); e = np.minimum(1, t / 0.03) * np.exp(-t * 5 / dur); return (x / np.abs(x).max() * e + 0.35 * np.sin(2 * np.pi * (420 - 260 * t / dur) * t) * e * np.exp(-t * 9)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def feet(ts, g, f=46): [(P(Y.taiko(f, 0.8), t, g, 0, 0.25), P(S.thud(0.4), t, g - 3)) for t in ts]
    panic = lambda t0, t1, g: bed(Y.murmur(3.2, 26, 9), t0, t1, g, 0.2, 0.3)
    # 1: run
    b.at('s1'); feet((0.12, 0.62, 1.12, 1.62, 2.1), -9); steps(np.arange(0.05, 2.2, 0.17), -15); [P(squash(4 + i, 1.0), t, -7, p, 0.2) for i, (t, p) in enumerate(((0.35, -.5), (1.0, .5), (1.75, -.4)))]; P(S.bark(2, 170), 0.15, -9, 0.2, 0.3); P(S.whoosh(0.9, 160, 1700), 0.0, -9); panic(0, 2.3, -16)
    P(crackle(1.3, 1, 40, 1.0), 2.34, -3, 0, 0.3); P(Y.glass_break(1.6, 90, 4), 2.36, -14, 0, 0.4); P(S.impact(1.4, 0.9), 2.34, -6, 0, 0.3); P(S.whoosh(0.5, 2600, 300), 3.6, -13); bed(M, 3.8, 6.1, -27, 0.3, 0.3); P(puff(1.2), 4.8, -20, 0.3, 0.5); P(Y.clunk(1.9, 0.3), 4.3, -25, -0.2)
    # 2: the classroom
    b.at('s2'); bed(M, 0, 9.8, -27); [P(Y.shaker(), t, -20, p) for t, p in ((0.2, -.4), (0.5, .4), (0.85, .1), (1.2, -.3), (1.5, .3))]; P(S.whoosh(0.3, 500, 1500), 2.38, -19, 0.2); P(X.creak(0.35, 300, 3), 4.1, -26, 0.3); steps((5.65, 5.95, 6.25, 6.55), -14, 0.1); P(S.whoosh(0.3, 400, 1600), 6.75, -18); [P(X.heart(1.0, 0.6, 0.8), t, -10) for t in (7.8, 8.4, 9.0)]; P(S.pop(500, 1100), 9.12, -17); P(X.creak(0.3, 210, 5), 9.83, -21); P(S.whoosh(0.3, 400, 1800), 9.85, -17)
    P(S.rumble_rise(1.0), 10.75, -6, 0, 0.2); P(Y.taiko(36, 1.2), 11.02, -5, 0, 0.3); [P(Y.knock(1.5 + 0.2 * i), 11.0 + 0.06 * i, -20, 0.4 * (-1) ** i) for i in range(6)]
    # 3: the roof, the dog
    b.at('s3'); P(X.creak(1.6, 70, 3), 0.1, -5, 0, 0.3); P(X.creak(1.2, 120, 8), 0.7, -10, 0.3, 0.3); P(S.rumble_rise(1.6), 0.15, -8); [P(X.cracks(0.6, 3 + i), t, -11, p) for i, (t, p) in enumerate(((0.3, -.4), (0.9, .4), (1.4, 0)))]; bed(Wi, 0.8, 7.6, -21, 0.8, 0.3); P(S.growl(0.9), 1.5, -9, 0, 0.35); P(Y.roar(1.1, 62, 4), 2.42, -8, 0, 0.35); P(S.whoosh(1.0, 1400, 160), 2.8, -9)
    P(Y.chomp(), 4.12, -5, 0, 0.25); P(X.tear(0.4, 0.6, 5), 4.16, -10); [P(X.flutter(0.4, 16, 2 + i), 4.2 + 0.15 * i, -17, 0.3 * (-1) ** i) for i in range(3)]; P(X.gulp(), 4.5, -12); P(Y.chomp(), 5.12, -9, 0.2); P(S.whoosh(0.9, 200, 1500), 5.15, -9, 0.2); feet((6.5, 7.12), -7); [P(Y.bigtick(i % 2 == 0), t, -11, 0, 0.3) for i, t in grid(6.45, 10.4, 0.5)]
    feet((7.95, 8.6, 9.25, 9.9, 10.4), -5); panic(7.67, 10.5, -16); P(S.bark(2, 165), 8.1, -10, 0.1, 0.35); steps(np.arange(7.7, 9.0, 0.16), -20)
    # 4: the robot
    b.at('s4'); steps(np.arange(0.02, 1.8, 0.16), -12); feet((0.3, 0.95, 1.6), -11); panic(0, 1.9, -19); P(S.pop(700, 1500, 0.1), 2.58, -14, 0.1, 0.3); P(Y.sparkle(0.8, 2000, 16, 3), 2.58, -19, 0, 0.4); P(S.whoosh(0.4, 300, 1700), 4.68, -13)
    P(X.slide_down(1500, 200, 1.5), 7.22, -15, 0, 0.3); P(S.whoosh(1.6, 200, 3200), 7.2, -4, 0, 0.2); P(S.rumble_rise(1.5), 7.26, -7); P(S.impact(2.0, 1.0), 8.78, 0, 0, 0.35); P(Y.clunk(0.5, 1.2), 8.80, -7, 0, 0.3); P(X.cracks(0.8, 7), 8.8, -9); [P(Y.clunk(1.0 + 0.3 * i, 0.4), t, -15, 0.2) for i, t in enumerate((9.05, 9.3, 9.5))]
    P(S.bark(2, 150), 9.75, -5, 0.2, 0.35); [P(Y.clunk(2.2 + 0.3 * (i % 2), 0.12), t, -17, -0.2) for i, t in grid(10.0, 11.0, 0.09)]; P(X.slide_up(400, 1700, 0.5), 10.4, -18, -0.2, 0.3); P(X.honk(0.5, 330), 10.75, -15, -0.2, 0.3)
    for i, t in enumerate(FLAT): P(S.impact(1.0, 0.9), t, -4 if t < 13.7 else -6, 0.35 * (-1) ** i, 0.25); P(X.cracks(0.6, 11 + i), t, -9, 0.35 * (-1) ** i); P(Y.clunk(0.7, 0.6), t, -11)
    panic(11.0, 13.8, -14); feet((11.5, 12.3, 13.1), -12)
    # 5: meatballs
    b.at('s5'); P(S.whoosh(0.4, 300, 1700), 1.5, -15); P(S.rumble_rise(0.9), 1.95, -13); [P(X.slide_down(1700, 500, 0.5), t - 0.5, -21, 0.4 * (-1) ** i, 0.2) for i, t in enumerate(RAIN[:7:2])]; [P(squash(5 + i, 1 + 0.04 * i), t, -4 if i < 7 else -8, 0.45 * np.sin(2.1 * i), 0.22) for i, t in enumerate(RAIN)]; panic(3.0, 6.2, -17); P(Y.roar(0.8, 70, 6), 5.4, -11, 0, 0.3)
    P(Y.chomp(), 6.16, -2, 0, 0.3); P(squash(9), 6.2, -7); P(X.gulp(), 6.55, -13); P(S.whoosh(1.4, 1800, 250), 6.8, -9); P(S.thud(0.4), 8.2, -8); P(X.swish(0.3), 8.12, -12); P(Y.sparkle(0.9, 1900, 20, 5), 8.3, -18, 0, 0.5); P(S.pop(500, 1200), 8.9, -20)
    P(crackle(1.7, 2, 46, 1.0), 10.72, 0, 0, 0.35); P(S.impact(1.8, 1.0), 10.72, -5, 0, 0.35); P(Y.ice(1.4, 5), 10.9, -12, 0.3, 0.3)
    # 6: the truth
    b.at('s6'); bed(Wi, 0, 14.1, -22, 0.3, 0.4); [P(crackle(0.8, 10 + i, 30, 0.6), t, -8, p, 0.3) for i, (t, p) in enumerate(((0.3, -.3), (1.2, .4), (1.84, 0)))]; panic(0, 2.3, -20); P(S.whoosh(0.4, 300, 1600), 2.6, -15)
    for t, g in ((4.05, -4), (6.02, -3)): P(puff(1.2, int(t * 10)), t, g, 0, 0.35); P(S.pop(300, 1300, 0.14), t, g - 5, 0, 0.3); P(Y.sparkle(1.0, 1700, 24, 3), t + 0.05, g - 13, 0, 0.5)
    P(S.bark(1, 260), 5.72, -12, 0.2, 0.3); [P(puff(0.6, 20 + i), 4.98 + 0.05 * (i * 5 % 7), -8, 0.5 * np.sin(2 * i), 0.3) for i in range(7)]; [P(S.pop(340 + 60 * i, 1000 + 60 * i, 0.1), 4.98 + 0.05 * i, -14, 0.4 * np.sin(2 * i)) for i in range(7)]
    [P(S.pop(260 + 60 * i, 900 + 80 * i, 0.12), 8.06 + 0.05 * i, -9, 0.4 * (-1) ** i, 0.3) for i in range(7)]; P(puff(1.1, 9), 8.06, -7); P(Y.cheer(1.2), 8.25, -19, 0, 0.3); [P(crackle(1.2, 20 + i, 34, 0.5), t, -6, p, 0.35) for i, (t, p) in enumerate(((9.2, .2), (10.3, -.3), (11.5, .3), (12.8, 0)))]; [P(X.heart(1.0, 0.7, 0.9), t, -7) for t in (11.0, 11.9, 12.7, 13.4)]
    # 7: at seven
    b.at('s7'); w = W7; bed(Wi, 0, w['seven'], -24, 0.3, 0.4); P(X.rustle(0.4, 4), 0.55, -16, 0.2); P(X.rustle(0.4, 6), 1.5, -17, 0.2); P(crackle(0.8, 31, 16), 1.9, -17, 0, 0.5); P(S.whoosh(0.7, 2200, 300), w['seven'] - 0.35, -14); bed(M, w['seven'], w['mum'], -25, 0.2, 0.2); [P(Y.clunk(2.4, 0.2), w['seven'] + d, -26, p) for d, p in ((0.5, -.3), (1.2, .4), (1.9, -.1))]
    [P(X.cricket(1.6, 1 + i), w['mum'] + 0.2 + 1.8 * i, -30, 0.5) for i in range(3)]; P(Y.clunk(2.8, 0.2), w['mum'] + 0.5, -25, 0.2); [P(X.heart(1.0, 0.7, 0.9), t, -10) for t in (w['afraid'] + 0.2, w['afraid'] + 1.0, w['answer'] - 0.1, w['name'] + 0.1)]; P(puff(1.4, 5), w['mek'] - 0.3, -6, 0.2, 0.45); P(S.pop(300, 1200, 0.14), w['mek'], -9, 0.2, 0.3); P(Y.sparkle(1.4, 1800, 30, 7), w['mek'], -15, 0.2, 0.5)
    # 8: the sky falls
    b.at('s8'); r = np.random.default_rng(21); bed(Wi, 0, 11.3, -18, 0.2, 0.2); P(S.rumble_rise(1.6), 0.1, -9); panic(0, 4.2, -17); steps(np.arange(0.1, 2.0, 0.17), -21)
    for i in range(40): t = -1 + i * 0.27 + r.random() * 0.2; quiet = 4.3 < t < 7.4; t > -0.02 and (P(Y.glass_break(0.9, 34, 30 + i), t, -15 - (7 if quiet else 0) - 3 * r.random(), 0.7 * np.sin(2.3 * i), 0.3), P(S.thud(0.3), t, -15 - (7 if quiet else 0), 0.7 * np.sin(2.3 * i)))
    P(crackle(1.0, 41, 40, 0.9), 0.3, -4, 0, 0.35); P(crackle(0.9, 42, 30, 0.6), 2.2, -10, 0, 0.35); steps((7.62, 7.8, 7.98), -13); P(X.swish(0.35), 8.05, -13); P(X.swish(0.35), 8.55, -14); P(crackle(0.8, 43, 40, 1.0), 8.35, -3, -0.2, 0.35); P(S.whoosh(2.4, 100, 2200), 8.7, -1, 0, 0.2); P(S.rumble_rise(2.0), 9.15, -5)
    # 9: the friend
    b.at('s9'); P(Y.ice(1.2, 9), 0.0, -9, 0, 0.5); P(Y.suck(0.6, False), 0.0, -9); P(X.rustle(0.5, 3), 0.45, -14); bed(Wi, 0.2, 9.0, -27); [P(X.heart(1.0, 0.75, 0.9), t, -9) for t in (1.2, 2.2, 3.2, 4.2, 5.2)]; [P(X.plop(0.4, 3 + i), t, -26, 0.1, 0.5) for i, t in enumerate((2.6, 4.2, 5.1))]
    [P(puff(1.1, 40 + i), t, -11 + 1.5 * i, 0.2 * (-1) ** i, 0.4) for i, t in enumerate((8.45, 8.9, 9.4, 9.8))]; P(Y.sparkle(2.0, 1500, 50, 4), 8.5, -16, 0, 0.5); P(S.whoosh(1.4, 200, 2400), 10.2, -7, 0, 0.3); P(Y.sparkle(2.4, 1900, 70, 8), 10.3, -14, 0, 0.5); P(crackle(1.1, 51, 40)[::-1].copy(), 10.95, -9, 0, 0.4); P(S.impact(1.6, 0.9), 12.22, -6, 0, 0.35); P(Y.sparkle(1.8, 2200, 60, 2), 12.25, -14, 0, 0.5); [P(X.bird(k, 2 + k % 3), t, -24, p, 0.4) for t, p, k in ((12.8, -.5, 1), (13.3, .5, 2))]
    # 10: the photo
    b.at('s10'); [P(X.cricket(1.6, 3 + i), 0.2 + 2.3 * i, -28, 0.5 * (-1) ** i) for i in range(6)]; P(X.rustle(0.5, 5), 0.75, -16, -0.3); P(X.rustle(0.4, 8), 1.4, -17, -0.2); P(X.swish(0.3), 1.55, -20); P(X.swish(0.4, 500, 1500), 5.42, -12); P(X.flutter(0.4, 12, 4), 5.45, -16); [P(X.heart(1.0, 0.75, 0.9), t, -8) for t in (6.4, 7.4, 8.3)]; P(X.swish(0.3), 8.62, -13); P(S.impact(1.4, 0.9), 8.81, -7, 0, 0.3)
    [P(puff(0.5, 60 + i), 9.75 + 0.2 * i, -15, -0.3, 0.4) for i in range(9)]; P(Y.sparkle(1.6, 1700, 26, 9), 9.8, -20, -0.2, 0.5); bed(Wi, 11.4, TOTAL - SC['s10'], -25, 0.4, 0.2); P(crackle(0.8, 61, 14), 12.6, -17, 0.2, 0.6)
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
