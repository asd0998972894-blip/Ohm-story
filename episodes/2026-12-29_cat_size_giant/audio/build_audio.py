"""The giant the size of a cat: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-29_cat_size_giant/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/cat_size_giant/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock), and mirror the scene files s1.js ... s11.js; change them together.
New music for this episode: Mochi's lullaby in D, built on the lantern signal short, short, long (A A D).  On a music box it is the cat-sized
giant; in the horns it is what he really is; every time the belly blinks, a bell plays the three notes of the signal.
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
ENG = ROOT / 'engine/episodes/cat_size_giant'
SC, CUES, TOTAL = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION]))"]))
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
MOCHI = [(0, 69, .5), (.5, 69, .5), (1, 74, 2), (3, 73, 1), (4, 71, .5), (4.5, 71, .5), (5, 69, 2)]
REPLY = [(8, 67, .5), (8.5, 67, .5), (9, 73, 2), (11, 71, 1), (12, 69, .5), (12.5, 66, .5), (13, 62, 2.4)]


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, t1 - t0 + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=MOCHI, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=26): A(Y.horns([low + 12] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low, dur, 0.02, 0.4), t, 0.6 * g)
    def tip(t0, t1, q, bars, g=1.0, shaker=True):
        for i, t in grid(t0, t1, q / 2):
            r, ch = bars[(i // 8) % len(bars)]; s = i % 8
            if s % 4 == 0: A(Y.pizz(r if s == 0 else r + 7, 0.45, 0.95), t, 0.85 * g, -0.1, 0.15)
            elif s % 2 == 0: [A(Y.pizz(n, 0.22, 0.6), t, 0.32 * g, p, 0.2) for n, p in zip(ch, (-0.45, 0, 0.45))]
            elif shaker: A(Y.shaker(), t, 0.20 * g, 0.35)
    def drive(t0, t1, q, bars, g=1.0, drums=True):
        for i, t in grid(t0, t1, q / 2):
            s = i % 8; r, third = bars[(i // 8) % len(bars)]; p = (0, 12, 0, 7, 0, 12, third, third + 12)[s]
            A(Y.spicc(r + p, 0.12, 0.95 if s % 2 == 0 else 0.55, 3000), t, 0.8 * g, -0.3 if i % 2 else 0.3, 0.12); A(Y.spicc(r + p + 12, 0.10, 0.6, 3400), t + q / 4, 0.42 * g, 0.4, 0.12)
            if s % 2 == 0: A(S.bass(r - 12, q * 0.8, 620), t, 0.52 * g, 0, 0.03)
            if drums and s in (0, 3, 6): A(Y.taiko(46, 0.6), t, 0.45 * g, 0, 0.2)
            if drums and s in (2, 6): A(Sn, t, 0.30 * g, 0.05, 0.2)
            if drums: A(Ht, t + q / 4, 0.14 * g, 0.4)
    def signal(ts, long=0.9, g=0.8, inst=None, up=12): f = inst or Y.box; [A(f(n + up, d), t, g, 0.05, 0.55) for t, n, d in zip(ts, (69, 69, 74), (0.35, 0.35, long + 0.8))]
    def ticks(t0, t1, step, g=0.5): [A(Y.pizz(69 if i % 2 else 74, 0.12, 0.6), t, g, 0.25 * (-1) ** i, 0.15) for i, t in grid(t0, t1, step)]
    def arp(ch, t, g=0.5, step=0.06, inst=X.harp, dur=1.5): [A(inst(n, dur), t + step * i, g, 0.5 * np.sin(1.3 * i), 0.42) for i, n in enumerate(ch)]
    def keys(L, g=0.7, d=2.2): [A(Y.piano(n, d, 0.52), t, g, 0.1, 0.45) for n, t in L]
    def hearts(ts, g=0.7): [A(X.heart(), t, g) for t in ts]
    D, G, AA, BM, EM, FS, DARK = [50, 57, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69], [47, 54, 59, 62], [52, 55, 59, 64], [54, 58, 61, 66], [38, 50, 51, 57]
    horn = lambda n, d: Y.horns([n - 12, n], d, 2700, 0.02, 0.08, 0.95); violin = lambda n, d: Y.strings([n], d, 2600, 0.08, 0.15)
    # ---- 1. everybody has a giant; his is the size of a cat
    m.at('s1'); hit(0.0, D, 0.7, 0.5); drive(0.02, 2.2, 0.30, [(38, 4), (43, 4)], 0.7); tune(0.05, 0.27, horn, 0.55, MOCHI); pad(D, 0, 1.2, 0.36, 2200, 0.05, 0.2); pad(G, 1.2, 2.3, 0.36, 2200, 0.05, 0.1)
    A(X.slide_down(1300, 300, 0.4), 2.24, 0.24, 0.1, 0.3); A(X.tuba(38, 0.4, 0.9), 2.72, 0.7, 0, 0.2); tune(2.9, 0.17, Y.box, 0.75, MOCHI, 12, 1.8); tip(2.9, 5.3, 0.32, [(38, [57, 62, 66]), (45, [57, 61, 64])], 0.85)
    A(Y.drone(26, 3.2, 0.5, 0.3), 5.3, 1.0); pad(DARK, 5.3, 8.1, 0.60, 1300, 0.7, 0.25, 7); A(Y.braam(1.8, 26), 6.86, 0.9, rv=0.35); A(Y.choir([62, 63, 69], 2.0, 'a', 0.6, 0.4), 6.2, 0.5, rv=0.5); hearts((5.6, 6.3, 7.5))
    pad(BM, 8.1, 9.9, 0.42, 1200, 0.3, 0.3); pad(G, 9.8, 11.6, 0.42, 1200, 0.4, 0.3); keys([(74, 8.2), (73, 8.75), (71, 9.3), (69, 9.95), (67, 10.6)], 0.62)
    # ---- 2. the light in the belly; then the sea leaves
    m.at('s2'); tip(0.0, 5.2, 0.42, [(38, [57, 62, 66]), (43, [59, 62, 67]), (40, [55, 59, 64]), (45, [57, 61, 64])], 0.62, False); tune(0.05, 0.30, X.flute, 0.5, MOCHI, 12, 0.9); tune(2.6, 0.30, X.flute, 0.42, REPLY[:4] and [(b - 8, n, d) for b, n, d in REPLY], 12, 0.9); pad(D, 0, 2.6, 0.32, 1200); pad(G, 2.5, 4.2, 0.32, 1200); pad(AA, 4.1, 7.1, 0.32, 1200, 0.3, 0.4); signal((5.58, 5.84, 6.5), 0.9, 1.0)
    A(Y.drone(26, 7.8, 0.7, 0.4), 7.1, 0.95); pad(BM, 7.15, 9.65, 0.44, 1100, 0.6, 0.2, 5); keys([(66, 7.3), (62, 8.0), (61, 8.8)], 0.6); A(Y.rise(2.2, 90, 2600), 7.5, 0.34, rv=0.25)
    A(Y.braam(1.4, 26), 10.30, 0.8, rv=0.35); pad([50, 56, 62, 65], 9.65, 11.9, 0.56, 1900, 0.6, 0.1, 11); [A(Y.taiko(42, 1.0), t, 0.7, 0, 0.35) for t in (9.7, 10.32, 10.9, 11.4)]; drive(11.95, 14.85, 0.27, [(47, 3), (43, 4)], 0.72); pad(BM, 11.9, 13.4, 0.42, 1900, 0.1, 0.1); pad(G, 13.3, 14.9, 0.46, 2000, 0.1, 0.2)
    # ---- 3. what took her brother
    m.at('s3'); pad(EM, 0, 2.9, 0.42, 1200, 0.3, 0.3); pad(BM, 2.8, 5.45, 0.44, 1000, 0.4, 0.3); keys([(71, 0.9), (67, 1.7), (66, 2.9), (62, 3.6), (59, 4.4)], 0.72); [A(Y.box(n, 2.0, 0.5), t, 0.5, 0.1, 0.55) for n, t in ((69, 3.3), (69, 3.6), (74, 3.95))]
    A(Y.drone(26, 3.6, 0.3, 0.4), 5.4, 1.05); pad(DARK, 5.45, 7.4, 0.58, 1400, 0.8, 0.1, 9); A(Y.braam(1.7, 26), 5.75, 0.9, rv=0.35); A(Y.choir([62, 63, 69], 2.4, 'a', 0.6, 0.3), 5.7, 0.55, rv=0.5); A(Y.rise(0.9, 80, 3600), 7.05, 0.42, rv=0.2); hit(7.98, DARK, 1.0, 0.9, 26)
    [A(Y.taiko(44, 1.0), t, 0.75 if i % 2 == 0 else 0.5, 0, 0.35) for i, t in grid(8.9, 13.2, 0.52)]; pad(BM, 8.85, 10.5, 0.50, 1700, 0.1, 0.1); A(Y.horns([47, 54, 59], 1.5, 1700, 0.1, 0.3), 8.9, 0.6, rv=0.3); pad([54, 58, 61, 64], 10.45, 13.3, 0.50, 1500, 0.3, 0.3, 8); [A(Y.box(n, 1.8, 0.5), t, 0.55, 0.1, 0.55) for n, t in ((69, 11.3), (69, 11.55), (70, 11.9))]; hearts((11.2, 12.0, 12.7))
    # ---- 4. the wall of giants; one wave
    m.at('s4'); drive(0.0, 5.9, 0.31, [(38, 4), (43, 4), (45, 4)], 0.85); tune(0.05, 0.36, horn, 0.8, MOCHI + REPLY[:4]); pad(D, 0, 2.5, 0.46, 2400, 0.03, 0.1); pad(G, 2.5, 4.4, 0.46, 2400, 0.05, 0.1); pad(AA, 4.4, 5.95, 0.5, 2600, 0.05, 0.05); [A(Y.crash(), t, 0.3, p) for t, p in ((0.0, -.2), (4.4, .3))]
    A(Y.drone(26, 1.9, 0.1, 0.05), 5.9, 1.05); pad([50, 56, 62, 65], 5.92, 7.7, 0.64, 2200, 0.7, 0.03, 13); A(Y.rise(1.65, 70, 4600), 6.05, 0.5, rv=0.2); hit(7.72, DARK, 1.15, 1.6, 26); A(Y.crash(), 7.72, 0.55, 0.1); [A(X.tuba(n, 0.3, 0.9), t, 0.6, -0.1, 0.25) for n, t in ((38, 8.35), (37, 8.65), (36, 8.95), (35, 9.25))]
    # ---- 5. nothing moves
    m.at('s5'); drive(0.0, 4.2, 0.27, [(47, 3), (43, 4), (40, 3)], 0.85); pad(BM, 0, 2.2, 0.5, 2000, 0.05, 0.1); pad(G, 2.15, 4.2, 0.5, 2000, 0.1, 0.1); tune(0.05, 0.27, horn, 0.5, [(b, n - 3, d) for b, n, d in MOCHI]); pad([52, 58, 61, 67], 4.15, 5.8, 0.56, 2200, 0.7, 0.05, 12); [A(Y.taiko(42, 0.9), t, 0.75, 0, 0.3) for t in (4.3, 4.85, 5.35)]
    tip(5.8, 7.5, 0.30, [(47, [59, 62, 66])], 0.75); tune(5.8, 0.21, Y.box, 0.72, [(b, n - 3 if n in (74, 69) else n, d) for b, n, d in MOCHI], 12, 1.8); pad(BM, 7.45, 8.6, 0.40, 1100, 0.2, 0.2); keys([(66, 7.55), (62, 8.0)], 0.6)
    A(Y.drone(26, 3.4, 0.5, 0.3), 8.5, 1.1); pad(DARK, 8.55, 11.9, 0.64, 1700, 1.4, 0.3, 9); A(Y.braam(1.9, 26), 10.1, 0.95, rv=0.35); A(Y.rise(1.6, 60, 2400), 8.55, 0.42, rv=0.2); A(Y.choir([62, 65, 69], 2.0, 'a', 0.6, 0.4), 9.9, 0.5, rv=0.5)
    # ---- 6. the choice
    m.at('s6'); pad(BM, 0, 1.6, 0.42, 1000, 0.3, 0.3); tune(0.3, 0.42, Y.box, 0.6, MOCHI[:3], 0, 2.0); pad(G, 1.5, 3.2, 0.44, 1300, 0.3, 0.2); keys([(74, 1.6), (71, 2.2), (67, 2.75)], 0.66); [A(Y.taiko(44, 0.9), t, 0.65, 0, 0.35) for t in (3.2, 3.7, 4.2)]; pad([54, 58, 61, 64], 3.15, 4.65, 0.52, 1900, 0.1, 0.1, 10); pad(EM, 4.6, 6.4, 0.46, 1100, 0.3, 0.3); keys([(71, 4.7), (67, 5.3), (64, 5.9)], 0.7)
    A(Y.drone(26, 2.8, 0.4, 0.05), 6.35, 1.05); pad(DARK, 6.4, 8.95, 0.62, 1700, 1.2, 0.02, 11); A(Y.choir([62, 63, 69], 2.3, 'a', 0.9, 0.1), 6.5, 0.5, rv=0.5); hearts((6.6, 7.3, 7.9, 8.4), 0.8); A(Y.rise(0.9, 90, 3000), 8.2, 0.4, rv=0.2); hit(9.19, [47, 54, 59, 62], 0.85, 1.2, 35); signal((9.36, 9.62, 9.98), 0.7, 0.9)
    # ---- 7. "I am sorry" ... "Grow!"
    m.at('s7'); pad(BM, 0, 1.4, 0.44, 1100, 0.3, 0.2); pad(G, 1.35, 2.7, 0.46, 1200, 0.3, 0.2); tune(0.1, 0.34, violin, 0.75, [(b, n, d) for b, n, d in MOCHI], 0); keys([(47, 0.05), (43, 1.4)], 0.5)
    pad([52, 55, 59, 64, 67], 2.6, 3.9, 0.56, 1700, 0.4, 0.1); pad([57, 61, 64, 69], 3.85, 5.0, 0.66, 2300, 0.4, 0.03, 12); A(Y.rise(2.2, 90, 5200), 2.85, 0.5, rv=0.2); [A(Y.taiko(46, 0.6), 3.9 + 0.135 * i, 0.3 + 0.05 * i, 0, 0.25) for i in range(8)]
    hit(5.08, D, 0.8, 0.5); pad([57, 61, 64, 67], 5.5, 6.33, 0.6, 2800, 0.5, 0.02, 13); A(Y.rise(0.8, 200, 6000), 5.52, 0.5, rv=0.2); hit(6.34, D, 1.15, 1.2); A(Y.crash(), 6.34, 0.5); arp((62, 66, 69, 74, 78, 81, 86, 90), 6.36, 0.55, 0.07); A(Y.choir([62, 66, 69, 74], 1.4, 'a', 0.1, 0.4), 6.34, 0.7, rv=0.5)
    # ---- 8. through the clouds
    m.at('s8'); hit(0.7, D, 0.9, 0.5); drive(0.75, 4.35, 0.30, [(38, 4), (43, 4), (45, 4)], 0.8); q = 0.40
    for ch, r, t0, t1 in ((D, 38, 0.0, 1.55), (G, 31, 1.5, 3.05), (AA, 33, 3.0, 4.4), (D, 38, 4.36, 5.5), (G, 31, 5.45, 6.55)): A(Y.strings(ch + [n + 12 for n in ch[1:]], t1 - t0 + 0.1, 3400, 0.05, 0.15), t0, 0.72, rv=0.3); A(Y.choir([n + 12 for n in ch[1:]], t1 - t0 + 0.1, 'a', 0.08, 0.2), t0, 0.72, rv=0.45); A(Y.horns([r, r + 12], t1 - t0, 1900, 0.03, 0.1), t0, 0.55)
    tune(1.5, q, horn, 0.95, MOCHI); hit(5.12, D, 1.1, 1.0); A(Y.crash(), 5.12, 0.5, 0.2)
    A(Y.drone(26, 4.2, 0.4, 0.2), 6.5, 1.05); pad(DARK, 6.5, 8.85, 0.62, 1700, 0.3, 0.1, 10); A(Y.braam(1.4, 26), 6.8, 0.85, rv=0.35); [A(Y.taiko(44, 0.8), t, 0.7, 0, 0.3) for t in (7.4, 7.9, 8.3, 8.6)]; drive(8.75, 10.6, 0.25, [(47, 3)], 0.8); pad([50, 56, 62, 65], 8.8, 10.65, 0.58, 2300, 0.2, 0.1, 12)
    pad(BM, 10.6, 12.1, 0.60, 1700, 0.1, 0.2); tune(10.65, 0.36, violin, 0.95, MOCHI[:4]); pad(G, 12.05, 13.8, 0.60, 1700, 0.2, 0.3); A(Y.choir([59, 62, 67], 2.8, 'a', 0.4, 0.4), 10.8, 0.5, rv=0.5); [A(violin(n, 0.8), t, 0.8, 0.1, 0.4) for n, t in ((74, 12.1), (71, 12.7), (67, 13.2))]
    # ---- 9. short, short, long
    m.at('s9'); pad(EM, 0, 2.0, 0.42, 1000, 0.3, 0.3); keys([(71, 0.2), (67, 0.85), (64, 1.5)], 0.66); A(Y.drone(26, 3.0, 0.5, 0.4), 1.9, 0.6); pad([62, 69], 1.95, 4.9, 0.30, 1800, 0.6, 0.3); signal((3.49, 3.72, 4.12), 1.0, 1.25); signal((3.49, 3.72, 4.12), 1.0, 0.5, lambda n, d: Y.glass([n], d, 0.01, 0.4, 0.5))
    pad([55, 59, 62, 67], 4.8, 6.3, 0.52, 1900, 0.5, 0.1); signal((5.1, 5.35, 5.6), 0.8, 0.8); A(Y.rise(1.2, 140, 4600), 5.3, 0.42, rv=0.2); hit(6.5, AA, 0.9, 0.7, 33); pad([57, 61, 64, 69], 6.5, 7.65, 0.60, 2600, 0.05, 0.05, 12); hit(7.67, D, 0.9, 1.2); pad(D, 7.7, 9.2, 0.45, 1600, 0.05, 0.4)
    # ---- 10. what he had been keeping
    m.at('s10'); pad(D, 0, 1.75, 0.44, 1500, 0.4, 0.3); tune(0.15, 0.22, X.flute, 0.55, MOCHI, 12); pad(G, 1.7, 3.15, 0.50, 1700, 0.4, 0.1); A(Y.rise(1.3, 120, 3800), 1.85, 0.36, rv=0.25)
    pad([50, 57, 62, 66, 69], 3.1, 4.5, 0.70, 2500, 0.1, 0.2); A(Y.choir([69, 74, 78], 2.6, 'a', 0.2, 0.5), 3.1, 0.75, rv=0.5); arp((62, 66, 69, 74, 78, 81, 86, 90, 93), 3.1, 0.6, 0.08); hit(3.12, D, 0.6, 0.6); pad(G, 4.4, 5.7, 0.62, 2200, 0.2, 0.2)
    q = 0.31; tune(5.7, q, violin, 0.95, MOCHI); tune(5.7, q, Y.box, 0.55, MOCHI, 12, 2.0); pad(BM, 5.65, 6.95, 0.50, 1700, 0.2, 0.2); pad(G, 6.9, 8.15, 0.56, 1900, 0.2, 0.25); keys([(47, 5.7), (43, 6.95)], 0.5)
    A(Y.drone(26, 3.6, 0.3, 0.4), 8.1, 0.9); pad([50, 57, 62, 65], 8.1, 9.95, 0.52, 1700, 0.3, 0.1, 10); [A(Y.taiko(44, 0.9), t, 0.6, 0, 0.35) for t in (8.2, 8.8, 9.35)]; pad([46, 53, 58, 62, 65], 9.9, 10.9, 0.66, 2100, 0.2, 0.05); hit(10.88, [55, 58, 62, 67], 1.05, 1.0, 31); tune(9.95, 0.30, horn, 0.7, MOCHI[:3])
    pad(G, 11.65, 13.05, 0.40, 1100, 0.4, 0.3); pad(EM, 13.0, 14.35, 0.40, 1100, 0.3, 0.2); [signal((t, t + 0.22, t + 0.5), 0.4, 0.62) for t in (11.75, 12.9)]; keys([(67, 12.2), (66, 12.75), (64, 13.35), (62, 13.9)], 0.5)
    for ch, r, t0, t1 in ((AA, 33, 14.3, 14.95), (G, 31, 14.9, 15.65), (D, 38, 15.6, 16.5)): A(Y.strings(ch + [n + 12 for n in ch[1:]], t1 - t0 + 0.12, 3000, 0.06, 0.25), t0, 0.72, rv=0.32); A(Y.choir([n + 12 for n in ch[1:]], t1 - t0 + 0.1, 'a', 0.1, 0.25), t0, 0.62, rv=0.45); A(Y.horns([r, r + 12], t1 - t0, 1700, 0.05, 0.1), t0, 0.45)
    tune(14.35, 0.26, horn, 0.6, MOCHI)
    # ---- 11. hundreds
    m.at('s11'); tip(0.0, 6.4, 0.40, [(38, [57, 62, 66]), (43, [59, 62, 67]), (45, [57, 61, 64]), (38, [57, 62, 66])], 0.75); tune(0.05, 0.36, Y.box, 0.62, MOCHI, 12, 1.8); tune(2.95, 0.29, X.flute, 0.55, [(b - 8, n, d) for b, n, d in REPLY], 12); pad(D, 0, 1.7, 0.34, 1400); pad(G, 1.6, 2.95, 0.34, 1400); pad(AA, 2.9, 4.5, 0.34, 1400); pad(D, 4.4, 6.4, 0.34, 1300)
    A(Y.drone(26, 9.2, 0.8, 0.5), 6.2, 0.85); pad([50, 57, 63], 6.3, 9.6, 0.44, 1200, 0.9, 0.3, 5); [signal((t, t + 0.22, t + 0.5), 0.5, 0.75) for t in (6.8, 8.3)]; hearts((7.4, 8.2, 9.0, 9.6))
    [A(Y.box(74 + (0, 7, 12, 3, 10, 5)[i % 6], 1.0, 0.4), t, 0.16 + 0.012 * min(i, 26), 0.6 * np.sin(2.1 * i), 0.6) for i, t in enumerate(9.75 + 1.75 * (np.arange(34) / 34) ** 0.7)]; pad(DARK + [62], 9.5, 11.6, 0.56, 1800, 0.9, 0.2, 9); A(Y.braam(1.5, 26), 10.6, 0.75, rv=0.35)
    pad([50, 57, 62], 11.5, 13.0, 0.40, 1200, 0.3, 0.3); tune(11.55, 0.23, Y.box, 0.65, MOCHI[:5], 12, 2.0); E11 = TOTAL - SC['s11']; A(Y.rise(E11 - 12.9, 70, 5200), 12.85, 0.50, rv=0.25); pad([50, 57, 62, 63, 69], 12.9, E11, 0.62, 2400, 1.9, 0.05, 11); A(Y.choir([62, 69, 74], E11 - 12.9, 'a', 1.9, 0.05), 12.9, 0.7, rv=0.5); hearts((13.2, 13.9, 14.5, 15.0), 0.8)
    return m.out()


# ================================================================ sound effects
def mew(f=520, dur=0.45, big=1.0):
    """Mochi's voice: a small rounded 'mrr-ow'; big > 1 lowers it to whale size."""
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur; f0 = f / big * (0.82 + 0.42 * np.sin(np.pi * u ** 0.7)) * (1 + 0.02 * np.sin(2 * np.pi * 7 * t)); ph = 2 * np.pi * np.cumsum(f0) / SR; o = 0.3 + 0.7 * np.sin(np.pi * u); x = np.sin(ph) + 0.55 * o * np.sin(2 * ph) + 0.35 * o * np.sin(3 * ph) + 0.12 * np.sin(4 * ph); rr = 1 - 0.35 * np.exp(-u * 6) * (0.5 + 0.5 * np.sin(2 * np.pi * 34 * t)); return (x * rr * env(n, 0.12 * dur, 0.35 * dur) * 0.45).astype(np.float32)


