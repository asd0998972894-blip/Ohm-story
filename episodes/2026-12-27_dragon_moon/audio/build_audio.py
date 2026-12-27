"""The moon without a reflection: narration track, music and SFX for the whole episode (all self-made), then the OHM mix.

    python3 episodes/2026-12-27_dragon_moon/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/dragon_moon/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
All times are seconds on the final timeline and mirror the scene files s1.js ... s9.js; change them together.
New music for this episode: the "moon song", a slow waltz (A, up to E, then down D C B ...). In A major it is the lantern festival and the sunrise,
in A minor the empty lake, and with one wrong note (E flat) it is the thing that only looks like a moon.
Helpers (Bus, narration, mend ...) come from the first dragon episode; no tune of that episode is used.
"""
import importlib.util, json, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
_sp = importlib.util.spec_from_file_location('dragon_fire_audio', AUD.parents[1] / '2026-12-26_dragon_fire/audio/build_audio.py')
H0 = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(H0)
X, Y, S, SR, env, db, grid, Bus = H0.X, H0.Y, H0.S, H0.SR, H0.env, H0.db, H0.grid, H0.Bus
TOTAL = 120.6
N = int(round(TOTAL * SR)); H0.N, H0.TOTAL, H0.AUD = N, TOTAL, AUD
DIVE, GRAB, WAKE, SHUT, EYE, SUCK, RIP, SNAPEYE, LAND, FIRE, FLASH, TURN, DEAD, BITE, HIT, BOOM, BLINK = 11.25, 14.18, 34.62, 44.05, 44.52, 49.65, 60.3, 75.3, 77.38, 79.0, 82.0, 82.68, 86.6, 88.93, 96.42, 99.9, 120.26
MIN = [(0, 69, 1), (1, 76, 2), (3, 74, 1), (4, 72, 1), (5, 71, 1), (6, 72, 1), (7, 67, 2), (9, 69, 3)]
MAJ = [(0, 69, 1), (1, 76, 2), (3, 74, 1), (4, 73, 1), (5, 71, 1), (6, 73, 1), (7, 68, 2), (9, 69, 3)]


def cues():
    js = ROOT / 'engine/episodes/dragon_moon/vo_cues.js'
    return json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))


