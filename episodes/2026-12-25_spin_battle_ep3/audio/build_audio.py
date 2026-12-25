"""Spin Battle EP3: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-25_spin_battle_ep3/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_ep3/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Same music style as EP1. Beat times below mirror wheel_split.js / fight.js; change them together.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-25_spin_battle_ep3'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

WHEEL_LEN, FIGHT_LEN = 41.95, 57.1
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.7, 13.2, 22.2, 27.9, 33.4]
STOP_RED = [10.3, 15.77, 25.26, 30.63, 36.64]
STOP_YOU = [12.38, 21.28, 26.93, 32.27, 38.56]
RELEASE, WAIT_SPIN, MERGE, FIGHT_T, SPLIT = 0.6, 18.9, 40.0, 40.9, 4.4      # WAIT_SPIN: the viewer's round-2 spin waits for the legendary
FT = dict(stop=1.2, peck=7.45, resume=9.0, flame=10.05, eagle1=14.84, crit1=18.18, crit2=20.0, lift=25.2, throwC=26.0, chair=26.4,
          wake=29.7, hp18=37.77, hp1=40.7, swoop=42.5, ko=43.35, koFall=44.05, win=44.5, card=47.1, unused=47.95, end=49.5, you=52.6, follow=53.95, make=55.03)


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
    """Game-show groove, 120 BPM, C - G - Am - F. Stops for the legendary time stop, builds into FIGHT!"""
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
    groove0, groove1 = 4.8, 39.1
    gag = (STOP_RED[1] - 0.6, WAIT_SPIN)                                      # LEGENDARY time stop: the drums stand still too
    chair = (STOP_RED[4] - 0.05, STOP_RED[4] + 0.75)                          # ...and a beat of silence for the chair

    def step(i, t):
        if gag[0] <= t < gag[1] or chair[0] <= t < chair[1]: return
        bar = i // 16; s = i % 16
        root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    seq(out, groove0, groove1, bpm, step)
    # legendary: riser, stab, then a tense drone with a clock ticking until the viewer's wheel spins
    S.place(out, S.whoosh(0.9, 150, 5000, 3) * 0.35, STOP_RED[1] - 0.85)
    S.place(out, S.brass([57, 60, 64, 69], 0.9, 2400) * 0.35, STOP_RED[1])
    S.place(out, S.pad([57, 60, 63], WAIT_SPIN - STOP_RED[1] + 0.3, 900) * 0.6, STOP_RED[1])
    S.place(out, S.brass([60, 64, 67, 72], 0.7, 2600) * 0.4, STOP_YOU[4])
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - 39.1) / (FIGHT_T - 39.1)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 39.1, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Freezes with the time stop, drops out for the chair gag, holds its breath at HP 18 and HP 1, warm outro."""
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
    part(0.0, FT['stop'] - 0.05, False)
    # time stands still: a cold drone and a slow pulse until the clock runs again
    S.place(out, S.pad([45, 52, 57], 4.2, 700) * 0.5, FT['stop'] + 0.05); S.place(out, S.pad([57, 60, 63], 4.0, 900) * 0.5, 5.0)
    for j in range(6):
        S.place(out, K, 2.0 + j * 1.0, 0.45)
    part(FT['resume'], FT['crit1'], False)
    part(FT['crit1'], FT['lift'] - 0.1, True)
    S.place(out, S.whoosh(FT['chair'] - FT['lift'], 150, 5000, 3) * 0.3, FT['lift']); S.place(out, S.pad([57, 60, 63], FT['wake'] - FT['lift'], 900) * 0.5, FT['lift'])   # chair gag: no drums
    for q in range(8):
        S.place(out, S.pluck([69, 75, 72, 78][q % 4], 0.3, 1800), FT['chair'] + 0.6 + q * 0.33, 0.18)                                                     # dizzy
    part(FT['wake'], FT['hp18'] - 0.05, True)
    S.place(out, S.pad([57, 60, 63], 0.8, 900) * 0.5, FT['hp18'])
    part(38.45, FT['hp1'] - 0.05, True)
    # HP 1: heartbeat until the last dive
    S.place(out, S.pad([57, 60, 63], FT['ko'] - FT['hp1'], 800) * 0.55, FT['hp1'])
    for j in range(4):
        S.place(out, K, FT['hp1'] + 0.1 + j * 0.62, 0.8); S.place(out, K, FT['hp1'] + 0.28 + j * 0.62, 0.5)
    # the unused meteor: mysterious shimmer chord under the line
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
def cluck(n=3):
    """Chicken: short nasal chirps that end on a higher, longer one."""
    out = np.zeros(int((0.17 * n + 0.45) * S.SR), dtype=np.float32)
    for i in range(n):
        last = i == n - 1; d = 0.26 if last else 0.085
        f = S.glide(620, 1050, d) if last else S.glide(780, 520, d)
        x = S.bandpass(S.saw(f, d), 1500, 1.4) * S.adsr(int(d * S.SR), 0.008, 0.04, 0.7, 0.04)[:int(d * S.SR)]
        S.place(out, S.norm(x, 0.8), i * 0.17)
    return out


