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

WHEEL_LEN, FIGHT_LEN = 1333 / 30, 72.4                                     # exact length of the rendered shots
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.7, 12.5, 20.1, 26.1, 31.1]
STOP_RED = [9.21, 14.62, 22.62, 28.55, 34.31]
STOP_YOU = [11.15, 16.29, 24.59, 30.12, 39.01]
RELEASE, PITY_SPIN, PITY, MERGE, BONUS, FIGHT_T, SPLIT = 0.6, 35.5, 37.1, 40.35, 41.6, 43.4, 4.4
FT = dict(peel1=4.5, peel1Land=5.0, slip1=5.55, fall1=6.5, up1=10.95, crit=24.05, charge=29.45, throwB=30.5, boom=30.8, reveal=32.55,
          kick=36.2, rage=39.15, two=50.15, peel2=52.4, peel2Land=52.9, slip2=53.65, fall2=54.6, ko=59.2, koFall=60.0, win=60.9,
          card=62.25, banana=63.55, end=64.8, you=67.95, follow=69.3, make=70.35)
THRUSTS = [2.1, 11.9, 19.4, 28.8, 37.6, 48.1]
SLAPS = [4.18, 12.5, 21.95, 40.75, 51.95]
FIRES = [(8.05, 9.0, -9), (17.85, 18.35, -11), (22.6, 23.2, -10), (33.85, 34.35, -11), (45.15, 46.1, -5), (56.75, 57.75, -6)]
WATERS = [(13.95, 14.85, -7), (25.55, 26.35, -9), (41.75, 42.5, -9)]
CATS = [10.35, 18.6, 24.05, 34.65, 46.3]
FROGS = [16.95, 27.05, 42.95]
HEALS = [2.4, 12.1, 14.5, 20.75, 26.05, 29.0, 36.55, 37.8, 42.2, 48.45]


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the banana gag and the pity spin, builds into FIGHT!"""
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
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.95 + j * (0.85 / 18))
    groove0, groove1 = 4.8, 33.0
    gag = (STOP_YOU[2] - 0.05, ROUND_START[3])                                 # a banana?!: drums drop out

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
    # Red's last wheel, then a short hush before the guaranteed spin
    S.place(out, S.whoosh(STOP_RED[4] - groove1 + 0.1, 150, 4000, 3) * 0.3, groove1)
    S.place(out, S.brass([57, 60, 64], 0.6, 2200) * 0.3, STOP_RED[4])
    S.place(out, S.pad([57, 60, 64], PITY_SPIN - STOP_RED[4] + 0.4, 1000) * 0.5, STOP_RED[4])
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
        k = (t - 39.7) / (FIGHT_T - 39.7)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 39.7, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts for both banana slips, holds its breath for the bomb smoke, the howl and HP 2, warm outro."""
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
    part(0.0, FT['slip1'] - 0.08, False)
    part(FT['fall1'] + 0.6, 13.1, False)
    part(13.1, FT['charge'] - 0.08, True)
    # ultimate: riser, boom, then only a dark pad while the smoke hides Red
    S.place(out, S.whoosh(FT['boom'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    S.place(out, S.pad([57, 60, 63], FT['boom'] - FT['charge'], 900) * 0.6, FT['charge'])
    S.place(out, S.pad([45, 52, 60], FT['reveal'] - FT['boom'], 700) * 0.5, FT['boom'] + 0.1)
    part(FT['reveal'], 38.1, True)
    # the wolf goes berserk: low drone under the howl, then full speed
    S.place(out, S.pad([45, 48, 52], 2.4, 900) * 0.6, 38.1)
    for j in range(6): S.place(out, S.tom(80, 0.25), FT['rage'] + 0.35 + j * 0.16, 0.25 + 0.08 * j)
    part(40.3, FT['two'] - 1.2, True)
    # HP 2: heartbeat
    S.place(out, S.pad([57, 60, 63], 2.9, 800) * 0.55, 48.95)
    for j in range(4):
        S.place(out, K, 49.05 + j * 0.65, 0.8); S.place(out, K, 49.23 + j * 0.65, 0.5)
    part(51.6, FT['slip2'] - 0.08, False)
    part(FT['fall2'] + 0.4, 57.9, True)
    # hush before the last scratch, then a happy win groove
    S.place(out, S.pad([57, 60, 64], FT['ko'] - 57.9, 1000) * 0.5, 57.9)
    wprog = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]]
    def won(i, t):
        s = i % 16; ch = wprog[(i // 8) % 4]
        if s % 4 == 0: S.place(out, K, t, 0.6)
        if s in (4, 12): S.place(out, S.clap(), t, 0.4)
        if s % 2 == 0: S.place(out, S.pluck(ch[(s // 2) % 3] + 12, 0.25, 2600), t, 0.25); S.place(out, S.bass(ch[0] - 24, 0.18, 700), t, 0.35)
    seq(out, FT['win'] + 0.3, FT['end'] - 0.15, 130, won)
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
def meow(angry=False):
    """Small synthetic cat: a voiced glide up then down through a moving formant."""
    d = 0.4 if angry else 0.6; n = len(S.t_(d)); k = np.linspace(0, 1, n)
    f = (620 + 420 * np.sin(np.pi * k ** 0.7)) * (1.25 if angry else 1) * (1 + 0.012 * np.sin(2 * np.pi * 26 * k * d))
    ph = 2 * np.pi * np.cumsum(f) / S.SR
    x = sum(np.sin(h * ph) * a for h, a in ((1, 0.6), (2, 1.0 * np.sin(np.pi * k) + 0.2), (3, 0.6 * np.sin(np.pi * k)), (4, 0.25)))
    if angry: x = x + 0.5 * S.highpass(S.noise(d)[:n], 2500)
    return S.norm((x * np.sin(np.pi * np.clip(k * 1.05, 0, 1)) ** 0.6).astype(np.float32), 0.8)


def claws():
    """Three quick scratches."""
    out = np.zeros(int(0.35 * S.SR), dtype=np.float32)
    for j in range(3): S.place(out, S.whoosh(0.12, 5500, 2200, 2.5), j * 0.055, 0.9)
    return S.norm(out, 0.85)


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
        P(S.transform(k == 0), STOP_RED[k] + 0.02, -10 if k == 0 else -12)
        if k != 2: P(S.transform(k == 0), STOP_YOU[k] + 0.02, -10 if k == 0 else -12)
    P(S.screech(0.6), STOP_RED[0] + 0.25, -19)                                 # vampire bat
    P(S.howl(1.4), STOP_YOU[0] + 0.15, -14)                                    # werewolf
    P(S.water_blast(0.9), STOP_RED[1] + 0.05, -16)                             # water
    P(S.roar(1.0), STOP_YOU[1] + 0.05, -16)                                    # fire
    P(S.whoosh(0.4, 700, 3500, 2), STOP_RED[2] + 0.1, -13)                     # spear
    P(S.boing(), STOP_YOU[2] + 0.05, -14); P(S.sad_trombone(), STOP_YOU[2] + 0.15, -15)   # banana...
    P(S.croak(2), STOP_RED[3] + 0.1, -11)                                      # frog
    P(meow(), STOP_YOU[3] + 0.15, -11)                                         # cat
    P(S.whoosh(0.35, 500, 2600, 2), STOP_RED[4] + 0.1, -11); P(S.thud(), STOP_RED[4] + 0.4, -12)   # spin kick
    P(S.whoosh(0.3, 600, 3000, 2), PITY_SPIN - 0.15, -14)                      # the viewer's guaranteed spin
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "guaranteed!" stamp
    P(S.impact(1.2, 0.8), STOP_YOU[4] + 0.05, -9); P(S.rumble_rise(0.8), STOP_YOU[4] + 0.1, -13)   # bomb
    P(S.pop(), BONUS, -10); P(S.magic_sweep(0.7), BONUS, -15)                  # viewer bonus shown
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def smack(t, db=-9): F(S.splat(), t - 0.01, db); F(S.pop(900, 300, 0.1), t, db - 5)          # banana slap
    steps(0.4, 1.9, 0.21, -19)
    for h in THRUSTS: F(S.whoosh(0.28, 700, 3800, 2.2), h - 0.2, -10); F(S.thud(0.3), h, -7); F(S.pop(1400, 500, 0.07), h, -13)
    for h in SLAPS: smack(h)
    for a, b, db in FIRES: F(S.roar(b - a + 0.5), a - 0.05, db); F(S.hiss(0.6), a + 0.2, db - 9)
    for a, b, db in WATERS: F(S.water_blast(b - a + 0.4), a - 0.05, db); F(S.hiss(1.1), a + 0.5, db - 8)   # steam
    F(S.impact(1.2, 0.8), 14.15, -8)
    for c in CATS: F(meow(True), c - 0.32, -12); F(claws(), c - 0.02, -9)
    F(S.impact(1.4, 1.0), FT['crit'], -6)
    for g in FROGS: F(S.croak(1), g - 0.4, -13); F(S.whoosh(0.18, 1200, 4000, 2), g - 0.14, -15); F(S.splat(), g, -12)
    for h in HEALS: F(S.magic_sweep(0.45), h - 0.1, -13 if h == 20.75 else -20)
    F(S.whoosh(0.35, 800, 3500, 2), FT['peel1'], -14); F(S.splat(), FT['peel1Land'], -13); steps(5.2, 5.5, 0.13, -16)
    F(S.slip(), FT['slip1'], -6); F(S.boing(0.5), FT['slip1'] + 0.5, -14); F(S.thud(), FT['fall1'], -5)
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -9); F(S.shimmer(1.0), FT['charge'] + 0.1, -16)
    F(S.whoosh(0.3, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['boom'], -3); F(S.roar(1.4), FT['boom'] + 0.1, -11); F(S.hiss(1.4), FT['boom'] + 0.7, -20)
    F(S.growl(0.7), FT['reveal'] + 0.2, -13)                                                       # still standing
    for j in range(3): F(S.whoosh(0.22, 500, 2600, 2), 35.6 + j * 0.2, -13 + j)                     # spinning in
    F(S.impact(1.2, 0.9), FT['kick'], -6); F(S.thud(), 36.65, -10)
    F(S.growl(0.7), 38.4, -13); F(S.howl(1.5), FT['rage'], -8); F(S.impact(1.2, 0.8), FT['rage'], -11)
    F(S.rumble_rise(0.9), 44.2, -13); F(S.impact(1.2, 0.7), 45.35, -9)
    F(S.impact(1.2, 0.8), 48.1, -7); F(S.impact(0.8, 0.4), FT['two'], -12)                         # HP 2
    F(S.whoosh(0.35, 800, 3500, 2), FT['peel2'], -14); F(S.splat(), FT['peel2Land'], -12); steps(53.2, 53.6, 0.15, -16)
    F(S.slip(), FT['slip2'], -5); F(S.boing(0.5), FT['slip2'] + 0.4, -13); F(S.thud(), FT['fall2'], -4)
    F(S.growl(0.6), 55.9, -13)
    F(meow(), 58.6, -9); F(claws(), FT['ko'] - 0.03, -5); F(S.impact(1.6, 0.8), FT['ko'], -5); F(S.thud(), FT['koFall'], -7)
    F(S.fanfare(), FT['win'], -7); F(meow(), FT['win'] + 1.3, -14)
    F(S.pop(), FT['card'] + 0.35, -11); F(S.pop(), FT['banana'], -10); F(S.shimmer(0.9), FT['banana'] + 0.05, -15)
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
