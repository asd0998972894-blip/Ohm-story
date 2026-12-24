"""TEST FIGHT, flat style: music and sound, all self-made (numpy only).

    node formats/stickman_battle/flat/render.mjs events episodes/2026-12-24_stickman_flat_test/episode.html episodes/2026-12-24_stickman_flat_test/audio/events.json
    python3 episodes/2026-12-24_stickman_flat_test/audio/build_audio.py            (music | sfx: only that part)

154.5 BPM, first beat at 1.53 s: with this tempo most of the heavy blows fall on a beat (measured from events.json).
RAVEN's riff while he fights BLUE, thin and nervous for the hand to hand part, the heroes' theme when GREEN comes, nothing but a low tone
while RAVEN lies on the floor, the riff again (a little faster) when he beats BLUE, a heart and rising strings before the last fist.
"""
import sys
from pathlib import Path

AUD = Path(__file__).resolve().parent; ROOT = AUD.parents[2]
sys.path.insert(0, str(ROOT / 'formats/stickman_battle/flat')); import sound as F  # noqa: E402
sys.path.insert(0, str(ROOT / 'episodes/2026-12-23_stickman_series_ep3/audio')); import music as M  # noqa: E402
A, E, S = F.A, F.E, F.S
SEC = 600 / 24
F.setup(AUD, SEC)
r4 = lambda x: round(x, 4)