def clang(f=1, d=0.7):
    """Sword on metal: inharmonic partials with a noisy strike."""
    n = int(d * S.SR); x = np.zeros(n, dtype=np.float32)
    for i, p in enumerate((1130, 1720, 2590, 3380, 4710)):
        x += S.sine(p * f, d)[:n] * S.env_exp(n, 0.22 / (1 + i * 0.5)) * 0.6 / (1 + i * 0.4)
    x += S.highpass(S.noise(d), 3000)[:n] * S.env_exp(n, 0.02) * 0.8
    return S.norm(x, 0.8)


def clock_tick(low=False):
    n = int(0.12 * S.SR)
    return S.norm(S.sine(900 if low else 1300, 0.12)[:n] * S.env_exp(n, 0.02) + S.highpass(S.noise(0.12), 2500)[:n] * S.env_exp(n, 0.006), 0.8)


def freeze(d=1.6):
    """Ice: a glassy burst of small bells plus a crackle."""
    return S.norm(S.shimmer(d, 2600, 34, seed=4) + 0.0, 0.8)


def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.5, -11); P(S.pop(500, 1000), 3.5, -14)             # title
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel_you = WAIT_SPIN if k == 1 else T + RELEASE + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(T + RELEASE, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        P(S.transform(k in (2, 4)), STOP_YOU[k] + 0.02, -10 if k in (2, 4) else -12)
    P(S.boing(), STOP_RED[0] + 0.05, -14)                                      # just a human
    P(S.zap(0.6), STOP_YOU[0] + 0.1, -17)                                      # robot boots
    P(S.magic_sweep(1.1), STOP_RED[1] - 0.15, -8); P(S.transform(True), STOP_RED[1] + 0.02, -8); P(S.gong(), STOP_RED[1], -13)  # LEGENDARY
    for j, t in enumerate(np.arange(STOP_RED[1] + 0.8, WAIT_SPIN - 0.1, 0.5)): P(clock_tick(j % 2), t, -15)
    P(S.whoosh(0.3, 600, 3000, 2), WAIT_SPIN - 0.15, -14)
    P(freeze(1.0), STOP_YOU[1] + 0.05, -14)                                    # ice
    P(clang(), STOP_RED[2] + 0.1, -15); P(clang(0.8), STOP_YOU[2] + 0.1, -15); P(S.roar(0.9), STOP_YOU[2] + 0.1, -18)  # sword, flame sword
    P(cluck(3), STOP_RED[3] + 0.15, -12); P(S.screech(0.8), STOP_YOU[3] + 0.15, -14)                                  # chicken, eagle
    P(S.thud(), STOP_RED[4] + 0.2, -10); P(S.sad_trombone(), STOP_RED[4] + 0.15, -17)                                # chair
    P(S.rumble_rise(0.9), STOP_YOU[4] + 0.05, -12)                                                                  # meteor
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def orb(t0, hit, db=-12): F(S.magic_sweep(0.4), t0, db - 3); F(clock_tick(), t0, db); F(S.impact(0.7, 0.4), hit, db); F(S.zap(0.3), hit, db - 6)       # time power
    def peck(t, db=-12): F(cluck(2), t - 0.35, db); F(S.pop(1400, 700, 0.05), t, db - 1)                                                         # chicken: tiny tick on metal
    def slash(t, flame, db=-8):
        F(S.whoosh(0.22, 900, 4500, 2), t - 0.14, db - 4); F(clang(0.85 if flame else 1.05), t, db - 1)
        if flame: F(S.roar(0.7), t, db - 6); F(S.impact(0.8, 0.5), t, db - 2)
    def ice(t0, hit, db=-9): F(S.water_blast(0.9), t0, db - 6); F(freeze(1.1), t0 + 0.1, db - 2); F(S.crunch(3), hit, db + 1)
    def eagle(t0, hit, db=-9): F(S.screech(0.8), t0, db - 3); F(S.whoosh(0.5, 500, 4500, 2), hit - 0.45, db); F(S.splat(), hit, db + 1); F(S.impact(0.8, 0.5), hit, db - 1)
    steps(0.4, 1.15, 0.2, -18)
    F(S.magic_sweep(0.6), 0.7, -11); F(S.gong(), FT['stop'], -7); F(S.impact(1.4, 0.9), FT['stop'], -6)                                             # TIME STOP
    for j, t in enumerate(np.arange(2.2, FT['resume'] - 0.2, 0.75)): F(clock_tick(j % 2), t, -14)
    orb(4.7, 5.05); peck(FT['peck'], -9); F(S.boing(0.5), 7.62, -15)
    steps(8.38, 8.7, 0.15, -16); slash(8.75, False)
    F(S.whoosh(0.5, 200, 4000, 2), FT['resume'] - 0.05, -9); F(S.ding(), FT['resume'], -12)                                                      # time runs again
    slash(FT['flame'], True, -6); F(S.thud(), 10.5, -13)
    orb(11.05, 11.35); peck(11.8); ice(12.2, 12.55); eagle(14.05, FT['eagle1'], -6); F(S.impact(1.5, 1.0), FT['eagle1'], -6)
    steps(15.87, 16.15, 0.13, -16); slash(16.2, False); slash(16.7, True)
    orb(17.8, FT['crit1'], -8); F(S.impact(1.5, 1.0), FT['crit1'], -6); peck(18.85, -13)
    ice(19.62, FT['crit2'], -5); F(S.impact(1.7, 1.2), FT['crit2'], -4); eagle(20.75, 21.35)
    steps(22.02, 22.3, 0.13, -16); slash(22.35, False); slash(22.85, True); F(S.thud(), 23.35, -10)
    F(S.rumble_rise(0.8), FT['lift'], -11); F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwC'], -9)
    F(S.crunch(4), FT['chair'], -5); F(S.impact(1.2, 0.8), FT['chair'], -7); F(S.boing(0.6), FT['chair'] + 0.5, -13)                                 # chair breaks
    steps(30.22, 30.55, 0.13, -16); slash(30.6, False); slash(31.3, True, -7)
    orb(32.18, 32.5); peck(32.8, -14); ice(32.95, 33.3); eagle(33.65, 34.2)
    steps(34.87, 35.15, 0.13, -16); slash(35.2, False); slash(35.7, True, -7); F(S.thud(), 36.2, -10)
    F(S.impact(0.8, 0.4), FT['hp18'], -11)
    orb(38.45, 38.8); peck(39.15, -13); ice(39.6, 39.95, -7); F(S.impact(0.9, 0.5), FT['hp1'], -10)
    eagle(FT['swoop'], FT['ko'], -4); F(S.impact(1.6, 1.0), FT['ko'], -4); F(cluck(4), FT['ko'] + 0.3, -13); F(S.thud(), FT['koFall'], -7)          # KO
    F(S.fanfare(), FT['win'], -7); F(S.screech(0.6), 45.0, -18)
    F(S.pop(), FT['card'], -11); F(S.rumble_rise(0.9), FT['card'] - 0.2, -13); F(S.shimmer(1.6), FT['card'] + 0.1, -14); F(S.impact(0.8, 0.4), FT['unused'], -10)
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
