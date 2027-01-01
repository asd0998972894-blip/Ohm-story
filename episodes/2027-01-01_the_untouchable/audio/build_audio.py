"""The Untouchable: narration track, music and SFX for the whole film (all self-made), then the OHM mix.

    python3 episodes/2027-01-01_the_untouchable/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/the_untouchable/{vo_cues,times}.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds from the start of each scene; the key moments come from times.js, the same ones the pictures use.
CALM is Ohm's own new tune (E minor, slow and sure); the demon king gets low brass on E-F. The instruments are those of the earlier films.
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
X, Y, S, SR, env, db, grid, thunder, dome, finger_snap = R1.X, R1.Y, R1.S, R1.SR, R1.env, R1.db, R1.grid, R1.thunder, R1.dome, R1.finger_snap
ENG = ROOT / 'engine/episodes/the_untouchable'
SC, CUES, TOTAL, KS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{(ENG / 'vo_cues.js').as_posix()}'), k = await import('{(ENG / 'times.js').as_posix()}'); console.log(JSON.stringify([m.SCENES, m.CUES, m.DURATION, Array.from({{ length: 13 }}, (_, i) => k['K' + (i + 1)])]))"]))
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD; H1.N = N
CALM = [(0, 64, 2), (2, 71, 1.5), (3.5, 69, 0.5), (4, 67, 1), (5, 66, 1), (6, 67, 2), (8, 62, 1), (9, 64, 3)]
KINGT = [(0, 52, 1.5), (1.5, 53, 0.5), (2, 52, 2), (4, 58, 1), (5, 57, 1), (6, 53, 2)]


class Bus(H0.Bus):
    o = 0.0
    def at(self, i): self.o = SC[f's{i}']; return KS[i - 1]
    def add(self, x, t, g=1.0, pan=0.0, rv=0.18): super().add(x, self.o + t, g, pan, rv)


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.5, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, max(0.1, t1 - t0) + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def aah(ch, t0, t1, g=0.5, a=0.3, r=0.4): A(Y.choir(ch, max(0.3, t1 - t0), 'a', a, r), t0, g, rv=0.55)
    def tune(t0, q, inst, g=0.8, notes=CALM, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.4, low=40): A(Y.horns([low] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low - 12, dur, 0.02, 0.4), t, 0.6 * g)
    def run(t0, t1, e, bars, g=1.0, drums=True):                                                    # straight sixteenths in groups of 3-3-2
        for i, t in grid(t0, t1, e):
            s = i % 8; r, third = bars[(i // 16) % len(bars)]; p = (0, 12, 7, 0, 12, third + 12, 0, 7)[s]; ac = s in (0, 3, 6)
            A(Y.spicc(r + p, 0.11, 0.95 if ac else 0.5, 3000), t, 0.8 * g, -0.35 if i % 2 else 0.3, 0.12)
            if ac: A(Y.taiko(50 if s == 0 else 60, 0.45), t, 0.65 * g, 0, 0.2); A(S.bass(r - 12, e * 2.4, 620), t, 0.50 * g, 0, 0.03)
            if drums and s in (0, 6): A(K, t, 0.75 * g, rv=0.03)
            if drums and s == 4: A(Sn, t, 0.45 * g, 0.05, 0.2)
            if drums and s % 2: A(Ht, t, 0.20 * g, 0.4)
    def march(t0, t1, p, g=0.7, root=40): [(A(Y.taiko(44 if i % 2 == 0 else 50, 1.0), t, g * (1 if i % 2 == 0 else 0.65), 0, 0.35), i % 2 == 0 and A(S.bass(root - 12, p * 1.2, 320), t, 0.5 * g, 0, 0.05)) for i, t in grid(t0, t1, p)]
    def harp(ns, t, d=0.07, g=0.45): [A(X.harp(n, 1.5), t + d * i, g, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate(ns)]
    def beats(t0, t1, p, g=0.55): [A(X.heart(), t, g) for t in np.arange(t0, t1, p)]
    def rise(t, d=1.0, g=0.33): A(Y.rise(d, 150, 5000), t - d, g, rv=0.2)
    piano = lambda n, d: Y.piano(n, max(1.6, d), 0.5)
    low = lambda n, d: Y.horns([n - 12, n], d, 1700, 0.05, 0.12)
    brass = lambda n, d: Y.horns([n - 12, n], d, 2400, 0.03, 0.08, 0.95)
    def flow(t0, t1, ch, e=0.21, g=0.5, soft=False):                                               # keeps the music moving where nothing else plays: a soft run of notes over a pulse
        for i, t in grid(t0, t1, e):
            n = ch[1:] + [ch[1] + 12]; A(X.harp(n[(0, 2, 1, 3, 2, 1, 3, 2)[i % 8] % len(n)] + 12, 1.3), t, 0.80 * g, 0.35 * np.sin(1.3 * i), 0.35)
            if i % 4 == 0: A(S.bass(ch[0] - 12 if ch[0] > 44 else ch[0], e * 3.4, 420), t, 0.85 * g, 0, 0.03); A(Y.taiko(44, 0.8), t, (0.35 if soft else 0.75) * g, 0, 0.3)
            if not soft and i % 2: A(Ht, t, 0.30 * g, 0.4)
    EM, CC, AM, B7, GG, DD, ODD = [40, 52, 55, 59, 64], [48, 55, 60, 64], [45, 52, 57, 60], [47, 54, 57, 63], [43, 55, 59, 62], [50, 57, 62, 66], [40, 52, 53, 58, 64]
    FAST = [(40, 3), (48, 4), (43, 4), (50, 4)]
    w = m.at(1); pad(EM, 0, 2.6, 0.42, 1100, 0.15); pad(CC, 2.5, w['side'], 0.44, 1400); pad(GG, w['side'], w['face'], 0.48, 1700); pad(DD, w['face'], w['len'], 0.50, 2000, 0.3, 0.1); tune(0.15, 0.58, piano, 0.72); tune(5.3, 0.42, X.flute, 0.36, CALM[:6], 12); beats(w['face'], w['len'] - 0.3, 0.8, 0.45); rise(w['len'], 1.3); harp([64, 67, 71, 76, 79], 0.1, 0.08)
    flow(0, w['side'], EM, 0.21, 0.45, True); flow(w['side'], w['len'], GG, 0.21, 0.5); w = m.at(2); A(Y.drone(28, w['boom'], 0.05, 0.1), 0, 0.8); pad(ODD, 0, w['boom'], 0.5, 1500, 0.05, 0.05, 12); [A(Y.taiko(48, 0.5), t, 0.5 + 0.08 * i, 0, 0.25) for i, t in enumerate(np.arange(0, w['boom'] - 0.05, 0.14))]; hit(w['boom'], ODD, 1.15, 2.0); A(Y.braam(2.4, 40), w['boom'], 0.9, rv=0.35); pad(ODD, w['boom'] + 0.8, w['shout'], 0.5, 1300, 0.4, 0.1, 7); tune(w['boom'] + 1.2, 0.42, low, 0.66, KINGT); march(w['walk'], w['shout'], 0.62, 0.85); hit(w['step'], EM, 0.7, 0.9); hit(w['shout'], ODD, 0.95, 1.4); A(Y.braam(2.2, 35), w['shout'], 0.8, rv=0.35); aah([52, 53, 58, 64], w['shout'], w['wide'], 0.55, 0.1); pad(ODD, w['shout'] + 1, w['len'], 0.54, 1700, 0.3, 0.05, 9); flow(w['shout'] + 1.4, w['wide'] + 0.1, EM, 0.15, 0.9); march(w['wide'], w['len'], 0.40, 1.0); tune(w['wide'], 0.30, low, 0.72, KINGT); rise(w['len'], 1.2)
    w = m.at(3); run(0, w['len'], 0.100, [(40, 3), (41, 4)], 1.05); [hit(t, ODD, 0.45, 0.35) for t in (w['go'], w['go'] + 0.42, w['go'] + 0.84, w['leap'] + 0.42)]; pad(EM + [67, 71], 0, w['ohm'], 0.56, 2600, 0.05, 0.1, 11); tune(0.2, 0.27, brass, 0.58, KINGT, 0); pad(AM + [64], w['ohm'], w['fist'], 0.52, 1900, 0.1, 0.05, 11); beats(w['fist'], w['len'] - 0.1, 0.42, 0.75); pad([52, 53, 58, 64, 70], w['fist'], w['len'] - 0.04, 0.58, 2700, 0.5, 0.02, 14); rise(w['len'], 1.8, 0.42)
    # the fist stops: the drums fall away, the strings and the pulse go on
    w = m.at(4); A(Y.glass([76, 83], 3.0, 0.6, 0.02, 0.8), w['hit'], 0.45, rv=0.6); A(Y.drone(28, 1.6, 0.1, 0.6), 0.2, 0.3); pad(EM, w['hit'], w['king'] + 0.2, 0.55, 1700, 0.02, 0.2, 8); flow(0.3, w['king'], EM, 0.18, 0.6); flow(w['king'], w['rage'], EM, 0.18, 0.42); pad(ODD, w['king'], w['eyes'], 0.42, 1300, 0.4, 0.1, 6); tune(w['eyes'] + 0.05, 0.42, piano, 0.72, CALM[:6]); pad(EM, w['eyes'], w['rage'], 0.42, 1300, 0.3); march(w['rage'], w['len'], 0.28, 0.9); pad(ODD, w['rage'], w['len'], 0.54, 2100, 0.2, 0.05, 12); run(w['rage'], w['len'], 0.098, [(40, 3), (41, 4)], 0.9); [hit(w['more'][i], ODD, 0.7, 0.5) for i in (0, 5, 10)]
    w = m.at(5); pad(CC, 0, w['orbit'], 0.42, 1400, 0.2); pad(GG, w['orbit'], w['near'], 0.44, 1500); pad(DD, w['near'], w['len'], 0.46, 1800, 0.3, 0.2); tune(0.15, 0.46, Y.box, 0.72, CALM, 12, 1.7); [A(Y.glass([n], 1.6, 0.5, 0.05, 0.4), t, 0.26, p, 0.6) for n, t, p in ((88, 1.4, -.4), (83, 2.7, .4), (91, 4.2, -.3), (86, 5.5, .3), (88, 7.0, 0))]; aah([52, 59, 64, 67], w['near'] - 1.2, w['len'], 0.50, 0.6); flow(0, w['orbit'], CC, 0.23, 0.34, True); flow(w['orbit'], w['near'], GG, 0.23, 0.36, True); flow(w['near'], w['len'], DD, 0.19, 0.6)
    w = m.at(6); pad(ODD, 0, w['gate'], 0.48, 1200, 0.1, 0.1, 7); tune(0.05, 0.38, low, 0.62, KINGT); hit(w['gate'], ODD, 0.9, 1.2); A(Y.braam(2.2, 40), w['gate'], 0.8, rv=0.35); march(w['gate'] + 0.5, w['run'], 0.42, 0.95); aah([52, 53, 58, 64], w['out'], w['run'], 0.55, 0.3); pad(ODD, w['gate'] + 0.6, w['run'], 0.54, 1900, 0.3, 0.05, 10); hit(w['all'], EM, 0.8, 1.0); run(w['run'], w['len'], 0.104, [(40, 3), (41, 4)], 1.1); pad(EM + [67, 71], w['run'], w['len'] - 0.03, 0.58, 2700, 0.1, 0.02, 13); rise(w['len'], 1.2)
    w = m.at(7); run(0, w['stop'], 0.104, [(40, 3)], 1.1); pad(ODD, 0, w['stop'], 0.55, 2700, 0.02, 0.02, 14); A(Y.glass([76, 79, 83], 2.8, 0.7, 0.01, 0.8), w['stop'], 0.50, rv=0.65); pad(EM, w['stop'], w['king'], 0.48, 1500, 0.03, 0.2, 5); flow(w['stop'] + 0.1, w['king'], EM, 0.20, 0.5); flow(w['king'], w['len'], AM, 0.18, 0.55); pad(ODD, w['king'], w['len'], 0.48, 1500, 0.2, 0.1, 9); tune(w['orbit'] + 0.1, 0.44, Y.box, 0.74, CALM, 12, 1.7); tune(w['orbit'] + 0.1, 0.44, piano, 0.40); beats(w['king'], w['len'], 0.45, 0.65)
    w = m.at(8); pad(EM, 0, w['out'], 0.42, 1300, 0.2); beats(0.1, w['blue'] - 0.2, 0.5, 0.6); pad(CC + [67], w['out'], w['blue'], 0.52, 2000, 0.5, 0.05, 6); tune(w['out'], 0.30, brass, 0.48, CALM[:5]); rise(w['blue'], 1.2); hit(w['blue'], EM, 1.0, 1.1); run(w['blue'] + 0.1, w['red'] - 0.1, 0.108, [(40, 3), (48, 4)], 0.85); pad(CC + [67, 71], w['blue'], w['red'], 0.56, 2500, 0.1, 0.05, 10)
    pad(B7 + [66, 71], w['red'], w['push'], 0.58, 2700, 0.2, 0.02, 14); rise(w['push'], 1.0, 0.4); hit(w['push'], EM, 1.2, 1.8); A(Y.crash(), w['push'], 0.45, rv=0.3); aah([59, 64, 67, 71, 76], w['push'], w['king'], 0.62, 0.03, 0.5); pad(EM + [67, 71], w['push'], w['king'], 0.52, 2400, 0.03, 0.3); tune(w['push'] + 0.35, 0.28, brass, 0.58); pad(ODD, w['king'], w['calm'], 0.44, 1200, 0.3, 0.1, 6); tune(w['king'] + 0.2, 0.40, low, 0.5, KINGT); pad(AM, w['calm'], w['len'], 0.44, 1400, 0.3, 0.2); tune(w['calm'] + 0.1, 0.40, piano, 0.75, CALM[:6]); run(w['push'] + 0.1, w['king'], 0.104, [(40, 3), (48, 4)], 0.8); march(w['king'], w['calm'], 0.40, 0.95); flow(0, w['blue'], EM, 0.19, 0.5); flow(w['king'], w['calm'], EM, 0.19, 0.7); flow(w['calm'], w['len'], AM, 0.19, 0.75); rise(w['len'], 1.4)
    w = m.at(9); pad(ODD, 0, w['form'], 0.52, 1600, 0.1, 0.05, 9); rise(w['form'], 1.5, 0.42); hit(w['form'], ODD, 1.2, 2.0, 39); A(Y.braam(2.6, 35), w['form'], 1.0, rv=0.35); A(Y.braam(2.2, 41), w['roar'], 0.85, rv=0.35); aah([52, 53, 58, 64, 70], w['form'] + 0.2, w['army'], 0.60, 0.3); march(w['army'], w['len'], 0.36, 1.0); pad(ODD, w['army'], w['wide'], 0.56, 2000, 0.2, 0.05, 12); tune(w['army'] + 0.1, 0.27, low, 0.72, KINGT); hit(w['wide'], EM, 1.0, 1.2); aah([52, 58, 64, 70], w['wide'], w['len'], 0.62, 0.1); pad(EM + [67], w['wide'], w['len'], 0.56, 2200, 0.1, 0.05, 11); tune(w['wide'] + 0.1, 0.40, low, 0.74, KINGT); rise(w['len'], 0.9)
    # five snaps, each one a step higher and wider
    w = m.at(10); pad(EM, 0, w['one'], 0.40, 1200, 0.1, 0.05, 6); T = [w['one'], w['two'], w['three'], w['four']]
    for i, (t, t1, ch) in enumerate(zip(T, T[1:] + [w['five']], (EM, CC, DD, B7))): hit(t, ch, 0.75 + 0.1 * i, 1.0); run(t + 0.1, t1 - 0.05, 0.108, [((40, 3), (48, 4), (50, 4), (47, 4))[i]], 0.75 + 0.1 * i); pad(ch + [67 + i], t, t1, 0.50 + 0.03 * i, 2000 + 250 * i, 0.05, 0.05, 9 + i); tune(t + 0.1, 0.24, brass, 0.48 + 0.04 * i, CALM[:5], i)
    beats(w['five'], w['zero'], 0.38, 0.7); pad([47, 54, 57, 63, 66, 71], w['five'], w['zero'] - 0.06, 0.62, 2900, 0.1, 0.01, 14); rise(w['zero'], 1.05, 0.45); hit(w['zero'], EM, 1.3, 2.2, 40); A(Y.braam(3.0, 40), w['zero'], 0.9, rv=0.4); A(Y.crash(), w['zero'], 0.5, rv=0.35); aah([59, 64, 67, 71, 76], w['zero'], w['gone'] + 1.4, 0.72, 0.03, 0.8); pad(EM + [67, 71], w['zero'], w['gone'], 0.56, 2600, 0.03, 0.3); pad(CC + [67], w['gone'], w['gone'] + 1.9, 0.5, 1900, 0.3, 0.3); pad(AM, w['gone'] + 1.8, w['len'], 0.40, 1200, 0.5); tune(w['gone'] + 1.5, 0.42, piano, 0.80, CALM[:7]); march(w['zero'] + 0.4, w['gone'], 0.40, 0.9); flow(w['gone'] - 0.3, w['gone'] + 1.9, CC, 0.19, 0.75); flow(w['gone'] + 1.9, w['len'], AM, 0.19, 0.8); rise(w['len'], 1.4)
    w = m.at(11); run(0, w['wave'] - 0.05, 0.100, [(40, 3)], 1.0); pad(EM + [67], 0, w['wave'], 0.52, 2200, 0.05, 0.02, 12); rise(w['wave'], 1.5, 0.45); hit(w['wave'], EM, 1.25, 2.0); A(Y.crash(), w['wave'], 0.5, rv=0.35); aah([59, 64, 67, 71, 76], w['wave'], w['his'], 0.66, 0.03, 0.5); pad(CC + [67, 71], w['wave'] + 0.3, w['his'], 0.54, 2500, 0.1); tune(w['wide'], 0.32, brass, 0.62); [A(Y.taiko(44, 1.2), t, 0.8, 0, 0.35) for t in np.arange(w['wave'] + 0.8, w['his'], 0.8)]; pad(GG, w['his'], w['eyes'], 0.50, 1900, 0.3); pad(DD, w['eyes'], w['len'], 0.54, 2200, 0.2, 0.1, 6); beats(w['eyes'], w['len'], 0.6, 0.6); tune(w['his'] + 0.1, 0.40, X.flute, 0.45, CALM[:6], 12); flow(w['his'], w['eyes'], GG, 0.19, 0.6); flow(w['eyes'], w['len'], DD, 0.17, 0.75); rise(w['len'], 1.2)
    w = m.at(12); pad(ODD, 0, w['hands'], 0.52, 1700, 0.05, 0.1, 9); run(0, w['hands'], 0.104, [(40, 3), (41, 4)], 0.8); [hit(t, ODD, 0.7, 0.5) for t in (0.72, 1.16)]; hit(w['hands'], EM, 0.7, 0.9); pad(CC + [67], w['hands'], w['mix'], 0.54, 2000, 0.2, 0.05, 8); tune(w['hands'] + 0.1, 0.24, brass, 0.52, CALM[:6]); hit(w['mix'], B7, 0.95, 1.2); pad([47, 54, 57, 63, 66, 71], w['mix'] + 0.1, w['fire'], 0.60, 2800, 0.2, 0.02, 14); [A(Y.taiko(48, 0.5), t, 0.5 + 0.06 * i, 0, 0.25) for i, t in enumerate(np.arange(w['mix'] + 0.15, w['fire'] - 0.05, 0.13))]; rise(w['fire'], 1.2, 0.42); hit(w['fire'], EM, 1.1, 1.2); run(w['fire'] + 0.1, w['hit'] - 0.05, 0.098, [(40, 3)], 0.95); rise(w['hit'], 1.2, 0.4)
    hit(w['hit'], EM, 1.3, 2.2); A(Y.crash(), w['hit'], 0.55, rv=0.35); aah([59, 64, 67, 71, 76, 79], w['hit'], w['gone'] + 1.2, 0.72, 0.03, 0.9); pad(CC + [67, 71], w['hit'] + 0.2, w['gone'] + 0.5, 0.56, 2600, 0.05, 0.3); tune(w['hit'] + 0.3, 0.34, brass, 0.60); pad(AM, w['gone'] + 0.5, w['after'], 0.42, 1300, 0.3); pad(EM, w['after'], w['len'], 0.40, 1100, 0.3); tune(w['after'] - 0.1, 0.44, piano, 0.75, CALM[:6]); march(w['hit'] + 0.6, w['gone'] + 0.5, 0.40, 0.8); flow(w['gone'], w['after'], AM, 0.20, 0.75); flow(w['after'], w['len'], EM, 0.22, 0.75, True)
    w = m.at(13); flow(0, w['king'], EM, 0.22, 0.75, True); flow(w['king'], w['ohm'], AM, 0.22, 0.6, True); flow(w['ohm'], w['back'], CC, 0.20, 0.6); flow(w['back'], 9.1, GG, 0.18, 0.75); flow(9.1, w['title'], DD, 0.16, 0.85); flow(w['title'] + 0.3, w['len'] - 0.5, EM, 0.21, 0.6, True); pad(EM, 0, w['king'], 0.38, 900, 0.3); pad(AM, w['king'], w['ohm'], 0.38, 1000, 0.3); pad(CC, w['ohm'], w['back'], 0.44, 1400, 0.3); tune(w['ohm'] - 0.1, 0.44, piano, 0.72, CALM[:7]); pad(GG + [67], w['back'], 9.2, 0.54, 2000, 0.3); pad(DD + [69], 9.1, w['title'], 0.58, 2300, 0.2, 0.05, 6); aah([55, 59, 62, 67], w['back'], w['title'], 0.50, 0.5, 0.1); tune(w['back'] + 0.1, 0.34, brass, 0.56); rise(w['title'], 1.1); hit(w['title'], EM, 1.1, 1.9); aah([59, 64, 67, 71, 76], w['title'], w['len'], 0.58, 0.05, 0.9); harp([64, 67, 71, 76, 79, 83, 88], w['title'] + 0.05, 0.07, 0.5)
    return m.out()


def floor(mu, vo, want=-20.0, most=12.0):
    """No hole in the music: where it gets softer than `want` dB it is turned up, at most by `most` dB, the whole film through."""
    h = SR // 20; n = mu.shape[1] // h; x = np.sqrt((mu[:, :n * h].reshape(mu.shape[0], n, h) ** 2).mean((0, 2)) + 1e-10); k = np.hanning(9); k /= k.sum(); lev = 20 * np.log10(np.sqrt(np.convolve(x ** 2, k, 'same')) + 1e-6)
    g = np.convolve(np.clip(want - lev, 0, most), k, 'same'); g[-20:] = np.minimum(g[-20:], g[-21]); t = np.arange(mu.shape[1]) / SR; mu = mu * np.clip(1.5 / np.maximum(t, 0.01), 1, 12)   # the mixer fades the first 1.5 s in; the film starts at full sound
    return (mu * 10 ** (np.interp(np.arange(mu.shape[1]), (np.arange(n) + 0.5) * h, g) / 20)).astype(np.float32)


# ================================================================ sound effects
def orb(dur, f=70, seed=4, up=1.3):
    """A ball of power that hums, tone rising by `up`."""
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); fr = f * up ** (t / dur); ph = 2 * np.pi * np.cumsum(fr) / SR; x = np.sin(ph) + 0.5 * np.sin(2.01 * ph) + 0.3 * np.sin(3.02 * ph + 2 * np.sin(2 * np.pi * 7 * t)); nz = S.bandpass(r.standard_normal(n).astype(np.float32), 1500, 0.8); x = x * (0.8 + 0.2 * np.sin(2 * np.pi * 11 * t)) + 0.5 * nz / np.abs(nz).max(); return (x / np.abs(x).max() * (0.4 + 0.6 * t / dur) * env(n, 0.08, 0.06)).astype(np.float32)


def sfx():
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.15: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]; FS = finger_snap(); Wi, M = Y.wind(16), Y.murmur(voices=16)
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g, pan) for i, t in enumerate(times)]
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def boom(t, g=-4, big=1.0): P(S.impact(1.8, big), t, g, 0, 0.4)
    def stomp(t, g=-6): P(S.thud(0.55), t, g, 0, 0.3); P(S.impact(0.9, 0.6), t, g - 5, 0, 0.3)
    w = b.at(1); bed(Wi, 0, w['len'], -12, 0.1, 0.5); bed(M, 0, w['len'], -28, 0.3, 0.3); P(X.bird(1, 3), 0.5, -21, -.5, 0.5); P(X.bird(2, 4), 3.6, -22, .5, 0.5); P(X.rustle(0.6, 3), w['side'], -17); P(S.shimmer(1.6, 1500, 20, 5), w['face'], -21, 0, 0.5)
    w = b.at(2); bed(Wi, 0, w['boom'], -15, 0.1, 0.05); P(Y.suck(1.0, True), w['boom'] - 1.0, -9, 0, 0.3); P(thunder(2.4, 3), w['boom'], 0, 0, 0.4); boom(w['boom'], -2, 1.3); bed(S.rumble_rise(3.0), w['boom'] + 0.3, w['walk'], -9, 0.1, 0.5); P(Y.roar(1.8, 34, 4), w['boom'] + 1.7, -9, 0, 0.5); [stomp(t, -3) for t in (w['walk'] + 0.2, w['step'])]; P(Y.roar(1.6, 38, 13), w['shout'] - 0.1, -11, 0, 0.5); boom(w['shout'], -8); bed(S.rumble_rise(2.0), w['wide'], w['len'], -11, 0.4, 0.1); P(S.whoosh(0.8, 200, 2400), w['len'] - 0.8, -9)
    w = b.at(3); P(X.rustle(0.4, 3), 0.1, -14); [(boom(w['go'] + 0.42 * i, -7, 0.9), P(S.whoosh(0.34, 300, 3600), w['go'] + 0.42 * i, -3, (-0.5, 0.5, -0.3)[i], 0.3), stomp(w['go'] + 0.42 * i + 0.27, -4)) for i in range(3)]; [stomp(t, -5) for t in np.arange(w['side'], w['ohm'], 0.20)]; P(S.whoosh(1.4, 200, 3000), w['side'], -5, 0.3); [stomp(t, -12) for t in np.arange(w['ohm'], w['leap'], 0.17)]; [stomp(t, -5) for t in np.arange(w['leap'], w['leap'] + 0.42, 0.14)]; boom(w['leap'] + 0.42, -5); P(S.whoosh(0.6, 200, 3200), w['leap'] + 0.42, -3, 0, 0.3); P(Y.roar(0.9, 46, 15), w['leap'] + 0.35, -9, 0, 0.4); stomp(w['fist'] + 0.30, -2); P(S.whoosh(0.35, 400, 4200), w['fist'] + 0.05, -1, 0, 0.3); P(S.whoosh(1.3, 120, 3400), w['fist'] + 0.38, -5, 0, 0.3); P(Y.roar(1.2, 42, 7), w['fist'], -10, 0, 0.4)
    w = b.at(4); P(dome(1.6), w['hit'], -2, 0, 0.5); P(S.thud(0.5), w['hit'], -3, 0, 0.4); P(Y.glass([88, 95], 1.8, 0.7, 0.01, 0.5), w['hit'] + 0.02, -12, 0, 0.6); bed(orb(4.0, 60, 2, 1.1), w['king'], w['eyes'], -18, 0.3, 0.3); P(Y.roar(1.0, 44, 9), w['king'] + 0.1, -14, 0, 0.45); [(P(S.whoosh(0.16, 600, 4200), t - 0.12, -6, 0.3 * (-1) ** i), P(dome(0.7), t, -6, 0, 0.4), P(S.thud(0.4), t, -3, 0, 0.3)) for i, t in enumerate(w['more'])]; [boom(w['more'][i], -5, 1.1) for i in (5, 10)]; P(S.whoosh(0.5, 200, 2600), w['more'][5] - 0.5, -6); P(Y.roar(1.4, 40, 17), w['rage'], -9, 0, 0.45)
    w = b.at(5); bed(orb(4.0, 55, 6, 1.15), 0.3, w['len'], -19, 0.8, 0.5); [P(S.whoosh(0.7, 900, 200), t, -14, p, 0.35) for t, p in ((0.8, -.4), (1.9, .4), (3.1, -.3), (4.4, .3))]; [P(dome(0.7), t, -15, p, 0.5) for t, p in ((1.5, -.3), (2.6, .3), (3.8, -.2), (5.1, .2))]; P(S.shimmer(2.0, 1400, 26, 8), w['near'], -18, 0, 0.5)
    w = b.at(6); P(Y.roar(1.2, 40, 21), 0.0, -11, 0, 0.45); [(P(S.whoosh(0.7, 180, 1500), w['gate'] + 0.10 * i, -11, 0.6 * (-1) ** i, 0.35), P(Y.buzz(0.4, 6 + i), w['gate'] + 0.10 * i, -18, 0.6 * (-1) ** i)) for i in range(10)]; boom(w['gate'], -6); bed(S.rumble_rise(2.6), w['gate'], w['all'], -10, 0.1, 0.3); [stomp(w['out'] + 0.17 * i, -9) for i in range(10)]; [P(Y.roar(1.1, 40 + 3 * i, 30 + i), w['all'] + 0.35 * i, -11, 0.4 * (-1) ** i, 0.45) for i in range(5)]; steps(np.arange(w['run'] - 0.1, w['blows'], 0.05), -4); [stomp(t, -7) for t in np.arange(w['run'], w['blows'], 0.15)]; P(S.whoosh(0.9, 180, 3000), w['run'], -6); HT = sorted(x + d for x in (0.02, 0.34, 0.66, 0.20, 0.50, 0.58, 0.12, 0.42, 0.28, 0.74) for d in (0, 0.52, 0.94)); [(P(S.whoosh(0.15, 600, 4200), w['blows'] + x - 0.11, -9, 0.6 * (-1) ** i), P(dome(0.6), w['blows'] + x, -9, 0.5 * (-1) ** i, 0.4), P(S.thud(0.35), w['blows'] + x, -6, 0.5 * (-1) ** i, 0.3)) for i, x in enumerate(HT) if w['blows'] + x < w['len'] - 0.02]
    w = b.at(7); steps(np.arange(0, w['leap'], 0.05), -4); [stomp(t, -6) for t in np.arange(0, w['leap'], 0.14)]; boom(w['leap'], -7); P(S.whoosh(0.48, 300, 4200), w['leap'], -1, 0, 0.3); P(Y.roar(0.8, 46, 8), w['leap'] - 0.1, -7, 0, 0.35); P(dome(1.8), w['stop'], 0, 0, 0.5); P(S.thud(0.5), w['stop'], -2, 0, 0.4); [P(Y.ice(0.6, 60 + i), w['stop'] + 0.04 * i, -9, 0.5 * (-1) ** i, 0.4) for i in range(6)]; bed(orb(4.0, 58, 3, 1.05), w['orbit'], w['king'], -20, 0.5, 0.4); [P(X.heart(1.0, 0.7, 0.85), t, -6) for t in np.arange(w['king'] + 0.1, w['len'] - 0.2, 0.55)]; P(X.rustle(0.4, 5), w['king'] + 0.8, -15)
    w = b.at(8); P(X.rustle(0.4, 9), w['out'], -13); bed(orb(2.6, 70, 5, 1.8), w['out'] + 0.3, w['blue'], -9, 0.5, 0.05); P(S.shimmer(1.0, 1700, 24, 3), w['eyes'], -14, 0, 0.5); P(Y.suck(1.5, True), w['blue'], -2, 0, 0.35); P(S.whoosh(1.6, 2600, 160), w['blue'], -5, 0, 0.3); [P(S.thud(0.4), w['blue'] + 0.55 + 0.11 * i, -7, 0.4 * (-1) ** i) for i in range(8)]; bed(orb(1.2, 95, 7, 2.2), w['red'], w['push'], -6, 0.05, 0.02); P(Y.buzz(0.9, 9), w['red'] + 0.1, -13); P(thunder(2.2, 8), w['push'], 0, 0, 0.4); boom(w['push'], -1, 1.3); P(S.whoosh(1.4, 3000, 200), w['push'], -4, 0, 0.35); [P(S.thud(0.4), w['push'] + 0.9 + 0.13 * i, -9, 0.6 * (-1) ** i, 0.4) for i in range(7)]; stomp(w['king'] + 0.3, -9); bed(Wi, w['calm'] - 0.5, w['len'], -17, 0.5, 0.3)
    w = b.at(9); bed(orb(2.0, 48, 9, 2.0), 0, w['form'], -6, 0.3, 0.02); P(Y.suck(1.2, True), w['form'] - 1.2, -6, 0, 0.3); P(thunder(2.6, 12), w['form'], 1, 0, 0.4); boom(w['form'], -1, 1.5); P(Y.roar(2.2, 30, 3), w['roar'] - 0.05, -6, 0, 0.5); P(Y.roar(2.0, 37, 5), w['roar'], -11, 0, 0.5); bed(S.rumble_rise(3.0), w['army'] - 0.4, w['len'], -8, 0.2, 0.2); [(P(Y.crunch(2, 0.2) if hasattr(Y, 'crunch') else S.crunch(2), w['army'] + 0.13 * i, -14, 0.6 * (-1) ** i, 0.35)) for i in range(14)]; [P(Y.roar(1.3, 42 + 3 * i, 50 + i), w['wide'] + 0.45 * i, -10, 0.5 * (-1) ** i, 0.55) for i in range(6)]; steps(np.arange(w['army'] + 0.5, w['len'], 0.08), -9)
    w = b.at(10); bed(Wi, 0, w['one'], -17, 0.1, 0.1); P(X.rustle(0.3, 2), 0.25, -14)
    for i, k in enumerate(('one', 'two', 'three', 'four')): t = w[k]; P(FS, t, 1 + i, 0, 0.55); P(dome(1.0 + 0.6 * i), t + 0.04, -5 + i, 0, 0.45); P(S.whoosh(0.7 + 0.25 * i, 200, 2600), t + 0.02, -8 + i, 0, 0.3); boom(t + 0.06, -11 + 2 * i, 0.8 + 0.15 * i); P(Y.ice(0.7, 20 + i), t + 0.35, -9, 0.2 * (-1) ** i, 0.4)
    bed(orb(1.1, 60, 11, 2.6), w['five'], w['zero'] - 0.08, -7, 0.1, 0.01); P(FS, w['zero'] - 0.02, 7, 0, 0.8); P(dome(3.2), w['zero'] + 0.03, 1, 0, 0.55); P(thunder(2.8, 5), w['zero'] + 0.05, 0, 0, 0.45); boom(w['zero'] + 0.05, 0, 1.6); P(Y.suck(1.6, True), w['gone'] - 1.5, -6, 0, 0.4); P(S.whoosh(2.0, 2400, 200), w['gone'] - 0.3, -5, 0, 0.45); [P(S.shimmer(1.4, 1200 + 150 * i, 30, 60 + i), w['gone'] - 0.2 + 0.25 * i, -13, 0.5 * (-1) ** i, 0.55) for i in range(5)]; bed(Wi, w['gone'] + 1.2, w['len'], -15, 0.8, 0.3)
    w = b.at(11); steps(np.arange(0, w['wave'] - 0.4, 0.05), -5); [stomp(t, -8) for t in np.arange(0, w['wave'] - 0.4, 0.15)]; P(S.whoosh(0.42, 300, 4000), w['wave'] - 0.42, -3, 0, 0.3); P(Y.roar(1.2, 44, 71), 0.1, -9, 0, 0.45); bed(orb(1.5, 60, 13, 2.2), 0.3, w['wave'], -7, 0.2, 0.02); P(thunder(2.6, 15), w['wave'], 1, 0, 0.45); boom(w['wave'], 0, 1.5); P(S.whoosh(2.4, 2800, 140), w['wave'], -2, 0, 0.35); P(dome(3.0), w['wave'], -2, 0, 0.5); [P(S.thud(0.4), w['wave'] + 0.15 + 0.06 * i, -7, 0.5 * (-1) ** i, 0.35) for i in range(10)]; [P(S.shimmer(1.3, 1400 + 120 * i, 24, 80 + i), w['wave'] + 1.0 + 0.3 * i, -15, 0.5 * (-1) ** i, 0.5) for i in range(5)]; bed(orb(4.0, 52, 14, 1.1), w['wide'], w['len'], -17, 0.6, 0.3)
    w = b.at(12); P(Y.roar(1.5, 32, 33), 0.0, -8, 0, 0.5); [(P(S.whoosh(0.35, 150, 2600), t - 0.28, -2, 0, 0.3), boom(t, 0, 1.4), P(dome(1.0), t, -3, 0, 0.45)) for t in (0.72, 1.16)]; P(S.whoosh(0.5, 400, 2600), w['hands'] - 0.1, -10); bed(orb(1.9, 80, 15, 1.5), w['hands'], w['mix'], -9, 0.1, 0.05); bed(orb(1.9, 120, 16, 0.8), w['hands'], w['mix'], -12, 0.1, 0.05); P(dome(1.6), w['mix'] + 0.05, -3, 0, 0.45); boom(w['mix'] + 0.05, -6); bed(orb(1.4, 50, 17, 3.0), w['mix'] + 0.1, w['fire'], -4, 0.1, 0.02); [P(Y.buzz(0.25, 40 + i), w['mix'] + 0.25 + 0.2 * i, -15, 0.4 * (-1) ** i) for i in range(6)]; P(thunder(1.6, 18), w['fire'], -3, 0, 0.35); P(S.whoosh(1.7, 180, 3000), w['fire'], -2, 0, 0.3); bed(orb(1.6, 70, 18, 0.6), w['fire'], w['hit'], -5, 0.02, 0.02); P(thunder(3.0, 21), w['hit'], 2, 0, 0.45); boom(w['hit'], 1, 1.7); P(Y.roar(2.0, 30, 35), w['hit'] + 0.1, -7, 0, 0.55); P(S.whoosh(2.2, 2600, 120), w['hit'] + 0.2, -5, 0, 0.45); [P(S.shimmer(1.5, 1200 + 130 * i, 28, 90 + i), w['hit'] + 0.6 + 0.3 * i, -13, 0.5 * (-1) ** i, 0.55) for i in range(5)]; P(S.whoosh(0.9, 1400, 260), w['gone'] + 0.7, -14, 0, 0.3); stomp(w['gone'] + 1.7, -4); bed(Wi, w['gone'] + 1.0, w['len'], -15, 0.8, 0.2)
    w = b.at(13); bed(Wi, 0, w['len'], -13, 0.3, 1.5); P(X.rustle(0.4, 7), w['king'] + 0.2, -16); P(X.power_down(1.6), 0.6, -16, 0, 0.35); P(X.rustle(0.4, 11), w['ohm'] + 0.3, -15); P(S.shimmer(1.8, 1300, 30, 7), w['back'] + 0.1, -16, 0, 0.5); boom(w['title'], -5, 1.1); P(dome(2.0), w['title'], -7, 0, 0.55)
    return b.out()


def main():
    t0 = time.time(); vo = H0.narration(CUES); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx); mu, fx = jm.result(), js.result()
    mu = floor(mu, vo); mu = (2.3 * np.tanh(mu / 2.3)).astype(np.float32); fx = fx * H1.under(vo, 13.0)          # deeper than usual: this film is full of roars and blasts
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
