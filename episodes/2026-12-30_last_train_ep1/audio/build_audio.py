"""The last train, part 1: narration track, music and SFX for the whole episode (all self-made, see lt_audio.py), then the OHM mix.

    python3 episodes/2026-12-30_last_train_ep1/audio/build_audio.py [--no-mix]

Inputs : audio/vo_proc/<id>.wav (channel voice, after ohm_vo_prep.py and tighten.py) + engine/episodes/last_train_ep1/{vo_cues,times}.js
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav. Times are seconds from the start of each scene.
"""
import sys
from pathlib import Path
AUD = Path(__file__).resolve().parent; sys.path.insert(0, str(AUD))
from lt_audio import *  # noqa: E402,F403
SC, CUES, TOTAL, K1, K2, K3, K4, K5, K6, K7, K8, K9 = load('last_train_ep1', 9); setup(SC, TOTAL, AUD)


def music():
    m = Band(); A = m.add; RUN = [(45, 3), (45, 3), (41, 4), (40, 4)]
    # 1. the train that may never stop
    m.at('s1'); w = K1; m.hit(0, AM, 0.85, 1.0); m.rail(0, w['kick'] - 0.05, RUN, 0.85, True, 3000); m.pad(AM + [69], 0.1, w['kick'], 0.5, 2100, 0.3, 0.05, 8); m.tune(0.2, 0.32, low, 0.55); m.rise(w['kick'], 0.8); m.hit(w['kick'], ODD, 1.0, 1.0); m.braam(w['kick'], 0.8); m.pad(ODD, w['kick'], w['len'] + 0.1, 0.5, 1500, 0.02, 0.4, 9)
    # 2. the fog, the light, "lend me this"
    m.at('s2'); w = K2; A(Y.drone(33, 6.0, 0.6, 0.6), 0, 0.6); m.tune(0.2, 0.42, low, 0.5, FOG); m.pad(ODD, 0, w['chestA'], 0.42, 1000, 0.5); m.pad(DM, w['chestA'], w['ohm'], 0.46, 1500, 0.3); m.harp([69, 72, 76, 81, 84], w['light'] - 0.1, 0.07, 0.42); m.pad(FM + [65], w['ohm'], w['hold'], 0.50, 1900, 0.2); m.choir([65, 69, 72], w['ohm'], w['hold'], 0.38)
    m.pad(AM, w['hold'], w['hands'], 0.42, 1300, 0.4); m.pad(FM, w['hands'], w['flow'], 0.42, 1300, 0.3); m.box(w['hold'] + 0.1, 0.46, 0.85); m.pad(GM, w['flow'], w['palm'], 0.42, 1500, 0.2, 0.2); m.pad(ODD, w['palm'], w['kick'], 0.55, 2200, 0.4, 0.02, 12); m.rise(w['kick'], 0.8, 0.42); m.hit(w['kick'], ODD, 1.0, 1.3); m.braam(w['kick'], 0.95); m.pad(ODD, w['kick'], w['len'] + 0.2, 0.5, 1300, 0.02, 0.4, 7)
    # 3. swallowed, and awake
    m.at('s3'); w = K3; A(Y.drone(28, w['bed'], 0.2, 0.05), 0, 0.85); m.choir([57, 58, 63], 0.2, w['flash'], 0.45, 0.8); m.pad(ODD, 0, w['bed'], 0.40, 800, 0.5, 0.05); A(Y.glass([88, 93], 1.4, 0.02, 0.8, 0.5), w['flash'], 0.62, rv=0.6); m.rise(w['bed'], 0.9, 0.42); m.hit(w['bed'], AM, 0.75, 0.5); m.hearts(w['bed'] + 0.25, w['cal'], 0.62, 0.55)
    m.pad(FM, w['bed'] + 0.3, w['all'], 0.42, 1400, 0.3); m.pad(CM, w['all'], w['cal'], 0.42, 1500, 0.3); m.box(w['wake'] + 0.2, 0.30, 0.62); m.clock(w['cal'], w['seven'], 0.5, 0.5); m.pad(DM, w['cal'], w['seven'], 0.44, 1100, 0.3); m.pad(EM, w['seven'] - 0.4, w['die'], 0.50, 1700, 0.3, 0.05, 8); m.rise(w['die'], 0.8); m.hit(w['die'], AM, 0.95, 1.4); m.notes([(76, w['die'] + 0.45), (72, w['die'] + 0.8), (69, w['die'] + 1.15)], 0.6)
    # 4. the palm that swallows light
    m.at('s4'); w = K4; m.pad(AM, 0, w['lamp'], 0.42, 1100, 0.3); m.pizz(0.1, w['lamp'], [57, 64, 60, 64, 57, 65, 60, 65]); m.pad(ODD, w['lamp'], w['off'], 0.42, 1700, 0.4, 0.05, 6); A(Y.glass([76, 81, 88], 2.4, 0.5, 0.7, 0.5), w['lamp'] + 0.4, 0.5, rv=0.55); m.rise(w['off'], 0.9, 0.3); m.hit(w['off'], AM, 0.6, 0.6)
    m.rail(w['roof'], w['back'], [(45, 3), (41, 4)], 0.95, True, 3200); m.pad(AM + [69, 72], w['roof'], w['back'], 0.55, 2700, 0.1, 0.1, 10); m.tune(w['roof'] + 0.05, 0.28, horns, 0.62); m.pad(ODD, w['back'], w['len'] + 0.1, 0.48, 1100, 0.2, 0.3); m.tune(w['back'] + 0.2, 0.44, low, 0.48, FOG); m.hearts(w['creep'], w['len'], 0.85)
    # 5. nobody believes him
    m.at('s5'); w = K5; m.pizz(0, w['laugh'], [57, 60, 64, 60, 53, 57, 60, 57], RAIL * 2, 0.62); m.pad(AM, 0, 2.0, 0.36, 1200); m.pad(FM, 1.9, w['laugh'], 0.36, 1200); [A(Y.horns([n], 0.18, 1500, 0.01, 0.08), w['laugh'] + 0.05 + 0.2 * i, 0.5, 0.1, 0.25) for i, n in enumerate((57, 60, 57, 53, 52))]; m.pad(BD, w['laugh'], w['last'], 0.40, 1000, 0.3); m.pad(EM, w['last'], w['out'], 0.46, 1300, 0.2, 0.2, 6); m.braam(w['last'] + 0.1, 0.45, 33, 1.5)
    m.pad(CM, w['out'], w['ask'], 0.42, 1500, 0.3); m.box(w['out'] + 0.1, 0.34, 0.85); m.pad(AM, w['ask'], w['birth'], 0.42, 1200, 0.3); m.pad(FM, w['birth'], w['len'] + 0.2, 0.46, 1100, 0.3, 0.4); m.tune(w['birth'] - 0.1, 0.30, piano, 0.75, LAMP[:7])
    # 6. the false light
    m.at('s6'); w = K6; m.pizz(0, w['mould'], [57, None, 60, 64, 57, 65, None, 64, 56, None, 59, 64, 57, 60, 64, 69], RAIL * 2, 0.75); m.rail(w['dumb'], w['mould'], [(45, 3), (41, 4), (40, 4)], 0.42); m.pad(AM, 0, w['dumb'], 0.32, 1100); m.pad(DM, w['dumb'], w['drain'], 0.34, 1200); m.pad(EM, w['drain'], w['mould'], 0.38, 1400, 0.3); m.harp([64, 69, 72, 76, 81, 84, 88], w['mould'] + 0.1, 0.11, 0.5); m.pad(FM + [65], w['mould'], w['done'], 0.5, 2000, 0.4, 0.1, 6); m.hit(w['done'], AM, 0.6, 0.7)
    m.pad(AM, w['night'], w['why'], 0.42, 900, 0.3); m.pad(BD, w['why'], w['scratch'], 0.42, 1000, 0.3); m.pad(ODD, w['scratch'], w['len'] + 0.1, 0.46, 1300, 0.4, 0.3, 5); m.box(w['night'] + 0.2, 0.50, 0.7); m.clock(w['count'] - 0.6, w['len'], 0.5, 0.42); A(Y.drone(33, w['len'] - w['night'], 0.5, 0.3), w['night'], 0.55)
    # 7. the seventh night
    m.at('s7'); w = K7; m.clock(0, w['boom'] - 0.1, 0.64, 0.36); m.pad(AM, 0, w['hold'], 0.44, 1200, 0.2); m.pad(FM, w['hold'], w['say'], 0.42, 1300, 0.3); m.box(w['hold'] - 0.2, 0.38, 0.85); m.pad(ODD, w['say'], w['boom'], 0.55, 2300, 0.5, 0.02, 13); m.rise(w['boom'], 0.9, 0.45); m.hit(w['boom'], ODD, 1.05, 1.0); m.braam(w['boom'], 0.95)
    m.rail(w['dodge'] - 0.6, w['slip'], [(45, 3), (46, 3)], 1.05, True, 3300); m.pad(AM + [69, 72], w['dodge'] - 0.6, w['slip'], 0.55, 2700, 0.1, 0.05, 13); m.hit(w['kick'], AM, 0.7, 0.4); m.hit(w['slip'], ODD, 0.85, 0.7); m.pad(ODD, w['slip'], w['catch'], 0.52, 1700, 0.05, 0.1, 9); m.rise(w['catch'], 0.9, 0.4); m.hit(w['catch'], AM, 1.0, 1.3)
    # 8. she smiles
    m.at('s8'); w = K8; A(Y.drone(33, w['len'], 0.4, 0.4), 0, 0.6); m.tune(0.1, 0.33, low, 0.45, FOG); m.pad(ODD, 0, w['but'], 0.42, 1000, 0.3); m.hearts(0.3, w['smile'], 0.9); m.pad(AM, w['but'], w['smile'], 0.40, 1200, 0.3); m.pad(FM, w['smile'], w['now'] - 0.2, 0.42, 1500, 0.4, 0.3); m.box(w['smile'] - 0.1, 0.40, 0.9, LAMP[:6]); m.pad(ODD + [69], w['now'], w['len'] + 0.1, 0.50, 1900, 0.5, 0.2, 7); m.choir([57, 63, 69], w['now'], w['len'], 0.42, 0.5); m.hit(w['right'] + 0.55, ODD, 0.6, 0.9)
    # 9. forty-seven
    m.at('s9'); w = K9; m.pad(ODD, 0, w['n47'], 0.50, 1600, 0.2, 0.05, 9); m.rise(w['n47'], 1.2, 0.36); m.hit(w['n47'], AM, 0.95, 1.2); m.choir([57, 60, 64, 69], w['n47'], w['last'] + 0.6, 0.5, 0.05); m.pad(FM, w['last'], w['text'], 0.42, 1200, 0.2); m.pad(CM, w['text'], w['help'], 0.42, 1500, 0.4, 0.05); m.box(w['last'] + 0.1, 0.33, 0.85); A(Y.glass([81, 88], 1.5, 0.02, 0.8, 0.5), w['help'], 0.5, rv=0.6)
    m.hit(w['help'], FM, 0.8, 1.3); m.rail(w['wide'], w['next'] + 1.6, RUN, 0.95, True, 3200); m.pad(AM + [69, 72], w['wide'], w['next'], 0.55, 2500, 0.2, 0.2, 9); m.tune(w['wide'] + 0.1, 0.32, horns, 0.62); m.braam(w['next'], 0.7); m.pad(ODD, w['next'], w['len'] - 1.2, 0.55, 2200, 0.2, 0.05, 11); m.rise(w['len'] - 1.15, 1.1, 0.4); m.hit(w['len'] - 1.15, AM, 1.0, 1.1); m.notes([(81, w['len'] - 0.8)], 0.4, 0.8)
    return m.out()


