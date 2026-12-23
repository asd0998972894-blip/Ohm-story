"""Motion test: music + SFX. Uses the instruments and SFX recipes of EP.1 (all self-made with ohm_synth.py, numpy only), then the OHM mix.

    node formats/stickman_battle/series/render.mjs episodes/2026-12-23_stickman_motion_test/episode.html --events episodes/2026-12-23_stickman_motion_test/audio/events.json
    python3 episodes/2026-12-23_stickman_motion_test/audio/build_audio.py

Outputs: audio/music.wav, audio/sfx_bed.wav, audio/mix.wav (exactly 23 s)
"""
import importlib.util, json, sys
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
SRC = AUD.parents[1] / '2026-12-22_stickman_series_ep1/audio/build_audio.py'
spec = importlib.util.spec_from_file_location('ep1_audio', SRC); E = importlib.util.module_from_spec(spec); sys.modules['ep1_audio'] = E; spec.loader.exec_module(E)
S, SR, TOTAL = E.S, E.SR, 23.0
E.TOTAL, E.N, E.AUD = TOTAL, int(TOTAL * SR), AUD
E.blank = lambda sec=TOTAL: np.zeros(int(sec * SR), dtype=np.float32)
EV = json.loads((AUD / 'events.json').read_text()); E.EV = EV if isinstance(EV, list) else EV['events']


