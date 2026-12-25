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

WHEEL_LEN, FIGHT_LEN = 42.8, 56.4
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [9.55, 14.85, 20.2, 25.0, 34.2]
STOP_RED = [12.15, 17.16, 22.27, 27.73, 37.43]
STOP_YOU = [13.98, 18.7, 23.71, 33.25, 39.4]
RELEASE, LATE_SPIN, MERGE, FIGHT_T, SPLIT = 0.6, 31.3, 40.85, 41.75, 4.15
FT = dict(breath=7.0, burn=7.67, peel=19.05, peelLand=19.55, slip=20.4, fall=21.35, up=23.75, clone=25.55, guess=28.35,
          breath2=30.85, crit=34.1, four=37.4, blow=39.7, ko=42.45, koFall=43.3, win=43.9, sad=45.05, hero=46.75,
          end=48.85, you=51.95, follow=53.3, make=54.35)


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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the banana and the legendary dragon, builds into FIGHT!"""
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
    groove0, groove1 = 4.4, 26.9
    gag = (STOP_YOU[2] - 0.05, ROUND_START[3])                                 # the viewer got a banana: drums drop out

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
    # legendary: riser, then a tense drone while Red's luck sinks in
    lr, lv = STOP_RED[3], STOP_YOU[3]
    S.place(out, S.whoosh(lr - groove1 + 0.1, 150, 5000, 3) * 0.35, groove1)
    S.place(out, S.brass([57, 60, 64, 69], 0.9, 2400) * 0.35, lr)
    S.place(out, S.pad([57, 60, 63], LATE_SPIN - lr + 0.4, 900) * 0.6, lr)
    # the viewer's late spin: pulse that grows until the wheel stops on the phoenix
    span = lv - 0.2 - LATE_SPIN

    def pulse(i, t):
        s = i % 16; k = (t - LATE_SPIN) / span
        if s % 4 == 0: S.place(out, K, t, 0.5 + 0.35 * k); S.place(out, S.bass(45, 0.2, 400 + 500 * k), t, 0.4)
        if s % 2 == 1 and k > 0.4: S.place(out, H, t, 0.3 * k)
        if s % 2 == 0: S.place(out, S.pluck([57, 60, 64, 69][(i // 2) % 4] + 12, 0.18, 1600 + 1200 * k), t, 0.12)
    S.place(out, S.pad([57, 60, 64], span + 0.3, 1100) * 0.4, LATE_SPIN)
    seq(out, LATE_SPIN, lv - 0.2, bpm, pulse)
    S.place(out, S.brass([60, 64, 67, 72], 0.7, 2600) * 0.4, lv)
    seq(out, ROUND_START[4] - 0.2, STOP_YOU[4] - 0.05, bpm, step)
    # drums build into FIGHT!
    T = S.tom

    def build(i, t):
        k = (t - 40.2) / (FIGHT_T - 40.2)
        if i % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 0.1: S.place(out, T(130 - 45 * k, 0.2), t, 0.45)
        elif i % 2: S.place(out, H, t, 0.3)
    seq(out, 40.2, FIGHT_T - 0.05, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts for the banana slip, holds its breath for the clones and HP 4, warm outro."""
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
    part(0.0, FT['burn'], False)
    part(FT['burn'], FT['slip'] - 0.08, True)
    part(FT['fall'] + 0.4, 24.2, True)
    # clones: riser into the split, then a dark, playful "which one is real?"
    S.place(out, S.whoosh(FT['clone'] - 24.2, 150, 5000, 3) * 0.35, 24.2)
    S.place(out, S.pad([57, 60, 63], FT['guess'] - 24.2, 900) * 0.6, 24.2)
    for q in range(12): S.place(out, S.pluck([57, 60, 63, 66][q % 4] + 12, 0.16, 1800), 26.0 + q * 0.18, 0.2)
    part(FT['guess'], FT['crit'] + 1.3, True)
    # HP 4: heartbeat
    S.place(out, S.pad([57, 60, 63], 38.6 - 35.4, 800) * 0.55, 35.4)
    for j in range(5):
        S.place(out, K, 35.5 + j * 0.62, 0.8); S.place(out, K, 35.68 + j * 0.62, 0.5)
    part(38.6, FT['blow'] + 0.1, True)
    S.place(out, S.whoosh(FT['ko'] - 40.6, 150, 5000, 3) * 0.3, 40.6); S.place(out, S.pad([56, 59, 64], FT['ko'] - FT['blow'], 900) * 0.6, FT['blow'] + 0.1)
    # winner, sad dragon, then the banana
    S.place(out, S.pad([60, 64, 67, 72], 1.3, 1800) * 0.7, FT['win'])
    S.place(out, S.pad([57, 60, 64], FT['hero'] - FT['sad'] + 0.2, 1000) * 0.7, FT['sad'])
    part(FT['hero'], FT['end'] - 0.15, False)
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
    P(S.pop(), 6.6, -11); P(S.ding(), 8.45, -13)                                # +14% bonus badge
    for k in range(5):
        T = ROUND_START[k]; rel_you = LATE_SPIN if k == 3 else T + RELEASE + 0.03
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(T + RELEASE, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(rel_you, STOP_YOU[k], STOP_YOU[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15); P(S.ding(), STOP_YOU[k], -13)
    P(S.boing(), STOP_RED[0] + 0.05, -14); P(S.growl(0.6), STOP_RED[0] + 0.35, -17)            # shrinks into a goblin
    P(S.transform(True), STOP_YOU[0] + 0.02, -9); P(S.roar(1.0), STOP_YOU[0] + 0.1, -17)       # demon
    P(S.whoosh(0.9, 400, 2400, 1.2), STOP_RED[1], -10); P(S.whoosh(0.9, 500, 2800, 1.2), STOP_YOU[1], -10)   # wind, wind
    P(S.bell(1760, 0.8), STOP_RED[2] + 0.02, -13); P(S.whoosh(0.25, 1500, 5000, 2), STOP_RED[2], -14)        # sword
    P(S.boing(), STOP_YOU[2] + 0.05, -13); P(S.sad_trombone(), STOP_YOU[2] + 0.15, -15)        # banana
    P(S.magic_sweep(1.1), STOP_RED[3] - 0.15, -8); P(S.transform(True), STOP_RED[3] + 0.02, -8); P(S.gong(), STOP_RED[3], -13); P(S.roar(1.6), STOP_RED[3] + 0.45, -12)  # LEGENDARY
    P(S.whoosh(0.3, 600, 3000, 2), LATE_SPIN - 0.15, -14)
    P(S.transform(True), STOP_YOU[3] + 0.02, -10); P(S.screech(0.7), STOP_YOU[3] + 0.2, -17)   # phoenix
    P(S.transform(False), STOP_RED[4] + 0.02, -11); P(S.pop(), STOP_RED[4] + 0.1, -13); P(S.pop(), STOP_RED[4] + 0.22, -13)   # clones
    P(S.boing(), STOP_YOU[4] + 0.05, -13); P(S.thud(0.3), STOP_YOU[4] + 0.02, -10)             # chair
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!

    # ---- fight (offset)
    o = FIGHT0
    F = lambda x, t, db: P(x, o + t, db)
    def steps(t0, t1, gap, db):
        for t in np.arange(t0, t1, gap): F(S.thud(0.18), t, db)
    def smack(t, db=-9): F(S.splat(), t - 0.01, db); F(S.pop(900, 300, 0.1), t, db - 5)          # banana slap
    def slash(t, db=-9): F(S.whoosh(0.22, 1500, 6000, 2), t - 0.12, db - 3); F(S.bell(2200, 0.35), t, db - 7); F(S.thud(0.2), t, db)
    def wind(t0, hit, db=-9): F(S.whoosh(1.0, 300, 2200, 1.1), t0 - 0.1, db); F(S.impact(0.7, 0.3), hit, db - 3)
    def dodge(t): F(S.whoosh(0.35, 600, 3500, 1.8), t - 0.2, -11); F(S.pop(600, 1300), t, -14)
    def fire(t0, hit, db=-8): F(S.roar(1.1), t0 - 0.35, db - 4); F(S.water_blast(1.1), t0, db); F(S.impact(0.9, 0.5), hit, db - 2)
    def bird(t, db=-9): F(S.screech(0.6), t - 0.75, db - 7); F(S.whoosh(0.5, 3000, 400, 1.6), t - 0.45, db); F(S.impact(0.9, 0.5), t, db - 1)
    steps(0.4, 2.2, 0.21, -19); slash(2.7); smack(3.5); F(S.boing(0.5), 4.25, -17)
    F(S.whoosh(0.35, 500, 2200, 1.6), 5.05, -15); F(S.whoosh(0.9, 300, 2200, 1.1), 5.5, -10); dodge(5.9)
    fire(FT['breath'], FT['burn'], -5); F(S.impact(1.5, 1.0), FT['burn'], -6)                      # critical dragon fire
    F(S.whoosh(0.9, 300, 2200, 1.1), 9.3, -10); dodge(9.7)
    F(S.screech(0.6), 9.75, -16); F(S.whoosh(0.5, 3000, 400, 1.6), 10.05, -10); dodge(10.5)
    steps(11.6, 11.95, 0.16, -18); slash(12.1); smack(12.6); F(S.whoosh(0.35, 500, 2200, 1.6), 12.85, -16)
    wind(13.35, 13.75); fire(14.4, 14.65); wind(15.2, 15.45); bird(16.4)
    steps(17.2, 17.6, 0.16, -18); slash(17.85); smack(18.55)
    F(S.whoosh(0.35, 800, 3500, 2), FT['peel'], -14); F(S.splat(), FT['peelLand'], -12); steps(19.65, 20.35, 0.18, -15)
    F(S.slip(), FT['slip'], -5); F(S.boing(0.5), FT['slip'] + 0.5, -14); F(S.thud(), FT['fall'], -4)
    wind(22.2, 22.5); bird(23.3)
    F(S.rumble_rise(1.1), 24.5, -11); F(S.transform(True), FT['clone'], -6); F(S.pop(), FT['clone'] + 0.1, -10); F(S.pop(), FT['clone'] + 0.22, -10)
    F(S.pop(500, 900), 26.7, -13); steps(27.65, 28.2, 0.17, -17); smack(FT['guess'], -5); F(S.impact(0.9, 0.5), FT['guess'], -10); F(S.boing(0.5), 28.7, -14)
    wind(29.7, 30.05); F(S.roar(1.1), 30.5, -11); F(S.water_blast(1.1), FT['breath2'], -8); F(S.whoosh(0.6, 300, 2500, 1.4), 31.2, -9); dodge(31.5)
    wind(32.4, 32.65); bird(FT['crit'], -6); F(S.impact(1.6, 1.0), FT['crit'], -4); F(S.pop(900, 300, 0.12), FT['crit'] + 0.1, -11); F(S.pop(900, 300, 0.12), FT['crit'] + 0.2, -11)
    F(S.impact(0.8, 0.4), FT['four'], -10)                                                         # HP 4
    F(S.growl(0.7), 38.75, -13); steps(38.9, 39.5, 0.15, -16); slash(FT['blow'], -5); F(S.impact(0.8, 0.4), FT['blow'], -11); F(S.gong(1.2), 40.46, -18)
    F(S.whoosh(0.3, 500, 2500, 1.6), FT['ko'] - 0.2, -9); smack(FT['ko'], -4); F(S.impact(1.6, 0.9), FT['ko'], -4); F(S.thud(), FT['koFall'], -6)
    F(S.fanfare(), FT['win'], -8); F(S.sad_trombone(), FT['sad'] + 0.1, -16); F(S.boing(0.5), FT['hero'] + 0.1, -13); F(S.pop(), FT['hero'] + 0.1, -11)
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
