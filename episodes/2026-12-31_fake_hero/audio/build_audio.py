"""The fake hero: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-31_fake_hero/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/fake_hero/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
New music for this episode. HERO: P'Kla's fanfare in B flat, loud and a little silly at first; the same notes alone on a piano when he walks out without any power,
warm on strings when we learn why he did it, and on full brass when Ohm stands in front of him. SHADE: three notes of glass for the figure on the highest branch;
they sound once, very quietly, in the first second of the clip, and come back at the end (nobody explains it).
Helpers (Bus, narration, ...) come from the dragon episode, thunder(), clang(), flames() and under() from the hero 100 episode; no tune of another episode is used.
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
ENG = ROOT / 'engine/episodes/fake_hero'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, [1,2,3,4,5,6,7,8,9,10].map((i) => k['K' + i])]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N
HERO = [(0, 65, .5), (.5, 65, .5), (1, 70, 1.5), (2.5, 72, .5), (3, 74, 1), (4, 70, 1), (5, 67, 1), (6, 72, 2)]     # fa fa SI do RE si sol DO
HOME = HERO[:7] + [(6, 69, .5), (6.5, 72, .5), (7, 70, 2)]                                                          # the same, but it comes home
SHADE = [(0, 67, 1.2), (1.2, 68, 1.6), (2.8, 66, 2.4)]
F1 = K4['many'] + 0.62


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def aah(ch, t0, t1, g=0.5, a=0.3, r=0.4): A(Y.choir(ch, max(0.3, t1 - t0), 'a', a, r), t0, g, rv=0.55)
    def tune(t0, q, inst, g=0.9, notes=HERO, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=43): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low - 12, dur, 0.02, 0.4), t, 0.6 * g)
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                    # sixteen: 3 + 3 + 2, twice; short bows, drum and bass
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 16) % len(bars)]; p = (0, 7, 12, 0, 7, 12 + third, 12, 7)[s]; ac = s in (0, 3, 6)
            A(Y.spicc(r + 12 + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(50 if s == 0 else 62, 0.45), t, 0.62 * g, 0, 0.2); A(S.bass(r, e * 2.6, 620), t, 0.50 * g, 0, 0.03)
            if drums and s == 0: A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 4: A(Sn, t, 0.42 * g, 0.05, 0.2)
            if drums and s in (2, 5, 7): A(Ht, t, 0.20 * g, 0.4)
    def march(t0, t1, p, g=0.7, root=43): [(A(Y.taiko(44 if i % 2 == 0 else 50, 1.0), t, g * (1 if i % 2 == 0 else 0.65), 0, 0.35), i % 2 == 0 and A(S.bass(root - 12, p * 1.2, 320), t, 0.5 * g, 0, 0.05)) for i, t in grid(t0, t1, p)]
    def parade(t0, t1, q, g=0.7, bars=((46, 53), (51, 58))):                                        # oom-pah with a rattling drum: the town and its hero
        for i, t in grid(t0, t1, q / 2):
            s = i % 4; r, f = bars[(i // 8) % len(bars)]
            if s == 0: A(S.bass(r - 12 if i % 8 == 0 else f - 12, q * 0.8, 520), t, 0.6 * g, 0, 0.05); A(K, t, 0.5 * g, rv=0.05)
            else: A(Y.pizz(r + 12 + (4, 7, 4)[s - 1], 0.25, 0.7), t, 0.5 * g, 0.25, 0.2)
            if s == 2: A(Sn, t, 0.30 * g, -0.1, 0.2)
            A(Ht, t, 0.12 * g, 0.4)
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def beats(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def keys(ns, g=0.7, d=2.2): [A(Y.piano(n, d, 0.5), t, g, 0.1, 0.45) for n, t in ns]
    def sneak(t0, t1, p, ns=(58, 62, 65, 62, 63, 65, 61, 65), g=0.6): [A(Y.pizz(ns[i % len(ns)], 0.32, 0.75), t, g, 0.25 * (-1) ** i, 0.25) for i, t in grid(t0, t1, p)]
    def shade(t0, q, g=0.5, up=12): [A(Y.glass([n + up], d * q + 1.0, 0.04, 0.9, 0.5), t0 + b * q, g, 0.35, 0.7) for b, n, d in SHADE]
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2600, 0.02, 0.08, 0.95)
    horn = lambda n, d: Y.horns([n - 12], d, 1500, 0.06, 0.2, 0.8)
    viol = lambda n, d: Y.strings([n, n + 12], d + 0.12, 2400, 0.10, 0.25)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1700, 0.05, 0.12)
    GM, EB, CM, D7, BB, FF = [43, 55, 58, 62], [51, 55, 58, 63], [48, 55, 60, 63], [50, 57, 60, 66], [46, 53, 58, 62], [41, 53, 57, 60]
    ODD = [43, 49, 55, 61]                                                                          # sol and re flat: the axe, and the one who sent it
    # ---- 1. the number one hero, and what is behind him
    m.at('s1'); w = K1; shade(0.05, 0.42, 0.20); A(Y.taiko(46, 1.0), 0.03, 0.55, rv=0.3); parade(0.03, w['because'] - 0.05, 0.36, 0.75); tune(0.03, 0.36, brass, 0.72, HERO); pad(BB, 0.03, w['because'], 0.38, 2000, 0.1, 0.05)
    sneak(w['because'], w['snap'] - 0.05, 0.12, (58, 61, 65, 61), 0.6); hit(w['snap'], BB, 0.70, 0.9, 46); harp([58, 62, 65, 70, 74, 77, 82], w['behind'] - 0.1, 0.09, 0.45); aah([53, 58, 62, 65], w['behind'] - 0.1, w['secret'] - 0.2, 0.46, 0.2); pad(EB, w['behind'] - 0.1, w['secret'] - 0.1, 0.48, 1900, 0.2, 0.05); A(Y.rise(0.6, 200, 5200), w['secret'] - 0.62, 0.32, rv=0.2)
    hit(w['secret'], ODD, 1.0, 1.2); A(Y.braam(2.0, 43), w['secret'], 0.80, rv=0.35); run(w['secret'] + 0.2, w['len'] - 0.05, 0.115, [(43, 3), (39, 4)], 0.85); pad(GM + [67], w['secret'], w['die'], 0.52, 2200, 0.2, 0.1, 10); hit(w['die'], EB, 0.85, 0.8, 39); aah([51, 58, 63, 67], w['die'], w['len'], 0.55, 0.1); pad(D7, w['sun'], w['len'] + 0.05, 0.55, 2400, 0.2, 0.1, 12)
    # ---- 2. how it always goes
    m.at('s2'); w = K2; harp([58, 65, 70, 74, 77], -0.05, 0.07, 0.5); pad(BB, 0, 1.2, 0.42, 1700, 0.15); pad(EB, 1.15, w['monster'], 0.42, 1700, 0.2, 0.1); tune(0.15, 0.27, X.flute, 0.50, HERO[:7], 12); sneak(0.05, w['monster'], 0.27, (46, 53, 58, 53, 51, 58, 63, 58), 0.5)
    hit(w['monster'], ODD, 0.75, 0.7); run(w['monster'], w['shout'] - 0.05, 0.118, [(43, 3), (39, 4)], 0.85); pad(GM, w['monster'], w['step'], 0.46, 1900, 0.1, 0.1, 9); tune(w['step'], 0.30, horn, 0.60, HERO[:6]); pad(EB, w['step'], w['shout'], 0.46, 2000, 0.2)
    hit(w['shout'], BB, 0.9, 0.6, 46); tune(w['shout'], 0.235, brass, 0.85, HERO); parade(w['shout'], w['ohm'] - 0.05, 0.235, 0.8); sneak(w['ohm'], w['snap'] - 0.02, 0.165, (58, 61, 65, 61), 0.62); hit(w['snap'], BB, 0.55, 0.6, 46); pad(ODD, w['snap'] + 0.2, w['gone'], 0.40, 1700, 0.3, 0.02, 10)
    hit(w['gone'], EB, 0.85, 0.9, 39); harp([87, 82, 79, 75, 70, 67, 63], w['gone'] + 0.05, 0.07, 0.45); parade(w['crowd'], w['never'], 0.30, 0.95); tune(w['crowd'], 0.30, brass, 0.62, HERO); tune(w['crowd'], 0.30, X.flute, 0.40, HERO, 12)
    sneak(w['never'], w['think'], 0.22, (46, 53, 58, 53), 0.5); pad(EB, w['never'], w['think'] + 0.1, 0.40, 1500, 0.2); pad(CM, w['think'], w['unaware'] + 0.2, 0.40, 1300, 0.3); keys([(74, w['think'] + 0.15), (70, w['think'] + 0.55), (67, w['unaware'] + 0.0), (66, w['unaware'] + 0.5)], 0.62)
    # ---- 3. the hunter
    m.at('s3'); w = K3; tune(0.05, 0.25, X.flute, 0.46, HERO[:7], 12); pad(BB, 0, w['hunter'], 0.38, 1500, 0.2, 0.05); sneak(0.05, w['hunter'] - 0.1, 0.25, (46, 53, 58, 53), 0.42); A(Y.rise(0.8, 180, 5200), w['land'] - 0.82, 0.40, rv=0.2); hit(w['land'], ODD, 1.1, 1.2); A(Y.braam(2.2, 43), w['land'], 0.95, rv=0.35)
    pad(ODD, w['look'], w['dare'], 0.42, 1000, 0.3, 0.1, 6); [A(Y.bigtick(i % 2 == 0), t, 0.42, 0.1, 0.3) for i, t in grid(w['look'], w['dare'], 0.25)]; shade(w['look'] + 0.25, 0.32, 0.36); march(w['dare'], w['sun'], 0.38, 0.9); [A(low(n, d), w['dare'] + t, 0.80, 0, 0.35) for n, t, d in ((67, 0, .3), (67, .38, .3), (73, .76, .9), (72, 1.7, .3), (67, 2.0, .3))]; hit(w['duel'], GM, 0.85, 0.7)
    pad(EB, w['sun'], w['beat'], 0.50, 1800, 0.4); aah([51, 58, 63, 67], w['sun'], w['fell'], 0.48, 0.4); pad(CM, w['beat'], w['fell'], 0.50, 1800, 0.3, 0.05, 7); hit(w['fell'], ODD, 1.0, 1.0); march(w['fell'] + 0.4, w['drop'], 0.30, 0.95); pad(D7, w['fell'] + 0.3, w['drop'] + 0.2, 0.52, 2000, 0.5, 0.1, 11); A(Y.rise(1.3, 150, 5400), w['drop'] - 0.4, 0.34, rv=0.2); pad(D7 + [72], w['drop'], w['len'] - 0.05, 0.55, 2500, 0.2, 0.04, 13)
    # ---- 4. no power at all
    m.at('s4'); w = K4; tune(0.10, 0.36, piano, 0.80, HERO[:5]); pad(GM, 0, w['raise'] + 0.2, 0.36, 900, 0.3); march(0.1, w['raise'], 0.62, 0.45); pad(D7, w['raise'], w['snap'] - 0.02, 0.50, 2100, 0.7, 0.01, 12); A(Y.rise(1.0, 160, 5000), w['snap'] - 1.02, 0.34, rv=0.15)
    [A(Y.pizz(n, 0.5, 0.85), w['nothing'] + t, 0.75, 0.1, 0.3) for n, t in ((58, 0.25), (57, 0.85), (56, 1.35))]; march(w['laugh'], w['hit'] - 0.1, 0.33, 0.7); [A(low(n, 0.2), w['laugh'] + 0.33 * i, 0.70, 0, 0.3) for i, n in enumerate((67, 73, 72, 68))]
    hit(w['fly'] - 0.07, ODD, 1.15, 0.8); A(Y.braam(1.3, 43), w['fly'] - 0.07, 0.80, rv=0.35); pad(CM, w['slide'], w['up'] + 0.2, 0.36, 900, 0.3); tune(w['up'], 0.33, piano, 0.85, HERO[:5]); pad(GM, w['up'], w['again'], 0.46, 1400, 0.3); pad(EB, w['again'] - 0.05, w['many'], 0.50, 1800, 0.2); hit(w['many'] + 0.10, GM, 0.95, 0.4); hit(F1 + 0.04, ODD, 1.0, 0.4)
    tune(w['know'] - 0.25, 0.28, horn, 0.80, HERO[:6]); pad(CM, w['know'] - 0.2, w['know'] + 0.8, 0.52, 1900, 0.1); pad(D7, w['know'] + 0.7, w['len'] + 0.05, 0.55, 2200, 0.3, 0.1, 9); march(w['know'], w['len'], 0.36, 0.7)
    # ---- 5. do not snap
    m.at('s5'); w = K5; run(0, w['hide'], 0.110, [(43, 3)], 0.95); pad(GM, 0, w['hide'], 0.48, 2100, 0.1, 0.1, 10); sneak(w['hide'] + 0.1, w['turn'] - 0.15, 0.20, (55, 58, 62, 58, 56, 58, 61, 58), 0.6); pad(CM, w['hide'], w['ready'], 0.38, 1200, 0.2); pad(D7, w['ready'], w['turn'], 0.50, 2200, 0.8, 0.02, 12)
    A(Y.glass([74, 81], 2.4, 0.05, 1.0, 0.5), w['turn'], 0.50, rv=0.6); beats(w['turn'] + 0.1, w['dont'], 0.72, 0.65); pad([55, 62], w['eyes'], w['shake'], 0.36, 900, 0.3); keys([(74, w['shake'] + 0.05), (70, w['shake'] + 0.45), (67, w['shake'] + 0.9)], 0.75); pad(CM, w['shake'], w['dont'] + 0.1, 0.44, 1200, 0.2); keys([(66, w['dont'] + 0.05)], 0.72); pad(EB, w['wait'], w['knew'], 0.50, 1800, 0.4, 0.05, 6); A(Y.rise(0.9, 180, 5000), w['knew'] - 0.92, 0.32, rv=0.2); hit(w['knew'], EB, 0.80, 1.3, 39); aah([55, 58, 63, 67], w['knew'], w['len'] + 0.2, 0.55, 0.05)
    # ---- 6. since the first day
    m.at('s6'); w = K6; harp([58, 62, 65, 70, 74, 77], 0.0, 0.08, 0.45); pad(EB, 0, w['shout'], 0.42, 1500, 0.3); pad(BB, w['shout'] - 0.05, w['stand'], 0.44, 1600, 0.2); tune(0.35, 0.47, piano, 0.78, HERO); pad(CM, w['stand'], w['enemy'], 0.44, 1600, 0.2); pad(D7, w['enemy'], w['nobody'], 0.46, 1700, 0.2, 0.1, 7); [A(Y.taiko(52, 0.6), w['enemy'] + t, 0.75, 0, 0.3) for t in (0.42, 0.92)]; A(Y.taiko(48, 0.8), w['face'] + 0.12, 0.85, 0, 0.3)
    pad(EB, w['nobody'], w['fake'], 0.48, 1800, 0.3); keys([(70, w['nobody'] + 0.1), (74, w['nobody'] + 0.6), (75, w['nobody'] + 1.1)], 0.62); tune(w['fake'], 0.42, viol, 0.62, HOME[:7]); tune(w['fake'], 0.42, piano, 0.60, HOME[:7]); pad(BB, w['fake'], w['target'], 0.50, 2000, 0.1); aah([53, 58, 62, 65], w['fake'], w['forohm'], 0.44, 0.3); pad(CM, w['target'] - 0.05, w['forohm'], 0.46, 1600, 0.2); pad(EB, w['forohm'] - 0.05, w['len'] + 0.1, 0.48, 1600, 0.2, 0.2)
    # ---- 7. the axe, and the choice
    m.at('s7'); w = K7; pad(ODD, 0, w['swing'], 0.46, 1200, 0.5, 0.1, 6); A(Y.drone(31, 2.6, 0.2, 0.4), 0, 0.6); hit(w['out'], ODD, 0.7, 0.8); A(Y.rise(1.1, 140, 5600), w['hit'] - 1.12, 0.42, rv=0.2); hit(w['hit'], ODD, 1.2, 1.0); A(Y.braam(2.0, 43), w['hit'], 0.95, rv=0.35)
    run(w['tilt'], w['ifsnap'] - 0.05, 0.108, [(43, 3), (39, 4)], 1.0); pad(GM + [67], w['tilt'], w['ifsnap'], 0.55, 2400, 0.2, 0.05, 12); aah([55, 58, 62, 67], w['house'], w['ifsnap'], 0.52, 0.1); hit(w['fall'], CM, 0.9, 0.8, 36)
    [A(Y.bigtick(i % 2 == 0), t, 0.40 + 0.012 * i, 0.1, 0.3) for i, t in grid(w['ifsnap'], w['all'], 0.36)]; beats(w['ifsnap'], w['all'], 0.72, 0.62); pad(EB, w['ifsnap'], w['who'], 0.44, 1300, 0.3); shade(w['foes'], 0.40, 0.40); pad(ODD, w['who'], w['ifnot'], 0.46, 1500, 0.3, 0.1, 7); tune(w['kla'] - 0.1, 0.30, piano, 0.75, HERO[:5]); pad(CM, w['ifnot'], w['kla'] + 0.1, 0.46, 1500, 0.2); pad(D7, w['kla'], w['len'] - 0.05, 0.55, 2500, 0.7, 0.03, 12); A(Y.rise(1.4, 140, 6000), w['len'] - 1.45, 0.40, rv=0.2)
    # ---- 8. now Ohm stands in front
    m.at('s8'); w = K8; beats(0.05, w['step'], 0.62, 0.6); pad([43, 55, 62], 0, w['step'], 0.42, 900, 0.3); tune(w['step'] - 0.35, 0.26, horn, 0.95, HERO[:6]); march(w['step'], w['snap'] - 0.3, 0.52, 0.85); pad(EB, w['step'], w['hand'], 0.52, 2000, 0.2, 0.1); pad(D7 + [72], w['hand'] - 0.1, w['snap'] - 0.02, 0.56, 2700, 0.3, 0.01, 14)
    hit(w['snap'], BB, 1.1, 0.9, 46); A(Y.glass([74, 82, 86], 2.4, 0.05, 1.2, 0.5), w['snap'] + 0.3, 0.42, rv=0.6); aah([53, 58, 62, 65, 70], w['open'] - 0.2, w['house'], 0.70, 0.4); pad(BB + [65, 70], w['open'] - 0.2, w['house'], 0.58, 2500, 0.4, 0.2); harp([58, 62, 65, 70, 74, 77, 82, 86], w['open'], 0.09, 0.5); hit(w['open'], EB, 0.9, 1.4, 39)
    A(Y.freeze(2.4), w['house'], 0.45, rv=0.4); [A(Y.glass([n, n + 7], 2.4, 0.03, 0.9, 0.5), t, 0.45, 0.2 * (-1) ** i, 0.6) for i, (n, t) in enumerate(((75, w['house']), (77, w['people']), (79, w['fire']), (82, w['still'])))]; pad([51, 58, 63], w['house'], w['tree'] - 0.1, 0.36, 1100, 0.3, 0.2); beats(w['still'], w['tree'] - 0.2, 0.6, 0.5); A(Y.rise(0.9, 160, 5600), w['tree'] - 0.95, 0.36, rv=0.2)
    hit(w['tree'], BB, 1.0, 1.4, 46); tune(w['tree'], 0.36, brass, 0.95, HERO); tune(w['tree'], 0.36, viol, 0.55, HERO, 12); run(w['tree'], w['axe'] - 0.1, 0.12, [(46, 4), (39, 4)], 0.95); aah([58, 62, 65, 70, 74], w['tree'], w['whole'] + 0.4, 0.70, 0.05); pad(EB + [67, 70], w['up'], w['whole'], 0.52, 2700, 0.2); hit(w['whole'], BB, 1.0, 0.6, 46)
    hit(w['axe'] + 0.05, GM, 0.9, 0.5); hit(w['dust'], BB, 1.05, 1.6, 46); A(Y.crash(), w['dust'], 0.40, rv=0.3); harp([94, 89, 86, 82, 77, 74, 70, 65], w['dust'] + 0.1, 0.10, 0.42); pad(EB, w['hand2'] + 0.3, w['len'] + 0.1, 0.44, 1500, 0.4, 0.3)
    # ---- 9. the real one
    m.at('s9'); w = K9; tune(0.10, 0.40, piano, 0.74, HERO[:7]); pad(EB, 0, w['say'], 0.38, 1300, 0.4); pad(CM, w['say'] - 0.05, w['fake'], 0.40, 1200, 0.3); keys([(74, w['now'] + 0.2), (72, w['now'] + 0.8), (67, w['fake'] + 0.0)], 0.62); pad(GM, w['fake'] - 0.05, w['brave'], 0.40, 1100, 0.2); pad(EB, w['brave'] - 0.05, w['front'], 0.46, 1700, 0.3); tune(w['brave'], 0.37, viol, 0.55, HOME); tune(w['brave'], 0.37, piano, 0.62, HOME); pad(FF, w['front'], w['real'], 0.48, 1900, 0.3); aah([53, 57, 60, 65], w['front'], w['real'], 0.42, 0.4)
    hit(w['real'], BB, 0.8, 1.5, 46); tune(w['real'] + 0.02, 0.21, brass, 0.72, HERO); aah([58, 62, 65, 70], w['real'], w['len'] + 0.1, 0.58, 0.05, 0.3); harp([58, 65, 70, 74, 77, 82], w['real'], 0.05, 0.42)
    # ---- 10. somebody has been here since the first second
    m.at('s10'); w = K10; E = TOTAL - SC['s10']; pad([43, 49, 55], 0, w['whisper'], 0.44, 900, 0.5, 0.1, 5); A(Y.drone(31, 4.6, 0.5, 0.6), 0, 0.65); march(w['smile'], w['whisper'], 0.68, 0.45); pad(ODD, w['whisper'], w['you'], 0.42, 1000, 0.3, 0.05, 6); shade(w['whisper'] + 0.3, 0.42, 0.42); hit(w['you'], ODD, 0.95, 0.9); beats(w['you'] + 0.5, w['compass'], 0.60, 0.62); pad(CM, w['you'] + 0.4, w['compass'], 0.44, 1200, 0.3, 0.1, 5)
    [A(Y.bigtick(i % 2 == 0), t, 0.42, 0.1, 0.3) for i, t in grid(w['compass'], w['spin'] - 0.6, 0.18)]; [A(Y.bigtick(i % 2 == 0), t, 0.36, 0.1, 0.3) for i, t in enumerate(w['spin'] - 0.6 + 1.05 * np.linspace(0, 1, 16) ** 1.6)]; pad(ODD, w['compass'], w['branch'], 0.48, 1500, 0.8, 0.05, 9); hit(w['spin'] + 0.42, ODD, 0.75, 0.7); pad([49, 55, 61, 67], w['branch'] - 0.05, w['watch'], 0.52, 2100, 1.2, 0.1, 11); aah([55, 61, 67], w['branch'], w['watch'] + 0.3, 0.50, 0.8); shade(w['there'], 0.46, 0.62)
    hit(w['watch'], ODD, 0.85, 0.9); A(Y.braam(1.6, 43), w['watch'], 0.70, rv=0.35); beats(w['watch'] + 0.5, w['since'] - 0.1, 0.5, 0.6)
    tune(w['since'] + 0.10, 0.36, brass, 0.42, HERO[:6]); parade(w['since'] + 0.10, w['clip'] + 0.35, 0.36, 0.55); shade(w['since'] + 0.12, 0.42, 0.62); pad([49, 55, 61, 66], w['first'], w['eyes'] - 0.05, 0.54, 2600, 1.4, 0.02, 14); A(Y.rise(1.5, 120, 6000), w['eyes'] - 1.52, 0.46, rv=0.15)
    hit(w['eyes'], ODD, 1.15, 1.0); A(Y.braam(1.4, 43), w['eyes'], 0.95, rv=0.4); A(Y.glass([78, 79], 1.6, 0.02, 0.6, 0.6), w['eyes'] + 0.05, 0.45, rv=0.6)
    return m.out()


# ================================================================ sound effects
def finger_snap():
    x = np.zeros(int(0.5 * SR), np.float32); S.place(x, Y.snap(), 0.0, 1.0); S.place(x, S.bandpass(S.noise(0.12), 1700, 3) * S.env_exp(int(0.12 * SR), 0.014), 0.001, 0.9); S.place(x, S.sine(S.glide(300, 90, 0.2), 0.2) * S.env_exp(int(0.2 * SR), 0.05), 0.0, 0.8); return S.norm(x, 0.95)


def dry_snap():
    """The same gesture without any power: a small, thin click."""
    return S.norm(S.highpass(Y.snap(), 900), 0.8)


def dome(dur=2.0):
    """The circle opens: a soft deep push, then a ringing hum that hangs."""
    n = int(dur * SR); t = np.arange(n) / SR; x = 0.8 * np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t / 0.25) + 58) / SR) * np.exp(-t / 0.5) + 0.25 * (np.sin(2 * np.pi * 392 * t) + np.sin(2 * np.pi * 587.5 * t + 1) + 0.6 * np.sin(2 * np.pi * 784 * t)) * (1 - np.exp(-t / 0.08)) * np.exp(-t / 0.7) * (1 + 0.3 * np.sin(2 * np.pi * 7 * t)); w = S.whoosh(min(dur, 0.8), 250, 4200); x[:len(w)] += 0.6 * w; return (x / np.abs(x).max() * env(n, 0.003, 0.2)).astype(np.float32)


def chop(seed=1):
    """An axe goes into very old wood: a dull blow, a crack, splinters."""
    x = np.zeros(int(1.6 * SR), np.float32); r = np.random.default_rng(seed); S.place(x, S.thud(0.6), 0, 1.0); S.place(x, S.impact(1.4, 1.0), 0, 0.9); S.place(x, X.cracks(0.8, seed + 3), 0.01, 0.8); S.place(x, S.bandpass(S.noise(0.10), 900, 1.2) * S.env_exp(int(0.10 * SR), 0.02), 0, 0.9); [S.place(x, Y.clunk(r.uniform(0.9, 1.9), 0.25), r.uniform(0.15, 0.9), r.uniform(0.08, 0.25)) for _ in range(9)]; return S.norm(x, 0.95)


def groan(dur=2.4, f=72, seed=3):
    """A giant tree leans over: slow, deep creaking."""
    n = int(dur * SR); y = np.zeros(n + SR, np.float32); r = np.random.default_rng(seed)
    for i, h in enumerate(np.arange(0, dur - 0.2, 0.34)): S.place(y, X.creak(0.8, f * r.uniform(0.8, 1.5), seed + i), h + r.uniform(0, 0.1), r.uniform(0.4, 1))
    x = y[:n] + 1.6 * S.lowpass(y, 260)[:n]; return (x / np.abs(x).max() * env(n, 0.1, 0.3)).astype(np.float32)


def scream(dur=1.6, seed=4, voices=16):
    """Frightened people far and near: voices that slide up and break off, not one of them alone."""
    n = int(dur * SR); y = np.zeros(n + SR, np.float32); r = np.random.default_rng(seed)
    for _ in range(voices):
        L = int(r.uniform(0.45, 0.9) * SR); t = np.arange(L) / SR; T = L / SR; f0 = r.uniform(300, 620); f = f0 * (1 + 0.35 * np.sin(np.pi * np.minimum(1, t / T * 1.3)) + 0.025 * np.sin(2 * np.pi * r.uniform(5, 8) * t)); v = S.lowpass(((np.cumsum(f) / SR) % 1 * 2 - 1).astype(np.float32), 3400); v = S.bandpass(v, r.uniform(850, 1250), 1.1) + 0.5 * S.bandpass(v, r.uniform(2300, 2900), 2.2); S.place(y, (v * env(L, 0.06, 0.25)).astype(np.float32), r.uniform(0, max(0.05, dur - T)), r.uniform(0.25, 1))
    x = y[:n]; return (x / np.abs(x).max() * env(n, 0.05, 0.3)).astype(np.float32)


def laugh(seed=1):
    """The hunter laughs: ho, ho, ho, very low."""
    x = np.zeros(int(1.7 * SR), np.float32); [S.place(x, Y.roar(0.26, 86 - 5 * i, seed + i), 0.21 * i, 1 - 0.09 * i) for i in range(6)]; return S.norm(S.lowpass(x, 1500), 0.9)


def flutter(dur, rate=9.0, seed=2):
    """Huge soft wings."""
    n = int(dur * SR); t = np.arange(n) / SR; x = S.bandpass(S.noise(dur + 0.01)[:n], 260, 0.8) * (0.15 + np.maximum(0, np.sin(2 * np.pi * rate * t)) ** 3); return (x / np.abs(x).max() * env(n, 0.1, 0.1)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]; FS = finger_snap()
    def steps(times, g, pan=0.0, rv=0.15): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def snap(t, g=0.0, pan=0.0): P(FS, t, g, pan, 0.55)
    def swing(t, g, d=0.55): P(S.whoosh(d, 160, 1500), t - d * 0.7, g, 0, 0.25); P(H1.flames(d + 0.2, 7), t - d * 0.6, g - 7, 0, 0.2)
    fire = H1.flames(4.0, 5)
    # 1
    b.at('s1'); w = K1; bed(Wi, 0, w['len'], -21, 0.05, 0.3); P(Y.cheer(2.6, 26, 8, 0.02), 0, -9, 0, 0.3); snap(0.50, -7); P(dome(1.2), 0.55, -11, -0.3, 0.45); P(S.shimmer(1.2, 1500, 50, 4), 0.72, -13, -0.3, 0.45); P(X.rustle(0.5, 3), w['none'], -14); P(X.rustle(0.4, 4), w['because'], -17); snap(w['snap'], 1); P(dome(1.8), w['snap'] + 0.05, -8, 0, 0.45); P(S.whoosh(0.5, 400, 2400), w['behind'] - 0.35, -16, 0, 0.35)
    P(S.impact(1.6, 1.0), w['secret'] - 0.05, -2, 0, 0.35); bed(fire, w['secret'], w['die'], -10, 0.05, 0.2); swing(w['secret'] + 0.35, -9, 0.7); P(groan(2.4, 70, 3), w['die'] - 0.35, -4, 0, 0.35); P(scream(1.8, 4), w['die'], -10, 0, 0.35); P(X.cracks(0.9, 5), w['die'], -9, 0.2, 0.3); P(S.rumble_rise(1.2), w['len'] - 1.3, -10, 0, 0.3)
    # 2
    b.at('s2'); w = K2; P(S.whoosh(0.5, 2200, 300), -0.15, -15, 0, 0.35); bed(Wi, 0, w['len'], -23, 0.2, 0.3); [P(X.bird(k, 2 + k), t, -19, p, 0.4) for t, p, k in ((0.3, -.5, 1), (1.2, .5, 2))]; bed(M, 0, w['monster'], -25, 0.2, 0.2); P(flutter(1.9, 8), w['monster'], -5, 0.2, 0.3); P(S.screech(0.9), w['monster'] + 0.15, -13, 0.3, 0.45); P(scream(1.6, 6), w['comes'], -12, 0, 0.3); steps(np.arange(w['step'], w['block'] - 0.1, 0.15), -8); P(S.whoosh(0.4, 400, 2400), w['block'] - 0.35, -13); P(S.thud(0.4), w['block'], -8, 0, 0.3); P(X.rustle(0.4, 6), w['block'], -13); bed(flutter(3.0, 7), w['block'], w['ohm'], -13, 0.2, 0.2)
    P(S.impact(1.1, 0.7), w['shout'], -7, 0, 0.35); P(X.rustle(0.4, 5), w['shout'] + 0.1, -13); snap(w['snap'], 0); P(dome(1.6), w['snap'] + 0.05, -8, 0, 0.4); bed(flutter(1.4, 8), w['behind'], w['gone'], -12, 0.1, 0.1); P(S.screech(0.7), w['behind'] + 0.2, -16, 0, 0.45); P(Y.suck(0.8, True), w['gone'] - 0.72, -8, 0, 0.35); P(S.pop(700, 160, 0.14), w['gone'] + 0.05, -8, 0, 0.5); P(S.shimmer(1.6, 1500, 70, 9), w['gone'] + 0.05, -10, 0, 0.45); P(Y.cheer(4.2, 30, 8), w['crowd'] - 0.1, -4, 0, 0.25); steps(np.arange(w['crowd'], w['lift'], 0.10), -13); [P(S.whoosh(0.35, 300, 1200), w['lift'] + t, -16, 0, 0.2) for t in (0.0, 0.68, 1.36)]; bed(M, w['never'] + 0.6, w['len'], -24, 0.4, 0.2); P(X.rustle(0.3, 8), w['think'] + 0.35, -20)
    # 3
    b.at('s3'); w = K3; [P(X.creak(0.6, 320 - 40 * (i % 2), 7 + i), t, -14 - i % 2, 0.2 * (-1) ** i, 0.3) for i, t in enumerate((0.1, 0.65, 1.2))]; steps((0.05, 0.6, 1.15, 1.7), -13); P(X.bird(2, 3), 0.5, -20, 0.5, 0.4); P(S.whoosh(0.85, 3200, 260), w['land'] - 0.85, -4, 0, 0.2); P(H1.flames(0.9, 3), w['land'] - 0.85, -9, 0, 0.2); P(S.impact(2.0, 1.2), w['land'], -2, 0, 0.35); P(X.cracks(0.9, 5), w['land'] + 0.03, -5, 0, 0.25); P(scream(1.6, 9), w['hunter'] + 0.4, -12, 0, 0.3); bed(fire, w['land'], w['sun'], -13, 0.05, 0.4)
    [P(S.tick(), t, -14, 0.1, 0.3) for t in w['look'] + 1.3 * np.linspace(0, 1, 12) ** 1.7]; P(X.rustle(0.4, 12), w['look'] - 0.05, -15); swing(w['dare'] + 0.35, -8, 0.7); P(Y.roar(1.0, 48, 5), w['duel'] - 0.1, -10, 0, 0.4); P(S.impact(1.1, 0.7), w['duel'], -8, 0, 0.35); bed(Wi, w['sun'], w['len'], -17, 0.3, 0.2); P(H1.flames(1.0, 8), w['sun'] + 0.1, -13); P(chop(4), w['fell'] + 0.45, -5, 0, 0.3); P(groan(1.6, 90, 8), w['fell'] + 0.6, -12, 0, 0.35); bed(M, w['people'], w['len'], -19, 0.2, 0.2); P(S.whoosh(1.6, 1800, 200), w['drop'] - 0.1, -9, 0, 0.4); P(scream(1.3, 13), w['drop'] + 0.1, -15, 0, 0.45)
    # 4
    b.at('s4'); w = K4; steps(np.arange(0.12, w['raise'], 0.47), -7, 0, 0.3); bed(Wi, 0, w['laugh'], -17, 0.2, 0.3); P(X.rustle(0.3, 5), w['raise'], -13); P(dry_snap(), w['snap'], -3, 0, 0.35); P(X.cricket(1.3, 5), w['nothing'] + 0.35, -17, 0.3, 0.35); [P(dry_snap(), w['nothing'] + t, -9, 0.1, 0.3) for t in (0.95, 1.35)]; P(laugh(3), w['laugh'], -3, 0, 0.4); swing(w['fly'] - 0.06, -3, 0.5); P(S.impact(1.6, 1.0), w['fly'] - 0.07, -3, 0, 0.35); P(H1.clang(420, 0.8, 9, 0.2), w['fly'] - 0.07, -12, 0, 0.3); P(S.whoosh(0.7, 1400, 300), w['fly'], -10, -0.2, 0.3); P(S.thud(0.6), w['slide'], -4, -0.3, 0.35); P(X.cracks(0.6, 6), w['slide'] + 0.02, -8, -0.3, 0.25); P(scream(1.2, 15), w['fly'] + 0.1, -15, 0, 0.35)
    steps((w['up'] + 0.55, w['up'] + 1.05), -10); P(X.rustle(0.5, 9), w['up'] + 0.1, -13); swing(w['many'] + 0.12, -5, 0.4); P(S.impact(1.0, 0.8), w['many'] + 0.10, -2, 0, 0.3); P(S.thud(0.4), F1 - 0.18, -6, 0.2, 0.3); swing(F1 + 0.06, -5, 0.4); P(S.impact(1.0, 0.8), F1 + 0.04, -2, 0, 0.3); P(S.thud(0.4), w['know'] - 0.2, -6, -0.2, 0.3); steps((w['know'] - 0.05, w['know'] + 0.2), -8); bed(fire, w['know'], w['len'], -13, 0.2, 0.2); hearts((w['know'] + 0.5, w['know'] + 1.2), -10)
    # 5
    b.at('s5'); w = K5; steps(np.arange(0.02, w['hide'] - 0.05, 0.16), -6); P(S.whoosh(0.4, 400, 2200), w['hide'] - 0.3, -12); P(S.thud(0.35), w['hide'] + 0.05, -10, 0, 0.3); P(X.rustle(0.35, 4), w['raise'], -13); bed(fire, 0, w['turn'], -20, 0.2, 0.4); P(X.rustle(0.4, 7), w['turn'] - 0.05, -14, 0, 0.3); hearts(np.arange(w['turn'] + 0.1, w['dont'], 0.72), -6); [P(X.rustle(0.25, 20 + i), w['shake'] + 0.05 + 0.3 * i, -18, 0.3 * (-1) ** i, 0.3) for i in range(4)]; bed(Wi, w['turn'], w['len'], -19, 0.4, 0.2); P(S.whoosh(0.6, 300, 1800), w['wait'] - 0.2, -14, 0, 0.35); P(S.impact(1.2, 0.7), w['knew'], -8, 0, 0.4)
    # 6
    b.at('s6'); w = K6; P(S.whoosh(0.8, 2600, 300), -0.2, -11, 0, 0.45); P(S.shimmer(1.2, 1200, 30, 14), 0.0, -16, 0, 0.5); [P(X.bird(k, 2 + k), t, -22, p, 0.4) for t, p, k in ((0.5, -.4, 1), (2.6, .5, 3))]; snap(w['day1'] - 0.2, -9); P(S.impact(0.9, 0.5), w['shout'], -10, 0, 0.35); P(X.rustle(0.4, 5), w['stand'] + 0.2, -13); steps((w['stand'], w['stand'] + 0.25), -11)
    [(P(S.whoosh(0.28, 900, 4200), w['enemy'] + t - 0.22, -8, p, 0.25), P(H1.clang(1300 + 200 * i, 0.5, 30 + i, 0.2), w['enemy'] + t, -11, p, 0.3), P(S.thud(0.25), w['enemy'] + t, -9, p, 0.2)) for i, (t, p) in enumerate(((0.42, -.4), (0.92, .4)))]; P(Y.clunk(1.1, 0.4), w['face'] + 0.12, -7, 0, 0.3); P(S.whoosh(0.6, 1800, 300), w['fake'] - 0.3, -13, 0, 0.4); bed(Wi, w['fake'], w['len'], -18, 0.4, 0.3); hearts((w['target'] + 0.1, w['target'] + 0.95), -11)
    # 7
    b.at('s7'); w = K7; bed(Wi, 0, w['len'], -14, 0.2, 0.2); P(Y.lamp_off(), w['out'], -4, 0, 0.45); P(S.whoosh(1.0, 900, 120), w['out'] - 0.3, -12, 0, 0.4); bed(fire, w['out'], w['hit'], -9, 0.2, 0.05); swing(w['hit'], -2, 1.0); P(chop(7), w['hit'], -1, 0, 0.35); P(S.impact(2.0, 1.2), w['hit'], -5, 0, 0.4); P(groan(3.6, 64, 5), w['tilt'] - 0.4, -1, 0, 0.35); P(scream(2.2, 21), w['tilt'] + 0.2, -8, 0, 0.3); [P(Y.clunk(0.8 + 0.2 * (i % 3), 0.4), w['tilt'] + 0.3 + 0.24 * i, -13, 0.5 * np.sin(2 * i), 0.3) for i in range(6)]
    P(X.tear(1.2, 1.1, 5), w['house'] + 0.1, -7, 0, 0.3); P(S.impact(1.4, 0.9), w['house'] + 0.72, -4, 0, 0.35); P(X.cracks(0.9, 11), w['house'] + 0.72, -6, 0, 0.3); P(S.whoosh(1.2, 1500, 160), w['fall'] - 0.1, -7, 0, 0.4); P(scream(1.0, 23), w['fall'], -14, 0, 0.4); P(groan(4.5, 58, 13), w['ifsnap'], -13, 0, 0.35); hearts(np.arange(w['ifsnap'] + 0.1, w['len'] - 0.3, 0.72), -7); [P(Y.sparkle(0.5, 2400, 8, 40 + i), w['foes'] + 0.28 * i, -19, 0.6 * (-1) ** i, 0.5) for i in range(4)]; P(scream(1.4, 25), w['all'] - 0.1, -9, 0, 0.3); P(X.cracks(0.9, 17), w['all'] + 0.4, -8, 0, 0.3)
    # 8
    b.at('s8'); w = K8; bed(Wi, 0, w['snap'], -14, 0.1, 0.03); P(groan(3.4, 60, 17), 0, -10, 0, 0.35); steps((0.35, 0.95, w['step'] - 0.1, w['step'] + 0.45), -5, 0, 0.35); P(X.rustle(0.4, 5), w['hand'] - 0.2, -11); snap(w['snap'], 4); P(S.impact(2.0, 1.2), w['snap'] + 0.03, -2, 0, 0.5); P(dome(3.0), w['snap'] + 0.35, 0, 0, 0.5); P(S.whoosh(1.4, 220, 3600), w['open'] - 0.2, -6, 0, 0.35); P(S.shimmer(2.0, 1300, 60, 7), w['open'] + 0.2, -13, 0, 0.5)
    P(Y.freeze(2.6), w['house'] - 0.05, -4, 0, 0.4); [P(Y.ice(0.8, 30 + i), t, -11, 0.4 * (-1) ** i, 0.4) for i, t in enumerate((w['house'], w['people'], w['fire'], w['still']))]; hearts((w['still'] + 0.1, w['still'] + 0.7), -9); P(S.rumble_rise(1.0), w['tree'] - 0.9, -7, 0, 0.3); P(groan(2.8, 80, 23), w['tree'], -5, 0, 0.35); [P(Y.clunk(0.9 + 0.15 * i, 0.4), w['tree'] + 0.3 + 0.28 * i, -10, 0.6 * (-1) ** i, 0.3) for i in range(8)]; P(S.shimmer(2.2, 1100, 70, 11), w['tree'], -12, 0, 0.5); P(S.impact(1.8, 1.1), w['whole'], -3, 0, 0.4)
    [P(Y.ice(0.5, 60 + i), w['axe'] + 0.1 * i, -8, 0.3 * (-1) ** i, 0.3) for i in range(4)]; P(H1.clang(300, 1.0, 41, 0.2), w['axe'], -9, 0, 0.35); P(Y.glass_break(2.0, 200, 12), w['dust'], -4, 0, 0.45); P(S.impact(1.4, 0.8), w['dust'], -5, 0, 0.4); P(Y.sparkle(2.2, 1700, 70, 5), w['dust'] + 0.1, -13, 0, 0.5); P(S.thud(0.6), w['hand2'] + 0.95, -5, 0, 0.35)
    # 9
    b.at('s9'); w = K9; bed(Wi, 0, w['len'], -23, 0.4, 0.3); [P(X.cricket(1.4, 3 + i), 0.3 + 2.4 * i, -27, 0.5 * (-1) ** i, 0.3) for i in range(3)]; [P(X.rustle(0.16, 30 + i), 0.55 + 0.18 * i, -19, -0.1, 0.2) for i in range(6)]; bed(M, w['now'], w['shake'], -26, 0.3, 0.2); P(X.rustle(0.3, 5), w['brave'] + 0.4, -17); P(X.rope(0.24, 8), w['front'] + 0.35, -14); P(X.rustle(0.5, 9), w['front'] + 0.4, -13); steps((w['front'] + 0.75, w['front'] + 1.0), -11); P(Y.cheer(3.0, 34, 8, 0.05), w['real'], -2, 0, 0.25); P(S.pop(500, 1100, 0.08), w['real'] + 0.1, -12, 0.3, 0.3); P(S.pop(600, 1300, 0.08), w['real'] + 0.25, -13, -0.3, 0.3)
    # 10
    b.at('s10'); w = K10; E = TOTAL - SC['s10']; bed(Wi, 0, w['since'], -15, 0.3, 0.05); P(laugh(9), 0.3, -11, 0, 0.4); hearts((w['whisper'] + 0.2, w['whisper'] + 1.1, w['notkill'] + 0.9), -10); P(S.impact(1.2, 0.7), w['you'], -6, 0, 0.4); hearts((w['you'] + 0.6, w['someone'] + 0.1), -7); P(X.rustle(0.4, 12), w['compass'] - 0.05, -13)
    [P(S.tick(), t, -9, 0.1, 0.3) for t in w['spin'] - 0.75 + 1.15 * np.linspace(0, 1, 18) ** 1.7]; P(S.bell(1760, 0.8), w['spin'] + 0.42, -13, 0, 0.5); P(S.whoosh(1.2, 200, 1600), w['branch'] + 0.2, -11, 0, 0.45); [P(X.creak(0.8, 180 + 30 * i, 50 + i), w['there'] + 0.4 + 1.0 * i, -15, 0.3, 0.45) for i in range(3)]; P(X.rustle(0.8, 21), w['shadow'], -12, 0.3, 0.45); P(X.rustle(0.8, 23), w['watch'] + 0.1, -10, 0, 0.35); P(S.impact(1.3, 0.8), w['watch'], -8, 0, 0.4)
    P(Y.suck(0.6, True), w['since'] - 0.55, -6, 0, 0.3); P(S.whoosh(0.7, 3400, 300), w['since'] - 0.08, -5, 0, 0.3); P(Y.cheer(1.6, 26, 8, 0.02), w['since'] + 0.2, -16, 0, 0.4); P(S.whoosh(1.2, 240, 2600), w['clip'] - 0.4, -8, 0, 0.35); bed(Wi, w['clip'] + 0.5, E, -13, 0.1, 0.4); P(S.rumble_rise(1.2), w['eyes'] - 1.2, -9, 0, 0.3); P(S.impact(1.8, 1.2), w['eyes'], -4, 0, 0.45); P(S.shimmer(0.9, 2200, 20, 60), w['eyes'], -12, 0, 0.5)
    return b.out()


def main():
    t0 = time.time(); vo = H0.narration(CUES); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx); mu, fx = jm.result(), js.result()
    mu = np.tanh(mu / 2.1) * 2.1                                                                    # rounds off a few tall drum peaks, so that the music lies as high under the voice as in the other episodes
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