def music():
    B = A.Bus(); P, cut = B.put, B.cut
    def gt(t, m, d, g, mute=False): P(M.gtr(m, r4(d), 0, mute), t, g, -0.75); P(M.gtr(m, r4(d), 1, mute), t, g, 0.75)
    def drums(t, s, g=1.0, k=(0, 6, 8, 11), hats=True):
        if s in k: P(E.KICK, t, 0.95 * g)
        if s in (4, 12): P(E.SNARE, t, 0.66 * g); P(E.CLAP, t, 0.2 * g)
        if hats: P(E.HAT, t, (0.24 if s % 4 == 2 else 0.1) * g, 0.25)
    def riff(t0, n, dt, g=1.0, choir=True, call=False, first=0):                             # RAVEN: n sixteenths
        for i in range(n):
            t, k = t0 + i * dt, (i + first) % 32; s = k % 16; drums(t, s, g, (0, 3, 6, 8, 11, 14))
            if s in (0, 8): P(E.taiko(50), t, 0.42 * g)
            if k in M.RIFF: d = r4(min(M.RLEN[k], n - i) * dt * 0.95); gt(t, M.RIFF[k] + 12, d, 0.17 * g, M.RIFF[k] == 28 and s != 0); P(E.bass(M.RIFF[k], d, 900, 4.0), t, 0.5 * g)
            if call and k in M.CALL: m, L = M.CALL[k]; P(E.brass((m - 12, m, m + 7 if m != 58 else m + 6), r4(min(L, n - i) * dt * 0.95), 1900), t, 0.3 * g)
            if choir and s == 0: P(E.choir((52, 53, 58) if k < 16 else (52, 55, 58, 64), r4(min(16, n - i) * dt + 0.1), 1.3), t, 0.26 * g)
    def hit(t, ch, dur=1.2, g=1.0, low=28, bright=2600):
        P(E.crash(), t, 0.45 * g); P(E.choir(tuple(ch), r4(dur + 0.3), 1.5), t, 0.5 * g); P(E.brass((low + 12, *ch[:3]), r4(dur * 0.8), bright), t, 0.45 * g); P(E.taiko(44, 1.4), t, 0.9 * g); P(E.pad((low, low + 12, low + 19), r4(dur + 0.2), 700), t, 0.5 * g)
    def roll(t0, t1, n, x, g0, g1, bend=1.5):
        for i in range(n): u = i / (n - 1); P(x, t0 + (t1 - t0) * (1 - (1 - u) ** bend), g0 + (g1 - g0) * u)

    T0, dt = 1.53, 60 / 154.5 / 4; BAR = 16 * dt; bar = lambda b, beat=0: T0 + b * BAR + beat * 4 * dt

    # ---------------------------------------------------------------- 0: two figures, a low tone, one breath
    P(E.pad((28, 35, 40), 2.0, 480), 0.0, 0.9); P(M.strings((52, 59), 1.5, 1100, 0.9), 0.05, 0.3); P(E.taiko(44, 1.4), 0.06, 0.55); P(E.taiko(44, 1.2), 0.78, 0.4)
    P(E.riser(1.0, 6500), 0.5, 0.34); roll(1.0, 1.5, 7, E.SNARE, 0.08, 0.34, 1.2); cut(1.5, 0.03)

    # ---------------------------------------------------------------- 1: RAVEN's riff. Fist against fist = the band stops with them
    hit(T0, (52, 58, 64), 0.8, 0.7); riff(T0, 56, dt, 1.0); cut(bar(3, 2) - 0.02, 0.02)
    hit(bar(3, 2), (52, 53, 58, 64), 0.7, 0.95)

    # ---------------------------------------------------------------- 2: hand to hand: drums, bass and nervous strings, so that every blow is heard
    for i in range(21):
        t, s = bar(4) + i * dt, i % 16; drums(t, s, 0.8, (0, 3, 8, 11))
        if s % 2 == 0: P(E.bass((28, 28, 40, 28, 29, 28, 34, 33)[s // 2], r4(1.8 * dt), 900, 3.4), t, 0.46)
        P(M.strings(((64, 65, 64, 70, 69, 65, 64, 58)[s % 8],), r4(dt * 1.2), 3000, 0.012), t, 0.2, (-0.4, 0.4)[i % 2])
    P(E.choir((52, 53, 58), 2.0, 1.2), bar(4), 0.24); cut(bar(5, 1) - 0.01, 0.02)
    hit(bar(5, 1), (52, 58, 64), 0.5, 0.7); P(E.riser(0.62, 9000), bar(5, 1) + 0.12, 0.4)     # GREEN takes off
    for i in range(6): P(S.tom(170 - 14 * i, 0.25), bar(5, 3) + (i - 1) * dt, 0.22 + 0.028 * i, (i - 2.5) * 0.28)

    # ---------------------------------------------------------------- 3: two against one: the heroes' theme
    P(E.crash(), bar(6), 0.5)
    for i in range(52):
        t, s, b = bar(6) + i * dt, i % 16, i // 16; ch, rt = E.HERO[b % 4]; left = 52 - i; drums(t, s, 0.95); ch4 = tuple(ch) + (ch[0] + 12,)
        if s % 2 == 0: P(E.bass(rt + (12 if s in (6, 14) else 0), r4(2 * dt * 0.92)), t, 0.52)
        if s in (0, 3, 6): P(E.brass(tuple(ch), r4(2.2 * dt), 2800), t, 0.24)
        if s in (0, 3, 6, 8, 10, 12, 14): gt(t, rt, min(3 if s in (0, 3) else 2, left) * dt * 0.95, 0.1, s not in (0, 6, 12))
        if s == 0: P(M.strings(tuple(c + 12 for c in ch), r4(min(16, left) * dt + 0.05), 2600, 0.2), t, 0.24); P(E.choir(tuple(c + 12 for c in ch), r4(min(16, left) * dt + 0.05), 1.4), t, 0.26)
        P(E.pluck(ch4[(s * 3) % 4] + 12, r4(dt * 1.6)), t, 0.1, (-0.55, 0.55)[i % 2])
        if (b % 4) * 16 + s in M.MEL4: m, L = M.MEL4[(b % 4) * 16 + s]; d = r4(min(L, left) * dt * 1.05); P(E.lead(m - 12, d), t, 0.27); P(E.lead(m, d, 7000), t, 0.1)
    for i in range(4): P(S.tom(190 - 22 * i, 0.25), bar(9) + i * dt, 0.5, (i - 1.5) * 0.4)
    cut(bar(9, 1) - 0.02, 0.02)
    hit(bar(9, 1) + 0.02, (52, 59, 64, 71), 1.4, 1.15)                                      # the thrown friend comes back

    # ---------------------------------------------------------------- 4: he lies there. He gets up
    P(E.pad((28, 29, 35), 2.3, 460), 16.2, 0.8); P(M.strings((52, 53), 1.7, 1000, 1.0), 16.5, 0.22)
    for q, m in E.VILL: P(E.brass((m, m + 12), 0.3, 1100 + 60 * q), 16.62 + q * 0.082, 0.26 + 0.012 * q)
    for t, g in ((16.62, 0.5), (17.28, 0.6)): P(E.taiko(46, 1.2), t, g)

    # ---------------------------------------------------------------- 5: he is stronger. 24 sixteenths from the palm to the slam
    d2 = (20.5417 - 18.3333) / 24
    for i in range(6): P(S.tom(120 + 14 * i, 0.25), 18.3333 + (i - 6) * d2, 0.23 + 0.034 * i, (2.5 - i) * 0.28)
    P(E.riser(0.5, 8000), 17.83, 0.36); cut(18.32, 0.015); hit(18.3333, (52, 58, 64, 65), 0.6, 0.8); riff(18.3333, 24, d2, 1.05, True, True); cut(20.53, 0.015)
    hit(20.5417, (52, 53, 58, 64), 0.8, 1.0)

    # ---------------------------------------------------------------- 6: one fist
    for t, g in ((20.98, 0.5), (21.42, 0.58), (21.80, 0.66), (22.14, 0.74)): P(E.heart(), t, g)
    P(E.pad((28, 35, 40), 1.6, 520), 21.0, 0.6); P(M.strings((52, 59, 64), 1.3, 2400, 1.1), 21.2, 0.4); P(E.riser(0.95, 9000), 21.5, 0.42)
    for i, (m, t) in enumerate(((64, 21.67), (67, 21.86), (71, 22.05), (74, 22.22), (75, 22.36))): P(M.strings((m, m + 12), 0.26, 3200, 0.02), t, 0.2 + 0.03 * i)
    cut(22.45, 0.05)
    hit(22.5417, (52, 59, 64, 67, 71), 2.2, 1.35); P(E.brass((28, 40, 47), 1.6, 1500), 22.5417, 0.5); gt(22.5417, 40, 1.6, 0.16)
    for t, m, g in ((23.35, 76, 0.24), (23.62, 74, 0.2), (23.71, 71, 0.22), (23.98, 74, 0.2), (24.16, 76, 0.26)): P(E.piano(m, 1.6), t, g); P(E.piano(m - 12, 1.6), t, g * 0.6)
    P(M.strings((40, 47, 52, 59), 2.0, 1500, 0.8), 23.1, 0.34); P(E.pad((28, 35), 2.0, 420), 23.1, 0.6)
    return B


def place(B):                                                                                # wind between the pillars, quiet
    x = F.wind(SEC, 170, 760, 3, 1.0, 0.1); B.put(x, 0, 0.075, -0.3); B.put(F.wind(SEC, 210, 900, 8, 1.0, 0.1), 0, 0.075, 0.3)
    B.put(F.flameloop(0.96), 21.67, 0.42, -0.2)                                             # the blue fire on his fist, until it lands


if __name__ == '__main__':
    F.run(music, place)