def music():
    out = E.blank(); P = lambda x, t, g=1.0: S.place(out, x, t, g)
    HERO, VILL = E.HERO, E.VILL

    def drive(t0, t1, bar0=0, power=1.0, lead=True, bpm=150):            # fast fight groove
        dt = 60 / bpm / 4; i = 0; tune = {0: 76, 3: 79, 6: 78, 8: 74, 11: 76, 14: 83}
        while t0 + i * dt < t1 - 1e-6:
            t, s = t0 + i * dt, i % 16; ch, rt = HERO[(i // 16 + bar0) % 4]
            if s % 4 == 0 or s in (6, 11): P(E.KICK, t, 0.95)
            if s in (4, 12): P(E.SNARE, t, 0.65); P(E.CLAP, t, 0.22)
            P(E.HAT, t, 0.24 if s % 4 == 2 else 0.12)
            if s % 2 == 0: P(E.bass(rt + (12 if s in (6, 14) else 0), 2 * dt * 0.92), t, 0.55)
            if s in (0, 3, 6, 10): P(E.brass(tuple(ch), 2.2 * dt, 3000), t, 0.27 * power)
            if s == 0: P(E.pad(tuple(ch) + (ch[0] + 12,), 16 * dt, 2300), t, 0.4)
            if lead and s in tune: P(E.lead(tune[s] - 12, round(2.6 * dt, 4)), t, 0.27 * power); P(E.lead(tune[s], round(2.4 * dt, 4), 7000), t, 0.1 * power)
            i += 1

    def card(t, ch, dur=0.7, top=8000):                                  # skill name on screen: one huge chord that climbs into the hit
        P(E.crash(), t, 0.45); P(E.choir(tuple(ch), dur + 0.5, 1.5), t, 0.7); P(E.brass(tuple(ch[:3]), dur, 2400), t, 0.55); P(E.taiko(44, 1.3), t, 1.0); P(E.riser(dur + 0.1, top), t, 0.6)

    # 0-4.2 ORANGE walks in, stand-off: low, tight, a heart beat
    P(E.pad((28, 29, 35), 4.2, 480), 0, 0.9); [P(E.heart(), t, 0.6) for t in (0.1, 0.8, 1.5, 2.2, 3.0, 3.6)]
    P(E.taiko(50, 1.2), 1.68, 0.7); P(E.brass((40, 41), 0.5, 1300), 1.7, 0.35); P(E.taiko(60), 2.8, 0.7); P(E.pad((52, 59, 64), 1.3, 1500), 2.8, 0.4); P(E.riser(1.2, 7000), 3.1, 0.6)
    # 4.3 first contact → heavy punch 5.62 → slide
    P(E.crash(), 4.3, 0.55); drive(4.3, 5.52, 0, 1.1); P(E.riser(0.3, 6000), 5.3, 0.5)
    P(E.crash(), 5.62, 0.5); P(E.pad((28, 40, 47), 1.6, 800), 5.66, 0.7); P(E.brass((40, 47, 52), 1.0, 1800), 5.66, 0.4); [P(E.taiko(55, 0.7), t, 0.5) for t in (6.1, 6.3, 6.5, 6.7)]
    # 7.0 "NOT BAD.": the villain's motif, then nothing at all
    P(E.pad((28, 40, 41), 1.3, 700), 7.0, 0.7); P(E.taiko(46, 1.2), 7.0, 0.9)
    for q, m in VILL: P(E.brass((m, m + 12), 0.3, 1900), 7.0 + q * 0.085, 0.45)
    # 8.5-9.05 cuts from every side
    for i, (t, m) in enumerate(((8.5, 64), (8.68, 65), (8.83, 70), (8.95, 71), (9.05, 76))): P(E.brass((m - 12, m - 6, m), 0.2, 3600), t, 0.4 + 0.05 * i); P(E.taiko(58 + 6 * i, 0.5), t, 0.7)
    card(9.2, (40, 52, 53, 58), 0.72); P(E.pad((28, 29), 1.5, 420), 10.1, 0.8); P(E.choir((52, 53, 58), 1.2, 0.8), 10.25, 0.35)
    # 11.64 CYAN: the heroes' motif comes back
    P(E.crash(), 11.64, 0.6); P(E.pad((48, 55, 60, 64), 1.1, 2000), 11.64, 0.55); P(E.taiko(56, 1.0), 11.64, 0.9)
    for t, m in ((11.82, 71), (12.0, 74), (12.18, 76), (12.4, 79)): P(E.lead(m, 0.3), t, 0.24)
    for i in range(8): P(E.SNARE, 12.22 + i * 0.06, 0.12 + 0.05 * i)
    P(E.crash(), 12.7, 0.5); drive(12.7, 13.66, 2, 1.25)
    P(E.crash(), 13.7, 0.5); P(E.riser(0.45, 9000), 13.72, 0.6)
    # 14.2 THUNDERFALL
    card(14.2, (48, 55, 64, 67), 0.68, 9000); [P(E.taiko(52 + 5 * i, 0.6), t, 0.7) for i, t in enumerate((14.92, 15.02, 15.12, 15.22))]
    P(E.crash(), 15.37, 0.7); P(E.choir((52, 59, 64, 71, 76), 1.25, 1.7), 15.37, 0.75); P(E.brass((40, 52, 59), 1.1, 2600), 15.37, 0.5); P(E.pad((28, 40, 52), 1.2, 1500), 15.37, 0.6)
    # 16.7 the run-up and the throw → HELLFIRE
    drive(16.7, 17.98, 0, 1.2); card(18.04, (52, 59, 64, 71), 0.66, 10000); P(E.riser(0.3, 9000), 18.66, 0.5)
    P(E.crash(), 18.98, 0.8)
    for i, (t, ch, rt) in enumerate(((18.98, (52, 59, 64, 76), 40), (19.38, (55, 62, 67, 79), 43), (19.78, (57, 62, 69, 81), 38))): P(E.choir(ch, 0.75, 1.7), t, 0.7); P(E.brass(ch[:3], 0.5, 3000), t, 0.45); P(E.taiko(50, 1.0), t, 0.9); P(E.bass(rt, 0.4), t, 0.6); P(E.lead(ch[3] - 12, 0.4), t, 0.24)
    # 20.45 quiet: is it over?
    P(E.pad((48, 55, 64), 1.15, 1100), 20.45, 0.4); [P(E.piano(m), 20.62 + 0.26 * i, 0.32) for i, m in enumerate((67, 71, 74))]
    # 21.64 no
    P(E.pad((28, 40, 41), 1.4, 700), 21.64, 0.9); P(E.choir((40, 52, 58, 64), 1.35, 1.3), 21.64, 0.7); P(E.taiko(44, 1.4), 21.64, 1.0)
    for q, m in VILL: P(E.brass((m, m + 12), 0.28, 2000), 21.9 + q * 0.06, 0.5)
    # every blow pushes the music down for a moment, so quick combos stay clear
    g = np.ones(len(out), dtype=np.float32); L = int(0.16 * SR)
    for e in E.EV:
        if e.get('hit') in (1, 2, 3): i = int(e['t'] * SR); q = g[i:i + L]; g[i:i + L] = np.minimum(q, np.linspace(0.42, 1, L)[:len(q)])
    return out * g


E.music = music
# quick combos: the small punches must cut through the drums, so they are harder and a little longer than in EP.1
E.HITS[1] = lambda: E.mixd(0.4, (E.punch(1.3), 0, 1.7), (S.impact(0.3, 0.6), 0, 0.5))
E.HITS[2] = lambda: E.mixd(0.6, (E.punch(1.4), 0, 1.9), (S.impact(0.5, 0.8), 0, 0.8))
# one soft footstep of a walk
E.R['foot'] = lambda: E.mixd(0.3, (S.thud(0.22), 0, 0.8), (S.bandpass(S.noise(0.08), 1500, 0.8) * S.env_exp(int(0.08 * SR), 0.02), 0, 0.5))
if __name__ == '__main__':
    E.main()
