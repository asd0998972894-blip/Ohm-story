"""The final against the ghosts (Roast Duck 7 - 0 Ghosts): narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-29_ghost_final/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/ghost_final/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock) and mirror the scene files s1.js ... s11.js.
New music for this episode: the "terrace song" in D (re fa# la ti la fa# mi la), brass and drums for the match, in D minor on a music box for the ghosts;
and the "duck tune", five easy notes on a reed, that belongs to the uncle of the duck grill.
Helpers (Bus, narration ...) come from the dragon episode; no tune of the other episodes is used.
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
SC, CUES, TOTAL = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ROOT / 'engine/episodes/ghost_final/vo_cues.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION]))"]))
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
SONG = [(0, 62, 1), (1, 66, .5), (1.5, 69, .5), (2, 71, 1.5), (3.5, 69, .5), (4, 66, 1), (5, 64, 1), (6, 69, 2)]            # re fa# la ti la fa# mi la
GHOST = [(0, 62, 1), (1, 65, .5), (1.5, 69, .5), (2, 70, 1.5), (3.5, 69, .5), (4, 65, 1), (5, 64, 1), (6, 62, 2)]
WIN = SONG[:6] + [(5, 69, 1), (6, 71, 1), (7, 74, 3)]
DUCK = [(0, 69, 1), (1, 71, .5), (1.5, 69, .5), (2, 66, 1), (3, 64, 1), (4, 62, 2)]
GOALS = [1.02, 2.72, 4.78, 6.28, 7.16]                                                               # scene 7, the same as G in s7.js


class Bus(H0.Bus):
    o = 0.0
    def at(self, scene): self.o = SC[scene]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


def reed(m, dur, vel=0.7):
    """A small reed pipe: hollow (odd partials), a little breath, slow vibrato."""
    n = int((dur + 0.08) * SR); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12) * (1 + 0.005 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.25)); p = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(p) + 0.42 * np.sin(3 * p) + 0.2 * np.sin(5 * p) + 0.08 * np.sin(2 * p); r = np.random.default_rng(int(m)); x = x + 0.05 * S.bandpass(r.standard_normal(n).astype(np.float32), 2400, 0.8); return (x * vel * 0.5 * np.minimum(1, t / 0.025) * np.minimum(1, (n / SR - t) / 0.07)).astype(np.float32)


def box(m, dur=1.4, vel=0.6):
    n = int(max(0.6, dur) * SR); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12); return (vel * (np.sin(2 * np.pi * f * t) * np.exp(-t * 3.4) + 0.35 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 7) + 0.18 * np.sin(2 * np.pi * 6.3 * f * t) * np.exp(-t * 16)) * np.minimum(1, t / 0.002) * np.minimum(1, (n / SR - t) / 0.05)).astype(np.float32)


def piano(m, dur=2.0, vel=0.6):
    n = int(max(0.8, dur) * SR); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12); x = sum(a * np.sin(2 * np.pi * f * k * np.sqrt(1 + 0.0004 * k * k) * t + 0.3 * k) * np.exp(-t * (1.1 + 0.8 * k) * (f / 300) ** 0.4) for k, a in ((1, 1), (2, 0.5), (3, 0.28), (4, 0.16), (5, 0.09), (6, 0.05))); return (vel * 0.7 * x * np.minimum(1, t / 0.004) * np.minimum(1, (n / SR - t) / 0.12)).astype(np.float32)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=SONG, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=38): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low - 7, dur, 0.02, 0.4), t, 0.55 * g)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2500, 0.015, 0.08, 0.95)
    low_brass = lambda n, d: Y.horns([n - 24, n - 12], d, 1800, 0.03, 0.1)
    def march(t0, t1, e, bars, g=1.0, drums=True):                                                   # terrace drums: boom - clap clap, bass on the beat, short strings between
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 8) % len(bars)]
            A(S.pluck(r + 24 + (0, 7, 12, 7, third, 7, 12, third + 12)[s], 0.13, 3200), t, 0.42 * g, -0.35 if i % 2 else 0.3, 0.12)
            if s in (0, 3, 4): A(S.bass(r, e * 1.8, 620), t, 0.52 * g, 0, 0.03)
            if s in (0, 4): A(Y.strings([r + 12, r + 12 + third, r + 19], e * 1.6, 2600, 0.01, 0.06), t, 0.42 * g, 0, 0.2)
            if drums and s in (0, 3): A(Y.taiko(50, 0.5), t, 0.72 * g, 0, 0.2); A(K, t, 0.6 * g, rv=0.03)
            if drums and s in (4, 6): A(S.clap(), t, 0.42 * g, 0.1, 0.25); A(Sn, t, 0.26 * g, -0.1, 0.2)
            if drums and s % 2: A(Ht, t, 0.18 * g, 0.4)
    def stroll(t0, t1, q, bars, g=1.0):                                                              # a lazy walking bass with light chords after the beat
        for i, t in grid(t0, t1, q / 2):
            r, ch = bars[(i // 8) % len(bars)]; s = i % 8
            if s % 2 == 0: A(S.pluck(r + (0, 7, 12, 7)[s // 2], 0.45, 900), t, 0.75 * g, -0.1, 0.15)
            else: [A(S.pluck(n, 0.2, 1800), t, 0.24 * g, p, 0.2) for n, p in zip(ch, (-0.45, 0, 0.45))]
            if s % 4 == 2: A(Y.shaker(), t, 0.25 * g, 0.35)
    def harp(ns, t, d=0.07, g=0.5): [A(S.pluck(n, 1.3, 2600), t + d * i, g * 0.8, 0.5 * np.sin(1.3 * i), 0.45) for i, n in enumerate(ns)]
    def beats(ts, g=0.8, f=42): [A(Y.taiko(f, 1.0), t, g, 0, 0.3) for t in ts]
    D, G, AA, BM, EM, FSM = [50, 57, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64], [47, 54, 59, 62], [52, 55, 59, 64], [54, 57, 61, 66]
    DM, BB, GM, A7 = [50, 57, 62, 65], [46, 53, 58, 62], [43, 55, 58, 62], [45, 55, 61, 64]
    ODD = [38, 50, 56, 62]                                                                          # re and sol#: the colour of the ghosts
    MB = [(38, 4), (43, 4), (45, 4), (38, 4)]; MM = [(38, 3), (34, 4), (36, 4), (33, 4)]
    UP = [62, 66, 69, 74, 78, 81, 86]
    # ---- 1. walking out, the cup, and what happens to the losers
    m.at('s1'); hit(0, D, 0.9, 0.7); march(0.05, 2.1, 0.13, MB, 0.9); tune(0.05, 0.26, brass, 0.62); pad(D + [69], 0, 2.15, 0.4, 2200)
    pad(G + [67, 71], 2.1, 3.45, 0.55, 2600, 0.05, 0.1); harp(UP, 2.12, 0.07, 0.6); A(Y.choir([67, 71, 74], 1.3, 'a', 0.1, 0.2), 2.15, 0.5, rv=0.45)
    hit(3.45, ODD, 0.95, 1.1); A(Y.braam(1.8, 26), 3.45, 0.8, rv=0.35); pad(ODD + [68], 3.5, 7.1, 0.42, 1100, 0.3, 0.3, 7); A(Y.glass([74, 80, 86], 2.2, 0.2, 0.6, 0.5), 4.72, 0.55, rv=0.55); beats((4.76, 5.3, 5.82, 6.4), 0.6); A(Y.choir([50, 56, 62], 2.2, 'a', 0.4, 0.4), 4.9, 0.42, rv=0.5)
    # ---- 2. the team, the uncle, the ghosts
    m.at('s2'); march(0.05, 3.0, 0.14, [(38, 4), (43, 4)], 0.7); tune(0.05, 0.29, lambda n, d: reed(n, d), 0.5, SONG, 12); stroll(3.05, 8.4, 0.40, [(38, [57, 62, 66]), (43, [55, 59, 62]), (45, [57, 61, 64])], 1.0); tune(3.1, 0.40, lambda n, d: reed(n, d), 0.52, DUCK); tune(5.5, 0.34, lambda n, d: box(n, d * 2), 0.5, DUCK[:4], 12)
    A(X.slide_up(300, 1300, 0.42), 7.02, 0.22, 0, 0.3); A(X.slide_down(1300, 330, 0.42), 7.52, 0.22, 0, 0.3); harp([69, 74, 78, 81], 7.98, 0.05, 0.5); pad(D, 3.0, 8.5, 0.24, 1100)
    A(Y.drone(26, 4.9, 0.5, 0.4), 8.5, 0.95); pad(ODD, 8.55, 13.3, 0.45, 1000, 0.6, 0.3, 6); beats((8.75, 9.35, 10.0), 0.6); hit(10.38, ODD, 0.95, 1.2); A(Y.braam(2.0, 26), 10.38, 0.8, rv=0.35); A(Y.choir([50, 56, 62, 68], 2.8, 'a', 0.3, 0.4), 10.4, 0.5, rv=0.5); tune(11.0, 0.29, low_brass, 0.45, GHOST[:7])
    # ---- 3. kick-off, and nobody there
    m.at('s3'); pad(AA, 0, 0.6, 0.4, 1800, 0.3, 0.05, 12); march(0.62, 1.5, 0.12, MB, 0.9); hit(1.56, ODD, 0.5, 0.4)
    for i, t in grid(1.75, 4.25, 0.18): A(S.pluck((50, 53, 56, 53)[i % 4] + (12 if i % 8 > 3 else 0), 0.14, 1500), t, 0.55, 0.3 * (-1) ** i, 0.25)
    pad(ODD, 1.7, 4.3, 0.28, 800, 0.4, 0.1); march(4.3, 5.34, 0.115, MB, 1.0); A(Y.glass([74, 80, 86], 1.2, 0.05, 0.5, 0.6), 5.36, 0.6, rv=0.5); hit(6.12, GM, 0.6, 0.35); [A(Y.horns([n], 0.24, 900, 0.02, 0.06), t, 0.55, -0.1, 0.2) for n, t in ((46, 6.42), (45, 6.62), (44, 6.82))]
    march(7.1, 8.2, 0.115, MB, 1.0); pad(D + [69], 7.1, 8.95, 0.5, 2600, 0.7, 0.03, 12); A(Y.rise(0.75, 200, 5000), 8.2, 0.34, rv=0.2); hit(8.95, ODD, 0.85, 0.5); [A(Y.strings([n, n + 6], 0.17, 2600, 0.01, 0.05, trem=16), 9.45 + 0.16 * i, 0.5, 0, 0.3) for i, n in enumerate((50, 53, 56, 59, 62, 65, 68, 71))]; A(Y.drone(26, 2.0, 0.2, 0.3), 9.5, 0.8); hit(11.24, GM, 0.45, 0.3)
    # ---- 4. half-time; the smoke of the grill
    m.at('s4'); pad(DM, 0, 2.2, 0.42, 900, 0.5); [A(piano(n, 2.2, 0.6), t, 0.75, 0.1, 0.45) for n, t in ((69, 0.3), (65, 0.85), (64, 1.4), (62, 1.9))]; pad(BB, 2.1, 3.7, 0.42, 1000, 0.3); pad(GM, 3.6, 5.25, 0.44, 1000, 0.3); tune(2.3, 0.36, lambda n, d: box(n, d * 2), 0.6, GHOST, 12); A(Y.glass([77, 81, 86], 2.6, 0.6, 0.8, 0.5), 2.7, 0.45, rv=0.55)
    pad(G + [67], 5.2, 7.0, 0.42, 1500, 0.4, 0.3); pad(AA + [69], 6.9, 8.5, 0.52, 2200, 0.4, 0.05, 9); tune(5.35, 0.36, lambda n, d: reed(n, d), 0.55, DUCK); A(Y.rise(1.6, 160, 4600), 6.85, 0.34, rv=0.2); hit(8.46, ODD, 0.6, 0.5)
    [A(Y.taiko(48 + 3 * i, 0.7), 8.75 + 0.2 * i, 0.6, 0.4 * (-1) ** i, 0.3) for i in range(6)]; pad(ODD + [68], 8.5, 10.2, 0.45, 1500, 0.3, 0.05, 11); hit(10.22, D, 0.85, 0.7); march(10.3, 11.95, 0.13, MB, 0.8); tune(10.3, 0.235, brass, 0.55, SONG[:6])
    # ---- 5. 1-0, and the ghost smiles
    m.at('s5'); march(0, 3.28, 0.115, MB, 1.0); pad(D + [69], 1.3, 3.3, 0.52, 2800, 1.2, 0.03, 12); A(Y.rise(0.7, 200, 5200), 2.62, 0.36, rv=0.2); hit(3.32, D, 1.0, 1.2); A(Y.crash(), 3.32, 0.5); tune(3.36, 0.15, brass, 0.6, SONG[:6]); pad(ODD, 4.25, 5.95, 0.34, 800, 0.2, 0.3); A(Y.drone(26, 1.7, 0.2, 0.4), 4.25, 0.7)
    tune(5.95, 0.20, lambda n, d: box(n, d * 3), 0.62, SONG[:4], 12); pad(G + [67], 6.5, 8.3, 0.5, 2300, 0.3, 0.5); harp(UP + [90, 93], 6.55, 0.09, 0.55); A(Y.choir([67, 71, 74, 78], 2.0, 'a', 0.3, 0.6), 6.6, 0.6, rv=0.55)
    pad(BM, 8.2, 9.8, 0.44, 1000, 0.5); pad(G, 9.7, 11.2, 0.44, 1100, 0.4); pad(EM, 11.1, 12.6, 0.44, 1200, 0.4); pad(AA + [69], 12.5, 14.3, 0.52, 1700, 0.4, 0.3); tune(8.35, 0.62, lambda n, d: piano(n, max(1.6, d), 0.6), 0.78, SONG); A(Y.strings([69, 74], 2.6, 3400, 0.8, 0.5), 11.4, 0.35, rv=0.4)
    # ---- 6. attack
    m.at('s6'); pad(D + [69], 0, 2.3, 0.46, 1900, 0.3, 0.2); harp(UP, 0.05, 0.12, 0.45); A(Y.choir([66, 69, 74], 2.0, 'a', 0.3, 0.4), 0.1, 0.4, rv=0.5); hit(2.46, ODD, 0.95, 0.8); A(Y.braam(1.6, 26), 2.46, 0.7, rv=0.35); march(2.6, 4.45, 0.13, MM, 0.8); pad(ODD + [68], 2.6, 4.5, 0.45, 1700, 0.5, 0.05, 11)
    pad(G + [67], 4.5, 6.4, 0.5, 2200, 0.1, 0.3); harp([67, 71, 74, 79, 83], 4.75, 0.09, 0.55); tune(5.0, 0.22, lambda n, d: Y.horns([n], d, 2200, 0.03, 0.1), 0.45, SONG[:5]); pad(BB, 6.35, 8.3, 0.46, 1000, 0.3); [A(piano(n, 2.2, 0.6), t, 0.75, 0.1, 0.45) for n, t in ((70, 6.5), (69, 7.0), (65, 7.5), (62, 7.95))]
    A(Y.drone(33, 2.9, 0.3, 0.3), 8.2, 0.8); pad(A7, 8.25, 11.1, 0.40, 1000, 0.6, 0.2, 6); pad(A7 + [67, 73], 11.0, 12.12, 0.58, 2600, 0.9, 0.02, 13); A(Y.rise(1.1, 140, 5400), 11.05, 0.42, rv=0.2); [A(Sn, t, 0.12 + 0.5 * (t - 11.2), 0, 0.2) for _, t in grid(11.2, 12.1, 0.09)]; hit(12.16, D, 1.0, 0.9); A(Y.crash(), 12.16, 0.55); march(12.18, 13.03, 0.115, MB, 1.0)
    # ---- 7. five goals
    m.at('s7'); march(0, 7.28, 0.112, [(38, 4), (43, 4), (45, 4), (40, 3)], 1.05); tune(0.05, 0.224, brass, 0.62); tune(1.9, 0.224, brass, 0.62, WIN[:8]); tune(3.7, 0.224, brass, 0.66, SONG, 2); tune(5.5, 0.224, brass, 0.68, WIN[:8], 2); pad(D + [66, 69], 0, 3.6, 0.45, 2600, 0.1, 0.1); pad(EM + [68, 71], 3.6, 7.3, 0.5, 2900, 0.1, 0.1, 10)
    for i, t in enumerate(GOALS): hit(t, [D, G, AA, BM, D][i], 0.62 + 0.06 * i, 0.5); A(Y.crash(), t, 0.3); harp([[74, 78, 81], [74, 79, 83], [76, 81, 85], [78, 83, 86], [81, 86, 90]][i], t + 0.08, 0.05, 0.5)
    pad(G + [67, 71, 74], 7.28, 8.4, 0.62, 2800, 0.05, 0.1); pad(AA + [69, 73, 76], 8.35, 9.5, 0.62, 2900, 0.05, 0.3); A(Y.choir([67, 71, 74, 79], 1.2, 'a', 0.1, 0.1), 7.3, 0.62, rv=0.5); A(Y.choir([69, 73, 76, 81], 1.2, 'a', 0.05, 0.4), 8.35, 0.62, rv=0.5); beats((7.3, 7.75, 8.35, 8.8), 0.8, 46)
    # ---- 8. ten seconds
    m.at('s8'); A(Y.drone(26, 9.3, 0.4, 0.4), 0, 0.85); pad(ODD, 0, 3.2, 0.34, 900, 0.5, 0.2, 5); tune(0.6, 0.30, lambda n, d: box(n, d * 2.4), 0.5, GHOST[:5], 12); pad([50, 56, 59, 65], 3.1, 6.15, 0.55, 1900, 1.8, 0.05, 11); [A(Y.strings([n, n + 6], 0.3, 2000, 0.02, 0.1, trem=14), 4.2 + 0.24 * i, 0.4, 0.3 * (-1) ** i, 0.3) for i, n in enumerate((50, 51, 53, 54, 56, 57, 59, 60))]; hit(5.95, ODD, 0.85, 0.6)
    march(6.12, 7.05, 0.112, MM, 1.0); hit(7.07, ODD, 0.95, 0.8); pad(BB, 7.5, 9.3, 0.4, 900, 0.3, 0.2); [A(piano(n, 2.0, 0.6), t, 0.7, 0.1, 0.45) for n, t in ((65, 7.65), (62, 8.15), (58, 8.65))]
    # ---- 9. at the very last minute
    m.at('s9'); A(Y.glass([69, 74, 81], 1.7, 0.4, 0.4, 0.5), 0, 0.5, rv=0.55); pad([50, 57, 64], 0, 1.4, 0.32, 1000, 0.3, 0.1); tune(1.42, 0.27, lambda n, d: reed(n, d), 0.55, DUCK); pad(G, 1.38, 3.1, 0.36, 1300, 0.1, 0.1); A(X.slide_up(300, 1300, 0.5), 2.44, 0.2, 0, 0.3)
    pad(A7, 3.05, 4.9, 0.5, 2000, 0.9, 0.02, 12); beats((3.08, 3.42, 3.7), 0.75); [A(Sn, t, 0.1 + 0.3 * (t - 3.9), 0, 0.2) for _, t in grid(3.92, 4.85, 0.085)]; A(Y.rise(1.2, 140, 5600), 3.7, 0.42, rv=0.2)
    hit(4.9, D, 1.05, 1.0); A(Y.crash(), 4.9, 0.6); march(5.0, 7.8, 0.112, MB, 1.05); tune(5.05, 0.25, brass, 0.68, SONG); pad(D + [66, 69, 74], 4.95, 6.4, 0.6, 2900, 0.05, 0.1, 13); pad(AA + [69, 73], 6.35, 7.82, 0.62, 3100, 0.05, 0.02, 13); A(Y.choir([62, 66, 69, 74], 2.8, 'a', 0.2, 0.05), 5.0, 0.55, rv=0.45); A(Y.strings([81], 0.75, 4200, 0.05, 0.05, trem=15), 7.86, 0.3, rv=0.4)
    hit(8.6, D, 1.1, 1.6); A(Y.crash(), 8.6, 0.75); A(Y.choir([62, 66, 69, 74, 78], 2.6, 'a', 0.02, 0.5), 8.6, 0.75, rv=0.5); march(8.65, 11.25, 0.125, [(38, 4), (43, 4), (45, 4)], 1.0); tune(8.7, 0.255, brass, 0.72, WIN); harp(UP + [90], 8.65, 0.06, 0.6); pad(D + [66, 69, 74], 8.6, 11.3, 0.58, 2900, 0.02, 0.3)
    # ---- 10. thank you; and the coach
    m.at('s10'); pad(G + [67], 0, 1.45, 0.46, 1500, 0.4, 0.2); pad(D + [66, 69], 1.4, 2.9, 0.55, 2300, 0.2, 0.3); tune(0.2, 0.30, lambda n, d: piano(n, max(1.4, d), 0.6), 0.7, SONG[:6]); harp(UP + [90, 93], 1.6, 0.08, 0.5); A(Y.choir([66, 69, 74, 78], 1.5, 'a', 0.2, 0.4), 1.5, 0.55, rv=0.55)
    pad(BM, 2.8, 5.3, 0.36, 1000, 0.4, 0.3); tune(2.95, 0.38, lambda n, d: box(n, d * 2.2), 0.62, DUCK, 12); pad(G, 5.2, 6.5, 0.42, 1300, 0.3, 0.1, 6); A(Y.glass([74, 78, 81], 1.8, 0.2, 0.7, 0.5), 5.4, 0.5, rv=0.55); hit(6.47, D, 0.5, 0.7); harp([74, 78, 81, 86, 90], 6.5, 0.07, 0.6); pad(EM, 7.6, 8.5, 0.42, 1300, 0.2, 0.2)
    pad(G + [67, 71], 8.45, 9.6, 0.52, 1900, 0.3, 0.2); pad(AA + [69, 73], 9.5, 10.6, 0.58, 2300, 0.2, 0.2); pad(D + [66, 69, 74], 10.5, 12.1, 0.62, 2600, 0.2, 0.5); tune(8.5, 0.36, lambda n, d: Y.strings([n, n + 12], d, 3800, 0.06, 0.12), 0.6, DUCK + [(6, 66, 1), (7, 69, 1), (8, 74, 2)]); A(Y.choir([62, 66, 69, 74], 2.6, 'a', 0.5, 0.5), 9.5, 0.6, rv=0.55); harp(UP + [90, 93], 9.6, 0.10, 0.45)
    # ---- 11. Roast Duck 7, Ghosts 0
    m.at('s11'); E = TOTAL - SC['s11']; hit(0, D, 0.95, 0.8); A(Y.crash(), 0, 0.5); march(0.05, 8.2, 0.13, MB, 0.85); tune(0.1, 0.26, brass, 0.62, WIN); tune(2.75, 0.26, lambda n, d: reed(n, d), 0.45, SONG, 12); tune(4.9, 0.26, brass, 0.42, SONG); pad(D + [66, 69], 0, 2.7, 0.45, 2500, 0.05, 0.2); pad(G + [67], 4.5, 6.6, 0.36, 1700, 0.2, 0.2); pad(AA + [69], 6.6, 8.25, 0.42, 2100, 0.2, 0.1); [harp([74, 78, 81], t, 0.05, 0.5) for t in (2.95, 3.72)]
    hit(8.22, D, 0.95, 0.55); A(Y.crash(), 8.22, 0.4); harp(UP, 8.24, 0.04, 0.5)
    return m.out()


# ================================================================ sound effects
def ref_whistle(dur=0.6, seed=1):
    """A referee's pea whistle: two close tones that rattle."""
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); tr = np.sin(2 * np.pi * 34 * t); f = 2350 + 90 * tr; p = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(p) + 0.6 * np.sin(1.045 * p) + 0.12 * np.sin(2 * p)) * (0.72 + 0.28 * tr) + 0.12 * S.bandpass(r.standard_normal(n).astype(np.float32), 2600, 1.2); return (0.5 * x * np.minimum(1, t / 0.012) * np.minimum(1, (dur - t) / 0.05)).astype(np.float32)


