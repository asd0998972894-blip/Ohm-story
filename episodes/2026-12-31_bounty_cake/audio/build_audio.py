"""Bounty cake: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-31_bounty_cake/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/bounty_cake/vo_cues.js + times.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock); the key moments come from times.js, the same ones the pictures use.
New music for this episode: "Mali's skip" (do re mi SOL, do re mi LA ...). On a music box in C major it is the little sister; in C minor, on brass at full speed,
it is the whole town hunting Ohm. It is the SAME tune on purpose: the hunt was her birthday game all along. It is an original tune, not any known birthday song.
Helpers (Bus, narration, mend ...) come from the dragon episode, thunder(), clang() and under() from the hero 100 episode; no tune of another episode is used.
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
ENG = ROOT / 'engine/episodes/bounty_cake'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, [1,2,3,4,5,6,7,8,9,10,11].map((i) => k['K' + i])]))"]))
K1, K2, K3, K4, K5, K6, K7, K8, K9, K10, K11 = KS
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N
SKIP = [(0, 72, .5), (.5, 74, .5), (1, 76, 1), (2, 67, 1), (3, 72, .5), (3.5, 74, .5), (4, 76, 1), (5, 69, 1), (6, 74, .5), (6.5, 76, .5), (7, 77, .5), (7.5, 76, .5), (8, 74, 1), (9, 72, 2)]     # Mali, C major
HUNT = [(b, {76: 75, 69: 68}.get(n, n), d) for b, n, d in SKIP]                                      # the hunters, the same tune in C minor


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn, Cl = S.kick(), S.hat(), S.snare(), S.clap()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def aah(ch, t0, t1, g=0.5, a=0.3, r=0.4): A(Y.choir(ch, max(0.3, t1 - t0), 'a', a, r), t0, g, rv=0.55)
    def tune(t0, q, inst, g=0.9, notes=HUNT, up=0, ring=1.0, pan=0.1, to=99): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.35) for b, n, d in notes if t0 + b * q < to - 0.05]
    def hit(t, ch, g=1.0, dur=1.2, low=36): A(Y.horns([low + 12] + ch[:3], dur, 2100, 0.01, 0.35), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.75 * g, rv=0.35); A(Y.taiko(42, 1.4), t, 1.0 * g, rv=0.35); A(Y.drone(low, dur, 0.02, 0.4), t, 0.5 * g)
    def band(t0, t1, q, bars, g=1.0, drums=1.0, bright=2600):                                       # a cheeky chase band: bass on the beat, plucks and short strings off the beat; bars = [(root, third)], four beats each
        for i, t in grid(t0, t1, q / 2):
            b = i // 2; r, th = bars[(b // 4) % len(bars)]; off = i % 2
            if not off:
                A(S.bass(r - 12 + (0, 7, 12, 7)[b % 4], q * 0.8, 700), t, 0.55 * g, 0, 0.03); A(Y.taiko(52 if b % 2 == 0 else 64, 0.4), t, 0.42 * g, 0, 0.2)
                if drums: A(K if b % 2 == 0 else Sn, t, (0.72 if b % 2 == 0 else 0.46) * g * drums, 0, 0.08)
            else:
                for j, n in enumerate((r + 12, r + 12 + th, r + 19)): A(Y.spicc(n, 0.12, 0.8, bright), t, 0.40 * g, -0.4 + 0.4 * j, 0.14)
                A(Y.pizz(r + 24 + (0, th, 7, th)[b % 4], 0.3, 0.7), t, 0.5 * g, 0.35, 0.2)
            if drums: A(Ht, t, (0.24 if off else 0.13) * g * drums, 0.4)
    def sneak(t0, t1, q, ns, g=0.7): [A(Y.pizz(ns[i % len(ns)], 0.35, 0.8), t, g, 0.25 * (-1) ** i, 0.25) for i, t in grid(t0, t1, q)]
    def harp(ns, t, d=0.07, g=0.5): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def beats(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def keys(ns, g=0.7, d=2.2): [A(Y.piano(n, d, 0.5), t, g, 0.1, 0.45) for n, t in ns]
    def rise(t, d=0.8, g=0.36): A(Y.rise(d, 180, 5200), t - d, g, rv=0.2)
    piano = lambda n, d: Y.piano(n, max(1.4, d), 0.5)
    low = lambda n, d: Y.horns([n - 24, n - 12], d, 1700, 0.04, 0.10)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2500, 0.02, 0.07, 0.95)
    pz = lambda n, d: Y.pizz(n, 0.35, 0.8)
    box = lambda n, d: Y.box(n, d)
    Cm, Ab, Fm, G7, Bb, Eb = [48, 55, 60, 63], [44, 56, 60, 63], [41, 53, 60, 65], [43, 55, 59, 65], [46, 53, 58, 62], [51, 58, 63, 67]
    CC, FF, GG, Am, Dm, Em = [48, 55, 60, 64], [41, 53, 60, 65], [43, 55, 62, 67], [45, 52, 60, 64], [50, 57, 62, 65], [40, 52, 59, 67]
    ODD = [48, 54, 60, 66]                                                                          # C and F sharp: trouble
    MIN, MIN2, MAJ = [(48, 3), (44, 4), (41, 3), (43, 4)], [(48, 3), (46, 4)], [(48, 4), (45, 3), (41, 4), (43, 4)]
    # ---- 1. a hundred million
    m.at('s1'); w = K1; hit(0.04, Cm, 0.9, 0.8); band(0.15, w['all'] - 0.1, 0.30, [(48, 3)], 0.72, 0.6); tune(0.15, 0.30, low, 0.62, to=w['all']); hit(w['price'], Cm, 0.8, 0.6); rise(w['all'], 0.7); band(w['all'], w['night'], 0.215, MIN2, 1.05); tune(w['all'], 0.215, brass, 0.62); pad(Cm + [67], w['all'], w['night'], 0.5, 2400, 0.1, 0.1, 10); hit(w['ohm'], Cm, 0.8, 0.5)
    sneak(w['night'], w['just'], 0.24, [60, 55, 63, 55], 0.62); pad(Ab, w['night'], w['just'], 0.36, 1000, 0.2); pad(CC, w['just'] - 0.05, w['go'], 0.42, 1500, 0.1, 0.1); tune(w['just'] + 0.05, 0.26, box, 0.85, SKIP, 12, 1.8, to=w['go']); hit(w['go'], Cm, 0.9, 0.5); harp([60, 63, 67, 72, 75, 79, 84], w['go'], 0.04, 0.5); band(w['go'] + 0.1, w['len'] - 0.02, 0.215, [(48, 3)], 1.0)
    # ---- 2. a promise, and the rule of the cake
    m.at('s2'); w = K2; [A(Y.bigtick(i % 2 == 0), t, 0.55, 0.1, 0.3) for i, t in grid(0.05, w['mali'], 0.5)]; pad(Cm, 0, w['mali'], 0.42, 1100, 0.1, 0.1); harp([84, 79, 76, 72, 67], w['mali'] - 0.05, 0.05, 0.4)
    tune(w['mali'] + 0.05, 0.30, box, 0.72, SKIP, 12, 1.8, to=w['late']); pad(CC, w['mali'], w['gone'] + 0.1, 0.40, 1300, 0.2); pad(Am, w['gone'], w['late'] + 0.1, 0.42, 1100, 0.2); pad(FF, w['late'], w['two'] + 0.7, 0.42, 1100, 0.2); pad(GG, w['two'] + 0.6, w['year'], 0.42, 1200, 0.2, 0.2); keys([(76, w['late'] + 0.05), (72, w['late'] + 0.5), (69, w['two'] + 0.05), (67, w['two'] + 0.6)], 0.7); pad(CC, w['year'], w['but'], 0.48, 1700, 0.2, 0.15); tune(w['year'] + 0.05, 0.32, piano, 0.74, SKIP, to=w['but'])
    sneak(w['but'], w['big'] - 0.1, 0.23, [48, 60, 55, 60, 51, 60, 54, 60], 0.75); pad(Cm, w['but'], w['big'], 0.32, 900, 0.3); rise(w['splat'], 0.9, 0.3); pad(ODD, w['big'], w['splat'], 0.46, 2000, 0.6, 0.02, 11); hit(w['splat'], ODD, 0.7, 0.5); [A(brass(n, 0.26), w['splat'] + 0.25 + 0.22 * i, 0.42, 0.1, 0.25) for i, n in enumerate((67, 66, 65, 64))]
    band(w['tonight'], w['len'], 0.24, [(48, 3)], 0.72, 0.7); tune(w['tonight'], 0.24, pz, 0.8, to=w['len'])
    # ---- 3. the market
    m.at('s3'); w = K3; band(0, w['drop'], 0.24, [(48, 3)], 0.8, 0.8); rise(w['drop'], 0.6); hit(w['drop'], Cm, 1.0, 0.7); hit(w['drop'] + 0.45, ODD, 0.7, 0.4); band(w['up'] - 0.25, w['snap'], 0.205, MIN2, 1.05); tune(w['up'] - 0.25, 0.205, brass, 0.64, to=w['snap']); hit(w['kick'], Cm, 0.75, 0.4); hit(w['right'], Fm, 0.75, 0.4)
    A(Y.glass([72, 79, 84], 2.4, 0.03, 0.9, 0.5), w['open'], 0.5, rv=0.55); pad(CC + [67, 71], w['snap'] + 0.1, w['noone'] + 1.6, 0.46, 1900, 0.3, 0.3); aah([60, 64, 67, 71], w['open'], w['noone'] + 0.8, 0.42, 0.3); harp([60, 64, 67, 71, 72, 76, 79, 83, 84], w['open'], 0.08, 0.45); tune(w['rule'] + 0.1, 0.30, X.flute, 0.42, SKIP, 12, 0.9, to=w['float']); hit(w['noone'] + 0.55, CC, 0.55, 0.8)
    def oom(t0, t1, q, g=0.7, chords=((48, 4), (41, 4), (43, 4), (48, 4))):                          # a lazy waltz: oom pah pah
        for i, t in grid(t0, t1, q): r, th = chords[(i // 3) % len(chords)]; [A(Y.pizz(n, 0.35, 0.75), t, g * (0.9 if i % 3 == 0 else 0.5), p, 0.25) for n, p in (((r, 0), (r + 12, 0)) if i % 3 == 0 else ((r + 12 + th, -.3), (r + 19, .3)))]
    oom(w['float'], w['walk'], 0.25, 0.75); tune(w['float'], 0.25, lambda n, d: Y.pizz(n, 0.3, 0.6), 0.55, SKIP, 12, to=w['walk']); oom(w['walk'], w['buy'], 0.28, 0.7); A(Y.whistle([(n + 12, b * 0.28, d * 0.28 * 0.92) for b, n, d in SKIP[:9]], 0.7), w['walk'] + 0.05, 0.42, 0.15, 0.4); oom(w['buy'], w['len'], 0.28, 0.6, ((41, 4), (43, 4))); keys([(84, w['candle']), (88, w['candle'] + 0.25), (91, w['candle'] + 0.5)], 0.5)
    # ---- 4. the roofs
    m.at('s4'); w = K4; band(0, w['crowd'], 0.215, [(48, 3)], 0.95); hit(w['crowd'], Cm, 0.9, 0.5); band(w['crowd'] + 0.1, w['ring'], 0.19, MIN, 1.1); tune(w['crowd'] + 0.1, 0.19, brass, 0.66, to=w['ring']); pad(Cm + [67, 72], w['crowd'], w['ring'], 0.52, 2700, 0.1, 0.1, 13); pad([48, 54, 60, 63, 66], w['ring'], w['snap'], 0.56, 2300, 0.5, 0.02, 14); rise(w['snap'], 1.0, 0.4); [A(Y.taiko(48, 0.5), t, 0.4 + 0.05 * i, 0, 0.25) for i, t in enumerate(np.arange(w['ring'] + 0.2, w['snap'] - 0.1, 0.16))]
    hit(w['snap'], Cm, 0.8, 0.4); hit(w['boom'], Ab, 1.15, 1.4); A(Y.braam(1.8, 36), w['boom'], 0.8, rv=0.35); A(Y.crash(), w['boom'], 0.4, rv=0.3); aah([56, 60, 63, 68], w['boom'], w['but'], 0.5, 0.1); band(w['blow'], w['but'] - 0.1, 0.215, [(44, 4)], 0.7, 0.6)
    A(S.sad_trombone(), w['but'] + 0.05, 0.34, 0, 0.3); pad(Fm, w['but'], w['one'], 0.38, 1000, 0.3); [A(Y.pizz(n, 0.4, 0.8), w['melt'] + 0.16 * i, 0.6, 0.2 * (-1) ** i, 0.3) for i, n in enumerate((72, 70, 68, 67, 65, 63))]; pad(G7, w['one'], w['len'], 0.36, 1100, 0.2, 0.1); keys([(79, w['one'] + 0.1), (83, w['one'] + 0.5), (84, w['one'] + 0.9)], 0.6)
    # ---- 5. the train
    m.at('s5'); w = K5; hit(w['jump'], Cm, 0.8, 0.4); rise(w['land'], 0.8, 0.3); hit(w['land'], Cm, 1.0, 0.6); band(w['land'] + 0.1, w['wait'], 0.20, [(48, 3)], 0.95); hit(w['big'], ODD, 0.95, 0.8); A(Y.braam(1.6, 36), w['big'], 0.85, rv=0.35); tune(w['wait'], 0.24, low, 0.72, to=w['fist']); pad(ODD, w['big'] + 0.4, w['fist'], 0.44, 1200, 0.3, 0.1, 7); rise(w['hit'], 1.0, 0.4); pad([48, 54, 60, 66, 72], w['fist'], w['hit'], 0.56, 2600, 0.6, 0.02, 14); hit(w['hit'], ODD, 1.05, 0.6)
    A(X.slide_up(330, 1700, 0.8), w['throw'], 0.28, 0, 0.4); A(Y.glass([72, 76, 79, 84], 3.0, 0.2, 0.9, 0.5), w['throw'], 0.5, rv=0.6); aah([60, 64, 67, 72], w['throw'], w['two'] + 0.3, 0.52, 0.4); tune(w['sky'], 0.34, box, 0.8, SKIP[:7], 12, 1.9); pad(CC + [67], w['throw'], w['two'], 0.42, 1500, 0.4); [A(Y.taiko(50, 0.6), t, 0.5 + 0.06 * i, 0, 0.25) for i, t in enumerate(np.arange(w['two'], w['go'] - 0.05, 0.19))]; pad(Cm + [67, 72], w['two'], w['go'], 0.52, 2500, 0.9, 0.02, 12); rise(w['go'], 1.3, 0.42)
    hit(w['go'], Cm, 1.1, 0.6); band(w['go'] + 0.1, w['snap'], 0.185, MIN, 1.15); tune(w['go'] + 0.1, 0.185, brass, 0.72); pad(Cm + [67, 72], w['go'], w['snap'], 0.52, 2800, 0.05, 0.05, 13); [hit(w[k], c, 0.7, 0.3) for k, c in (('p1', Cm), ('p2', Fm), ('p3', G7), ('kick', Cm))]; hit(w['snap'], Cm, 0.9, 0.5); A(Y.glass([79, 84], 1.6, 0.02, 0.8, 0.5), w['snap'] + 0.1, 0.45, rv=0.5)
    pad(G7 + [71], w['small'], w['take'], 0.46, 2300, 0.4, 0.02, 12); rise(w['take'], 0.8, 0.3); A(X.tada((60, 64, 67, 72)), w['take'], 0.75, 0, 0.35); hit(w['take'], CC, 0.8, 0.9); harp([72, 76, 79, 84, 88], w['take'], 0.05, 0.5); keys([(84, w['yes']), (91, w['yes'] + 0.3)], 0.5); band(w['yes'] + 0.1, w['len'], 0.24, [(48, 4)], 0.6, 0.6)
    # ---- 6. the notice
    m.at('s6'); w = K6; band(0, w['stick'], 0.24, [(48, 3)], 0.7, 0.7); [A(brass(n, 0.16), w['stick'] + 0.14 * i, 0.45, 0.1, 0.25) for i, n in enumerate((67, 66))]; sneak(w['read'] - 0.6, w['torn'], 0.29, [60, 63, 67, 66, 60, 63, 68, 67], 0.6); pad(Cm, w['read'] - 0.6, w['torn'], 0.32, 900, 0.4); pad(Ab, w['torn'], w['left'], 0.40, 1100, 0.3); keys([(72, w['torn'] + 0.1), (75, w['half']), (67, w['half'] + 0.5)], 0.6)
    pad(Fm, w['left'], w['bring'], 0.42, 1200, 0.3); sneak(w['catch'], w['home'], 0.29, [60, 62, 63, 65], 0.55); pad(G7, w['bring'], w['home'], 0.46, 1600, 0.4, 0.05, 6); beats(w['home'], w['hill'], 0.42, 0.55); hit(w['home'], Cm, 0.5, 0.6); pad(CC, w['hill'], w['mali'], 0.44, 1500, 0.2, 0.1); tune(w['hill'], 0.30, box, 0.85, SKIP, 12, 1.9, to=w['mali']); hit(w['mali'], ODD, 0.95, 0.9); pad([48, 55, 59, 63], w['mali'], w['but'], 0.48, 1500, 0.2, 0.1, 8)
    pad(ODD, w['but'], w['off'], 0.46, 1500, 0.4, 0.02, 9); tune(w['but'], 0.42, box, 0.6, HUNT, 12, 1.9, to=w['off']); hit(w['off'], ODD, 1.0, 1.4); A(Y.braam(1.7, 36), w['off'], 0.85, rv=0.4); beats(w['off'] + 0.4, w['len'], 0.45, 0.7)
    # ---- 7. number one
    m.at('s7'); w = K7; band(0, w['tower'], 0.185, [(48, 3), (44, 4)], 1.1); tune(0, 0.185, brass, 0.62, to=w['tower']); pad(Cm + [67], 0, w['tower'], 0.5, 2600, 0.1, 0.1, 13); A(Y.tower_bell(98, 5.0), w['tower'], 0.55, rv=0.5); pad([48, 55, 60], w['tower'], w['snap'], 0.42, 900, 0.3, 0.1, 5); aah([48, 55, 60, 63], w['tower'], w['one'] + 0.4, 0.42, 0.5); hit(w['one'], Cm, 1.0, 1.1); A(Y.braam(2.0, 36), w['one'], 0.9, rv=0.35); tune(w['one'] + 0.15, 0.27, low, 0.7, HUNT[:4])
    hit(w['snap'], Cm, 0.85, 0.6); pad(Eb + [70], w['open'], w['but2'], 0.50, 2300, 0.1, 0.1, 10); aah([55, 63, 67, 70], w['open'], w['but2'], 0.45, 0.1); A(Y.glass([79, 86], 1.4, 0.3, 0.3, 0.5), w['but2'], 0.4, rv=0.6); pad([60, 66], w['draw'], w['cut'] - 0.12, 0.40, 2600, 0.6, 0.01, 15)
    hit(w['cut'] + 0.45, ODD, 1.05, 1.1); A(Y.braam(2.0, 35), w['cut'] + 0.45, 0.85, rv=0.35); A(Y.drone(36, 4.0, 0.8, 0.8), w['two'], 0.6); pad(ODD, w['two'], w['never'], 0.40, 1000, 0.4, 0.3, 5); beats(w['two'] + 0.5, w['len'] - 0.4, 0.75, 0.6); pad([44, 51, 60, 63], w['never'], w['ohm'], 0.44, 1200, 0.4); pad([43, 55, 59, 62, 65], w['ohm'], w['len'] + 0.05, 0.54, 2100, 0.8, 0.02, 11); rise(w['len'], 1.2, 0.4)
    # ---- 8. the duel
    m.at('s8'); w = K8; hit(w['both'], Cm, 1.0, 0.5); band(w['both'], w['miss'], 0.175, MIN, 1.15); tune(w['both'], 0.175, brass, 0.70); tune(w['b1'] - 0.1, 0.175, brass, 0.70, up=0, to=w['miss']); pad(Cm + [67, 72], w['both'], w['miss'], 0.55, 2800, 0.1, 0.1, 14); aah([60, 63, 67, 72], w['b1'], w['clash'], 0.45, 0.1); [hit(w[k], c, 0.72, 0.35) for k, c in (('b1', Cm), ('b2', Fm), ('b3', G7), ('clash', Cm), ('last', Ab))]; hit(w['miss'], ODD, 0.9, 0.5); pad(ODD + [72], w['pillar'], w['floor'], 0.5, 2400, 0.4, 0.02, 14); hit(w['floor'], ODD, 1.15, 1.3); A(Y.braam(1.8, 35), w['floor'], 0.9, rv=0.35); aah([54, 60, 66, 72], w['floor'], w['now'], 0.55, 0.05)
    A(Y.tower_bell(98, 4.0), w['now'], 0.5, rv=0.5); [A(Y.bigtick(i % 2 == 0), t, 0.50 + 0.012 * i, 0.1, 0.3) for i, t in grid(w['now'] + 0.05, w['len'], 0.5)]; pad(Cm, w['now'], w['ifrun'], 0.40, 1000, 0.4); pad(CC, w['ifrun'], w['back'], 0.46, 1600, 0.3, 0.2); tune(w['ifrun'], 0.24, box, 0.78, SKIP, 12, 1.8, to=w['back']); pad(Am, w['back'], w['big'], 0.44, 1200, 0.2); keys([(69, w['back'] + 0.1), (72, w['turn']), (76, w['help'])], 0.72); pad(FF, w['big'], w['cake'], 0.46, 1300, 0.2); keys([(77, w['big'] + 0.05), (72, w['big'] + 0.5)], 0.7); pad([43, 55, 59, 62, 67], w['cake'], w['len'] + 0.1, 0.48, 1500, 0.3, 0.2, 5); tune(w['cake'] + 0.1, 0.36, piano, 0.7, SKIP, to=w['len']); beats(w['help'], w['len'] - 0.2, 0.8, 0.55)
    # ---- 9. the whole town
    m.at('s9'); w = K9; keys([(60, 0.05), (67, 0.1), (76, 0.45), (74, 0.85)], 0.7); pad([48, 55, 64], 0, w['jump'], 0.34, 900, 0.3); hit(w['jump'], FF, 0.8, 0.8); pad([53, 57, 60, 65, 69], w['jump'], w['snap'], 0.54, 2500, 0.3, 0.02, 12); rise(w['snap'], 1.4, 0.44); aah([57, 60, 65, 69], w['jump'], w['snap'] - 0.05, 0.45, 0.4); hit(w['snap'], GG, 0.9, 0.35)
    A(Y.rise(0.6, 140, 6000), w['wide'] - 0.55, 0.4, rv=0.15); hit(w['wide'], CC, 1.25, 1.8); A(Y.braam(2.2, 36), w['wide'], 0.85, rv=0.4); A(Y.crash(), w['wide'], 0.5, rv=0.35); aah([60, 64, 67, 72, 76], w['wide'], w['town'] + 0.3, 0.78, 0.05, 0.6); pad(CC + [67, 72, 76], w['wide'], w['town'], 0.6, 2800, 0.03, 0.3); tune(w['wide'] + 0.05, 0.30, brass, 0.66, SKIP); harp([60, 64, 67, 72, 76, 79, 84, 88, 91], w['circle'], 0.09, 0.5)
    pad(FF + [69, 72], w['town'], w['train'], 0.54, 2200, 0.2, 0.3); aah([60, 65, 69, 72], w['town'], w['train'] + 0.2, 0.62, 0.2); pad(Am + [69, 72], w['train'], w['stop'], 0.52, 2000, 0.2, 0.3); aah([60, 64, 69, 72], w['train'], w['stop'] + 0.2, 0.58, 0.2); tune(w['stone'], 0.36, X.flute, 0.42, SKIP, 12, 0.95, to=w['catch']); A(Y.glass([72, 79, 84, 91], 2.6, 0.3, 0.9, 0.5), w['stop'], 0.5, rv=0.6); pad([43, 55, 59, 62, 67], w['stop'], w['catch'], 0.48, 1900, 0.4, 0.02, 9)
    hit(w['catch'], CC, 0.95, 1.4); aah([60, 64, 67, 72], w['catch'], w['cake'], 0.6, 0.05, 0.5); pad(CC + [67], w['catch'], w['cake'], 0.5, 1900, 0.05, 0.3); keys([(76, w['got']), (79, w['got'] + 0.3), (84, w['got'] + 0.6)], 0.6); pad([45, 52, 60, 64], w['cake'], w['burst'], 0.42, 1200, 0.3, 0.05, 8); A(Y.box(88, 1.2), w['cake'] + 0.3, 0.6, 0.1, 0.5); A(Y.box(84, 1.2), w['cake'] + 0.7, 0.6, 0.1, 0.5)
    A(Y.glass([77, 84, 89], 2.8, 0.05, 1.2, 0.5), w['burst'], 0.55, rv=0.65); pad(FF + [69], w['burst'], w['len'] - 0.6, 0.46, 1500, 0.1, 0.4); pad(GG, w['len'] - 0.8, w['len'] + 0.3, 0.44, 1400, 0.3, 0.4); tune(w['burst'] + 0.15, 0.36, box, 0.85, SKIP, 12, 2.0, to=w['len'] + 0.1); harp([96, 91, 88, 84, 81, 77, 72], w['burst'] + 0.1, 0.13, 0.4)
    # ---- 10. surprise
    m.at('s10'); w = K10; band(0, w['mid'], 0.185, [(48, 3)], 0.95); hit(w['mid'], Cm, 0.8, 0.6); [A(Y.bigtick(i % 2 == 0), t, 0.75, 0.1, 0.35) for i, t in grid(w['mid'] - 0.07, w['hand'], 0.5)]; pad(Cm, w['mid'], w['hand'], 0.36, 900, 0.1, 0.1); pad(Am, w['hand'], w['berry'], 0.42, 1000, 0.3); pad(FF, w['berry'], w['dark'], 0.42, 1000, 0.3); keys([(76, w['hand'] + 0.1), (72, w['hand'] + 0.55), (69, w['berry'] + 0.05), (72, w['berry'] + 0.4), (65, w['berry'] + 0.8)], 0.75)
    pad([43, 50, 55, 58], w['dark'], w['and'], 0.42, 900, 0.3, 0.3, 4); A(Y.drone(36, 3.0, 0.6, 0.3), w['dark'], 0.6); A(Y.box(84, 1.6), w['push'], 0.5, 0.1, 0.6); A(Y.box(79, 1.6), w['open'] + 0.3, 0.45, 0.1, 0.6); beats(w['and'] - 0.1, w['on'] - 0.35, 0.55, 0.6)
    on = w['on']; hit(on, CC, 1.2, 1.0); A(Y.crash(), on, 0.5, rv=0.3); A(X.tada((60, 64, 67, 72)), on, 0.7, 0, 0.3); band(on + 0.1, w['hold'], 0.22, [(48, 4), (41, 4)], 1.05); tune(on + 0.1, 0.22, brass, 0.72, SKIP); tune(on + 0.1, 0.22, box, 0.6, SKIP, 12, 1.8); aah([60, 64, 67, 72, 76], on, w['hold'], 0.55, 0.05); harp([72, 76, 79, 84, 88, 91, 96], on, 0.05, 0.5)
    oom(w['hold'], w['join'], 0.27, 0.7); tune(w['hold'], 0.27, pz, 0.55, SKIP, 12, to=w['join']); pad(FF, w['hold'] + 0.5, w['join'], 0.32, 1200, 0.4); pad(GG + [71], w['join'], w['read'], 0.46, 2000, 0.4, 0.05, 10); rise(w['fit'], 0.6, 0.3); hit(w['fit'], CC, 0.7, 0.8); pad(CC, w['read'], w['party'], 0.42, 1500, 0.2); keys([(72, w['who']), (74, w['who'] + 0.22), (76, w['who'] + 0.45), (79, w['party']), (77, w['party'] + 0.3), (76, w['party'] + 0.6)], 0.7); pad(FF + [69], w['party'], w['price'], 0.44, 1700, 0.2, 0.1); hit(w['price'], CC, 1.0, 1.2); [A(brass(n, 0.2), w['price'] + 0.18 * i, 0.5, 0.1, 0.25) for i, n in enumerate((72, 76, 79, 84))]
    # ---- 11. how it began, and the end
    m.at('s11'); w = K11; E = TOTAL - SC['s11']; oom(0.05, w['wind'], 0.27, 0.65); tune(0.05, 0.27, box, 0.85, SKIP, 12, 1.8, to=w['wind']); pad(CC, 0, w['wind'], 0.36, 1300, 0.2); pad(G7, w['wind'], w['torn'], 0.42, 1800, 0.2, 0.02, 9); hit(w['torn'], ODD, 0.6, 0.4); band(w['copy'] - 0.1, w['money'], 0.19, MIN2, 0.95); tune(w['copy'] - 0.1, 0.19, pz, 0.75); tune(w['town'], 0.19, brass, 0.5, HUNT[:3])
    A(X.tada((60, 64, 67, 72)), w['money'] + 0.05, 0.7, 0, 0.3); oom(w['money'] + 0.6, w['ace'], 0.26, 0.7); [A(brass(n, 0.2), w['toy'] + 0.55 + 0.2 * i, 0.38, 0.1, 0.25) for i, n in enumerate((67, 64, 60))]; tune(w['ace'], 0.27, low, 0.60, HUNT, to=w['enter'] + 0.4); pad(Cm, w['ace'], w['enter'] + 0.3, 0.40, 1100, 0.2, 0.2, 5); pad(CC + [67], w['enter'] + 0.4, w['kept'], 0.46, 1700, 0.4, 0.2); pad(Am, w['kept'], w['all'], 0.44, 1500, 0.2); pad(FF, w['all'], w['mess'], 0.44, 1500, 0.2); tune(w['cake'], 0.30, piano, 0.72, SKIP, to=w['mess'])
    A(S.sad_trombone(), w['mess'], 0.30, 0, 0.3); band(w['yum'], w['who'] - 0.05, 0.24, [(41, 4), (43, 4)], 0.85, 0.8); tune(w['yum'], 0.24, X.flute, 0.42, SKIP, 12, 0.9, to=w['who']); sneak(w['who'], w['ohm'], 0.27, [60, 64, 65, 66], 0.65); hit(w['ohm'], CC, 0.75, 0.6); oom(w['ohm'] + 0.3, w['home'], 0.26, 0.7); tune(w['ohm'] + 0.3, 0.26, box, 0.7, SKIP, 12, 1.8, to=w['home']); pad(FF, w['ohm'], w['bring'], 0.38, 1500, 0.2); pad(GG, w['bring'], w['only'], 0.44, 1800, 0.4, 0.05, 6); rise(w['only'], 0.6, 0.3)
    hit(w['only'], CC, 1.1, 0.8); A(Y.crash(), w['only'], 0.45, rv=0.3); band(w['only'] + 0.05, E - 0.75, 0.22, [(48, 4), (41, 4), (43, 4), (48, 4)], 1.05); tune(w['only'] + 0.05, 0.22, brass, 0.72, SKIP, to=E - 0.7); tune(w['only'] + 0.05, 0.22, box, 0.6, SKIP, 12, 1.8, to=E - 0.7); aah([60, 64, 67, 72, 76], w['only'], E - 0.7, 0.55, 0.05, 0.3); hit(E - 0.75, CC, 1.1, 0.6); A(Y.box(96, 0.9, 0.7), E - 0.62, 0.6, 0.1, 0.5)
    return m.out()


# ================================================================ sound effects
def finger_snap():
    x = np.zeros(int(0.5 * SR), np.float32); S.place(x, Y.snap(), 0.0, 1.0); S.place(x, S.bandpass(S.noise(0.12), 1700, 3) * S.env_exp(int(0.12 * SR), 0.014), 0.001, 0.9); S.place(x, S.sine(S.glide(300, 90, 0.2), 0.2) * S.env_exp(int(0.2 * SR), 0.05), 0.0, 0.8); return S.norm(x, 0.95)


def dome(dur=2.0, up=1.0):
    """The circle opens: a soft deep push, then a ringing hum that hangs. up > 1 = a small, high circle."""
    n = int(dur * SR); t = np.arange(n) / SR; x = 0.8 * np.sin(2 * np.pi * np.cumsum((150 * np.exp(-t / 0.25) + 58) * up) / SR) * np.exp(-t / 0.5) + 0.25 * (np.sin(2 * np.pi * 392 * up * t) + np.sin(2 * np.pi * 587.5 * up * t + 1) + 0.6 * np.sin(2 * np.pi * 784 * up * t)) * (1 - np.exp(-t / 0.08)) * np.exp(-t / 0.7) * (1 + 0.3 * np.sin(2 * np.pi * 7 * t)); w = S.whoosh(min(dur, 0.8), 250 * up, 4200); x[:len(w)] += 0.6 * w; return (x / np.abs(x).max() * env(n, 0.003, 0.2)).astype(np.float32)


def mob(dur, seed=1, size=1.0):
    """A big crowd on the run: many shoes, cloth, and short shouts far and near (no words)."""
    n = int(dur * SR); r = np.random.default_rng(seed); y = np.zeros(n + SR, np.float32); st = [Y.step(h) for h in (0.6, 0.8, 1.0)]
    for h in r.uniform(0, dur, int(dur * 34 * size)): S.place(y, st[int(r.integers(3))], h, r.uniform(0.12, 0.5))
    for h in np.arange(0.05, dur, 0.24 / size):
        L = int(r.uniform(0.16, 0.36) * SR); t = np.arange(L) / SR; f = r.uniform(140, 300) * (1 + 0.25 * np.sin(np.pi * t / t[-1])); saw = (2 * (np.cumsum(f / SR) % 1) - 1).astype(np.float32); v = S.lowpass(S.bandpass(saw, r.uniform(650, 1000), 2.2), 2600); S.place(y, (v / (np.abs(v).max() + 1e-6) * env(len(v), 0.03, 0.08)).astype(np.float32), h + r.uniform(0, 0.1), r.uniform(0.1, 0.38))
    x = y[:n]; return (x / np.abs(x).max() * env(n, 0.08, 0.2)).astype(np.float32)


def rails(dur, p=0.46, seed=4):
    """Riding a train: a low roar and the double knock of the wheels."""
    n = int(dur * SR); r = np.random.default_rng(seed); y = S.lowpass(r.standard_normal(n).astype(np.float32), 210) * 2.2 + S.bandpass(r.standard_normal(n).astype(np.float32), 900, 1.2) * 0.25; k = Y.clunk(0.75, 0.3)
    for h in np.arange(0, dur, p): S.place(y, k, h, 1.1); S.place(y, k, h + 0.10, 0.8)
    return (y / np.abs(y).max() * env(n, 0.1, 0.15)).astype(np.float32)


def punch(big=1.0): x = np.zeros(int(0.6 * SR), np.float32); S.place(x, S.thud(0.45), 0, 1.0); S.place(x, S.bandpass(S.noise(0.09), 900, 1.0) * S.env_exp(int(0.09 * SR), 0.02), 0.0, 1.0 * big); S.place(x, S.pop(420, 120, 0.12), 0.0, 0.5); return S.norm(x, 0.95)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]; FS = finger_snap(); PU = punch()
    def steps(times, g, pan=0.0, rv=0.12): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan, rv) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.3, fo=0.3): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def hearts(ts, g): [P(X.heart(1.0, 0.7, 0.85), t, g, 0, 0.2) for t in ts]
    def snap(t, g=0.0, pan=0.0): P(FS, t, g, pan, 0.55)
    paper = lambda t, g, pan=0.0, s=1: (P(X.rustle(0.18, s), t - 0.05, g, pan, 0.2), P(S.thud(0.12), t, g - 8, pan, 0.2))
    slash = lambda t, g, pan=0.0, s=1: (P(S.whoosh(0.28, 900, 5200), t - 0.08, g, pan, 0.25), P(H1.clang(1500 + 90 * s, 0.8, 30 + s, 0.35), t, g - 9, pan, 0.4))
    # 1
    b.at('s1'); w = K1; [paper(0.02 + (0 if j == 0 else 0.22 + j * 0.075), -9 - (j % 3), 0.6 * np.sin(2.4 * j), j + 1) for j in range(15)]; P(S.impact(1.0, 0.7), 0.03, -9, 0, 0.3); P(S.ding(), w['price'] + 0.1, -14, 0.2, 0.3); P(S.whoosh(0.5, 300, 2600), 1.45, -9, 0, 0.25); bed(mob(3.1, 2, 1.2), 1.62, 4.7, -5, 0.05, 0.4); P(S.impact(1.0, 0.8), w['ohm'], -9, 0, 0.3); bed(M, 4.4, w['go'], -25, 0.3, 0.1); bed(Wi, 4.3, w['go'], -21); P(S.whoosh(0.4, 900, 300), 5.95, -20); P(Y.sparkle(0.9, 1900, 26, 3), w['just'] + 0.2, -17, 0.2, 0.4); P(S.whoosh(0.9, 260, 3400), w['go'], -4, 0, 0.25); P(S.impact(1.1, 0.8), w['go'] + 0.1, -6, 0, 0.3); P(mob(0.9, 5), w['go'] + 0.15, -10)
    # 2
    b.at('s2'); w = K2; steps(np.arange(0.95, w['mali'], 0.19), -10, -0.1); P(S.whoosh(0.6, 2200, 300), w['mali'] - 0.2, -14, 0, 0.35); P(S.whoosh(0.35, 2400, 500), w['gone'] + 0.1, -17); [P(S.thud(0.3), t, -10, 0, 0.3) for t in (w['late'], w['two'] + 0.36)]; steps((w['late'] + 0.05, w['late'] + 0.2, w['late'] + 0.33, 4.92, 5.06, 5.2), -10); P(S.shimmer(1.0, 1700, 24, 3), w['must'], -18, 0, 0.4); P(S.pop(600, 1200, 0.09), w['must'] + 0.35, -15, 0, 0.3); P(S.whoosh(0.5, 400, 2200), w['but'] - 0.25, -14)
    snap(w['circle'] - 0.02, -8); P(dome(0.9, 2.2), w['circle'] + 0.03, -13, 0, 0.35); P(X.creak(0.6, 420, 3), w['frail'], -17); snap(w['big'], -3); P(dome(1.6), w['big'] + 0.05, -5, 0, 0.4); P(S.splat(), w['splat'], -3, 0, 0.2); P(X.plop(0.6), w['splat'] + 0.25, -12, 0.2); P(S.pop(500, 1000, 0.09), w['hand'], -14); P(S.pop(700, 1400, 0.09), w['small'], -13); P(dome(0.8, 2.4), w['small'] + 0.05, -15, 0, 0.35)
    # 3
    b.at('s3'); w = K3; steps(np.arange(0.05, 1.9, 0.18), -11); bed(M, 0, w['drop'], -19, 0.05, 0.1); [P(S.whoosh(0.35, 2400, 300), w['drop'] - 0.38 + 0.05 * i, -13, 0.6 * (-1) ** i) for i in range(4)]; [P(S.thud(0.4), w['drop'] + 0.045 * i, -6 - i % 3, 0.7 * np.sin(2.2 * i), 0.3) for i in range(7)]; P(S.impact(1.1, 0.8), w['drop'], -6, 0, 0.3); P(mob(0.9, 8), w['drop'] + 0.35, -9)
    P(S.whoosh(0.32, 700, 2800), w['up'] - 0.05, -7, -0.3); P(S.whoosh(0.35, 500, 3600), w['left'], -6, -0.5); P(S.whoosh(0.4, 300, 3000), w['kick'] - 0.15, -4, 0.3); P(PU, w['kick'] + 0.12, -2, 0.3, 0.25); P(PU, w['right'] + 0.1, -4, 0.4, 0.25); P(S.boing(0.5), w['right'] + 0.2, -15, 0.4); snap(w['snap'], 2); P(dome(2.2), w['open'] - 0.15, -2, 0, 0.45)
    [P(X.bloop(240 + 70 * i, 700 + 90 * i, 0.18), w['rule'] + 0.55 + 0.24 * i, -15, 0.6 * np.sin(1.9 * i), 0.4) for i in range(7)]; P(X.slide_up(300, 1300, 0.9), w['noone'] + 0.3, -14, 0, 0.4); [P(X.swish(0.35, 300 + 60 * i, 900), w['float'] + 0.22 * i, -17, 0.5 * (-1) ** i, 0.3) for i in range(5)]; bed(S.hiss(1.8), w['pot'] - 0.2, w['walk'] + 0.2, -22); [P(X.bloop(160 + 40 * (i % 4), 420, 0.16), w['pot'] + 0.13 * i, -14, 0.25 * (-1) ** i) for i in range(9)]; steps(np.arange(w['walk'] + 0.05, w['buy'] - 0.2, 0.42), -11); P(Y.jingle(), w['buy'] + 0.1, -13, 0.2, 0.3); P(S.ding(), w['candle'] + 0.15, -11, 0.1, 0.35); P(X.rustle(0.25, 7), w['candle'] + 0.4, -17)
    # 4
    b.at('s4'); w = K4; P(S.whoosh(0.6, 300, 2800), w['up'] - 0.4, -8); P(S.thud(0.4), w['up'] + 0.1, -7, 0, 0.25); bed(Wi, 0, w['len'], -18); steps(np.arange(0.7, w['jump'], 0.17), -10); bed(mob(3.3, 12, 1.5), w['now'] + 0.1, w['ring'] + 0.3, -6, 0.2, 0.3); [P(S.whoosh(0.5, 400, 2600), t, -8, p) for t, p in ((w['jump'], -.2), (w['jump'] + 0.5, .3))]; [P(S.thud(0.35), t, -8, 0, 0.25) for t in (w['jump'] + 0.42, w['ring'] - 0.05)]; bed(M, w['ring'], w['snap'], -17, 0.3, 0.05); hearts((w['all'], w['all'] + 0.55), -6)
    snap(w['snap'], 2); P(Y.suck(0.55, True), w['boom'] - 0.55, -7, 0, 0.35); P(dome(2.6), w['boom'], 0, 0, 0.45); P(S.impact(2.0, 1.2), w['boom'], 0, 0, 0.4); P(thunder(1.8, 4, 0.6), w['boom'] + 0.05, -6, 0, 0.4); P(mob(1.4, 14, 1.4), w['boom'] + 0.2, -8, 0, 0.35); [P(S.whoosh(0.9, 2200, 300), w['blow'] + 0.1 * i, -12, 0.7 * (-1) ** i, 0.3) for i in range(5)]; [P(X.slide_down(1500 - 100 * i, 300, 0.7), w['blow'] + 0.2 + 0.17 * i, -21, 0.6 * (-1) ** i, 0.4) for i in range(4)]
    P(S.slip(), w['melt'] - 0.05, -17); P(S.splat(), w['melt'] + 0.35, -7, 0.1); P(X.plop(0.7), w['half'] + 0.1, -10, 0.1); P(S.splat(), w['half'] + 0.35, -13, -0.1); P(S.pop(900, 1700, 0.09), w['one'] + 0.3, -12, 0, 0.35); P(S.ding(), w['one'] + 0.55, -16, 0, 0.4)
    # 5
    b.at('s5'); w = K5; P(S.whoosh(0.9, 2600, 300), w['jump'], -5, 0, 0.2); P(S.thud(0.5), w['land'], -1, 0, 0.25); P(Y.clunk(0.5, 0.8), w['land'] + 0.02, -5, 0, 0.35); bed(rails(9.0), w['roof'] - 0.4, w['len'], -11, 0.4, 0.3); bed(Wi, w['roof'], w['len'], -16); P(X.honk(0.4, 330), w['roof'] - 0.2, -17, -0.4, 0.5); P(S.impact(1.4, 1.0), w['big'], -3, 0, 0.35); P(S.thud(0.6), w['wait'], -5, 0, 0.3); P(X.creak(0.7, 160, 5), w['fist'] - 0.2, -9, 0, 0.3); P(S.whoosh(0.9, 160, 1800), w['hit'] - 0.75, -4, 0, 0.25); P(S.impact(1.4, 1.0), w['hit'], -3, 0, 0.35)
    P(S.whoosh(0.8, 300, 3800), w['throw'], -5, 0, 0.35); P(Y.sparkle(2.0, 1800, 40, 4), w['sky'], -17, 0, 0.5); P(S.whoosh(1.6, 500, 1100), w['now'], -17, 0, 0.4); P(S.pop(500, 1000, 0.09), w['two'] + 0.05, -12); P(X.rope(0.3, 4), w['free'], -8); P(X.rope(0.3, 9), w['free'] + 0.35, -8); P(S.rumble_rise(1.0), w['go'] - 1.0, -8)
    P(S.whoosh(0.5, 300, 3400), w['go'], -5); [(P(S.whoosh(0.22, 500, 3000), w[k] - 0.12, -8, p), P(PU, w[k], 0, p, 0.25), P(S.impact(0.9, 0.7), w[k], -6, p, 0.3)) for k, p in (('p1', -.3), ('p2', .3), ('p3', 0))]; P(S.whoosh(0.35, 300, 3600), w['kick'] - 0.15, -4); P(PU, w['kick'] + 0.05, 1, 0.2, 0.3); P(S.impact(1.5, 1.1), w['kick'] + 0.05, -2, 0, 0.35); P(X.slide_down(1300, 200, 0.9), w['off'] - 0.15, -13, 0.4, 0.4); snap(w['snap'], 1); P(dome(1.0, 2.2), w['snap'] + 0.25, -6, 0, 0.35); P(S.whoosh(0.7, 3400, 500), w['take'] - 0.65, -9, 0, 0.3); P(X.plop(0.5), w['take'] + 0.02, -9); P(S.ding(), w['take'] + 0.15, -9, 0, 0.35)
    # 6
    b.at('s6'); w = K6; bed(rails(4.0), 0, w['hill'], -20, 0.1, 0.4); bed(Wi, 0, w['hill'], -16); P(X.flutter(1.2, 17, 6), w['stick'] - 1.15, -11, 0.4, 0.2); P(S.thud(0.18), w['stick'], -5); paper(w['stick'], -4, 0, 4); P(S.slip(), w['stick'] + 0.1, -20); P(X.rustle(0.4, 5), w['face'] + 0.4, -13); P(X.rustle(0.3, 8), w['torn'] - 0.1, -12); P(S.pop(500, 900, 0.09), w['addr'] + 0.1, -14); P(S.ding(), w['seven'] - 0.1, -16, 0.1, 0.4); hearts((w['home'], w['home'] + 0.42, w['home'] + 0.84), -7); [P(X.cricket(1.0, 3 + i), w['hill'] + 0.1 + 1.0 * i, -24, 0.5 * (-1) ** i, 0.3) for i in range(1)]; P(S.impact(1.3, 0.9), w['mali'], -5, 0, 0.35); P(Y.lamp_off(), w['off'], 0, 0, 0.4); P(Y.lamp_off(), w['off'] + 0.17, -4, 0.3, 0.4); P(S.impact(1.4, 0.8), w['off'] + 0.05, -8, 0, 0.4); [P(X.cricket(1.0, 7), w['but'], -24, -0.4, 0.3)]
    # 7
    b.at('s7'); w = K7; steps(np.arange(0.02, w['tower'], 0.15), -7); [P(S.whoosh(0.45, 400, 2600), t, -10, p) for t, p in ((0.35, -.3), (1.15, .3))]; bed(mob(2.0, 21, 1.2), 0, w['tower'], -12, 0.05, 0.2); bed(Wi, w['tower'], w['len'], -13); P(S.impact(1.4, 0.9), w['block'], -6, 0, 0.4); P(S.impact(1.3, 0.9), w['one'], -5, 0, 0.35); P(X.flutter(1.4, 9, 3), w['man'], -16, 0.2, 0.3); snap(w['snap'], 2); P(dome(2.0), w['open'] - 0.1, -1, 0, 0.4); bed(dome(1.4), w['now'], w['cut'], -20, 0.2, 0.05); P(H1.clang(2300, 1.4, 9, 0.6), w['draw'], -7, 0.1, 0.5); P(S.whoosh(0.5, 1800, 4200), w['draw'] - 0.1, -13, 0.1, 0.4)
    slash(w['cut'], 1, 0, 3); P(S.zap(0.5, 3), w['cut'] + 0.03, -11, 0, 0.4); P(Y.glass_break(2.0, 200, 12), w['torn'], -2, 0, 0.45); P(S.impact(1.8, 1.1), w['torn'], -2, 0, 0.4); [P(S.whoosh(1.0, 2400, 240), w['two'] + 0.1 * i, -11, 0.7 * (-1) ** i, 0.35) for i in range(2)]; hearts(np.arange(w['never'], w['len'] - 0.3, 0.75), -6); steps((w['never'] + 0.4, w['never'] + 1.0), -14, 0.2, 0.5); P(X.rope(0.3, 6), w['ohm'], -10)
    # 8
    b.at('s8'); w = K8; steps(np.arange(0.02, 0.6, 0.13), -7); [slash(t, g, p, i) for i, (t, g, p) in enumerate(((w['both'] + 0.55, -2, 0), (w['tower'] - 0.25, -5, -.3), (w['tower'] + 0.25, -4, .3), (w['tower'] + 0.7, -5, -.2), (w['b1'] - 0.05, -2, .2), (w['b2'] - 0.05, -2, -.3), (w['b3'] - 0.05, -2, .3), (w['clash'], 1, 0), (w['last'] + 0.4, -3, .2), (w['miss'], 0, 0)))]
    for j, k in enumerate(('b1', 'b2', 'b3')): snap(w[k] - 0.32, -5); P(dome(0.7, 1.4), w[k] - 0.28, -8, 0, 0.35); P(Y.glass_break(1.1, 90, 20 + j), w[k], -4, 0.3 * (-1) ** j, 0.4); P(S.impact(0.9, 0.7), w[k], -6, 0, 0.3)
    P(H1.clang(620, 1.6, 5, 0.1), w['clash'], -5, 0, 0.45); P(S.impact(1.5, 1.0), w['clash'], -3, 0, 0.4); P(X.cracks(0.6, 5), w['pillar'] - 0.35, -4, 0.3, 0.3); P(X.tear(1.2, 0.9), w['pillar'], -7, 0.3, 0.3); P(X.cracks(0.9, 9), w['floor'] - 0.1, -2, 0, 0.3); P(thunder(2.2, 9), w['floor'], -1, 0, 0.35); P(S.impact(2.0, 1.2), w['floor'], -1, 0, 0.4); [P(S.thud(0.4), w['floor'] + 0.2 + 0.13 * i, -9, 0.6 * np.sin(2 * i), 0.35) for i in range(6)]; P(S.whoosh(1.4, 2600, 200), w['fall'] - 0.1, -6, 0, 0.35); bed(Wi, w['now'], w['len'], -13, 0.3, 0.3)
    hearts(np.arange(w['back'], w['len'] - 0.2, 0.8), -7); P(X.rustle(0.3, 3), w['turn'], -16); P(Y.freeze(1.0), w['big'], -20, 0, 0.4); P(X.plop(0.5), w['none'] - 0.2, -15)
    # 9
    b.at('s9'); w = K9; bed(Wi, 0, w['jump'], -15); steps((w['jump'] - 0.25, w['jump'] - 0.1), -8); P(S.whoosh(0.8, 300, 3000), w['jump'], -4, 0, 0.3); bed(Y.wind(4, 9), w['down'] - 0.2, w['snap'], -4, 0.3, 0.05); P(S.whoosh(1.4, 500, 3600), w['down'], -8, 0, 0.2); snap(w['snap'], 4); P(S.impact(1.0, 0.7), w['snap'] + 0.02, -8, 0, 0.5); P(Y.suck(0.75, True), w['wide'] - 0.78, -4, 0, 0.35); P(dome(3.4), w['wide'], 3, 0, 0.5); P(S.impact(2.4, 1.2), w['wide'], 2, 0, 0.45); P(thunder(2.2, 12, 0.7), w['wide'] + 0.05, -4, 0, 0.4); P(S.shimmer(2.2, 1300, 70, 7), w['wide'] + 0.3, -13, 0, 0.5)
    P(Y.freeze(2.8), w['circle'], -5, 0, 0.45); [P(S.whoosh(1.0, 140, 420), w['stone'] + 0.24 * i, -13, 0.6 * (-1) ** i, 0.4) for i in range(3)]; P(X.creak(1.2, 120, 11), w['train'], -8, -0.2, 0.45); P(X.honk(0.5, 260), w['train'] + 0.15, -18, -0.3, 0.6); [P(X.bloop(260 + 60 * i, 640, 0.2), w['men'] + 0.12 * i, -17, 0.6 * np.sin(2 * i), 0.5) for i in range(6)]; P(Y.freeze(1.6), w['stop'], -9, 0, 0.45); P(S.whoosh(1.0, 300, 1500), w['stop'] + 0.3, -13, 0, 0.35); P(S.clap(), w['catch'] + 0.05, -3, 0, 0.3); P(S.thud(0.4), w['catch'] + 0.05, -4, 0, 0.35); P(X.creak(0.5, 380, 5), w['cake'] + 0.1, -14); P(X.creak(0.5, 460, 6), w['cake'] + 0.6, -12)
    P(S.splat(), w['burst'], -1, 0, 0.35); P(S.pop(300, 1400, 0.14), w['burst'], -5, 0, 0.4); P(Y.sparkle(2.6, 1700, 70, 5), w['burst'] + 0.15, -14, 0, 0.5); [P(X.bloop(300 + 80 * (i % 5), 800, 0.14), w['burst'] + 0.25 + 0.21 * i, -20, 0.6 * np.sin(1.7 * i), 0.5) for i in range(10)]
    # 10
    b.at('s10'); w = K10; steps(np.arange(0.02, w['mid'], 0.15), -7, 0, 0.1); [P(X.cricket(1.4, 3 + i), w['hand'] + 1.5 * i, -23, 0.5 * (-1) ** i, 0.3) for i in range(3)]; P(X.rustle(0.25, 5), w['hand'] + 0.05, -16); P(Y.clunk(1.4, 0.2), w['berry'] + 0.3, -20); steps((w['dark'] + 0.05, w['dark'] + 0.45, w['dark'] + 0.85), -13, 0, 0.2); P(X.creak(1.3, 300, 13), w['open'] - 0.05, -5, 0.1, 0.45); steps((w['and'] - 0.1, w['and'] + 0.35, w['and'] + 0.75), -14, 0, 0.4); on = w['on']
    P(Y.clunk(1.6, 0.2), on - 0.03, -8, 0, 0.2); P(Y.cheer(3.2, 34, 8, 0.04), on - 0.02, 0, 0, 0.25); [P(S.pop(260, 1500, 0.10), on + 0.09 * i, -3 - i % 2, 0.6 * (-1) ** i, 0.3) for i in range(5)]; [P(X.flutter(0.7, 22, 5 + i), on + 0.1 + 0.2 * i, -20, 0.4 * (-1) ** i) for i in range(3)]; P(S.fanfare(), on + 0.1, -18, 0, 0.3); [P(X.honk(0.12, 520 + 60 * i), on + 0.6 + 0.16 * i, -20, 0.5 * (-1) ** i, 0.3) for i in range(4)]; bed(M, on + 1.8, w['len'], -25, 0.6, 0.3)
    P(X.rustle(0.35, 9), w['paper'] - 0.75, -11); P(X.rustle(0.3, 3), w['join'], -10, 0.2); paper(w['fit'] - 0.05, -4, 0, 6); P(S.magic_sweep(1.0), w['fit'], -13, 0, 0.4); [P(S.pop(700 + 120 * i, 1300 + 120 * i, 0.08), t, -14, 0, 0.3) for i, t in enumerate((w['who'], w['who'] + 0.45, w['party']))]; P(Y.jingle(18, 0.7), w['price'] + 0.1, -9, 0, 0.35); P(S.ding(), w['price'] + 0.25, -8, 0, 0.35); P(X.gulp(), w['price'] + 1.0, -16)
    # 11
    b.at('s11'); w = K11; E = TOTAL - SC['s11']; P(S.whoosh(0.6, 2200, 300), -0.1, -13, 0, 0.35); steps((0.15, 0.3, 0.45), -18, 0.1); paper(0.75, -9, 0.1, 2); P(Y.sparkle(0.8, 1900, 20, 3), 1.5, -19, 0, 0.4); bed(Y.wind(4, 7), w['wind'] - 0.2, w['copy'], -5, 0.2, 0.3); P(X.flutter(0.6, 26, 4), w['wind'], -8); P(X.rustle(0.4, 12), w['torn'] - 0.1, -3); P(S.whoosh(0.7, 500, 2800), w['torn'] + 0.05, -8, 0.4, 0.3); [paper(w['copy'] + 0.03 + 0.047 * i, -8 - i % 3, 0.7 * np.sin(2.3 * i), i + 2) for i in range(36)]; bed(mob(1.2, 31, 1.0), w['town'] - 0.1, w['money'] + 0.1, -10, 0.1, 0.2)
    P(Y.jingle(14, 0.6), w['money'] + 0.05, -8, 0, 0.3); [P(X.rustle(0.2, 20 + i), w['money'] + 0.1 + 0.16 * i, -16, 0.4 * (-1) ** i) for i in range(5)]; P(S.boing(0.5), w['toy'] + 0.6, -14, 0, 0.3); P(X.creak(0.9, 290, 17), w['ace'] - 0.05, -9, 0.1, 0.4); steps(np.arange(w['ace'] + 0.35, w['cake'] - 0.15, 0.40), -8, 0, 0.35); P(M[:, :int(1.6 * SR)] * env(int(1.6 * SR), 0.2, 0.4) if M.ndim == 2 else M[:int(1.6 * SR)], w['ace'] + 0.2, -20); P(S.pop(500, 1000, 0.09), w['cake'] + 0.1, -13); P(Y.sparkle(1.4, 1800, 30, 6), w['kept'] + 0.1, -18, 0, 0.45); P(S.splat(), w['mess'], -5); P(X.plop(0.6), w['mess'] + 0.22, -10, 0.1); [P(Y.chomp(), w['yum'] + 0.1 + 0.26 * i, -11, 0.4 * (-1) ** i, 0.2) for i in range(4)]; P(X.gulp(), w['yum'] + 1.0, -13)
    P(X.rustle(0.3, 25), w['who'] + 0.75, -12); P(Y.jingle(14, 0.6), w['ohm'] + 0.05, -8, 0, 0.3); P(S.pop(500, 1100, 0.1), w['ohm'], -9, 0, 0.3); P(S.pop(260, 1500, 0.10), w['only'], -4, -0.4, 0.3); P(S.pop(260, 1500, 0.10), w['only'] + 0.12, -4, 0.4, 0.3); P(S.pop(260, 1500, 0.10), w['only'] + 0.24, -5, 0, 0.3); bed(Y.cheer(3.4, 34, 9, 0.1), w['only'] + 0.15, E - 0.1, -5, 0.05, 0.5); P(Y.firework(0.8, 3), w['end'] + 0.2, -14, 0.3, 0.4)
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
