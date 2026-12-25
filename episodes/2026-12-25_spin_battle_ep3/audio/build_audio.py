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

WHEEL_LEN, FIGHT_LEN = 43.0, 60.0
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.5, 11.9, 19.85, 24.9, 31.7]
STOP_RED = [8.97, 14.05, 22.23, 27.44, 37.78]
STOP_YOU = [10.8, 15.65, 23.93, 30.62, 39.85]
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = 0.6, 36.05, 35.43, 41.1, 42.0, 4.4
FT = dict(slash1=2.2, crit1=14.85, crit2=16.6, crit3=24.2, dodge=25.45, call1=31.0, boom1=35.05, call2=38.0, boom2=41.15, reveal=42.4, one=43.3,
          last=45.55, ko=46.15, koFall=46.95, win=47.5, chick=48.65, eight=51.4, end=52.6, you=55.65, follow=57.0, make=58.05)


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the two jokes, pulses through the guaranteed spin, builds into FIGHT!"""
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
    seq(out, 0.0, 3.75, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.65 + j * (0.95 / 18))
    groove0, groove1 = 4.75, PITY - 0.05
    gags = [(16.3, ROUND_START[2]), (STOP_YOU[3] - 0.05, ROUND_START[4])]      # poison vs bones, and the chicken: drums drop out

    def step(i, t):
        if any(a <= t < b for a, b in gags): return
        bar = i // 16; s = i % 16
        root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    seq(out, groove0, groove1, bpm, step)
    # nobody has a rare yet: "guaranteed" stamp, then a pulse that grows until both wheels have stopped
    S.place(out, S.brass([57, 60, 64, 69], 0.7, 2400) * 0.35, PITY)
    S.place(out, S.brass([60, 64, 67, 72], 0.7, 2600) * 0.4, STOP_RED[4])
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
        k = (t - 40.4) / (FIGHT_T - 40.4)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 40.4, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts for the pecking chicken, holds its breath under both meteors and at HP 1, comic chicken tally, warm outro."""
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
    def comic(t0, t1):                                                          # tiptoe plucks while the chicken walks over
        def st(i, t):
            if i % 2 == 0: S.place(out, S.pluck([57, 64, 60, 64, 56, 62, 59, 62][(i // 2) % 8], 0.16, 1500), t, 0.45)
            if i % 4 == 0: S.place(out, S.bass(45 if (i // 16) % 2 == 0 else 40, 0.14, 500), t, 0.35)
        seq(out, t0, t1, 120, st)
    part(0.0, 6.4, False); part(7.0, 9.1, False)
    comic(9.2, 11.9)
    part(12.0, 19.4, True)
    comic(19.45, 21.7)
    part(21.8, FT['call1'] - 0.08, True)
    # Deem's meteor: called, one round of waiting, impact
    S.place(out, S.pad([57, 60, 63], 1.5, 900) * 0.6, FT['call1'])
    part(32.3, 34.2, True)
    S.place(out, S.whoosh(FT['boom1'] - 34.1, 150, 5000, 3) * 0.35, 34.1)
    S.place(out, S.pad([45, 52, 60], 1.3, 700) * 0.5, FT['boom1'] + 0.1)
    part(36.2, FT['call2'] - 0.08, True)
    S.place(out, S.pad([56, 60, 63], 1.4, 900) * 0.6, FT['call2'])
    part(39.25, 40.35, True)
    S.place(out, S.whoosh(FT['boom2'] - 40.3, 150, 5000, 3) * 0.4, 40.3)
    S.place(out, S.pad([45, 52, 60], FT['one'] - FT['boom2'], 700) * 0.5, FT['boom2'] + 0.1)
    # HP 1: heartbeat until the last arrow lands
    S.place(out, S.pad([57, 60, 63], FT['ko'] - FT['one'], 800) * 0.55, FT['one'])
    for j in range(4):
        S.place(out, K, FT['one'] + 0.1 + j * 0.62, 0.8); S.place(out, K, FT['one'] + 0.28 + j * 0.62, 0.5)
    comic(FT['chick'] + 0.1, FT['end'] - 0.3)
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
def twang():
    """Bow string: a falling buzzy pluck plus the snap of the string."""
    n = int(0.35 * S.SR); x = S.saw(S.glide(230, 150, 0.35), 0.35)[:n] * S.env_exp(n, 0.07)
    return S.norm(S.lowpass(x, 1800) + 0.5 * np.pad(S.pop(1800, 500, 0.04), (0, n))[:n], 0.9)


def creak():
    """The bow being drawn: quick little wooden ticks."""
    out = np.zeros(int(0.5 * S.SR), dtype=np.float32)
    for j in range(9): S.place(out, S.pop(260 + 25 * j, 200 + 25 * j, 0.03), 0.02 + j * 0.05, 0.4 + 0.05 * j)
    return S.norm(out, 0.8)


def blade():
    """Sword: inharmonic metal ring with a noisy edge."""
    d = 0.7; n = int(d * S.SR); x = sum(S.sine(f, d)[:n] * S.env_exp(n, tau) * g for f, tau, g in ((2140, 0.16, 0.5), (3370, 0.11, 0.4), (4980, 0.08, 0.3), (6210, 0.05, 0.2)))
    return S.norm(x + S.highpass(S.noise(d)[:n], 3500) * S.env_exp(n, 0.03) * 0.8, 0.9)


def bones(k=5):
    """Dry hollow clacks, like a xylophone laugh."""
    out = np.zeros(int((0.1 * k + 0.2) * S.SR), dtype=np.float32)
    for j in range(k):
        f = [880, 740, 990, 660, 830][j % 5]; n = int(0.1 * S.SR); S.place(out, (S.sine(f, 0.1)[:n] + 0.4 * S.sine(f * 2.76, 0.1)[:n]) * S.env_exp(n, 0.018), j * 0.1)
    return S.norm(out, 0.9)


def cluck(k=3):
    """Chicken: short nasal chirps, the last one longer and higher (bok bok bok-BAWK)."""
    out = np.zeros(int((0.16 * k + 0.4) * S.SR), dtype=np.float32)
    for j in range(k):
        big = j == k - 1 and k > 1; d = 0.26 if big else 0.08; f = S.glide(520, 980, d) if big else S.glide(620, 400, d)
        x = S.saw(f, d); x = S.bandpass(x, 1500 if big else 1150, 1.6) * S.adsr(len(x), 0.008, 0.03, 0.7, 0.05); S.place(out, x, j * 0.16)
    return S.norm(out, 0.9)


def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.55, -11); P(S.pop(500, 1000), 3.75, -14)           # title
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.2, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel_red = PITY_SPIN if k == 4 else T + RELEASE; rel_you = PITY_SPIN + 0.15 if k == 4 else T + RELEASE + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        if k < 4: P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)     # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(rel_red, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        if k < 4: P(S.transform(False), STOP_RED[k] + 0.02, -12); P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(bones(5), STOP_RED[0] + 0.25, -12)                                       # skeleton
    P(S.boing(), STOP_YOU[0] + 0.1, -14)                                       # goblin
    P(S.thud(), STOP_RED[1] + 0.1, -11); P(S.crunch(3), STOP_RED[1] + 0.15, -16)  # earth
    P(S.hiss(0.9), STOP_YOU[1] + 0.05, -16)                                    # poison
    P(S.sad_trombone(), 18.2, -15)                                             # ...against bones
    P(twang(), STOP_RED[2] + 0.1, -11); P(blade(), STOP_YOU[2] + 0.1, -13)     # bow, sword
    P(S.howl(1.4), STOP_RED[3] + 0.1, -14)                                     # wolf
    P(cluck(4), STOP_YOU[3] + 0.1, -10)                                        # chicken
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "guaranteed!" stamp
    P(S.whoosh(0.3, 600, 3000, 2), PITY_SPIN - 0.15, -14)
    for tm in (STOP_RED[4], STOP_YOU[4]):
        P(S.transform(True), tm + 0.02, -9); P(S.rumble_rise(0.8), tm + 0.1, -13); P(S.magic_sweep(0.9), tm - 0.1, -13)
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def slash(t, crit=False):
        F(S.whoosh(0.28, 900, 5200, 1.8), t - 0.16, -9); F(blade(), t, -8 if crit else -11)
        if crit: F(S.impact(1.4, 0.9), t, -6)
    def arrow(rel, hit):
        F(creak(), rel - 0.55, -17); F(twang(), rel, -9); F(S.whoosh(max(0.2, hit - rel), 1200, 4200, 2), rel, -13)
    def arrow_hit(t, db=-9): F(S.thud(0.2), t, db); F(S.pop(700, 240, 0.09), t, db - 4)
    def poison(t0, hit): F(S.hiss(0.9), t0, -12); F(S.whoosh(0.4, 500, 1800, 2), t0, -14); F(S.splat(), hit, -12)
    def peck(go, hit):
        steps(go, hit - 0.2, 0.15, -23); F(cluck(3), go + 0.05, -13); F(S.pop(1500, 700, 0.05), hit, -8); F(cluck(1), hit + 0.2, -13)
    def rock(rel, hit):
        F(S.rumble_rise(0.42), rel - 0.42, -14); F(S.whoosh(0.4, 200, 1200, 1.4), rel, -10); F(S.impact(0.9, 0.7), hit, -7); F(S.crunch(3), hit, -11)
    def bite(go, hit, crit=False):
        F(S.growl(0.7), go, -12); steps(go, hit - 0.25, 0.13, -20); F(S.crunch(2), hit, -7); F(S.bark(1, 300), hit + 0.02, -13)
        if crit: F(S.impact(1.4, 0.9), hit, -7)
    steps(0.4, 2.0, 0.2, -19); slash(FT['slash1']); F(S.whoosh(0.4, 500, 2200, 1.6), 2.5, -16); F(S.thud(0.2), 2.95, -16)
    arrow(3.75, 3.95); arrow_hit(3.95)
    poison(5.4, 5.8); F(bones(7), 6.75, -9); F(bones(5), 7.9, -11); F(S.pop(), 7.85, -13)          # the skeleton laughs it off
    peck(9.4, 11.15); F(S.boing(0.5), 11.35, -15)
    rock(12.5, 13.0); bite(13.75, FT['crit1'], True)
    steps(15.8, 16.4, 0.15, -18); slash(FT['crit2'], True); arrow(17.85, 18.05); arrow_hit(18.05)
    poison(18.6, 18.95); peck(19.4, 21.15); F(S.boing(0.5), 21.35, -15); rock(22.0, 22.45); bite(22.7, 23.05)
    steps(23.62, 24.05, 0.14, -18); slash(FT['crit3'], True)
    arrow(25.2, 25.75); F(S.whoosh(0.4, 2400, 500, 2), 25.65, -9); F(S.pop(), 25.67, -13); F(S.thud(0.2), 26.15, -18)      # dodged
    poison(26.8, 27.05); peck(27.2, 27.6); rock(27.85, 28.3); bite(28.55, 29.45)
    for call, boom in ((FT['call1'], FT['boom1']), (FT['call2'], FT['boom2'])):
        F(S.magic_sweep(1.2), call - 0.1, -9); F(S.gong(), call + 0.15, -13)
        F(S.rumble_rise(1.3), boom - 1.3, -8); F(S.whoosh(0.8, 3500, 250, 1.4), boom - 0.8, -9)
        F(S.impact(2.0, 1.4), boom, -3); F(S.roar(1.5), boom + 0.08, -13); F(S.crunch(4), boom + 0.35, -13); F(S.hiss(1.4), boom + 0.6, -21)
    arrow(33.42, 33.65); arrow_hit(33.65)
    F(cluck(4), 35.35, -15); poison(36.3, 36.6); peck(36.7, 37.1)
    steps(39.32, 39.65, 0.13, -18); slash(39.75); F(cluck(5), 41.7, -16)
    F(S.impact(0.8, 0.4), FT['one'], -11)                                                            # HP 1
    F(creak(), 44.5, -13); F(creak(), 45.0, -13); F(twang(), FT['last'], -5); F(S.whoosh(0.6, 700, 4200, 2), FT['last'], -8)
    arrow_hit(FT['ko'], -4); F(S.impact(1.6, 0.9), FT['ko'], -4); F(S.thud(), FT['koFall'], -6)
    F(S.fanfare(), FT['win'], -7); F(S.howl(1.1), FT['win'] + 0.1, -17)
    F(cluck(3), FT['chick'] + 0.05, -12); F(S.pop(), FT['chick'] + 1.9, -12)
    F(S.ding(), FT['eight'], -9); F(cluck(5), FT['eight'] + 0.15, -10)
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
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-8\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