def boot(power=1.0, seed=1):
    """A foot meets a ball: leather slap and a round, hollow thump."""
    n = int(0.32 * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); c = S.bandpass(r.standard_normal(n).astype(np.float32), 1500, 0.7) * np.exp(-t / 0.012); f = 95 + 150 * np.exp(-t * 45)
    return (power * (0.95 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 15) + 0.30 * np.sin(2 * np.pi * 330 * t) * np.exp(-t * 40) + 0.6 * c / np.abs(c).max())).astype(np.float32)


def net(dur=0.9, seed=2):
    """The net catches the ball: a fast swish of many small cords."""
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); x = S.bandpass(r.standard_normal(n).astype(np.float32), 3300, 0.6) + 0.6 * S.bandpass(r.standard_normal(n).astype(np.float32), 900, 0.7); x *= np.minimum(1, t / 0.02) * np.exp(-t * 5.5) * (0.65 + 0.35 * np.sin(2 * np.pi * (26 - 14 * t / dur) * t)); return (0.8 * x / np.abs(x).max()).astype(np.float32)


def spook(dur=1.2, f=560, seed=0):
    """Ooooh: a ghost glides by."""
    n = int(dur * SR); t = np.arange(n) / SR; g = f * (1 + 0.35 * np.sin(np.pi * t / dur) + 0.028 * np.sin(2 * np.pi * 6 * t + seed)); p = 2 * np.pi * np.cumsum(g) / SR; return (0.55 * (np.sin(p) + 0.22 * np.sin(2 * p) + 0.08 * np.sin(3 * p)) * np.sin(np.pi * t / dur) ** 0.8).astype(np.float32)


