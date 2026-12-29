"""The final (Roast Duck 7 - 0 Phi Du, both teams are people): narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-29_final_7_0/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/final_7_0/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene (m.at('s4') moves the clock) and mirror the scene files s1.js ... s11.js.
Music: the "terrace song" in D (re fa# la ti la fa# mi la), brass and drums for the match, in D minor on low brass for team Phi Du;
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
SC, CUES, TOTAL = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ROOT / 'engine/episodes/final_7_0/vo_cues.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION]))"]))
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
SONG = [(0, 62, 1), (1, 66, .5), (1.5, 69, .5), (2, 71, 1.5), (3.5, 69, .5), (4, 66, 1), (5, 64, 1), (6, 69, 2)]            # re fa# la ti la fa# mi la
RIVAL = [(0, 62, 1), (1, 65, .5), (1.5, 69, .5), (2, 70, 1.5), (3.5, 69, .5), (4, 65, 1), (5, 64, 1), (6, 62, 2)]
WIN = SONG[:6] + [(5, 69, 1), (6, 71, 1), (7, 74, 3)]
DUCK = [(0, 69, 1), (1, 71, .5), (1.5, 69, .5), (2, 66, 1), (3, 64, 1), (4, 62, 2)]
GOALS = [1.02, 2.72, 4.78, 6.28, 7.16]                                                               # scene 7, the same as G in s7.js
HIT, IN = 5.35, 9.54                                                                                # scene 9: the overhead kick, and the ball in the net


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
    ODD = [38, 50, 56, 62]                                                                          # re and sol#: the colour of team Phi Du
    MB = [(38, 4), (43, 4), (45, 4), (38, 4)]; MM = [(38, 3), (34, 4), (36, 4), (33, 4)]
    UP = [62, 66, 69, 74, 78, 81, 86]
    # ---- 1. both teams walk out; the cup; the duck stall; the seizure sign
    m.at('s1'); hit(0, D, 0.9, 0.7); march(0.05, 2.1, 0.13, MB, 0.9); tune(0.05, 0.26, brass, 0.62); pad(D + [69], 0, 2.15, 0.4, 2200)
    pad(G + [67, 71], 2.1, 3.55, 0.55, 2600, 0.05, 0.1); harp(UP, 2.18, 0.07, 0.6); A(Y.choir([67, 71, 74], 1.3, 'a', 0.1, 0.2), 2.18, 0.5, rv=0.45)
    stroll(3.55, 6.1, 0.36, [(38, [57, 62, 66]), (43, [55, 59, 62])], 0.9); tune(3.6, 0.36, lambda n, d: reed(n, d), 0.55, DUCK); pad(D, 3.5, 6.2, 0.24, 1100); hit(6.62, ODD, 1.0, 1.2); A(Y.braam(1.6, 26), 6.62, 0.8, rv=0.35); pad(ODD + [68], 6.62, 8.0, 0.46, 1200, 0.1, 0.2, 7); beats((7.2, 7.6), 0.6)
    # ---- 2. the team, the uncle and his lesson, the old photo, team Phi Du
    m.at('s2'); march(0.05, 2.65, 0.14, [(38, 4), (43, 4)], 0.7); tune(0.05, 0.29, lambda n, d: reed(n, d), 0.5, SONG, 12); stroll(2.7, 7.6, 0.40, [(38, [57, 62, 66]), (43, [55, 59, 62]), (45, [57, 61, 64])], 1.0); tune(2.8, 0.40, lambda n, d: reed(n, d), 0.52, DUCK); tune(5.1, 0.30, lambda n, d: box(n, d * 2), 0.5, DUCK[:4], 12); pad(D, 2.7, 7.7, 0.24, 1100)
    A(X.slide_up(300, 1300, 0.5), 6.02, 0.22, 0, 0.3); A(X.slide_down(1300, 330, 0.42), 6.58, 0.22, 0, 0.3); harp([69, 74, 78, 81], 7.05, 0.05, 0.5)
    pad(BM, 7.7, 9.5, 0.36, 900, 0.3); pad(EM, 9.4, 11.1, 0.36, 900, 0.3); tune(7.9, 0.42, lambda n, d: piano(n, max(1.6, d), 0.6), 0.62, DUCK[:5], -2); A(Y.glass([74, 78, 81], 2.0, 0.3, 0.6, 0.5), 9.9, 0.4, rv=0.55)
    hit(11.16, ODD, 0.95, 1.1); A(Y.braam(1.8, 26), 11.16, 0.75, rv=0.35); pad(ODD, 11.2, 15.3, 0.45, 1000, 0.4, 0.3, 6); march(11.4, 13.4, 0.17, MM, 0.6); tune(11.4, 0.29, low_brass, 0.45, RIVAL[:6]); hit(13.5, ODD, 0.9, 1.2); A(Y.drone(26, 1.9, 0.1, 0.3), 13.46, 0.9); beats((14.1, 14.7), 0.6)
    # ---- 3. kick-off; three men on Ohm; the giant keeper
    m.at('s3'); pad(AA, 0, 0.6, 0.4, 1800, 0.3, 0.05, 12); march(0.62, 3.7, 0.12, MB, 0.95); tune(0.65, 0.24, brass, 0.5, SONG[:5]); pad(ODD, 2.0, 4.7, 0.42, 1500, 0.9, 0.05, 9)
    for i, t in grid(3.72, 4.72, 0.115): A(S.pluck((50, 53, 56, 53)[i % 4] + (12 if i % 8 > 3 else 0), 0.14, 1700), t, 0.55, 0.3 * (-1) ** i, 0.25)
    march(4.74, 5.06, 0.107, MB, 1.0); hit(5.64, GM, 0.85, 0.6); [A(Y.horns([n], 0.24, 900, 0.02, 0.06), t, 0.55, -0.1, 0.2) for n, t in ((46, 5.86), (45, 6.04), (44, 6.22))]
    march(6.42, 7.4, 0.115, MB, 1.0); pad(D + [69], 6.42, 8.8, 0.5, 2600, 0.7, 0.03, 12); A(Y.rise(1.3, 200, 5000), 7.45, 0.34, rv=0.2); hit(8.82, ODD, 0.85, 0.5); pad(GM, 8.9, 10.4, 0.36, 900, 0.2, 0.2); [A(piano(n, 1.6, 0.6), t, 0.6, 0.1, 0.4) for n, t in ((67, 9.2), (62, 9.55), (58, 9.9))]; stroll(10.42, 11.75, 0.33, [(38, [56, 62, 65])], 0.9); tune(10.45, 0.27, low_brass, 0.42, RIVAL[:4])
    # ---- 4. half-time; the notebook; nobody guards the ten others
    m.at('s4'); pad(DM, 0, 1.6, 0.42, 900, 0.5); pad(BB, 1.5, 2.9, 0.42, 1000, 0.3); [A(piano(n, 2.2, 0.6), t, 0.75, 0.1, 0.45) for n, t in ((69, 0.3), (65, 0.9), (64, 1.5), (62, 2.1))]; pad(GM, 2.8, 4.9, 0.42, 1000, 0.3); tune(2.95, 0.30, lambda n, d: box(n, d * 2), 0.55, RIVAL[:6], 12)
    pad(ODD, 4.86, 6.9, 0.46, 1300, 0.2, 0.1, 8); [hit(t, ch, 0.42, 0.3) for t, ch in ((5.5, DM), (6.0, GM), (6.45, ODD))]; march(6.9, 8.5, 0.13, MM, 0.7); tune(6.92, 0.26, low_brass, 0.42, RIVAL[:6]); hit(8.5, GM, 0.6, 0.4)
    pad(A7 + [67], 9.06, 10.36, 0.5, 2000, 0.4, 0.04, 11); A(Y.rise(1.15, 160, 4800), 9.2, 0.36, rv=0.2); hit(10.38, D, 0.9, 0.7); march(10.45, 12.33, 0.13, MB, 0.8); tune(10.45, 0.235, brass, 0.52, SONG); harp(UP, 10.42, 0.07, 0.5)
    # ---- 5. 1-0; and the small print
    m.at('s5'); march(0, 3.98, 0.115, MB, 1.0); tune(0.05, 0.23, brass, 0.5); pad(D + [69], 2.0, 4.0, 0.52, 2800, 1.2, 0.03, 12); A(Y.rise(0.7, 200, 5200), 3.3, 0.36, rv=0.2); hit(4.02, D, 1.0, 0.9); A(Y.crash(), 4.02, 0.5); tune(4.06, 0.13, brass, 0.6, SONG[:6])
    stroll(5.05, 6.85, 0.34, [(38, [56, 62, 65]), (36, [55, 60, 63])], 0.9); tune(5.1, 0.27, low_brass, 0.45, RIVAL[:6]); A(Y.drone(26, 4.0, 0.4, 0.2), 6.88, 0.85); pad(ODD, 6.9, 10.85, 0.42, 1100, 0.8, 0.05, 6); [A(S.pluck(n, 0.3, 1200), t, 0.5, 0.2 * (-1) ** i, 0.35) for i, (n, t) in enumerate(((62, 7.3), (63, 7.75), (62, 8.2), (63, 8.65), (65, 9.1), (63, 9.55), (62, 10.0), (63, 10.4)))]
    hit(10.92, ODD, 1.05, 1.2); A(Y.braam(1.6, 26), 10.92, 0.85, rv=0.35); pad(ODD + [68], 10.95, 12.23, 0.5, 1500, 0.05, 0.15, 11)
    # ---- 6. defend, or attack?
    m.at('s6'); pad(D + [69], 0, 2.25, 0.46, 1900, 0.3, 0.2); harp(UP, 0.9, 0.09, 0.45); A(Y.choir([66, 69, 74], 1.3, 'a', 0.2, 0.3), 0.95, 0.4, rv=0.5); pad(BB, 2.25, 3.5, 0.46, 900, 0.1, 0.2); [A(piano(n, 1.8, 0.6), t, 0.75, 0.1, 0.45) for n, t in ((70, 2.35), (69, 2.75), (65, 3.1))]
    march(3.45, 5.4, 0.125, MM, 0.85); pad(ODD + [68], 3.5, 5.42, 0.46, 1800, 0.8, 0.03, 11); hit(5.44, GM, 0.95, 0.8); A(Y.braam(1.2, 26), 5.44, 0.6, rv=0.35); pad(GM, 5.6, 6.55, 0.36, 900, 0.1, 0.2)
    pad(G, 6.55, 8.0, 0.40, 1300, 0.4, 0.2); pad(EM, 7.9, 9.05, 0.40, 1200, 0.3, 0.2); tune(6.7, 0.36, lambda n, d: piano(n, max(1.6, d), 0.6), 0.72, DUCK); A(Y.drone(33, 1.4, 0.2, 0.1), 9.0, 0.8); pad(A7 + [67, 73], 9.0, 10.38, 0.58, 2600, 1.0, 0.02, 13); A(Y.rise(1.2, 140, 5400), 9.2, 0.42, rv=0.2); [A(Sn, t, 0.1 + 0.4 * (t - 9.4), 0, 0.2) for _, t in grid(9.4, 10.36, 0.09)]; hit(10.42, D, 1.0, 0.8); A(Y.crash(), 10.42, 0.55); march(10.45, 11.23, 0.112, MB, 1.0)
    # ---- 7. five goals
    m.at('s7'); march(0, 7.28, 0.112, [(38, 4), (43, 4), (45, 4), (40, 3)], 0.92); tune(0.05, 0.224, brass, 0.54); tune(1.9, 0.224, brass, 0.54, WIN[:8]); tune(3.7, 0.224, brass, 0.58, SONG, 2); tune(5.5, 0.224, brass, 0.60, WIN[:8], 2); pad(D + [66, 69], 0, 3.6, 0.45, 2600, 0.1, 0.1); pad(EM + [68, 71], 3.6, 7.3, 0.5, 2900, 0.1, 0.1, 10)
    for i, t in enumerate(GOALS): hit(t, [D, G, AA, BM, D][i], 0.62 + 0.06 * i, 0.5); A(Y.crash(), t, 0.3); harp([[74, 78, 81], [74, 79, 83], [76, 81, 85], [78, 83, 86], [81, 86, 90]][i], t + 0.08, 0.05, 0.5)
    march(7.4, 8.9, 0.125, [(43, 4), (45, 4)], 0.9); pad(G + [67, 71, 74], 7.4, 8.2, 0.62, 2800, 0.05, 0.1); pad(AA + [69, 73, 76], 8.15, 8.97, 0.62, 2900, 0.05, 0.1); A(Y.choir([67, 71, 74, 79], 0.9, 'a', 0.1, 0.1), 7.4, 0.55, rv=0.5); A(Y.choir([69, 73, 76, 81], 0.8, 'a', 0.05, 0.15), 8.15, 0.55, rv=0.5)
    # ---- 8. ten seconds, one goal short, a wall of eleven
    m.at('s8'); A(Y.drone(26, 9.3, 0.4, 0.4), 0, 0.85); pad(ODD, 0, 2.95, 0.34, 900, 0.5, 0.2, 5); [A(S.pluck(n, 0.25, 1500), 0.95 + 0.455 * i, 0.5, 0.2 * (-1) ** i, 0.35) for i, n in enumerate((62, 62, 63, 62))]; pad([50, 56, 59, 65], 2.9, 6.0, 0.55, 1900, 1.8, 0.05, 11); march(3.0, 5.3, 0.13, MM, 0.8); tune(3.4, 0.26, low_brass, 0.45, RIVAL[:6]); hit(5.38, ODD, 0.95, 0.8)
    march(6.02, 7.2, 0.112, MM, 1.0); hit(7.26, ODD, 0.7, 0.5); hit(7.94, GM, 0.9, 0.7); pad(BB, 8.0, 9.33, 0.4, 900, 0.2, 0.2); [A(piano(n, 2.0, 0.6), t, 0.7, 0.1, 0.45) for n, t in ((65, 8.2), (62, 8.6), (58, 9.0))]
    # ---- 9. turn it in the last minute
    m.at('s9'); A(Y.glass([69, 74, 81], 2.0, 0.4, 0.4, 0.5), 0, 0.5, rv=0.55); pad([50, 57, 64], 0, 1.85, 0.32, 1000, 0.3, 0.1); tune(1.85, 0.27, lambda n, d: reed(n, d), 0.55, DUCK); pad(G, 1.8, 3.95, 0.36, 1300, 0.1, 0.1); A(X.slide_up(300, 1300, 0.5), 2.97, 0.2, 0, 0.3)
    pad(A7, 3.9, 5.32, 0.5, 2000, 0.8, 0.02, 12); beats((3.92, 4.22, 4.48), 0.75); [A(Sn, t, 0.1 + 0.35 * (t - 4.5), 0, 0.2) for _, t in grid(4.5, 5.3, 0.085)]; A(Y.rise(1.1, 140, 5600), 4.25, 0.42, rv=0.2)
    hit(HIT, D, 1.05, 0.9); A(Y.crash(), HIT, 0.6); march(5.45, 8.0, 0.112, MB, 1.05); tune(5.5, 0.25, brass, 0.68, SONG); pad(D + [66, 69, 74], 5.4, 6.8, 0.6, 2900, 0.05, 0.1, 13); pad(AA + [69, 73], 6.75, 8.04, 0.62, 3100, 0.05, 0.02, 13); A(Y.choir([62, 66, 69, 74], 2.5, 'a', 0.2, 0.05), 5.45, 0.5, rv=0.45)
    A(Y.strings([81, 82], 1.25, 4200, 0.3, 0.04, trem=15), 8.14, 0.30, rv=0.4); [A(S.pluck(n, 0.3, 1300), t, 0.45, 0, 0.4) for n, t in ((57, 8.5), (58, 8.86), (57, 9.12))]
    hit(IN, D, 1.1, 1.5); A(Y.crash(), IN, 0.75); A(Y.choir([62, 66, 69, 74, 78], 2.3, 'a', 0.02, 0.4), IN, 0.7, rv=0.5); march(9.6, 11.95, 0.125, [(38, 4), (43, 4), (45, 4)], 1.0); tune(9.65, 0.255, brass, 0.70, WIN); harp(UP + [90], 9.6, 0.06, 0.6); pad(D + [66, 69, 74], IN, 11.95, 0.55, 2900, 0.02, 0.2)
    # ---- 10. the contract is torn; the old photo; seven-nil the other way round
    m.at('s10'); march(0, 1.35, 0.13, MB, 0.7); tune(0.05, 0.26, brass, 0.45, SONG[:4]); pad(EM, 1.4, 3.15, 0.44, 1200, 0.2, 0.2); hit(1.88, EM, 0.5, 0.5); pad(G + [67], 3.1, 4.5, 0.5, 1800, 0.25, 0.2); tune(3.15, 0.30, lambda n, d: Y.strings([n, n + 12], d, 3400, 0.05, 0.12), 0.5, DUCK[:5])
    pad(BM, 4.4, 5.9, 0.40, 1000, 0.3, 0.2); pad(G, 5.8, 7.2, 0.40, 1100, 0.3, 0.2); pad(EM, 7.1, 8.45, 0.42, 1100, 0.3, 0.1); tune(4.5, 0.50, lambda n, d: piano(n, max(1.6, d), 0.6), 0.78, SONG); hit(8.52, BM, 0.5, 0.9); pad(BM, 8.5, 9.9, 0.42, 1000, 0.2, 0.2); [A(piano(n, 1.8, 0.6), t, 0.7, 0.1, 0.45) for n, t in ((66, 8.6), (62, 9.0), (59, 9.4))]
    pad(G + [67, 71], 9.86, 11.1, 0.52, 1900, 0.3, 0.1); pad(AA + [69, 73], 11.0, 12.3, 0.58, 2400, 0.1, 0.1); pad(D + [66, 69, 74], 12.2, 13.55, 0.62, 2700, 0.1, 0.3); tune(9.95, 0.36, lambda n, d: Y.strings([n, n + 12], d, 3800, 0.06, 0.12), 0.6, DUCK + [(6, 66, 1), (7, 69, 1), (8, 74, 2)]); A(Y.choir([62, 66, 69, 74], 2.4, 'a', 0.4, 0.4), 11.1, 0.55, rv=0.55); harp(UP + [90, 93], 11.1, 0.10, 0.45); beats((11.1, 11.65, 12.2, 12.75), 0.6, 46)
    # ---- 11. Roast Duck 7, Phi Du 0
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


def clang(dur=1.6):
    """The ball hits the crossbar: a hollow steel tube."""
    n = int(dur * SR); t = np.arange(n) / SR; x = sum(a * np.sin(2 * np.pi * f * t + f) * np.exp(-t * d) for f, a, d in ((212, 0.9, 5), (531, 1.0, 4.2), (1016, 0.75, 5), (1640, 0.5, 7), (2390, 0.32, 10), (3310, 0.2, 14))); x += 0.8 * np.sin(2 * np.pi * 120 * t) * np.exp(-t * 30); return (0.42 * x * np.minimum(1, t / 0.0015) * np.minimum(1, (dur - t) / 0.1)).astype(np.float32)


def tear(dur=0.55, seed=11):
    """Thick paper is torn from top to bottom."""
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); x = S.bandpass(r.standard_normal(n).astype(np.float32), 2600, 0.5); g = np.repeat(r.uniform(0.25, 1.0, n // 260 + 1), 260)[:n]; x = x / np.abs(x).max() * g * (0.5 + 0.5 * t / dur) * np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.05); return (0.9 * x).astype(np.float32)


def sizzle(dur=2.0, seed=4):
    n = int(dur * SR); r = np.random.default_rng(seed); x = 0.35 * S.highpass(r.standard_normal(n).astype(np.float32), 4200); c = np.zeros(n, np.float32)
    for k in r.integers(0, n - 600, int(26 * dur)): c[k:k + 500] += r.uniform(0.3, 1) * r.standard_normal(500) * np.exp(-np.arange(500) / 60)
    x = x / np.abs(x).max() * 0.35 + S.highpass(c, 1800) * 0.4; return x.astype(np.float32)


def crowd_clap(dur=1.0, seed=5, n=60):
    """Many hands, none together."""
    N0 = int((dur + 0.2) * SR); y = np.zeros((2, N0), np.float32); r = np.random.default_rng(seed); c = S.clap()
    for _ in range(n): k = int(r.uniform(0, dur) * SR); g = r.uniform(0.15, 0.5); p = r.uniform(0.2, 0.8); L = min(len(c), N0 - k); y[0, k:k + L] += c[:L] * g * p; y[1, k:k + L] += c[:L] * g * (1 - p)
    return y / (np.abs(y).max() + 1e-6) * 0.7


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    Wi, Mu = Y.wind(14), Y.murmur(voices=22)
    def bed(x, t0, t1, g, fi=0.4, fo=0.4): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    crowd = lambda t0, t1, g=-20, fi=0.4, fo=0.4: bed(Mu, t0, t1, g, fi, fo)
    def roar(t, dur=2.0, g=-9, seed=8): P(Y.cheer(dur, 36, seed, 0.08), t, g, 0, 0.35); P(crowd_clap(dur, seed), t + 0.1, g - 7, 0, 0.3)
    def goal(t, big=0.0, seed=8): P(net(0.9, seed), t, -6 + big, 0, 0.15); P(S.impact(1.2, 0.8), t, -10 + big, 0, 0.3); roar(t + 0.05, 1.7 + 0.2 * big, -10 + big, seed)
    kick = lambda t, g=-5, seed=1: P(boot(1.0, seed), t, g, 0, 0.15)
    page = lambda t, g=-12, s=1: (P(X.rustle(0.32, s), t, g), P(X.swish(0.26, 500, 1900), t, g - 3)); flip = lambda t: (P(X.swish(0.3, 300, 1100), t - 0.07, -13), P(S.whoosh(0.8, 500, 1500), t, -17))
    # 1
    b.at('s1'); crowd(0, 3.5, -13, 0.05, 0.3); roar(0.05, 2.0, -13); steps(np.arange(0.12, 2.1, 0.30), -12); P(Y.sparkle(1.2, 1800, 36, 2), 2.2, -15, 0, 0.5); roar(2.2, 1.2, -17, 3); bed(sizzle(2.6), 3.52, 6.3, -15, 0.1, 0.1); P(Y.murmur(2.2, 20, 9), 3.7, -20, 0, 0.3); [P(X.rustle(0.18, 6 + i), t, -20) for i, t in enumerate((3.9, 4.6, 5.4))]; P(S.whoosh(0.35, 400, 2400), 6.32, -9); P(S.impact(1.6, 1.0), 6.62, -4, 0, 0.35); P(S.thud(0.45), 6.62, -1); P(Y.clunk(1.2, 0.4), 6.64, -8); P(Y.murmur(1.0, 26, 9), 6.8, -16, 0, 0.3); [P(X.heart(1.0, 0.7, 0.85), t, -13) for t in (7.25, 7.7)]
    # 2
    b.at('s2'); crowd(0, 2.7, -16, 0.05); roar(0.95, 1.6, -15, 3); P(X.rustle(0.5, 2), 0.1, -19); bed(sizzle(3.0), 2.68, 7.7, -15, 0.15, 0.2); [P(X.swish(0.22, 300, 800), t, -17, 0.2) for t in np.arange(2.75, 4.0, 0.35)]; crowd(2.7, 11.1, -28); flip(6.02); P(Y.clunk(1.5, 0.3), 7.05, -12); P(sizzle(0.6, 9), 7.05, -8); P(S.pop(420, 900), 7.15, -18)
    bed(sizzle(3.0, 5), 7.6, 11.1, -24, 0.2, 0.3); page(8.5, -13, 3); P(X.swish(0.3), 8.6, -16); [P(Y.step(0.7), t, -18) for t in (8.0, 8.35, 8.7)]; P(S.boing(0.3), 10.0, -22); P(S.impact(1.6, 1.0), 11.16, -5, 0, 0.35); crowd(11.2, 15.3, -24); [P(S.thud(0.4), t, -10, p, 0.3) for t, p in ((11.45, -.3), (11.95, .3), (12.45, 0))]; P(S.impact(1.4, 0.9), 13.5, -7, 0, 0.35); P(S.pop(300, 800), 13.56, -12)
    # 3
    b.at('s3'); crowd(0, 11.7, -17, 0.05, 0.3); P(ref_whistle(0.62), 0.42, -7, 0.1, 0.35); roar(0.75, 1.2, -15, 4); kick(0.95, -12); steps(np.arange(1.52, 3.4, 0.17), -11); [kick(t, -15, i) for i, t in enumerate((1.9, 2.5, 3.1))]; [P(S.whoosh(0.45, 300, 1800), t, -13, p) for t, p in ((2.2, -.5), (2.7, .5), (3.2, 0))]; [P(X.swish(0.22, 400, 1500), t, -12, p) for t, p in ((3.8, -.4), (4.2, .4))]; steps(np.arange(3.8, 4.7, 0.13), -13); P(Y.murmur(1.0, 24, 9), 3.8, -17, 0, 0.3)
    steps(np.arange(4.76, 5.05, 0.13), -9); P(S.whoosh(0.4, 700, 2600), 4.85, -9); kick(5.06, -4, 5); P(X.rustle(0.5, 4), 5.1, -11); P(S.thud(0.5), 5.64, -1, 0, 0.25); P(X.swish(0.5, 300, 700), 5.7, -15); P(Y.murmur(1.0, 26, 9), 5.7, -13, 0, 0.3); steps(np.arange(6.44, 6.85, 0.16), -10); kick(6.985, -1); P(S.whoosh(0.9, 500, 3000), 7.0, -9); P(S.whoosh(0.5, 200, 1500), 8.35, -11, 0.3, 0.3); P(S.thud(0.35), 8.8, -2, 0.3, 0.25); P(boot(0.8, 9), 8.8, -5, 0.3, 0.2); P(Y.murmur(1.2, 30, 4), 8.95, -12, 0, 0.3); P(S.thud(0.45), 9.3, -9); [P(S.tick(), t, -12, 0.2, 0.2) for t in (10.63, 10.9, 11.1)]
    # 4
    b.at('s4'); P(ref_whistle(0.35, 2), 0.02, -13, 0.1, 0.4); crowd(0, 6.9, -26); [P(X.heart(1.0, 0.7, 0.85), t, -15) for t in (1.1, 1.8)]; [P(Y.step(0.8), t, -15 - (i % 2) * 4) for i, t in enumerate((2.95, 3.3, 3.6, 3.95, 4.2))]; P(Y.sparkle(0.8, 1100, 12, 6), 4.1, -21, 0, 0.5); [page(t, -9, i + 2) for i, t in enumerate((4.9, 5.32, 5.84, 6.3))]; steps(np.arange(6.95, 8.1, 0.15), -14); P(ref_whistle(0.22, 6), 6.95, -19, 0.3, 0.4); P(S.whoosh(0.4, 500, 2200), 8.15, -10); P(S.thud(0.4), 8.5, -5); P(Y.clunk(1.0, 0.5), 8.86, -9); roar(8.6, 0.5, -18, 5); page(9.1, -15, 7); P(X.heart(1.0, 0.7, 0.9), 9.6, -14); P(S.impact(1.0, 0.7), 10.38, -8, 0, 0.3); [P(S.pop(420 + 50 * i, 1000 + 60 * i, 0.1), 10.46 + 0.07 * i, -16, 0.5 * (-1) ** i, 0.3) for i in range(10)]; crowd(10.36, 12.33, -20); roar(10.8, 1.4, -18, 5)
    # 5
    b.at('s5'); crowd(0, 5.1, -14, 0.1, 0.4); steps(np.arange(0.03, 2.2, 0.085), -13); [kick(t, -15, i) for i, t in enumerate((0.25, 0.8, 1.35, 1.9))]; kick(2.5, -4, 2); P(S.whoosh(0.6, 500, 2200), 2.52, -11); kick(3.66, -1, 3); P(S.whoosh(0.4, 600, 3600), 3.67, -8); P(S.whoosh(0.4, 300, 1400), 3.8, -13, 0.3); goal(4.02, 2.0, 8); P(S.thud(0.4), 4.66, -12)
    bed(sizzle(2.0), 5.0, 6.9, -22); [P(S.pop(170 + 18 * (i % 3), 250, 0.11), 5.35 + 0.155 * i, -13, -0.2, 0.25) for i in range(7)]; page(6.45, -10, 3); P(S.whoosh(0.9, 300, 1500), 7.0, -14, 0, 0.3); [P(X.heart(1.0, 0.7, 0.9), t, -13) for t in (8.4, 9.2, 9.95, 10.5)]; P(X.swish(0.3, 300, 1200), 10.86, -11); P(S.impact(1.6, 1.0), 10.92, -4, 0, 0.35); P(Y.murmur(1.0, 28, 9), 11.4, -14, 0, 0.3)
    # 6
    b.at('s6'); crowd(0, 2.3, -24); P(Y.sparkle(1.4, 1700, 26, 4), 0.95, -18, 0, 0.5); P(Y.lamp_off(), 2.28, -8, 0, 0.3); bed(Wi, 2.25, 3.45, -18, 0.05, 0.1); steps(np.arange(3.45, 5.0, 0.09), -13); crowd(3.45, 6.5, -20); kick(5.0, -3, 3); P(S.whoosh(0.45, 600, 3200), 5.02, -9); P(net(0.9, 4), 5.44, -8, 0, 0.2); P(S.impact(1.2, 0.9), 5.44, -8, 0, 0.35); P(Y.murmur(1.2, 30, 5), 5.5, -14, 0, 0.35); P(S.thud(0.4), 5.6, -10)
    bed(sizzle(2.4, 6), 6.5, 9.0, -21); [P(X.swish(0.2, 300, 800), t, -20) for t in (6.8, 7.15, 7.5, 7.85, 8.2)]; [P(X.heart(1.0, 0.7, 0.9), t, -12) for t in (9.1, 9.7)]; P(S.impact(1.6, 1.0), 10.42, -3, 0, 0.35); roar(10.42, 0.85, -8, 6); steps(np.arange(10.5, 11.2, 0.07), -12); P(S.whoosh(0.7, 300, 2400), 10.46, -9)
    # 7
    b.at('s7'); crowd(0, 8.97, -13, 0.05, 0.2); kick(0.5, 0, 1); P(S.whoosh(0.55, 600, 3600), 0.51, -8); kick(1.96, -4, 2); P(S.whoosh(0.6, 500, 2000), 1.98, -11); P(S.thud(0.25), 2.5, -4); P(S.whoosh(0.3, 800, 3000), 2.5, -10); steps(np.arange(3.14, 4.3, 0.13), -9); [P(X.swish(0.26, 400, 1500), t, -10, p) for t, p in ((3.24, -.4), (3.56, .4), (3.9, -.4))]; [P(X.rustle(0.25, 3 + i), t, -14) for i, t in enumerate((3.36, 3.68, 4.0))]; kick(4.46, 0, 3); P(S.whoosh(0.4, 600, 3600), 4.47, -8); kick(5.56, -4, 4); P(S.whoosh(0.4, 500, 2000), 5.57, -12); kick(6.04, -2, 5); kick(6.64, -4, 6); kick(6.92, -2, 7)
    [goal(t, -1.5 + 0.7 * i, 10 + i) for i, t in enumerate(GOALS)]; roar(7.45, 1.45, -9, 20); P(Y.sparkle(1.4, 1800, 40, 9), 7.45, -16, 0, 0.55)
    # 8
    b.at('s8'); crowd(0, 9.33, -23); [P(Y.bigtick(i % 2 == 0) if hasattr(Y, 'bigtick') else S.tick(), t, -8, 0, 0.35) for i, t in enumerate((0.95, 1.4, 2.31, 3.22, 4.13, 5.04, 5.95, 6.86, 7.76, 8.67))]; steps(np.arange(2.95, 4.2, 0.075), -13); [P(S.thud(0.3), 4.15 + 0.09 * i, -13, 0.4 * (-1) ** i, 0.3) for i in range(5)]; P(S.thud(0.5), 5.36, -3, 0, 0.3); P(S.impact(1.3, 0.9), 5.36, -7, 0, 0.35)
    steps(np.arange(6.02, 7.2, 0.17), -9); kick(6.3, -14); P(X.heart(1.0, 0.7, 0.9), 6.6, -12); P(S.impact(1.2, 0.8), 7.26, -8, 0, 0.35); P(S.thud(0.45), 7.92, -3); P(X.rustle(0.5, 3), 7.95, -13); P(boot(0.6, 4), 7.98, -13); P(S.whoosh(0.9, 300, 900), 8.05, -18); [P(X.heart(1.0, 0.7, 0.9), t, -12) for t in (8.45, 9.0)]
    # 9
    b.at('s9'); P(boot(0.6, 5), 0.02, -12); [P(X.heart(1.0, 0.7, 0.9), t, -11) for t in (0.4, 1.2)]; P(S.whoosh(0.35, 2600, 500), 1.72, -14); bed(sizzle(2.0, 3), 1.8, 3.9, -14, 0.05, 0.1); flip(2.95); P(X.heart(1.0, 0.7, 0.9), 3.95, -10); P(X.rustle(0.4, 5), 4.22, -13); P(S.whoosh(0.8, 250, 2200), 4.5, -8, 0, 0.3); P(S.whoosh(0.4, 1800, 500), 5.0, -12); crowd(3.9, 9.4, -24)
    kick(HIT, 0, 1); P(S.impact(2.0, 1.0), HIT, -6, 0, 0.35); P(S.whoosh(1.4, 400, 3200), 5.45, -9); P(S.whoosh(0.9, 900, 2400), 6.6, -12); P(Y.murmur(1.2, 30, 7), 6.8, -14, 0, 0.35); P(clang(), 8.08, -3, 0, 0.4); P(S.impact(1.0, 0.7), 8.08, -9, 0, 0.3); [P(boot(0.5, 6), t, g, 0, 0.25) for t, g in ((8.44, -8), (8.86, -12), (9.07, -16))]; [P(X.heart(1.0, 0.7, 0.9), t, -10) for t in (8.6, 9.12)]
    goal(IN, 3.0, 8); P(S.impact(2.2, 1.0), IN, -5, 0, 0.35); P(Y.cheer(2.4, 44, 21, 0.05), 9.62, -6, 0, 0.35); [P(Y.firework(0.7, i), t, -15, p, 0.4) for i, (t, p) in enumerate(((10.3, -.5), (11.2, .5)))]
    # 10
    b.at('s10'); [P(ref_whistle(d, s), t, -9, 0.15, 0.4) for t, d, s in ((0.12, 0.26, 3), (0.46, 0.26, 4), (0.8, 0.6, 5))]; roar(0.1, 1.6, -12, 9); crowd(1.4, 9.8, -27); P(tear(0.55), 1.88, -3, 0, 0.12); [page(t, -14, i) for i, t in enumerate((2.6, 2.95))]; P(Y.clunk(1.4, 0.4), 3.4, -9); P(X.rustle(0.4, 8), 3.15, -14); page(4.5, -15, 4); P(S.whoosh(0.8, 300, 900), 5.4, -19); P(S.whoosh(0.7, 300, 900), 7.85, -18); P(S.impact(1.2, 0.8), 8.54, -11, 0, 0.4); P(Y.sparkle(1.0, 1500, 20, 7), 9.95, -20, 0, 0.5); crowd(9.86, 13.56, -19); roar(11.08, 2.4, -13, 11); P(crowd_clap(2.0, 7, 60), 11.3, -19, 0, 0.4)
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
