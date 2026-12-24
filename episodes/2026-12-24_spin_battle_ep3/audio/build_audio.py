"""Spin Battle EP3: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-24_spin_battle_ep3/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_ep3/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
New chords and hook for this episode, same show style as EP1/EP2. Beat times below mirror wheel_split.js / fight.js; change them together.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-24_spin_battle_ep3'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

WHEEL_LEN, FIGHT_LEN = 47.8, 58.8
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [7.0, 15.9, 23.95, 31.3, 36.6]
STOP_RED = [9.57, 18.31, 26.37, 33.71, 44.5]
STOP_YOU = [11.55, 20.47, 28.17, 35.48, 39.9]
RELEASE, SLAM, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = 0.6, 40.45, 41.4, 42.7, 45.85, 46.75, 4.75
FT = dict(sword1=6.35, dodge=12.95, peel=15.2, peelLand=15.75, slip=17.5, fall=18.7, up=18.95, sword2=24.85, bear=29.0, charge=30.3, throwB=31.75, boom=32.15,
          shatter=36.3, leap=36.75, slam=37.55, water3=42.0, seven=42.85, last=45.55, koFall=46.5, win=47.1, card=48.4, card2=49.65, end=51.25, you=54.35, follow=55.7, make=56.75)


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
    """Game-show groove, 122 BPM, Dm - Bb - F - C with a bouncing hook. Drops out for the banana gag, the slam and the pity spin, builds into FIGHT!"""
    L = int(WHEEL_LEN * S.SR); out = np.zeros(L, dtype=np.float32)
    bpm = 122
    prog = [(38, [62, 65, 69]), (46, [58, 62, 65]), (41, [60, 65, 69]), (48, [60, 64, 67])]
    hookline = [74, None, 77, 74, None, 72, None, 69, 72, None, 74, None, 69, None, 67, None]
    K, H, C, Ho = S.kick(), S.hat(), S.clap(), S.hat(open_=True)
    S.place(out, S.pad([62, 65, 69, 74], 2.5, 1400) * 0.75, 0.0); S.place(out, S.pad([58, 62, 65, 70], 2.6, 1400) * 0.75, 2.35)

    def hook(i, t):
        s = i % 16; ch = prog[(i // 16) % 4][1]
        if s % 8 == 0: S.place(out, K, t, 0.6)
        if s % 4 == 2: S.place(out, H, t, 0.25)
        S.place(out, S.pluck(ch[(s * 5 // 4) % 3] + 12, 0.18, 2200), t, 0.12)
    seq(out, 0.0, 4.0, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.95 + j * (0.95 / 18))
    groove0, groove1 = 5.0, STOP_YOU[4] - 0.05
    gag = (STOP_RED[2] - 0.05, STOP_YOU[2] - 0.02)                             # a banana? drums drop out until the flame sword

    def step(i, t):
        if gag[0] <= t < gag[1]:
            if i % 4 == 0: S.place(out, S.pluck([62, 61, 60, 59][(i // 4) % 4], 0.3, 1200), t, 0.2)
            return
        bar = i // 16; s = i % 16; hot = t > STOP_YOU[2]                       # busier after the flame sword
        root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if hot and s == 10: S.place(out, K, t, 0.5)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if hot and s % 2 == 1: S.place(out, H, t, 0.16)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 5 // 4) % 3] + 12, 0.18, 2600), t, 0.09 if s % 2 else 0.13)
        n = hookline[s]
        if n and bar % 2 == 1: S.place(out, S.pluck(n + (12 if hot else 0), 0.24, 3000), t, 0.15)
    seq(out, groove0, groove1, bpm, step)
    S.place(out, S.brass([62, 65, 69, 74], 0.7, 2600) * 0.4, STOP_YOU[2])      # flame sword!
    # after the slam: tense drone, then the pity spin pulse that grows until Red's wheel stops
    S.place(out, S.pad([50, 57, 62], PITY_SPIN - SLAM + 0.5, 800) * 0.6, SLAM)
    span = STOP_RED[4] - 0.3 - PITY_SPIN

    def pulse(i, t):
        s = i % 16; k = (t - PITY_SPIN) / span
        if s % 4 == 0: S.place(out, K, t, 0.5 + 0.35 * k); S.place(out, S.bass(38, 0.2, 400 + 500 * k), t, 0.4)
        if s % 2 == 1 and k > 0.4: S.place(out, H, t, 0.3 * k)
        if s % 2 == 0: S.place(out, S.pluck([62, 65, 69, 74][(i // 2) % 4] + 12, 0.18, 1600 + 1200 * k), t, 0.12)
    S.place(out, S.pad([57, 62, 65], span + 0.3, 1100) * 0.4, PITY_SPIN)
    seq(out, PITY_SPIN, STOP_RED[4] - 0.3, bpm, pulse)
    S.place(out, S.brass([58, 62, 65, 70], 0.7, 2600) * 0.4, STOP_RED[4])
    b0 = STOP_RED[4] + 0.5

    def build(i, t):
        k = (t - b0) / (FIGHT_T - b0)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(38, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, S.tom(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, b0, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([38, 50, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 152 BPM, Dm - Bb - C - A. Cuts for the slip, freezes after the ice bomb, returns for the comeback, holds its breath at HP 7."""
    L = int(FIGHT_LEN * S.SR); out = np.zeros(L, dtype=np.float32)
    bpm = 152
    prog = [(38, [62, 65, 69]), (46, [58, 62, 65]), (48, [60, 64, 67]), (45, [57, 61, 64])]
    riff = [74, None, 74, 77, None, 74, 72, None, 69, None, 72, 74, None, 69, 67, None]
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()

    def part(t0, t1, hard, lead=False, half=False):
        def step(i, t):
            bar = i // 16; s = i % 16
            root, chord = prog[bar % 4]
            if s % (8 if half else 4) == 0: S.place(out, K, t, 0.85)
            if hard and s in (10,): S.place(out, K, t, 0.6)
            if s in ((8,) if half else (4, 12)): S.place(out, Sn, t, 0.55)
            if s % 2 == 1 or hard: S.place(out, H, t, 0.25 if s % 2 else 0.15)
            if s % 2 == 0: S.place(out, S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5)
            if s == 0: S.place(out, S.brass(chord, 0.35, 2200), t, 0.28)
            if hard and s in (14, 15): S.place(out, S.tom(90 + 15 * (s - 14), 0.2), t, 0.35)
            if lead and riff[s]: S.place(out, S.brass([riff[s]], 0.14, 2600), t, 0.2)
        seq(out, t0, t1, bpm, step)
    part(0.0, FT['slip'] - 0.08, False)
    part(FT['up'] + 0.3, FT['charge'] - 0.08, True)
    # ice bomb: riser, boom, then a frozen pad with slow bells
    S.place(out, S.whoosh(FT['boom'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([50, 57, 61], FT['boom'] - FT['charge'], 900) * 0.6, FT['charge'])
    S.place(out, S.pad([50, 57, 65], FT['shatter'] - FT['boom'], 750) * 0.55, FT['boom'] + 0.1)
    for j, m in enumerate([81, 77, 74, 76, 73]):
        S.place(out, S.bell(S.mtof(m), 1.0), FT['boom'] + 0.7 + j * 0.62, 0.10)
    for j, k in enumerate(np.linspace(0, 1, 12)):
        S.place(out, S.tom(80 + 60 * k, 0.2), 35.3 + j * (0.95 / 12), 0.15 + 0.4 * k)
    part(FT['shatter'], FT['slam'] - 0.05, True)
    part(FT['slam'] + 0.75, FT['seven'] - 0.9, True, lead=True)                # the comeback
    # HP 7: heartbeat until the last sword
    S.place(out, S.pad([50, 57, 61], FT['last'] - FT['seven'] + 0.5, 800) * 0.55, FT['seven'] - 0.6)
    for j in range(4):
        S.place(out, K, FT['seven'] + j * 0.62, 0.8); S.place(out, K, FT['seven'] + 0.18 + j * 0.62, 0.5)
    S.place(out, S.whoosh(0.9, 200, 5000, 2.5) * 0.3, FT['last'] - 0.95)
    # recap: proud major chords
    for j, ch in enumerate([[62, 66, 69, 74], [55, 62, 67, 71], [57, 61, 64, 69]]):
        S.place(out, S.pad(ch, 1.5, 1600) * 0.7, FT['win'] + 0.75 + j * 1.15)
        for q in range(6): S.place(out, S.pluck(ch[q % 4] + 12, 0.28, 2400), FT['win'] + 0.75 + j * 1.15 + q * 0.19, 0.18)
    # outro: warm D - Bm - G - A, soft plucks
    t0 = FT['end'] - 0.1
    oprog = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64], [62, 66, 69]]
    for j in range(5):
        ch = oprog[j]; tt = t0 + j * 1.6
        if tt >= FIGHT_LEN: break
        S.place(out, S.pad(ch, 1.9, 1500) * 0.75, tt)
        for q in range(8):
            if tt + q * 0.2 < FIGHT_LEN: S.place(out, S.pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.2, 0.25)
    out[-int(0.35 * S.SR):] *= np.linspace(1, 0, int(0.35 * S.SR), dtype=np.float32)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.55, -11); P(S.pop(500, 1000), 3.75, -14)           # title
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel_red = PITY_SPIN if k == 4 else T + RELEASE
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(rel_red, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(T + RELEASE + 0.03, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
    P(S.boing(), STOP_RED[0] + 0.05, -14)                                      # a goblin?
    P(S.transform(False), STOP_YOU[0] + 0.02, -11); P(S.howl(1.6), STOP_YOU[0] + 0.15, -13)   # werewolf
    P(S.pop(400, 900), 12.95, -13); P(S.ding(), 14.8, -14); P(S.pop(700, 1300), 14.8, -13)    # 200 -> 170 / 230
    P(S.transform(False), STOP_RED[1] + 0.02, -13); P(S.ice_hit(), STOP_RED[1] + 0.05, -11)   # ice
    P(S.water_blast(0.9), STOP_YOU[1] + 0.05, -16)                             # water
    P(S.impact(0.8, 0.4), 22.2, -13); P(S.ice_hit(0.8, 5), 22.25, -16)         # ice beats water
    P(S.boing(), STOP_RED[2] + 0.05, -13)                                      # banana
    P(S.transform(True), STOP_YOU[2] + 0.02, -9); P(S.flame_sword(1.1), STOP_YOU[2] + 0.05, -9)  # flame sword (rare)
    P(S.impact(0.9, 0.5), 29.1, -11); P(S.roar(0.9), 29.15, -17)               # fire melts ice
    P(S.bark(2), STOP_RED[3] + 0.15, -12)                                      # dog
    P(S.bear_roar(), STOP_YOU[3] + 0.1, -9)                                    # bear
    P(S.whoosh(0.4, 300, 2200, 1.6), STOP_YOU[4] + 0.15, -12); P(S.impact(1.4, 1.0), SLAM, -6); P(S.thud(), SLAM + 0.02, -8)  # ground slam
    P(S.whoosh(0.3, 600, 3000, 2), PITY_SPIN - 0.15, -14)                      # Red's guaranteed spin
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "guaranteed!" stamp
    P(S.transform(True), STOP_RED[4] + 0.02, -9); P(S.rumble_rise(0.8), STOP_RED[4] + 0.1, -13)
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def smack(t, db=-9): F(S.splat(), t - 0.01, db); F(S.pop(900, 300, 0.1), t, db - 5)          # banana slap
    def bite(t, db=-10): F(S.bark(1), t - 0.3, db - 2); F(S.crunch(2), t, db)                     # dog
    def ice(t0, hit, db=-9, seed=3): F(S.whoosh(0.4, 900, 4200, 2), t0, db - 3); F(S.ice_hit(1.2, seed), hit, db); F(S.thud(0.3), hit, db - 4)
    def water(t0, hit, db=-9, dur=0.9): F(S.water_blast(dur), t0, db); F(S.impact(0.7, 0.4), hit, db - 5)
    def sword(hit, db=-6): F(S.flame_sword(), hit - 0.12, db); F(S.impact(1.0, 0.7), hit, db - 1); F(S.hiss(0.9), hit + 0.1, db - 11)
    # R1: dash, a banana for 4, flame sword for 33
    steps(1.35, 2.3, 0.13, -17); F(S.whoosh(0.4, 400, 3000, 1.6), 1.45, -13); F(S.whoosh(0.4, 400, 3000, 1.6), 1.85, -13)
    F(S.whoosh(0.25, 500, 2200, 1.6), 3.42, -14); smack(3.6, -10); F(S.boing(0.5), 4.15, -15)
    F(S.roar(0.9), 5.4, -19); sword(FT['sword1']); F(S.thud(), 6.95, -12)
    # R2: ice (weakness), dog, the goblin dodges the water
    ice(8.15, 8.5, -7); F(S.impact(0.8, 0.4), 9.1, -13); bite(10.95)
    F(S.water_blast(0.9), 12.6, -10); F(S.whoosh(0.5, 500, 3200, 1.8), 12.65, -11); F(S.boing(0.4), FT['dodge'] + 0.05, -14); F(S.thud(0.3), 13.38, -14)
    # R3: banana, peel, slip
    F(S.whoosh(0.25, 500, 2200, 1.6), 14.45, -15); smack(14.65, -13)
    F(S.whoosh(0.35, 800, 3500, 2), FT['peel'], -17); F(S.splat(), FT['peelLand'], -12); steps(16.45, 17.4, 0.19, -16)
    F(S.slip(), FT['slip'], -6); F(S.boing(0.5), FT['slip'] + 0.6, -14); F(S.thud(), FT['fall'], -5)
    # R4
    ice(19.68, 19.95, -9, 4); bite(20.55, -11); water(22.05, 22.35, -8)
    # R5
    F(S.whoosh(0.25, 500, 2200, 1.6), 23.5, -15); smack(23.65, -11); sword(FT['sword2']); F(S.thud(), 25.45, -12)
    # R6: fast exchange, then the bear
    ice(26.05, 26.35, -9, 6); bite(26.95, -11); water(27.55, 27.75, -9, 0.7)
    steps(27.9, 28.6, 0.16, -12); F(S.bear_roar(1.0), 28.15, -7); F(S.whoosh(0.2, 500, 3000, 1.5), 28.88, -10); F(S.impact(1.2, 0.9), FT['bear'], -5); F(S.splat(), FT['bear'], -9); F(S.thud(), 29.8, -8)
    # R7: ice bomb, frozen, shatter, ground slam
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -12); F(S.shimmer(1.2), FT['charge'] + 0.1, -14)
    F(S.whoosh(0.4, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['boom'], -3); F(S.ice_shatter(), FT['boom'] + 0.03, -6); F(S.ice_hit(1.2, 9), FT['boom'] + 0.35, -10)
    F(S.impact(0.8, 0.4), 34.45, -13); F(S.growl(0.7), 35.6, -12)
    F(S.ice_shatter(), FT['shatter'], -5); F(S.howl(0.9), FT['shatter'] + 0.02, -13)
    F(S.whoosh(0.6, 250, 3000, 1.5), FT['leap'], -9); F(S.impact(1.8, 1.3), FT['slam'], -2); F(S.rumble_rise(0.5), FT['slam'], -9); F(S.crunch(4), FT['slam'] + 0.05, -8); F(S.thud(), 38.35, -11)
    F(S.boing(0.6), 38.6, -14); F(S.boing(0.6), 39.4, -13)                                         # dizzy
    # R8, R9
    water(41.8, FT['water3'], -7, 1.0); F(S.impact(0.9, 0.5), FT['seven'], -10)                    # HP 7
    steps(43.5, 43.76, 0.12, -17); smack(43.85, -11); F(S.roar(1.3), 44.3, -14); F(S.rumble_rise(1.1), 44.35, -13)
    sword(FT['last'], -3); F(S.impact(1.8, 1.2), FT['last'], -4); F(S.thud(), FT['koFall'], -7)
    F(S.fanfare(), FT['win'], -7); F(S.howl(1.3), FT['win'] + 0.75, -16); F(S.bear_roar(), 48.0, -17)
    F(S.ice_hit(0.8, 5), FT['card'], -12); F(S.pop(), FT['card'], -12); F(S.roar(0.8), FT['card2'], -14); F(S.impact(0.8, 0.4), FT['card2'], -10)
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
