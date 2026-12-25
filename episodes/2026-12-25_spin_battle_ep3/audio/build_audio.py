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

WHEEL_LEN, FIGHT_LEN = 39.6, 65.9
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [6.65, 12.2, 17.2, 22.2, 27.1]
STOP_RED = [9.13, 14.75, 19.36, 24.6, 33.96]
STOP_YOU = [11.14, 16.39, 21.54, 26.45, 36.31]
RELEASE, PITY, PITY_SPIN, MERGE, FIGHT_T, SPLIT = 0.6, 31.06, 31.7, 37.75, 38.55, 4.75
FT = dict(callY=31.0, fallY=34.1, boomY=35.15, landY=35.75, callR=39.0, fallR=42.15, boomR=42.95, landR=43.55, eleven=46.9,
          ko=52.6, koFall=53.35, win=53.9, card=55.9, end=58.3, you=61.4, follow=62.75, make=63.85)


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the double guarantee, pulses through that spin, builds into FIGHT!"""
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
    groove0, groove1 = 5.0, PITY - 0.05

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
    S.place(out, S.brass([57, 60, 64, 69], 0.7, 2400) * 0.35, STOP_RED[4])
    # drums build into FIGHT!
    T = S.tom; B0 = 37.1

    def build(i, t):
        k = (t - B0) / (FIGHT_T - B0)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, B0, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Holds its breath while each meteor falls and at HP 11, warm outro."""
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
    part(0.0, 17.55, False)
    part(17.55, FT['callY'] - 0.05, True)
    # each meteor: riser + dark pad while it falls, a short breath after the boom, then the drums come back
    for call, boom, back in ((FT['callY'], FT['boomY'], 36.75), (FT['callR'], FT['boomR'], 44.7)):
        S.place(out, S.whoosh(boom - call, 120, 5000, 3) * 0.35, call)
        S.place(out, S.pad([57, 60, 63], boom - call, 900) * 0.6, call)
        for j, u in enumerate(np.arange(call, boom - 0.2, 0.4)): S.place(out, S.tom(70 + 4 * j, 0.3), u, 0.25 + 0.04 * j)
        S.place(out, S.pad([45, 52, 60], back - boom, 700) * 0.5, boom + 0.1)
    part(36.75, FT['callR'] - 0.05, True)
    part(44.7, 45.65, True)
    # HP 11: heartbeat
    S.place(out, S.pad([57, 60, 63], 2.2, 800) * 0.55, 45.7)
    for j in range(3):
        S.place(out, K, 45.8 + j * 0.68, 0.8); S.place(out, K, 45.98 + j * 0.68, 0.5)
    part(47.9, 50.7, True)
    # the last rock goes up
    S.place(out, S.whoosh(FT['ko'] - 50.75, 150, 5000, 3) * 0.35, 50.75); S.place(out, S.pad([57, 60, 63], FT['ko'] - 50.75, 900) * 0.6, 50.75)
    for j, u in enumerate(np.arange(50.75, FT['ko'] - 0.15, 0.2)): S.place(out, S.tom(80 + 6 * j, 0.2), u, 0.2 + 0.05 * j)
    # Red's win: bright chords under the closing line
    for j, ch in enumerate([[60, 64, 67, 72], [57, 60, 65, 69], [59, 62, 67, 71]]):
        tt = 54.9 + j * 1.15; S.place(out, S.pad(ch, 1.4, 1600) * 0.75, tt); S.place(out, K, tt, 0.6)
        for q in range(6): S.place(out, S.pluck(ch[q % 4] + 12, 0.25, 2400), tt + q * 0.19, 0.2)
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
    P(S.impact(1.0, 0.5), 2.5, -11); P(S.pop(500, 1000), 3.4, -14)             # title
    P(S.whoosh(0.6, 300, 2500), SPLIT - 0.4, -10)                              # split opens
    for k in range(5):
        T = ROUND_START[k]; rel = [PITY_SPIN, PITY_SPIN + 0.03] if k == 4 else [T + RELEASE, T + RELEASE + 0.03]
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), rel[0] - 0.15, -16)                    # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(rel[0], STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel[1], STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        if k < 4: P(S.transform(False), STOP_RED[k] + 0.02, -12)
        if 0 < k < 4: P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(S.splat(), STOP_RED[0] + 0.15, -10)                                      # slime
    P(S.boing(), STOP_YOU[0] + 0.05, -14)                                      # ...just a human
    P(S.crunch(2), STOP_RED[1] + 0.1, -13); P(S.thud(), STOP_RED[1] + 0.1, -11)  # earth
    P(S.whoosh(0.8, 300, 1800, 1.2), STOP_YOU[1] + 0.05, -11)                  # fire
    P(S.whoosh(0.3, 400, 1800, 2), STOP_RED[2] + 0.25, -13); P(S.thud(0.3), STOP_RED[2] + 0.1, -13)     # bat
    P(S.bell(2600, 0.7), STOP_YOU[2] + 0.1, -15); P(S.whoosh(0.2, 1500, 5000, 2), STOP_YOU[2] + 0.1, -13)  # sword
    P(S.bark(2), STOP_RED[3] + 0.15, -12); P(S.croak(2), STOP_YOU[3] + 0.1, -11)
    P(S.impact(0.9, 0.5), PITY, -10); P(S.shimmer(0.9), PITY + 0.05, -15)      # "both guaranteed!" stamp
    for st in (STOP_RED[4], STOP_YOU[4]):                                      # two meteors
        P(S.transform(True), st + 0.02, -9); P(S.rumble_rise(0.8), st + 0.1, -13)
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset). Hit times = EVENTS in fight.js
    F = lambda x, t, db: P(x, FIGHT0 + t, db)
    def sword(t, crit=False):
        F(S.whoosh(0.22, 1200, 5000, 2), t - 0.12, -12); F(S.bell(2300, 0.35), t, -20); F(S.splat(), t, -10); F(S.thud(0.3), t, -11)
        if crit: F(S.impact(1.4, 0.9), t, -8)
    def bat(t): F(S.whoosh(0.25, 400, 2000, 1.8), t - 0.15, -12); F(S.thud(0.35), t, -6); F(S.pop(700, 250, 0.1), t, -13)
    def fire(t, crit=False):
        F(S.whoosh(0.9, 250, 1600, 1.1), t - 0.35, -8); F(S.hiss(0.6), t - 0.1, -17); F(S.impact(0.7, 0.4), t, -12)
        if crit: F(S.impact(1.6, 1.0), t, -8); F(S.whoosh(0.9, 200, 1400, 1), t + 0.1, -10)
    def rock(t, crit=False, lead=0.9):
        F(S.rumble_rise(lead), t - lead, -14); F(S.whoosh(0.35, 250, 1200, 1.4), t - 0.3, -11); F(S.crunch(2), t, -8); F(S.thud(), t, -6)
        if crit: F(S.impact(1.5, 0.9), t, -8)
    def frog(t): F(S.croak(1), t - 0.45, -14); F(S.splat(), t, -14)
    def dog(t, crit=False): F(S.bark(1), t - 0.35, -12); F(S.crunch(2), t, -9 if crit else -12)
    def heal(t, db=-21): F(S.shimmer(0.5), t - 0.05, db); F(S.pop(300, 700, 0.12), t, db + 4)
    for t in np.arange(0.4, 1.45, 0.21): F(S.thud(0.18), t, -19)               # run in
    for t, c in ((2.2, 0), (13.6, 0), (18.25, 1), (24.65, 0), (41.75, 0)): sword(t, c)
    for t in (3.75, 14.35, 19.65, 25.35, 33.4, 45.25): bat(t)
    for t, c in ((8.75, 0), (15.4, 0), (20.75, 0), (27.15, 1), (37.35, 0), (49.5, 1)): fire(t, c)
    for t, c, l in ((11.25, 0, 0.9), (16.65, 0, 0.9), (22.65, 1, 1.3), (28.95, 0, 0.9), (FT['ko'], 1, 1.8)): rock(t, c, l)
    for t in (10.0, 15.95, 21.25, 28.2, 37.95, 50.3): frog(t)
    for t, c in ((12.1, 0), (17.15, 0), (23.55, 1), (29.55, 0)): dog(t, c)
    F(S.shimmer(1.2), 5.8, -13); F(S.splat(), 5.85, -14)                       # the slime heals itself (first time, featured)
    for t in (12.75, 14.65, 17.4, 19.95, 23.95, 25.65, 29.9, 33.75, 40.95, 45.6): heal(t)
    for call, fall, boom, land in ((FT['callY'], FT['fallY'], FT['boomY'], FT['landY']), (FT['callR'], FT['fallR'], FT['boomR'], FT['landR'])):
        F(S.magic_sweep(1.2), call + 0.3, -13); F(S.rumble_rise(2.2), call + 0.7, -13)
        F(S.whoosh(boom - fall, 2500, 250, 1.3), fall, -7); F(S.rumble_rise(boom - fall), fall, -8)
        F(S.impact(2.0, 1.3), boom, -5); F(S.roar(1.4), boom + 0.05, -14); F(S.crunch(3), boom + 0.15, -13); F(S.thud(), land, -7)
    F(S.impact(0.8, 0.4), FT['eleven'], -12)                                   # HP 11
    F(S.thud(), FT['koFall'], -6)
    F(S.fanfare(), FT['win'], -8); F(S.howl(1.3), FT['win'] + 0.3, -20)
    F(S.pop(), FT['card'] + 0.2, -11); F(S.impact(0.8, 0.4), FT['card'] + 0.2, -13)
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
    # effects step back 5 dB while Ohm is speaking, so no line gets buried under a hit
    talk = np.convolve(np.abs(narr[::48]) > 0.01, np.ones(300), 'same') > 0
    duck = np.convolve(np.pad(np.where(talk, 0.56, 1.0), 40, mode='edge'), np.ones(81) / 81, 'valid')
    S.write(AUD / 'sfx_bed.wav', S.norm(sfx_bed() * np.repeat(duck, 48)[:N].astype(np.float32), 0.9))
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
