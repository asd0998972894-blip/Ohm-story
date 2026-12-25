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

WHEEL_LEN, FIGHT_LEN = 39.2, 50.0
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.45, 11.85, 16.85, 23.2, 30.8]
STOP_RED = [8.84, 14.38, 19.29, 25.45, 33.9]
STOP_YOU = [10.95, 16.06, 22.01, 27.52, 35.99]
RELEASE, MERGE, FIGHT_T, SPLIT = 0.6, 37.35, 38.2, 4.3
FT = dict(dodge=10.7, heal1=13.3, heal2=19.7, charge=22.2, ult=24.35, ultEnd=26.0, crit=30.6, nine=31.7, ko=35.6, koFall=36.4,
          win=36.9, card=38.2, who=40.75, end=42.5, you=45.6, follow=46.95, make=48.0)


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drums drop out for the hammer joke, a bright lift for the unicorn, builds into FIGHT!"""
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
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.6 + j * (0.95 / 18))
    groove0, groove1 = 4.6, 36.2
    gag = (STOP_YOU[2] - 0.05, ROUND_START[3])                                 # both got the same hammer: drums drop out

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
    # rare unicorn: a warm shimmer chord on top of the groove
    S.place(out, S.pad([72, 76, 79, 84], 2.6, 2200) * 0.55, STOP_YOU[3])
    for q in range(12):
        S.place(out, S.pluck([72, 76, 79, 84][q % 4] + 12, 0.3, 3000), STOP_YOU[3] + 0.1 + q * 0.125, 0.16)
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - groove1) / (FIGHT_T - groove1)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, groove1, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Softens for the unicorn heals, riser into the rapid punches, holds its breath at HP 9, warm outro."""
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
    part(0.0, FT['heal1'] - 0.05, False)
    S.place(out, S.pad([69, 72, 76, 81], 1.3, 2000) * 0.6, FT['heal1'])                      # unicorn: the drums stop for a breath
    for q in range(8): S.place(out, S.pluck([69, 72, 76, 81][q % 4] + 12, 0.3, 2800), FT['heal1'] + q * 0.14, 0.18)
    part(14.5, FT['charge'] - 0.08, True)
    S.place(out, S.pad([69, 72, 76, 81], 0.8, 2000) * 0.35, FT['heal2'])
    # ultimate: riser, then full speed
    S.place(out, S.whoosh(FT['ult'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([57, 60, 63], FT['ult'] - FT['charge'], 900) * 0.6, FT['charge'])
    part(FT['ult'] - 0.05, FT['ultEnd'], True)
    S.place(out, S.pad([45, 52, 57], 28.05 - FT['ultEnd'], 700) * 0.55, FT['ultEnd'])         # Red still stands
    S.place(out, S.bass(33, 1.2, 500), FT['ultEnd'] + 0.95, 0.5)
    part(28.05, FT['crit'] - 0.05, True)
    # HP 9: heartbeat over a dark pad until the last dive
    S.place(out, S.pad([57, 60, 63], FT['ko'] - FT['crit'] - 0.3, 800) * 0.55, FT['crit'] + 0.3)
    for j in range(5):
        S.place(out, K, FT['nine'] + 0.1 + j * 0.75, 0.8); S.place(out, K, FT['nine'] + 0.28 + j * 0.75, 0.5)
    # Red wins: heavy half-time groove under the question
    for j in range(9):
        t = FT['card'] + j * 0.48; root = [45, 41, 43][(j // 4) % 3]
        if t < FT['end'] - 0.3:
            S.place(out, K if j % 2 == 0 else Sn, t, 0.6 if j % 2 == 0 else 0.4); S.place(out, S.bass(root, 0.4, 700), t, 0.45)
    S.place(out, S.pad([57, 60, 64], 2.0, 1300) * 0.6, FT['card']); S.place(out, S.pad([53, 57, 60], 2.0, 1300) * 0.6, FT['card'] + 1.95)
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
    P(S.impact(1.0, 0.5), 2.45, -11); P(S.pop(500, 1000), 3.2, -14)           # title
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel_you = T + RELEASE + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(T + RELEASE, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        P(S.transform(k == 1), STOP_RED[k] + 0.02, -11)
        if k != 2: P(S.transform(k == 3), STOP_YOU[k] + 0.02, -11)
    P(S.howl(), STOP_RED[0] + 0.2, -15)                                        # werewolf
    P(S.boing(), STOP_YOU[0] + 0.05, -14)                                      # ...a goblin
    P(S.rumble_rise(0.8), STOP_RED[1] + 0.05, -13)                             # darkness
    P(S.roar(0.8), STOP_YOU[1] + 0.05, -17); P(S.hiss(0.8), STOP_YOU[1] + 0.05, -19)   # fire
    P(S.impact(0.8, 0.4), STOP_RED[2] + 0.05, -11)                             # hammer
    P(S.impact(0.8, 0.4), STOP_YOU[2] + 0.05, -13); P(S.boing(), STOP_YOU[2] + 0.35, -14)   # the same hammer
    P(S.screech(0.6), STOP_RED[3] + 0.15, -17)                                 # eagle
    P(S.magic_sweep(1.1), STOP_YOU[3] - 0.1, -9); P(S.shimmer(1.6), STOP_YOU[3] + 0.1, -13)   # UNICORN
    P(S.impact(1.2, 0.8), STOP_RED[4] + 0.08, -7)                              # Red jumps and lands on it
    for j in range(8): P(S.thud(0.12), STOP_YOU[4] + 0.05 + j * 0.11, -13)     # rapid punches
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def slam(t, db=-7): F(S.whoosh(0.28, 400, 2200, 1.6), t - 0.24, db - 6); F(S.impact(0.8, 0.5), t, db); F(S.thud(0.2), t, db)   # hammer
    def fire(t0, hit, db=-13): F(S.whoosh(0.5, 300, 2400, 1.4), t0, db + 2); F(S.hiss(0.7), t0, db - 4); F(S.impact(0.6, 0.3), hit, db + 2)
    def dark(t0, hit, db=-13): F(S.whoosh(0.5, 150, 900, 1.6), t0, db + 3); F(S.zap(), t0 + 0.05, db - 5); F(S.impact(0.7, 0.4), hit, db + 3)
    def drain(t, db=-15): F(S.magic_sweep(0.7), t, db)
    def dive(t, db=-13): F(S.screech(0.45), t - 0.55, db - 4); F(S.whoosh(0.4, 600, 3500, 2), t - 0.32, db)
    def eagle(t): dive(t); F(S.crunch(1), t, -9); F(S.thud(0.2), t, -9)
    def heal(t, db=-12): F(S.shimmer(1.1), t, db); F(S.magic_sweep(0.8), t - 0.1, db - 3)
    steps(0.35, 2.1, 0.21, -18); F(S.whoosh(0.5, 300, 2200, 1.4), 1.8, -14)
    slam(2.55); slam(4.1, -5); F(S.whoosh(0.35, 500, 2200, 1.6), 5.2, -15)
    fire(6.05, 6.2); dark(7.3, 7.45); drain(7.95)
    dive(FT['dodge'], -10); F(S.whoosh(0.3, 900, 4000, 2), FT['dodge'], -12); F(S.boing(0.5), FT['dodge'] + 0.15, -15)
    steps(12.0, 12.35, 0.12, -17); slam(12.5); heal(FT['heal1']); steps(14.45, 14.8, 0.12, -17); slam(15.0, -6)
    fire(15.62, 15.75); dark(16.37, 16.5); drain(16.7, -18); eagle(17.2); slam(17.95); slam(18.6, -6)
    fire(19.27, 19.4); heal(FT['heal2'], -14); dark(20.57, 20.7); drain(20.9, -18); eagle(21.4)
    F(S.rumble_rise(FT['ult'] - FT['charge']), FT['charge'], -9); F(S.whoosh(0.35, 300, 2500, 1.4), 23.85, -10)
    for t in np.arange(24.35, 25.95, 0.083): F(S.thud(0.1), t, -14)                                # flurry
    for h in (24.5, 25.1, 25.75): F(S.impact(0.7, 0.5), h, -6); F(S.crunch(1), h, -12)
    F(S.growl(0.8), 26.9, -11); steps(28.05, 28.35, 0.12, -17); slam(28.5, -6)
    fire(29.22, 29.35); F(S.rumble_rise(0.8), 29.75, -10)
    dark(30.45, FT['crit'], -9); F(S.impact(1.6, 1.0), FT['crit'], -4); drain(31.05, -14); F(S.thud(), 31.6, -10)   # critical
    F(S.impact(0.8, 0.4), 33.4, -12)                                                               # HP 9
    dive(FT['ko'], -8); F(S.crunch(3), FT['ko'], -7); F(S.impact(1.6, 0.8), FT['ko'], -4); F(S.thud(), FT['koFall'], -6)
    F(S.fanfare(), FT['win'], -7); F(S.howl(), 37.75, -17)
    F(S.pop(), FT['card'], -11); F(S.impact(0.8, 0.4), FT['who'], -10)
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