# ================================================================ music
def music():
    m = Bus(); A = m.add; K, Ht, Sn = S.kick(), S.hat(), S.snare()
    def pad(ch, t0, t1, g=0.6, cut=1400, a=0.4, r=0.4, tr=0): A(Y.strings(ch, t1 - t0 + 0.15, cut, a, r, trem=tr), t0, g, rv=0.38)
    def tune(t0, q, inst, g=0.9, notes=MIN, up=0, ring=1.0, pan=0.1): [A(inst(n + up, d * q * ring), t0 + b * q, g, pan, 0.4) for b, n, d in notes]
    def hit(t, ch, g=1.0, dur=1.6, low=26): A(Y.horns([low + 12] + ch[:3], dur, 1900, 0.01, 0.4), t, 0.85 * g, rv=0.3); A(Y.strings(ch, dur + 0.2, 2600, 0.01, 0.4), t, 0.8 * g, rv=0.35); A(Y.taiko(42, 1.5), t, 1.0 * g, rv=0.35); A(Y.drone(low, dur, 0.02, 0.4), t, 0.6 * g)
    def waltz(t0, t1, q, bars, g=1.0, shake=True):
        for i, t in grid(t0, t1, q):
            r, ch = bars[(i // 3) % len(bars)]
            if i % 3 == 0: A(Y.pizz(r, 0.5, 0.95), t, 0.85 * g, -0.1, 0.15)
            else: [A(Y.pizz(n, 0.26, 0.6), t, 0.32 * g, p, 0.2) for n, p in zip(ch, (-0.45, 0, 0.45))]; (shake and A(Y.shaker(), t, 0.24 * g, 0.35))
    def ride(t0, t1, e, bars, g=1.0, low=True):       # galloping triplets: long-short-short, a different engine from the first dragon episode
        for i, t in grid(t0, t1, e):
            s = i % 12; r, third = bars[(i // 12) % len(bars)]; p = (0, 12, 7, 0, 12, 7, 0, 12, third + 12, 0, 7, third)[s]
            A(Y.spicc(r + p, 0.12, 0.95 if s % 3 == 0 else 0.55, 3000), t, 0.8 * g, -0.35 if s % 2 else 0.3, 0.12)
            if s % 3 == 0: A(Y.taiko(60 if s % 6 else 48, 0.5), t, 0.7 * g, 0, 0.2); low and A(S.bass(r - 24, e * 2.6, 620), t, 0.55 * g, 0, 0.03)
            if low and s % 6 == 0: A(K, t, 0.75 * g, rv=0.03)
            if low and s % 6 == 3: A(Sn, t, 0.42 * g, 0.05, 0.2)
            if low and s % 3 == 2: A(Ht, t, 0.22 * g, 0.4)
    AM, BB, F, G, E7, DM, C, AMA, DMA, EMA, FSM = [57, 60, 64, 69], [58, 62, 65, 70], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 62, 64], [50, 57, 62, 65], [48, 55, 60, 64], [57, 61, 64, 69], [50, 57, 62, 66], [52, 56, 59, 64], [54, 57, 61, 66]
    EYECH = [45, 51, 57, 63]                                                                    # A and E flat: the colour of the false moon
    # ---- 1. hook
    hit(0, AM, 1.0, 1.3, 33); A(Y.rise(1.2, 200, 3800), 0.05, 0.3, rv=0.2); hit(1.28, F, 0.9, 1.2, 29); ride(1.95, 5.2, 0.125, [(45, 3), (41, 4)], 0.7)
    [A(Y.horns([n], d, 2400, 0.03, 0.1), t, 0.55, 0.1, 0.3) for t, n, d in ((1.95, 57, .7), (2.7, 64, 1.1), (3.85, 62, .35), (4.2, 60, .35), (4.55, 59, .6))]; A(Y.rise(0.9, 160, 4600), 4.5, 0.4, rv=0.2); hit(5.38, [51, 57, 60, 63], 0.85, 0.5, 33)
    # ---- 2. the festival, and the thief
    waltz(6.1, 9.9, 0.34, [(45, [61, 64, 69]), (50, [62, 66, 69]), (52, [59, 64, 68]), (45, [61, 64, 69])]); tune(6.1, 0.34, X.flute, 0.62, MAJ, 12, 0.95); tune(6.1, 0.34, X.harp, 0.45, MAJ, 0, 1.6, -0.2); pad(AMA, 6.0, 9.9, 0.26, 1200)
    pad([45, 51, 57, 60], 9.75, DIVE, 0.65, 2200, 0.5, 0.05, 11); A(Y.rise(1.5, 140, 4400), DIVE - 1.5, 0.42, rv=0.2); hit(DIVE, AM, 1.0, 0.6, 33); ride(11.5, GRAB - 0.05, 0.115, [(45, 3), (46, 4)], 0.8); pad([57, 63, 69], 12.9, GRAB, 0.5, 2600, 0.6, 0.05, 12)
    hit(GRAB, [50, 56, 59, 65], 0.95, 0.9, 28); pad(DM, 14.9, 16.4, 0.5, 1700, 0.2); [A(X.harp(n, 1.2), t, 0.5, 0.2, 0.4) for n, t in ((77, 14.95), (74, 15.3), (69, 15.65), (65, 16.0))]
    pad(E7, 16.4, 20.0, 0.42, 1100, 0.5, 0.6); [A(Y.taiko(54, 0.6), t, 0.38 + 0.02 * i, 0, 0.25) for i, t in grid(16.6, 19.9, 0.55)]; [A(Y.horns([n], d, 1900, 0.04, 0.15), t, 0.5, 0.1, 0.3) for t, n, d in ((16.95, 52, .5), (17.5, 57, .5), (18.05, 59, .5), (18.6, 64, 1.2))]
    # ---- 3. the empty mirror
    A(Y.glass([69, 76, 81], 5.0, 1.2, 1.2, 0.4), 20.1, 0.55, rv=0.55); A(Y.glass([65, 72, 81], 4.2, 1.0, 1.0, 0.4), 23.6, 0.5, rv=0.55); pad([45, 52, 60], 20.1, 27.2, 0.3, 700, 1.0, 0.8); tune(20.6, 0.55, Y.box, 0.62, MIN[:-1], 0, 1.6)
    [A(X.harp(n, 1.8, 0.45), 20.6 + 0.55 * i, 0.34, 0.5 * np.sin(1.7 * i), 0.5) for i, n in enumerate((45, 60, 64, 43, 59, 62, 41, 60, 65, 40, 59, 64))]
    A(Y.glass([75, 81, 87], 2.3, 0.9, 0.5, 0.6), 27.0, 0.8, rv=0.55); A(Y.drone(33, 2.6, 0.8, 0.4), 26.7, 0.8); pad(EYECH, 27.2, 28.95, 0.4, 900, 0.8, 0.3, 5)
    # ---- 4. the cave, the way back
    A(Y.drone(33, 6.0, 0.4, 0.5), 28.9, 0.65); pad([45, 52, 57, 60], 28.9, 33.0, 0.5, 850, 0.6); [A(X.harp(n, 1.6, 0.5), 29.3 + 0.6 * i, 0.4, 0.3 * (-1) ** i, 0.45) for i, n in enumerate((57, 64, 60, 65, 64, 60))]
    [A(Y.pizz(n, 0.3, 0.75), 32.95 + 0.21 * i, 0.7, -0.1, 0.18) for i, n in enumerate((45, 52, 51, 50, 49, 52, 45))]; A(Y.strings([57, 63, 69, 74], 0.55, 3000, 0.02, 0.3, trem=12), WAKE, 0.65, rv=0.35); A(Y.taiko(46, 1.0), WAKE, 0.7, rv=0.3)
    ride(35.3, 37.4, 0.12, [(45, 4), (50, 4)], 0.6, False); [A(X.harp(n, 1.3), 35.55 + 0.11 * i, 0.55, 0.5 * np.sin(1.3 * i), 0.4) for i, n in enumerate((57, 61, 64, 69, 73, 76, 81, 85, 88, 93))]; pad(AMA, 35.3, 37.5, 0.5, 2000, 0.3); tune(36.0, 0.26, Y.box, 0.6, MAJ, 12, 1.5)
    hit(37.55, AMA, 0.75, 0.9, 33); A(Y.crash(), 37.55, 0.35); waltz(37.55, 39.3, 0.29, [(45, [61, 64, 69]), (52, [59, 64, 68])], 0.9)
    pad([57, 61, 64], 38.9, 40.4, 0.4, 1200, 0.3, 0.8); A(Y.drone(33, 4.0, 1.4, 0.15), 39.2, 1.0); pad(EYECH, 39.6, 43.05, 0.6, 1500, 2.4, 0.08, 7); A(Y.glass([75, 81, 87], 3.2, 2.2, 0.15, 0.6), 39.8, 0.75, rv=0.5); [A(Y.box(n, 1.6, 0.5), t, 0.6, 0.1, 0.6) for n, t in ((69, 39.6), (76, 40.2), (75, 41.4))]
    [A(Y.taiko(44, 1.2), t, 0.55 + 0.12 * i, 0, 0.35) for i, t in enumerate((39.3, 41.2, 42.3))]
    # ---- 5. it opens
    A(Y.taiko(38, 1.6), SHUT, 0.9, rv=0.4); A(Y.braam(2.4, 33), EYE, 1.0, rv=0.3); hit(EYE, [51, 57, 63, 69], 1.0, 1.2, 33); [A(Y.strings([69, 75, 81], 0.3, 3800, 0.01, 0.12), t, 0.55, p, 0.3) for t, p in ((45.05, 0.4), (45.45, -0.4), (45.78, 0))]
    for t0, t1, ch, lo in ((46.0, 47.9, EYECH, 33), (47.9, 49.65, [46, 52, 58, 64], 34)): A(Y.horns([lo, lo + 12] + ch[1:3], t1 - t0, 1500, 0.12, 0.2), t0, 0.7, rv=0.3); pad([n + 12 for n in ch], t0, t1, 0.6, 1900, 0.2, 0.1, 9); A(Y.choir([n + 12 for n in ch[:3]], t1 - t0, 'o', 0.2, 0.2), t0, 0.7, rv=0.5); A(Y.taiko(40, 1.4), t0, 0.9, rv=0.35)
    A(Y.rise(1.55, 90, 5200), SUCK, 0.42, rv=0.2); pad([45, 51, 58, 64, 70], SUCK, 51.2, 0.7, 3000, 0.5, 0.04, 13)
    hit(51.2, F, 0.7, 1.0, 29); ride(51.3, 53.4, 0.12, [(41, 4), (43, 4)], 0.65); [A(Y.horns([n - 12, n], d, 2300, 0.03, 0.1), t, 0.6, 0.1, 0.3) for t, n, d in ((51.6, 57, .4), (52.0, 60, .4), (52.4, 64, .9))]
    for t0, t1, ch, lo in ((53.45, 54.6, F, 29), (54.6, 55.8, C, 36)): pad(ch + [c + 12 for c in ch[1:]], t0, t1, 0.8, 2600, 0.15, 0.4); A(Y.choir([c + 12 for c in ch[1:]], t1 - t0, 'a', 0.12, 0.4), t0, 0.8, rv=0.5); A(Y.horns([lo + 12, ch[1]], t1 - t0, 1600, 0.05, 0.3), t0, 0.5, rv=0.3)
    A(Y.taiko(42, 1.4), 53.45, 0.8, rv=0.4); ride(55.8, RIP, 0.108, [(45, 3), (46, 4), (45, 3), (43, 3)], 0.85); pad([57, 60, 64], 55.8, 58.4, 0.45, 2200, 0.2, 0.1, 10); pad([58, 62, 65, 70], 58.45, RIP, 0.7, 2800, 0.3, 0.05, 12); A(Y.rise(1.5, 130, 4800), RIP - 1.5, 0.45, rv=0.2)
    hit(RIP, [50, 56, 62, 65], 1.0, 0.7, 28); ride(61.0, 64.2, 0.105, [(45, 3), (46, 4)], 0.8); pad([57, 63, 69, 72], 61.0, 64.3, 0.6, 2600, 1.6, 0.1, 12); A(Y.horns([33, 45, 51], 0.9, 1500, 0.02, 0.7), 64.3, 0.6, rv=0.35)
    # ---- 6. one small light
    A(Y.drone(33, 10.4, 1.4, 0.4), 64.6, 0.7); [A(Y.piano(n, 2.6, 0.5), t, 0.75, 0.1, 0.45) for n, t in ((69, 65.2), (76, 65.85), (74, 66.95), (72, 67.6))]
    pad([53, 57, 60], 68.0, 69.85, 0.36, 1000, 0.5); [A(Y.piano(n, 2.2, 0.45), t, 0.65, -0.1, 0.4) for n, t in ((53, 68.05), (65, 68.1), (69, 68.8), (72, 69.3))]
    pad([48, 55, 60, 64], 69.8, 72.0, 0.42, 1200, 0.5); [A(Y.box(n, 1.8, 0.6), t, 0.7, 0.1, 0.55) for n, t in ((72, 69.95), (79, 70.4), (77, 71.1), (76, 71.5))]
    pad([45, 52, 58, 62], 72.0, 74.4, 0.6, 1500, 0.8, 0.1, 7); [A(Y.taiko(50, 0.8), t, 0.42 + 0.05 * i, 0, 0.3) for i, t in enumerate((72.1, 72.75, 73.4, 73.9, 74.2))]
    [A(X.harp(n, 1.8, 0.7), 74.55 + 0.07 * i, 0.6, 0.4 * np.sin(1.3 * i), 0.45) for i, n in enumerate((57, 64, 69, 73, 76, 81))]; A(Y.glass([76, 81, 88], 1.0, 0.2, 0.2, 0.6), 74.55, 0.8, rv=0.5); A(Y.braam(1.0, 33), SNAPEYE, 0.95, rv=0.3); hit(SNAPEYE, EYECH, 0.9, 0.7, 33)
    # ---- 7. ride
    ride(76.2, 78.95, 0.112, [(45, 3), (41, 4)], 0.95); hit(LAND, F, 0.8, 0.8, 29); [A(Y.horns([n - 12, n], d, 2600, 0.03, 0.1, 0.95), t, 0.7, 0.1, 0.25) for t, n, d in ((76.3, 57, .33), (76.65, 64, .7), (77.4, 65, .6), (78.05, 64, .3), (78.4, 67, .55))]
    for t0, t1, ch, lo in ((FIRE, 79.95, F, 29), (79.95, 80.9, G, 31), (80.9, 82.05, AMA, 33)): A(Y.strings(ch + [c + 12 for c in ch[1:]], t1 - t0 + 0.1, 3300, 0.03, 0.1), t0, 0.95, rv=0.3); A(Y.choir([c + 12 for c in ch[1:]], t1 - t0 + 0.1, 'a', 0.06, 0.1), t0, 0.9, rv=0.45); A(Y.horns([lo, lo + 12, ch[1]], t1 - t0, 2000, 0.02, 0.1), t0, 0.7, rv=0.25); A(Y.taiko(44, 1.0), t0, 0.9, rv=0.3); [A(Y.taiko(64, 0.4), t, 0.4, 0.3) for _, t in grid(t0 + 0.24, t1, 0.24)]
    A(Y.rise(2.8, 160, 6200), FIRE + 0.1, 0.45, rv=0.2); A(Y.crash(), FLASH, 0.55); A(Y.braam(1.0, 33), TURN, 1.0, rv=0.3); hit(TURN, EYECH, 0.9, 0.4, 33)
    ride(83.12, 85.8, 0.10, [(45, 3), (46, 4), (47, 3)], 1.0); pad([57, 63, 69], 83.1, 84.9, 0.6, 2700, 0.1, 0.1, 12); pad([59, 65, 71, 74], 84.85, DEAD, 0.65, 3000, 0.1, 0.1, 12); [A(Y.horns([n - 12, n], d, 2600, 0.03, 0.1, 0.95), t, 0.6, 0.1, 0.25) for t, n, d in ((83.2, 57, .3), (83.5, 64, .8), (84.4, 62, .3), (84.7, 60, .3), (85.0, 66, .8))]
    ride(85.8, 86.5, 0.12, [(45, 3)], 0.6, False); [A(Y.box(n, 1.4, 0.6), t, 0.6, 0.1, 0.55) for n, t in ((76, 86.05), (75, 86.62))]
    pad([57, 58, 63, 64], 87.3, BITE - 0.08, 0.6, 2300, 0.7, 0.03, 13); A(Y.rise(1.5, 100, 4800), BITE - 1.55, 0.36, rv=0.2); [A(Y.taiko(48, 0.6), t, 0.5 + 0.06 * i, 0, 0.2) for i, t in enumerate((87.4, 87.8, 88.1, 88.35, 88.55, 88.7))]
    A(Y.taiko(36, 1.8), BITE, 1.0, rv=0.45); A(Y.horns([33, 45, 51], 0.5, 1500, 0.01, 0.4), BITE, 0.9, rv=0.35); [A(Y.box(n, 2.0, 0.45), t, 0.45, 0, 0.65) for n, t in ((69, 90.2), (76, 90.9))]; A(Y.drone(33, 2.8, 1.0, 0.4, vel=0.35), 89.4, 0.3)
    # ---- 8. morning
    [A(X.harp(n, 2.0, 0.6), t, 0.62, 0.3 * (-1) ** i, 0.5) for i, (n, t) in enumerate(((69, 92.15), (73, 92.45), (76, 92.75), (81, 93.05)))]; pad([57, 61, 64], 92.1, 93.4, 0.35, 1100, 0.6)
    pad(DMA, 93.25, 94.9, 0.55, 1500, 0.8, 0.3); pad(EMA + [71], 94.8, HIT, 0.7, 2200, 0.7, 0.1); A(Y.choir([64, 68, 71], 1.7, 'a', 0.9, 0.1), 94.8, 0.65, rv=0.5); [A(X.harp(n, 1.5, 0.6), 93.4 + 0.25 * i, 0.45, 0.5 * np.sin(1.3 * i), 0.45) for i, n in enumerate((62, 66, 69, 74, 78, 81, 76, 80, 83, 88, 92))]; A(Y.rise(1.6, 200, 5600), HIT - 1.6, 0.4, rv=0.2)
    hit(HIT, FSM, 0.8, 1.2, 30); pad(FSM + [73, 78], HIT, 98.1, 0.75, 2700, 0.02, 0.2, 9); pad(EMA + [71, 76, 80], 98.1, BOOM - 0.05, 0.85, 3200, 0.2, 0.05, 11); A(Y.choir([68, 71, 76], 1.8, 'a', 0.4, 0.05), 98.05, 0.85, rv=0.45); A(Y.rise(1.8, 160, 6400), BOOM - 1.85, 0.5, rv=0.2); [A(Y.taiko(50 + i, 0.5), BOOM - 1.8 + 0.2 * i, 0.4 + 0.06 * i, 0, 0.2) for i in range(9)]
    q = 0.46; t8 = BOOM
    for i, (ch, r, a, d) in enumerate(((AMA, 33, 0, 3), (DMA, 26, 3, 3), (FSM, 30, 6, 1), (EMA, 28, 7, 2), (AMA, 33, 9, 3))):
        t = t8 + a * q; g = 1.0 if a < 6 else 0.8; A(Y.strings(ch + [c + 12 for c in ch[1:]], d * q + 0.12, 3500, 0.02, 0.15), t, 0.95 * g, rv=0.3); A(Y.choir([c + 12 for c in ch[1:]], d * q + 0.12, 'a', 0.05, 0.2), t, 0.9 * g, rv=0.45); A(Y.horns([r + 12, ch[1]], d * q, 1900, 0.02, 0.1), t, 0.6 * g); A(Y.taiko(44, 1.0), t, 0.9 * g, rv=0.3); [A(Y.taiko(64, 0.4), t + k * q, 0.4 * g, 0.3) for k in range(1, d)]
    A(Y.crash(), t8, 0.65, 0.1); A(Y.crash(), t8 + 3 * q, 0.35, -0.2); tune(t8, q, lambda n, d: Y.strings([n, n + 12], d, 4500, 0.03, 0.08), 0.5, MAJ, 0, 1.0, -0.1); tune(t8, q, lambda n, d: Y.horns([n - 12], d, 3000, 0.02, 0.08, 0.95), 0.75, MAJ)
    [A(X.harp(n, 1.5), 100.2 + 0.13 * i, 0.5, 0.6 * np.sin(1.3 * i), 0.4) for i, n in enumerate((69, 73, 76, 81, 85, 88, 93, 88, 85, 81, 85, 88))]
    pad(DMA + [69], 105.3, 106.2, 0.5, 1500, 0.2, 0.3); pad(AMA + [73], 106.15, 107.3, 0.5, 1400, 0.3, 0.5); [A(Y.piano(n, 2.0, 0.5), t, 0.7, 0.1, 0.4) for n, t in ((66, 105.35), (69, 105.6), (74, 105.85), (73, 106.2), (76, 106.5), (81, 106.8))]
    # ---- 9. another lantern night
    waltz(107.5, 111.6, 0.34, [(45, [61, 64, 69]), (50, [62, 66, 69]), (52, [59, 64, 68]), (45, [61, 64, 69])], 0.95); tune(107.5, 0.34, X.flute, 0.6, MAJ, 12, 0.95); pad(AMA, 107.4, 111.8, 0.26, 1200)
    waltz(111.6, 113.6, 0.34, [(45, [61, 64, 69]), (50, [62, 65, 69])], 0.6, False); tune(111.7, 0.42, Y.box, 0.7, MAJ[:4], 0, 1.7); A(Y.glass([69, 76], 3.0, 1.0, 1.0, 0.45), 113.2, 0.5, rv=0.55); [A(Y.box(n, 2.2, 0.5), t, 0.65, 0.05, 0.6) for n, t in ((69, 113.95), (76, 114.6), (75, 116.35))]
    A(Y.drone(33, 5.4, 2.6, 0.06), 115.2, 1.0); A(Y.glass([75, 81, 87], 3.4, 2.2, 0.06, 0.6), 116.9, 0.7, rv=0.5); pad(EYECH, 116.6, 120.3, 0.55, 1300, 2.6, 0.05, 6); [A(Y.box(n, 1.4, 0.55), t, 0.6, 0.05, 0.6) for n, t in ((69, 118.0), (76, 118.6), (75, 119.3))]; A(Y.taiko(36, 1.0), BLINK, 1.0, rv=0.3); A(Y.horns([33, 45, 51], 0.35, 1500, 0.01, 0.1), BLINK, 0.7, rv=0.2)
    return m.out()


# ================================================================ sound effects
def lap(dur, seed=1):
    """Small waves against wood."""
    n = int(dur * SR); r = np.random.default_rng(seed); x = S.bandpass(r.standard_normal(n).astype(np.float32), 520, 0.8); t = np.arange(n) / SR; e = 0.25 + 0.75 * np.clip(np.sin(2 * np.pi * 0.43 * t) * np.sin(2 * np.pi * 0.17 * t + 1), 0, 1) ** 1.5
    return (x * e / (np.abs(x).max() + 1e-6)).astype(np.float32)


def splash(big=1.0, seed=2):
    n = int((0.45 + 0.5 * big) * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.lowpass(r.standard_normal(n).astype(np.float32), 2600 - 1200 * big) * np.exp(-t * (7 - 3 * big)); b = np.sin(2 * np.pi * (90 + 160 * np.exp(-t * 18)) * t) * np.exp(-t * 14)
    y = 0.6 * x / np.abs(x).max() + 0.5 * big * b; return (y * np.minimum(1, t * 120)).astype(np.float32)


def flap(size=1.0, seed=3):
    """One beat of a very big leather wing."""
    n = int(0.42 * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; x = S.bandpass(r.standard_normal(n).astype(np.float32), 210 / size, 0.7); e = np.sin(np.pi * np.clip(t / 0.36, 0, 1)) ** 2
    y = x * e; return (0.9 * y / np.abs(y).max() + 0.35 * np.sin(2 * np.pi * 62 / size * t) * e).astype(np.float32)


def lid(open_=False):
    """A lid as big as a house: a wet slap with a deep knock."""
    a = splash(0.7, 9 if open_ else 5); n = int(0.9 * SR); t = np.arange(n) / SR; y = 0.8 * np.sin(2 * np.pi * (48 + 60 * np.exp(-t * 22)) * t) * np.exp(-t * 6); y[:len(a)] += 0.45 * a[:n]; return y.astype(np.float32)


def sfx(C, vo):
    b = Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    def steps(times, g, pan=0.0): [P(st[i % 3], t, g + (-1.5 if i % 2 else 0), pan) for i, t in enumerate(times)]
    Wi, M = Y.wind(14), Y.murmur(voices=16)
    def bed(x, t0, t1, g, fi=0.5, fo=0.5): n = int((t1 - t0) * SR); y = np.atleast_2d(x); y = np.tile(y, (1, n // y.shape[1] + 1))[:, :n] * env(n, fi, fo); y = y if y.shape[0] == 2 else np.repeat(y, 2, 0); P(y, t0, g, rv=0.1)
    def fire(t0, t1, g, fi=0.2, fo=0.2, rate=16):
        n = int((t1 - t0) * SR); r = np.random.default_rng(int(t0 * 10)); x = S.lowpass(r.standard_normal(n).astype(np.float32), 420) * 0.5; c = np.zeros(n + 500, np.float32); e = np.exp(-np.arange(400) / 60)
        for k in r.integers(0, max(1, n - 500), int((t1 - t0) * rate)): c[k:k + 400] += r.standard_normal(400) * e * r.uniform(0.2, 1)
        P((x + 0.7 * S.highpass(c[:n], 900)) * env(n, fi, fo)[:n], t0, g, 0, 0.12)
    def hearts(ts, g): [P(X.heart(1.0, 0.75, 0.8), t - 0.02, g, 0, 0.12) for t in ts]
    def wings(t0, t1, step, g, size=1.0, pan=0.0): [P(flap(size, 3 + i % 4), t, g, pan, 0.2) for i, t in grid(t0, t1, step)]
    L = lap(14)
    bed(L, 0, 5.9, -27); bed(L, 5.9, 17.9, -28); bed(L, 17.9, 28.9, -21); bed(L, 28.9, 35.2, -27); bed(L, 35.2, 51, -29); bed(L, 64.6, 76.2, -23); bed(L, 104.0, TOTAL, -26, 0.5, 0.05)
    bed(M, 5.95, 10.4, -23); bed(M, 35.7, 40.2, -25); bed(M, 107.2, 113.6, -25, 0.5, 1.6)
    # 1: the dragon comes in over the houses, the lights go out, into the boat
    wings(0.05, 1.9, 0.42, -7); P(Y.roar(1.5, 52, 7), 0.1, -6, 0.1, 0.3); P(S.whoosh(1.1, 140, 1500), 0.62, -5, 0, 0.2); [P(Y.lamp_off(), t, -15, p) for t, p in ((0.5, -.6), (0.72, .5), (0.92, -.3), (1.2, .4), (1.36, 0))]; steps(np.arange(2.0, 2.82, 0.15), -13); P(S.whoosh(0.4, 300, 1600), 2.8, -15); P(splash(1.0), 3.27, -8, 0.2, 0.25); P(X.creak(0.5, 190), 3.3, -20, 0.2); [P(splash(0.35, 4 + i), t, -14, 0.1) for i, t in enumerate((3.8, 4.55, 5.3))]
    # 2
    [P(S.pop(420 + 50 * i, 880 + 50 * i, 0.06), 6.3 + 0.41 * i, -26, 0.6 * np.sin(i * 2)) for i in range(8)]; P(Y.sparkle(1.4, 1700, 22, 4), 8.3, -23, 0, 0.5)
    P(S.growl(0.8), 10.35, -14, 0, 0.4); P(S.whoosh(1.0, 120, 1700), 10.75, -4, 0, 0.2); P(Y.roar(1.3, 50, 9), 11.0, -8, 0, 0.3); wings(11.5, 12.9, 0.4, -9, 1.0, 0.2); [P(Y.lamp_off(), 11.6 + 0.17 * i, -14, -0.7 + 0.2 * i) for i in range(8)]; steps(np.arange(12.95, 14.3, 0.19), -17); P(S.whoosh(0.6, 200, 2200), 13.8, -6); P(S.whoosh(0.35, 500, 2600), GRAB, -10); P(X.flutter(0.7, 9, 3), GRAB, -12); wings(14.6, 16.3, 0.45, -11, 1.1, 0.2); hearts([16.6, 17.35], -9)
    # 3: oar in still water, then nothing
    [P(splash(0.3, 3 + i), t, -14, 0.25 * (-1) ** i, 0.3) for i, t in enumerate((20.35, 21.7, 23.1, 24.4))]; [P(X.creak(0.35, 150 + 20 * i, i), t, -25, 0.2) for i, t in enumerate((20.9, 22.3, 23.7))]; P(X.creak(0.5, 170), 25.5, -23, 0.2); P(X.plop(0.5, 4), 26.2, -20, 0.1, 0.5); bed(Wi, 26.8, 29.0, -24, 0.8, 0.3)
    # 4: the cave
    fire(28.9, 35.2, -20); [P(X.bloop(300 + 60 * (i % 3), 700 + 90 * (i % 2), 0.12), t, -24, 0.6 * (-1) ** i, 0.8) for i, t in enumerate((29.4, 30.7, 31.6, 33.3))]; P(X.snore(1.75, 7), 30.2, -15, -0.3, 0.5); P(X.snore(1.75, 7), 32.5, -15, -0.3, 0.5); steps((33.0, 33.25, 33.5, 33.95, 34.2), -22); P(lid(True) * 0.5, WAKE, -15); P(S.growl(0.6), 34.72, -17, 0, 0.4)
    steps(np.arange(35.25, 36.9, 0.16), -17); P(S.whoosh(0.8, 300, 2400), 35.6, -14); [P(S.pop(380 + 55 * i, 900 + 55 * i, 0.07), 35.7 + 0.12 * i, -20, 0.6 * np.sin(i * 2)) for i in range(12)]; P(Y.cheer(2.6), 36.5, -17, 0, 0.3); bed(Wi, 39.6, 44.0, -21, 1.6, 0.2); P(S.rumble_rise(1.4), 39.4, -17); P(S.rumble_rise(1.5), 41.3, -13); hearts([40.3, 41.4, 42.2, 42.8], -9)
    # 5: the eye
    P(lid(False), SHUT - 0.03, -3, 0, 0.35); P(lid(True), EYE, -1, 0, 0.35); P(S.impact(1.8, 1.0), EYE, -5, 0, 0.3); [P(S.slip() if False else splash(0.25, 11 + i), t, -14, p) for i, (t, p) in enumerate(((45.0, .4), (45.42, -.4), (45.75, 0)))]
    bed(Wi, 46.0, 64.3, -20); P(Y.roar(2.6, 27, 13), 46.2, -8, 0, 0.45); P(lid(True), 47.9, -9); P(X.creak(1.4, 60, 3), 48.6, -12, 0, 0.4); P(Y.suck(1.6, True), SUCK - 0.02, -9, 0, 0.2); bed(Wi, SUCK, 51.3, -12, 0.7, 0.2); [P(S.pop(700 - 40 * i, 300, 0.06), 49.9 + 0.12 * i, -22, 0.6 * np.sin(i)) for i in range(10)]
    wings(51.4, 53.4, 0.42, -8); P(Y.roar(1.9, 54, 5), 52.45, -9, 0, 0.35); P(S.whoosh(1.3, 90, 900), 53.4, -8); wings(54.0, 55.6, 0.7, -13); hearts([54.0, 55.0], -9)
    [P(X.tear(1.1, 0.9, 9 + i), t, -12, p, 0.2) for i, (t, p) in enumerate(((56.0, -.5), (56.9, .5), (57.7, -.2), (61.6, .4), (62.8, -.4), (63.6, .2)))]; [P(S.whoosh(0.7, 180, 1300), t, -13, p) for t, p in ((56.4, .4), (57.3, -.4), (58.1, .3), (62.2, -.3), (63.4, .4))]; steps(np.arange(55.8, 58.4, 0.17), -19, 0.2); bed(Y.murmur(3.2, 26, 9), 55.8, 58.5, -17, 0.2, 0.3); bed(Y.murmur(3.2, 26, 5), 61.0, 64.3, -15, 0.2, 0.7)
    wings(58.5, 60.2, 0.33, -10); P(Y.roar(1.4, 56, 15), 59.0, -10, 0, 0.3); P(S.impact(1.5, 0.9), RIP, -3, 0, 0.3); P(X.tear(0.8, 0.6, 3), RIP, -4, -0.2, 0.2); P(X.flutter(0.7, 14, 3), RIP + 0.05, -8, -0.2); P(Y.roar(1.0, 84, 6), RIP + 0.12, -9, 0, 0.4); [P(Y.lamp_off(), 62.7 + 0.14 * i, -15, 0.6 * np.sin(i * 2)) for i in range(9)]
    # 6: the last lantern
    P(Y.lamp_off(), 64.35, -10); fire(64.6, 76.1, -25, 0.8, 0.1, 9); bed(Wi, 64.4, 76.2, -26); P(Y.roar(2.6, 25, 21), 66.0, -17, 0.3, 0.6); hearts([65.0, 66.6, 68.2, 69.4, 70.6, 71.7, 72.7, 73.5, 74.1], -8); P(X.creak(0.4, 260), 68.3, -22); P(lid(False), 73.38, -13); P(S.whoosh(0.5, 250, 1700), RAISE - 0.02, -11); P(lid(True), SNAPEYE, -6); P(S.impact(1.2, 0.9), SNAPEYE + 0.02, -8, 0, 0.3)
    # 7: the ride
    steps(np.arange(76.22, 76.72, 0.13), -11); P(S.whoosh(0.6, 250, 2000), 76.72, -9); P(S.thud(0.5), LAND, -5); wings(77.0, 78.9, 0.46, -7); P(splash(1.0, 8), 77.15, -11, 0.2, 0.3); P(S.whoosh(1.0, 160, 1700), 77.6, -9); P(S.growl(0.6), 78.45, -14); fire(FIRE, 82.05, -2, 0.12, 0.1, 40); P(S.whoosh(2.6, 120, 1500), FIRE, -7, 0, 0.2); P(Y.roar(2.4, 46, 17), FIRE, -9, 0, 0.3); P(Y.sparkle(1.4, 1900, 40, 3), 80.8, -17, 0, 0.5); P(S.impact(1.0, 0.8), FLASH, -9, 0, 0.3)
    P(lid(True), TURN - 0.05, -4, 0, 0.3); P(Y.roar(2.4, 25, 23), 82.95, -7, 0, 0.35); bed(Wi, 83.1, BITE, -13, 0.2, 0.1); wings(83.2, 88.6, 0.36, -11); [P(S.whoosh(0.5, 200, 1500), t, -12, p) for t, p in ((83.6, -.6), (84.2, .6), (84.9, 0), (85.5, .5), (86.1, -.5))]; [P(S.hiss(0.3), t, -22) for t in (85.6, 86.05, 86.35)]; P(X.power_down(1.0), DEAD, -16, 0, 0.3); P(S.hiss(0.8), DEAD, -15); hearts([86.9, 87.4, 87.8, 88.2, 88.5], -7); P(Y.roar(1.4, 26, 31), 87.3, -8, 0, 0.35)
    P(Y.chomp(), BITE, -8, 0, 0.4); P(S.impact(1.6, 1.0), BITE, -3, 0, 0.35); P(X.cracks(0.4, 6), BITE, -12, 0, 0.3); hearts([90.3, 91.4], -11); fire(89.3, 91.2, -30, 0.1, 0.8, 5)
    # 8: morning
    P(Y.sparkle(1.2, 1700, 18, 6), 92.0, -22, 0, 0.5); bed(Wi, 93.2, 104, -24, 1.0, 0.8); P(S.whoosh(1.4, 200, 1800), 95.2, -14); P(S.growl(0.8), 95.7, -12, 0, 0.5); P(S.impact(1.4, 0.9), HIT, -4, 0, 0.3); P(Y.roar(2.4, 34, 25), HIT + 0.2, -8, 0, 0.4); [P(X.cracks(0.9, 3 + i), t, -10 + 1.5 * i, p, 0.3) for i, (t, p) in enumerate(((96.5, -.3), (97.3, .3), (98.1, -.2), (98.8, .2), (99.3, 0)))]
    P(S.impact(2.0, 1.0), BOOM, 0, 0, 0.35); P(Y.glass_break(2.0), BOOM, -10, 0, 0.4); P(Y.sparkle(2.8, 1500, 90, 4), BOOM + 0.1, -11, 0, 0.5); P(Y.sparkle(2.4, 2100, 50, 9), 101.6, -17, 0, 0.5); wings(100.5, 102.0, 0.4, -10); P(S.whoosh(1.2, 160, 1400), 101.3, -9); wings(102.4, 105.0, 0.9, -15); P(Y.cheer(3.0), 104.2, -15, 0, 0.3); steps(np.arange(104.1, 105.7, 0.17), -17); P(X.flutter(0.6, 7, 3), 105.0, -15); P(S.thud(0.4), 105.72, -15); [P(X.bird(k, 2 + k % 3), t, -23, p, 0.4) for t, p, k in ((104.4, -.6, 1), (105.9, .5, 2), (106.6, -.3, 3))]
    # 9
    P(X.snore(1.75, 9), 107.4, -21, -0.4, 0.3); [P(S.pop(420 + 50 * i, 880 + 50 * i, 0.06), 108.1 + 0.47 * i, -26, 0.6 * np.sin(i * 2)) for i in range(8)]; P(X.plop(0.5, 5), 114.0, -19, 0, 0.5); bed(Wi, 114.5, TOTAL, -21, 2.0, 0.05); hearts([117.0, 118.0, 118.9, 119.6], -8); P(S.rumble_rise(1.0), 119.2, -13); P(lid(False)[:int(0.33 * SR)], BLINK, -1, 0, 0.1)
    return b.out()


RAISE = 74.55


def under(vo, depth=8.0):
    """Effects step back while the voice speaks (the mixer ducks only the music): up to `depth` dB, 40 ms in, 220 ms out, looking 60 ms ahead."""
    h = 480; x = np.pad(vo, (0, h - len(vo) % h)).reshape(-1, h); e = np.sqrt(np.mean(x ** 2, 1)); on = np.clip((20 * np.log10(e + 1e-6) + 46) / 14, 0, 1); on = np.maximum.reduce([np.roll(on, -k) for k in range(7)]); g = np.zeros(len(on)); a = 0.0
    for i, v in enumerate(on): a += (v - a) * (0.22 if v > a else 0.045); g[i] = a
    return (10 ** (-depth * np.interp(np.arange(N), np.arange(len(g)) * h + h / 2, g) / 20)).astype(np.float32)


def main():
    t0 = time.time(); C = cues(); vo = H0.narration(C); S.write(AUD / 'narration.wav', vo)
    with ProcessPoolExecutor(2) as ex: jm, js = ex.submit(music), ex.submit(sfx, C, vo); mu, fx = jm.result(), js.result()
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
