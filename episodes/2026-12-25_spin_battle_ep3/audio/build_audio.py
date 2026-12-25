"""Spin Battle EP3: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-25_spin_battle_ep3/audio/build_audio.py

Inputs : audio/vo/<id>.mp3 (ElevenLabs narration) + engine/episodes/spin_battle_ep3/vo_cues.js
Needs  : cd engine && npm install (fight.js is imported by node for its hit times)
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Same music style as EP1/EP2. Wheel times mirror wheel_split.js; fight hits and beats are read straight from fight.js.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-25_spin_battle_ep3'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

WHEEL_LEN, FIGHT_LEN = 35.6, 67.4
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats of the wheel part (copied from wheel_split.js)
ROUND_START = [5.1, 10.78, 16.42, 22.1, 27.17]
STOP_RED = [7.65, 13.65, 18.52, 24.48, 30.3]
STOP_YOU = [9.93, 15.88, 21.41, 26.3, 32.35]
RELEASE, MERGE, FIGHT_T, SPLIT = 0.6, 33.66, 34.56, 4.7


def fight_beats():
    """T, EVENTS and DODGES exactly as the picture uses them."""
    js = ROOT / 'engine/episodes/spin_battle_ep3/fight.js'
    code = f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify([m.T,m.EVENTS,m.DODGES])))"
    return json.loads(subprocess.check_output(['node', '-e', code]))


FT, EVENTS, DODGES = fight_beats()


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the banana, accents the two rare results, builds into FIGHT!"""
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
    groove0, groove1 = 5.0, 32.2
    gag = (STOP_YOU[2] - 0.05, ROUND_START[3])                                 # banana: drums drop out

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
    # rare results: a dark chord for Red's darkness, a bright one for the phoenix; one shared chord when both roll clones
    S.place(out, S.brass([45, 52, 57, 60], 0.9, 1600) * 0.4, STOP_RED[1])
    S.place(out, S.brass([60, 64, 67, 72], 0.9, 2600) * 0.4, STOP_YOU[3])
    S.place(out, S.brass([57, 60, 64, 69], 0.7, 2400) * 0.35, STOP_YOU[4])
    # drums build into FIGHT!
    T = S.tom; b0 = STOP_YOU[4] + 0.15

    def build(i, t):
        k = (t - b0) / (FIGHT_T - b0)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, b0, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts for both banana slips, goes dark while the viewer is down, holds its breath before the last hit, warm outro."""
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
    part(FT['up1'], FT['slip2'] - 0.08, True)
    part(FT['up2'], FT['low'] - 0.05, True)
    # HP 44: low pulse, then a riser into the viewer's clones
    S.place(out, S.pad([57, 60, 63], FT['cloneY'] - FT['low'] + 0.2, 850) * 0.55, FT['low'])
    for j in range(4): S.place(out, K, FT['low'] + 0.2 + j * 0.8, 0.7)
    S.place(out, S.whoosh(1.4, 150, 5000, 3) * 0.3, FT['cloneY'] - 1.4)
    part(FT['cloneY'], FT['down'] - 0.02, True)
    # down: dark pad and heartbeat, then the phoenix lifts it into a major chord
    S.place(out, S.pad([45, 52, 60], FT['revive'] - FT['down'], 700) * 0.55, FT['down'] + 0.1)
    for j in range(5): S.place(out, K, FT['downFall'] + 0.3 + j * 0.75, 0.6)
    S.place(out, S.whoosh(1.5, 150, 5000, 3) * 0.35, FT['revive'] - 1.5)
    S.place(out, S.brass([57, 60, 65, 69], 0.9, 2600) * 0.45, FT['revive'])
    part(FT['stand'], FT['ten'] + 0.5, True)
    # one hit from winning: held breath
    S.place(out, S.pad([57, 60, 63], FT['ko'] - FT['ten'] - 0.5, 800) * 0.6, FT['ten'] + 0.5)
    for j in range(4):
        S.place(out, K, FT['charge'] + j * 0.75, 0.8); S.place(out, K, FT['charge'] + 0.18 + j * 0.75, 0.5)
    S.place(out, S.whoosh(1.6, 150, 4000, 3) * 0.3, FT['ko'] - 1.6)
    # "so close": bittersweet F - G under Red's win
    S.place(out, S.pad([53, 57, 60, 64], 2.1, 1400) * 0.7, FT['win'] + 0.6); S.place(out, S.pad([55, 59, 62, 67], 1.8, 1400) * 0.7, FT['win'] + 2.4)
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
        T = ROUND_START[k]
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(T + RELEASE, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(T + RELEASE + 0.03, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
        P(S.transform(k == 1), STOP_RED[k] + 0.02, -13)
        if k != 2: P(S.transform(k == 3), STOP_YOU[k] + 0.02, -9 if k == 3 else -12)
    P(S.howl(1.5), STOP_RED[0] + 0.2, -15)                                     # werewolf
    P(S.boing(), STOP_YOU[0] + 0.05, -15)                                      # goblin?
    P(S.gong(), STOP_RED[1], -18)                                              # DARKNESS (rare)
    P(S.roar(0.9), STOP_YOU[1] + 0.05, -15)                                    # fire
    P(S.thud(0.3), STOP_RED[2] + 0.1, -11)                                     # bat
    P(S.sad_trombone(), STOP_YOU[2] + 0.1, -14)                                # banana
    P(S.bark(2), STOP_RED[3] + 0.15, -12)                                      # dog
    P(S.magic_sweep(1.0), STOP_YOU[3] - 0.1, -11); P(S.screech(0.7), STOP_YOU[3] + 0.25, -17)  # PHOENIX (rare)
    P(S.magic_sweep(0.8), STOP_RED[4], -13); P(S.magic_sweep(0.8), STOP_YOU[4], -13)           # clones, twice
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -9); P(S.gong(), FIGHT_T, -15)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def smack(t, db=-9): F(S.splat(), t - 0.01, db); F(S.pop(900, 300, 0.1), t, db - 5)          # banana slap
    def bite(t, db=-10): F(S.bark(1), t - 0.3, db - 2); F(S.crunch(2), t, db)                     # dog
    def poison(t0, hit, db=-12): F(S.hiss(0.9), t0, db); F(S.whoosh(0.4, 500, 1800, 2), t0, db - 2); F(S.splat(), hit, db + 1)
    def tick(t): F(S.pop(420, 160, 0.14), t, -13); F(S.hiss(0.35), t, -21)                        # poison damage
    # one sound per attack, timed to the exact hit (and to the dodge when it misses)
    def attack(t, kind, hit):
        big = kind.endswith('crit')
        if kind.startswith('weapon'):                                                              # banana slap
            F(S.whoosh(0.2, 600, 2500, 1.6), t - 0.2, -17); F(S.splat(), t - 0.01, -9); F(S.pop(900, 300, 0.1), t, -14)
        elif kind.startswith('bat'):
            F(S.whoosh(0.28, 300, 2200, 1.4), t - 0.24, -10)
            if hit: F(S.thud(0.3), t, -5); F(S.impact(0.6, 0.35), t, -11)
        elif kind.startswith('fire'):
            F(S.whoosh(0.4, 300, 1800, 1.4), t - 0.38, -12); F(S.roar(0.7), t - 0.05, -13 if not big else -9); F(S.hiss(0.5), t, -18)
        elif kind == 'phx':
            F(S.screech(0.4), t - 0.3, -20); F(S.whoosh(0.3, 800, 3500, 2), t - 0.25, -15); F(S.pop(700, 250, 0.12), t, -13)
        elif kind == 'dark':
            F(S.whoosh(0.5, 900, 150, 2), t - 0.42, -11)
            if hit: F(S.impact(0.8, 0.45), t, -10)
        elif kind.startswith('dog'):
            F(S.bark(1), t - 0.3, -12)
            if hit: F(S.crunch(3 if big else 2), t, -7 if big else -10)
        if big: F(S.impact(1.1, 0.7), t, -11)
        if not hit: F(S.whoosh(0.3, 900, 3800, 2), t, -13); F(S.boing(0.3), t + 0.08, -19)           # dodge
    for t, who, amt, kind in EVENTS:
        if amt < 0 and t != FT['ko']: attack(t, kind, True)
        elif kind == 'heal': F(S.magic_sweep(0.5), t - 0.1, -18)                                    # drains blood
    for t, who, kind in DODGES: attack(t, kind, False)
    steps(0.4, 1.8, 0.21, -19)
    F(S.pop(), 0.4, -15); F(S.boing(0.5), 2.7, -16)                                                # bonus chip; "only 5"
    for toss, land in ((11.6, 12.15), (18.4, 18.85)):
        F(S.whoosh(0.35, 800, 3500, 2), toss, -14); F(S.splat(), land, -12)
    for n in ('1', '2'):
        steps(FT['slip' + n] - 0.5, FT['slip' + n] - 0.05, 0.16, -15)
        F(S.slip(), FT['slip' + n], -9); F(S.boing(0.5), FT['slip' + n] + 0.4, -14); F(S.thud(), FT['fall' + n], -4)
    for t in (FT['cloneY'], FT['cloneR']):
        F(S.transform(True), t, -9); F(S.pop(300, 900, 0.12), t + 0.12, -13); F(S.pop(300, 900, 0.12), t + 0.24, -14)
    for t in (FT['cloneYend'], FT['cloneRend']): F(S.pop(800, 250, 0.14), t, -15)
    F(S.howl(1.2), FT['rage'] - 0.05, -19); F(S.growl(0.7), FT['rage'] + 0.1, -18)
    F(S.impact(1.4, 0.8), FT['down'], -7); F(S.thud(), FT['downFall'], -5)
    F(S.rumble_rise(1.1), FT['revive'] - 1.1, -12); F(S.magic_sweep(1.1), FT['revive'] - 0.1, -7)
    F(S.screech(0.8), FT['revive'], -13); F(S.shimmer(1.4), FT['revive'] + 0.1, -13)
    F(S.impact(0.8, 0.4), FT['ten'] + 0.02, -10)                                                   # HP 10
    F(S.rumble_rise(FT['ko'] - FT['charge'] - 0.3), FT['charge'], -16); F(S.shimmer(1.0), FT['charge'] + 0.1, -17)
    F(S.whoosh(0.6, 1200, 120, 2), FT['ko'] - 0.5, -12)
    F(S.impact(1.8, 1.2), FT['ko'], -3); F(S.gong(), FT['ko'], -13); F(S.thud(), FT['koFall'], -6)
    F(S.fanfare(), FT['win'], -8); F(S.pop(), 58.4, -11)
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
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-3', '--out', str(AUD / 'mix_raw.wav')], check=True)
    # this episode has many short loud hits, so loudnorm stops near -15 LUFS: lift 1 dB with a peak limiter, trim to the picture
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(AUD / 'mix_raw.wav'), '-af', 'volume=1.1dB,alimiter=limit=0.7:level=false:attack=2:release=60',
                    '-t', str(TOTAL), '-ar', '48000', str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
