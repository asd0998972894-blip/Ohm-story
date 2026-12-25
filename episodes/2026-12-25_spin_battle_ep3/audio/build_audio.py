"""Spin Battle EP3: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-25_spin_battle_ep3/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_ep3/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Same music style as EP1/EP2. All beat times are read from engine/episodes/spin_battle_ep3/beats.js.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-25_spin_battle_ep3'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

BEATS = json.loads(subprocess.check_output(['node', '-e', f"import('{(ROOT / 'engine/episodes/spin_battle_ep3/beats.js').as_posix()}').then(m=>console.log(JSON.stringify(m)))"]))
W, FT = BEATS['W'], BEATS['T']
WHEEL_LEN, FIGHT_LEN = W['DUR'], FT['dur']
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)
ROUND_START, STOP_RED, STOP_YOU = W['START'], W['STOP_R'], W['STOP_V']
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = W['RELEASE'], W['PITY_SPIN'], W['PITY'], W['MERGE'], W['FIGHT'], W['SPLIT_IN'][1]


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the legendary reveal and the pity spin, builds into FIGHT!"""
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
    seq(out, 0.0, 4.0, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.95 + j * (0.95 / 18))
    groove0, groove1 = 5.0, PITY_SPIN - 0.5
    gag = (19.4, ROUND_START[2])                                            # "wait... lightning shocks water": drums drop out

    def step(i, t):
        if gag[0] <= t < gag[1]: return
        bar = i // 16; s = i % 16
        root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    seq(out, groove0, groove1, bpm, step)
    # pity spin: pulse that grows until the wheel stops
    span = STOP_YOU[4] - PITY_SPIN

    def pulse(i, t):
        s = i % 16; k = (t - PITY_SPIN) / span
        if s % 4 == 0: S.place(out, K, t, 0.5 + 0.35 * k); S.place(out, S.bass(45, 0.2, 400 + 500 * k), t, 0.4)
        if s % 2 == 1 and k > 0.4: S.place(out, H, t, 0.3 * k)
        if s % 2 == 0: S.place(out, S.pluck([57, 60, 64, 69][(i // 2) % 4] + 12, 0.18, 1600 + 1200 * k), t, 0.12)
    S.place(out, S.pad([57, 60, 64], span + 0.3, 1100) * 0.4, PITY_SPIN)
    seq(out, PITY_SPIN, STOP_YOU[4] - 0.05, bpm, pulse)
    S.place(out, S.brass([57, 60, 64, 69], 0.6, 2400) * 0.3, STOP_RED[4])
    S.place(out, S.brass([60, 64, 67, 72], 0.7, 2600) * 0.4, STOP_YOU[4])
    # drums build into FIGHT!
    T = S.tom; B0 = W["TWINS"] + 0.6

    def build(i, t):
        k = (t - B0) / (FIGHT_T - B0)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, B0, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Lifts at the frog duel, holds its breath for both power bombs, warm outro."""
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
    part(0.0, FT['zap1'] - 0.05, False)
    part(FT['zap1'], 13.7, True)
    for q in range(12):                                                        # frog duel: only a cheeky pluck line
        S.place(out, S.pluck([57, 60, 57, 64][q % 4] + 12, 0.2, 2200), 13.8 + q * 0.3, 0.35)
        if q % 2 == 0: S.place(out, S.bass(45, 0.2, 600), 13.8 + q * 0.3, 0.4)
    part(17.5, FT['chargeR'] - 0.08, True)
    # Red's bomb: riser, boom, then only a dark pad while the smoke hides the viewer
    S.place(out, S.whoosh(FT['boomR'] - FT['chargeR'], 150, 5000, 3) * 0.35, FT['chargeR'])
    S.place(out, S.pad([57, 60, 63], FT['boomR'] - FT['chargeR'], 900) * 0.6, FT['chargeR'])
    S.place(out, S.pad([45, 52, 60], FT['reveal'] - FT['boomR'], 700) * 0.5, FT['boomR'] + 0.1)
    part(FT['reveal'], 37.9, True)
    # both nearly down: heartbeat, then the viewer's own riser
    S.place(out, S.pad([57, 60, 63], FT['chargeY'] - 37.9, 800) * 0.55, 37.9)
    for j in range(3):
        S.place(out, K, 38.0 + j * 0.7, 0.8); S.place(out, K, 38.18 + j * 0.7, 0.5)
    S.place(out, S.whoosh(FT['ko'] - FT['chargeY'], 150, 6000, 3) * 0.4, FT['chargeY'])
    S.place(out, S.pad([57, 60, 64, 69], FT['ko'] - FT['chargeY'], 1300) * 0.6, FT['chargeY'])
    # winner: bright hold under the last line
    S.place(out, S.pad([60, 64, 67, 72], 2.3, 1700) * 0.8, FT['win'] + 0.1); S.place(out, S.pad([53, 60, 65, 69], 2.2, 1700) * 0.8, FT['card'] + 1.0)
    for q in range(18):
        S.place(out, S.pluck([72, 76, 79, 84][q % 4], 0.3, 2400), FT['win'] + 0.3 + q * 0.2, 0.2)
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
def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.55, -11); P(S.pop(500, 1000), 3.75, -14)           # title
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel = PITY_SPIN if k == 4 else T + RELEASE; rel_you = rel + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(rel, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        if k != 4: P(S.transform(False), STOP_RED[k] + 0.02, -12); P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(S.pop(500, 1000), W['BONUS'], -12); P(S.shimmer(0.8), W['BONUS'] + 0.05, -17)                # +14% badge
    P(S.water_blast(0.9), STOP_RED[1] + 0.05, -16); P(S.zap(0.9), STOP_YOU[1] + 0.05, -13)         # water | lightning
    P(S.thud(), STOP_RED[2] + 0.1, -11); P(S.whoosh(0.3, 1200, 4500, 2), STOP_YOU[2] + 0.05, -13)  # hammer | spear
    P(S.croak(2), STOP_RED[3] + 0.1, -11); P(S.croak(2), STOP_YOU[3] + 0.1, -11)                   # frog | frog
    P(S.whoosh(0.3, 600, 3000, 2), PITY_SPIN - 0.15, -14)                                          # the guaranteed spin
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)                          # "guaranteed!" stamp
    P(S.transform(True), STOP_RED[4] + 0.02, -10); P(S.transform(True), STOP_YOU[4] + 0.02, -9); P(S.rumble_rise(0.8), STOP_YOU[4] + 0.1, -13)
    P(S.boing(), W['TWINS'], -14)                                                                  # twins!
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def spear(t): F(S.whoosh(0.22, 1200, 4500, 2), t - 0.2, -13); F(S.thud(0.2), t, -9); F(S.pop(1400, 500, 0.08), t, -13)
    def hammer(t): F(S.whoosh(0.35, 250, 1200, 1.6), t - 0.32, -12); F(S.impact(0.8, 0.5), t, -9); F(S.thud(), t, -8)
    def bolt(t0, hit, big=0): F(S.zap(0.8), t0, -11); F(S.zap(1.5, 5), hit, -6 + big); F(S.impact(1.0, 0.6), hit, -9 + big)
    def water(t0, hit, db=-9): F(S.water_blast(1.1), t0, db); F(S.impact(0.8, 0.4), hit, -13); F(S.zap(1.0, 9), hit + 0.1, -14)
    def frog(t): F(S.croak(1), t - 0.6, -13); F(S.whoosh(0.18, 1200, 4000, 2), t - 0.15, -15); F(S.splat(), t, -11)
    steps(0.4, 2.2, 0.21, -19); F(S.whoosh(0.5, 300, 2200, 1.4), 1.9, -13)
    spear(FT['spear1']); hammer(FT['ham1']); F(S.whoosh(0.35, 500, 2200, 1.6), 5.55, -15)
    bolt(FT['bolt1'], FT['zap1']); frog(FT['frogY1']); water(FT['water1'], FT['wet1']); frog(FT['frogR1'])
    F(S.croak(1), 15.75, -13); F(S.splat(), FT['duel1'], -9); F(S.boing(0.4), FT['duel1'] + 0.05, -16); F(S.splat(), FT['duel2'], -9); F(S.boing(0.4), FT['duel2'] + 0.05, -16)
    F(S.whoosh(0.4, 300, 2200, 1.4), 17.45, -14); spear(FT['spear2']); hammer(FT['ham2']); F(S.impact(0.7, 0.4), 20.0, -9); F(S.ding(), 20.0, -15)   # clash
    F(S.whoosh(0.35, 500, 2200, 1.6), 20.5, -15); bolt(FT['bolt2'], FT['zap2']); frog(FT['frogY2']); water(FT['water2'], FT['wet2']); frog(FT['frogR2'])
    F(S.whoosh(0.4, 300, 2200, 1.4), 25.4, -14); spear(FT['spear3']); F(S.whoosh(0.35, 500, 2200, 1.6), 26.5, -15); F(S.thud(0.3), 27.05, -13)
    # Red's water bomb
    F(S.rumble_rise(FT['throwR'] - FT['chargeR']), FT['chargeR'], -9); F(S.shimmer(1.0), FT['chargeR'] + 0.1, -16); F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwR'], -9)
    F(S.impact(1.8, 1.2), FT['boomR'], -3); F(S.water_blast(1.6), FT['boomR'], -7); F(S.zap(1.0, 9), FT['boomR'] + 0.2, -14); F(S.shimmer(0.8), FT['reveal'], -14)
    F(S.zap(0.6, 11), 34.2, -12); bolt(FT['bolt3'], FT['zap3'], 1); F(S.thud(), FT['zap3'], -8); frog(FT['frogY3']); water(FT['water3'], FT['wet3'], -10); frog(FT['frogR3'])
    # the viewer's lightning bomb
    F(S.rumble_rise(FT['throwY'] - FT['chargeY']), FT['chargeY'], -8); F(S.zap(1.6, 7), FT['chargeY'] + 0.5, -15); F(S.shimmer(1.0), FT['chargeY'] + 0.1, -16); F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwY'], -8)
    F(S.impact(1.9, 1.3), FT['ko'], -2); F(S.zap(1.6, 5), FT['ko'], -5); F(S.thud(), FT['koFall'], -5)
    F(S.fanfare(), FT['win'], -7); F(S.croak(2), FT['win'] + 0.9, -16)
    F(S.pop(), FT['card'], -11); F(S.shimmer(1.6), FT['card'] + 0.1, -13); F(S.impact(0.8, 0.4), FT['card2'], -10)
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
