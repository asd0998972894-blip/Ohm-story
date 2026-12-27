"""The substitute, number 99: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-27_giant_football/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/giant_football/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock), and mirror the scene files s1.js ... s10.js; change them together.
New music for this episode: a stadium march in E minor (E B E F# G A B).  On tiptoe it is the boy who pretends, turned upside down on a music box
it is grandpa's whale, and with the whole orchestra it is the goal.  The owl has two low notes of its own (E, F).
Helpers (Bus, narration, under ...) come from earlier episodes; no tune of those episodes is used.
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
ENG = ROOT / 'engine/episodes/giant_football'
SC, CUES, TOTAL = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION]))"]))
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
MARCH = [(0, 64, 1.5), (1.5, 59, .5), (2, 64, 1), (3, 66, 1), (4, 67, 1.5), (5.5, 69, .5), (6, 71, 2)]
REPLY = [(8, 74, 1.5), (9.5, 72, .5), (10, 71, 1), (11, 67, 1), (12, 69, 1.5), (13.5, 66, .5), (14, 64, 2)]
WHALE = [(0, 71, 1.5), (1.5, 74, .5), (2, 71, 1), (3, 69, 1), (4, 67, 1.5), (5.5, 66, .5), (6, 64, 2)]
CLAPS = (0, 1, 2, 2.5, 3)                                                                           # what a stand claps: one, two, one-two-three


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn, Cl = S.kick(), S.hat(), S.snare(), S.clap()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, t1 - t0 + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=MARCH, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=28): A(Y.horns([low + 12] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low, dur, 0.02, 0.4), t, 0.6 * g)
    def tip(t0, t1, q, bars, g=1.0, shaker=True):                                                   # on tiptoe: bass, chord, bass, chord
        for i, t in grid(t0, t1, q / 2):
            r, ch = bars[(i // 8) % len(bars)]; s = i % 8
            if s % 4 == 0: A(Y.pizz(r if s == 0 else r + 7, 0.45, 0.95), t, 0.85 * g, -0.1, 0.15)
            elif s % 2 == 0: [A(Y.pizz(n, 0.22, 0.6), t, 0.32 * g, p, 0.2) for n, p in zip(ch, (-0.45, 0, 0.45))]
            elif shaker: A(Y.shaker(), t, 0.20 * g, 0.35)
    def game(t0, t1, q, bars, g=1.0, clap=True, drums=True):                                        # the match: marching bass, driving eighths, the stand claps along
        for i, t in grid(t0, t1, q / 2):
            s = i % 8; r, third = bars[(i // 8) % len(bars)]; p = (0, 0, 12, 0, 7, 0, 12, third + 12)[s]
            A(Y.spicc(r + p, 0.12, 0.95 if s % 2 == 0 else 0.55, 3000), t, 0.8 * g, -0.3 if i % 2 else 0.3, 0.12); A(Y.spicc(r + p + 12, 0.10, 0.6, 3400), t + q / 4, 0.42 * g, 0.4, 0.12)
            if s % 2 == 0: A(S.bass(r - 12, q * 0.8, 620), t, 0.52 * g, 0, 0.03)
            if drums and s in (0, 4): A(K, t, 0.8 * g, rv=0.03)
            if drums and s in (2, 6): A(Sn, t, 0.40 * g, 0.05, 0.2)
            if drums: A(Ht, t + q / 4, 0.17 * g, 0.4)
            if clap and s / 2 in CLAPS: A(Cl, t, 0.42 * g, -0.2 + 0.4 * (i % 3 / 2), 0.4)
    def owl(t, g=1.0, dur=1.8): A(Y.braam(dur * 0.7, 28), t, 0.7 * g, rv=0.35); A(Y.horns([28, 40], dur * 0.5, 1100, 0.04, 0.3), t, 0.7 * g, rv=0.35); A(Y.horns([29, 41], dur * 0.6, 1100, 0.04, 0.5), t + dur * 0.45, 0.75 * g, rv=0.35); A(Y.glass([76, 77, 83], dur + 0.6, 0.2, 0.7, 0.45), t, 0.5 * g, rv=0.55)
    def ticks(t0, t1, step, g=0.5): [A(Y.pizz(71 if i % 2 else 76, 0.12, 0.6), t, g, 0.25 * (-1) ** i, 0.15) for i, t in grid(t0, t1, step)]
    def arp(ch, t, g=0.5, step=0.06, inst=X.harp, dur=1.5): [A(inst(n, dur), t + step * i, g, 0.5 * np.sin(1.3 * i), 0.42) for i, n in enumerate(ch)]
    EM, G, C, D, AM, B7, F = [52, 55, 59, 64], [55, 59, 62, 67], [48, 55, 60, 64], [50, 57, 62, 66], [45, 52, 57, 60], [47, 54, 57, 63], [53, 57, 60, 65]
    EMJ, OWL = [52, 56, 59, 64], [40, 52, 53, 59]
    brass = lambda n, d: Y.horns([n - 12, n], d, 2700, 0.02, 0.08, 0.95); low = lambda n, d: Y.horns([n - 12], d, 2300, 0.03, 0.1, 0.9)
    BAR = [(40, 3), (43, 4), (36, 4), (38, 4)]
    # ---- 1. hook: they laugh, and something in his shadow opens its eyes
    m.at('s1'); tip(0.05, 2.1, 0.34, [(40, [59, 64, 67]), (41, [60, 65, 69])], 0.95); tune(0.05, 0.17, Y.reed, 0.5, MARCH); pad(EM, 0, 2.2, 0.26, 1000)
    A(Y.rise(1.2, 90, 3000), 2.25, 0.34, rv=0.2); pad(OWL, 2.2, 4.5, 0.62, 1100, 0.6, 0.3, 7); A(Y.drone(28, 5.2, 0.6, 0.6), 2.2, 0.95); owl(3.5, 1.0, 1.7); [A(X.heart(), t, 0.5) for t in (2.5, 3.2)]
    pad([52, 59, 65, 71], 4.42, 7.6, 0.55, 1700, 0.5, 0.5, 9); [A(Y.taiko(44, 1.1), t, 0.75, 0, 0.35) for t in (4.45, 5.4, 6.12)]; A(Y.choir([64, 65, 71], 2.6, 'a', 0.8, 0.5), 4.6, 0.45, rv=0.5); ticks(6.15, 7.4, 0.17, 0.36)
    # ---- 2. into a world where football has giants
    m.at('s2'); A(Y.rise(0.95, 2600, 260), 0.02, 0.32, rv=0.2); arp((88, 84, 79, 76, 72, 67, 64, 59), 0.05, 0.42, 0.11); hit(1.02, EM, 0.75, 0.5, 28)
    game(1.5, 3.42, 0.32, BAR, 0.72); tune(1.5, 0.24, brass, 0.62, MARCH); pad(G, 1.5, 3.4, 0.42, 2200, 0.2, 0.2); A(Y.taiko(40, 1.2), 1.5, 0.8, rv=0.35)
    tip(3.45, 7.8, 0.40, [(43, [59, 62, 67]), (36, [60, 64, 67]), (45, [60, 64, 69]), (38, [57, 62, 66])], 0.85); tune(3.5, 0.40, X.flute, 0.55, MARCH, 12, 0.9); tune(3.5, 0.40, Y.box, 0.42, MARCH, 12, 1.6); pad(G, 3.4, 5.4, 0.32, 1200); pad(C, 5.4, 6.7, 0.34, 1200, 0.3, 0.2); pad(D, 6.6, 7.9, 0.36, 1300, 0.3, 0.2); arp((55, 59, 62, 67, 71, 74), 6.9, 0.5)
    pad(AM, 7.85, 9.2, 0.40, 1100, 0.4, 0.2); pad(B7, 9.1, 10.5, 0.46, 1300, 0.4, 0.15, 8); [A(Y.piano(n, 2.0, 0.55), t, 0.72, 0.1, 0.4) for n, t in ((69, 7.95), (67, 8.6), (66, 9.25), (63, 9.85))]
    A(Y.braam(1.3, 28), 10.46, 0.65, rv=0.3); pad([52, 58, 64], 10.44, 13.7, 0.52, 1300, 0.3, 0.4, 7); hit(11.15, [52, 58, 64], 0.8, 0.9, 28); [A(Y.taiko(48, 0.8), t, 0.55, 0, 0.3) for t in (12.0, 12.55, 13.1)]
    # ---- 3. the best goalkeeper: quick passes, the rhino, the whale
    m.at('s3'); game(0.0, 3.8, 0.29, BAR, 0.85); tune(0.0, 0.235, brass, 0.6, MARCH + REPLY[:4]); pad(EM, 0, 1.9, 0.36, 2000, 0.05, 0.2); pad(C, 1.9, 3.8, 0.38, 2000, 0.05, 0.2)
    A(Y.drone(28, 1.8, 0.3, 0.1), 3.6, 0.9); pad([40, 52, 58, 64], 3.8, 5.3, 0.62, 1900, 0.7, 0.05, 12); [A(Y.taiko(40, 1.0), t, 0.75 + 0.08 * i, rv=0.35) for i, t in enumerate((3.85, 4.35, 4.75, 5.02))]; A(Y.horns([28, 34, 40], 1.4, 1500, 0.5, 0.1), 3.9, 0.7, rv=0.3); A(Y.rise(1.2, 100, 4400), 4.1, 0.40, rv=0.2)
    hit(5.33, EM, 1.0, 0.6, 28); game(5.45, 6.1, 0.24, BAR[:1], 0.8, False)
    pad([55, 62, 66, 71, 74], 6.1, 8.4, 0.70, 3000, 0.25, 0.4); A(Y.choir([67, 71, 74], 2.0, 'a', 0.25, 0.5), 6.15, 0.75, rv=0.5); arp((55, 59, 62, 67, 71, 74, 79, 83, 86, 91), 6.15, 0.6, 0.065); hit(6.92, G, 0.75, 0.9, 31); tune(7.3, 0.16, Y.box, 0.6, WHALE, 12, 2.4)
    game(8.36, 10.55, 0.30, [(43, 4), (38, 4)], 0.62); tune(8.4, 0.25, lambda n, d: Y.horns([n], d, 2700, 0.02, 0.08, 0.9), 0.55, [(b, n + 3, d) for b, n, d in MARCH]); pad(G, 8.36, 10.6, 0.34, 1900)
    # ---- 4. the worst substitute ever seen
    m.at('s4'); tip(0.0, 4.5, 0.36, [(40, [59, 64, 67]), (45, [60, 64, 69]), (47, [57, 63, 66])], 0.95); tune(0.1, 0.36, Y.reed, 0.48, MARCH); [A(X.tuba(n, 0.3, 0.9), t, 0.62, -0.1, 0.2) for n, t in ((40, 3.1), (39, 3.46), (40, 3.82), (43, 4.18))]; pad(EM, 0, 4.5, 0.20, 900)
    A(X.slide_down(1300, 260, 0.5), 4.58, 0.24, 0.1, 0.3); A(X.tuba(28, 0.6, 1.0), 5.12, 0.95, 0, 0.2); [A(X.tuba(n, 0.26, 0.85), t, 0.6, -0.1, 0.2) for n, t in ((40, 5.75), (39, 6.05), (38, 6.35))]; A(X.slide_up(300, 1300, 0.35), 6.72, 0.24, 0.1, 0.3); A(X.tuba(28, 0.6, 1.0), 7.18, 0.95, 0, 0.2)
    tune(7.45, 0.17, Y.xylo, 0.55, MARCH + [(b + 8, n - 1, d) for b, n, d in MARCH[:3]], 12); tip(7.45, 9.0, 0.30, [(40, [59, 64, 67])], 0.85)
    pad([52, 59, 65], 9.0, 9.95, 0.50, 1300, 0.3, 0.1, 8); A(Y.glass([76, 83], 1.4, 0.1, 0.6, 0.5), 9.05, 0.6, rv=0.5); ticks(9.95, 12.95, 0.15, 0.34); game(9.95, 13.0, 0.30, [(40, 3), (43, 4), (36, 4)], 0.55, False, False); tune(9.95, 0.19, Y.pizz, 0.8, MARCH + REPLY, 12); pad(EM, 9.95, 11.4, 0.34, 1500); pad(C, 11.4, 13.95, 0.38, 1700); A(Y.rise(0.6, 300, 4200), 13.4, 0.28, rv=0.2)
    A(Y.glass([71, 76, 83], 1.4, 0.01, 0.7, 0.6), 13.98, 0.6, rv=0.5); hit(13.98, EM, 0.55, 0.6, 28); pad(EM, 14.0, 15.1, 0.30, 1300, 0.1, 0.4)
    # ---- 5. why he pretends
    m.at('s5'); pad(AM, 0, 2.2, 0.36, 1000, 0.5, 0.3); pad(B7, 2.1, 4.35, 0.42, 1100, 0.4, 0.15, 6); [A(Y.piano(n, 2.2, 0.5), t, 0.7, 0.1, 0.45) for n, t in ((64, 0.2), (67, 0.9), (66, 1.7), (63, 2.6), (59, 3.4))]
    A(Y.drone(28, 3.5, 0.4, 0.3), 4.3, 0.95); pad(OWL, 4.3, 7.6, 0.55, 1200, 0.6, 0.2, 7); A(Y.choir([64, 65], 2.8, 'a', 0.9, 0.3), 4.6, 0.42, rv=0.5); arp((91, 88, 84, 79, 77, 72, 67, 65, 60, 53), 5.25, 0.40, 0.12); owl(6.75, 0.85, 1.0); [A(X.heart(), t, 0.6) for t in (4.6, 5.4, 6.2)]
    pad(G, 7.6, 8.8, 0.40, 1300, 0.3, 0.3); q = 0.40; tune(8.0, q, Y.box, 0.82, WHALE, 12, 1.9); pad(C, 8.75, 10.0, 0.36, 1100, 0.4, 0.3); pad(D, 9.95, 11.0, 0.36, 1100, 0.3, 0.3); pad(EM, 10.95, 12.2, 0.42, 1100, 0.3, 0.4); [A(Y.piano(n, 2.4, 0.42), t, 0.55, -0.2, 0.42) for n, t in ((43, 7.65), (48, 8.8), (50, 10.0), (40, 11.0))]
    # ---- 6. the last minute
    m.at('s6'); hit(0, EM, 0.8, 0.6, 28); game(0.05, 3.4, 0.28, [(40, 3), (41, 4), (38, 3)], 0.9, False); pad([52, 58, 64, 67], 0.1, 1.6, 0.52, 2200, 0.8, 0.05, 12); hit(1.66, [40, 52, 58, 64], 0.9, 0.5, 28); tune(1.7, 0.22, brass, 0.55, MARCH[:5]); hit(2.86, G, 0.7, 0.4, 31)
    pad(AM, 3.38, 4.75, 0.50, 1100, 0.15, 0.3); [A(Y.piano(n, 2.0, 0.6), t, 0.75, 0.1, 0.45) for n, t in ((64, 3.45), (60, 3.9), (57, 4.35))]
    A(Y.drone(28, 1.2, 0.4, 0.05), 4.72, 0.9); pad([52, 59, 64], 4.72, 5.9, 0.44, 1500, 0.8, 0.05, 10); hit(5.2, EM, 0.6, 0.35, 28); A(Y.rise(0.7, 160, 4200), 5.2, 0.38, rv=0.2)
    game(5.92, 10.34, 0.27, BAR, 1.0); tune(5.92, 0.27, brass, 0.85, MARCH + REPLY[:6]); pad(EM, 5.92, 7.0, 0.5, 2400, 0.03, 0.1); pad(G, 7.0, 8.1, 0.5, 2400, 0.05, 0.1); pad(C, 8.1, 9.2, 0.5, 2500, 0.05, 0.1); pad(D, 9.2, 10.36, 0.55, 2700, 0.05, 0.08); [A(Y.crash(), t, 0.32, p) for t, p in ((5.92, -.2), (8.1, .3))]; [hit(t, c, 0.45, 0.2, 28) for t, c in ((7.42, G), (8.46, C), (9.78, D))]
    pad([64, 71], 10.36, 12.6, 0.36, 2200, 0.1, 0.5); [A(X.heart(), t, 0.75) for t in (10.5, 11.2, 11.9)]; A(Y.drone(28, 2.1, 0.3, 0.2), 10.36, 0.7)
    # ---- 7. the shot, the block, the whisper
    m.at('s7'); pad([52, 59, 64, 71], 0, 1.0, 0.55, 2400, 0.5, 0.03, 12); A(Y.rise(0.95, 160, 5200), 0.04, 0.45, rv=0.2); hit(1.0, EM, 1.0, 0.5, 28); game(1.08, 2.7, 0.24, [(40, 3), (43, 4)], 0.9, False); tune(1.05, 0.2, brass, 0.75, MARCH[:6]); pad([52, 58, 64, 67], 1.85, 2.72, 0.6, 2400, 0.4, 0.03, 12)
    A(Y.braam(1.6, 28), 2.72, 0.95, rv=0.35); hit(2.72, [40, 52, 58, 64], 1.0, 0.7, 28); arp((64, 67, 71, 76, 79, 83, 88, 91), 3.25, 0.42, 0.09); pad([64, 71, 76], 3.3, 4.4, 0.40, 2200, 0.2, 0.2); ticks(4.4, 5.95, 0.19, 0.5); pad(B7, 4.35, 5.95, 0.50, 1700, 0.5, 0.05, 11); [A(Y.taiko(50, 0.6), t, 0.5, 0, 0.3) for t in (4.5, 5.25)]
    A(Y.drone(28, 3.2, 0.3, 0.5), 5.95, 0.85); pad([52, 58, 64], 5.95, 7.4, 0.48, 1100, 0.3, 0.3, 6); pad(AM, 7.3, 9.15, 0.44, 1000, 0.4, 0.3); pad(EM, 9.1, 10.3, 0.42, 1000, 0.3, 0.2); pad(B7, 10.25, 12.0, 0.50, 1300, 0.3, 0.3, 7); [A(Y.box(n, 2.0, 0.55), t, 0.72, 0.1, 0.55) for n, t in ((76, 7.4), (71, 8.05), (72, 8.7), (71, 9.4), (67, 10.1), (66, 10.8))]; A(Y.braam(0.9, 29), 10.98, 0.6, rv=0.35)
    # ---- 8. time stands still
    m.at('s8'); pad([52, 59, 66], 0, 1.95, 0.42, 1000, 0.5, 0.3); [A(Y.piano(n, 2.4, 0.5), t, 0.72, 0.1, 0.45) for n, t in ((71, 0.35), (67, 1.15), (66, 2.0), (64, 2.8))]; pad(C, 1.9, 3.4, 0.40, 1000, 0.4, 0.3); [A(Y.bigtick(i % 2 == 0), t, 0.10, 0, 0.4) for i, t in grid(0.2, 3.3, 1.0)]
    pad(G, 3.35, 5.35, 0.42, 1200, 0.5, 0.3); tune(3.45, 0.30, Y.box, 0.72, WHALE[:6], 12, 2.0); pad(AM + [64], 5.3, 7.3, 0.52, 1300, 0.4, 0.2); tune(5.4, 0.27, lambda n, d: Y.strings([n], d, 2600, 0.08, 0.15), 0.85, WHALE); [A(Y.piano(n, 2.4, 0.5), t, 0.6, -0.2, 0.42) for n, t in ((45, 5.35), (47, 6.35))]
    pad([48, 55, 60, 64, 67], 7.25, 8.65, 0.62, 1900, 0.6, 0.1); pad([50, 57, 62, 66, 69], 8.6, 9.6, 0.78, 2500, 0.1, 0.3); A(Y.choir([69, 74, 78], 1.0, 'a', 0.15, 0.4), 8.65, 0.6, rv=0.5); A(Y.taiko(42, 1.4), 8.72, 0.8, rv=0.4)
    A(Y.drone(28, 4.6, 0.8, 0.4), 9.5, 0.85); pad([52, 59, 64], 9.5, 11.7, 0.40, 1000, 0.6, 0.4, 5); [A(Y.box(n, 2.2, 0.5), t, 0.62, 0.1, 0.6) for n, t in ((64, 9.75), (59, 10.35), (64, 10.95), (66, 11.55))]; [A(X.heart(), t, 0.85) for t in (11.7, 12.4, 13.1)]; pad([64, 71], 11.6, 13.75, 0.26, 1800, 0.4, 0.05)
    owl(13.86, 1.15, 1.7); A(Y.rise(1.5, 60, 3600), 14.05, 0.48, rv=0.2); pad(OWL + [65], 14.0, 15.6, 0.66, 2100, 1.2, 0.05, 12)
    # ---- 9. the owl
    m.at('s9'); hit(0.02, [40, 52, 53, 59], 1.0, 1.2, 28); owl(0.8, 1.0, 1.9)
    for i, (t0, t1, ch, lo) in enumerate(((0.2, 1.45, EM, 28), (1.45, 2.7, F, 29), (2.7, 4.0, [52, 59, 64, 67, 71], 28))): pad(ch + [n + 12 for n in ch[1:3]], t0, t1, 0.72, 2200 + 400 * i, 0.15, 0.1, 0 if i == 2 else 10); A(Y.choir([n + 12 for n in ch[1:4]], t1 - t0 + 0.1, 'a', 0.15, 0.1), t0, 0.72, rv=0.5); A(Y.horns([lo, lo + 12], t1 - t0, 1600, 0.04, 0.1), t0, 0.62, rv=0.3); [A(Y.taiko(42, 1.0), t0 + d, 0.8 - 0.25 * (d > 0), rv=0.35) for d in (0, 0.62)]
    A(Y.rise(1.0, 120, 5600), 4.0, 0.44, rv=0.2); pad([52, 58, 64, 67], 4.0, 5.0, 0.62, 2400, 0.5, 0.03, 13); hit(4.98, C, 0.95, 0.6, 36); pad([48, 55, 60, 64, 71], 4.98, 5.75, 0.6, 2900, 0.03, 0.2); arp((96, 91, 88, 84, 79, 76, 72, 67), 5.02, 0.45, 0.07)
    pad([55, 59, 62, 67, 71], 5.72, 7.1, 0.58, 2300, 0.2, 0.2); tune(5.72, 0.17, Y.box, 0.75, WHALE, 12, 2.4); arp((67, 71, 74, 79, 83, 86, 91, 95), 5.75, 0.45, 0.12)
    A(Y.rise(1.8, 140, 6600), 7.1, 0.55, rv=0.2); game(7.12, 8.32, 0.24, [(40, 3)], 0.8, False); pad([52, 59, 64, 67], 7.1, 8.4, 0.62, 2600, 0.4, 0.03, 12); [A(brass(n, 0.26), t, 0.75, 0.1, 0.3) for n, t in ((64, 7.15), (59, 7.42), (64, 7.68), (66, 7.94), (67, 8.2), (69, 8.5))]; pad([59, 63, 66, 71, 75], 8.36, 8.92, 0.55, 3200, 0.2, 0.02)
    hit(8.92, EM, 1.15, 1.2, 28); A(Y.crash(), 8.92, 0.55, 0.1); tune(8.95, 0.21, brass, 0.8, MARCH[4:]) ; pad([52, 59, 64, 71, 76], 8.95, 10.27, 0.62, 3200, 0.05, 0.03, 13); [A(Y.taiko(52, 0.5), 9.35 + 0.115 * i, 0.35 + 0.05 * i, 0, 0.2) for i in range(8)]
    hit(10.27, EMJ, 1.1, 1.1, 28); A(Y.crash(), 10.27, 0.6, -0.1); pad([64, 68, 71], 10.6, 11.6, 0.36, 2000, 0.1, 0.1)
    q = 0.215; t9 = 11.58; game(t9, 14.0, 0.27, [(40, 4), (45, 4), (47, 4)], 0.9)
    for ch, r, a, d in ((EMJ, 40, 0, 4), ([57, 61, 64, 69], 33, 4, 4), ([59, 63, 66, 71], 35, 8, 3.4)): t = t9 + a * q; A(Y.strings(ch + [n + 12 for n in ch[1:]], d * q + 0.12, 3600, 0.02, 0.2), t, 0.9, rv=0.3); A(Y.choir([n + 12 for n in ch[1:]], d * q + 0.12, 'a', 0.05, 0.25), t, 0.85, rv=0.45); A(Y.horns([r, r + 12], d * q, 1900, 0.02, 0.1), t, 0.6); A(Y.taiko(44, 1.0), t, 0.85, rv=0.3)
    A(Y.crash(), t9, 0.5, 0.2); tune(t9, q, brass, 0.9, [(b, n + (1 if n % 12 == 7 else 0), d) for b, n, d in MARCH + REPLY[:2]])
    # ---- 10. free, except one
    m.at('s10'); pad(AM, 0, 2.2, 0.42, 1100, 0.4, 0.3); pad(EM, 2.1, 4.5, 0.42, 1200, 0.4, 0.3); [A(Y.piano(n, 2.4, 0.5), t, 0.7, 0.1, 0.45) for n, t in ((64, 0.25), (67, 0.95), (69, 1.6), (71, 2.3), (67, 3.0), (66, 3.7))]
    A(Y.drone(28, 4.2, 0.8, 0.3), 4.45, 0.85); pad([52, 58, 64], 4.45, 6.95, 0.46, 1200, 0.6, 0.2, 6); [A(Y.box(n, 1.8, 0.5), t, 0.6, 0.1, 0.55) for n, t in ((64, 4.7), (58, 5.3), (64, 5.9), (65, 6.4))]; A(Y.braam(1.2, 28), 6.95, 0.7, rv=0.35); pad([52, 58, 64, 67], 6.95, 8.65, 0.56, 1800, 0.2, 0.15, 11); [A(Y.taiko(46, 0.8), t, 0.55, 0, 0.3) for t in (6.97, 7.55, 8.1)]
    game(8.66, 10.1, 0.30, [(43, 4)], 0.6); pad([55, 59, 62, 67, 71], 8.62, 10.15, 0.66, 2600, 0.05, 0.1); A(Y.choir([67, 71, 74], 1.4, 'a', 0.1, 0.2), 8.62, 0.6, rv=0.45); tune(8.66, 0.17, brass, 0.6, [(b, n + 3, d) for b, n, d in MARCH]); arp((67, 71, 74, 79, 83, 86), 8.7, 0.4)
    A(Y.drone(28, 5.0, 0.3, 0.4), 10.15, 1.0); pad(OWL, 10.2, 12.9, 0.52, 1200, 0.3, 0.3, 6); owl(11.1, 0.9, 1.7); [A(X.heart(), t, 0.7) for t in (10.4, 11.1, 11.8, 12.5)]
    pad([52, 59, 65], 12.85, 15.3, 0.46, 1100, 0.6, 0.05, 5); [A(Y.box(n, 2.0, 0.5), t, 0.62, 0.05, 0.6) for n, t in ((64, 12.95), (59, 13.55), (64, 14.15), (65, 14.75))]; hit(15.36, [40, 52, 53, 59], 0.85, 0.9, 28); A(Y.glass([76, 77, 83, 88], 2.2, 0.03, 0.8, 0.6), 15.36, 0.7, rv=0.55)
    E10 = TOTAL - SC['s10']; tip(16.36, E10 - 0.5, 0.34, [(40, [59, 64, 67]), (41, [60, 65, 69])], 0.95); tune(16.4, 0.23, Y.box, 0.75, MARCH + REPLY[:3], 12, 1.7); pad([52, 59, 65], 16.3, E10, 0.44, 1300, 0.4, 0.25, 6); A(Y.taiko(42, 1.0), E10 - 0.95, 0.75, rv=0.35); A(Y.horns([28, 40], 0.4, 1100, 0.03, 0.2), E10 - 0.95, 0.6, rv=0.35); A(Y.horns([29, 41], 0.5, 1100, 0.03, 0.2), E10 - 0.55, 0.6, rv=0.35)
    return m.out()


# ================================================================ sound effects
def boot(p=1.0, seed=1):
    """A boot meets a ball: a leather slap over a round thump."""
    n = int(0.32 * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); b = np.sin(2 * np.pi * (74 * t + 9.0 * (1 - np.exp(-t * 34)))) * np.exp(-t * 17); s = S.bandpass(r.standard_normal(n).astype(np.float32), 1500, 0.7) * np.exp(-t * 95); return (0.9 * p * b + 0.55 * s / (np.abs(s).max() + 1e-6)).astype(np.float32)


def pea(dur=0.8, seed=3):
    """A referee's whistle: a bright tone that the pea chops up."""
    n = int(dur * SR); t = np.arange(n) / SR; am = 0.62 + 0.38 * np.sin(2 * np.pi * 38 * t + 0.8 * np.sin(2 * np.pi * 5 * t)); f = 2620 + 45 * np.sin(2 * np.pi * 38 * t); ph = 2 * np.pi * np.cumsum(f) / SR; r = np.random.default_rng(seed); x = np.sin(ph) + 0.34 * np.sin(2.0 * ph) + 0.10 * S.bandpass(r.standard_normal(n).astype(np.float32), 3000, 1.5); return (x * am * env(n, 0.012, 0.05)).astype(np.float32) * 0.6


