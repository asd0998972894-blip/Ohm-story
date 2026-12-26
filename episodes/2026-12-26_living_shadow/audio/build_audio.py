"""The shadow that moved by itself: narration track, music and SFX (all self-made with numpy), then the OHM mix.

    python3 episodes/2026-12-26_living_shadow/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (ohm_vo_prep.py, then tighten.py) + engine/episodes/living_shadow/vo_cues.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
Times are seconds on the final timeline and mirror main.js. The shadow has its own little tune: A C E D# E (sneaky, plucked).
"""
import importlib.util, json, subprocess, sys
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent; ROOT = AUD.parents[2]; OLD = ROOT / 'episodes/2026-12-24_gravity_gone/audio'
sys.path.insert(0, str(OLD))
spec = importlib.util.spec_from_file_location('gg_audio', OLD / 'build_audio.py'); G = importlib.util.module_from_spec(spec); spec.loader.exec_module(G)
X, Y, S, SR, env, db, grid = G.X, G.Y, G.S, G.SR, G.env, G.db, G.grid
TOTAL = 38.0; N = int(round(TOTAL * SR)); G.TOTAL, G.N, G.AUD = TOTAL, N, AUD          # the Bus and the voice limiter of the last episode, at this length
RUN, FADE, CHASE, JUMP, LAND, KID, GIVE, GONE, HUSH, CATCH, LAMP, BACK, LOOK, TAILS, END = 2.95, 4.6, 6.55, 10.35, 11.72, 15.46, 22.9, 24.45, 25.75, 28.02, 29.46, 29.9, 31.2, 32.35, 33.41


def cues():
    js = ROOT / 'engine/episodes/living_shadow/vo_cues.js'
    return json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))


def cap(x, a, b):
    return np.where(np.abs(x) > a, np.sign(x) * (a + b * np.tanh((np.abs(x) - a) / b)), x).astype(np.float32)


