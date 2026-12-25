"""Spin Battle, viewer "per" vs Red: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-25_spin_battle_per/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_per/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Same music style as EP1/EP2. Wheel and FT times below mirror wheel_split.js / fight.js; change them together.
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-25_spin_battle_per'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

WHEEL_LEN, FIGHT_LEN = 42.9, 63.7
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.55, 15.3, 20.7, 26.0, 31.1]
STOP_RED = [9.55, 17.7, 23.03, 28.2, 37.5]
STOP_YOU = [11.59, 19.64, 24.69, 29.88, 39.55]
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = 0.6, 35.45, 35.0, 40.9, 41.9, 4.15
FT = dict(stun=16.9, call=33.1, boom=35.8, charge=38.1, throwB=39.1, bomb=39.5, reveal=40.7, low=48.95, ko=51.5, koFall=52.25, win=52.6, card=53.85, card2=55.1,
          end=56.3, you=59.35, follow=60.75, make=61.8)
# every hit, heal, dodge and block: read straight from the shot, so the sound can never drift from the picture
_js = (ROOT / 'engine/episodes/spin_battle_per/fight.js').read_text()
def table(name):
    body = re.sub(r'//.*', '', re.search(name + r' = \[(.*?)\n\];', _js, re.S).group(1)).replace("'", '"')
    return json.loads('[' + body.strip().rstrip(',') + ']')
EVENTS, MISSES = table('EVENTS'), table('MISSES')


def meow(d=0.42):
    """Cat: a vowel-like glide up then down (saw through a moving formant)."""
    tt = S.t_(d); f = 520 + 330 * np.sin(np.pi * np.clip(tt / d, 0, 1) ** 0.8)
    x = S.sweep_filter(S.saw(f, d), lambda u: 900 + 1500 * np.sin(np.pi * np.clip(u / d, 0, 1)), 1.6)
    return S.norm(x * S.adsr(len(x), 0.04, 0.06, 0.85, 0.14), 0.75)


def twang():
    """Bow string: a falling buzzy pluck plus the snap of the string."""
    n = int(0.35 * S.SR); x = S.saw(S.glide(230, 150, 0.35), 0.35)[:n] * S.env_exp(n, 0.07)
    return S.norm(S.lowpass(x, 1800) + 0.5 * np.pad(S.pop(1800, 500, 0.04), (0, n))[:n], 0.9)


def creak():
    """The bow being drawn: quick little wooden ticks."""
    out = np.zeros(int(0.5 * S.SR), dtype=np.float32)
    for j in range(9): S.place(out, S.pop(260 + 25 * j, 200 + 25 * j, 0.03), 0.02 + j * 0.05, 0.4 + 0.05 * j)
    return S.norm(out, 0.8)


def gust(d):
    x = S.sweep_filter(S.noise(d), lambda t: 500 + 900 * np.sin(np.pi * np.clip(t / d, 0, 1)) + 160 * np.sin(t * 19), 2.2)
    return S.norm(S.fade(x, 0.08, 0.25), 0.8)


def blank():
    return np.zeros(N, dtype=np.float32)


# ================================================================ narration
def build_narration():
    js = ROOT / 'engine/episodes/spin_battle_per/vo_cues.js'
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
    seq(out, 0.0, 3.4, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.35 + j * (0.95 / 18))
    groove0, groove1 = 4.4, 33.2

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
    # neither has a rare yet: tense drone until the guaranteed spin
    S.place(out, S.pad([57, 60, 63], PITY_SPIN - groove1 + 0.4, 900) * 0.6, groove1)
    for j in range(4): S.place(out, K, groove1 + 0.5 + j, 0.45)
    # pity spin: pulse that grows until the wheel stops
    span = STOP_YOU[4] - 0.3 - PITY_SPIN

    def pulse(i, t):
        s = i % 16; k = (t - PITY_SPIN) / span
        if s % 4 == 0: S.place(out, K, t, 0.5 + 0.35 * k); S.place(out, S.bass(45, 0.2, 400 + 500 * k), t, 0.4)
        if s % 2 == 1 and k > 0.4: S.place(out, H, t, 0.3 * k)
        if s % 2 == 0: S.place(out, S.pluck([57, 60, 64, 69][(i // 2) % 4] + 12, 0.18, 1600 + 1200 * k), t, 0.12)
    S.place(out, S.pad([57, 60, 64], span + 0.3, 1100) * 0.4, PITY_SPIN)
    seq(out, PITY_SPIN, STOP_YOU[4] - 0.3, bpm, pulse)
    S.place(out, S.brass([57, 60, 64, 69], 0.7, 2400) * 0.35, STOP_RED[4])
    S.place(out, S.brass([60, 64, 67, 72], 0.7, 2600) * 0.4, STOP_YOU[4])
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - 40.3) / (FIGHT_T - 40.3)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 40.3, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Thins out for the stun, both ultimates and HP 2, warm outro."""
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
    part(0.0, FT['stun'] - 0.95, False)
    S.place(out, S.pad([57, 60, 63], 2.0, 900) * 0.55, FT['stun'] - 0.9)                       # stunned: the band stumbles
    part(18.6, FT['call'] - 0.05, True)
    # Red's meteor: riser, boom, dark pad while the smoke hangs
    S.place(out, S.pad([57, 60, 63], FT['boom'] - FT['call'], 900) * 0.6, FT['call'])
    S.place(out, S.whoosh(FT['boom'] - 34.6, 150, 4000, 3) * 0.3, 34.6)
    for j in range(5): S.place(out, K, FT['call'] + 0.1 + j * 0.5, 0.55)
    S.place(out, S.pad([45, 52, 57], 1.7, 700) * 0.5, FT['boom'] + 0.1)
    # the viewer's bomb: riser, boom, pad until Red shows up again
    S.place(out, S.whoosh(FT['bomb'] - FT['charge'], 200, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([57, 60, 64], FT['bomb'] - FT['charge'], 1100) * 0.6, FT['charge'])
    S.place(out, S.pad([45, 52, 60], FT['reveal'] - FT['bomb'], 700) * 0.5, FT['bomb'] + 0.1)
    part(FT['reveal'], FT['low'] - 0.05, True)
    # HP 2: heartbeat until the cat lands
    S.place(out, S.pad([57, 60, 63], FT['ko'] - FT['low'], 800) * 0.55, FT['low'])
    for j in range(4):
        S.place(out, K, FT['low'] + 0.1 + j * 0.6, 0.8); S.place(out, K, FT['low'] + 0.27 + j * 0.6, 0.5)
    S.place(out, S.whoosh(0.65, 200, 4000, 2) * 0.35, FT['ko'] - 0.65)
    # winner's card: light major bounce
    for j in range(7):
        tt = FT['card'] + j * 0.35; S.place(out, S.pluck([60, 64, 67, 72][j % 4] + 12, 0.3, 2400), tt, 0.3); S.place(out, S.bass(48 if j < 4 else 43, 0.22), tt, 0.3)
    S.place(out, S.pad([60, 64, 67, 72], 2.4, 1500) * 0.7, FT['card'])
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
    P(S.impact(1.0, 0.5), 2.45, -11); P(S.pop(500, 1000), 3.3, -14)            # title
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel_red = PITY_SPIN if k == 4 else T + RELEASE; rel_you = rel_red + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), rel_red - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(rel_red, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        if k: P(S.transform(k == 4), STOP_RED[k] + 0.02, -9 if k == 4 else -12)
        if k < 4: P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(S.boing(), STOP_RED[0] + 0.05, -14)                                      # just a human
    P(S.splat(), STOP_YOU[0] + 0.05, -11); P(S.boing(0.5), STOP_YOU[0] + 0.3, -15); P(S.shimmer(0.9), 13.6, -16)     # slime... that heals
    P(S.zap(0.9), STOP_RED[1] + 0.05, -14); P(gust(0.9), STOP_YOU[1] + 0.05, -11)
    P(twang(), STOP_RED[2] + 0.1, -11); P(S.thud(0.3), STOP_YOU[2] + 0.1, -11); P(S.bell(700, 0.6), STOP_YOU[2] + 0.1, -18)
    P(S.bark(2, 420), STOP_RED[3] + 0.15, -13); P(meow(), STOP_YOU[3] + 0.15, -12)
    P(S.magic_sweep(1.0), STOP_RED[4] - 0.15, -12); P(S.rumble_rise(0.8), STOP_RED[4] + 0.05, -11)   # meteor
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "guaranteed!" stamp
    P(S.transform(True), STOP_YOU[4] + 0.02, -9); P(S.rumble_rise(0.8), STOP_YOU[4] + 0.1, -13)
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    F(S.whoosh(0.5, 300, 2200, 1.4), 1.0, -14); steps(0.35, 1.5, 0.2, -18)
    fast = lambda t: 18.6 < t < 29 or 44 < t < 47
    def clang(t, db): F(S.bell(620, 0.7), t, db - 6); F(S.thud(0.25), t, db); F(S.crunch(1), t, db - 4)
    def heal(t, big):
        for q, m in enumerate((76, 79, 84)): F(S.pluck(m, 0.25, 2600), t + q * 0.06, -12 if big else -17)
        if big: F(S.shimmer(0.9), t, -14); F(S.boing(0.5), t, -17)
    for t, kind, how in [(e[0], e[3], 'c' if len(e) > 4 else 'hit') for e in EVENTS] + [tuple(m) for m in MISSES]:
        trim = -3 if fast(t) else 0
        if kind == 'arrow':
            if not fast(t): F(creak(), t - 0.9, -17)
            F(twang(), t - 0.2, -10 + trim)
            if how == 'block': clang(t, -7)
            else: F(S.thud(0.2), t, -8 + trim); F(S.splat(), t, -13 + trim)
        elif kind == 'bolt':
            F(S.zap(0.45 if fast(t) else 0.8), t - 0.06, -9 + trim)
            if how == 'dodge': F(S.whoosh(0.35, 2400, 500, 2), t - 0.15, -10); F(S.pop(), t, -13)
            elif how == 'block': clang(t, -8)
            else: F(S.impact(0.7, 0.4), t, -11 + trim)
        elif kind == 'dog':
            F(S.bark(1, 300), t - 0.25, -13 + trim)
            if how == 'dodge': F(S.whoosh(0.35, 2400, 500, 2), t - 0.12, -11); F(S.pop(), t, -13)
            elif how == 'block': clang(t, -8)
            else: F(S.crunch(2), t, -10 + trim)
        elif kind == 'cat' and t < FT['ko'] - 0.1:
            if not fast(t): F(meow(0.35), t - 0.4, -13)
            F(S.crunch(2), t, -11 + trim); F(S.whoosh(0.15, 2000, 5000, 2), t - 0.08, -15)
        elif kind == 'wind': F(gust(0.6 if fast(t) else 0.95), t - 0.35, -8 + trim); F(S.impact(0.6, 0.3), t, -13 + trim)
        elif kind == 'bash': F(S.whoosh(0.25, 400, 2000, 2), t - 0.25, -13 + trim); clang(t, -8 + trim)
        elif kind == 'heal': heal(t, t in (7.25, 41.5))
        if how == 'c': F(S.impact(1.0, 0.8), t, -8); F(S.ding(), t, -15)
    F(S.boing(0.6), FT['stun'], -13); F(S.sad_trombone(), FT['stun'] + 0.15, -17)                  # stunned, loses the turn
    # the two ultimates
    F(S.magic_sweep(1.0), FT['call'] - 0.1, -12); F(S.rumble_rise(FT['boom'] - 34.7), 34.7, -8)
    F(S.impact(1.9, 1.3), FT['boom'], -3); F(S.roar(1.3), FT['boom'] + 0.1, -12); F(S.crunch(4), FT['boom'] + 0.1, -11)
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -10); F(S.shimmer(1.0), FT['charge'] + 0.1, -16); F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['bomb'], -3); F(gust(1.3), FT['bomb'] + 0.1, -10); F(S.hiss(1.2), FT['bomb'] + 0.5, -21)
    F(S.growl(0.7), FT['reveal'], -14)                                                             # still standing
    F(S.impact(0.8, 0.4), FT['low'], -11)                                                          # HP 2
    steps(50.6, 51.25, 0.12, -19); F(meow(0.5), FT['ko'] - 0.5, -9)
    F(S.crunch(3), FT['ko'], -7); F(S.impact(1.6, 0.9), FT['ko'], -4); F(S.thud(), FT['koFall'], -5)
    F(S.fanfare(), FT['win'], -7); F(meow(), 53.5, -16)
    F(S.pop(), FT['card'], -11); F(S.pop(), FT['card2'], -11); heal(FT['card2'], True)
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
