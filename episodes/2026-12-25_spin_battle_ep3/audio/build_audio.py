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

WHEEL_LEN, FIGHT_LEN = 44.2, 66.4
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [9.11, 14.55, 22.24, 26.89, 33.10]
STOP_RED = [11.69, 16.74, 24.33, 29.68, 38.26]
STOP_YOU = [13.85, 18.54, 26.25, 32.35, 41.38]
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT, BONUS = 0.6, 35.44, 36.75, 42.36, 43.16, 4.0, 7.28
FT = dict(gagPeck=10.7, petCrit=17.8, block=22.15, dodge=29.05, chair=30.35, throwC=31.85, chairHit=32.15, stun=33.1, stunEnd=35.0,
          call=37.7, fall=40.0, boom=41.1, reveal=43.65, crit=48.95, two=51.4, ko=54.45, koFall=55.2, win=55.6, chick=57.5,
          end=59.0, you=62.05, follow=63.4, make=64.45)
SLAPS = [2.6, 13.5, 19.2, 25.3, 39.6]; BASHES = [4.1, 14.1, 19.85, 25.95, 45.0]
DARKS = [5.9, 15.05, 26.95, 35.45, 46.45]; HEALS = [7.4, 15.4, 27.3, 35.85, 46.9]; WATERS = [11.75, 16.5, 23.95, 28.45]
PECK_YOU = [15.9, 23.4, 27.8, 36.35, 47.45]; PECK_RED = [12.6, 24.55]                          # whose chicken pecks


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the double chicken and Red's guaranteed spin, builds into FIGHT!"""
    L = int(WHEEL_LEN * S.SR); out = np.zeros(L, dtype=np.float32)
    bpm = 120
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    K, H, C, Ho = S.kick(), S.hat(), S.clap(), S.hat(open_=True)
    # hook: light pulse under the intro lines, snare roll into the split
    S.place(out, S.pad([60, 64, 67, 72], 2.6, 1400) * 0.75, 0.0); S.place(out, S.pad([57, 60, 65, 69], 2.8, 1400) * 0.75, 2.4)

    def hook(i, t):
        s = i % 16; ch = prog[(i // 16) % 4][1]
        if s % 8 == 0: S.place(out, K, t, 0.6)
        if s % 4 == 2: S.place(out, H, t, 0.25)
        S.place(out, S.pluck(ch[(s * 7 // 4) % 3] + 12, 0.18, 2200), t, 0.12)
    seq(out, 0.0, 3.1, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.1 + j * (0.9 / 18))
    groove0, groove1 = 4.0, 34.6
    gags = [(STOP_YOU[2] - 0.05, ROUND_START[3]), (STOP_YOU[3] - 0.05, ROUND_START[4])]   # banana?, chicken too: drums drop out

    def step(i, t):
        if any(g0 <= t < g1 for g0, g1 in gags): return
        bar = i // 16; s = i % 16
        root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    seq(out, groove0, groove1, bpm, step)
    # Red's guaranteed spin: a pulse that grows until the wheel stops
    S.place(out, S.pad([57, 60, 64], STOP_RED[4] - groove1 + 0.1, 1100) * 0.4, groove1)
    span = STOP_RED[4] - 0.25 - PITY_SPIN

    def pulse(i, t):
        s = i % 16; k = (t - PITY_SPIN) / span
        if s % 4 == 0: S.place(out, K, t, 0.5 + 0.35 * k); S.place(out, S.bass(45, 0.2, 400 + 500 * k), t, 0.4)
        if s % 2 == 1 and k > 0.4: S.place(out, H, t, 0.3 * k)
        if s % 2 == 0: S.place(out, S.pluck([57, 60, 64, 69][(i // 2) % 4] + 12, 0.18, 1600 + 1200 * k), t, 0.12)
    seq(out, PITY_SPIN, STOP_RED[4] - 0.25, bpm, pulse)
    # meteor: dark brass and a tense drone; then only soft plucks until the chair
    S.place(out, S.brass([57, 60, 63, 69], 0.9, 2400) * 0.4, STOP_RED[4])
    S.place(out, S.pad([45, 57, 60, 63], STOP_YOU[4] - STOP_RED[4], 900) * 0.6, STOP_RED[4])
    seq(out, 39.3, STOP_YOU[4] - 0.2, bpm, lambda i, t: S.place(out, S.pluck([57, 60, 63][i % 3] + 12, 0.2, 1500), t, 0.12) if i % 2 == 0 else None)
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - 41.9) / (FIGHT_T - 41.9)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 41.9, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts for the slow first peck, the chair, the meteor and HP 2, warm outro."""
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
    part(0.0, 8.9, False)
    for q in range(9): S.place(out, S.pluck([57, 60, 57, 63][q % 4], 0.2, 1600), 8.95 + q * 0.2, 0.3)         # tiptoe for the first peck
    part(11.3, FT['block'] - 0.05, False)
    S.place(out, S.pad([57, 60, 64], 0.9, 1100) * 0.5, FT['block'])
    part(23.0, 29.75, True)
    # the "useless" chair: tiptoe, riser, hit, then dizzy plucks while Red is stunned
    for q in range(8): S.place(out, S.pluck([57, 60, 57, 63][q % 4], 0.2, 1600), 29.85 + q * 0.25, 0.3)
    S.place(out, S.whoosh(FT['chairHit'] - 30.6, 150, 4000, 3) * 0.3, 30.6)
    S.place(out, S.brass([57, 60, 64, 69], 0.7, 2400) * 0.4, FT['chairHit'])
    for q in range(9): S.place(out, S.pluck([72, 71, 70, 69, 68, 69, 70, 71][q % 8], 0.25, 1800), 32.7 + q * 0.22, 0.22)
    part(34.8, 36.6, True)
    # the meteor: everything stops, a low drone and a slow drum, riser into the impact, then only a dark pad in the smoke
    S.place(out, S.pad([33, 45, 52, 57], FT['boom'] - 36.6, 700) * 0.7, 36.6)
    for q in range(5): S.place(out, S.tom(70 + q * 6, 0.35), 37.2 + q * 0.6, 0.5 + q * 0.06)
    S.place(out, S.whoosh(FT['boom'] - 39.2, 120, 5000, 3) * 0.4, 39.2)
    S.place(out, S.pad([45, 52, 60], FT['reveal'] - FT['boom'], 700) * 0.5, FT['boom'] + 0.1)
    S.place(out, S.brass([57, 64, 69, 73], 0.9, 2400) * 0.35, FT['reveal'])
    part(44.4, FT['two'] - 1.4, True)
    # HP 2: heartbeat until the last peck
    S.place(out, S.pad([57, 60, 63], FT['ko'] - 50.0, 800) * 0.55, 50.0)
    for j in range(6):
        S.place(out, K, 50.2 + j * 0.7, 0.8); S.place(out, K, 50.38 + j * 0.7, 0.5)
    # Red wins... thanks to a chicken: light bouncy tune
    for q in range(12):
        S.place(out, S.pluck([60, 64, 67, 64][q % 4] + 12, 0.25, 2200), 56.5 + q * 0.2, 0.28)
        if q % 2 == 0: S.place(out, S.bass(48 if q % 4 == 0 else 43, 0.18, 600), 56.5 + q * 0.2, 0.4)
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
def cluck(n=2, f0=620, last_long=True):
    """Chicken: short nasal "bok" notes, the last one long and rising ("bok bok bokAAH")."""
    parts = []
    for i in range(n):
        long = last_long and i == n - 1
        d = 0.34 if long else 0.085
        f = np.concatenate([np.linspace(f0, f0 * 1.75, int(d * 0.3 * S.SR)), np.linspace(f0 * 1.75, f0 * 1.25, int(d * S.SR) - int(d * 0.3 * S.SR))]) if long else np.linspace(f0 * 1.15, f0 * 0.7, int(d * S.SR))
        ph = 2 * np.pi * np.cumsum(f) / S.SR
        x = sum(np.sin(k * ph) / k ** 0.8 for k in range(1, 9)) * (1 + 0.35 * np.sin(2 * np.pi * 38 * np.arange(len(f)) / S.SR))
        x = S.bandpass(x.astype(np.float32), 1500, 1.2)
        parts += [S.fade(S.norm(x.astype(np.float32), 0.8) * (1.0 if long else 0.75), 0.008, d * 0.45), np.zeros(int(0.05 * S.SR), dtype=np.float32)]
    return np.concatenate(parts).astype(np.float32)


def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.45, -11)                                           # name
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    P(S.pop(500, 1000), BONUS, -11); P(S.shimmer(0.9), BONUS + 0.05, -16)      # viewer bonus shown openly
    for k in range(5):
        T = ROUND_START[k]; rel_red = PITY_SPIN if k == 4 else T + RELEASE; rel_you = STOP_RED[4] + 0.2 if k == 4 else T + RELEASE + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), rel_red - 0.15, -16)                   # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(rel_red, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        if k < 3: P(S.transform(False), STOP_RED[k] + 0.02, -12)
        if k in (0, 1): P(S.transform(k == 1), STOP_YOU[k] + 0.02, -10)
    P(S.howl(1.6), STOP_RED[0] + 0.1, -14)                                     # werewolf
    P(S.shimmer(1.2), STOP_YOU[0] + 0.05, -13)                                 # elf
    P(S.water_blast(0.9), STOP_RED[1] + 0.05, -16)                             # water
    P(S.rumble_rise(0.9), STOP_YOU[1] - 0.05, -10); P(S.gong(), STOP_YOU[1], -15)   # darkness (rare)
    P(S.impact(0.7, 0.5), STOP_RED[2] + 0.03, -13)                             # shield
    P(S.boing(), STOP_YOU[2] + 0.05, -14)                                      # banana?
    P(cluck(3), STOP_RED[3] + 0.1, -11)                                        # chicken?
    P(cluck(3, 540), STOP_YOU[3] + 0.1, -11); P(S.sad_trombone(), STOP_YOU[3] + 0.45, -17)   # chicken too
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "guaranteed!" stamp
    P(S.magic_sweep(1.0), STOP_RED[4] - 0.2, -10); P(S.transform(True), STOP_RED[4] + 0.02, -9); P(S.roar(1.2), STOP_RED[4] + 0.1, -15)   # METEOR
    P(S.pop(700, 300), STOP_YOU[4] + 0.02, -10); P(S.boing(), STOP_YOU[4] + 0.12, -13)       # a chair
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    steps(0.4, 2.1, 0.21, -19)
    for t in SLAPS: F(S.whoosh(0.18, 1200, 4000, 2), t - 0.16, -16); F(S.splat(), t - 0.01, -9); F(S.pop(900, 300, 0.1), t, -14)
    for t in BASHES: F(S.whoosh(0.2, 400, 1600, 2), t - 0.18, -15); F(S.impact(0.6, 0.5), t, -9); F(S.bell(900, 0.35), t, -20)
    for t in DARKS + [FT['block']]: F(S.rumble_rise(0.45), t - 0.5, -13); F(S.whoosh(0.6, 200, 1400, 2), t - 0.2, -10); F(S.impact(0.7, 0.6), t, -12)
    for t in HEALS: F(S.magic_sweep(0.7), t - 0.1, -16)
    for t in WATERS: F(S.water_blast(0.8), t - 0.2, -11); F(S.impact(0.6, 0.35), t, -15)
    for t in PECK_YOU: F(cluck(1, 540), t - 0.3, -14); F(S.crunch(1), t, -13)
    for t in PECK_RED: F(cluck(1), t - 0.3, -13); F(S.crunch(2), t, -11)
    steps(9.1, 10.55, 0.2, -23); F(cluck(2, 540), 9.6, -13); F(S.pop(900, 500, 0.06), FT['gagPeck'], -11); F(S.boing(0.5), FT['gagPeck'] + 0.35, -14)   # just 2
    F(cluck(2), 17.3, -11); F(S.crunch(3), FT['petCrit'], -7); F(S.impact(1.3, 0.9), FT['petCrit'], -6)            # chicken critical
    F(S.bell(700, 0.8), FT['block'], -15); F(S.impact(0.8, 0.6), FT['block'], -12)                                # shield blocks
    F(cluck(1), 28.75, -13); F(S.whoosh(0.35, 700, 3000, 2), FT['dodge'] - 0.15, -10); F(S.boing(0.4), FT['dodge'] + 0.35, -17)   # dodge
    F(S.pop(700, 300), FT['chair'], -9); F(S.whoosh(0.35, 400, 2600, 1.6), FT['throwC'], -8)
    F(S.impact(1.4, 1.0), FT['chairHit'], -4); F(S.crunch(3), FT['chairHit'], -8); F(S.thud(), FT['chairHit'] + 0.75, -10); F(S.thud(0.3), FT['chairHit'] + 1.05, -14)
    F(S.boing(), FT['stun'], -12); F(S.shimmer(1.4), FT['stun'] + 0.1, -16)
    F(S.rumble_rise(1.2), FT['call'] + 0.1, -21); F(S.howl(1.2), 38.8, -13)
    F(S.roar(1.3), FT['fall'] - 0.1, -10); F(S.rumble_rise(1.1), FT['fall'], -7)
    F(S.impact(2.0, 1.4), FT['boom'], -2); F(S.roar(1.6), FT['boom'] + 0.05, -10); F(S.hiss(1.6), FT['boom'] + 0.8, -20)
    for i, t in enumerate((0.9, 1.1, 1.35, 1.6)): F(S.thud(0.25), FT['boom'] + t, -15 - i)                        # rocks landing
    F(S.gong(), FT['reveal'], -14)
    F(S.growl(0.7), 47.1, -13); F(S.rumble_rise(0.7), FT['crit'] - 0.75, -11)
    F(S.water_blast(1.5), FT['crit'] - 0.15, -6); F(S.impact(1.5, 1.0), FT['crit'], -4)
    F(S.impact(0.8, 0.4), FT['two'], -11)                                                                         # HP 2
    steps(51.95, 53.85, 0.24, -21); F(cluck(2), 52.9, -13); F(cluck(1), 53.95, -12)
    F(S.crunch(3), FT['ko'], -6); F(S.impact(1.6, 0.9), FT['ko'], -4); F(S.thud(), FT['koFall'], -7)
    F(S.fanfare(), FT['win'], -8); F(cluck(3), FT['chick'], -9); F(S.pop(), FT['chick'], -12)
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
