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

WHEEL_LEN, FIGHT_LEN = 41.8, 53.8
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.55, 12.4, 17.05, 21.85, 27.3]
STOP_RED = [8.91, 14.74, 19.21, 24.34, 33.15]
STOP_YOU = [11.13, 16.29, 20.87, 26.27, 35.32]
RELEASE, PITY, PITY_SPIN, BONUS, BONUS14, MERGE, FIGHT_T, SPLIT = 0.6, 31.14, 31.6, 37.5, 38.44, 39.95, 40.75, 4.3
FT = dict(crit1=2.1, crit2=4.65, crit3=14.4, crit4=35.5, chargeR=22.2, throwR=24.55, boomR=24.9, reveal=27.0, hp25=31.95,
          chargeY=36.9, throwY=39.2, boomY=39.55, koFall=40.55, ko=40.3, win=41.6, first=43.35, end=46.2, you=49.3, follow=50.65, make=51.7)
ARROWS = [(1.85, 2.1), (11.35, 11.6), (17.85, 18.1), (30.15, 30.4)]
HAMMERS = [4.65, 12.35, 19.85, 31.7]
FIRES = [(6.4, 7.0, 6.75), (14.05, 14.95, 14.4), (33.95, 34.65, 34.3)]
ROCKS = [(9.0, 9.4), (15.55, 15.95), (28.3, 28.7)]
DIVES = [(7.0, 7.85), (14.5, 15.2), (34.75, 35.5)]
BITES = [(9.55, 10.4), (15.9, 16.6), (28.6, 29.4)]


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
    """Game-show groove, 120 BPM, C - G - Am - F. Holds its breath before the guaranteed spin, builds into FIGHT!"""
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
    seq(out, 0.0, 3.5, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.55 + j * (0.95 / 18))
    groove0, groove1 = 4.5, 29.5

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
    # nobody has a rare: riser into the GUARANTEED stamp
    S.place(out, S.whoosh(PITY - groove1, 150, 5000, 3) * 0.35, groove1)
    S.place(out, S.pad([57, 60, 63], PITY - groove1 + 0.3, 900) * 0.5, groove1)
    S.place(out, S.brass([57, 60, 64, 69], 0.5, 2400) * 0.35, PITY)
    # pity spin: pulse that grows until the wheel stops
    span = STOP_YOU[4] - 0.3 - PITY_SPIN

    def pulse(i, t):
        s = i % 16; k = (t - PITY_SPIN) / span
        if s % 4 == 0: S.place(out, K, t, 0.5 + 0.35 * k); S.place(out, S.bass(45, 0.2, 400 + 500 * k), t, 0.4)
        if s % 2 == 1 and k > 0.4: S.place(out, H, t, 0.3 * k)
        if s % 2 == 0: S.place(out, S.pluck([57, 60, 64, 69][(i // 2) % 4] + 12, 0.18, 1600 + 1200 * k), t, 0.12)
    S.place(out, S.pad([57, 60, 64], span + 0.3, 1100) * 0.4, PITY_SPIN)
    seq(out, PITY_SPIN, STOP_YOU[4] - 0.3, bpm, pulse)
    S.place(out, S.brass([60, 64, 67, 72], 0.7, 2600) * 0.4, STOP_YOU[4])
    S.place(out, S.brass([57, 60, 64, 69], 0.5, 2400) * 0.3, STOP_RED[4])
    S.place(out, S.pad([60, 64, 67], BONUS - STOP_YOU[4], 1300) * 0.5, STOP_YOU[4] + 0.3)
    S.place(out, S.brass([65, 69, 72], 0.5, 2600) * 0.3, BONUS); S.place(out, S.brass([67, 71, 74], 0.7, 2600) * 0.35, BONUS14)
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - 37.6) / (FIGHT_T - 37.6)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 37.6, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Riser and smoke for each ultimate, a victory lift, warm outro."""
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
    part(0.0, FT['crit3'], False)
    part(FT['crit3'], FT['chargeR'] - 0.08, True)

    def ult(c, b, hush):
        S.place(out, S.whoosh(b - c, 150, 5000, 3) * 0.35, c); S.place(out, S.pad([57, 60, 63], b - c, 900) * 0.6, c)
        for j in range(4): S.place(out, S.tom(80 + 12 * j, 0.25), c + (b - c) * (0.35 + j * 0.15), 0.4)
        S.place(out, S.pad([45, 52, 60], hush - b, 700) * 0.5, b + 0.1)                # only a dark pad while the smoke hides everything
    ult(FT['chargeR'], FT['boomR'], FT['reveal'])
    part(FT['reveal'], FT['chargeY'] - 0.08, True)
    ult(FT['chargeY'], FT['boomY'], FT['win'])
    # victory: bright half-time groove C - F - G - C
    vp = [(48, [60, 64, 67]), (41, [60, 65, 69]), (43, [59, 62, 67]), (48, [60, 64, 72])]
    for j, (root, ch) in enumerate(vp):
        tt = FT['win'] + j * 1.15
        S.place(out, S.brass(ch, 0.7, 2600), tt, 0.3); S.place(out, S.pad(ch, 1.2, 1600) * 0.5, tt); S.place(out, S.bass(root, 0.5), tt, 0.45)
        S.place(out, K, tt, 0.7); S.place(out, Sn, tt + 0.575, 0.35)
        for q in range(4): S.place(out, S.pluck(ch[q % 3] + 12, 0.2, 2600), tt + q * 0.2875, 0.16)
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
    P(S.impact(1.0, 0.5), 2.5, -11); P(S.pop(500, 1000), 3.32, -14)           # title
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
        if k in (1, 3): P(S.transform(False), STOP_RED[k] + 0.02, -13); P(S.transform(False), STOP_YOU[k] + 0.02, -12)
        if k == 4: P(S.transform(True), STOP_RED[k] + 0.02, -10); P(S.transform(True), STOP_YOU[k] + 0.02, -9)
    P(S.boing(), STOP_RED[0] + 0.05, -15); P(S.boing(), STOP_YOU[0] + 0.05, -14)          # both just human
    P(S.hiss(0.9), STOP_RED[1] + 0.05, -17)                                              # fire
    P(S.thud(), STOP_YOU[1] + 0.05, -10); P(S.crunch(2), STOP_YOU[1] + 0.12, -16)          # rocks
    P(S.whoosh(0.18, 1500, 5000, 2), STOP_RED[2] + 1.12, -15)                             # bow twang
    P(S.impact(0.9, 0.5), STOP_YOU[2] + 0.1, -10)                                         # giant hammer
    P(S.screech(0.6), STOP_RED[3] + 0.1, -17)                                             # eagle
    P(S.howl(), STOP_YOU[3] + 0.2, -15)                                                   # wolf
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)                   # "guaranteed!" stamp
    P(S.rumble_rise(0.8), STOP_RED[4] + 0.1, -15); P(S.rumble_rise(0.8), STOP_YOU[4] + 0.1, -13)
    P(S.magic_sweep(0.9), BONUS - 0.05, -12); P(S.impact(0.9, 0.5), BONUS14, -10)          # open viewer bonus
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    steps(0.1, 0.9, 0.21, -19); steps(3.05, 4.05, 0.19, -17); steps(18.5, 19.25, 0.19, -17); steps(30.6, 31.1, 0.19, -17); steps(11.65, 11.9, 0.15, -18)
    for i, (a, b) in enumerate(ARROWS): F(S.pop(700, 200, 0.12), a, -11); F(S.whoosh(0.25, 1500, 5000, 2), a, -11); F(S.thud(), b, -8)
    F(S.impact(1.2, 0.7), FT['crit1'], -7)
    for h in HAMMERS: F(S.whoosh(0.4, 200, 1800, 1.4), h - 0.38, -10); F(S.impact(1.5, 0.9), h, -4 if h in (4.65, 31.7) else -7); F(S.thud(), h + 0.02, -6)
    for i, (a, e, hit) in enumerate(FIRES): F(S.whoosh(e - a + 0.4, 250, 1400, 1.2), a, -8 if i == 1 else -11); F(S.hiss(e - a + 0.4), a, -13); F(S.impact(0.9, 0.5), hit, -7 if i == 1 else -12)
    for a, b in ROCKS: F(S.whoosh(0.4, 200, 1500, 1.4), a, -11); F(S.impact(0.8, 0.5), b, -9); F(S.crunch(2), b, -12)
    for i, (a, b) in enumerate(DIVES): F(S.screech(0.6), a, -16); F(S.whoosh(0.6, 400, 3000, 1.6), a + 0.2, -12); F(S.crunch(1), b, -9); F(S.thud(), b, -9 if i < 2 else -6)
    F(S.impact(1.2, 0.7), FT['crit4'], -7)
    for a, b in BITES: F(S.growl(0.5), a, -15); F(S.bark(1), b - 0.3, -13); F(S.crunch(2), b, -9)
    for c, th, b in ((FT['chargeR'], FT['throwR'], FT['boomR']), (FT['chargeY'], FT['throwY'], FT['boomY'])):
        F(S.rumble_rise(th - c), c, -9); F(S.shimmer(1.0), c + 0.1, -16); F(S.whoosh(0.35, 300, 2500, 1.4), th, -9); F(S.impact(1.8, 1.2), b, -3)
    F(S.roar(1.4), FT['boomR'] + 0.1, -14); F(S.hiss(1.6), FT['boomR'] + 0.7, -20); F(S.crunch(3), FT['boomY'] + 0.05, -9)
    F(S.shimmer(0.9), FT['reveal'] + 0.2, -14); F(S.impact(0.8, 0.4), FT['hp25'], -12)
    F(S.thud(), FT['koFall'], -5); F(S.gong(), FT['ko'], -12)
    F(S.fanfare(), FT['win'], -7); F(S.howl(), FT['win'] + 0.7, -18); F(S.pop(), FT['first'], -11); F(S.shimmer(1.4), FT['first'] + 0.1, -14)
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
