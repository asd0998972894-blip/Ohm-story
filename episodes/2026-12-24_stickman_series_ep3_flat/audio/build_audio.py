"""EP.3 THE FIRST INVASION, flat style: music and sound of the whole episode (300 s), all self-made (numpy only).

    node formats/stickman_battle/flat/render.mjs events episodes/2026-12-24_stickman_series_ep3_flat/episode.html episodes/2026-12-24_stickman_series_ep3_flat/audio/events.json
    python3 episodes/2026-12-24_stickman_series_ep3_flat/audio/build_audio.py            (music | sfx: only that part)

The band and the motifs are the ones of the series, the fight sounds the ones of the approved test (formats/stickman_battle/flat/sound.py).
The music is written to the picture: every piece starts on a blow and its tempo (143-163 BPM) is chosen so that the next big blow falls on a beat.
RAVEN has his riff (E F Bb), the heroes their theme, the run through the falling fire a new tune (RUN); in the ten ultimate attacks the key climbs (Em Fm F#m Gm Am).
"""
import sys
from multiprocessing import get_context
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent; ROOT = AUD.parents[2]
sys.path.insert(0, str(ROOT / 'formats/stickman_battle/flat')); import sound as F  # noqa: E402
sys.path.insert(0, str(ROOT / 'episodes/2026-12-23_stickman_series_ep3/audio')); import music as M  # noqa: E402
A, E, S, SR = F.A, F.E, F.S, F.SR
F.setup(AUD, 300)
for e in F.EV:                                                                               # two powers whose owner the picture does not name
    if e['sfx'] == 'charge' and abs(e['t'] - 230.67) < 0.05: e['id'] = 'PURPLE'
    if e['sfx'] == 'light' and e['t'] > 289: e['id'] = 'REAPER'
r2 = lambda x: max(0.06, round(x * 50) / 50)                                                 # lengths of notes in steps of 0.02 s, so that the band can use a note twice
step = lambda a, b, beats: (b - a) / beats / 4                                               # length of a sixteenth when `beats` beats lie between two blows
B = None                                                                                     # the part that is being written


# ================================================================ the band
def P(x, t, g=1.0, pan=0.0): x = F.tail(x, 0.012); B.put(F.head(x, 0.0015) if x.shape[-1] > 0.3 * SR else x, t, g, pan)
def cut(t, L=0.025, keep=0.0): B.cut(t - L, L, keep)                                          # everything so far ends just before t
def gt(t, m, d, g, mute=False): P(M.gtr(m, r2(d), 0, mute), t, g, -0.75); P(M.gtr(m, r2(d), 1, mute), t, g, 0.75)
def pn(t, m, g, d=2.6, pan=0.0): P(E.piano(m, d), t, g, pan); P(E.piano(m + 12, d), t, g * 0.28, pan)
def roll(t0, t1, n, x, g0, g1, bend=1.5):
    for i in range(n): u = i / (n - 1); P(x, t0 + (t1 - t0) * (1 - (1 - u) ** bend), g0 + (g1 - g0) * u)
def fill(t, dt, n=4, g=0.5, f=190): [P(S.tom(f - 20 * i, 0.25), t + i * dt, g * (0.8 + 0.07 * i), (i - (n - 1) / 2) * 0.35) for i in range(n)]
def vill(t0, dt, g=1.0, bright=1500, upto=99.0): [P(E.brass((m, m + 12), r2(dt * 2.6), bright), t0 + s * dt, 0.42 * g) for s, m in E.VILL if s * dt < upto]
def tape(t, x, g=0.5): P(np.interp(np.cumsum(np.linspace(1, 0.1, len(x) * 2)), np.arange(len(x)), x).astype(np.float32), t, g)      # a slowed tape


def hit(t, ch, dur=1.2, g=1.0, low=28, bright=2600):
    """The whole band on one chord."""
    P(E.crash(), t, 0.45 * g); P(E.choir(tuple(ch), r2(dur + 0.3), 1.5), t, 0.5 * g); P(E.brass((low + 12, *ch[:3]), r2(dur * 0.8), bright), t, 0.45 * g); P(E.taiko(44, 1.4), t, 0.9 * g); P(E.pad((low, low + 12, low + 19), r2(dur + 0.2), 700), t, 0.5 * g)


def stab(t, ch, rt, d=0.3, g=1.0, guitars=True):
    P(E.brass((rt + 12, *ch), r2(d), 2600), t, 0.4 * g); P(E.taiko(46, 1.2), t, 0.75 * g); P(E.KICK, t, 0.9 * g); P(E.crash(), t, 0.2 * g)
    if guitars: gt(t, rt + 12 if rt < 38 else rt, d, 0.13 * g)


def card(t, tr, dur=0.8, g=1.0, major=False):
    """The name of an attack on the screen: one wide chord."""
    hit(t, tuple(m + tr for m in ((52, 59, 64, 68, 71) if major else (52, 59, 64, 67, 71))), dur, g, 28 + tr); gt(t, 40 + tr, dur * 0.7, 0.13 * g); P(E.lead(76 + tr, 0.3), t, 0.18 * g); P(M.strings((76 + tr, 83 + tr), r2(dur), 3400, 0.04), t, 0.2 * g)


def drums(t, s, g, k=(0, 6, 8, 11), sn=(4, 12), hat=1.0, tk=()):
    if s in k: P(E.KICK, t, 0.95 * g)
    if s in sn: P(E.SNARE, t, 0.66 * g); P(E.CLAP, t, 0.2 * g)
    if hat: P(E.HAT, t, (0.24 if s % 4 == 2 else 0.1) * g * hat, 0.25)
    if s in tk: P(E.taiko(50), t, 0.42 * g)


def riff(t0, dt, n, g=1.0, lay='dbgc', first=0, tr=0):
    """RAVEN. d drums, h drums at half speed, b bass, g guitars, c choir, m his call (brass). first = sixteenth of the riff to start with."""
    for i in range(n):
        t, k = t0 + i * dt, (i + first) % 32; s = k % 16
        if 'd' in lay: drums(t, s, g, (0, 3, 6, 8, 11, 14), tk=(0, 8))
        if 'h' in lay: drums(t, s, g, (0, 3, 10), (8,), 0.7, (0, 8))
        if k in M.RIFF:
            d, m = r2(min(M.RLEN[k], n - i) * dt * 0.95), M.RIFF[k] + tr
            if 'g' in lay: gt(t, m + 12, d, 0.17 * g, M.RIFF[k] == 28 and s != 0)
            if 'b' in lay: P(E.bass(m, d, 900, 4.0), t, 0.5 * g)
        if 'm' in lay and k in M.CALL: m, L = M.CALL[k]; P(E.brass((m - 12 + tr, m + tr, m + tr + (7 if m != 58 else 6)), r2(min(L, n - i) * dt * 0.95), 1900), t, 0.3 * g)
        if 'c' in lay and s == 0: P(E.choir(tuple(m + tr for m in ((52, 53, 58) if k < 16 else (52, 55, 58, 64))), r2(min(16, n - i) * dt + 0.1), 1.3), t, 0.26 * g)


