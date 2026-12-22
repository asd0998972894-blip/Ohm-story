"""Spin Battle EP3 (แมน VS เรด): narration track, music and sound effects (all self-made), then the OHM mix.

    node engine/episodes/spin_battle_ep3/export_beats.mjs            # times of the picture -> audio/beats.json
    python3 episodes/2026-12-22_spin_battle_ep3/audio/build_audio.py

Every time comes from beats.json (the same timeline.js the shots use), so picture and sound cannot drift apart.
Music style = EP1 (formats/spin_battle/SOUND.md): 120 BPM C-G-Am-F for the wheels, 150 BPM Am-F-G-E for the fight, warm C-Am-F-G to close.
"""
import json, subprocess, sys
from functools import lru_cache
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
AUD = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT / '.claude/skills/ohm-audio-mix/scripts'), str(ROOT / 'formats/spin_battle/sound')]
import ohm_synth as S  # noqa: E402
import battle_sfx as B  # noqa: E402

D = json.loads((AUD / 'beats.json').read_text())
TOTAL, START, LEN, W = D['TOTAL'], D['START'], D['LEN'], D['WHEEL']
N = int(TOTAL * S.SR)
CUE = {c['id']: (START[k] + c['t'], c) for k, l in D['CUES'].items() for c in l}
at = lambda sc, t: START[sc] + t                                  # scene time -> clip time
c0 = lambda i: CUE[i][0]                                          # line starts
c1 = lambda i: CUE[i][0] + CUE[i][1]['d']                         # line ends
rv = lambda i: CUE[i][0] + CUE[i][1]['r']                         # key word
rv2 = lambda i: CUE[i][0] + CUE[i][1]['r2']
HIT = {(k, h['id']): START[k] + h['t'] for k, l in D['HITS'].items() for h in l}
hit = lambda sc, i: HIT[(sc, i)]
wheel = lambda t: START['s2'] + t
STOP_RED, STOP_MAN, SPIN = [wheel(x) for x in W['stopRed']], [wheel(x) for x in W['stopMan']], [wheel(x) for x in W['start']]
GOLD, MERGE, FIGHT = STOP_MAN[4], wheel(W['merge']), wheel(W['fight'])
S2, S3, S4, S5, S6 = (START[k] for k in ('s2', 's3', 's4', 's5', 's6'))

pluck, bass, pad, brass, tom = (lru_cache(None)(f) for f in (S.pluck, S.bass, S.pad, S.brass, S.tom))
KICK, HAT, CLAP, OHAT, KICK2, SNARE = S.kick(), S.hat(), S.clap(), S.hat(open_=True), S.kick(0.35, 160, 45), S.snare()
blank = lambda: np.zeros(N, dtype=np.float32)
put = S.place


# ================================================================ narration
def narration():
    out = blank()
    for i, (t, c) in CUE.items():
        put(out, S.read(AUD / 'vo_proc' / f'{i}.wav'), t)
    return out


# ================================================================ music
def grid(t0, t1, bpm, fn):
    dt = 60 / bpm / 4; i = 0
    while t0 + i * dt < t1 - 1e-6:
        fn(i, t0 + i * dt); i += 1


C_PROG = [(48, (60, 64, 67)), (43, (59, 62, 67)), (45, (60, 64, 69)), (41, (60, 65, 69))]      # C G Am F
A_PROG = [(45, (57, 60, 64)), (41, (57, 60, 65)), (43, (55, 59, 62)), (40, (56, 59, 64))]      # Am F G E


