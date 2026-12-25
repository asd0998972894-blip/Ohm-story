"""Spin Battle Tee vs Red: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-25_spin_battle_tee/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_tee/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Same music style as the other Spin Battle episodes. All beat times are read from engine/episodes/spin_battle_tee/beats.js.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-25_spin_battle_tee'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

# ---- beats: read from the shots' own timing file, so sound and picture can never drift apart
B = json.loads(subprocess.check_output(['node', '-e', f"import('{(ROOT / 'engine/episodes/spin_battle_tee/beats.js').as_posix()}').then(m=>console.log(JSON.stringify({{W:m.W,T:m.T,ACTS:m.ACTS}})))"]))
W, FT, ACTS = B['W'], B['T'], B['ACTS']
WHEEL_LEN, FIGHT_LEN = W['DURATION'], FT['DURATION']
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)
ROUND_START, STOP_RED, STOP_YOU = W['START'], W['STOP_R'], W['STOP_V']
RELEASE, PITY_SPIN, PITY, MERGE, FIGHT_T, SPLIT = 0.6, W['PITY_SPIN'], W['PITY'], W['MERGE'], W['FIGHT'], W['SPLIT'][0]


def blank():
    return np.zeros(N, dtype=np.float32)


# ================================================================ narration
def build_narration():
    js = ROOT / 'engine/episodes/spin_battle_tee/vo_cues.js'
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
    seq(out, 0.0, 3.5, bpm, hook)
    for j, k in enumerate(np.linspace(0, 1, 18)):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 3.4 + j * (0.95 / 18))
    groove0, groove1 = 4.4, STOP_RED[4] - 0.05
    gag = (16.45, ROUND_START[2])                                              # "wait... wind blows poison away": drums drop out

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
    # a chair?! everything stops, only a quiet pad
    S.place(out, S.pad([57, 60, 64], PITY_SPIN - STOP_RED[4] + 0.3, 900) * 0.5, STOP_RED[4] + 0.1)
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
        k = (t - (MERGE - 0.6)) / (FIGHT_T - (MERGE - 0.6))
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, (MERGE - 0.6), FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Breathes for the bomb smoke, turns darker and harder when the werewolf goes berserk, warm outro."""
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
    P = lambda ms, a, b, cut, g: S.place(out, S.pad(ms, b - a, cut) * g, a)
    part(0.0, 17.3, False)
    P([57, 60, 64], 17.3, 18.9, 1200, 0.5)                                       # the poison blows away: a comic breath
    part(18.9, FT['charge'] - 0.08, True)
    S.place(out, S.whoosh(FT['boom'] - FT['charge'], 150, 5000, 3) * 0.35, FT['charge'])
    P([57, 60, 63], FT['charge'], FT['boom'], 900, 0.6)
    P([45, 52, 60], FT['boom'] + 0.1, FT['reveal'], 700, 0.5)                    # smoke
    part(FT['reveal'], 35.1, True)
    # nearly dead: heartbeat, then the howl
    P([57, 60, 63], 35.1, FT['rage'] + 0.1, 800, 0.55)
    for j in range(2):
        S.place(out, K, 35.2 + j * 0.65, 0.8); S.place(out, K, 35.38 + j * 0.65, 0.5)
    P([45, 51, 57], FT['rage'], 38.0, 1300, 0.6)
    for j in range(8): S.place(out, S.tom(80 + 6 * j, 0.25), FT['rage'] + 0.7 + j * 0.0875 * 1.0, 0.3 + 0.05 * j)
    part(37.6, 44.7, True)
    P([57, 60, 63], 44.7, FT['ko'], 800, 0.55)
    for j in range(3):
        S.place(out, K, 44.8 + j * 0.65, 0.8); S.place(out, K, 44.98 + j * 0.65, 0.5)
    S.place(out, S.whoosh(FT['ko'] - FT['giant'], 150, 4500, 3) * 0.35, FT['giant'])
    P([45, 52, 57], FT['ko'] + 0.1, FT['win'], 700, 0.5)
    # the unused chair: light, cheeky plucks
    for j, (r, ch) in enumerate([(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [59, 62, 67])]):
        tt = FT['win'] + 0.9 + j * 1.1
        if tt > FT['end'] - 0.3: break
        S.place(out, S.bass(r, 0.3), tt, 0.4); S.place(out, S.pad(ch, 1.2, 1300) * 0.4, tt)
        for q in range(4): S.place(out, S.pluck(ch[q % 3] + 12, 0.25, 2400), tt + q * 0.275, 0.25)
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
def wind(dur):
    """Howling gust: noise through two slowly wobbling bands."""
    x = S.sweep_filter(S.noise(dur), lambda t: 500 + 420 * np.sin(5.2 * t + 0.4) + 500 * t / dur, 3.0) + 0.5 * S.sweep_filter(S.noise(dur), lambda t: 1500 + 700 * np.sin(7.1 * t), 6.0)
    n = len(x); env = np.minimum(1, np.arange(n) / (0.22 * n)) * np.minimum(1, (n - np.arange(n)) / (0.35 * n))
    return S.norm(x * env, 0.9)


def clang(dur=0.9, f=420):
    """Struck metal plate: inharmonic partials plus a short click."""
    t = S.t_(dur); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 5), (2.76, .7, 7), (5.4, .5, 10), (8.9, .3, 15), (1.52, .5, 6)))
    n = S.noise(0.03); x[:len(n)] += n * np.linspace(1, 0, len(n)); return S.norm(x, 0.9)


def blade(dur=0.8):
    """Sword ring: a high shing."""
    t = S.t_(dur); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((2350, 1, 6), (3710, .7, 7), (5230, .5, 9)))
    return S.norm(S.fade(x + 0.5 * S.whoosh(dur, 2500, 6500, 3)[:len(x)], 0.02, 0.05), 0.8)


