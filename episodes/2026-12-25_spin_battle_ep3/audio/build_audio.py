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

WHEEL_LEN, FIGHT_LEN = 38.7, 59.4
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.35, 12.0, 16.65, 21.4, 27.3]
STOP_RED = [9.4, 14.36, 18.83, 25.15, 33.66]
STOP_YOU = [10.95, 15.75, 20.75, 26.72, 35.75]
RELEASE, PITY_SPIN, PITY, REL_YOU5, MERGE, FIGHT_T, SPLIT = 0.6, 30.5, 31.8, 33.2, 36.85, 37.6, 4.05
FT = dict(crit1=16.6, lead=26.2, charge=27.3, throwB=29.05, boom=29.5, up=30.9, kick0=32.4, kick=32.95, seven=38.7, run=41.2, crit5=42.4, reveal=43.4,
          eight=44.45, bat=45.0, ko=46.75, koFall=47.55, win=48.2, card=49.4, gap=51.0, end=52.1, you=55.05, follow=56.4, make=57.5)


def events():
    """[time, who gets it, amount, kind] straight from the shot, so every hit sound lands on its picture."""
    js = ROOT / 'engine/episodes/spin_battle_ep3/fight.js'
    src = js.read_text(); a = src.index('export const EVENTS = ') + len('export const EVENTS = '); b = src.index('];', a) + 1
    return json.loads(subprocess.check_output(['node', '-e', f'console.log(JSON.stringify({src[a:b]}))']))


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the chicken gag and Red's guaranteed spin, builds into FIGHT!"""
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
    seq(out, 0.0, 3.3, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.3 + j * (0.9 / 18))
    groove0, groove1 = 4.25, 29.4
    gag = (STOP_RED[3] - 1.0, STOP_RED[3] + 0.75)                              # Red got... a chicken: drums drop out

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
    # "wait... Red has no rare yet": tense drone
    S.place(out, S.pad([57, 60, 63], PITY_SPIN - groove1 + 0.4, 900) * 0.6, groove1)
    # pity spin: pulse that grows until the wheel stops
    span = STOP_RED[4] - 0.3 - PITY_SPIN

    def pulse(i, t):
        s = i % 16; k = (t - PITY_SPIN) / span
        if s % 4 == 0: S.place(out, K, t, 0.5 + 0.35 * k); S.place(out, S.bass(45, 0.2, 400 + 500 * k), t, 0.4)
        if s % 2 == 1 and k > 0.4: S.place(out, H, t, 0.3 * k)
        if s % 2 == 0: S.place(out, S.pluck([57, 60, 64, 69][(i // 2) % 4] + 12, 0.18, 1600 + 1200 * k), t, 0.12)
    S.place(out, S.pad([57, 60, 64], span + 0.3, 1100) * 0.4, PITY_SPIN)
    seq(out, PITY_SPIN, STOP_RED[4] - 0.3, bpm, pulse)
    S.place(out, S.brass([60, 64, 67, 72], 0.8, 2600) * 0.4, STOP_RED[4])
    S.place(out, S.pad([57, 60, 64, 69], 36.2 - STOP_RED[4], 1300) * 0.55, STOP_RED[4] + 0.1)
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - 36.1) / (FIGHT_T - 36.1)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 36.1, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts for the peck, holds its breath for the bomb smoke, HP 7 and HP 8, warm outro."""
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
    part(0.0, 11.25, False)
    S.place(out, S.pad([57, 60, 64], 1.3, 1200) * 0.4, 11.25)                                       # the chicken pecks: drums stop for the joke
    part(12.3, 19.0, False)
    part(19.0, FT['charge'] - 0.08, True)
    # ultimate: riser, boom, then only a dark pad while the smoke hides the viewer
    S.place(out, S.whoosh(FT['boom'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([57, 60, 63], FT['boom'] - FT['charge'], 900) * 0.6, FT['charge'])
    S.place(out, S.pad([45, 52, 60], FT['up'] - FT['boom'] + 0.3, 700) * 0.5, FT['boom'] + 0.1)
    part(FT['up'] + 0.2, FT['seven'] - 0.1, True)
    # HP 7: heartbeat, then a tom run into the last swing
    S.place(out, S.pad([57, 60, 63], FT['crit5'] - FT['seven'], 800) * 0.6, FT['seven'])
    for j in range(4):
        S.place(out, K, FT['seven'] + 0.1 + j * 0.65, 0.8); S.place(out, K, FT['seven'] + 0.28 + j * 0.65, 0.5)
    for j, k in enumerate(np.linspace(0, 1, 9)):
        S.place(out, S.tom(80 + 60 * k, 0.2) * (0.3 + 0.4 * k), FT['run'] + 0.05 + j * 0.13)
    # did it finish Red?: dark pad + heartbeat until the bat swing
    S.place(out, S.pad([45, 52, 60], FT['ko'] - FT['crit5'], 750) * 0.6, FT['crit5'] + 0.05)
    for j in range(5):
        S.place(out, K, FT['reveal'] + j * 0.62, 0.75); S.place(out, K, FT['reveal'] + 0.18 + j * 0.62, 0.45)
    S.place(out, S.whoosh(FT['ko'] - FT['bat'], 150, 4000, 3) * 0.3, FT['bat'])
    S.place(out, S.pad([45, 52, 57], 1.3, 900) * 0.5, FT['ko'] + 0.1)
    # win: bright chords under "only 8 points apart"
    S.place(out, S.pad([60, 64, 67, 72], 2.0, 1600) * 0.8, FT['win'] + 0.2); S.place(out, S.pad([53, 60, 65, 69], 2.2, 1500) * 0.8, FT['win'] + 2.0)
    for q in range(18):
        S.place(out, S.pluck([72, 76, 79, 84][q % 4], 0.3, 2400), FT['win'] + 0.4 + q * 0.2, 0.2)
        if q % 4 == 0: S.place(out, K, FT['win'] + 0.4 + q * 0.2, 0.5)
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
def cluck(n=3, f=520):
    """Chicken: short nasal chirps that jump up at the end ("bok bok bok-AWK")."""
    parts = []
    for i in range(n):
        last = i == n - 1; d = 0.24 if last else 0.09; t = np.arange(int(d * S.SR)) / S.SR; k = t / d
        fr = f * (1 + (0.9 * np.sin(np.pi * k) if last else 0.35 * k)) * (1 + 0.03 * np.sin(2 * np.pi * 38 * t))
        ph = 2 * np.pi * np.cumsum(fr) / S.SR
        x = sum(np.sin(ph * h) * a for h, a in ((1, 0.5), (2, 1.0), (3, 0.8), (4, 0.45), (5, 0.25)))
        env = np.minimum(1, t / 0.008) * np.minimum(1, (d - t) / 0.03)
        parts += [np.tanh(x * 0.8) * env, np.zeros(int((0.05 if not last else 0.02) * S.SR))]
    return (np.concatenate(parts) * 0.7).astype(np.float32)


def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.35, -11); P(S.pop(500, 1000), 3.05, -14)           # title
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel_red = PITY_SPIN if k == 4 else T + RELEASE; rel_you = REL_YOU5 if k == 4 else T + RELEASE + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), rel_red - 0.15, -16)                   # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(rel_red, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
    P(S.transform(True), STOP_RED[0] + 0.02, -11); P(S.zap(), STOP_RED[0] + 0.3, -20)          # robot
    P(S.transform(True), STOP_YOU[0] + 0.02, -9); P(S.screech(0.6), STOP_YOU[0] + 0.25, -19)   # vampire bat
    P(S.rumble_rise(0.6), STOP_RED[1] + 0.05, -15); P(S.thud(), STOP_RED[1] + 0.05, -13)       # earth
    P(S.shimmer(0.9), STOP_YOU[1] + 0.05, -14)                                 # ice
    P(S.crunch(1), STOP_RED[2] + 0.05, -14); P(S.whoosh(0.3, 300, 1800, 1.5), STOP_RED[2] + 0.1, -14)   # bat
    P(S.whoosh(0.25, 1500, 6000, 3), STOP_YOU[2] + 0.02, -13); P(S.shimmer(0.6), STOP_YOU[2] + 0.1, -15)  # sword
    P(cluck(4), STOP_RED[3] + 0.12, -12); P(S.sad_trombone(), STOP_RED[3] + 0.45, -18)         # ...a chicken
    P(S.screech(0.7), STOP_YOU[3] + 0.05, -15); P(S.whoosh(0.5, 300, 2500), STOP_YOU[3] - 0.1, -14)      # eagle
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "guaranteed!" stamp
    P(S.magic_sweep(1.1), STOP_RED[4] - 0.15, -10); P(S.transform(True), STOP_RED[4] + 0.02, -9); P(S.rumble_rise(0.9), STOP_RED[4] + 0.1, -12)  # power bomb
    P(S.boing(), STOP_YOU[4] + 0.05, -13)                                      # just a kick?
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    for t, who, amt, kind in events():                                        # every hit: the sound of what hit
        q = -3 if 19 < t < 24.9 else 0                                        # quick rounds a little softer, there are many
        if kind == 'heal': continue
        if kind == 'weapon' and who == 'red': F(S.whoosh(0.22, 1500, 6000, 3), t - 0.12, -12 + q); F(S.crunch(1), t, -12 + q)
        elif kind == 'weapon': F(S.whoosh(0.25, 300, 1800, 1.5), t - 0.15, -12 + q); F(S.thud(0.25), t, -7 + q); F(S.crunch(1), t, -13 + q)
        elif kind == 'ice': F(S.shimmer(0.5), t - 0.2, -14 + q); F(S.whoosh(0.3, 800, 5000, 2), t - 0.22, -14 + q); F(S.crunch(2), t, -11 + q)
        elif kind == 'rock': F(S.whoosh(0.3, 200, 1200, 1.4), t - 0.28, -13 + q); F(S.thud(0.35), t, -6 + q); F(S.crunch(2), t + 0.02, -13 + q)
        elif kind == 'pet' and who == 'red': F(S.whoosh(0.25, 600, 3000, 2), t - 0.2, -14 + q); F(S.splat(), t, -16 + q)
        elif kind == 'pet': F(S.pop(900, 300, 0.1), t, -12 + q); F(cluck(2 if q else 3), t + 0.03, -15 + q)
        elif kind == 'crit': F(S.impact(1.3, 0.8), t, -6); F(S.crunch(2), t, -11)
    steps(0.4, 1.3, 0.19, -18)
    F(S.magic_sweep(1.0), 2.9, -15)                                                                # drains blood
    F(cluck(4), 10.35, -15); steps(10.3, 11.6, 0.15, -25); F(S.boing(0.5), 12.05, -14); F(S.boing(0.4), 12.4, -19)     # the chicken walks over
    steps(12.95, 13.2, 0.13, -18)
    F(S.screech(0.8), 15.5, -13); F(S.whoosh(0.7, 300, 3500, 2), FT['crit1'] - 0.65, -11); F(S.magic_sweep(0.6), 16.85, -18)
    steps(25.0, 25.5, 0.13, -17); F(S.shimmer(0.8), FT['lead'], -14)
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -9); F(S.shimmer(1.0), FT['charge'] + 0.1, -16)
    F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['boom'], -3); F(S.roar(1.4), FT['boom'] + 0.1, -14); F(S.thud(), 30.3, -9)
    F(S.growl(0.6), FT['up'] + 0.1, -15)                                                           # still standing
    F(S.whoosh(0.3, 400, 3000, 2), FT['kick0'], -11); F(S.whoosh(0.3, 500, 4000, 2), FT['kick0'] + 0.27, -10); F(S.thud(), 33.4, -11)
    F(S.impact(0.8, 0.4), 40.65, -11)                                                              # HP 7
    steps(41.4, 42.2, 0.16, -14)
    F(S.hiss(0.9), FT['crit5'] + 0.2, -20); F(S.impact(0.8, 0.4), FT['eight'], -11)                # HP 8: still standing
    steps(46.12, 46.6, 0.15, -14); F(S.whoosh(0.35, 200, 1800, 1.5), FT['ko'] - 0.2, -8)
    F(S.thud(0.4), FT['ko'], -4); F(S.impact(1.6, 0.8), FT['ko'], -4); F(S.crunch(3), FT['ko'], -8); F(S.thud(), FT['koFall'], -7)
    F(S.fanfare(), FT['win'], -7); F(cluck(4), FT['win'] + 0.75, -15)
    F(S.pop(), FT['card'], -11); F(S.impact(0.8, 0.4), FT['gap'], -11)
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
    # the limited mix lands at -15.1 LUFS: lift it 1.1 dB (true peak stays under -1 dBTP)
    up = AUD / 'mix_up.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(AUD / 'mix.wav'), '-af', 'volume=1.1dB', '-c:a', 'pcm_s16le', str(up)], check=True)
    up.replace(AUD / 'mix.wav')


if __name__ == '__main__':
    main()
