"""Spin Battle EP2: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-17_spin_battle_ep2/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_ep2/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Same music style as EP1. Beat times below mirror wheel_split.js / fight.js; change them together.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-17_spin_battle_ep2'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

WHEEL_LEN, FIGHT_LEN = 42.9, 56.4
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [7.0, 12.85, 17.7, 23.65, 28.4]
STOP_RED = [9.51, 15.19, 20.12, 26.06, 31.76]
STOP_YOU = [11.86, 16.99, 22.92, 27.82, 39.66]
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = 0.6, 36.15, 37.9, 40.95, 41.85, 4.75
FT = dict(poison1=6.35, crit=17.5, slap=20.9, peel1=23.75, peel1Land=24.3, slip1=26.0, fall1=27.2, up1=27.8,
          charge=30.5, throwB=31.6, boom=31.9, reveal=34.0, peel2=35.85, peel2Land=36.35, slip2=37.3, fall2=38.0,
          two=40.25, ko=42.25, koFall=43.0, win=43.9, card=45.2, unused=47.2, end=48.85, you=51.95, follow=53.3, make=54.35)


def blank():
    return np.zeros(N, dtype=np.float32)


# ================================================================ narration
def build_narration():
    js = ROOT / 'engine/episodes/spin_battle_ep2/vo_cues.js'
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
    groove0, groove1 = 5.0, 31.0
    gag = (STOP_YOU[2] - 0.05, ROUND_START[3])                                 # both got a banana: drums drop out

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
    # legendary: riser, then a tense drone while Red's luck sinks in
    S.place(out, S.whoosh(STOP_RED[4] - groove1 + 0.1, 150, 5000, 3) * 0.35, groove1)
    S.place(out, S.brass([57, 60, 64, 69], 0.9, 2400) * 0.35, STOP_RED[4])
    S.place(out, S.pad([57, 60, 63], PITY_SPIN - STOP_RED[4] + 0.4, 900) * 0.6, STOP_RED[4])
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
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - 40.2) / (FIGHT_T - 40.2)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 40.2, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts for both banana slips, holds its breath for the bomb smoke and HP 2, warm outro."""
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
    part(FT['crit'], FT['slip1'] - 0.08, True)
    part(FT['up1'], FT['charge'] - 0.08, True)
    # ultimate: riser, boom, then only a dark pad while the smoke hides Red
    S.place(out, S.whoosh(FT['boom'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([57, 60, 63], FT['boom'] - FT['charge'], 900) * 0.6, FT['charge'])
    S.place(out, S.pad([45, 52, 60], FT['reveal'] - FT['boom'], 700) * 0.5, FT['boom'] + 0.1)
    part(FT['reveal'], FT['slip2'] - 0.08, True)
    part(FT['fall2'] + 0.4, FT['two'] - 0.05, True)
    # HP 2: heartbeat
    S.place(out, S.pad([57, 60, 63], FT['ko'] - FT['two'], 800) * 0.55, FT['two'])
    for j in range(3):
        S.place(out, K, FT['two'] + 0.1 + j * 0.65, 0.8); S.place(out, K, FT['two'] + 0.28 + j * 0.65, 0.5)
    # the unused second form: mysterious shimmer chord under the line
    S.place(out, S.pad([57, 64, 69, 72], 2.0, 1500) * 0.8, FT['card'] + 0.4); S.place(out, S.pad([53, 60, 65, 69], 1.9, 1500) * 0.8, FT['card'] + 2.1)
    for q in range(16):
        S.place(out, S.pluck([69, 72, 76, 81][q % 4], 0.3, 2400), FT['card'] + 0.4 + q * 0.2, 0.2)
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
        T = ROUND_START[k]; rel_you = PITY_SPIN if k == 4 else T + RELEASE + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(T + RELEASE, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        if k != 2: P(S.transform(k == 0), STOP_RED[k] + 0.02, -10 if k == 0 else -12)
        if k in (1, 3): P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(S.screech(0.6), STOP_RED[0] + 0.25, -19)                                 # vampire bat
    P(S.boing(), STOP_YOU[0] + 0.05, -14)                                      # ...just a human
    P(S.hiss(0.9), STOP_RED[1] + 0.05, -16)                                    # poison
    P(S.water_blast(0.9), STOP_YOU[1] + 0.05, -16)                             # water
    P(S.boing(), STOP_RED[2] + 0.05, -14)                                      # banana
    P(S.sad_trombone(), STOP_YOU[2] + 0.1, -14)                                # banana again
    P(S.bark(2), STOP_RED[3] + 0.15, -12)                                      # dog
    P(S.croak(2), STOP_YOU[3] + 0.1, -11)                                      # frog
    P(S.magic_sweep(1.1), STOP_RED[4] - 0.15, -8); P(S.transform(True), STOP_RED[4] + 0.02, -8); P(S.gong(), STOP_RED[4], -13)  # LEGENDARY
    P(S.whoosh(0.3, 600, 3000, 2), PITY_SPIN - 0.15, -14)                      # the viewer's guaranteed spin
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "guaranteed!" stamp
    P(S.transform(True), STOP_YOU[4] + 0.02, -9); P(S.rumble_rise(0.8), STOP_YOU[4] + 0.1, -13)
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def smack(t, db=-9): F(S.splat(), t - 0.01, db); F(S.pop(900, 300, 0.1), t, db - 5)          # banana slap
    def bite(t, db=-10): F(S.bark(1), t - 0.3, db - 2); F(S.crunch(2), t, db)                     # dog
    def poison(t0, hit, db=-12): F(S.hiss(0.9), t0, db); F(S.whoosh(0.4, 500, 1800, 2), t0, db - 2); F(S.splat(), hit, db + 1)
    def tick(t): F(S.pop(420, 160, 0.14), t, -13); F(S.hiss(0.35), t, -21)                        # poison damage
    steps(0.4, 2.2, 0.21, -19); F(S.whoosh(0.5, 300, 2200, 1.4), 1.9, -13)
    smack(2.95); smack(3.75); F(S.boing(0.5), 4.45, -17)
    F(S.whoosh(0.35, 500, 2200, 1.6), 5.55, -15)
    poison(FT['poison1'], 6.75)
    bite(10.1); F(S.magic_sweep(0.8), 10.95, -15)                                                  # drains blood
    F(S.water_blast(1.1), 12.58, -9); F(S.impact(0.8, 0.4), 13.0, -13)
    F(S.croak(1), 13.45, -13); F(S.splat(), 13.75, -13); tick(14.15)
    smack(14.8); smack(15.3); tick(15.7); F(S.whoosh(0.3, 500, 2200, 1.6), 15.85, -16)
    poison(16.18, 16.4); bite(17.0)
    F(S.water_blast(1.5), 17.42, -7); F(S.impact(1.5, 1.0), FT['crit'], -5); F(S.thud(), 18.5, -12)  # critical
    F(S.croak(1), 20.45, -11); F(S.whoosh(0.18, 1200, 4000, 2), 20.75, -15); F(S.splat(), FT['slap'], -10); F(S.boing(0.5), 21.5, -15)
    tick(22.2); smack(23.0)
    F(S.whoosh(0.35, 800, 3500, 2), FT['peel1'], -14); F(S.splat(), FT['peel1Land'], -12)
    steps(24.95, 25.95, 0.19, -16)
    F(S.slip(), FT['slip1'], -6); F(S.boing(0.5), FT['slip1'] + 0.6, -14); F(S.thud(), FT['fall1'], -5); tick(27.75)
    poison(28.25, 28.5); bite(29.1)
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -9); F(S.shimmer(1.0), FT['charge'] + 0.1, -16)
    F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['boom'], -3); F(S.roar(1.4), FT['boom'] + 0.1, -14); F(S.hiss(1.6), FT['boom'] + 0.7, -20)
    F(S.growl(0.7), FT['reveal'], -13)                                                             # still standing
    tick(35.0); smack(35.4)
    F(S.whoosh(0.35, 800, 3500, 2), FT['peel2'], -14); F(S.splat(), FT['peel2Land'], -12)
    steps(36.5, 37.25, 0.19, -16)
    F(S.slip(), FT['slip2'], -5); F(S.boing(0.5), FT['slip2'] + 0.4, -13); F(S.thud(), FT['fall2'], -4); tick(38.25)
    poison(38.7, 38.9)
    F(S.impact(0.8, 0.4), FT['two'], -12)                                                          # HP 2
    F(S.bark(2), 41.7, -11); F(S.crunch(3), FT['ko'], -6); F(S.impact(1.6, 0.8), FT['ko'], -5); F(S.thud(), FT['koFall'], -7)
    F(S.fanfare(), FT['win'], -7); F(S.bark(2, 480), 44.75, -16)
    F(S.pop(), FT['card'], -11); F(S.shimmer(1.6), FT['card'] + 0.1, -13); F(S.impact(0.8, 0.4), FT['unused'], -10)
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
