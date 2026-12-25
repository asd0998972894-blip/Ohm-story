"""Spin Battle EP3: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-25_spin_battle_ep3/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_ep3/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Same music style as EP1. Beat times below mirror wheel_split.js / fight.js; change them together.
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-25_spin_battle_ep3'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

WHEEL_LEN, FIGHT_LEN = 44.9, 73.9
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [9.65, 14.7, 19.5, 24.5, 34.6]
STOP_RED = [11.85, 16.9, 21.65, 27.21, 37.5]
STOP_YOU = [13.87, 18.66, 23.71, 30.62, 41.8]
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = 0.6, 38.45, 39.99, 43.0, 43.85, 4.45
FT = dict(charge=33.9, throwB=35.35, boom=35.75, reveal=37.6, six=48.35, iceball=58.0, ko=59.9, koFall=60.75, win=61.6, up=63.3, respect=65.1, end=66.4, you=69.45, follow=70.8, make=71.9)


def fight_events():
    """EVENTS straight from fight.js, so every hit sound follows the picture (and the real roll)."""
    src = (ROOT / 'engine/episodes/spin_battle_ep3/fight.js').read_text()
    arr = re.search(r'EVENTS = (\[[\s\S]*?\n\]);', src).group(1)
    return json.loads(subprocess.check_output(['node', '-e', f'console.log(JSON.stringify({arr}))']))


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the "Red got everything better" line and the pity spin, builds into FIGHT!"""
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
    groove0, groove1 = 5.0, 37.4
    gag = (31.4, ROUND_START[4])                                               # "wait... Red's parts are all better": drums drop out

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
    S.place(out, S.pad([57, 60, 63], 3.2, 900) * 0.6, 31.4)
    S.place(out, S.brass([60, 64, 67, 72], 0.7, 2600) * 0.35, STOP_RED[3])                             # rare unicorn
    S.place(out, S.pad([57, 60, 64], 1.2, 900) * 0.5, STOP_RED[4])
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
        k = (t - 42.3) / (FIGHT_T - 42.3)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 42.3, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Holds its breath while frozen, for the bomb smoke, HP 6 and the last icicle; warm outro."""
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
    part(0.0, 20.2, False)
    part(20.2, 28.35, True)                                                    # fast-forward rounds 4-10
    S.place(out, S.pad([57, 60, 63], 4.1, 800) * 0.6, 28.4)                    # frozen: heartbeat
    for j in range(5):
        S.place(out, K, 28.9 + j * 0.7, 0.8); S.place(out, K, 29.08 + j * 0.7, 0.5)
    part(32.45, FT['charge'] - 0.05, True)
    # ultimate: riser, boom, then only a dark pad while the smoke hides Red
    S.place(out, S.whoosh(FT['boom'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([57, 60, 63], FT['boom'] - FT['charge'], 900) * 0.6, FT['charge'])
    S.place(out, S.pad([45, 52, 60], 39.2 - FT['boom'], 700) * 0.5, FT['boom'] + 0.1)
    part(39.2, 43.15, True)
    S.place(out, S.pad([57, 60, 63], 1.9, 800) * 0.6, 43.2)                    # frozen again
    for j in range(2):
        S.place(out, K, 43.5 + j * 0.7, 0.8); S.place(out, K, 43.68 + j * 0.7, 0.5)
    part(45.0, 47.6, True)
    S.place(out, S.pad([57, 60, 63], 1.5, 800) * 0.6, 47.6)                    # HP 6
    for j in range(2):
        S.place(out, K, 47.85 + j * 0.65, 0.8); S.place(out, K, 48.03 + j * 0.65, 0.5)
    part(49.0, 57.7, True)
    S.place(out, S.whoosh(FT['ko'] - 57.8, 150, 5000, 3) * 0.35, 57.8)         # the last icicle
    S.place(out, S.pad([57, 60, 63], FT['ko'] - 57.7, 900) * 0.6, 57.7)
    for j in range(3):
        S.place(out, K, 58.0 + j * 0.6, 0.8); S.place(out, K, 58.18 + j * 0.6, 0.5)
    S.place(out, S.pad([45, 52, 57], 1.6, 700) * 0.5, FT['ko'] + 0.1)
    # respect for the loser: warm, rising chords
    S.place(out, S.pad([53, 57, 60, 65], 2.0, 1500) * 0.8, 62.5); S.place(out, S.pad([55, 59, 62, 67], 1.9, 1700) * 0.85, 64.4)
    for q in range(18):
        S.place(out, S.pluck([65, 69, 72, 77][q % 4] + (2 if q >= 9 else 0), 0.3, 2400), 62.5 + q * 0.2, 0.2)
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
# EP3 sounds that ohm_synth.py does not have (also made from scratch)
_rng = np.random.default_rng(5)


def _t(d): return np.arange(int(d * S.SR)) / S.SR


def _bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / S.SR); X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(X, len(x))


def _peak(x): return (x / (np.abs(x).max() + 1e-9) * 0.9).astype(np.float32)


def clang(d=0.7):
    """Metal-rimmed shield hit: inharmonic partials + a short thump."""
    t = _t(d); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in ((410, 0.8, 9), (983, 1, 8), (1571, 0.7, 11), (2437, 0.5, 14), (3719, 0.3, 20)))
    return _peak(x + 1.4 * np.sin(2 * np.pi * 120 * t) * np.exp(-t * 28) + _bp(_rng.normal(size=len(t)), 1500, 7000) * np.exp(-t * 70))


def ice_crack(d=0.6):
    """Brittle glassy crackle: random tiny high pings, densest at the start."""
    t = _t(d); x = _bp(_rng.normal(size=len(t)), 2500, 9000) * np.exp(-t * 30) * 0.8
    for _ in range(int(40 * d)):
        i = int(len(t) * _rng.random() ** 2 * 0.8); u = t[:len(t) - i]
        x[i:] += _rng.uniform(0.1, 0.6) * np.sin(2 * np.pi * _rng.uniform(1800, 6500) * u) * np.exp(-u * _rng.uniform(35, 90))
    return _peak(x)


def wind(d=1.0):
    """Swirling gust: band noise with a wobbling centre."""
    t = _t(d); n = _rng.normal(size=len(t)); w = 0.5 + 0.5 * np.sin(2 * np.pi * 5.5 * t)
    return _peak((_bp(n, 250, 900) * (1 - w) * 1.3 + _bp(n, 800, 2600) * w) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7)


def _voice(d, f, formant, vib=0.0, vibf=9):
    t = _t(d); u = t / d; f0 = f(u) * (1 + vib * np.sin(2 * np.pi * vibf * t)); ph = 2 * np.pi * np.cumsum(f0) / S.SR; c = formant(u)
    return sum(np.exp(-((f0 * h - c) / 650) ** 2) * np.sin(ph * h) + 0.25 / h * np.sin(ph * h) for h in range(1, 12)), t, u


def meow(d=0.6, p=1.0):
    x, _, u = _voice(d, lambda u: p * (520 + 330 * np.sin(np.pi * u ** 0.7)), lambda u: 900 + 1500 * np.sin(np.pi * u ** 0.8), 0.012, 7)
    return _peak(x * np.minimum(1, u / 0.12) * np.minimum(1, (1 - u) / 0.35))


def neigh(d=0.95):
    x, t, u = _voice(d, lambda u: 1250 - 650 * u, lambda u: 2100 - 700 * u, 0.09, 13)
    return _peak((x + 0.25 * _bp(_rng.normal(size=len(t)), 900, 4000)) * (0.65 + 0.35 * np.sin(2 * np.pi * 13 * t)) * np.minimum(1, u / 0.06) * (1 - u) ** 0.7)


def scratch(d=0.22):
    t = _t(d); n = _bp(_rng.normal(size=len(t)), 2500, 8000)
    return _peak(n * sum(np.exp(-((t - c) / 0.018) ** 2) for c in (0.03, 0.09, 0.15)))


def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.55, -11); P(S.pop(500, 1000), 3.45, -14); P(S.shimmer(0.9), 7.75, -13); P(S.pop(), 7.75, -11)           # title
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
        P(S.transform(k == 3), STOP_RED[k] + 0.02, -10 if k == 3 else -12)
        if k < 4: P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(S.zap(), STOP_RED[0] + 0.1, -15); P(clang(), STOP_RED[0] + 0.15, -16)    # robot
    P(S.boing(), STOP_YOU[0] + 0.05, -14)                                      # goblin
    P(ice_crack(), STOP_RED[1] + 0.05, -13)                                    # ice
    P(wind(1.2), STOP_YOU[1], -11)                                             # wind
    P(S.impact(1.0, 0.6), STOP_RED[2] + 0.1, -9)                               # giant hammer
    P(clang(), STOP_YOU[2] + 0.1, -13)                                         # shield
    P(S.magic_sweep(1.1), STOP_RED[3] - 0.15, -8); P(neigh(), STOP_RED[3] + 0.45, -12); P(S.gong(), STOP_RED[3], -16)  # rare unicorn
    P(meow(), STOP_YOU[3] + 0.12, -10); P(meow(0.45, 1.15), STOP_YOU[3] + 0.95, -15)   # cat
    P(S.sad_trombone(), 32.75, -17)                                            # "Red's parts are all better"
    P(S.whoosh(0.35, 500, 3000, 2), STOP_RED[4] + 0.1, -13)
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
    steps(0.4, 2.4, 0.21, -19); F(S.whoosh(0.5, 300, 2200, 1.4), 2.1, -13)
    for t, who, amt, kind, *how in fight_events():
        how = how[0] if how else None
        fast = 20.3 < t < 26.4; q = -3 if fast else 0                              # montage hits a little softer
        if kind == 'shield': F(S.whoosh(0.2, 500, 2000, 2), t - 0.18, -17 + q); F(clang(), t, -11 + q)
        if kind == 'crit': F(clang(), t, -7); F(S.impact(1.3, 1.0), t, -6)
        if kind == 'hammer':
            F(S.whoosh(0.35, 200, 1600, 1.4), t - 0.3, -12 + q)
            if how == 'block': F(clang(1.1), t, -7); F(S.thud(), t, -9)
            elif how == 'dodge': F(S.thud(), t + 0.02, -10); F(S.whoosh(0.25, 900, 3500, 2), t - 0.12, -12)
            else: F(S.impact(1.1, 0.7), t, -7 + q); F(S.thud(), t, -8 + q)
        if kind == 'wind': F(wind(1.3 if t == 9.1 else 0.8), t - 0.35, -9 + q)
        if kind == 'cat': F(meow(0.4, 1.2), t - 0.38, -13 + q); F(scratch(), t - 0.02, -11 + q)
        if kind == 'ice' and how != 'ko':
            F(S.whoosh(0.35, 1500, 6000, 2.5), t - 0.4, -13 + q)
            if how == 'dodge': F(S.whoosh(0.25, 900, 3500, 2), t - 0.1, -11 + q); F(ice_crack(0.3), t + 0.25, -19)
            else: F(ice_crack(), t, -8 + q); F(S.splat(), t, -14 + q)
            if how == 'freeze': F(ice_crack(1.0), t + 0.1, -7); F(S.shimmer(1.0), t + 0.15, -13)
        if kind == 'heal': F(S.magic_sweep(0.9), t - 0.5, -11 + q); F(S.shimmer(0.9), t, -13 + q)
        if kind == 'heal' and not fast: F(neigh(), t - 0.65, -14)
    F(ice_crack(1.0), 32.45, -7); F(ice_crack(1.0), 45.0, -8)                                      # the ice blocks shatter
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -9); F(S.shimmer(1.0), FT['charge'] + 0.1, -16)
    F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['boom'], -3); F(S.roar(1.4), FT['boom'] + 0.1, -14); F(S.hiss(1.6), FT['boom'] + 0.7, -20)
    F(S.impact(0.8, 0.4), 38.05, -10); F(S.impact(0.8, 0.4), FT['six'], -11)                       # 177 left / HP 6
    F(S.gong(), 55.3, -13)                                                                         # last round
    F(S.rumble_rise(1.4), FT['iceball'], -9); F(S.shimmer(1.2), FT['iceball'] + 0.1, -13); F(S.whoosh(0.45, 1200, 6000, 2), 59.45, -8)
    F(ice_crack(1.2), FT['ko'], -4); F(S.impact(1.7, 1.0), FT['ko'], -4); F(S.thud(), FT['koFall'], -6)
    F(meow(0.6, 0.85), 61.0, -13)                                                                  # worried cat
    F(S.fanfare(), FT['win'], -8); F(S.shimmer(1.4), FT['respect'], -12); F(S.pop(), FT['respect'] + 0.1, -10); F(meow(0.5, 1.1), 65.6, -16)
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