def groove(o, t0, t1, bar0=0):
    """the game-show groove of EP1, 120 BPM"""
    def step(i, t):
        s = i % 16; root, ch = C_PROG[(i // 16 + bar0) % 4]
        if s % 4 == 0: put(o, KICK, t, 0.8)
        if s % 4 == 2: put(o, HAT, t, 0.35)
        if s in (4, 12): put(o, CLAP, t, 0.45)
        if s == 14 and (i // 16) % 2: put(o, OHAT, t, 0.2)
        if s % 2 == 0: put(o, bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        put(o, pluck(ch[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    grid(t0, t1, 120, step)


def fill(o, t0, t1, g=0.5):
    n = max(3, int((t1 - t0) / 0.085))
    for j in range(n): put(o, S.snare(0.12), t0 + j * (t1 - t0) / n, g * (0.3 + 0.7 * j / n))


def action(o, t0, t1, hard=False, up=0, bar0=0, drums=True):
    """the fight music of EP1, 150 BPM"""
    def step(i, t):
        s = i % 16; root, ch = A_PROG[(i // 16 + bar0) % 4]; root += up; ch = tuple(m + up for m in ch)
        if drums:
            if s % 4 == 0: put(o, KICK2, t, 0.85)
            if hard and s == 10: put(o, KICK2, t, 0.6)
            if s in (4, 12): put(o, SNARE, t, 0.55)
            if s % 2 == 1 or hard: put(o, HAT, t, 0.25 if s % 2 else 0.15)
            if hard and s in (14, 15): put(o, tom(90 + 15 * (s - 14), 0.2), t, 0.35)
        if s % 2 == 0: put(o, bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5)
        if s == 0: put(o, brass(ch, 0.35, 2200), t, 0.28 if drums else 0.12)
        if not drums or hard: put(o, pluck(ch[(i * 5) % 3] + 12, 0.16, 2400), t, 0.14 if not drums else 0.09)
    grid(t0, t1, 150, step)


def sneak(o, t0, t1):
    """tip-toe plucks for the funny moments"""
    seq = [48, None, 55, None, 51, None, 55, None, 47, None, 54, None, 50, None, 53, 54]
    def step(i, t):
        m = seq[i % 16]
        if m is not None: put(o, pluck(m, 0.2, 1500), t, 0.5)
        if i % 4 == 2: put(o, HAT, t, 0.14)
    grid(t0, t1, 112, step)


def hearts(o, t0, t1, p0, p1, g=0.8):
    t = t0
    while t < t1: put(o, B.heart(), t, g); t += p0 + (p1 - p0) * (t - t0) / max(1e-6, t1 - t0)


def toms(o, t0, t1, bpm0=120, bpm1=240, g=0.6):
    """drums that run faster and faster"""
    t = t0
    while t < t1 - 0.03: k = (t - t0) / (t1 - t0); put(o, B.drum(72 + 34 * k, 0.4), t, g * (0.55 + 0.45 * k)); t += 60 / (bpm0 + (bpm1 - bpm0) * k) / 2


def warm(o, t0, t1):
    """closing music of EP1: soft pad and plucks, C Am F G"""
    prog = [(60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62)]; j = 0
    while t0 + j * 1.6 < t1:
        ch, tt = prog[j % 4], t0 + j * 1.6; put(o, pad(ch, 1.9, 1500), tt, 0.35)
        for q in range(8): put(o, pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.2, 0.12)
        put(o, bass(ch[0] - 24, 0.5, 500), tt, 0.25); j += 1


def music():
    """three parts at their own level (wheels / fight / goodbye), one track"""
    w, f, g = blank(), blank(), blank(); crack = rv('h1')
    # ---- the hook: a low drone while เรด grins, the beat drops when แมน breaks out
    put(w, pad((33, 40, 45), crack + 0.3, 520), 0.0, 1.0); [put(w, B.drum(58), x, 0.5) for x in (0.0, 0.5, 1.0)]; put(w, B.riser(0.55), crack - 0.55, 0.45)
    put(w, B.crash(), crack, 0.35); groove(w, crack, S2 - 0.5); fill(w, S2 - 0.5, S2)
    # ---- wheels 1-4: every round starts with the voice; bad luck stops the music
    groove(w, S2, STOP_MAN[0]); groove(w, SPIN[1], rv('r2c') - 0.12, 1); sneak(w, rv('r2c') + 0.35, SPIN[2] - 0.25); fill(w, SPIN[1] - 0.35, SPIN[1], 0.4); fill(w, SPIN[2] - 0.25, SPIN[2], 0.35)
    groove(w, SPIN[2], SPIN[3], 2); groove(w, SPIN[3], STOP_MAN[3]); sneak(w, c0('r4d') - 0.05, c1('r4d') + 0.1)
    # ---- wheel 5: tense, then almost nothing, then the guaranteed spin
    def tense(i, t):
        s = i % 16
        if s % 4 == 0: put(w, KICK, t, 0.8)
        if s % 2: put(w, HAT, t, 0.22)
        if s % 2 == 0: put(w, bass(45 if s < 12 else 44, 0.2, 480), t, 0.45)
        if s in (6, 14): put(w, tom(100, 0.2), t, 0.3)
    fill(w, SPIN[4] - 0.3, SPIN[4], 0.45); grid(SPIN[4], c0('r5c') - 0.1, 120, tense); put(w, pad((57, 60, 63), c0('r5c') - SPIN[4], 900), SPIN[4], 0.4)
    put(w, pad((45, 52, 60), c0('r5d') - c0('r5c') + 0.2, 700), c0('r5c') - 0.15, 0.7); hearts(w, c0('r5c'), c0('r5d') - 0.2, 0.8, 0.7, 0.7)
    rel = wheel(W['manRelease5']); put(w, pad((57, 60, 63), GOLD - c0('r5d'), 1100), c0('r5d'), 0.45); toms(w, rel, GOLD - 0.12, 130, 330, 0.6); put(w, B.riser(GOLD - rel - 0.1), rel, 0.5)
    put(w, brass((60, 64, 67, 72), MERGE - GOLD, 3000), GOLD + 0.02, 0.42); put(w, pad((48, 55, 64, 72), MERGE - GOLD + 0.2, 2600), GOLD, 0.6); put(w, B.crash(), GOLD, 0.4)
    for q in range(8): put(w, pluck((72, 76, 79, 84)[q % 4], 0.3, 3600), GOLD + 0.35 + q * 0.11, 0.16)
    toms(w, MERGE, FIGHT - 0.02, 300, 420, 0.75); put(w, pad((33, 45, 52, 57), S3 - FIGHT, 700), FIGHT + 0.2, 0.6); fill(w, S3 - 0.45, S3, 0.5)
    # ---- rounds 1-6
    fire2, crit, ult = hit('s3', 'R2.fire'), hit('s4', 'R7.bat'), hit('s4', 'R7.ult')
    action(f, S3, c0('f3') - 0.1); action(f, c0('f3') - 0.05, c0('f4') - 0.2, drums=False, bar0=1); put(f, B.riser(fire2 - c0('f4')), c0('f4') - 0.1, 0.55); toms(f, c0('f4'), fire2 - 0.05, 130, 260, 0.5)
    put(f, B.crash(), fire2, 0.4); action(f, fire2, S4, True)
    # ---- the critical hit: music stops, only a heartbeat, then the second form
    put(f, B.riser(crit - S4 - 0.05), S4, 0.6); put(f, pad((33, 40, 46), crit - S4, 600), S4, 0.8)
    put(f, pad((45, 52, 57, 60), 2.3, 800), c0('f7') - 0.2, 0.75); put(f, pad((41, 48, 53, 57), 2.4, 800), c0('f7') + 1.75, 0.75); hearts(f, c0('f7') - 0.1, ult - 0.5, 0.95, 0.5, 0.85)
    put(f, B.riser(1.5), ult - 1.52, 0.7); put(f, B.crash(2.5), ult, 0.6)
    for x, ch in ((0.0, (53, 57, 60, 65)), (0.8, (55, 59, 62, 67)), (1.6, (57, 60, 64, 69))): put(f, brass(ch, 0.75, 3000), ult + x, 0.55); put(f, B.drum(58), ult + x, 0.9); put(f, bass(ch[0] - 12, 0.7, 500), ult + x, 0.6)
    fill(f, hit('s4', 'R7.awaken') - 0.5, hit('s4', 'R7.awaken'), 0.5)
    action(f, hit('s4', 'R7.awaken'), c0('f10') - 0.08, True); put(f, pad((45, 51, 57), rv('f10') - c0('f10'), 900), c0('f10') - 0.05, 0.7); [put(f, HAT, c0('f10') + j * 0.16, 0.35) for j in range(8)]; hearts(f, c0('f10'), rv('f10') - 0.2, 0.55, 0.5, 0.6)
    action(f, rv('f10') - 0.02, c0('f11') - 0.1, True, 2)
    # ---- the shout, the scared giant, the cat's warning
    sh = rv('f11'); put(f, pad((45, 51, 54, 60), sh - c0('f11') + 0.1, 1100), c0('f11') - 0.1, 0.7); put(f, B.riser(sh - c0('f11')), c0('f11') - 0.02, 0.45); [put(f, B.drum(62, 0.4), c0('f11') + j * 0.35, 0.5) for j in range(4)]
    sneak(f, c0('f12') - 0.05, hit('s4', 'R12.rock') - 0.55)
    dodge = hit('s4', 'R13.dodge'); toms(f, c0('f13') - 0.05, dodge - 0.08, 170, 300, 0.75); put(f, B.riser(dodge - c0('f13') - 0.1), c0('f13'), 0.5); action(f, hit('s4', 'R13.bow') - 0.1, S5 - 0.05, True, 2)
    # ---- the last rounds
    boom, slam, claw = hit('s5', 'R14.fire'), hit('s5', 'R16.rock') - 0.2, hit('s5', 'R16.cat')
    put(f, B.riser(boom - S5 - 0.05), S5, 0.7); put(f, B.crash(2.5), boom, 0.6); action(f, boom + 0.68, c0('f15') - 0.12, True, 3)
    put(f, pad((48, 55, 60, 63), 2.7, 800), c0('f15') - 0.1, 0.8); hearts(f, c0('f15') - 0.1, c0('f16') - 0.2, 0.75, 0.85, 0.9)
    toms(f, c0('f16') - 0.1, slam - 0.02, 240, 420, 0.8); put(f, brass((45, 52, 57), 0.9, 2000), slam + 0.2, 0.5); put(f, pad((45, 51, 57), 1.6, 800), slam + 1.0, 0.5); [put(f, B.drum(60), slam + 1.45 + j * 0.42, 0.6 - 0.12 * j) for j in range(3)]
    put(f, B.riser(claw - c1('f17') + 0.35, 5000), c1('f17') - 0.4, 0.5)                                # silence for "the cat that looked useless", then a slow swell
    put(f, B.crash(2.6), claw, 0.5); ko, win = hit('s5', 'R16.ko'), c0('f19')
    for x, ch in ((0, (48, 55, 64, 67)), (1.0, (53, 60, 65, 69)), (1.9, (48, 55, 64, 72))): put(f, pad(ch, 1.3, 2400), win + x, 0.4)
    def party(i, t):
        s = i % 16
        if s % 4 == 0: put(f, KICK, t, 0.7)
        if s in (4, 12): put(f, CLAP, t, 0.5)
        if s % 4 == 2: put(f, HAT, t, 0.3)
        if s % 2 == 0: put(f, bass((36, 41, 43, 36)[(i // 6) % 4] + (12 if s % 8 == 6 else 0), 0.2), t, 0.4)
    grid(win, S6 - 0.1, 120, party)
    # ---- goodbye
    warm(g, S6, TOTAL - 0.8); put(g, pad((48, 55, 64, 72), 1.4, 1600), TOTAL - 1.5, 0.35)
    return S.norm(S.soft_clip(w, 1.05), 0.8) * 0.9 + S.norm(S.soft_clip(f, 1.05), 0.8) + S.norm(g, 0.8) * 0.75


# ================================================================ sound effects
def effects():
    o = blank(); P = lambda x, t, db: put(o, x, t, 10 ** (db / 20)); crack, duo = rv('h1'), rv('h2') - 0.1
    # ---- hook
    P(S.impact(1.4, 0.8), 0.0, -9); P(B.chuckle(3), 0.12, -13); P(S.whoosh(0.34, 500, 3800, 1.6), 0.86, -9)
    P(B.stone_rise(0.36, 6), crack - 0.38, -13); P(S.impact(1.6, 1.0), crack, -5); P(B.shatter(), crack, -7); P(S.magic_sweep(0.8), crack + 0.05, -16); P(B.step(True), crack + 0.42, -12)
    P(S.pop(), c0('h2') + 0.02, -10); P(S.ding(), c0('h2') + 0.05, -18); P(S.whoosh(0.3, 400, 3000), duo - 0.2, -13); P(S.impact(1.2, 0.8), duo + 0.12, -7); P(S.pop(420, 900), duo + 0.85, -10)
    # ---- wheels
    P(S.whoosh(0.5, 300, 2500), S2 - 0.12, -10)
    for k in range(5):
        man0 = wheel(W['manRelease5']) if k == 4 else SPIN[k] + W['release']; tk = blank()
        P(S.pop(500, 1000), SPIN[k], -14); P(S.whoosh(0.3, 600, 3000, 2), SPIN[k] + W['release'] - 0.15, -16)
        put(tk, S.ticks(SPIN[k] + W['release'], STOP_RED[k], STOP_RED[k] + 1), 0); put(tk, S.ticks(man0 + 0.03, STOP_MAN[k], STOP_MAN[k] + 1, 26 if k == 4 else 22, 3.4), 0, 1.5 if k == 4 else 0.8); o[:] += tk * 10 ** (-16 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_MAN[k], -13); P(S.transform(k == 0), STOP_RED[k] + 0.02, -10 if k == 0 else -13)
        if k in (1, 2): P(S.transform(False), STOP_MAN[k] + 0.02, -13)
    P(S.growl(), STOP_RED[0] + 0.15, -11); P(B.chuckle(3), STOP_RED[0] + 0.55, -14); P(B.slime(), STOP_MAN[0] + 0.02, -8); P(S.sad_trombone(), STOP_MAN[0] + 0.12, -13)
    P(S.roar(1.0), STOP_RED[1] + 0.05, -14); P(B.rock_hit(), STOP_MAN[1] + 0.05, -12)
    sp = rv('r2c') - 0.62; P(S.whoosh(0.5, 900, 3200, 2), sp, -13); P(S.hiss(1.5), sp + 0.54, -11); P(S.boing(), sp + 0.56, -17); P(B.chuckle(4), sp + 0.72, -11)
    P(S.whoosh(0.3, 300, 2400, 1.4), STOP_RED[2] + 0.26, -10); P(B.bow_shot(), STOP_MAN[2] + 1.18, -10)
    P(S.boing(), STOP_RED[3] + 0.33, -15); P(B.croak(), STOP_RED[3] + 0.46, -8); P(B.croak(1.12), STOP_RED[3] + 0.98, -10)
    P(B.meow(), STOP_MAN[3] + 0.42, -6); [P(B.lick(), STOP_MAN[3] + 0.95 + j * 0.3, -15) for j in range(5)]; P(B.meow(0.95, 0.8, 'yawn'), rv('r4d') - 0.02, -13)
    P(B.shout(0.5), STOP_RED[4] + 0.05, -17); P(S.boing(), STOP_RED[4] + 0.75, -17); P(B.croak(0.95), STOP_RED[4] + 0.6, -15)
    [P(S.pop(380, 700), c0('r5c') + 0.35 + j * 0.27, -14) for j in range(4)]
    gt = c0('r5d'); P(S.impact(1.5, 1.0), gt + 0.1, -6); P(S.whoosh(0.4, 300, 2600), gt - 0.02, -12); P(S.ding(), gt + 0.14, -14)
    P(S.impact(1.6, 1.0), GOLD, -7); P(S.transform(True), GOLD + 0.02, -7); P(S.magic_sweep(1.0), GOLD + 0.3, -9); P(S.shimmer(1.4, 2400, 70, 4), GOLD + 0.4, -12); P(B.meow(0.4, 1.1, 'soft'), GOLD + 0.8, -15)
    P(S.whoosh(0.6, 200, 2000, 1.5), MERGE - 0.25, -12); P(S.impact(), FIGHT, -5); P(S.gong(), FIGHT, -11)

    # ---- every hit of the real log makes its own sound
    for sc in ('s3', 's4', 's5'):
        for h in D['HITS'][sc]:
            t, k, crit = at(sc, h['t']), h['kind'], bool(h.get('crit')); q = 0 if sc == 's3' and h['t'] < 9.6 else -2.5       # the fast rounds a little softer
            if k in ('bat', 'dodge'): P(S.whoosh(0.26, 350, 2600, 1.4), t - 0.17, -11 + q)
            if k == 'bat': P(B.bat_hit(crit), t, -3 if crit else -6 + q)
            if k == 'bow': P(B.bow_shot(), t - 0.15, -11 + q); P(B.arrow_hit(), t, -9 + q)
            if k == 'fire' and h['id'] != 'R14.fire': L = {'R2.fire': 1.15, 'R4.fire': 0.85}.get(h['id'], 0.62); P(S.roar(L), t - 0.16, -8 + q); P(S.hiss(L + 0.7), t + 0.12, -13 + q)
            if k == 'frog': P(B.croak(1.05), t - 0.4, -14 + q); P(B.tongue(), t - 0.12, -9 + q)
            if k == 'rock' and h['id'] not in ('R12.rock', 'R16.rock'): P(S.whoosh(0.22, 250, 1500, 1.6), t - 0.22, -14 + q); P(B.rock_hit(), t, -7 + q)
            if k == 'cat' and not crit: P(B.meow(0.3, 1.05, 'attack'), t - 0.2, -11 + q); P(B.slash(), t, -8 + q)
            if k == 'regen': P(S.shimmer(0.55, 2300, 18, 6), t - 0.02, -20)
    # ---- rounds 1-6: running, the flip, the fall
    [P(B.step(), S3 + 0.3 + j * 0.119, -15) for j in range(8)]; P(S.whoosh(0.5, 500, 2600, 1.6), S3 + 2.6, -12); P(B.step(True), S3 + 3.12, -12); P(B.slime(), hit('s3', 'R1.regen') - 0.05, -9)
    P(S.whoosh(1.1, 250, 1500, 1.4), c0('f4') + 0.3, -13); P(S.splat(), hit('s3', 'R4.frog') + 0.34, -9); P(B.slime(False), hit('s3', 'R4.frog') + 0.3, -11)
    # ---- the critical hit and the second form
    crit = hit('s4', 'R7.bat'); ult = hit('s4', 'R7.ult'); wave = hit('s4', 'R7.awaken')
    P(S.rumble_rise(1.15), S4 + 0.12, -11); P(S.growl(), S4 + 0.3, -15); P(S.whoosh(0.5, 2500, 500, 1.4), crit + 0.2, -12); P(B.rock_hit(True), crit + 0.66, -5); P(B.slime(False), crit + 0.7, -9)
    [P(B.step(), S4 + 2.72 + j * 0.1, -19) for j in range(6)]; P(B.meow(0.7, 0.92, 'soft'), S4 + 3.42, -12); [P(B.step(True), S4 + 4.2 + j * 0.42, -11) for j in range(3)]; P(B.chuckle(3), S4 + 4.55, -14)
    P(B.stone_rise(1.1, 12), ult - 1.15, -10); P(S.impact(2.2, 1.3), ult, -4); P(S.magic_sweep(1.2), ult, -8); P(S.transform(True), ult + 0.4, -9); P(S.impact(1.2, 0.8), wave, -8); P(S.whoosh(0.8, 2200, 250, 1.2), wave, -10)
    [P(S.pop(420 + 55 * j, 700 + 90 * j), wave + 0.05 + j * 0.095, -17) for j in range(10)]; P(S.shimmer(1.0, 2000, 40, 5), wave + 0.1, -13); P(B.rock_hit(True), S4 + 10.04, -8)
    P(S.whoosh(0.25, 500, 3000), c0('f10') - 0.12, -13); P(S.ding(), c0('f10') + 0.3, -13); P(S.whoosh(0.7, 250, 2200, 1.4), rv('f10'), -11); P(S.impact(1.2, 0.9), S4 + 13.2, -8); P(S.whoosh(0.4, 1800, 400, 1.4), hit('s4', 'R11.bow') + 0.05, -12); P(S.thud(), hit('s4', 'R11.bow') + 0.42, -8)
    # ---- the shout, the shaking giant, the tiny stone, the warning
    sh = rv('f11'); P(S.whoosh(0.5, 250, 1600, 1.4), sh - 0.5, -12); P(swell(B.shout(1.75), c1('f11') - sh - 0.12, 0.36), sh - 0.03, -4)
    [P(B.tok(), c0('f12') + 0.1 + j * 0.071 + 0.012 * np.sin(j * 5), -24) for j in range(32)]; P(B.meow(0.8, 0.8, 'yawn'), S4 + 21.75, -13); [P(B.lick(), S4 + 20.85 + j * 0.28, -17) for j in range(3)]
    P(S.pop(700, 500), hit('s4', 'R12.rock') - 0.48, -16); P(B.tok(), hit('s4', 'R12.rock'), -5); P(S.boing(0.4), hit('s4', 'R12.rock') + 0.04, -14)
    [P(B.step(True), c0('f13') + j * 0.115, -13) for j in range(13)]; P(S.growl(), c0('f13') + 0.1, -14); P(B.meow(0.42, 1.0, 'warn'), rv('f13') - 0.16, -7); P(B.meow(0.36, 1.08, 'warn'), rv2('f13') - 0.2, -13)
    dodge = hit('s4', 'R13.dodge'); P(S.whoosh(0.3, 700, 3600, 1.6), dodge - 0.24, -10); P(B.clang(), dodge + 0.06, -4); P(B.rock_hit(), dodge + 0.07, -9); P(S.boing(0.7), dodge + 0.3, -15)
    # ---- the last rounds
    boom, spike, claw, ko, win = hit('s5', 'R14.fire'), hit('s5', 'R16.rock'), hit('s5', 'R16.cat'), hit('s5', 'R16.ko'), c0('f19'); slam = spike - 0.2; leap = c0('f17') + 0.95
    P(S.roar(boom - S5 + 0.1), S5, -12); P(S.rumble_rise(0.8), S5 + 0.05, -11); P(S.whoosh(0.4, 300, 1800, 1.4), boom - 0.42, -11); P(S.impact(2.2, 1.4), boom, -4); P(S.roar(1.3), boom, -9); P(S.hiss(1.8), boom + 0.2, -13)
    [P(S.norm(S.bandpass(S.noise(0.5), 900 if j % 2 else 600, 1.0) * np.sin(np.pi * np.linspace(0, 1, int(0.5 * S.SR))) ** 2, 0.5), c0('f15') + 0.05 + j * 0.42, -22) for j in range(6)]
    P(S.thud(), slam, -5); P(B.stone_rise(0.24, 6), slam + 0.02, -8); P(S.impact(1.5, 1.0), spike, -6); P(B.rock_hit(True), spike + 0.02, -8); P(S.whoosh(0.9, 400, 1500, 1.8), spike + 0.1, -14); P(S.thud(), spike + 1.25, -6); P(S.pop(420, 800), spike + 1.36, -11)
    [P(B.lick(), S5 + 10.62 + j * 0.22, -13) for j in range(2)]; P(S.whoosh(0.9, 300, 1300, 1.2), leap, -12); P(S.reverb(B.meow(0.72, 0.66, 'warn'), 1.4, 0.35), c1('f17') - 0.06, -9)
    P(B.slash(True), claw, -3); P(S.impact(1.6, 1.1), claw, -6); P(S.whoosh(0.35, 1500, 400, 1.6), ko - 0.35, -14); P(S.thud(), ko, -4); P(S.thud(0.3), ko + 0.3, -12); [P(S.boing(0.3), ko - 0.15 + j * 0.333, -18) for j in range(3)]; P(B.croak(0.9), ko + 0.42, -12)
    P(S.fanfare(), win - 0.02, -6); P(S.pop(), win, -14); P(B.meow(0.55, 1.05), win + 0.62, -9); [P(S.pop(600 + 60 * j, 1200), win + 0.25 + j * 0.17, -22) for j in range(8)]
    # ---- goodbye
    [P(B.step(), S6 + 0.12 + j * 0.24, -18) for j in range(4)]; P(S.pop(), c0('e1') + 0.05, -11); P(S.pop(420, 900), rv('e1'), -10); P(B.meow(0.5, 1.0), S6 + 2.42, -9)
    nx = c0('e2') - 0.12; P(S.impact(1.2, 0.5), nx + 0.05, -13); P(S.magic_sweep(0.7), nx, -17); P(S.pop(), nx + 0.15, -12); [P(B.step(), nx + 0.35 + j * 0.24, -20) for j in range(4)]; P(S.pop(), rv('e2'), -8); P(S.ding(), rv('e2') + 0.02, -13); P(S.pop(420, 900), rv2('e2'), -10)
    return o


def swell(x, t, low):
    """quiet for the first t seconds, then full"""
    k = np.clip((np.arange(len(x)) / S.SR - t) / 0.18, 0, 1); return (x * (low + (1 - low) * k)).astype(np.float32)


def limit(x, top=0.9):
    """soft ceiling for the effects: loud moments no longer pull everything else down"""
    b = 48; n = len(x) // b; pk = np.abs(x[: n * b]).reshape(n, b).max(1); pk = np.max([np.roll(pk, s) for s in range(-4, 5)], axis=0); want = np.minimum(1, top / np.maximum(pk, 1e-6)); g = np.empty(n); cur = 1.0
    for i in range(n): cur = want[i] if want[i] < cur else cur + (want[i] - cur) * 0.018; g[i] = cur
    return (x * np.interp(np.arange(len(x)), np.arange(n) * b + b / 2, g)).astype(np.float32)


def under_voice(x, voice, amount=0.34):
    """effects step back a little while the narrator speaks"""
    b = 480; n = len(voice) // b; e = np.sqrt((voice[: n * b].reshape(n, b) ** 2).mean(1)); on = np.clip(e / 0.03, 0, 1); k = np.ones(25) / 25; on = np.convolve(on, k, 'same')
    return (x * (1 - amount * np.interp(np.arange(len(x)), np.arange(n) * b + b / 2, on))).astype(np.float32)


def prep_vo():
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-voice/scripts/ohm_vo_prep.py'), str(AUD)], check=True) if not (AUD / 'vo_proc' / 'h1.wav').exists() else None


def main():
    prep_vo(); voice = narration(); S.write(AUD / 'narration.wav', voice)
    S.write(AUD / 'music.wav', music()); S.write(AUD / 'sfx_bed.wav', under_voice(limit(effects()), voice))
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py + battle_sfx.py)\n0,{TOTAL},{AUD / "music.wav"},-14\n'); (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-5\n')
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tp', '-3', '--tail', '0', '--out', str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
