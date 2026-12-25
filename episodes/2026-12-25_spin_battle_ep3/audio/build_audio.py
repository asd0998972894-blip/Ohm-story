"""Spin Battle EP3: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-25_spin_battle_ep3/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_ep3/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Same music style as EP1/EP2. Beat times below mirror wheel_split.js / fight.js; change them together.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-25_spin_battle_ep3'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

WHEEL_LEN, FIGHT_LEN = 1403 / 30, 67.3   # wheel = 1403 whole frames
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [8.75, 15.2, 20.25, 25.35, 31.85]
STOP_RED = [12.07, 17.74, 22.59, 29.03, 41.31]
STOP_YOU = [14.38, 19.5, 24.55, 30.89, 39.17]
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = 0.6, 37.0, 36.04, 44.85, 45.7, 6.45
FT = dict(crit=2.55, charge=27.9, throwB=29.3, boom=29.6, reveal=31.67, suck=33.0, awake=34.02, crit2=39.6, seven=48.95,
          last=52.6, ko=55.45, koFall=56.45, win=56.9, left=59.35, end=60.2, you=63.3, follow=64.65, make=65.7)


def blank():
    return np.zeros(N, dtype=np.float32)


# ================================================================ narration
def build_narration():
    js = ROOT / 'engine/episodes/spin_battle_ep3/vo_cues.js'
    cues = json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))
    out = blank()
    for shot, off in (('wheel_split', 0.0), ('fight', FIGHT0)):
        for c in cues[shot]:
            S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), off + c['t'])
    (AUD / 'vo_cues.json').write_text(json.dumps(cues, ensure_ascii=False, indent=1))
    return out


# ================================================================ music
def seq(out, t0, t1, bpm, step_fn, steps_per_beat=4):
    """Call step_fn(i, t) on a 16th-note grid between t0 and t1."""
    dt = 60 / bpm / steps_per_beat
    i = 0
    while t0 + i * dt < t1 - 1e-6:
        step_fn(i, t0 + i * dt); i += 1


def music_wheel():
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the double "guaranteed" spin and the legendary reveal, builds into FIGHT!"""
    L = int(WHEEL_LEN * S.SR); out = np.zeros(L, dtype=np.float32)
    bpm = 120
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    K, H, C, Ho = S.kick(), S.hat(), S.clap(), S.hat(open_=True)
    # hook: light pulse under the intro lines, snare roll into the split
    S.place(out, S.pad([60, 64, 67, 72], 2.6, 1400) * 0.75, 0.0); S.place(out, S.pad([57, 60, 65, 69], 2.2, 1400) * 0.75, 2.5); S.place(out, S.pad([55, 59, 62, 67], 2.4, 1400) * 0.75, 4.4)

    def hook(i, t):
        s = i % 16; ch = prog[(i // 16) % 4][1]
        if s % 8 == 0: S.place(out, K, t, 0.6)
        if s % 4 == 2: S.place(out, H, t, 0.25)
        S.place(out, S.pluck(ch[(s * 7 // 4) % 3] + 12, 0.18, 2200), t, 0.12)
    seq(out, 0.0, 5.6, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 5.6 + j * (0.95 / 18))
    groove0, groove1 = 6.6, PITY - 2.1

    def step(i, t):
        bar = i // 16; s = i % 16
        root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    seq(out, groove0, groove1, bpm, step)
    # nobody has a rare yet: tense drone until the "guaranteed" stamp
    S.place(out, S.pad([57, 60, 63], PITY_SPIN - groove1 + 0.3, 900) * 0.6, groove1)
    # guaranteed spin: pulse that grows, a hit when EMS's wheel stops, then grows again until Red's legendary
    span = STOP_RED[4] - 0.25 - PITY_SPIN

    def pulse(i, t):
        s = i % 16; k = (t - PITY_SPIN) / span
        if s % 4 == 0: S.place(out, K, t, 0.5 + 0.35 * k); S.place(out, S.bass(45, 0.2, 400 + 500 * k), t, 0.4)
        if s % 2 == 1 and k > 0.4: S.place(out, H, t, 0.3 * k)
        if s % 2 == 0: S.place(out, S.pluck([57, 60, 64, 69][(i // 2) % 4] + 12, 0.18, 1600 + 1200 * k), t, 0.12)
    S.place(out, S.pad([57, 60, 64], span + 0.3, 1100) * 0.4, PITY_SPIN)
    seq(out, PITY_SPIN, STOP_RED[4] - 0.25, bpm, pulse)
    S.place(out, S.brass([60, 64, 67, 72], 0.7, 2600) * 0.35, STOP_YOU[4])
    S.place(out, S.whoosh(1.5, 150, 5000, 3) * 0.3, STOP_RED[4] - 1.45)
    S.place(out, S.brass([57, 60, 64, 69], 0.9, 2400) * 0.42, STOP_RED[4])
    S.place(out, S.pad([57, 60, 63], 44.0 - STOP_RED[4] + 0.3, 900) * 0.6, STOP_RED[4])
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - 44.0) / (FIGHT_T - 44.0)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 44.0, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Holds its breath at 82 vs 81, the bomb smoke and HP 7; a big lift for the second form; warm outro."""
    L = int(FIGHT_LEN * S.SR); out = np.zeros(L, dtype=np.float32)
    bpm = 150
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()

    def part(t0, t1, hard):
        def step(i, t):
            bar = i // 16; s = i % 16
            root, chord = prog[bar % 4]
            if s % 4 == 0: S.place(out, K, t, 0.85)
            if hard and s in (10,): S.place(out, K, t, 0.6)
            if s in (4, 12): S.place(out, Sn, t, 0.55)
            if s % 2 == 1 or hard: S.place(out, H, t, 0.25 if s % 2 else 0.15)
            if s % 2 == 0: S.place(out, S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5)
            if s == 0: S.place(out, S.brass(chord, 0.35, 2200), t, 0.28)
            if hard and s in (14, 15): S.place(out, S.tom(90 + 15 * (s - 14), 0.2), t, 0.35)
        seq(out, t0, t1, bpm, step)
    part(0.0, FT['crit'], False)
    part(FT['crit'], 20.7, True)
    # 82 vs 81: both out of breath
    S.place(out, S.pad([57, 60, 63], 3.0, 800) * 0.55, 20.7)
    for j in range(4):
        S.place(out, K, 20.85 + j * 0.7, 0.75); S.place(out, K, 21.03 + j * 0.7, 0.45)
    part(23.7, FT['charge'] - 0.08, True)
    # ultimate: riser, boom, then only a dark pad while the smoke hides Red
    S.place(out, S.whoosh(FT['boom'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([57, 60, 63], FT['boom'] - FT['charge'], 900) * 0.6, FT['charge'])
    S.place(out, S.pad([45, 52, 60], FT['suck'] - FT['boom'], 700) * 0.5, FT['boom'] + 0.1)
    # second form: riser, brass, half-time stomp, then full speed again
    S.place(out, S.whoosh(1.0, 150, 5000, 3) * 0.35, FT['suck'])
    S.place(out, S.pad([57, 60, 63], 1.1, 900) * 0.5, FT['suck'])
    for j, ch in enumerate([[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]):
        S.place(out, S.brass(ch, 1.2, 2500) * 0.42, FT['awake'] + j * 1.4); S.place(out, S.pad(ch, 1.5, 1300) * 0.5, FT['awake'] + j * 1.4)
        for q in (0, 0.7): S.place(out, K, FT['awake'] + j * 1.4 + q, 0.9)
        S.place(out, Sn, FT['awake'] + j * 1.4 + 0.35, 0.45); S.place(out, Sn, FT['awake'] + j * 1.4 + 1.05, 0.45)
    part(38.3, 47.75, True)
    # HP 7: heartbeat
    S.place(out, S.pad([57, 60, 63], 1.9, 800) * 0.55, 47.75)
    for j in range(3):
        S.place(out, K, 47.85 + j * 0.6, 0.8); S.place(out, K, 48.03 + j * 0.6, 0.5)
    part(49.5, FT['last'], True)
    # "one more hit...": drums stop, riser into the golden storm
    S.place(out, S.pad([57, 60, 63], FT['ko'] - FT['last'], 900) * 0.6, FT['last'])
    S.place(out, S.whoosh(FT['ko'] - 54.0, 150, 5000, 3) * 0.35, 54.0)
    S.place(out, S.brass([57, 60, 64, 69], 0.8, 2400) * 0.4, FT['ko'])
    # winner, by a hair
    S.place(out, S.pad([53, 57, 60, 65], 1.7, 1500) * 0.8, FT['win'] + 0.3); S.place(out, S.pad([55, 59, 62, 67], 1.7, 1500) * 0.8, FT['win'] + 1.8)
    for q in range(14):
        S.place(out, S.pluck([65, 69, 72, 77][q % 4], 0.3, 2400), FT['win'] + 0.4 + q * 0.2, 0.18)
    # outro: warm C - Am - F - G, soft plucks
    t0 = FT['end'] - 0.1
    oprog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67]]
    for j in range(5):
        ch = oprog[j]; tt = t0 + j * 1.6
        if tt >= FIGHT_LEN: break
        S.place(out, S.pad(ch, 1.9, 1500) * 0.75, tt)
        for q in range(8):
            if tt + q * 0.2 < FIGHT_LEN: S.place(out, S.pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.2, 0.25)
    out[-int(0.35 * S.SR):] *= np.linspace(1, 0, int(0.35 * S.SR), dtype=np.float32)
    return S.norm(out, 0.8)


# ================================================================ SFX
def meow(dur=0.55):
    """Toy cat: a nasal tone that rises then falls."""
    n = len(S.t_(dur)); k = np.linspace(0, 1, n)
    x = S.saw(560 + 420 * np.sin(np.pi * np.minimum(1, k * 1.25)) ** 1.5, dur) * 0.6 + S.sine(1120 + 840 * np.sin(np.pi * np.minimum(1, k * 1.25)) ** 1.5, dur) * 0.4
    x = S.bandpass(x, 1500, 1.2) * np.sin(np.pi * k) ** 0.6
    return S.norm(S.fade(x), 0.8).astype(np.float32)


def twang(dur=0.35):
    """Bow string."""
    n = len(S.t_(dur)); x = S.saw(S.glide(240, 150, dur), dur) * S.env_exp(n, 0.07) + S.highpass(S.noise(dur), 2500) * S.env_exp(n, 0.02) * 0.5
    return S.norm(S.fade(x), 0.8).astype(np.float32)


def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.75, -11); P(S.shimmer(0.8), 4.3, -17)               # challenge + bonus card
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel = PITY_SPIN if k == 4 else T + RELEASE
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), rel - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(rel, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel + 0.03, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        if k < 4: P(S.transform(False), STOP_RED[k] + 0.02, -13); P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(S.boing(), STOP_RED[0] + 0.05, -14)                                      # Red: just a human
    P(S.growl(0.7), STOP_YOU[0] + 0.1, -12)                                    # goblin
    P(S.whoosh(1.1, 300, 1600, 1.4), STOP_RED[1] + 0.05, -13); P(S.whoosh(1.1, 300, 1600, 1.4), STOP_YOU[1] + 0.05, -13)   # wind, twice
    P(twang(), STOP_RED[2] + 0.1, -10)                                         # bow
    P(S.impact(0.9, 0.7), STOP_YOU[2] + 0.12, -9)                              # giant hammer
    P(meow(), STOP_RED[3] + 0.15, -12); P(S.bark(2), STOP_YOU[3] + 0.15, -12)  # cat, dog
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "guaranteed!" stamp
    P(S.transform(True), STOP_YOU[4] + 0.02, -10); P(S.rumble_rise(0.8), STOP_YOU[4] + 0.1, -14)
    P(S.magic_sweep(1.1), STOP_RED[4] - 0.15, -8); P(S.transform(True), STOP_RED[4] + 0.02, -8); P(S.gong(), STOP_RED[4], -13)  # LEGENDARY
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def hammer(a, hit, land, big=0.9, db=-7): F(S.whoosh(0.35, 300, 1800, 1.4), a, -14); F(S.whoosh(0.2, 900, 3000, 2), hit - 0.18, -14); F(S.impact(1.0, big), hit, db); F(S.thud(0.25), land, -16)
    def bow(rel, hit, miss=False):
        F(twang(), rel, -9); F(S.whoosh(0.25, 1500, 4500, 3), rel, -14)
        if not miss: F(S.thud(0.3), hit, -8); F(S.crunch(1), hit, -14)
    def wind(cast, hit, miss=False, db=-11):
        F(S.whoosh(hit - cast + 0.7, 250, 1900, 1.3), cast - 0.05, db)
        if not miss: F(S.impact(0.7, 0.35), hit, db - 2)
    def dog(t, miss=False):
        F(S.bark(1), t - 0.35, -12)
        if miss: F(S.whoosh(0.2, 800, 2600, 2), t, -16)
        else: F(S.crunch(2), t, -10)
    def cat(t, miss=False, db=-11):
        F(meow(0.35), t - 0.4, db - 2); F(S.whoosh(0.16, 2500, 7000, 3), t - 0.02, db + (-4 if miss else 1))
        if not miss: F(S.crunch(1), t, db - 3)
    def dodge(t): F(S.whoosh(0.18, 700, 2600, 2), t - 0.2, -16)
    steps(0.4, 2.2, 0.21, -19); F(S.whoosh(0.35, 300, 2000, 1.4), 2.2, -11)
    F(S.impact(1.5, 1.0), FT['crit'], -4); F(S.whoosh(0.5, 1500, 300, 1.5), 2.65, -15); F(S.thud(), 3.15, -9); F(S.thud(0.25), 4.0, -15)   # opening critical
    for r, h, m in ((5.2, 5.45, 0), (11.85, 12.2, 1), (18.12, 18.35, 0), (24.62, 24.9, 1), (43.08, 43.3, 0), (47.08, 47.3, 0)): bow(r, h, m)
    for c, h, m in ((6.2, 6.6, 1), (7.7, 8.05, 0), (13.85, 14.25, 0), (15.0, 15.4, 1), (18.8, 19.1, 0), (19.75, 20.1, 0), (25.15, 25.5, 1), (26.15, 26.5, 0), (40.6, 41.0, 1), (43.75, 44.1, 0), (44.7, 45.1, 0), (49.75, 50.2, 0)): wind(c, h, m)
    for a, h, e in ((9.65, 10.2, 11.05), (17.1, 17.55, 18.12), (42.15, 42.6, 43.12), (46.05, 46.5, 47.12)): hammer(a, h, e)
    F(S.whoosh(0.35, 300, 1800, 1.4), 23.75, -14); F(S.thud(0.4), 24.2, -8)                       # hammer hits only the floor
    for t, m in ((7.45, 0), (14.85, 0), (19.6, 0), (25.95, 1), (40.4, 1), (44.6, 0), (51.0, 0)): dog(t, m)
    for t, m in ((8.8, 0), (20.6, 0), (27.1, 1), (41.6, 0), (45.6, 1)): cat(t, m)
    cat(16.2, db=-7); F(S.impact(1.0, 0.7), 16.2, -7)                                             # cat critical
    for t in (6.6, 15.4, 24.2, 25.5, 25.95, 27.1, 40.4, 41.0, 45.6): dodge(t)
    for t in (11.95, 24.68): F(S.whoosh(0.5, 400, 1600, 1.6), t, -12); F(S.thud(0.25), t + 0.65, -15)   # backflips over the arrows
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -9); F(S.shimmer(1.0), FT['charge'] + 0.1, -16)
    F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['boom'], -3); F(S.roar(1.4), FT['boom'] + 0.1, -14); F(S.hiss(1.6), FT['boom'] + 0.7, -20)
    F(S.impact(0.8, 0.4), FT['reveal'], -12)                                                       # 43 left
    F(S.rumble_rise(1.0), FT['suck'], -10); F(S.magic_sweep(1.2), FT['awake'] - 0.15, -7); F(S.transform(True), FT['awake'], -7); F(S.impact(1.6, 1.0), FT['awake'], -5); F(S.gong(), FT['awake'], -12)   # SECOND FORM
    F(S.shimmer(1.2), 34.3, -15); F(S.boing(0.4), 35.7, -18); F(S.pop(), 36.8, -11)
    wind(39.1, FT['crit2'], db=-8); F(S.impact(1.5, 1.0), FT['crit2'], -5)
    F(S.impact(0.8, 0.4), FT['seven'], -12)                                                        # HP 7
    F(S.thud(0.4), 51.2, -11); steps(52.8, 54.8, 0.21, -17)
    F(S.whoosh(1.9, 150, 2600, 1.2), 54.5, -7); F(S.impact(1.7, 1.0), FT['ko'], -4); F(S.magic_sweep(0.9), FT['ko'], -12); F(S.thud(), FT['koFall'], -6)
    F(S.fanfare(), FT['win'], -7); F(meow(), 58.6, -15); F(S.pop(), FT['left'], -11)
    F(S.whoosh(0.4, 400, 2200, 1.6), FT['end'] - 0.15, -14); F(S.pop(), FT['end'] + 0.25, -13)
    F(S.pop(), FT['you'], -12); F(S.magic_sweep(0.6), FT['you'], -17); F(S.pop(), FT['follow'], -10); F(S.pop(), FT['make'], -14)
    return out[:N]


def prep_vo():
    """vo/<id>.mp3 (as delivered by ElevenLabs) -> vo_proc/<id>.wav: trim silence, speed up x1.12, 48 kHz mono."""
    (AUD / 'vo_proc').mkdir(exist_ok=True)
    af = ('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,'
          'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,atempo=1.12')
    for mp3 in sorted((AUD / 'vo').glob('*.mp3')):
        wav = AUD / 'vo_proc' / (mp3.stem + '.wav')
        if not wav.exists():
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-af', af, '-ar', str(S.SR), '-ac', '1', str(wav)], check=True)


def main():
    prep_vo()
    narr = build_narration()
    S.write(AUD / 'narration.wav', narr)
    S.write(AUD / 'music_wheel.wav', music_wheel())
    S.write(AUD / 'music_fight.wav', music_fight())
    S.write(AUD / 'sfx_bed.wav', S.norm(sfx_bed(), 0.9))
    (AUD / 'music_cues.csv').write_text(
        '# start,end,file,volume_db (self-made with ohm_synth.py)\n'
        f'0,{WHEEL_LEN},{AUD / "music_wheel.wav"},-15\n'
        f'{WHEEL_LEN},{TOTAL},{AUD / "music_fight.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-5\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