def knock():
    """Wooden chair leg on stone."""
    t = S.t_(0.18); x = np.sin(2 * np.pi * 310 * t) * np.exp(-t * 45) + 0.6 * np.sin(2 * np.pi * 740 * t) * np.exp(-t * 70); n = S.noise(0.01); x[:len(n)] += n * 0.5
    return S.norm(x, 0.9)


def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- hook + wheels
    P(S.whoosh(0.5, 300, 3000), 0.0, -12); P(S.pop(), 0.25, -13)               # guest name tag
    P(S.impact(1.0, 0.5), 2.5, -11); P(S.pop(500, 1000), 3.15, -14)           # title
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
        P(S.transform(k == 0), STOP_RED[k] + 0.02, -10 if k == 0 else -13)
        if k < 4: P(S.transform(False), STOP_YOU[k] + 0.02, -12)
    P(S.screech(0.6), STOP_RED[0] + 0.25, -19)                                 # vampire bat
    P(S.growl(0.9), STOP_YOU[0] + 0.1, -11)                                     # werewolf
    P(wind(1.3), STOP_RED[1], -10)                                             # wind
    P(S.hiss(0.9), STOP_YOU[1] + 0.05, -15)                                    # poison
    P(S.boing(), 17.3, -15); P(wind(0.9), 17.4, -13)                           # wait, wind beats poison
    P(clang(), STOP_RED[2] + 0.05, -14)                                        # shield
    P(blade(), STOP_YOU[2] + 0.05, -12)                                        # sword
    P(S.howl(1.4), STOP_RED[3] + 0.15, -14)                                    # wolf
    P(S.croak(2), STOP_YOU[3] + 0.1, -11); P(S.boing(), STOP_YOU[3] + 0.05, -17)   # frog
    P(S.sad_trombone(), STOP_RED[4] + 0.1, -13); P(knock(), STOP_RED[4] + 0.02, -10)   # a chair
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
    for a, b, c in ((0.3, 1.8, 4.75), (12.7, 13.2, 14.95), (20.6, 20.95, 22.4), (30.55, 31.0, 32.55), (39.4, 39.72, 41.75)):   # run in / hop out (fight.js MELEE)
        steps(a, b, 0.19, -18); F(S.whoosh(0.4, 400, 1800, 1.5), c, -17)
    for a in ACTS:                                                              # one sound recipe per kind of action, on its real moment
        h, k, red, crit = a['h'], a['k'], a['by'] == 'red', a.get('crit')
        if a.get('res') == 'block': F(S.whoosh(0.22, 900, 4500, 2), h - 0.18, -13); F(clang(), h, -6)
        elif a.get('res') == 'dodge': F(S.hiss(0.8), h - 0.5, -14); F(S.whoosh(0.35, 500, 3200, 2), h - 0.2, -9)
        elif k == 'weapon' and red:
            F(S.whoosh(0.25, 300, 1800, 1.6), h - 0.22, -13); F(clang(0.5, 260), h, -12); F(S.impact(1.4 if crit else 0.7, 0.9 if crit else 0.45), h, -5 if crit else -9)
        elif k == 'weapon': F(S.whoosh(0.22, 900, 4500, 2), h - 0.18, -12); F(blade(0.5), h - 0.02, -14); F(S.impact(0.6, 0.35), h, -10)
        elif k == 'power' and red:
            if h == FT['ko']: F(wind(2.6), FT['giant'], -5); F(S.impact(1.8, 1.0), h, -4); F(wind(1.2), h, -9)
            else: F(wind(1.4), h - 0.8, -8); F(S.impact(0.9, 0.5), h, -9)
        elif k == 'power': F(S.hiss(0.9), h - 0.5, -12); F(S.whoosh(0.4, 500, 1800, 2), h - 0.45, -15); F(S.splat(), h, -9)
        elif k == 'pet' and red: F(S.growl(0.4), h - 0.45, -13); F(S.crunch(2), h, -8)
        elif k == 'pet': F(S.croak(1), h - 0.45, -13); F(S.whoosh(0.18, 1200, 4000, 2), h - 0.12, -16); F(S.splat(), h, -11)
    F(S.magic_sweep(0.9), 8.6, -15)                                             # drains blood
    F(wind(1.2), 18.0, -8); F(S.pop(900, 1500), 18.6, -14)                      # poison blown off
    F(S.rumble_rise(FT['throwB'] - FT['charge']), FT['charge'], -9); F(S.shimmer(1.0), FT['charge'] + 0.1, -16)
    F(S.whoosh(0.35, 300, 2500, 1.4), FT['throwB'], -9)
    F(S.impact(1.8, 1.2), FT['boom'], -3); F(S.roar(1.4), FT['boom'] + 0.1, -14); F(S.hiss(1.6), FT['boom'] + 0.7, -20)
    F(S.growl(0.7), FT['reveal'], -14)                                          # still standing
    F(S.impact(0.8, 0.4), 34.8, -13)                                            # HP 31
    F(S.howl(1.5), FT['rage'] - 0.1, -8); F(S.impact(1.4, 0.8), FT['rage'], -8); F(S.growl(0.8), 37.35, -11)      # berserk
    F(S.thud(), FT['koFall'], -4)
    F(S.fanfare(), FT['win'], -7); F(S.howl(1.3), FT['win'] + 0.2, -19)
    F(S.pop(), FT['card'] + 0.35, -11)
    for j in range(4): F(knock(), FT['card'] + 0.62 + j * 0.604, -13 - j)       # the chair hops
    F(S.impact(0.8, 0.4), FT['unused'], -11); F(S.boing(), FT['unused'] + 0.05, -14)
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