def sizzle(dur=2.0, seed=4):
    n = int(dur * SR); r = np.random.default_rng(seed); x = 0.35 * S.highpass(r.standard_normal(n).astype(np.float32), 4200); c = np.zeros(n, np.float32)
    for k in r.integers(0, n - 600, int(26 * dur)): c[k:k + 500] += r.uniform(0.3, 1) * r.standard_normal(500) * np.exp(-np.arange(500) / 60)
    x = x / np.abs(x).max() * 0.35 + S.highpass(c, 1800) * 0.4; return x.astype(np.float32)


def crowd_clap(dur=1.0, seed=5, n=60):
    """Many hands, none together."""
    N0 = int((dur + 0.2) * SR); y = np.zeros((2, N0), np.float32); r = np.random.default_rng(seed); c = S.clap()
    for _ in range(n): k = int(r.uniform(0, dur) * SR); g = r.uniform(0.15, 0.5); p = r.uniform(0.2, 0.8); L = min(len(c), N0 - k); y[0, k:k + L] += c[:L] * g * p; y[1, k:k + L] += c[:L] * g * (1 - p)
    return y / (np.abs(y).max() + 1e-6) * 0.7


def fireball(dur=1.5, seed=6):
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); x = S.lowpass(r.standard_normal(n).astype(np.float32), 900); x = x / np.abs(x).max() * (0.7 + 0.3 * np.sin(2 * np.pi * 17 * t + 2 * np.sin(2 * np.pi * 5 * t))); h = S.bandpass(r.standard_normal(n).astype(np.float32), 2600, 0.6); return ((x + 0.3 * h / np.abs(h).max()) * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.25)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    Wi, Mu = Y.wind(14), Y.murmur(voices=22)
    def bed(x, t0, t1, g, fi=0.4, fo=0.4): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    crowd = lambda t0, t1, g=-20, fi=0.4, fo=0.4: bed(Mu, t0, t1, g, fi, fo)
    def roar(t, dur=2.0, g=-9, seed=8): P(Y.cheer(dur, 36, seed, 0.08), t, g, 0, 0.35); P(crowd_clap(dur, seed), t + 0.1, g - 7, 0, 0.3)
    def goal(t, big=0.0, seed=8): P(net(0.9, seed), t, -6 + big, 0, 0.15); P(S.impact(1.2, 0.8), t, -10 + big, 0, 0.3); roar(t + 0.05, 1.7 + 0.2 * big, -10 + big, seed)
    def freed(t, g=-15, seed=3): P(Y.sparkle(1.1, 1900, 30, seed), t, g, 0, 0.5); P(S.whoosh(0.8, 300, 2600), t + 0.1, g - 1, 0, 0.3)
    kick = lambda t, g=-5, seed=1: P(boot(1.0, seed), t, g, 0, 0.15)
    ghost = lambda t, g=-17, p=0.0, f=560, d=1.2: P(spook(d, f, t), t, g, p, 0.45)
    # 1
    b.at('s1'); crowd(0, 3.5, -13, 0.05, 0.3); roar(0.05, 2.0, -13); steps(np.arange(0.12, 2.1, 0.30), -12); P(S.whoosh(0.5, 400, 2200), 2.05, -13); P(Y.sparkle(1.2, 1800, 36, 2), 2.15, -15, 0, 0.5); P(S.impact(1.6, 1.0), 3.45, -4, 0, 0.35); P(Y.lamp_off(), 3.46, -8, 0, 0.3); [ghost(3.6 + 0.35 * i, -16, 0.5 * (-1) ** i, 480 + 50 * i, 1.3) for i in range(4)]; bed(Wi, 3.4, 7.1, -17); P(Y.buzz(0.5), 3.6, -20); P(Y.ice(1.4, 5), 4.72, -12, 0, 0.45); [P(X.heart(1.0, 0.7, 0.85), t, -13) for t in (5.1, 5.85, 6.5)]
    # 2
    b.at('s2'); crowd(0, 3.1, -16, 0.05); roar(0.1, 2.4, -17, 3); [kick(t, -17, i) for i, t in enumerate((0.7, 1.75))]; bed(sizzle(3.0), 3.0, 8.6, -15, 0.15, 0.2); [P(X.swish(0.22, 300, 800), t, -17, 0.2) for t in np.arange(3.05, 5.0, 0.35)]; crowd(3.0, 8.5, -27)
    P(X.swish(0.3, 300, 1100), 6.95, -13); P(S.whoosh(0.9, 500, 1500), 7.05, -17); P(Y.clunk(1.5, 0.3), 7.98, -12); P(sizzle(0.6, 9), 7.98, -8); P(S.pop(420, 900), 8.1, -18); bed(Wi, 8.5, 13.27, -15, 0.2, 0.2); P(S.rumble_rise(1.7), 8.6, -11, 0, 0.3); [P(S.pop(180, 420, 0.12), 8.75 + 0.18 * i, -15, 0.4 * (-1) ** i, 0.4) for i in range(5)]; P(S.impact(1.6, 1.0), 10.38, -5, 0, 0.35); [ghost(9.5 + 0.55 * i, -16, 0.5 * (-1) ** i, 440 + 45 * i, 1.5) for i in range(6)]
    # 3
    b.at('s3'); crowd(0, 1.6, -13, 0.05, 0.1); P(ref_whistle(0.62), 0.50, -7, 0.1, 0.35); roar(0.8, 0.9, -17, 4); [P(S.pop(300 + 40 * i, 1000, 0.1), 1.58 + 0.09 * i, -11, 0.5 * (-1) ** i, 0.3) for i in range(6)]; P(S.whoosh(0.5, 2200, 300), 1.6, -13); P(Y.suck(0.6, False), 1.6, -14); crowd(2.2, 4.3, -24); P(S.boing(0.4), 2.25, -20)
    [kick(t, -13, i) for i, t in enumerate((2.95, 3.4, 3.85, 4.2))]; ghost(2.9, -17, -0.3, 600, 1.3); steps(np.arange(4.32, 5.35, 0.17), -9); P(S.whoosh(0.7, 300, 2400), 4.95, -11); P(Y.ice(0.8, 6), 5.34, -12, 0, 0.45); ghost(5.36, -13, 0.2, 680, 0.8); P(X.slide_down(1200, 300, 0.5), 5.55, -17, 0, 0.3); P(S.thud(0.5), 6.12, -1, 0, 0.25); P(X.rustle(0.5, 4), 6.14, -10); P(X.swish(0.5, 300, 700), 6.2, -15); P(Y.murmur(1.0, 26, 9), 6.15, -13, 0, 0.3)
    steps(np.arange(7.1, 7.55, 0.16), -10); kick(7.645, -2); P(S.whoosh(0.9, 500, 3000), 7.66, -9); crowd(7.0, 9.0, -15, 0.3, 0.2); P(S.whoosh(0.7, 200, 1500), 8.4, -11, 0.3, 0.3); P(S.thud(0.35), 8.95, -3, 0.3, 0.25); P(X.slide_up(200, 1500, 0.95), 9.45, -16, 0.2, 0.3); P(X.creak(0.9, 90, 3), 9.5, -13, 0.2, 0.3); ghost(10.0, -15, 0, 380, 1.2); P(X.slide_down(1300, 300, 0.4), 10.85, -18, 0.2, 0.3); P(S.boing(0.45), 11.24, -10, 0.2, 0.2); P(S.thud(0.35), 11.24, -7)
    # 4
    b.at('s4'); P(ref_whistle(0.35, 2), 0.02, -14, 0.1, 0.4); crowd(0, 5.2, -25); [P(X.heart(1.0, 0.7, 0.85), t, -16) for t in (0.9, 1.75)]; P(Y.ice(1.5, 5), 2.6, -13, 0, 0.45); P(Y.sparkle(1.6, 900, 26, 6), 2.9, -21, 0, 0.5); [ghost(3.0 + 0.6 * i, -21, 0.4 * (-1) ** i, 700, 1.0) for i in range(3)]; P(Y.murmur(1.6, 20, 9), 3.2, -19, 0, 0.3)
    bed(sizzle(2.4), 5.2, 7.2, -14, 0.1, 0.6); [P(X.swish(0.2, 300, 900), t, -15, 0.3) for t in np.arange(5.25, 7.0, 0.29)]; bed(Wi, 5.7, 11.9, -9, 0.7, 0.8); P(S.whoosh(1.9, 200, 1700), 6.0, -9, 0, 0.3); [(P(S.pop(260 + 30 * i, 800, 0.12), 8.75 + 0.2 * i, -11, 0.5 * (-1) ** i, 0.35), ghost(8.8 + 0.2 * i, -18, 0.5 * (-1) ** i, 520 + 40 * i, 0.7)) for i in range(6)]; P(S.impact(1.0, 0.7), 10.22, -9, 0, 0.3); roar(10.3, 1.5, -15, 5); [ghost(10.3 + 0.3 * i, -17, 0.5 * (-1) ** i, 760, 0.5) for i in range(4)]
    # 5
    b.at('s5'); crowd(0, 4.6, -14, 0.1, 0.6); steps(np.arange(0.03, 1.5, 0.16), -10); [kick(t, -15, i) for i, t in enumerate((0.25, 0.7, 1.1))]; kick(1.62, -5, 2); P(S.whoosh(0.6, 500, 2200), 1.64, -12); kick(2.86, -1, 3); P(S.whoosh(0.5, 600, 3600), 2.87, -8); goal(3.32, 2.0, 8); [P(X.creak(0.5, 160, 5), 4.35, -17)]; ghost(4.4, -17, 0, 360, 1.0); P(S.pop(500, 1000), 5.98, -15); freed(6.55, -11, 3); P(Y.sparkle(1.4, 1500, 40, 9), 7.1, -15, 0, 0.55); bed(Wi, 8.0, 14.2, -24); [ghost(t, -24, p, 420, 1.8) for t, p in ((8.6, -.3), (10.8, .3))]
    # 6
    b.at('s6'); P(Y.sparkle(1.6, 1700, 26, 4), 0.1, -19, 0, 0.5); P(S.impact(1.3, 0.9), 2.46, -7, 0, 0.35); [ghost(2.6 + 0.4 * i, -14, 0.5 * (-1) ** i, 420 + 60 * i, 1.0) for i in range(4)]; P(S.whoosh(1.4, 200, 2200), 3.1, -10, 0, 0.3); P(Y.sparkle(1.2, 1900, 30, 6), 4.8, -15, 0, 0.5); [ghost(6.5 + 0.7 * i, -21, 0.4, 380, 1.4) for i in range(2)]; [P(X.heart(1.0, 0.7, 0.9), t, -10) for t in (8.4, 9.15, 9.85, 10.45, 11.0)]; P(X.creak(0.4, 120, 4), 8.95, -14); P(Y.ice(1.0, 6), 9.8, -16, 0, 0.45)
    P(S.impact(1.6, 1.0), 12.16, -3, 0, 0.35); roar(12.16, 1.0, -8, 6); steps(np.arange(12.25, 13.0, 0.085), -11); P(S.whoosh(0.7, 300, 2400), 12.2, -9)
    # 7
    b.at('s7'); crowd(0, 9.4, -13, 0.05, 0.2); kick(0.5, 0, 1); P(S.whoosh(0.55, 600, 3600), 0.51, -8); kick(1.96, -4, 2); P(S.whoosh(0.6, 500, 2000), 1.98, -11); P(S.thud(0.25), 2.5, -4); P(S.whoosh(0.3, 800, 3000), 2.5, -10); steps(np.arange(3.14, 4.3, 0.13), -9); [P(X.swish(0.26, 400, 1500), t, -10, p) for t, p in ((3.24, -.4), (3.56, .4), (3.9, -.4))]; kick(4.46, 0, 3); P(S.whoosh(0.4, 600, 3600), 4.47, -8); kick(5.56, -4, 4); P(S.whoosh(0.4, 500, 2000), 5.57, -12); kick(6.04, -2, 5); kick(6.64, -4, 6); kick(6.92, -2, 7)
    [(goal(t, -1.5 + 0.7 * i, 10 + i), freed(t + 0.1, -16 + i * 0.5, 4 + i)) for i, t in enumerate(GOALS)]; roar(7.4, 2.0, -9, 20); P(Y.sparkle(1.8, 1800, 60, 9), 7.4, -13, 0, 0.55); P(S.whoosh(1.4, 300, 2600), 7.4, -12, 0, 0.35)
    # 8
    b.at('s8'); bed(Wi, 0, 9.2, -20); crowd(0, 9.2, -25); [P(Y.bigtick(i % 2 == 0) if hasattr(Y, 'bigtick') else S.tick(), t, -8, 0, 0.35) for i, t in enumerate((2.03, 2.73, 3.64, 4.55, 5.45, 6.36, 7.27, 8.18, 9.09))]; ghost(3.3, -17, 0, 330, 1.0); [P(X.creak(0.6, 70 + 12 * i, 3 + i), 4.15 + 0.42 * i, -10, 0.4 * (-1) ** i, 0.3) for i in range(4)]; P(X.slide_up(140, 700, 1.6), 4.2, -18, 0, 0.3); P(S.thud(0.4), 5.9, -7, 0, 0.3)
    steps(np.arange(6.14, 7.0, 0.17), -9); P(S.impact(1.4, 0.9), 7.07, -5, 0, 0.35); P(S.thud(0.4), 7.58, -4); P(X.rustle(0.5, 3), 7.6, -13); P(S.pop(260, 620, 0.12), 7.6, -13); P(S.whoosh(0.9, 300, 900), 7.65, -18); [P(X.heart(1.0, 0.7, 0.9), t, -12) for t in (8.0, 8.75)]
    # 9
    b.at('s9'); [P(X.heart(1.0, 0.7, 0.9), t, -10) for t in (0.1, 0.9)]; bed(Wi, 0, 1.4, -20); P(S.whoosh(0.35, 2600, 500), 1.3, -13); bed(sizzle(1.8, 3), 1.38, 3.06, -14, 0.05, 0.1); P(X.swish(0.3, 300, 1100), 2.36, -12); P(S.whoosh(0.7, 500, 1500), 2.42, -15); P(X.heart(1.0, 0.7, 0.9), 3.12, -10); P(X.rustle(0.4, 5), 3.45, -13); P(S.whoosh(0.8, 250, 2200), 3.72, -8, 0, 0.3); P(S.whoosh(0.5, 1800, 500), 4.45, -12)
    kick(4.9, 2, 1); P(S.impact(2.0, 1.0), 4.9, -2, 0, 0.35); P(fireball(3.0), 4.95, -8, 0, 0.2); P(S.whoosh(1.2, 400, 3200), 5.0, -9); [P(X.creak(0.4, 90, 6 + i), 6.3 + 0.3 * i, -17, 0.4 * (-1) ** i, 0.3) for i in range(2)]; P(S.whoosh(0.5, 900, 3200), 6.9, -8); P(fireball(0.75, 9), 7.85, -15, 0, 0.2); P(X.heart(1.0, 0.7, 0.9), 7.95, -10)
    goal(8.6, 5.0, 8); P(S.impact(2.2, 1.0), 8.6, -1, 0, 0.35); P(Y.cheer(2.7, 44, 21, 0.05), 8.7, -6, 0, 0.35); P(ref_whistle(0.3, 3), 9.75, -15, 0.2, 0.4); P(ref_whistle(0.3, 4), 10.15, -15, 0.2, 0.4); P(ref_whistle(0.7, 5), 10.55, -15, 0.2, 0.4); [P(Y.firework(0.7, i), t, -15, p, 0.4) for i, (t, p) in enumerate(((9.3, -.5), (10.2, .5)))]
    # 10
    b.at('s10'); crowd(0, 2.7, -24); P(X.creak(0.6, 100, 8), 0.3, -15, 0, 0.3); freed(1.5, -11, 5); ghost(1.7, -20, 0, 620, 1.2); P(Y.sparkle(0.9, 1800, 20, 6), 3.4, -19, 0, 0.5); P(S.whoosh(1.0, 300, 900), 3.45, -19); P(S.whoosh(1.1, 300, 1100), 5.35, -18); P(S.pop(500, 1100), 6.5, -17); P(X.swish(0.3), 7.72, -14); P(X.heart(1.0, 0.7, 0.85), 7.9, -15); bed(Wi, 7.6, 12.0, -23); P(Y.sparkle(1.0, 1500, 20, 7), 8.6, -19, 0, 0.5); freed(9.75, -12, 6); P(Y.sparkle(1.8, 1900, 60, 8), 10.3, -15, 0, 0.55); P(crowd_clap(1.4, 7, 40), 10.6, -21, 0, 0.4)
    # 11
    b.at('s11'); E = TOTAL - SC['s11']; crowd(0, E, -16, 0.05, 0.2); roar(0.02, 2.6, -11, 9); [P(Y.firework(0.8, 5 + i), t, -15, p, 0.4) for i, (t, p) in enumerate(((0.4, -.5), (1.5, .5), (5.6, -.4), (7.6, .4)))]; [(P(S.pop(420, 1100), t, -9), P(S.impact(0.8, 0.6), t, -13, 0, 0.3), P(Y.sparkle(0.7, 1900, 16, 3), t, -18, 0, 0.4)) for t in (2.95, 3.72)]; roar(8.0, 0.8, -14, 11)
    return b.out()


