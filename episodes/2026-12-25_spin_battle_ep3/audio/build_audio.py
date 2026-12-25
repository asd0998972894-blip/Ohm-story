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

WHEEL_LEN, FIGHT_LEN = 41.1, 56.8
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.8, 13.5, 18.25, 23.65, 28.9]
STOP_RED = [9.4, 15.79, 20.79, 26.1, 33.15]
STOP_YOU = [12.67, 17.72, 22.87, 28.17, 37.85]
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = 0.6, 34.5, 36.08, 39.15, 40.05, 4.75
FT = dict(crit1=19.2, charge=20.4, throwB=21.45, boom=21.75, reveal=23.1, shout=31.12, scared=32.0, crit2=36.3, duel=39.2, lift=42.15,
          throwR=43.65, ko=43.95, koFall=44.7, win=45.4, card=47.83, end=49.5, you=52.6, follow=53.95, make=55.0)
SWORDS, HAMMERS = [3.8, 14.6, 27.35, 38.05], [5.05, 15.25, 28.05, 38.65]
ROCKS, FROGS = [7.7, 16.35, 25.35], [8.35, 16.8, 25.75]
WINDS, CHICKS = [(9.2, 9.95), (16.95, 17.3), (25.9, 26.25), (35.6, 36.3)], [12.35, 17.75, 26.65, 37.2]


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
    groove0, groove1 = 5.0, 32.0
    gag = (STOP_YOU[3] - 0.05, ROUND_START[4])                                 # ...a chicken: drums drop out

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
    # Red's last wheel is only a shout: short riser, comic stop, then a tense pad into the guaranteed spin
    S.place(out, S.whoosh(STOP_RED[4] - groove1 + 0.1, 150, 5000, 3) * 0.3, groove1)
    S.place(out, S.brass([57, 60, 64], 0.5, 2000) * 0.3, STOP_RED[4])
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
        k = (t - 38.45) / (FIGHT_T - 38.45)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 38.45, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts for the bomb, the shout and the 19 : 13 stand-off, warm outro."""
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
    part(0.0, 14.0, False)
    part(14.0, FT['charge'] - 0.08, True)
    # ultimate: riser, boom, then only a dark pad while the smoke hides Red
    S.place(out, S.whoosh(FT['boom'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([57, 60, 63], FT['boom'] - FT['charge'], 900) * 0.6, FT['charge'])
    S.place(out, S.pad([45, 52, 60], 24.8 - FT['boom'], 700) * 0.5, FT['boom'] + 0.1)
    part(24.8, 28.9, True)
    # the shout: everyone holds their breath, then a nervous tiptoe while the viewer trembles
    S.place(out, S.pad([45, 52, 57], FT['shout'] - 28.9, 800) * 0.55, 28.9)
    S.place(out, S.whoosh(1.6, 150, 3500, 3) * 0.25, FT['shout'] - 1.6)
    for q in range(14):
        S.place(out, S.pluck([57, 60, 56, 59][q % 4], 0.16, 1500), FT['scared'] + q * 0.2, 0.3)
    part(FT['scared'] + 2.9, FT['duel'] - 0.1, True)
    # 19 : 13, heartbeat
    S.place(out, S.pad([57, 60, 63], FT['lift'] - FT['duel'] + 0.1, 800) * 0.55, FT['duel'])
    for j in range(4):
        S.place(out, K, FT['duel'] + 0.1 + j * 0.7, 0.8); S.place(out, K, FT['duel'] + 0.28 + j * 0.7, 0.5)
    # the last boulder: toms climb to the hit
    S.place(out, S.whoosh(FT['ko'] - FT['lift'], 120, 4500, 3) * 0.35, FT['lift'])
    for j, k in enumerate(np.linspace(0, 1, 14)):
        S.place(out, S.tom(80 + 50 * k, 0.2), FT['lift'] + k * (FT['throwR'] - FT['lift']), 0.25 + 0.35 * k)
    # winner: bright chords under "only 19 left"
    for j, ch in enumerate([[60, 64, 67, 72], [57, 60, 65, 69], [59, 62, 67, 71]]):
        S.place(out, S.brass(ch, 0.6, 2200), FT['win'] + j * 1.3, 0.3); S.place(out, S.pad(ch, 1.5, 1500) * 0.6, FT['win'] + j * 1.3)
        for q in range(6): S.place(out, S.pluck(ch[q % 4], 0.25, 2200), FT['win'] + j * 1.3 + q * 0.2, 0.2)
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
def cluck(n=3, seed=2):
    """Chicken: short nasal chirps, the last one long and rising ("bok bok bok-AAK")."""
    r = np.random.default_rng(seed); out = np.zeros(int((0.13 * n + 0.4) * S.SR), dtype=np.float32)
    for i in range(n):
        last = i == n - 1; d = 0.24 if last else 0.075
        f = S.glide(520 + 40 * r.random(), 980 if last else 430, d)
        x = S.bandpass(S.saw(f, d) + 0.25 * S.noise(d), 1500, 1.2)
        S.place(out, S.fade(x, 0.006, 0.05), i * 0.13)
    return S.norm(out, 0.8)


def slash():
    """Flaming sword: fast air cut, a thin metal ring, a puff of fire."""
    out = np.zeros(int(0.75 * S.SR), dtype=np.float32)
    S.place(out, S.whoosh(0.24, 900, 6000, 1.6), 0.0, 1.0); S.place(out, S.bell(2350, 0.45), 0.1, 0.22); S.place(out, S.hiss(0.55), 0.12, 0.35); S.place(out, S.thud(0.25), 0.12, 0.6)
    return S.norm(out, 0.9)


def rocks_hit():
    out = np.zeros(int(0.9 * S.SR), dtype=np.float32)
    for j, g in enumerate((1.0, 0.8, 0.6)): S.place(out, S.thud(0.4), j * 0.05, g)
    S.place(out, S.crunch(3), 0.02, 0.5)
    return S.norm(out, 0.9)


def gust(d):
    x = S.sweep_filter(S.noise(d), lambda t: 500 + 900 * np.sin(np.pi * np.clip(t / d, 0, 1)) + 160 * np.sin(t * 19), 2.2)
    return S.norm(S.fade(x, 0.08, 0.25), 0.8)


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
        if k != 4: P(S.transform(k == 0), STOP_RED[k] + 0.02, -10 if k == 0 else -12)
        if k < 3: P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(S.growl(0.6), STOP_RED[0] + 0.15, -14); P(S.growl(0.5) , STOP_YOU[0] + 0.15, -15)   # goblins
    P(S.rumble_rise(0.7), STOP_RED[1], -13); P(rocks_hit(), STOP_RED[1] + 0.35, -15)       # earth
    P(gust(1.0), STOP_YOU[1], -13)                                             # wind
    P(S.magic_sweep(0.8), STOP_RED[2] - 0.1, -13); P(slash(), STOP_RED[2] + 0.15, -10)     # flaming sword (rare)
    P(S.impact(0.9, 0.6), STOP_YOU[2] + 0.2, -9)                               # giant hammer
    P(S.croak(2), STOP_RED[3] + 0.1, -11)                                      # frog
    P(cluck(4), STOP_YOU[3] + 0.1, -10)                                        # chicken
    P(S.roar(0.8), STOP_RED[4] + 0.05, -14); P(S.boing(), STOP_RED[4] + 0.75, -15)         # a shout?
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
    steps(0.4, 2.2, 0.21, -19); F(S.whoosh(0.5, 300, 2200, 1.4), 1.9, -13); F(S.pop(), 1.7, -13)      # 170 = 170
    for t in SWORDS: F(slash(), t - 0.13, -7)
    for t in HAMMERS: F(S.whoosh(0.25, 250, 1200, 1.5), t - 0.24, -13); F(S.impact(0.9, 0.7), t, -7)
    for t in ROCKS: F(S.rumble_rise(0.5), t - 0.75, -14); F(S.whoosh(0.28, 250, 1500, 1.6), t - 0.28, -13); F(rocks_hit(), t, -8)
    for t in FROGS: F(S.croak(1), t - 0.42, -13); F(S.splat(), t - 0.01, -11)
    for a, b in WINDS: F(gust(b - a + 0.6), a - 0.05, -9)
    for t in CHICKS[1:]: F(cluck(2, 5), t - 0.42, -11); F(S.pop(900, 300, 0.1), t, -12)
    F(S.boing(0.5), 9.5, -15); F(S.pop(), 10.07, -11)                                              # dodged
    steps(11.2, 12.2, 0.12, -22); F(cluck(3), 11.25, -13)                                          # the chicken runs in and pecks 3 times
    for j in range(3): F(S.pop(900, 300, 0.1), 12.35 + j * 0.36, -10)
    F(cluck(4, 7), 13.25, -13)
    for t in (6.55, 15.55, 28.45, 39.05): F(S.whoosh(0.35, 500, 2200, 1.6), t, -16)                # hop back
    for a, b in ((14.05, 14.4), (18.35, 18.75), (26.93, 27.2), (37.55, 37.88)): steps(a, b, 0.11, -17)
    F(S.whoosh(0.45, 300, 5000, 1.6), FT['crit1'] - 0.45, -9); F(slash(), FT['crit1'] - 0.13, -4); F(S.impact(1.5, 1.0), FT['crit1'], -5)   # critical
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -9); F(S.shimmer(1.0), FT['charge'] + 0.1, -16)
    F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['boom'], -3); F(gust(1.6), FT['boom'] + 0.1, -11); F(S.hiss(1.6), FT['boom'] + 0.7, -20)
    F(S.growl(0.7), FT['reveal'], -13)                                                             # still standing
    F(S.whoosh(0.9, 1500, 400, 1.6), 30.2, -13); F(S.roar(1.3), FT['shout'], -4); F(S.impact(1.2, 0.8), FT['shout'], -8); F(cluck(5, 9), 31.6, -13)   # the shout
    for j in range(11): F(S.tick(), FT['scared'] + 0.3 + j * 0.23, -17)                            # teeth chattering
    F(S.impact(1.5, 1.0), FT['crit2'], -5)                                                         # wind critical
    F(S.impact(0.8, 0.4), FT['duel'], -11)                                                         # 19 : 13
    F(S.rumble_rise(1.4), FT['lift'], -8); F(S.whoosh(0.32, 200, 2000, 1.4), FT['throwR'], -8)
    F(S.impact(1.8, 1.2), FT['ko'], -3); F(rocks_hit(), FT['ko'] + 0.03, -6); F(cluck(4, 11), FT['ko'] + 0.15, -14); F(S.thud(), FT['koFall'], -5)
    F(S.fanfare(), FT['win'], -7); F(S.croak(2), 46.2, -16)
    F(S.pop(), FT['card'], -11); F(S.impact(0.8, 0.4), FT['card'], -13)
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