def purr(dur=2.0, f=26):
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(4); x = S.bandpass(r.standard_normal(n).astype(np.float32), 190, 0.9); x = x / (np.abs(x).max() + 1e-6); return (x * (0.35 + 0.65 * np.clip(np.sin(2 * np.pi * f * t), 0, 1)) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.7 * t)) * env(n, 0.3, 0.3) * 0.8).astype(np.float32)


def sea(dur=8.0, seed=1, f=600, slow=0.16):
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); out = []
    for k in (0, 1): x = S.lowpass(r.standard_normal(n).astype(np.float32), f + 200 * k); x = x / (np.abs(x).max() + 1e-6); out.append(x * (0.45 + 0.55 * np.sin(2 * np.pi * slow * t + 1.4 * k) ** 2))
    return np.stack(out).astype(np.float32)


def wave_roar(dur=3.0, seed=6):
    """A wall of water: low thunder that swells, with hiss on top."""
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur; r = np.random.default_rng(seed); lo = S.lowpass(r.standard_normal(n).astype(np.float32), 140); hi = S.bandpass(r.standard_normal(n).astype(np.float32), 1800, 0.5); lo /= np.abs(lo).max(); hi /= np.abs(hi).max(); return ((0.95 * lo + 0.32 * hi * u) * (0.25 + 0.75 * u ** 1.3) * env(n, 0.25, 0.3)).astype(np.float32)