def music():
    m = G.Bus(); A = m.add; q = 0.24                                                    # q = one eighth note
    def sneak(t0, t1, g=1.0, lead=Y.reed):
        bass = (45, 52, 45, 51, 45, 52, 44, 40)
        for i, t in grid(t0, t1, q * 2):
            A(Y.pizz(bass[i % 8], 0.45, 0.9), t, 0.9 * g, -0.1, 0.15)
            if t + q < t1: [A(Y.pizz(n, 0.25, 0.6), t + q, 0.32 * g, p, 0.2) for n, p in ((60, -0.4), (64, 0.4))]; A(Y.shaker(), t + q, 0.25 * g, 0.3)
        for k, n, d in ((0, 69, 1), (1, 72, 1), (2, 76, 1.6), (4, 75, 1), (5, 76, 1.8), (8, 74, 1), (9, 72, 1), (10, 71, 1), (11, 68, 1), (12, 69, 2.6), (15, 71, 1), (16, 72, 1), (17, 76, 1.6)):
            if t0 + k * q < t1 - 0.1: A(lead(n, d * q), t0 + k * q, 0.55 * g, 0.15, 0.25); A(Y.xylo(n + 12), t0 + k * q, 0.22 * g, -0.25, 0.25)
    # 1 the shadow waves, and off it goes
    sneak(0.0, 2.88)
    for i, t in grid(RUN, 4.35, 0.12): A(Y.pizz((57, 60, 64, 63, 64, 69, 68, 69, 72, 76, 75, 76)[i % 12], 0.22, 0.85), t, 0.65, 0.4 * np.sin(i), 0.15); (i % 2 == 0) and A(X.tuba(33 + (i % 4) * 3, 0.14), t, 0.5)
    # 2 he turns see-through: the floor goes away under the tune
    A(Y.strings([45, 52, 60, 63], 2.3, 1500, 0.25, 0.25, trem=7), 4.35, 0.8, rv=0.4); A(Y.glass([76, 83, 87], 2.3, 0.4, 0.4, 0.4), 4.35, 0.8, rv=0.5)
    for i, n in enumerate((88, 87, 84, 81, 80, 76, 75)): A(Y.box(n, 1.2, 0.6), 4.5 + 0.27 * i, 0.5, 0.5 * np.sin(i), 0.5)
    # 3 chase the sun
    r8 = (45, 45, 57, 45, 45, 56, 45, 57); roots = (0, 0, -4, -4, 3, 3, -5, -5, 0, 0)
    for i, t in grid(CHASE, LAND - 0.02, q / 2 * 1.0):
        r = roots[(i // 8) % 10]; A(Y.spicc(r8[i % 8] + r, 0.13, 0.9 if i % 4 == 0 else 0.65), t, 0.62, -0.25, 0.12); (i % 2 == 0) and A(Y.shaker(), t, 0.3, 0.4)
        if i % 8 in (0, 3, 6): A(Y.taiko(64 if i % 8 else 52, 0.6), t, 0.6, 0, 0.15)
        if i % 8 == 4: A(S.snare(), t, 0.22, 0.1, 0.2)
        if i % 8 == 0: A(Y.strings([57 + r, 64 + r, 69 + r], 1.0, 2600, 0.04, 0.12), t, 0.5, rv=0.3)
    for k, n, d in ((0, 69, 2), (2, 72, 2), (4, 76, 3), (7, 75, 1), (8, 76, 3), (12, 79, 3), (15, 76, 1), (16, 81, 4)):
        if CHASE + k * q < LAND: A(Y.horns([n - 12], min(d * q, LAND - CHASE - k * q), 2200), CHASE + k * q, 0.55, 0.1, 0.3)
    A(Y.rise(LAND - JUMP, 220, 4200), JUMP, 0.5, rv=0.2)
    # 4 belly landing: everything stops, then the odd balloon
    A(X.tuba(40, 0.3), 12.0, 0.9); A(X.tuba(33, 0.45), 12.3, 0.9)
    A(Y.drone(45, 3.0, 0.6, 0.3), 12.5, 0.6); A(Y.glass([71, 76, 80], 2.9, 0.6, 0.3, 0.4), 12.5, 0.8, rv=0.5)
    for i, n in enumerate((69, 72, 76, 75, 76, 75)): A(X.harp(n, 1.4), 12.7 + 0.42 * i, 0.55, 0.4 * np.sin(i * 1.3), 0.45)
    # 5 somebody is there; it wanted to help
    A(Y.strings([53, 60, 64, 69], 1.9, 1900, 0.15, 0.5), KID, 0.6, rv=0.4); A(Y.choir([72, 76], 1.9, 'o', 0.2, 0.5), KID, 0.45, rv=0.5); [A(X.harp(n, 1.4), KID + 0.07 * i, 0.5, 0.1 * i - 0.3, 0.4) for i, n in enumerate((65, 69, 72, 76, 81))]
    for t, ch, d in ((17.2, [50, 57, 62, 65], 1.9), (19.0, [53, 60, 64, 69], 1.25), (20.15, [55, 62, 67, 71], 1.3)): A(Y.strings(ch, d, 1700, 0.25, 0.35), t, 0.6, rv=0.4); A(Y.pizz(ch[0] - 12, 0.6, 0.8), t, 0.5)
    for i, n in enumerate((69, 65, 62, 64, 65, 69, 72, 71, 69, 72, 74, 79)): A(Y.piano(n, 1.5, 0.5), 17.2 + 0.34 * i, 0.55, 0.1, 0.35)
    # 6 he gives it away (the same tune, slow, in major)
    for t, ch, d in ((21.35, [48, 55, 64], 1.3), (22.55, [45, 52, 60], 1.3), (23.75, [41, 53, 57], 2.0)): A(Y.strings(ch, d, 1500, 0.3, 0.4), t, 0.6, rv=0.45); A(Y.piano(ch[0], 2.0, 0.55), t, 0.5)
    for t, n in ((21.35, 76), (21.75, 79), (22.15, 84), (22.75, 83), (23.05, 84), (23.75, 81), (24.15, 79), (24.55, 77), (25.05, 76)): A(Y.piano(n, 1.6 if t < 24.5 else 0.75, 0.6), t, 0.75, 0.1, 0.4)
    # ... silence ... then two notes feel around in the dark
    for t, n in ((27.2, 76), (27.6, 79), (CATCH, 84), (28.45, 83), (28.9, 84)): A(Y.piano(n, 1.5, 0.5), t, 0.7, 0, 0.45)
    A(Y.strings([53, 60, 65, 69], 1.55, 1700, 1.2, 0.08), CATCH, 0.7, rv=0.3); A(Y.rise(1.35, 300, 5200), LAMP - 1.35, 0.35, rv=0.2)
    # 7 light, and he is back
    A(Y.strings([48, 55, 64, 72, 76], 1.6, 3600, 0.03, 0.12), LAMP, 0.95, rv=0.35); A(Y.choir([76, 79, 84], 1.6, 'a', 0.04, 0.12), LAMP, 0.6, rv=0.4); A(Y.horns([60, 67], 1.5, 2400), LAMP, 0.4, rv=0.3); A(Y.taiko(50, 1.0), LAMP, 0.7, rv=0.3); A(Y.crash(1.6), LAMP, 0.25, rv=0.3)
    for i, n in enumerate((72, 76, 79, 84, 88, 91, 96, 91, 96)): A(X.harp(n, 1.0), LAMP + 0.14 * i, 0.55, 0.5 * np.sin(i), 0.35)
    # 8 wait a moment ...
    A(X.tuba(41, 0.25), LOOK, 0.9); A(X.tuba(40, 0.35), LOOK + 0.3, 0.9)
    for i, n in enumerate((69, 72, 76)): A(Y.pizz(n - 12, 0.3, 0.9), 31.76 + 0.18 * i, 0.8, 0, 0.15)
    A(Y.pizz(75, 0.4, 1.0), TAILS, 0.7); A(X.tuba(39, 0.5), TAILS, 1.0); A(Y.xylo(87), TAILS, 0.45); A(Y.strings([51, 57, 63], 0.9, 2300, 0.02, 0.2, trem=11), TAILS, 0.5, rv=0.2)
    # 9 and it starts to wave again (ends on the note before the first one, so the loop closes)
    sneak(END, 37.95, 1.0); A(Y.pizz(40, 0.3, 0.9), 37.77, 0.8)
    x = m.out(2.2, 5200); t = np.arange(N) / SR
    x[:, (t > HUSH) & (t < 27.15)] *= np.exp(-(t[(t > HUSH) & (t < 27.15)] - HUSH) / 0.22).astype(np.float32); x[:, (t > LAND) & (t < 11.95)] *= np.exp(-(t[(t > LAND) & (t < 11.95)] - LAND) / 0.03).astype(np.float32)
    # same loudness plan for every part: (from, to, RMS in dB)
    pts = []
    for a, b, want in ((0, 2.88, -19), (2.95, 4.35, -19), (4.4, 6.5, -21), (6.6, 11.65, -18), (12.0, 15.4, -22), (15.5, 21.3, -21), (21.4, 25.0, -21), (25.1, 25.7, -23), (27.2, 29.4, -23), (29.5, 31.0, -17), (31.2, 33.35, -20), (33.45, 35.9, -20), (36.1, 38, -17)):
        r = np.sqrt(np.mean(x[:, int(a * SR):int(b * SR)] ** 2)) + 1e-9; pts += [(a + 0.02, db(want) / r), (b - 0.02, db(want) / r)]
    x *= np.exp(np.interp(t, [p[0] for p in pts], [np.log(p[1]) for p in pts])).astype(np.float32)
    k = t < 1.5; x[:, k] *= (1 / np.maximum(t[k] / 1.5, 0.30)).astype(np.float32)        # ohm_mix.py fades the first 1.5 s in: the tune must be there at once
    return cap(x, 0.7, 0.28)


def sfx(C, vo):
    b = G.Bus(); P = lambda x, t, g, pan=0.0, rv=0.12: b.add(x, t, db(g), pan, rv); st = [Y.step(h) for h in (0.7, 1.0, 0.85)]
    W = Y.wind(14)
    def bed(x, t0, t1, g, fi=0.4, fo=0.4):
        n = int((t1 - t0) * SR); P(np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * env(n, fi, fo), t0, g, rv=0.1)
    bed(W, 0, 4.35, -28, 0.05, 0.1); bed(W, 6.55, LAND, -21, 0.1, 0.1); bed(W, 12.2, 21.3, -31); bed(W, 24.6, 28.3, -21, 0.9, 0.8)
    for t, p, k in ((0.35, 0.6, 1), (12.9, -0.5, 3), (16.4, 0.6, 5)): P(X.bird(k, 2), t, -25, p, 0.4)
    # the shadow waves (soft cloth swishes), then a cartoon take-off
    for i, t in grid(0.15, 2.7, 0.52): P(X.swish(0.2, 700, 1700 + 300 * (i % 2)), t, -18, 0.4)
    P(S.pop(420, 900), 0.05, -9, 0.4); P(X.slide_up(300, 1200, 0.3), RUN - 0.02, -13, 0.3); P(X.whip(0.3), 3.12, -11, 0.4)
    for i, t in grid(3.2, 4.4, 0.105): P(st[i % 3], t, -11 - 4 * (t - 3.2), 0.2 + 0.5 * (t - 3.2), 0.2)
    P(X.bloop(300, 700, 0.14), 4.12, -14, -0.2)
    # fading
    P(Y.sparkle(1.9, 2200, 60, 3), FADE, -12, 0, 0.5); P(X.slide_down(900, 260, 1.4), 4.9, -22, 0, 0.4); P(Y.suck(1.1, False), 5.3, -17, 0, 0.3); P(X.heart(1.0), 5.5, -7); P(X.heart(1.0), 6.05, -6)
    # running after it
    for i, t in grid(CHASE + 0.08, JUMP, 0.19): P(st[i % 3], t, -9, -0.1 if i % 2 else 0.1, 0.12)
    P(X.whip(0.35, 500, 2600), JUMP, -8, 0, 0.2); P(X.flutter(1.1, 19), JUMP + 0.15, -17); P(X.slide_down(1300, 330, LAND - JUMP - 0.1), JUMP + 0.1, -18, 0, 0.2)
    P(S.thud(), LAND, -2, 0, 0.2); P(S.splat(), LAND, -9); P(S.boing(0.5), LAND + 0.04, -14, 0.1); P(X.rustle(0.6), LAND + 0.1, -15)
    P(X.creak(0.5, 420, 4), 12.75, -23, 0.3, 0.3); P(X.creak(0.45, 500, 6), 13.9, -25, 0.3, 0.3)
    # a child appears; the shadow points
    P(Y.sparkle(1.3, 2600, 60, 5), KID - 0.05, -9, 0, 0.5); P(S.magic_sweep(0.9), KID - 0.3, -15, 0, 0.4); P(S.ding(), KID, -14, 0, 0.5)
    P(S.pop(500, 1000), 17.3, -17, 0.2); P(X.swish(0.3, 500, 1400), 19.4, -17, -0.2); P(X.swish(0.3, 500, 1400), 20.1, -18, 0.2)
    # the gift
    P(X.whip(0.45, 400, 1800), GIVE - 0.15, -12, 0.2, 0.3); P(Y.sparkle(1.2, 2000, 50, 7), GIVE + 0.3, -13, 0.3, 0.5); P(S.ding(), GIVE + 0.45, -16, 0.3, 0.5)
    P(Y.sparkle(1.7, 1700, 90, 8), GONE, -9, -0.3, 0.6); P(Y.suck(1.0, True), GONE + 0.05, -17, -0.3, 0.4); P(X.heart(1.1, 0.8), 26.05, -21); P(X.heart(0.9, 0.8), 26.75, -23)
    # the hand, the lamp
    P(X.bloop(420, 900, 0.18), CATCH, -11, -0.1, 0.4); P(Y.sparkle(1.0, 2600, 40, 9), CATCH, -13, -0.1, 0.5); P(X.heart(1.0), 28.45, -7); P(X.heart(1.0), 29.0, -5)
    P(Y.buzz(0.3, 4), LAMP - 0.2, -14, -0.2); P(Y.clunk(1.3), LAMP - 0.03, -6, -0.2, 0.3); P(S.magic_sweep(1.0), LAMP + 0.1, -11, 0, 0.4); P(Y.sparkle(1.4, 2100, 90, 10), BACK - 0.1, -8, -0.2, 0.5); P(S.pop(400, 1000, 0.12), BACK + 0.35, -9)
    # his shadow has pigtails
    P(S.pop(700, 350, 0.1), LOOK, -12); P(Y.tick(True), 31.45, -15); P(S.boing(0.55), TAILS, -8, 0.1, 0.2); P(S.pop(500, 1300, 0.1), TAILS, -9); P(S.pop(600, 1500, 0.1), TAILS + 0.13, -11, 0.3)
    for i, t in grid(33.6, 37.8, 0.52): (35.6 < t < 36.7) or P(X.swish(0.2, 700, 1700 + 300 * (i % 2)), t, -19, 0.2)
    P(X.whip(0.22, 600, 1500), 35.7, -16, -0.3); P(S.pop(700, 350, 0.1), 36.0, -11, 0.1); P(X.swish(0.2, 1200, 600), 36.8, -18, -0.3); P(S.pop(420, 980), 37.25, -13)
    y = b.out(2.0, 5600); t = np.arange(N) / SR; g = np.zeros(N, np.float32); sv, sy = G.speech(vo), G.speech(y.mean(0))
    # give way to the voice, 0.25 s at a time, until it stands 13 dB above the effects; the biggest hits may pass
    pts = []
    for a in np.arange(0, TOTAL - 0.25, 0.25):
        i, j = int(a * SR), int((a + 0.25) * SR); v, e = (10 * np.log10(np.mean(s[i:j] ** 2) + 1e-9) for s in (sv, sy)); pts.append(0 if v < -45 else -np.clip(13 - (v - e), 0, 14))
    g = np.interp(t, np.arange(len(pts)) * 0.25 + 0.125, pts).astype(np.float32); big = np.zeros(N, np.float32)
    for h, d in ((RUN, 0.2), (LAND, 0.4), (KID, 0.15), (CATCH, 0.2), (LAMP, 0.35), (TAILS, 0.25)): big = np.maximum(big, np.clip(np.minimum((t - h + 0.05) / 0.03, (h + d - t) / 0.3), 0, 1))
    return cap(y * db(g * (1 - 0.7 * big)), 0.75, 0.23)


if __name__ == '__main__':
    C = cues(); vo = G.narration(C); S.write(AUD / 'narration.wav', vo); mu, fx = music(), sfx(C, vo)
    S.write(AUD / 'music.wav', mu.T); S.write(AUD / 'sfx_bed.wav', fx.T); print(f'peaks: voice {np.abs(vo).max():.2f} music {np.abs(mu).max():.2f} sfx {np.abs(fx).max():.2f}')
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made, see build_audio.py)\n0,{TOTAL + 2},{AUD / "music.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db (self-made, see build_audio.py)\n0,{AUD / "sfx_bed.wav"},-5\n')
    if '--no-mix' not in sys.argv:
        subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tail', '0', '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)