def sfx():
    P = Foley(); G = growl(6.0)
    P.at('s1'); w = K1; P.rails(0, w['len'], -11, 0.02, 0.02); P(whistle(1.5), 0.1, -13, 0.4, 0.5); P(S.whoosh(0.4, 300, 2600), w['kick'] - 0.22, -8); P(S.impact(1.3, 0.9), w['kick'], -3, 0, 0.3); P(S.thud(0.4), w['kick'], -3); P(S.whoosh(0.9, 2600, 300), w['kick'] + 0.12, -9, 0, 0.35)
    P.at('s2'); w = K2; P.rails(0, w['len'], -17, 0.02, 0.02, 3); P.bed(G, 0, w['chestA'], -9, 0.3, 0.6); P(glow(1.5, 520), w['light'] - 0.3, -18, 0, 0.5); P(glow(1.4, 660, 2), w['ohm'], -17, 0, 0.5); P(X.rustle(0.3, 3), w['hands'] - 0.2, -14); P(glow(1.3, 740, 3), w['flow'] - 0.1, -14, 0.1, 0.5); P(S.shimmer(1.1, 1600, 24, 2), w['flow'], -19, 0, 0.4); P.hearts((w['palm'] + 0.1, w['palm'] + 0.55), -6)
    P(S.whoosh(0.4, 300, 2600), w['kick'] - 0.22, -7); P(S.impact(1.6, 1.0), w['kick'], -1, 0, 0.35); P(S.thud(0.4), w['kick'], -1); P(S.whoosh(1.2, 2600, 180), w['kick'] + 0.15, -7, 0, 0.35); P(growl(1.5, 4, 38), w['kick'] + 0.3, -7, 0, 0.3)
    P.at('s3'); w = K3; P(Y.suck(0.8, True), 0.0, -8, 0, 0.35); P.bed(G, 0, w['bed'], -10, 0.2, 0.05); P.hearts((w['void'], w['void'] + 1.1), -5); P(glow(1.0, 1320, 5), w['flash'] - 0.15, -10, 0, 0.6); P(S.shimmer(1.0, 2400, 26, 7), w['flash'], -16, 0, 0.5); P(S.whoosh(0.7, 200, 3800), w['bed'] - 0.55, -7, 0, 0.3); P(X.gulp(), w['bed'] + 0.05, -10); P(X.rustle(0.35, 5), w['bed'] + 0.05, -8); P.rails(w['bed'], w['len'], -19, 0.4, 0.02, 5, inside=True); P(X.rustle(0.25, 6), w['cal'] - 0.1, -14); P(S.impact(1.0, 0.7), w['die'], -9, 0, 0.35)
    P.at('s4'); w = K4; P.rails(0, w['len'], -19, 0.02, 0.02, 7, inside=True); P(glow(1.9, 440, 4, 3.0), w['flow'] - 0.4, -11, 0, 0.4); P(Y.suck(0.7, True), w['off'] - 0.65, -12, 0, 0.3); P(S.pop(700, 160, 0.12), w['off'], -9, 0, 0.3); P(S.whoosh(0.8, 250, 2200), w['roof'], -8, 0, 0.3); [P(glow(0.6, 520 + 90 * i, 9 + i, 2.0), w['roof'] + 0.45 + 0.32 * i, -14, 0.5 * (-1) ** i, 0.4) for i in range(6)]; P.rails(w['roof'], w['back'], -15, 0.05, 0.1, 8); P(growl(2.8, 6, 52), w['creep'] - 0.4, -13, 0, 0.3); P(X.cracks(0.7, 5), w['creep'] + 0.6, -20)
    P.at('s5'); w = K5; P.rails(0, w['len'], -19, 0.02, 0.02, 9, inside=True); P(X.creak(0.7, 90, 3), 0.15, -14, 0.2, 0.3); P.steps((0.35, 0.8, 1.2), -13); P(S.thud(0.4), w['laugh'] - 0.05, -9, 0.2, 0.25); P(S.thud(0.4), w['laugh'] + 0.35, -12, 0.2, 0.25); P(Y.clunk(0.9, 0.5), w['move'] + 0.4, -11, 0, 0.3); P(X.creak(0.8, 70, 7), w['out'] - 0.3, -12, -0.2, 0.35); P.steps(np.arange(w['out'], w['smile'], 0.42), -13)
    P.at('s6'); w = K6; P.rails(0, w['len'], -18, 0.02, 0.02, 11); [P(S.pop(520 + 60 * i, 200, 0.10), w['drain'] - 0.05 + 0.29 * i, -14, 0.4 * (-1) ** i, 0.3) for i in range(6)]; P(glow(1.3, 480, 7, 2.0), w['mould'] - 0.1, -12, 0, 0.4); P(S.shimmer(1.2, 1500, 30, 5), w['mould'] + 0.2, -16, 0, 0.45); P(S.bell(1760, 1.2), w['done'], -15, 0, 0.5); P.steps((w['night'] + 0.35, w['night'] + 0.95, w['night'] + 1.5), -15, 0.2, 0.35)
    for a, z in ((9.7, 10.4), (10.9, 11.5), (12.4, 12.95), (13.35, 13.8), (14.5, 15.0)): P(scratch(z - a, int(a * 10)), a, -7, 0.15, 0.3)
    P.at('s7'); w = K7; P.rails(0, w['len'], -16, 0.02, 0.02, 13); P(X.rustle(0.3, 4), w['hold'] - 0.2, -14); P(glow(1.6, 700, 8), w['say'] - 1.3, -15, 0, 0.45); P(Y.suck(0.5, True), w['boom'] - 0.5, -9, 0, 0.3); P(boom(2.4, 3), w['boom'], 1, 0, 0.35); P(S.impact(1.8, 1.1), w['boom'], -3, 0, 0.4); P(S.whoosh(0.4, 400, 3200), w['kick'] - 0.2, -5, 0.2, 0.2); P(X.swish(0.3), w['dodge'] + 0.1, -8); P(X.swish(0.35, 900, 300), w['slip'], -8); P(S.whoosh(0.9, 2200, 220), w['slip'] + 0.15, -7, 0, 0.35); P(S.whoosh(0.35, 400, 2600), w['catch'] - 0.3, -8); P(S.thud(0.45), w['catch'], -2, 0, 0.3); P(X.rustle(0.3, 9), w['catch'] + 0.03, -9)
    P.at('s8'); w = K8; P.rails(0, w['len'], -18, 0.02, 0.02, 15); P.bed(G, 0, w['but'], -8, 0.1, 1.5); P.bed(G, w['but'], w['len'], -17, 0.5, 0.5); P.hearts(np.arange(w['let'], w['but'], 0.95), -6); P(X.creak(0.8, 80, 5), w['let'] + 0.2, -15, 0, 0.3); P(S.bell(2093, 1.4), w['smile'] + 0.5, -21, 0.2, 0.6); P.hearts((w['now'] + 0.1, w['now'] + 0.95, w['right'] + 0.6), -6)
    P.at('s9'); w = K9; P.rails(0, w['next'] + 1.6, -17, 0.02, 0.1, 17); P(S.whoosh(0.8, 200, 1300), w['wall'] - 0.3, -12, 0, 0.3); P.hearts((0.5, 1.3), -7); P(S.impact(1.5, 0.9), w['n47'], -5, 0, 0.4); P(scratch(0.7, 77), w['last'] + 0.1, -16, 0.1, 0.4); P(S.impact(1.0, 0.7), w['help'], -9, 0, 0.4); P(whistle(1.7, 5), w['wide'] + 0.1, -10, 0.3, 0.55); P(growl(3.0, 9, 40), w['next'] - 0.4, -8, 0, 0.35); P(S.impact(2.0, 1.1), w['len'] - 1.15, -4, 0, 0.45)
    return P.out()


if __name__ == '__main__': build(AUD, TOTAL, CUES, music, sfx)