def under(vo, depth=8.0):
    """Effects step back while the voice speaks (the mixer ducks only the music): up to `depth` dB, 40 ms in, 220 ms out, looking 60 ms ahead."""
    h = 480; x = np.pad(vo, (0, h - len(vo) % h)).reshape(-1, h); e = np.sqrt(np.mean(x ** 2, 1)); on = np.clip((20 * np.log10(e + 1e-6) + 46) / 14, 0, 1); on = np.maximum.reduce([np.roll(on, -k) for k in range(7)]); g = np.zeros(len(on)); a = 0.0
    for i, v in enumerate(on): a += (v - a) * (0.22 if v > a else 0.045); g[i] = a
    return (10 ** (-depth * np.interp(np.arange(N), np.arange(len(g)) * h + h / 2, g) / 20)).astype(np.float32)


def main():
    t0 = time.time(); vo = H0.narration(CUES); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx); mu, fx = jm.result(), js.result()
    fx = fx * under(vo, 11.5)
    S.write(AUD / 'music.wav', mu.T); S.write(AUD / 'sfx_bed.wav', fx.T)
    print(f'music and sfx {time.time() - t0:.0f}s, peaks: voice {np.abs(vo).max():.2f} music {np.abs(mu).max():.2f} sfx {np.abs(fx).max():.2f}')
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made, see build_audio.py; the end lies after the film so that the last note is not faded)\n0,{TOTAL + 2},{AUD / "music.wav"},-15.5\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db (self-made, see build_audio.py)\n0,{AUD / "sfx_bed.wav"},-5\n')
    if '--no-mix' in sys.argv: return
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tail', '0', '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)
    print(f'total {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