def nerv(t0, dt, n, g=1.0, root=28, high=0, first=0):
    """Hand to hand: drums, bass and nervous strings, so that every blow is heard."""
    for i in range(n):
        t, s = t0 + i * dt, (i + first) % 16; drums(t, s, 0.8 * g, (0, 3, 8, 11))
        if s % 2 == 0: P(E.bass(root + (0, 0, 12, 0, 1, 0, 6, 5)[s // 2], r2(1.8 * dt), 900, 3.4), t, 0.46 * g)
        P(M.strings((high + (64, 65, 64, 70, 69, 65, 64, 58)[s % 8],), r2(dt * 1.2), 3000, 0.012), t, 0.2 * g, (-0.4, 0.4)[i % 2])


def hero(t0, dt, n, lay='kshbpram', g=1.0, bar0=0, tr=0, first=0):
    """The heroes' theme. k kick s snare h hats b bass p pad r brass a arpeggio m melody o melody one octave up f flute n horn c choir v strings x running strings g guitars t tom fills."""
    for i in range(n):
        t, q = t0 + i * dt, i + first; s, bar = q % 16, (q // 16 + bar0) % 4; ch, rt = E.HERO[bar]; ch = [c + tr for c in ch]; rt += tr; ch4 = tuple(ch) + (ch[0] + 12,); left = n - i; L16 = r2(min(16 - s, left) * dt + 0.05); on = s == 0 or i == 0
        drums(t, s, 0.95 * g, (0, 6, 8, 11) if 'k' in lay else (), (4, 12) if 's' in lay else (), 1.0 if 'h' in lay else 0)
        if 'b' in lay and s % 2 == 0: P(E.bass(rt + (12 if s in (6, 14) else 0), r2(2 * dt * 0.92)), t, 0.52 * g)
        if 'r' in lay and s in (0, 3, 6): P(E.brass(tuple(ch), r2(2.2 * dt), 2800), t, 0.24 * g)
        if 'g' in lay and s in (0, 3, 6, 8, 10, 12, 14): gt(t, rt, min(3 if s in (0, 3) else 2, left) * dt * 0.95, 0.1 * g, s not in (0, 6, 12))
        if on:
            if 'p' in lay: P(E.pad(ch4, L16, 2100), t, 0.4 * g)
            if 'v' in lay: P(M.strings(tuple(c + 12 for c in ch), L16, 2600, 0.2), t, 0.24 * g)
            if 'c' in lay: P(E.choir(tuple(c + 12 for c in ch), L16, 1.4), t, 0.27 * g)
        if 'a' in lay: P(E.pluck(ch4[(s * 3) % 4] + 12, r2(dt * 1.6)), t, 0.11 * g, (-0.55, 0.55)[i % 2])
        if 'x' in lay: P(M.strings((ch4[(0, 1, 2, 3, 2, 1, 2, 3)[s % 8]] + 12,), r2(dt * 1.25), 3200, 0.015), t, 0.15 * g, (-0.4, 0.4)[i % 2])
        if 't' in lay and bar == 3 and s >= 12: P(S.tom(190 - 22 * (s - 12), 0.25), t, 0.45 * g, (s - 13.5) * 0.4)
        if bar * 16 + s in M.MEL4:
            m, L = M.MEL4[bar * 16 + s]; m += tr; d = r2(min(L, left) * dt * 1.05)
            if 'm' in lay: P(E.lead(m - 12, d), t, 0.27 * g)
            if 'o' in lay: P(E.lead(m, d, 7000), t, 0.1 * g)
            if 'f' in lay: P(M.flute(m, d), t, 0.26 * g, 0.15)
            if 'n' in lay: P(M.horn(m - 12, d, 2000), t, 0.34 * g)


# the run through the falling fire: eight bars, chords that climb
RCH = [((52, 55, 59), 40), ((50, 54, 57), 38), ((55, 59, 62), 43), ((57, 61, 64), 45), ((48, 52, 55), 36), ((50, 54, 57), 38), ((47, 51, 54), 35), ((47, 51, 57), 35)]
RUN = {b * 16 + s: (m, L) for b, bar in enumerate((((0, 64, 6), (6, 71, 6), (12, 69, 2), (14, 67, 2)), ((0, 66, 6), (6, 69, 6), (12, 67, 2), (14, 66, 2)), ((0, 67, 6), (6, 74, 6), (12, 72, 2), (14, 71, 2)), ((0, 69, 8), (8, 73, 4), (12, 76, 4)),
                                                 ((0, 76, 6), (6, 79, 6), (12, 76, 2), (14, 74, 2)), ((0, 74, 6), (6, 78, 6), (12, 76, 2), (14, 74, 2)), ((0, 75, 6), (6, 78, 6), (12, 83, 4)), ((0, 83, 8), (8, 81, 4), (12, 78, 4)))) for s, m, L in bar}


def run(t0, dt, n, lay='dbgxpm', g=1.0, first=0, tr=0):
    """d galloping drums, b bass, g guitars, x running strings, p pad, r brass chords, c choir, m the tune (brass and strings), o the tune one octave up, f flute."""
    for i in range(n):
        t, q = t0 + i * dt, (i + first) % 128; s, bar = q % 16, q // 16; ch, rt = RCH[bar]; ch = [c + tr for c in ch]; rt += tr; ch4 = tuple(ch) + (ch[0] + 12,); left = n - i; L16 = r2(min(16 - s, left) * dt + 0.05)
        if 'd' in lay: drums(t, s, g, (0, 2, 3, 6, 8, 10, 11, 14), tk=(0, 10))
        if s % 4 != 1:
            if 'b' in lay: P(E.bass(rt + (12 if s == 15 else 0), r2(dt * (1.8 if s % 4 == 0 else 0.9)), 850, 3.0), t, 0.5 * g)
            if 'g' in lay: gt(t, rt, dt * (1.8 if s % 4 == 0 else 0.9), 0.1 * g, s % 8 != 0)
        if 'x' in lay: P(M.strings((ch4[(0, 2, 1, 3, 2, 3, 1, 2)[s % 8]] + 12,), r2(dt * 1.25), 3300, 0.015), t, 0.17 * g, (-0.4, 0.4)[i % 2])
        if s == 0 or i == 0:
            if 'p' in lay: P(E.pad(ch4, L16, 1900), t, 0.36 * g)
            if 'c' in lay: P(E.choir(tuple(c + 12 for c in ch), L16, 1.5), t, 0.28 * g)
            if 'r' in lay: P(E.brass((rt, *ch), r2(min(0.5, L16)), 2500), t, 0.3 * g)
        if q in RUN:
            m, L = RUN[q]; m += tr; d = r2(min(L, left) * dt * 1.03)
            if 'm' in lay: P(E.brass((m - 12, m), d, 2600), t, 0.3 * g); P(M.strings((m,), d, 3200, 0.03), t, 0.2 * g)
            if 'o' in lay: P(E.lead(m, d, 6500), t, 0.13 * g)
            if 'f' in lay: P(M.flute(m + 12, d), t, 0.2 * g, 0.2)


def swarm(t0, dt, n, ch, g=1.0, up=0):
    """CYAN: fast plucked notes, up and down, faster than one can count."""
    N = [c + 12 * o for o in range(3) for c in ch]; N += N[-2:0:-1]
    for i in range(n):
        t = t0 + i * dt; P(E.pluck(N[i % len(N)] + up * i // 8, r2(dt * 1.9), 5200), t, 0.17 * g, (-0.6, 0.6)[i % 2]); P(E.HAT, t, (0.18 if i % 4 == 2 else 0.09) * g, -0.3)
        if i % 8 in (0, 3): P(E.KICK, t, 0.75 * g)
        if i % 8 == 4: P(E.SNARE, t, 0.45 * g)


def slow(t0, dt, n, roots, g=1.0):
    """Half the speed, twice the weight. roots: one bass note for every eight sixteenths."""
    for i in range(n):
        t, s = t0 + i * dt, i % 16; r = roots[(i // 8) % len(roots)]
        if s in (0, 3): P(E.KICK, t, 0.95 * g)
        if s == 8: P(E.SNARE, t, 0.7 * g); P(E.CLAP, t, 0.25 * g)
        if i % 8 == 0: d = min(7, n - i) * dt; P(E.taiko(40, 1.6), t, 0.85 * g); gt(t, r + 12, d, 0.17 * g); P(E.bass(r, r2(d), 700, 3.4), t, 0.5 * g); P(E.brass((r + 12, r + 24), r2(d * 0.8), 1600), t, 0.3 * g)
        if i % 16 == 0: P(E.choir((r + 24, r + 31, r + 36, r + 39), r2(min(16, n - i) * dt + 0.1), 1.2), t, 0.34 * g)


DARK, OPEN = (52, 53, 58, 64), (52, 59, 64, 71)                                              # RAVEN's chord, the heroes' chord


# ================================================================ scenes 1-2 (0-60)
def one():
    # the dark room: his motif, slow drums, the cloak burns, RAVEN walks through the gate
    P(E.pad((28, 35, 40), 5.3, 460), 0.0, 0.95); P(E.choir((40, 47, 52), 5.2, 0.7), 0.1, 0.4); P(E.taiko(40, 1.8), 0.08, 0.85); vill(0.75, 0.16, 0.8, 950)
    for t, g in ((1.9, 0.4), (2.75, 0.52), (3.6, 0.64), (4.45, 0.76)): P(E.taiko(42, 1.5), t, g)
    P(M.strings((52, 53), 2.6, 1100, 1.8), 2.7, 0.28); P(M.strings((64, 65), 1.6, 2200, 1.2), 3.75, 0.2); P(E.riser(1.1, 7000), 4.24, 0.36); roll(4.5, 5.33, 9, E.taiko(56, 0.7), 0.25, 0.7); cut(5.37)
    hit(5.375, (52, 58, 64, 65, 70), 0.6, 1.1); cut(6.12); hit(6.125, DARK, 1.6, 0.9); riff(6.125, step(6.125, 9.667, 8), 32, 1.0, 'hbgm'); cut(9.66)
    P(E.pad((28, 29, 35), 2.4, 480), 9.72, 0.85); P(E.choir((40, 41, 47), 2.2, 0.7), 9.75, 0.32); vill(10.05, 0.13, 0.62, 850); P(E.taiko(42, 1.5), 10.05, 0.5); P(E.riser(0.95, 6000), 11.1, 0.3); cut(12.07)
    # a normal day
    d = step(12.083, 14.333, 4); P(E.pad((48, 55, 60, 64), 1.2, 1900), 12.083, 0.32); P(E.pad((53, 57, 60, 65), 1.2, 1900), 12.083 + 8 * d, 0.32)
    for s, m, L in ((0, 79, 2), (2, 76, 2), (4, 72, 2), (6, 76, 2), (8, 77, 3), (11, 79, 1), (12, 81, 4)): P(M.flute(m, r2(L * d * 1.05)), 12.083 + s * d, 0.24, 0.2)
    for i in range(16): P(E.pluck(((60, 64, 67, 72) if i < 8 else (57, 60, 65, 69))[(i * 3) % 4] + 12, 0.24), 12.083 + i * d, 0.11, (-0.5, 0.5)[i % 2]); i % 4 == 0 and P(E.bass((36, 36, 41, 41)[i // 4], 0.3, 600, 1.6), 12.083 + i * d, 0.34); i % 4 == 2 and P(E.HAT, 12.083 + i * d, 0.16, 0.2)
    # the sky turns red
    cut(14.34); tape(14.34, E.pad((53, 57, 60, 65), 0.5, 1900) * 0.6 + M.flute(81, 0.5) * 0.5, 0.6); P(E.pad((28, 29, 34), 3.9, 520), 14.4, 0.95); P(E.choir((40, 46, 53), 3.7, 1.0), 14.5, 0.45); P(M.strings((76, 77), 3.0, 2600, 2.4), 15.2, 0.2)
    for t, g in ((14.833, 0.8), (15.958, 0.95), (17.083, 1.1)): P(E.taiko(40, 1.8), t, g); P(E.taiko(52, 0.8), t + 0.28, g * 0.4); P(E.brass((40, 46), 0.5, 1500), t, 0.3 * g)
    P(E.riser(1.5, 8000), 16.8, 0.45); roll(17.2, 18.3, 14, E.taiko(58, 0.6), 0.2, 0.75, 1.4); cut(18.4)
    # the gate over the city: five bolts, one step higher each, then the explosion
    hit(18.417, (52, 53, 58, 64, 70), 0.9, 1.1)
    for i in range(5): t = 18.917 + 0.25 * i; P(E.brass((40 + i, 46 + i, 52 + i), 0.2, 2200), t, 0.36 + 0.05 * i); P(E.taiko(50, 0.8), t, 0.5 + 0.08 * i); P(E.SNARE, t + 0.125, 0.2 + 0.05 * i)
    cut(20.2); hit(20.208, (40, 52, 53, 58, 64), 2.3, 1.4); gt(20.208, 28, 1.2, 0.2)
    for s, (m, L) in M.CALL.items():
        if s < 16: P(E.brass((m - 12, m, m + 7 if m != 58 else m + 6), r2(L * 0.115), 1900), 20.958 + s * 0.115, 0.42); P(E.choir((m, m + 12), r2(L * 0.115 + 0.2), 1.2), 20.958 + s * 0.115, 0.26)
    # he comes down like a king
    P(M.strings((76, 77), 3.5, 2600, 2.6), 23.0, 0.17)
    for t, ch, rt in ((23.25, (52, 59, 64, 67), 28), (24.708, (53, 56, 60, 65), 29), (26.0, (52, 58, 62, 70), 34)): L = 0.62 if t == 26.0 else 1.4; P(E.choir(ch, L, 1.4), t, 0.6); P(E.brass((rt + 12, *ch[:3]), r2(L * 0.85), 1900), t, 0.42); P(E.pad((rt, rt + 7), L, 420), t, 0.7); P(E.taiko(42, 1.6), t, 0.9); P(E.crash(), t, 0.2)
    P(E.riser(0.62, 7000), 26.02, 0.36); cut(26.65); hit(26.667, DARK, 1.2, 1.25); d = step(26.667, 30, 8); riff(26.667 + 4 * d, d, 27, 1.0, 'dbgm', 4); P(M.strings((76, 77, 82), 2.4, 3000, 1.2), 27.3, 0.16); cut(29.95, 0.15)
    # training: their theme, light, with a flute
    d = step(30.417, 38.917, 20); hero(30.417 - 4 * d, d, 4, 'hb', 0.7, 3, 0, 12); hero(30.417, d, 32, 'khbpaf', 0.85); hero(30.417 + 32 * d, d, 48, 'kshbpafm', 0.9, 2); cut(38.91)
    tape(38.917, E.lead(66, 0.6) * 0.5 + E.brass((50, 54, 57), 0.6) * 0.5, 0.55); P(E.pad((28, 29, 34), 3.4, 480), 38.98, 0.9); P(E.choir((40, 46, 53), 3.2, 0.9), 39.1, 0.36)
    for t, g in ((39.0, 0.9), (40.0, 0.8), (41.0, 0.75), (42.0, 0.7), (43.0, 0.75)): P(E.taiko(42, 1.6), t, g); P(E.brass((28, 34, 40), 0.6, 1200), t, 0.34 * g)
    P(M.strings((52, 59, 64, 71), 2.5, 2800, 2.0), 41.5, 0.42); P(E.riser(1.7, 9000), 42.3, 0.36); roll(42.7, 43.98, 15, E.SNARE, 0.08, 0.5); cut(44.02)
    # ten lights, one every two beats: a chord for each, and every hero brings a player along
    T, d = 44.0417, 5 / 48; CH = (((48, 55, 60, 64), 36), ((55, 62, 67, 71), 43), ((50, 57, 62, 66), 38), ((52, 59, 64, 67), 40), ((48, 55, 60, 64), 36)); UP = (64, 67, 71, 74, 74, 78, 76, 79, 79, 84)
    for i in range(80):
        t, k, s = T + i * d, i // 8, i % 8; ch, rt = CH[k // 2]; drums(t, i % 16, 0.9, (0, 4, 8, 12) if k < 4 else (0, 6, 8, 11), (4, 12) if k > 1 else (), 1.0 if k > 2 else 0)
        if s == 0: P(E.brass(ch, 0.5, 2400 + 100 * k), t, 0.34 + 0.012 * k); P(E.taiko(46, 1.2), t, 0.75); P(E.crash(), t, 0.14 + 0.02 * k); P(E.pad(ch, 0.9, 1800), t, 0.3); P(M.strings((UP[k], UP[k] - 12), 0.8, 3000, 0.03), t, 0.22 + 0.012 * k); k > 4 and P(E.choir(tuple(c + 12 for c in ch), 0.86, 1.4), t, 0.2 + 0.02 * k)
        if s % 2 == 0: P(E.bass(rt, r2(2 * d * 0.9)), t, 0.5)
        if k > 0: P(E.pluck(ch[(s * 3) % 4] + 12, 0.16), t, 0.08 + 0.006 * k, (-0.55, 0.55)[i % 2])
        if k > 3: P(M.strings((ch[(0, 1, 2, 3, 2, 1, 2, 3)[s]] + 12,), 0.14, 3200, 0.015), t, 0.1 + 0.01 * k, (-0.4, 0.4)[i % 2])
        if k > 5 and s in (0, 3, 6): gt(t, rt + 12 if rt < 38 else rt, 0.2, 0.09, s != 0)
        if s >= 4 and k % 2: P(S.tom(190 - 22 * (s - 4), 0.25), t, 0.3 + 0.02 * k, (s - 5.5) * 0.4)
    hit(52.375, (50, 57, 62, 66, 74), 0.75, 1.15, 26); hit(53.208, (47, 54, 59, 63, 71), 0.8, 1.15, 23 + 12); roll(53.208, 54.3, 18, E.SNARE, 0.15, 0.6, 1.2); P(E.riser(1.05, 9000), 53.25, 0.42); cut(54.32)
    d = step(54.333, 60, 14); hit(54.333, (52, 59, 64, 71, 76), 0.8, 1.2); hero(54.333, d, 56, 'kshbpramovxg', 1.12); P(E.crash(), 54.333 + 32 * d, 0.4); fill(60 - 4 * d, d); cut(59.98, 0.05)


# ================================================================ scenes 3-4 (60-130)
def two():
    riff(60.0, step(60, 61.708, 4), 16, 0.8, 'bg'); [P(E.taiko(46, 1.2), 60 + i * 0.427, 0.5 + 0.12 * i) for i in range(4)]; P(E.riser(1.1, 8000), 60.58, 0.45); cut(61.69)
    hit(61.708, (52, 53, 58, 64, 70), 0.6, 1.2)                                               # the red wave ...
    P(E.choir((60, 64, 67, 71, 76), 2.3, 1.6), 61.93, 0.6); P(M.strings((72, 76, 79, 84), 2.3, 3400, 0.06), 61.93, 0.34); P(E.pad((36, 48, 55), 2.3, 900), 61.93, 0.5); [P(M.glass(m, 1.8), 61.95 + 0.07 * i, 0.15, (-0.5, 0.5)[i % 2]) for i, m in enumerate((84, 88, 91, 95))]     # ... and WHITE's bright chord
    P(E.brass((28, 29, 34), 1.5, 1700), 62.125, 0.42); P(E.crash(), 62.125, 0.5); roll(62.125, 64.1, 18, E.taiko(50, 0.7), 0.65, 0.22, 1.0)
    for i, (t, m) in enumerate(zip((64.5, 64.79, 65.17, 65.42, 65.62, 65.83), (52, 55, 57, 59, 62, 64))): P(E.brass((m - 12, m, m + 7), 0.26, 2800), t, 0.36 + 0.02 * i); P(E.taiko(54 + 4 * i, 0.8), t, 0.7); P(E.KICK, t, 0.8)
    d = 5 / 48; T = 68.875 - 28 * d; hit(66.0, OPEN, 0.8, 0.8)                                # ten against one: nobody moves
    for i in range(26): t = T + i * d; i % 2 == 0 and P(E.bass(28 if i % 8 < 6 else 29, 0.18, 700, 3.0), t, 0.42); P(E.HAT, t, 0.12 if i % 4 == 2 else 0.05, 0.25); P(M.strings((64 + (i // 4) % 2,), 0.12, 2400, 0.012), t, 0.08 + 0.005 * i, (-0.4, 0.4)[i % 2])
    P(E.riser(0.9, 9000), 67.9, 0.36); roll(68.1, 68.82, 9, E.SNARE, 0.12, 0.5); cut(68.86)
    # BLUE: fist against fist over RAVEN's riff
    hit(68.875, (52, 58, 64), 0.5, 0.7); riff(68.875, d, 32, 1.0, 'dbg'); nerv(68.875 + 32 * d, d, 20, 1.0, 28); riff(68.875 + 52 * d, d, 16, 1.0, 'dbgc', 16); cut(75.945)
    hit(75.958, DARK, 0.5, 1.1); fill(76.29, d, 4, 0.45, 150); gt(76.71, 34, 0.4, 0.15); P(E.bass(34, 0.4, 900, 4.0), 76.71, 0.5); cut(77.2); hit(77.208, (52, 53, 58, 64, 70), 0.8, 1.2); fill(77.75, 0.1, 4, 0.5)
    # RED: their theme with guitars - until RAVEN has enough
    d = step(78.167, 86.25, 21); cut(78.155); hit(78.167, OPEN, 0.5, 1.0); hero(78.167, d, 42, 'kshbprmg', 1.05); cut(82.2); stab(82.208, DARK, 28, 0.4, 1.1); riff(82.208, d, 42, 1.05, 'dbgmc'); [stab(t, DARK, 29, 0.25, 0.8) for t in (83.875, 85.667)]; cut(86.24)
    hit(86.25, DARK, 0.7, 1.15); roll(86.7, 87.17, 6, E.SNARE, 0.15, 0.45); cut(87.195)
    # CYAN: too fast to count
    d = step(87.208, 90.458, 8.5); swarm(87.208, d / 2, 68, (64, 67, 71), 1.0); hero(87.208, d, 34, 'bpx', 0.9); cut(90.445); P(E.riser(0.5, 8000), 90.458, 0.5); P(E.pad((28, 29), 0.5, 500), 90.458, 0.6); cut(90.945)
    hit(90.958, (40, 52, 53, 58, 64), 1.0, 1.25); hit(91.458, (52, 53, 58), 0.9, 0.8); cut(92.4, 0.6, 0.0)
    # he walks out of the smoke
    P(E.pad((28, 35), 3.0, 340), 92.0, 0.85); P(M.strings((52, 53, 58), 2.7, 1300, 2.0), 92.3, 0.34)
    for t, ch, g in ((92.35, (28, 40), 0.42), (93.0, (29, 41), 0.44), (93.65, (28, 40), 0.48), (94.3, (34, 46), 0.56)): P(E.brass(ch, 0.5, 1300), t, g); P(E.taiko(42, 1.5), t, g + 0.25)
    P(E.riser(1.4, 9000), 93.56, 0.4); cut(94.98)
    # scene 4. His fire rains, PURPLE's stones break on him
    d = step(95, 98.833, 10); hit(95.0, DARK, 0.4, 0.8); riff(95.0, d, 25, 1.1, 'dbgmc'); cut(95 + 25 * d); hero(95 + 25 * d, d, 15, 'kshbpnv', 1.0, 0); cut(98.82)
    hit(98.833, DARK, 0.5, 1.1); d = step(98.833, 100.542, 4.5); riff(98.833 + 4 * d, d, 14, 1.1, 'dbg', 4); stab(100.04, DARK, 29, 0.3, 1.0); cut(100.53); hit(100.542, (52, 53, 58, 64, 70), 0.5, 1.1); fill(100.78, 0.085)
    # VIOLET pulls, four friends strike along the chain
    d = step(101.125, 103.583, 6); hero(101.125, d, 20, 'kshbpramg', 1.1, 2); [stab(t, ch, rt, 0.26, 0.9) for t, ch, rt in ((102.0, (55, 62, 67), 31), (102.417, (57, 64, 69), 33), (102.79, (59, 66, 71), 35), (103.083, (60, 67, 72), 36))]; cut(103.2); P(E.riser(0.38, 8000), 103.2, 0.5); cut(103.57)
    hit(103.583, (40, 52, 53, 58, 64), 0.45, 1.25); cut(104.07); hit(104.083, DARK, 0.7, 1.0); roll(104.42, 104.95, 7, E.SNARE, 0.12, 0.45); cut(104.99)
    # GREEN: steel. Quick strings, his blades play the high notes
    d = step(105, 109.417, 11); hero(105.0, d, 28, 'kshbpaxm', 1.0); nerv(105 + 28 * d, d, 16, 1.05, 30, 2); cut(109.4); P(E.pad((28, 34), 0.6, 520), 109.42, 0.7)
    # PINK: a dance around his fists
    d = step(110, 112.417, 6); hero(110.0, d, 24, 'khbpaf', 0.95, 2); P(E.riser(0.34, 8000), 112.07, 0.4); cut(112.4); hit(112.417, DARK, 0.4, 1.15); hit(112.917, (52, 53, 58, 64, 70), 0.6, 1.1); cut(113.6, 0.3)
    # GOLD: the weight. He walks all the same
    P(E.pad((28, 35), 2.0, 420), 113.4, 0.7); [P(E.brass((m, m + 12), 0.36, 1300), t, 0.42) or P(E.taiko(42, 1.4), t, 0.7) for t, m in ((113.708, 28), (114.04, 29), (114.54, 34))]; P(E.riser(0.86, 5000), 114.4, 0.38); cut(115.28)
    hit(115.292, (48, 55, 60, 64), 1.1, 1.15, 24, 1800); d = step(115.292, 117.958, 6.5); slow(115.292, d, 26, (24, 24, 26, 26), 0.95)
    for t, m in ((116.917, 52), (117.292, 53), (117.625, 58)): P(E.brass((m - 24, m - 12, m), 0.3, 1900), t, 0.44); P(E.taiko(46, 1.2), t, 0.8)
    cut(117.945); d = step(117.958, 120.833, 7.5); nerv(117.958, d, 20, 1.05); stab(120.04, DARK, 28, 0.25, 0.9); stab(120.333, DARK, 29, 0.3, 1.0); cut(120.82); stab(120.833, DARK, 34, 0.18, 1.1); hit(121.042, (52, 53, 58, 64, 70), 0.4, 1.2); cut(121.4)
    # ORANGE: everything he has
    d = step(121.417, 124, 7); hero(121.417, d, 24, 'kshbpramg', 1.2, 1); cut(123.61); P(E.riser(0.38, 9000), 123.61, 0.5); cut(123.985)
    hit(124.0, (40, 52, 53, 58, 64), 0.7, 1.35); cut(124.7, 0.4, 0.15); d = step(124.833, 126.833, 5); riff(124.833, d, 20, 1.1, 'dbgmc'); stab(125.5, DARK, 34, 0.25, 0.9); cut(126.82)
    hit(126.833, DARK, 0.45, 1.25); hit(127.333, (52, 53, 58, 64), 0.6, 1.0); cut(128.1, 0.6, 0.0)
    P(E.pad((28, 35), 2.4, 340), 127.9, 0.75)                                                 # all of them are down. One finger on the piano; BLUE's light comes back
    for t, m, g in ((127.95, 64, 0.3), (128.2, 62, 0.28), (128.36, 59, 0.32), (128.667, 62, 0.34), (128.95, 64, 0.38), (129.25, 67, 0.42), (129.5, 71, 0.46), (129.75, 74, 0.5)): pn(t, m, g, 1.8)
    P(M.strings((40, 47, 52, 59, 64), 1.5, 2400, 1.2), 128.5, 0.42); P(E.riser(1.2, 9000), 128.78, 0.34); roll(129.0, 129.96, 12, E.SNARE, 0.06, 0.46); cut(129.98)


# ================================================================ scenes 5-6a (130-190.4)
def three():
    # the team as a shield: his riff breaks on WHITE's bright chord, PINK sends the fire back
    riff(130.0, step(130, 130.792, 2), 8, 1.1, 'dbg'); P(E.riser(0.64, 8000), 130.14, 0.42); cut(130.78)
    d = step(130.917, 133.458, 6.5); P(E.choir((60, 64, 67, 71, 76), 2.6, 1.6), 130.792, 0.56); P(M.strings((72, 76, 79, 84), 2.6, 3400, 0.06), 130.792, 0.32); P(E.crash(), 130.792, 0.45); hero(130.917, d, 26, 'kshbpv', 0.95, 1)
    for i in range(6): P(E.brass((28 + i % 2, 34 + i % 2), 0.32, 1900), 130.917 + 4 * i * d, 0.36); P(E.taiko(46, 1.2), 130.917 + 4 * i * d, 0.6)
    [P(M.flute(m, 0.16), 132.375 + i * d, 0.2 + 0.008 * i, 0.2) for i, m in enumerate((76, 79, 83, 84, 88, 91, 95, 96, 100, 103))]; cut(133.45)
    hit(133.458, (55, 62, 67, 71), 0.3, 1.1, 31); cut(133.57); d = step(133.583, 134.75, 3); P(E.pad((48, 55, 60, 64), 1.15, 2200), 133.583, 0.45); P(E.choir((60, 67, 72), 1.1, 1.4), 133.583, 0.36); [P(E.pluck(m, 0.2, 5200), 133.583 + i * d, 0.17, (-0.5, 0.5)[i % 2]) for i, m in enumerate((72, 76, 79, 84, 76, 79, 84, 88, 79, 84, 88, 91))]; P(E.riser(0.9, 9000), 133.83, 0.34)   # light as a feather
    cut(134.74); d = step(134.75, 137.458, 7); hit(134.75, OPEN, 0.4, 0.9); hero(134.75, d, 28, 'kshbpramvx', 1.1); cut(137.445)
    d = step(137.458, 139.208, 4.5); hit(137.458, (55, 62, 67, 71), 0.4, 1.0, 31); hero(137.458, d, 18, 'kshbpramvg', 1.15, 2); cut(139.195)
    d = step(139.208, 141.25, 5); hit(139.208, OPEN, 0.5, 1.15); riff(139.208 + 4 * d, d, 16, 1.1, 'dbgm', 4); cut(141.24)
    d = step(141.25, 142.792, 4); hit(141.25, (52, 59, 64, 71), 0.3, 1.0); stab(141.54, (55, 62, 67), 31, 0.24, 1.0); hero(141.25 + 4 * d, d, 8, 'kshbpramg', 1.15, 3, 0, 8); P(E.riser(0.5, 9000), 142.27, 0.45); cut(142.78)
    hit(142.792, (40, 52, 53, 58, 64), 0.6, 1.3); d = step(142.792, 144.167, 3.5); riff(142.792 + 4 * d, d, 10, 1.1, 'dbg', 20); stab(143.625, DARK, 29, 0.3, 1.1); cut(144.155)
    d = step(144.167, 147.458, 8.5); hit(144.167, OPEN, 0.5, 1.2); hero(144.167, d, 34, 'kshbpramovcg', 1.2); stab(145.5, (57, 64, 69), 33, 0.24, 0.9); cut(147.445); hit(147.458, (57, 64, 69, 76), 0.6, 1.15, 33); fill(148.1, 0.09, 6, 0.42)
    # scene 5b. CYAN makes ten of himself, VIOLET pulls, PURPLE lifts the street
    cut(148.74); hit(148.75, (52, 59, 64, 71), 0.4, 0.9); swarm(148.75, 0.05, 60, (64, 67, 71), 0.95); hero(148.75, 0.1, 30, 'sbpxo', 1.0); cut(151.735)
    d = step(151.75, 154.125, 6); stab(151.75, (52, 59, 64), 28, 0.3, 1.1); run(151.75, d, 24, 'dbgxpm', 1.05, 0); P(M.strings((52, 59, 64, 71), 1.45, 3000, 1.2), 152.67, 0.36); P(E.riser(1.2, 9000), 152.9, 0.4); cut(154.11)
    hit(154.125, (52, 59, 64, 71, 76), 0.5, 1.3); d = step(154.125, 157.708, 9); hero(154.125, d, 36, 'kshbpramovcgt', 1.25); stab(156.79, (57, 62, 66), 26, 0.28, 1.0); cut(157.695)
    hit(157.708, (55, 62, 67, 71, 79), 0.6, 1.35, 31); P(E.choir((52, 59, 64, 67), 1.3, 1.4), 157.75, 0.4); [P(E.KICK, 157.708 + i * 0.393, 0.8) for i in range(4)]; roll(157.95, 159.05, 15, E.SNARE, 0.08, 0.62); P(E.riser(1.1, 10000), 157.96, 0.45); [P(M.strings((m, m - 12), 0.3, 3400, 0.02), 158.0 + 0.155 * i, 0.2 + 0.02 * i) for i, m in enumerate((64, 67, 71, 74, 76, 79, 83))]; cut(159.07)
    hit(159.083, (48, 55, 60, 64, 72), 0.8, 1.35, 24); hero(159.083, step(159.083, 160.583, 4), 16, 'kshbpramovcg', 1.35, 1); cut(160.57)                                   # BLUE's light goes through him
    hit(160.583, (55, 62, 67, 71, 79), 0.6, 1.35, 31); hit(161.292, (52, 59, 64), 0.9, 1.0); cut(162.3, 0.8, 0.0)
    P(E.pad((40, 47, 52, 59), 1.9, 900), 161.9, 0.5); P(M.strings((52, 59, 64, 67), 1.7, 1700, 0.8), 162.0, 0.36); [pn(t, m, g, 1.6) for t, m, g in ((162.1, 71, 0.3), (162.5, 74, 0.32), (162.9, 76, 0.34), (163.25, 79, 0.36))]; cut(163.61)        # did we do it? ...
    # ... no. Every shock lifts the band by a half step
    P(E.pad((28, 29, 34), 3.4, 480), 163.64, 0.95); P(E.choir((40, 41, 46), 3.2, 0.9), 163.7, 0.4); P(E.crash(), 165.33, 0.3)
    for i, t in enumerate((163.708, 164.375, 165.04, 165.71, 166.375, 166.875, 167.375, 167.875, 168.375, 168.7, 169.0)): P(E.brass((28 + i // 2, 34 + i // 2, 40 + i), 0.42, 1300 + 120 * i), t, 0.36 + 0.02 * i); P(E.taiko(42 + i, 1.4), t, 0.7 + 0.03 * i)
    P(E.choir((60, 64, 67, 71, 76), 2.4, 1.6), 166.8, 0.42); P(M.strings((72, 76, 79, 84), 2.4, 3400, 0.1), 166.8, 0.26)                                                      # WHITE's dome
    [P(M.strings((58 + i // 3, 64 + i // 3), 0.14, 2600, 0.012), 166.3 + i * 0.1, 0.1 + 0.005 * i, (-0.4, 0.4)[i % 2]) for i in range(30)]; P(E.riser(2.9, 9000), 166.45, 0.5); roll(167.6, 169.33, 26, E.SNARE, 0.05, 0.62, 1.6); cut(169.36)
    hit(169.375, (40, 52, 53, 58, 64, 70), 1.4, 1.5); gt(169.375, 28, 1.3, 0.22); gt(169.375, 40, 1.3, 0.16); P(E.taiko(40, 1.8), 170.1, 0.9); cut(170.83, 0.1)
    P(E.brass((28, 34, 40), 2.4, 1000), 170.85, 0.5); P(E.choir((40, 46, 52, 53), 2.6, 0.9), 170.85, 0.5); P(E.taiko(38, 1.9), 170.85, 1.0); P(E.pad((28, 29), 2.8, 380), 170.85, 0.8); cut(173.75, 0.6)
    # they lie there. BLUE's hands
    P(E.pad((28, 35), 6.0, 330), 173.9, 0.85); P(M.strings((40, 47), 4.0, 700, 1.6), 174.4, 0.3); [P(E.taiko(40, 1.6), t, 0.55) or P(E.brass((28, 40), 0.4, 900), t, 0.26) for t in (174.3, 175.15, 176.0, 176.85)]
    [pn(t, m, g, 2.4) for t, m, g in ((174.7, 71, 0.26), (175.35, 67, 0.25), (176.0, 64, 0.27), (176.65, 59, 0.26), (177.917, 64, 0.32), (178.3, 67, 0.34), (178.7, 71, 0.38), (179.15, 74, 0.4))]
    P(M.strings((52, 59, 64, 71), 2.0, 2200, 1.4), 177.95, 0.36); P(E.brass((29, 41), 0.7, 1000), 178.95, 0.36); P(E.riser(0.9, 5000), 179.0, 0.22); cut(179.97, 0.2)
    # scene 6. One hand, then the next: the theme, slow
    d = 0.17
    for s, m, L in E.MEL: t = 180.17 + s * d; pn(t, m - 12, 0.36, 2.0); s >= 8 and P(M.strings((m - 12,), r2(L * d + 0.3), 2600, 0.1), t, 0.26, 0.2); s >= 16 and P(M.horn(m - 12, r2(L * d), 1900), t, 0.24, -0.2)
    for i, (rt, ch) in enumerate(((40, (52, 55, 59)), (36, (52, 55, 60)), (43, (50, 55, 59)), (38, (54, 57, 62)))): t = 180.17 + i * 8 * d; P(M.strings((rt, *ch), 1.6, 1500 + 250 * i, 0.4), t, 0.3 + 0.03 * i); P(E.pad((rt - 12, rt), 1.45, 420), t, 0.36); i > 1 and P(E.choir(ch, 1.45, 1.0), t, 0.26)
    for i, t in enumerate((181.167, 182.5, 183.333, 184.167, 185.042)): P(E.taiko(48, 1.1), t, 0.36 + 0.06 * i); P(E.taiko(66, 0.5), t + d, 0.2 + 0.03 * i)
    cut(185.72, 0.1, 0.25); [(P(E.brass((rt + 12, *ch), r2(L), 2400 + 300 * i), t, 0.4), P(E.choir(tuple(c + 12 for c in ch), r2(L + 0.1), 1.4), t, 0.4), P(E.taiko(46, 1.2), t, 0.75), P(M.strings(tuple(c + 12 for c in ch), r2(L + 0.1), 3000, 0.05), t, 0.36), P(E.crash(), t, 0.2 + 0.08 * i)) for i, (t, L, ch, rt) in enumerate(((185.75, 0.3, (48, 55, 60), 24), (186.083, 0.55, (48, 55, 64), 24), (186.667, 0.7, (50, 57, 66), 26)))]
    roll(186.7, 187.38, 9, E.SNARE, 0.12, 0.5); cut(187.4); hit(187.417, (52, 59, 64, 68, 76), 0.95, 1.35); P(M.strings((64, 71, 76, 80, 83), 1.0, 3600, 0.05), 187.417, 0.46); [P(M.glass(m, 1.2), 187.45 + 0.06 * i, 0.12, (-0.5, 0.5)[i % 2]) for i, m in enumerate((76, 80, 83, 88, 92, 95, 100))]; cut(188.37)
    P(E.pad((28, 29, 34), 2.0, 520), 188.39, 0.9); P(E.choir((40, 46, 53, 58), 2.0, 1.2), 188.4, 0.5); [P(E.brass((m - 12, m), r2(L), 1500), t, 0.42) for t, m, L in ((188.45, 40, 0.42), (188.87, 41, 0.2), (189.08, 40, 0.2), (189.29, 46, 1.0))]; P(E.taiko(42, 1.6), 189.583, 0.9); P(E.riser(1.5, 9000), 188.9, 0.5); roll(189.6, 190.36, 10, E.taiko(58, 0.6), 0.3, 0.8, 1.3); cut(190.4)


# ================================================================ scenes 6b-7a (190.4-250.4)
def four():
    # through the falling fire: a new tune, every hero opens the way for the next
    P(E.crash(), 190.417, 0.5); d = step(190.583, 199.25, 21); run(190.583, d, 32, 'dbgxpm', 1.0); run(190.583 + 32 * d, d, 32, 'dbgxpmrc', 1.05, 32); run(190.583 + 64 * d, d, 20, 'dbgxpmrco', 1.1, 64)
    [P(E.crash(), t, 0.36) for t in (193.083, 195.167)]; [stab(t, (52 + i, 59 + i, 64 + i), 28 + i, 0.2, 0.7, False) for t, i in ((196.0, 0), (196.333, 3), (196.667, 5), (197.125, 7))]
    cut(199.24); tape(199.25, E.lead(76, 0.3) * 0.5 + E.brass((52, 55, 59), 0.3) * 0.5, 0.5); swarm(199.5, 0.0625, 30, (64, 67, 71), 1.1, 1); [P(E.taiko(50 + 3 * i, 0.6), 199.708 + 0.125 * i, 0.5 + 0.03 * i) for i in range(8)]; P(E.pad((40, 47, 52), 1.8, 1500), 199.5, 0.4); cut(201.36)
    d = step(201.375, 204.042, 6.5); run(201.375, d, 26, 'dbxpf', 0.95, 64); P(E.riser(0.72, 9000), 203.3, 0.42); cut(204.03)
    hit(204.042, (54, 61, 66, 69, 78), 0.5, 1.3, 30); d = step(204.042, 208.125, 10); run(204.042, d, 31, 'dbgxpmrco', 1.15, 0, 2); stab(204.708, (57, 61, 66), 30, 0.25, 0.9)                    # RED, ORANGE: one key higher
    [P(E.taiko(46 + 3 * i, 0.9), t, 0.7) for i, t in enumerate((205.25, 205.667, 206.083, 206.375, 206.625))]; cut(207.2); P(E.brass((30, 36, 42), 0.86, 1700), 207.21, 0.5); P(E.choir((54, 60, 66), 0.86, 1.4), 207.21, 0.5); P(E.riser(0.88, 10000), 207.22, 0.55); roll(207.25, 208.08, 11, E.SNARE, 0.15, 0.6, 1.2); cut(208.11)
    hit(208.125, (50, 57, 62, 66, 74), 0.35, 1.35, 26); cut(208.53)                             # BLUE goes straight through the red sun
    d = step(208.542, 213.833, 13); hit(208.542, (54, 61, 66), 0.4, 1.0, 30); hero(208.542, d, 28, 'kshbpramg', 1.15, 0, 2); nerv(208.542 + 28 * d, d, 10, 1.1, 30, 2); cut(212.36); stab(212.375, (54, 61, 66), 30, 0.3, 1.0); riff(212.375 + 2 * d, d, 11, 1.1, 'dbg', 2, 2); stab(213.458, (54, 61, 66), 30, 0.25, 1.1); cut(213.82)
    hit(213.833, (54, 61, 66, 69, 73), 0.7, 1.35, 30); [P(S.tom(200 - 14 * i, 0.3), t, 0.55, (i - 3) * 0.25) or P(E.taiko(50, 1.0), t, 0.6) for i, t in enumerate((214.583, 214.79, 215.0, 215.04, 215.167, 215.29, 215.417))]        # they stand around him
    riff(215.5, step(215.5, 216.583, 2.5), 10, 1.0, 'bg', 0, 2); P(E.riser(0.5, 7000), 216.07, 0.4); cut(216.57); hit(216.583, (42, 54, 55, 60, 66), 0.4, 1.3, 30); cut(217.03)
    P(E.choir((54, 61, 66, 69, 73), 1.6, 1.5), 217.042, 0.5); P(M.strings((66, 73, 78, 81), 1.6, 3200, 0.4), 217.042, 0.4); P(E.pad((30, 42, 49), 1.6, 900), 217.042, 0.6); [P(E.KICK, 217.042 + 0.4 * i, 0.8) for i in range(4)]; roll(217.3, 218.6, 22, E.SNARE, 0.06, 0.64, 1.5); P(E.riser(1.4, 10000), 217.2, 0.45); cut(218.655)
    # ================ scene 7: ten attacks in one breath
    d = step(218.667, 221.333, 7); card(218.667, 0, 0.5, 1.0); swarm(218.667 + 4 * d, d / 2, 38, (64, 67, 71), 0.9); hero(218.667 + 2 * d, d, 26, 'kshbpragox', 1.15, 0, 0, 2); cut(221.0, 0.02, 0.4); cut(221.32); hit(221.333, (52, 59, 64, 67, 76), 0.7, 1.35); fill(222.0, 0.09)                               # PHANTOM CROSS
    cut(222.36); card(222.375, 0, 0.3, 1.1); [stab(t, ch, rt, L, 1.05) for t, L, ch, rt in ((222.667, 0.22, (52, 59, 64), 28), (222.917, 0.2, (55, 62, 67), 31), (223.167, 0.5, (57, 64, 69), 33), (223.79, 0.6, (60, 67, 72), 36), (224.54, 0.8, (59, 66, 71, 75), 35))]                                        # INFINITY CHAIN LOCK: a chord for every pull
    d = step(222.375, 224.542, 5.5); [drums(222.375 + i * d, i % 16, 0.95) or (i % 2 == 0 and P(E.bass(40, 0.16), 222.375 + i * d, 0.42)) or P(M.strings((64 + (0, 3, 7, 3)[i % 4],), 0.12, 3200, 0.015), 222.375 + i * d, 0.14, (-0.4, 0.4)[i % 2]) for i in range(22)]; roll(224.7, 225.65, 14, E.SNARE, 0.1, 0.5); P(E.riser(0.9, 8000), 224.76, 0.34); cut(225.695)
    card(225.708, 1, 0.8, 1.1); P(E.riser(0.8, 6000), 225.92, 0.42); cut(226.74); hit(226.75, (49, 56, 61, 65), 0.6, 1.4, 25, 1900); d = step(226.75, 228.458, 4); slow(226.75, d, 16, (25, 27), 1.1); cut(227.655); hit(227.667, (51, 58, 63, 67), 0.5, 1.2, 27, 1900); slow(227.667 + 2 * d, d, 5, (27,), 0.6); cut(228.445); hit(228.458, (53, 60, 65, 68, 72), 0.4, 1.35, 29)   # GOLDEN GRAVITY BREAK
    cut(228.945); card(228.958, 1, 0.4, 1.1); d = step(228.958, 231.292, 6); hero(228.958 + 2 * d, d, 15, 'kshbprmvcg', 1.2, 0, 1, 2); cut(230.66); P(E.riser(0.62, 9000), 230.667, 0.55); P(E.choir((53, 60, 65), 0.62, 1.4), 230.667, 0.5); [P(E.taiko(46 + 2 * i, 0.9), 230.667 + 0.104 * i, 0.5 + 0.05 * i) for i in range(6)]; cut(231.28); hit(231.292, (53, 60, 65, 68, 72), 0.6, 1.4, 29); fill(231.8, 0.095)     # VOID CRUSH
    cut(232.195); card(232.208, 2, 0.4, 1.1); roll(232.5, 233.38, 12, E.SNARE, 0.15, 0.5); P(E.riser(0.85, 9000), 232.55, 0.4); cut(233.4)                                                       # EMERALD STORM: one step up with every turn
    for i, (ch, rt) in enumerate((((54, 61, 66), 30), ((57, 64, 69), 33), ((59, 66, 71), 35), ((61, 68, 73), 37), ((62, 69, 74), 38), ((64, 71, 76), 40))):
        t = 233.417 + 0.25 * i; stab(t, ch, rt, 0.2, 0.85); P(E.choir(tuple(c + 12 for c in ch), 0.26, 1.5), t, 0.3); P(E.SNARE, t + 0.125, 0.4); [P(M.strings((ch[(0, 1, 2, 1)[k]] + 12,), 0.08, 3600, 0.01), t + 0.0625 * k, 0.2, (-0.4, 0.4)[k % 2]) for k in range(4)]
    cut(234.95); P(E.pad((42, 49), 0.15, 900), 234.95, 0.4); hit(235.083, (54, 61, 66, 69, 73), 0.24, 1.2, 30); cut(235.32); card(235.333, 3, 0.7, 1.15); hero(235.333 + 0.4, 0.1, 4, 'kshbg', 1.1, 0, 3, 4)      # INFERNO FINAL IMPACT
    cut(236.15); P(M.strings((67, 74, 79, 82), 0.36, 3600, 0.02), 236.167, 0.2); cut(236.49); hit(236.5, (55, 62, 67, 70, 79), 0.6, 1.45, 31); cut(237.11)
    card(237.125, 3, 0.9, 1.1); P(E.riser(0.95, 10000), 237.4, 0.55); P(M.strings((67, 70, 74, 79), 1.0, 3600, 0.8), 237.35, 0.5); cut(238.36); hit(238.375, (55, 62, 67, 70, 74), 1.3, 1.55, 31); P(E.brass((31, 43, 50), 1.2, 1500), 238.375, 0.5); cut(239.6, 0.5, 0.0)      # CRIMSON METEOR FIST
    P(E.pad((31, 32), 1.6, 420), 239.3, 0.7); riff(239.583, step(239.583, 240.583, 2.5), 10, 0.75, 'bg', 0, 3); cut(240.57); hit(240.583, tuple(m + 3 for m in DARK), 0.5, 1.1, 31)                           # he gets up again - and pulls down his sun
    d = step(240.583, 241.542, 2.5); riff(240.583 + 2 * d, d, 8, 1.0, 'dbgm', 2, 3); P(E.riser(0.85, 8000), 240.68, 0.4); cut(241.53)
    card(241.542, -1, 1.0, 1.0, True); P(E.choir((63, 67, 70, 75, 79), 1.2, 1.6), 241.75, 0.6); P(M.strings((75, 79, 82, 87), 1.2, 3400, 0.05), 241.75, 0.36); P(E.pad((39, 51, 58), 1.2, 1200), 241.75, 0.5)      # CELESTIAL WALL: E flat, the brightest chord of the film
    cut(242.695); hit(242.708, (43, 55, 56, 61, 67), 0.4, 1.35, 31); P(E.choir((63, 67, 70, 75, 79), 1.2, 1.6), 242.75, 0.5); [P(E.brass((31 + i, 37 + i, 43 + i), 0.26, 2200), 242.708 + 0.3 * i, 0.44) or P(E.taiko(44, 1.2), 242.708 + 0.3 * i, 0.8) for i in range(4)]; P(E.riser(0.9, 9000), 243.0, 0.45); roll(243.0, 243.87, 12, E.SNARE, 0.1, 0.55, 1.2); cut(243.9)
    hit(243.917, (51, 58, 63, 67, 75), 0.6, 1.45, 27); cut(244.655)
    d = step(244.667, 247.583, 7.5); card(244.667, 3, 0.35, 1.0); hero(244.667 + 2 * d, d, 28, 'kshbpaofxc', 1.1, 0, 3, 2); P(E.riser(0.5, 9000), 247.05, 0.4); cut(247.57); hit(247.583, (55, 62, 67, 70, 74), 0.7, 1.4, 31)                                                # PINK AETHER DANCE
    riff(248.333, 0.104, 8, 0.8, 'bg', 0, 3); P(E.riser(0.42, 8000), 248.74, 0.45); cut(249.155); hit(249.167, tuple(m + 3 for m in DARK), 0.45, 1.25, 31); hit(249.75, (43, 55, 56), 0.5, 0.8, 31); cut(250.375, 0.2)


# ================================================================ scenes 7b-8 (250.4-300)
def five():
    # BLUE NOVA BREAKER: one breath
    P(E.pad((33, 45, 52), 2.1, 520), 250.4, 0.7); P(E.heart(), 250.55, 0.6); P(E.heart(), 251.0, 0.66); [P(M.strings((m, m - 12), 0.44, 2600 + 160 * i, 0.04), 250.42 + 0.236 * i, 0.16 + 0.022 * i) for i, m in enumerate((57, 60, 64, 67, 69, 72, 74, 76, 79))]
    card(251.375, 5, 0.9, 0.95); P(E.riser(1.0, 9000), 251.5, 0.42); roll(251.7, 252.5, 14, E.SNARE, 0.08, 0.55); cut(252.53)
    # fist against fist; every friend who falls gives his light - and his player - to BLUE
    P(E.crash(), 252.542, 0.4); riff(252.542, step(252.542, 253.25, 2), 8, 1.0, 'dbg', 24, 5); cut(253.24); hit(253.25, (57, 58, 63, 69), 0.4, 1.1, 33); d = step(253.25, 255.458, 5.5); riff(253.25, d, 22, 1.15, 'dbgmc', 0, 5); cut(255.445)
    hit(255.458, (57, 58, 63, 69, 75), 0.4, 1.2, 33); d = step(255.458, 257.292, 4.5); hero(255.458 + 2 * d, d, 16, 'kshbprmg', 1.15, 0, 5, 2); stab(256.375, (57, 58, 63), 33, 0.24, 1.0); P(E.riser(0.5, 8000), 256.78, 0.4); cut(257.28)
    hit(257.292, (57, 58, 63, 69), 0.4, 1.3, 33); d = step(257.292, 258.542, 3); hero(257.292 + 2 * d, d, 10, 'kshbpramovcgx', 1.25, 2, 5, 2); stab(257.75, (60, 67, 72), 36, 0.24, 1.1); P(E.riser(0.6, 10000), 257.93, 0.5); cut(258.53)
    P(M.strings((81, 88), 0.36, 4200, 0.02), 258.56, 0.16); cut(258.865)                       # no sound. Then everything
    d = step(258.875, 260.958, 5); hit(258.875, (57, 64, 69, 72, 76), 1.0, 1.5, 33, 3000); hero(258.875, d, 20, 'kshbpramovcgx', 1.45, 1, 5); P(E.choir((69, 72, 76, 81), 2.1, 1.8), 258.875, 0.5); P(M.strings((69, 76, 81, 84), 2.1, 3800, 0.05), 258.875, 0.4); P(E.riser(1.1, 11000), 259.85, 0.5); roll(260.2, 260.92, 14, E.SNARE, 0.25, 0.7, 1.2); cut(260.945)
    hit(260.958, (57, 64, 69, 73, 76, 81), 2.6, 1.6, 33, 3000); P(E.brass((33, 45, 52, 57, 61), 2.2, 3000), 260.958, 0.45); P(M.strings((57, 64, 69, 73, 76, 85), 2.8, 3600, 0.05), 260.958, 0.55); P(E.crash(), 260.958, 0.5)
    d = 0.143                                                                                # ten colours rain over the city: the theme once more, wide, without drums
    for s, m, L in E.MEL:
        if s >= 3: t, g = 260.958 + s * d, 1 - 0.45 * max(0, s - 20) / 12; P(E.brass((m - 7, m + 5), r2(L * d * 1.05), 2700), t, 0.3 * g); P(M.strings((m + 5, m + 17), r2(L * d + 0.15), 3400, 0.04), t, 0.24 * g)
    for i, (rt, ch) in enumerate(((33, (57, 61, 64)), (41, (57, 60, 65)), (36, (55, 60, 64)), (43, (55, 59, 62)))): t = 260.958 + i * 8 * d; i and (P(E.choir(tuple(c + 12 for c in ch), 1.3, 1.5), t, 0.4 - 0.05 * i), P(E.pad((rt, rt + 12, *ch), 1.3, 1500), t, 0.4), P(E.taiko(42, 1.6), t, 0.7 - 0.1 * i), P(M.strings((rt + 12, *ch), 1.3, 2200, 0.1), t, 0.34))
    [P(M.glass(m, 1.8), 262.0 + 0.17 * i, 0.12 - 0.004 * i, (-0.5, 0.5)[i % 2]) for i, m in enumerate((100, 97, 93, 96, 91, 88, 91, 88, 84, 88, 83, 79, 83, 79, 76, 79, 74, 71))]; cut(265.75, 0.5, 0.0)
    # RAVEN hits the ground. His riff runs down like a machine without power
    P(M.strings((52, 59), 1.2, 1200, 0.8), 265.6, 0.24); cut(266.61, 0.1); P(E.pad((28, 35), 3.2, 360), 266.625, 0.9); P(E.taiko(38, 1.9), 266.625, 1.0); P(E.brass((28, 40), 0.9, 900), 266.625, 0.4)
    for t, m, L, g in ((267.75, 40, 0.3, 0.44), (268.06, 40, 0.3, 0.38), (268.4, 46, 0.36, 0.32), (268.8, 41, 0.5, 0.26)): P(M.horn(m, L, 900), t, g); P(M.gtr(m, L, 0), t, 0.12 * g, -0.5); P(M.gtr(m, L, 1), t, 0.12 * g, 0.5)
    # they have won. One light after the other goes out
    d = 0.175
    for i, (rt, ch) in enumerate(((40, (47, 52, 55)), (36, (48, 52, 55)), (43, (50, 55, 59)), (38, (50, 54, 57)))): t = 269.45 + i * 8 * d; P(M.strings((rt, *ch), 1.75, 1500, 0.5), t, 0.4); P(E.pad((rt - 12, rt), 1.5, 380), t, 0.4); P(E.piano(rt, 2.2), t, 0.24)
    for s, m, L in E.MEL: s < 30 and pn(269.45 + s * d, m - 12, 0.3, 2.3, 0.1)
    # the quiet city. RAVEN's heart beats once more
    for i, (rt, ch) in enumerate(((40, (47, 52, 55)), (36, (48, 52, 55)), (45, (48, 52, 57)))): t = 275.05 + i * 1.19; P(M.strings((rt, *ch), 1.6, 1300, 0.5), t, 0.36); P(E.pad((rt - 12, rt), 1.4, 360), t, 0.36); [P(E.piano(ch[(0, 1, 2, 1)[k]] + 12, 1.4), t + k * 0.2975, 0.11, -0.25) for k in range(4)]
    [pn(t, m, g, 2.4, 0.15) for t, m, g in ((275.05, 64, 0.28), (276.24, 67, 0.28), (276.84, 66, 0.26), (277.43, 64, 0.3))]
    cut(278.57, 0.08, 0.12); P(E.brass((29, 41), 0.7, 1000), 278.583, 0.44); P(M.strings((64, 65), 1.3, 2400, 0.05), 278.6, 0.2); P(E.taiko(42, 1.6), 278.583, 0.7); P(E.heart(), 279.2, 0.5)
    for i, (rt, ch) in enumerate(((36, (48, 52, 55, 59)), (43, (50, 55, 59)), (38, (50, 54, 57, 62)), (40, (52, 55, 59, 64)))): t = 279.95 + i * 1.02; P(M.strings((rt, *ch), 1.45, 1500 + 200 * i, 0.4), t, 0.4); P(E.pad((rt - 12, rt), 1.25, 400), t, 0.4); i > 0 and P(E.choir(ch[:3], 1.3, 0.9), t, 0.24); P(E.taiko(46, 1.2), t, 0.3)
    [P(M.horn(m, r2(L), 1900), t, 0.38) for t, m, L in ((280.2, 59, 0.5), (280.7, 62, 0.27), (280.97, 64, 0.75), (281.74, 67, 0.25), (281.99, 66, 0.5), (282.5, 69, 0.5), (283.0, 71, 0.95))]          # BLUE looks to the horizon
    P(E.brass((28, 40), 0.6, 900), 282.75, 0.3); P(E.brass((29, 41), 0.5, 900), 283.4, 0.36)  # two notes that are not theirs: somebody is watching
    # the villain's screen: their music shrinks into it
    i0, i1 = int(283.6 * SR), int(286.6 * SR); y = S.bandpass(B.x.mean(0)[int(281.0 * SR):int(284.0 * SR)], 1500, 1.3); y *= np.interp(np.arange(len(y)) / SR, (0, 0.4, 1.2, 3.0), (0.0, 1, 0.8, 0)); cut(284.0, 0.05); P(y.astype(np.float32), 283.95, 0.9, 0.1)
    P(E.pad((28, 35, 40), 3.3, 430), 284.02, 0.95); P(E.choir((40, 47, 52), 3.2, 0.7), 284.1, 0.38); vill(284.9, 0.15, 0.74, 850); P(E.taiko(42, 1.6), 284.05, 0.7); P(E.taiko(42, 1.6), 284.9, 0.55); P(E.taiko(42, 1.6), 286.1, 0.55); vill(286.1, 0.14, 0.6, 950, 0.8)
    cut(287.16, 0.05); P(E.pad((28, 29), 3.0, 320), 287.25, 0.85); P(M.strings((40, 41), 2.4, 650, 1.6), 287.5, 0.36); [P(M.glass(m, 2.2), t, 0.13, p) for t, m, p in ((287.75, 76, -0.4), (288.35, 82, 0.4), (288.95, 77, -0.2))]; [P(E.taiko(40, 1.6), t, 0.5) for t in (287.75, 288.95)]
    P(M.strings((64, 70, 71), 1.1, 2600, 1.0), 288.75, 0.38); P(E.riser(0.95, 5000), 288.86, 0.3); cut(289.82)
    P(E.crash(), 289.833, 0.36); P(E.choir((52, 58, 64, 70, 76), 2.1, 1.7), 289.833, 0.72); P(E.brass((28, 40, 46), 0.62, 1700), 289.833, 0.5); P(E.taiko(38, 1.8), 289.833, 1.0); P(E.pad((28, 34, 40), 2.1, 700), 289.833, 0.8)                                                      # cold bells over the villain's chord
    [P(M.glass(m, 1.3), 289.9 + 0.156 * i, 0.15, (-0.5, 0.5)[i % 2]) for i, m in enumerate((88, 94, 95, 89, 94, 88, 82, 83, 88, 94, 100, 101))]; P(E.brass((29, 40, 46, 53), 1.3, 2100), 290.5, 0.55); P(E.taiko(40, 1.7), 290.5, 0.95); P(E.riser(1.3, 9000), 290.6, 0.5); roll(290.8, 291.86, 16, E.taiko(58, 0.6), 0.25, 0.75, 1.5); cut(291.915)
    # THE FIRST INVADER HAS FALLEN / THE WAR IS FAR FROM OVER
    P(E.brass((28, 35, 40, 47), 2.3, 1700), 292.625, 0.95); P(E.pad((28, 35, 40), 3.0, 560), 292.625, 0.9); P(E.choir((40, 47, 52, 55, 59), 2.8, 1.2), 292.625, 0.6); P(E.taiko(38, 1.9), 292.625, 1.1); pn(294.0, 71, 0.24, 1.8); pn(294.6, 67, 0.22, 1.8); cut(296.2, 0.5)
    P(E.brass((28, 40, 46, 53), 2.3, 2000), 296.417, 1.0); P(E.pad((28, 29, 40), 3.0, 560), 296.417, 0.95); P(E.choir((40, 46, 52, 58, 64), 2.9, 1.4), 296.417, 0.7); P(E.taiko(36, 1.9), 296.417, 1.15); vill(297.6, 0.115, 0.75, 1000); P(E.taiko(40, 1.7), 297.6, 0.7); cut(299.7, 1.3)


PARTS = [(one, 0, 60), (two, 60, 130), (three, 130, 190.4), (four, 190.4, 250.4), (five, 250.4, 300)]
AUTO = [(0, 1.15), (12.0, 1.1), (12.1, 1.35), (14.3, 1.35), (14.4, 1.1), (30, 1.0), (127.9, 1.0), (128.3, 1.25), (130, 1.05), (161.8, 1.0), (162.2, 1.25), (163.6, 1.1), (166, 1.0), (170.8, 1.0), (174, 1.3), (179.9, 1.3), (180.2, 1.35), (185.6, 1.25), (187, 1.0), (188.36, 1.0), (188.4, 1.25), (190.38, 1.25), (190.42, 1.0), (250.4, 1.05), (252.5, 1.0), (265, 1.05), (267.5, 1.25), (269.4, 1.45), (283.9, 1.4), (284.1, 1.15), (289.8, 1.05), (292, 1.0), (300, 1.0)]


def part(k):
    global B
    f, a, b = PARTS[k]; B = A.Bus(); S._rng = F.rg(70 + k); f(); i = int(max(0, a - 1) * SR); return i, B.x[:, i:int(min(300, b + 5) * SR)]


def music():
    out = A.Bus()
    with get_context('fork').Pool(3) as pool:
        for i, x in pool.imap_unordered(part, range(len(PARTS)), 1): out.x[:, i:i + x.shape[1]] += x
    out.x *= np.interp(np.arange(out.x.shape[1]) / SR, *zip(*AUTO)).astype(np.float32); return out


def place(B):
    """The places, quiet: the hall, the street, wind over the training ground, wind and small fires in the broken city."""
    hall = lambda d, k: S.fade(F.nz(F.mixd(d, (F.nz(S.sine(41.2, d) + 0.6 * S.sine(44.1, d) + 0.35 * S.sine(82.7, d)), 0, 0.7), (F.wind(d, 80, 420, 53 + k, 0.9), 0, 0.6))), 0.3, 0.3)
    B.put(hall(12.0, 0), 0, 0.26); B.put(hall(7.9, 1), 284, 0.26)
    B.put(S.fade(F.nz(F.mixd(2.6, (S.lowpass(S.noise(2.6), 420), 0, 0.8), (F.murmur(2.6, 5, 9), 0, 0.5))), 0.05, 0.4), 12.08, 0.2)
    for t0, t1, lo, hi, g, k in ((14.6, 30.0, 170, 800, 0.1, 1), (30.0, 60.0, 260, 900, 0.09, 2), (60.0, 130.0, 170, 760, 0.075, 3), (130.0, 173.5, 170, 800, 0.075, 4), (173.7, 190.4, 200, 850, 0.14, 5), (190.4, 260.2, 180, 800, 0.075, 6), (260.6, 284.0, 200, 850, 0.15, 7)):
        for s in (0, 1): B.put(F.wind(t1 - t0, lo * (1 + 0.2 * s), hi * (1 + 0.15 * s), 10 * k + s, 1.0, 0.1), t0, g, 0.35 if s else -0.35)
    for t0, t1, g in ((128, 130, 0.05), (173.8, 185, 0.08), (239, 240.5, 0.06), (266.8, 283.8, 0.08)): d = round(t1 - t0, 2); B.put(S.fade(F.nz(F.crackle(int(9 * d), d)), 0.3, 0.6), t0, g, 0.3)
    x = F.nz(F.mixd(2.0, (S.howl(1.9), 0, 0.5), (S.shimmer(1.8, 1500, 40, 63), 0, 0.5), (F.boom(1.8, 1.0), 0, 0.7))); B.put(x, 289.833, 0.7, 0.0)                                          # the reaper's light


if __name__ == '__main__':
    F.run(music, place, fade=0.4, black=[(291.93, 292.6)])