def song(dur=2.0, f0=190, f1=430, seed=0):
    """The glass whale sings: a long glide with a ring of glass above it."""
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur; f = f0 + (f1 - f0) * np.sin(np.pi * u ** 0.8) + 7 * np.sin(2 * np.pi * 5.2 * t); ph = 2 * np.pi * np.cumsum(f) / SR; return ((np.sin(ph) + 0.35 * np.sin(2 * ph + 0.6) + 0.22 * np.sin(4.02 * ph)) * env(n, 0.25 * dur, 0.4 * dur) * 0.6).astype(np.float32)


def hoot(f=196, dur=0.7):
    """The night owl: a hollow, very low 'hoo'."""
    n = int(dur * SR); t = np.arange(n) / SR; g = f * (1 + 0.10 * np.exp(-t * 16) - 0.05 * t / dur); ph = 2 * np.pi * np.cumsum(g) / SR; r = np.random.default_rng(7); br = S.bandpass(r.standard_normal(n).astype(np.float32), f * 2.2, 2.0); return ((np.sin(ph) + 0.30 * np.sin(2 * ph) + 0.16 * np.sin(0.5 * ph) + 0.05 * br) * env(n, 0.07, 0.3) * 0.75).astype(np.float32)


def stones(dur=1.2, seed=2, dense=16):
    """Rocks that knock together."""
    n = int((dur + 0.5) * SR); y = np.zeros(n, np.float32); r = np.random.default_rng(seed)
    for _ in range(int(dense * dur)): S.place(y, Y.knock(0.4 + 0.7 * r.random()), r.random() * dur, 0.2 + 0.6 * r.random())
    return y / (np.abs(y).max() + 1e-6)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    Wi, M, Ch = Y.wind(14), Y.murmur(voices=22), Y.cheer(4.0, 34)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.25)
    crowd = lambda t0, t1, g, fi=0.4, fo=0.4: bed(M, t0, t1, g, fi, fo)
    def cheer(t, g, d=2.2): n = int(d * SR); P(Ch[..., :n] * env(n, 0.05, 0.8 * min(1, d / 2)), t, g, 0, 0.35)
    def stomp(ts, g): [(P(Y.taiko(40, 1.0), t, g, 0, 0.3), P(S.thud(0.5), t, g - 3), P(stones(0.25, int(t * 10), 20), t, g - 9)) for t in ts]
    def laugh(t, g, seed=1): [P(S.pop(300 + 50 * ((i + seed) % 3), 520 + 60 * ((i * 2 + seed) % 3), 0.09), t + 0.13 * i, g - 1.2 * i, 0.4 * (-1) ** (i + seed), 0.35) for i in range(6)]
    wing = lambda t, g, d=1.4: (P(S.whoosh(d, 80, 900), t, g, -0.2, 0.3), P(S.whoosh(d * 0.9, 120, 1500), t + 0.08, g - 5, 0.3, 0.3))
    burst = lambda t, g, d=1.8: (P(Y.glass_break(1.4, 80, 4), t, g - 6, 0, 0.45), P(Y.sparkle(d, 1700, 60, 3), t, g - 9, 0, 0.5), P(S.whoosh(0.8, 300, 3200), t - 0.1, g - 6, 0, 0.3))
    snap = lambda t, g, p=0.0: (P(X.twang(64, 0.5, 0.5), t, g, p, 0.4), P(X.whip(0.18), t, g - 5, p, 0.3))
    # 1: they laugh
    b.at('s1'); crowd(0, 4.6, -19, 0.05); [laugh(t, -15, i) for i, t in enumerate((0.05, 0.5, 0.95, 1.45))]; [P(X.plop(0.25, 3 + i), t, -14, p) for i, (t, p) in enumerate(((0.42, .2), (0.95, -.1), (1.75, .1)))]; [P(X.rustle(0.25, 2 + i), t, -17) for i, t in enumerate((0.3, 0.85, 1.65))]
    P(S.rumble_rise(1.2), 2.3, -9, 0, 0.3); P(hoot(147, 0.8), 3.55, -5, 0, 0.6); P(S.whoosh(0.6, 200, 1500), 3.45, -13); wing(4.42, -8); crowd(4.4, 7.4, -21); [P(X.plop(0.25, 7 + i), t, -16) for i, t in enumerate((4.9, 5.45))]; P(X.heart(1.0, 0.7, 0.9), 6.2, -9); P(hoot(131, 0.8), 6.74, -9, 0, 0.6)
    # 2: another world
    b.at('s2'); P(X.slide_down(1500, 260, 0.95), 0.05, -16, 0, 0.3); P(S.whoosh(1.0, 2600, 260), 0.05, -7, 0, 0.3); P(Y.sparkle(1.0, 1800, 26, 3), 0.0, -18, 0, 0.5); P(S.thud(0.5), 1.02, -3); P(S.impact(0.8, 0.5), 1.02, -9)
    crowd(1.4, 7.9, -21); cheer(1.45, -13, 1.9); stomp((1.6, 2.35, 3.05), -8); P(Y.roar(1.0, 60, 4), 1.9, -11, -0.3, 0.4); P(song(1.5), 2.3, -17, 0.4, 0.5); steps((3.45, 3.75, 4.05), -15, 0.2); P(X.rustle(0.4, 4), 6.1, -14, 0.1); P(X.flutter(0.4, 14, 3), 6.4, -17); P(Y.sparkle(0.8, 2000, 14, 5), 7.0, -21, 0, 0.5)
    crowd(7.8, 13.7, -26); steps(np.arange(8.0, 9.4, 0.34), -18, -0.3); P(S.thud(0.3), 9.74, -11, 0.1); P(S.whoosh(0.4, 300, 1500), 10.5, -14); P(S.impact(1.4, 0.8), 11.15, -5, 0, 0.35); P(X.flutter(0.5, 14, 6), 11.2, -16)
    # 3: a real match
    b.at('s3'); crowd(0, 10.6, -18); P(pea(0.45), 0.0, -17, 0.4, 0.4); [P(boot(0.8, i), t, -5 - (i == 5), p, 0.15) for i, (t, p) in enumerate(((0.0, -.4), (0.55, .1), (1.1, -.3), (1.72, .3), (2.35, 0)))]; steps(np.arange(0.05, 3.7, 0.15), -20); cheer(1.4, -16, 2.0)
    P(S.rumble_rise(1.5), 3.7, -6, 0, 0.2); P(stones(1.4, 5, 24), 3.75, -8, 0, 0.3); stomp((4.35, 4.95), -5); P(Y.roar(1.1, 52, 2), 4.3, -8, 0, 0.4); P(boot(1.4, 9), 5.33, 0, 0, 0.25); P(S.impact(1.4, 1.0), 5.33, -3, 0, 0.35); P(S.whoosh(1.4, 240, 2800), 5.36, -7, 0, 0.3)
    P(S.water_blast(1.4), 6.12, -12, 0, 0.35); P(song(2.2, 210, 470), 6.1, -15, 0.1, 0.6); P(Y.chomp(), 6.92, -11, 0, 0.35); P(X.gulp(), 7.35, -15); P(Y.sparkle(1.2, 1900, 34, 6), 6.95, -17, 0, 0.5); [P(X.plop(0.4, 3 + i), t, -14, 0.3 * (-1) ** i, 0.3) for i, t in enumerate((7.2, 7.5, 7.75))]; cheer(8.3, -11, 2.3); [P(S.clap(), t, -13, p, 0.35) for t, p in ((8.4, -.3), (9.05, .3))]
    # 4: the clown
    b.at('s4'); crowd(0, 15.1, -20); P(pea(0.5), 0.9, -16, 0.3, 0.4); steps(np.arange(1.7, 4.5, 0.19), -14); P(X.slide_down(1200, 300, 0.45), 4.56, -17); P(S.thud(0.6), 5.12, -1); P(boot(0.4), 4.58, -8); steps(np.arange(5.8, 6.6, 0.17), -15); P(X.swish(0.35, 400, 1600), 6.72, -8); P(S.thud(0.6), 7.18, -1); [laugh(t, -13, i) for i, t in enumerate((5.45, 7.45, 7.75, 8.2))]; cheer(5.3, -19, 1.3)
    P(Y.sparkle(0.8, 2200, 12, 4), 9.25, -20, 0, 0.5); P(hoot(147, 0.6), 9.2, -15, 0, 0.6); [P(X.swish(0.4, 500, 1900), t, -12, p) for t, p in ((9.98, .3), (11.45, -.3))]; [P(Y.sparkle(1.0, 1600, 24, 7 + i), t, -17, p, 0.4) for i, (t, p) in enumerate(((10.1, .3), (11.6, -.3)))]; P(boot(1.0, 4), 11.2, -9, 0.3); P(boot(1.0, 5), 12.7, -9, -0.3)
    P(boot(1.2, 6), 13.52, -3); P(S.whoosh(0.45, 400, 2600), 13.52, -10); P(Y.clunk(1.1, 0.9), 13.98, -7, 0, 0.4); P(S.bell(620, 1.2), 13.98, -18, 0, 0.4); laugh(14.4, -15, 2)
    # 5: the secret
    b.at('s5'); crowd(0, 4.3, -27); steps((0.75, 1.0, 1.25), -17, 0.2); bed(Wi, 4.2, 7.7, -19, 0.4, 0.3); P(S.whoosh(0.7, 2200, 200), 4.15, -10, 0, 0.3); P(X.heart(1.0, 0.7, 0.9), 4.6, -9); burst(5.2, -8); burst(5.6, -8); P(Y.suck(1.0), 6.0, -10, 0, 0.3); P(hoot(131, 0.9), 6.85, -4, 0, 0.65); P(song(1.6, 200, 330), 7.7, -13, 0.2, 0.6)
    bed(Wi, 8.6, 12.2, -28); P(song(2.2, 330, 560), 9.4, -17, 0.2, 0.6); P(Y.sparkle(1.6, 2000, 22, 8), 9.0, -22, 0, 0.5); [P(X.bird(k, 2), t, -26, p, 0.4) for t, p, k in ((9.3, -.5, 1), (11.0, .5, 2))]
    # 6: the last minute
    b.at('s6'); crowd(0, 10.2, -15, 0.1, 0.8); [P(Y.bigtick(i % 2 == 0), t, -13, 0, 0.3) for i, t in grid(0.1, 1.2, 0.5)]; stomp((0.5, 1.15), -5); P(Y.roar(0.9, 52, 6), 0.7, -15, 0, 0.4); P(boot(1.4, 7), 1.66, 0, 0, 0.25); P(S.impact(1.2, 1.0), 1.66, -4, 0, 0.3); P(S.whoosh(1.2, 240, 3000), 1.7, -5, 0, 0.3); P(X.swish(0.4), 2.4, -11); P(boot(0.8, 8), 2.86, -2); P(S.whoosh(0.5, 2200, 400), 2.88, -12); P(S.thud(0.6), 3.3, -2); cheer(2.9, -14, 1.4)
    [P(X.rustle(0.3, 3 + i), t, -14, 0.2) for i, t in enumerate((3.6, 4.1))]; P(S.thud(0.3), 4.65, -8, 0.2); P(boot(0.6, 3), 5.2, -5); P(X.heart(1.0, 0.7, 0.9), 5.5, -6); steps(np.arange(5.95, 10.35, 0.125), -12); [P(boot(0.5, 10 + i), t, -10) for i, t in enumerate(np.arange(6.0, 10.2, 0.52))]; [P(X.swish(0.35, 400, 2000), t, -6, p) for t, p in ((7.2, -.3), (8.0, 0), (9.45, .3))]; P(X.rustle(0.5, 9), 7.35, -9, 0.3); P(S.thud(0.5), 7.5, -8, 0.3); P(boot(0.9, 2), 7.98, -5); P(S.thud(0.5), 10.3, -8); [cheer(t, -15, 1.1) for t in (7.5, 8.6)]
    P(S.whoosh(0.7, 2200, 160), 10.2, -10, 0, 0.3); bed(Wi, 10.4, 12.5, -24); steps(np.arange(10.5, 12.4, 0.26), -14, 0)
    # 7: the shot
    b.at('s7'); steps((0.15, 0.5), -12); P(S.rumble_rise(0.9), 0.1, -7); P(boot(1.6, 11), 1.0, 1, 0, 0.3); P(S.impact(1.6, 1.0), 1.0, -2, 0, 0.35); P(S.whoosh(1.7, 260, 3400), 1.02, -4, 0, 0.3); P(Y.roar(1.0, 48, 2), 1.8, -5, -0.2, 0.4); P(S.whoosh(1.0, 100, 900), 1.85, -6, -0.3, 0.3); P(S.impact(2.0, 1.0), 2.72, 0, 0, 0.4); P(stones(1.4, 9, 30), 2.75, -5, 0, 0.35); P(S.impact(1.4, 1.0), 3.3, -5, 0.2, 0.35)
    P(X.slide_up(300, 1700, 0.9), 3.25, -17, 0, 0.4); P(S.whoosh(1.1, 400, 3000), 3.2, -10, 0, 0.3); crowd(1.0, 6.0, -17, 0.3, 1.0); [P(Y.bigtick(i % 2 == 0), t, -6, 0, 0.35) for i, t in grid(4.5, 5.9, 0.75)]; bed(Wi, 5.9, 12.0, -22); [P(X.twang(40 + 3 * i, 0.9, 0.3), t, -14, 0.3 * (-1) ** i, 0.5) for i, t in enumerate((6.05, 6.6, 7.5, 8.7, 9.9))]; P(S.growl(1.0), 6.2, -10, 0.2, 0.4); P(X.plop(0.4, 4), 8.2, -20, 0.1, 0.5); P(X.plop(0.4, 6), 10.0, -20, 0.1, 0.5); P(X.heart(1.0, 0.8, 0.9), 9.2, -8); P(X.heart(1.0, 0.8, 0.9), 11.0, -7)
    # 8: time stands still
    b.at('s8'); bed(Wi, 0, 13.8, -24); P(Y.suck(0.7, False), 0.0, -12, 0, 0.3); [P(X.heart(1.0, 0.85, 0.9), t, -9) for t in (0.6, 1.8, 3.0)]; P(song(2.2, 260, 420), 3.5, -15, 0.2, 0.6); P(Y.sparkle(1.6, 2000, 22, 5), 3.5, -21, 0, 0.5); P(song(2.4, 190, 300), 5.4, -17, -0.2, 0.6); P(X.rustle(0.4, 3), 5.9, -17); P(X.plop(0.4, 4), 6.6, -22, 0, 0.5); [P(X.heart(1.0, 0.85, 0.95), t, -6) for t in (9.9, 10.8, 11.7, 12.5, 13.2)]
    P(hoot(110, 1.0), 13.9, -1, 0, 0.65); P(S.rumble_rise(1.7), 13.9, -3, 0, 0.25); P(S.whoosh(1.4, 60, 700), 14.0, -5, 0, 0.3); P(hoot(98, 0.9), 14.75, -4, 0, 0.65)
    # 9: night falls
    b.at('s9'); P(S.impact(2.0, 1.0), 0.05, -2, 0, 0.4); wing(0.2, -3, 1.6); wing(1.25, -2, 1.8); P(hoot(98, 1.1), 0.9, -3, 0, 0.7); bed(Wi, 0, 8.4, -17, 0.4, 0.6); wing(2.75, -4, 1.8); P(S.whoosh(1.6, 1800, 120), 2.7, -8, 0, 0.3); P(S.rumble_rise(1.0), 4.0, -5); P(stones(0.9, 12, 34), 4.1, -7, 0, 0.3); P(Y.roar(0.8, 60, 5), 4.15, -8, 0, 0.4)
    P(S.impact(1.6, 1.0), 4.98, -3, 0, 0.4); burst(4.98, -7, 2.2); [snap(t, -8, p) for t, p in ((5.0, .2), (5.07, -.2), (5.14, .3))]; P(song(2.0, 300, 640), 5.4, -15, 0.1, 0.65); burst(5.74, -11, 2.2); P(Y.sparkle(2.4, 2100, 60, 9), 5.8, -16, 0, 0.55); P(S.thud(0.4), 7.16, -4); P(S.whoosh(1.4, 200, 3400), 7.18, -5, 0, 0.3); P(X.swish(0.45, 300, 1700), 8.45, -7); P(Y.suck(0.35), 8.55, -8)
    P(boot(1.8, 13), 8.92, 2, 0, 0.35); P(S.impact(2.0, 1.0), 8.92, 0, 0, 0.4); P(S.whoosh(1.4, 3400, 220), 8.95, -9, 0, 0.3); P(X.slide_down(1700, 300, 1.25), 9.0, -17, 0, 0.4); P(S.impact(1.6, 1.0), 10.27, -2, 0, 0.35); P(X.tear(0.5, 0.8, 5), 10.27, -8); P(X.swish(0.6, 900, 3000), 10.28, -5, 0, 0.3); P(X.rope(0.3, 4), 10.36, -8)
    P(pea(0.32, 1), 10.72, -9, 0.1, 0.45); P(pea(0.32, 2), 11.08, -9, 0.1, 0.45); P(pea(0.8, 3), 11.42, -8, 0.1, 0.45); crowd(10.9, 14.0, -13, 0.3, 0.3); cheer(11.55, -5, 2.6); [P(S.clap(), t, -12, p, 0.4) for t, p in ((12.0, -.4), (12.3, .3), (12.6, -.1), (13.4, .4))]; P(S.thud(0.6), 13.06, -4); P(S.whoosh(0.5, 1800, 300), 12.7, -11)
    # 10: everybody but one
    b.at('s10'); crowd(0, 4.5, -23, 0.1); [P(S.thud(0.3), t, -13, p) for t, p in ((1.2, .2), (1.35, -.2), (1.5, .4))]; bed(Wi, 4.4, 8.7, -21); P(S.whoosh(0.5, 2200, 300), 4.4, -12, 0, 0.3); [P(X.twang(40 + 3 * i, 0.9, 0.3), t, -12, 0.3 * (-1) ** i, 0.5) for i, t in enumerate((5.65, 6.1, 6.9, 7.3, 7.9))]; P(S.growl(1.2), 6.95, -8, 0, 0.4)
    cheer(8.62, -9, 1.7); P(Y.sparkle(1.4, 1900, 40, 2), 8.8, -17, 0, 0.5); P(S.whoosh(0.6, 2000, 120), 10.15, -9, 0, 0.3); bed(Wi, 10.1, TOTAL - SC['s10'], -21, 0.3, 0.2); P(hoot(110, 0.9), 11.15, -5, 0, 0.65); [P(X.heart(1.0, 0.8, 0.9), t, -8) for t in (10.5, 11.9, 12.7)]; wing(12.95, -9, 1.4); P(X.creak(0.9, 90, 4), 13.1, -14, 0.1, 0.4); P(X.heart(1.0, 0.8, 0.9), 14.6, -7)
    snap(15.32, -8); snap(15.4, -9, 0.3); snap(15.47, -6, -0.3); P(Y.sparkle(1.0, 2400, 20, 6), 15.35, -16, 0, 0.5); [P(X.twang(52 + i, 0.6, 0.3), t, -17, 0.3 * (-1) ** i, 0.5) for i, t in enumerate((16.4, 17.3, 18.3))]; P(hoot(131, 0.7), 19.6, -5, 0, 0.65); P(hoot(110, 0.6), 20.1, -6, 0, 0.5)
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