def blip(long=False):
    """One blink of the belly: a warm glass 'ping' with a tiny hum."""
    d = 1.0 if long else 0.35; n = int(d * SR); t = np.arange(n) / SR; return ((np.sin(2 * np.pi * 880 * t) + 0.4 * np.sin(2 * np.pi * 1762 * t) + 0.5 * np.sin(2 * np.pi * 220 * t)) * np.exp(-t * (3.2 if long else 9)) * env(n, 0.008, 0.08) * 0.42).astype(np.float32)


def stones(dur=1.2, seed=2, dense=16):
    n = int((dur + 0.5) * SR); y = np.zeros(n, np.float32); r = np.random.default_rng(seed)
    for _ in range(int(dense * dur)): S.place(y, Y.knock(0.4 + 0.7 * r.random()), r.random() * dur, 0.2 + 0.6 * r.random())
    return y / (np.abs(y).max() + 1e-6)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    def splashes(times, g): [P(S.water_blast(0.4), t, g - (2 if i % 2 else 0), 0.15 * (-1) ** i, 0.15) for i, t in enumerate(times)]
    Wi, M, Ch, Se, Sw = Y.wind(14), Y.murmur(voices=22), Y.cheer(4.0, 34), sea(12), sea(12, 3, 1100, 0.3)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.25)
    crowd = lambda t0, t1, g, fi=0.4, fo=0.4: bed(M, t0, t1, g, fi, fo)
    def cheer(t, g, d=2.2): n = int(d * SR); P(Ch[..., :n] * env(n, 0.05, 0.8 * min(1, d / 2)), t, g, 0, 0.35)
    def stomp(ts, g): [(P(Y.taiko(40, 1.0), t, g, 0, 0.3), P(S.thud(0.5), t, g - 3), P(stones(0.25, int(t * 10), 20), t, g - 9)) for t in ts]
    def laugh(t, g, seed=1): [P(S.pop(300 + 50 * ((i + seed) % 3), 520 + 60 * ((i * 2 + seed) % 3), 0.09), t + 0.13 * i, g - 1.2 * i, 0.4 * (-1) ** (i + seed), 0.35) for i in range(6)]
    def signal(ts, g): [P(blip(i == 2), t, g, 0, 0.45) for i, t in enumerate(ts)]
    W2 = lambda t, d, g: P(wave_roar(d), t, g, 0, 0.3)
    # 1
    b.at('s1'); bed(Se, 0, 5.4, -20, 0.05); crowd(0, 5.4, -20, 0.05); stomp((0.15, 1.1), -9); P(Y.roar(0.9, 70, 4), 0.5, -14, -0.3, 0.4); cheer(0.1, -15, 1.9); P(S.whoosh(0.35, 400, 2400), 2.2, -9); P(X.plop(0.3, 4), 2.78, -8); P(mew(640, 0.5), 3.36, -4, 0.1, 0.25); [laugh(t, -11, i) for i, t in enumerate((4.12, 4.35, 4.7, 4.95))]
    P(S.whoosh(0.8, 1800, 150), 5.3, -9, 0, 0.3); bed(Wi, 5.4, 8.2, -20); P(S.rumble_rise(1.5), 5.9, -6, 0, 0.3); P(mew(520, 1.5, 9), 6.85, -2, 0, 0.5); crowd(8.1, 11.4, -23); [laugh(t, -17, i) for i, t in enumerate((8.3, 9.0, 9.8))]; steps(np.arange(8.15, 10.1, 0.36), -16); P(purr(1.3), 10.1, -12, 0.1)
    # 2
    b.at('s2'); bed(Se, 0, 7.4, -19, 0.2); [P(X.bird(k, 2), t, -25, p, 0.4) for t, p, k in ((0.6, -.5, 1), (3.2, .5, 2))]; P(purr(2.2), 2.4, -12); P(mew(620, 0.35), 1.2, -13); signal((5.58, 5.84, 6.5), -6); bed(Sw, 7.2, 9.7, -8, 0.4, 0.6); P(S.whoosh(2.2, 2600, 160), 7.4, -7, 0, 0.35); [P(X.creak(0.7, 90, 4 + i), t, -17, p, 0.4) for i, (t, p) in enumerate(((8.9, -.4), (9.4, .4)))]; bed(Wi, 9.4, 14.9, -21)
    W2(9.7, 2.6, -9); crowd(9.7, 12.0, -14, 0.1); [P(S.pop(700, 1000, 0.08), t, -20, p, 0.4) for t, p in ((10.2, -.3), (10.7, .4), (11.2, 0))]; steps(np.arange(9.8, 11.9, 0.14), -18); splashes(np.arange(11.95, 14.8, 0.225), -17); steps(np.arange(11.95, 14.8, 0.225), -13)
    # 3
    b.at('s3'); bed(Wi, 0, 5.5, -20); steps(np.arange(0.05, 2.6, 0.29), -14); [P(X.plop(0.4, 3 + i), t, -21, 0.2, 0.5) for i, t in enumerate((1.6, 3.6, 4.8))]; P(Y.clunk(1.6, 0.4), 3.3, -15, 0, 0.3); P(X.creak(0.6, 260, 3), 3.9, -20, 0, 0.3); P(S.whoosh(0.6, 2000, 160), 5.3, -9, 0, 0.3); bed(Se, 5.4, 8.9, -10, 0.2, 0.2); bed(Wi, 5.4, 8.9, -14, 0.2, 0.2); P(S.rumble_rise(1.6), 5.5, -4, 0, 0.3); P(mew(520, 1.6, 10), 6.0, -1, 0, 0.5); P(S.water_blast(1.6), 5.7, -8, 0, 0.35)
    P(S.whoosh(1.1, 90, 900), 7.0, -4, 0, 0.3); P(Y.chomp(), 7.95, -2, 0, 0.4); P(S.impact(1.6, 1.0), 8.02, -2, 0, 0.4); P(S.water_blast(1.2), 8.05, -6, 0, 0.35); crowd(8.85, 13.3, -12, 0.05); stomp((8.95, 9.99, 11.03), -10); cheer(9.3, -14, 1.6); P(Y.clunk(1.0, 0.6), 9.35, -12, .3); P(mew(560, 0.4), 11.75, -12, 0, 0.25); P(X.heart(1.0, 0.7, 0.9), 11.4, -9)
    # 4
    b.at('s4'); bed(Wi, 0, 6.2, -22); stomp((1.0, 1.3, 1.55, 1.8, 2.1, 2.4), -4); [P(Y.roar(0.8, 60 + 8 * i, 3 + i), t, -13, p, 0.4) for i, (t, p) in enumerate(((2.9, -.4), (3.5, .1), (4.1, .4)))]; cheer(4.4, -6, 1.7); [P(S.clap(), t, -13, p, 0.35) for t, p in ((4.6, -.3), (4.95, .3), (5.3, 0))]; W2(5.85, 2.0, -3); P(S.rumble_rise(1.6), 6.0, -5, 0, 0.3)
    P(S.impact(2.2, 1.0), 7.7, 0, 0, 0.4); P(S.water_blast(2.0), 7.72, -7, 0, 0.35); [P(S.thud(0.6), t, -9, p, 0.25) for t, p in ((8.2, 0), (8.32, .3), (8.42, -.3), (8.55, .5), (8.66, -.5))]; stomp((8.3, 8.6), -12); bed(Sw, 7.8, 9.66, -14, 0.1, 0.3); P(Y.roar(0.9, 90, 8), 7.85, -10, 0.2, 0.4)
    # 5
    b.at('s5'); bed(Sw, 0, 11.8, -19, 0.1); splashes(np.arange(0.02, 2.2, 0.273), -7); P(S.water_blast(0.6), 2.25, -8); [P(S.water_blast(0.35), t, -15, 0.2) for t in (2.6, 3.1, 3.7)]; [(P(X.rope(0.4, 3 + i), t, -11), P(S.water_blast(0.5), t, -11), P(X.creak(0.5, 120, 2 + i), t, -14)) for i, t in enumerate((4.32, 4.95, 5.4))]; [P(X.plop(0.25, 3 + i), t, -11, 0.3) for i, t in enumerate((5.9, 6.1, 6.3, 6.5))]; P(mew(700, 0.55), 6.85, -7, 0.2); P(X.creak(0.6, 110, 7), 7.0, -13, 0.2); P(mew(480, 0.5), 7.75, -10, 0.2)
    W2(8.4, 3.4, -3); P(S.rumble_rise(2.4), 8.6, -5, 0, 0.3); P(S.whoosh(1.2, 1500, 80), 10.0, -8, 0, 0.35); P(X.heart(1.0, 0.7, 0.9), 11.0, -7)
    # 6
    b.at('s6'); bed(Sw, 0, 10.5, -21, 0.1); bed(wave_roar(5.0), 0, 3.2, -14, 0.1, 0.3); P(mew(600, 0.45), 1.75, -9, 0.1, 0.25); crowd(3.1, 4.7, -9, 0.05, 0.1); stomp((3.2, 3.9), -10); P(Y.clunk(0.9, 0.6), 3.5, -13, .3); [P(X.plop(0.4, 4 + i), t, -20, 0.1, 0.4) for i, t in enumerate((5.0, 5.8))]; P(S.whoosh(0.5, 2000, 160), 6.3, -9, 0, 0.3); bed(Se, 6.4, 8.9, -13, 0.1, 0.1); P(S.rumble_rise(1.8), 6.9, -4, 0, 0.3); P(mew(520, 1.3, 10), 7.2, -3, 0, 0.5); P(S.whoosh(0.35, 300, 3000), 8.7, -7); P(mew(620, 0.45), 9.0, -8, 0, 0.3); signal((9.32, 9.62, 9.98), -7)
    # 7
    b.at('s7'); bed(Sw, 0, 7.4, -20, 0.1); [P(X.plop(0.4, 3 + i), t, -20, 0.1, 0.4) for i, t in enumerate((0.6, 1.5, 2.2))]; W2(2.4, 2.9, -5); splashes((2.6, 2.95), -13); P(S.whoosh(0.3, 500, 2600), 4.95, -8); P(X.heart(1.0, 0.7, 0.9), 4.2, -6); P(S.magic_sweep(1.0), 5.5, -8, 0, 0.4); P(Y.sparkle(1.4, 1800, 50, 3), 5.62, -13, 0, 0.5); P(S.rumble_rise(0.9), 5.5, -5); P(S.impact(1.8, 1.0), 6.34, -1, 0, 0.4); P(S.water_blast(1.1), 6.36, -5, 0, 0.3); P(mew(560, 1.0, 3), 6.5, -3, 0, 0.4); P(X.slide_up(200, 900, 0.9), 6.4, -15, 0, 0.4)
    # 8
    b.at('s8'); bed(Sw, 0, 13.6, -17, 0.1); P(S.rumble_rise(0.7), 0.02, -3); P(S.impact(2.0, 1.0), 0.7, 1, 0, 0.35); P(S.water_blast(1.4), 0.72, -3, 0, 0.3); P(S.rumble_rise(2.4), 1.5, -2, 0, 0.3); P(S.whoosh(2.4, 80, 1800), 1.6, -4, 0, 0.35); P(S.whoosh(0.9, 500, 3000), 3.15, -8, 0, 0.4); P(mew(520, 1.4, 10), 3.0, -1, 0, 0.5); W2(4.0, 2.4, -3); P(S.impact(2.2, 1.0), 5.12, 1, 0, 0.4); P(S.water_blast(2.0), 5.14, -1, 0, 0.35); P(stones(0.8, 9, 24), 5.2, -9)
    crowd(6.45, 8.9, -10, 0.05); [P(S.pop(700, 1050, 0.09), t, -18, p, 0.4) for t, p in ((6.6, -.3), (7.0, .4), (7.5, 0))]; bed(wave_roar(4.0), 6.5, 10.6, -12, 0.2, 0.3); [P(X.twang(38 + i % 5, 0.4, 0.4), 8.85 + (i * 0.618 % 1) * 0.75, -12, 0.5 * np.sin(i * 2.0), 0.3) for i in range(14)]; [P(X.swish(0.4, 500, 2400), 9.0 + 0.1 * i, -11, 0.5 * np.sin(i * 1.7), 0.2) for i in range(8)]; [P(S.thud(0.25), 9.75 + 0.075 * i, -6, 0.4 * np.sin(i), 0.2) for i in range(11)]; P(mew(430, 1.5, 9), 10.55, -1, 0, 0.5); [P(S.water_blast(0.9), t, -8, 0.2, 0.3) for t in (10.7, 11.8)]; bed(wave_roar(3.4), 11.0, 13.6, -8, 0.3, 0.2); P(mew(400, 1.2, 9), 12.3, -5, 0, 0.55)
    # 9
    b.at('s9'); bed(Sw, 0, 9.0, -22, 0.1); bed(wave_roar(5.0), 0, 2.0, -15, 0.1, 0.4); [P(X.plop(0.4, 3 + i), t, -20, 0.1, 0.4) for i, t in enumerate((0.7, 1.5))]; signal((3.49, 3.72, 4.12), -6); P(X.heart(1.0, 0.7, 0.9), 2.6, -9); signal((5.1, 5.35, 5.6), -11); P(Y.clunk(1.7, 0.4), 5.15, -13, 0, 0.3); P(Y.sparkle(1.0, 2000, 24, 5), 5.3, -18, 0, 0.5); P(S.whoosh(0.4, 500, 2400), 6.4, -9); crowd(7.5, 9.0, -17, 0.05); [P(Y.clunk(0.9, 0.7), t, -11, p, 0.3) for t, p in ((8.1, -.3), (8.3, .2), (8.45, .5), (8.6, -.5))]; P(S.whoosh(0.5, 1500, 300), 8.0, -12)
    # 10
    b.at('s10'); bed(Se, 0, 8.1, -20, 0.1); P(S.water_blast(1.6), 0.0, -11, 0, 0.35); P(S.whoosh(1.4, 1800, 200), 0.05, -10, 0, 0.3); P(S.whoosh(1.2, 80, 700), 1.8, -5, 0, 0.35); P(mew(500, 1.1, 8), 2.4, -4, 0, 0.5); P(S.water_blast(0.9), 2.7, -9, 0, 0.3); P(Y.sparkle(1.8, 1900, 44, 6), 3.12, -14, 0, 0.55); P(Y.creak(0.8) if hasattr(Y, 'creak') else X.creak(0.8, 70, 3), 2.6, -12, 0, 0.4); steps(np.arange(5.7, 7.1, 0.30), -10); P(Y.clunk(1.7, 0.35), 6.0, -15, 0.1, 0.3); splashes((6.7, 6.85, 7.0), -9); P(X.rustle(0.4, 4), 7.15, -9)
    P(S.whoosh(0.5, 2000, 160), 8.0, -9, 0, 0.3); bed(Wi, 8.05, 11.7, -14, 0.1, 0.2); W2(8.1, 2.8, -4); P(S.whoosh(0.9, 90, 900), 9.95, -5, 0, 0.3); P(Y.chomp(), 10.6, -5, 0, 0.4); P(S.impact(2.0, 1.0), 10.88, -5, 0, 0.4); P(S.water_blast(1.2), 10.9, -8, 0, 0.35); bed(Se, 11.6, 14.3, -21, 0.2, 0.2); [P(X.bird(5 + k, 1), t, -30, 0.4, 0.5) for k, t in enumerate((12.0, 13.4))]; [signal((t, t + 0.22, t + 0.5), -12) for t in (11.75, 12.9)]; P(purr(2.2), 11.9, -15, 0.2); bed(Se, 14.2, 16.4, -19, 0.2, 0.2); P(mew(480, 1.2, 7), 15.4, -5, 0, 0.5)
    # 11
    b.at('s11'); bed(Se, 0, TOTAL - SC['s11'], -22, 0.2, 0.1); steps(np.arange(0.1, 2.5, 0.36), -15); P(X.rustle(0.6, 5), 0.6, -13); P(X.rustle(0.6, 8), 0.8, -14, 0.3); P(mew(680, 0.4), 1.7, -9, 0, 0.3); P(purr(3.2), 2.95, -9); [P(X.rustle(0.18, 3 + i), 5.0 + 0.19 * i, -15, -0.1) for i in range(6)]; P(mew(700, 0.35), 5.7, -11, 0, 0.3)
    [signal((t, t + 0.22, t + 0.5), -7) for t in (6.8, 8.3)]; [P(blip(False), t, -13 + 0.12 * i, 0.6 * np.sin(2.3 * i), 0.5) for i, t in enumerate(9.8 + 1.7 * (np.arange(30) / 30) ** 0.7)]; P(Y.sparkle(1.8, 1900, 60, 9), 9.9, -13, 0, 0.55); P(X.heart(1.0, 0.7, 0.9), 11.6, -8); P(X.creak(1.2, 70, 6), 12.8, -13, 0, 0.45); P(mew(420, 1.6, 4), 13.0, -8, 0, 0.5); P(S.rumble_rise(2.2), 13.0, -9, 0, 0.3); P(Y.sparkle(1.8, 2000, 50, 4), 13.5, -14, 0, 0.55); P(S.whoosh(1.2, 200, 3600), 14.2, -8, 0, 0.35)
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
