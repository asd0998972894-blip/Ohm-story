"""Spin Battle EP2: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-17_spin_battle_ep2/audio/build_audio.py

Inputs : audio/vo_proc/<id>.wav (ElevenLabs narration, trimmed, x1.12; made by ohm_vo_prep.py)
         + engine/episodes/spin_battle_ep2/{vo_cues,wheel_split,beats}.js (all times are read from there, nothing is copied)
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-17_spin_battle_ep2'
AUD = EP / 'audio'
ENG = ROOT / 'engine/episodes/spin_battle_ep2'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

J = json.loads(subprocess.check_output(['node', '-e', f"""
Promise.all(['vo_cues','wheel_split','beats'].map((f) => import('{ENG.as_posix()}/' + f + '.js'))).then(([c, w, b]) => console.log(JSON.stringify({{
  cues: c.CUES, wheel: {{ start: w.ROUND_START, red: w.STOP_RED, spy: w.STOP_SPY, release: w.RELEASE, guarantee: w.GUARANTEE, spy5: w.SPY5_RELEASE,
  merge: w.MERGE, fight: w.FIGHT_T, split: w.SPLIT_IN, dur: w.DURATION }}, at: b.AT, T: b.T, dur: b.DURATION }})))"""]))
W, AT, T = J['wheel'], J['at'], J['T']
WHEEL_LEN, FIGHT_LEN = W['dur'], J['dur']
FIGHT0, TOTAL = WHEEL_LEN, WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)


VO_RMS = None  # set in main(): the median level of all lines


def blank():
    return np.zeros(N, dtype=np.float32)


def build_narration():
    out = blank()
    for shot, off in (('wheel_split', 0.0), ('fight', FIGHT0)):
        for c in J['cues'][shot]:
            x = S.read(AUD / 'vo_proc' / f"{c['id']}.wav")
            rms = 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
            S.place(out, x, off + c['t'], 10 ** (np.clip(VO_RMS - rms, 0, 4) / 20))      # lift the quiet lines (never lowers one)
    (AUD / 'vo_cues.json').write_text(json.dumps(J['cues'], ensure_ascii=False, indent=1))
    return out


# ================================================================ music
def seq(out, t0, t1, bpm, step_fn, steps_per_beat=4):
    dt = 60 / bpm / steps_per_beat
    i = 0
    while t0 + i * dt < t1 - 1e-6:
        step_fn(i, t0 + i * dt); i += 1


def music_wheel():
    """Game-show groove, 120 BPM, C - G - Am - F. Goes dark and tense for the guarantee spin, builds into FIGHT!"""
    out = np.zeros(int(WHEEL_LEN * S.SR), dtype=np.float32)
    bpm = 120
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    K, H, C, Ho = S.kick(), S.hat(), S.clap(), S.hat(open_=True)
    # intro (Spy, Red, face-off): low pad, heartbeat kicks, snare roll into the split
    S.place(out, S.pad([45, 57, 60, 64], 4.0, 1200) * 0.5, 0.0)
    for tt in (0.0, 0.75, 1.42, 2.0, 2.5, 3.0): S.place(out, K, tt, 0.7)
    for j, k in enumerate(np.linspace(0, 1, 20)): S.place(out, S.snare(0.12) * (0.12 + 0.45 * k), W['split'][1] - 1.1 + j * 0.055)
    t0, groove_end = W['split'][1] + 0.05, W['red'][4] + 1.15

    def step(i, t):
        bar = i // 16; s = i % 16
        root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    seq(out, t0, groove_end, bpm, step)
    # guarantee: no groove, a dark pad with a ticking hat, riser up to the rare reveal
    stop = W['spy'][4]
    S.place(out, S.pad([45, 57, 60, 63], stop - groove_end + 0.3, 900) * 0.6, groove_end)
    S.place(out, S.whoosh(stop - W['spy5'], 150, 5000, 3) * 0.3, W['spy5'])
    seq(out, groove_end, stop, bpm, lambda i, t: (S.place(out, H, t, 0.22) if i % 2 == 0 else None, S.place(out, K, t, 0.6) if i % 8 == 0 else None))
    S.place(out, S.brass([57, 60, 64, 69], 0.7, 2400), stop, 0.35)
    # build into FIGHT!
    def build(i, t):
        s = i % 16
        if s % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if s % 2 == 1: S.place(out, H, t, 0.3)
        S.place(out, S.tom(90 + 50 * (t - stop) / (W['fight'] - stop), 0.2), t, 0.4)
    seq(out, stop + 0.6, W['fight'] - 0.02, bpm, build)
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - W['fight'], 700) * 0.4, W['fight'] + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """150 BPM action in A minor that follows the story: main groove, Red cornered (tense), jump (held breath), after the bomb (thin),
    rage (hard), 9 HP left (heartbeat only), last charge (rising), KO (stop), fanfare, warm outro."""
    out = np.zeros(int(FIGHT_LEN * S.SR), dtype=np.float32)
    bpm = 150
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()

    def part(t0, t1, hard=False, thin=False, shift=0):
        def step(i, t):
            bar = i // 16; s = i % 16
            root, chord = prog[bar % 4]; root += shift; chord = [c + shift for c in chord]
            if s % (8 if thin else 4) == 0: S.place(out, K, t, 0.85)
            if hard and s == 10: S.place(out, K, t, 0.6)
            if s in (4, 12) and not thin: S.place(out, Sn, t, 0.55)
            if s % 2 == 1 or hard: S.place(out, H, t, 0.25 if s % 2 else 0.15)
            if s % 2 == 0: S.place(out, S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5 if not thin else 0.35)
            if s == 0: S.place(out, S.brass(chord, 0.35, 2200), t, 0.28 if not thin else 0.14)
            if hard and s % 4 == 2: S.place(out, S.pluck(chord[(s // 4) % 3] + 12, 0.16, 3200), t, 0.16)
            if hard and s in (14, 15): S.place(out, S.tom(90 + 15 * (s - 14), 0.2), t, 0.35)
        seq(out, t0, t1, bpm, step)
    part(0.0, T['kneel'] - 0.05)
    # Red is cornered: dark pad + heartbeat, riser while Red is in the air, silence just before the slam
    S.place(out, S.pad([45, 56, 60, 63], T['slam'] - T['kneel'], 1000) * 0.6, T['kneel'])
    for j in range(3): S.place(out, S.kick(0.3, 90, 40), T['kneel'] + j * 0.45, 0.8)
    S.place(out, S.whoosh(T['slam'] - T['ultR'] - 0.1, 200, 6000, 3) * 0.32, T['ultR'])
    # Spy answers: toms climb while the bomb grows, then a thin groove in the smoke
    S.place(out, S.pad([45, 57, 61, 64], T['boom'] - T['slam'] - 0.6, 1400) * 0.5, T['slam'] + 0.6)
    seq(out, T['slam'] + 1.0, T['boom'] - 0.05, bpm, lambda i, t: S.place(out, S.tom(80 + i * 5, 0.18), t, 0.25 + 0.02 * i))
    part(T['boom'] + 0.8, T['rage'] - 0.9, thin=True)
    S.place(out, S.pad([45, 52, 58], 1.2, 900) * 0.6, T['rage'] - 0.9)
    part(T['rage'] + 0.35, AT[24] + 0.35, hard=True, shift=2)
    # 9 HP left: only a heartbeat and a thin high note
    S.place(out, S.pad([45, 57, 64, 75], T['gather'] - AT[24] - 0.35, 1100) * 0.45, AT[24] + 0.4)
    for j in range(4):
        tt = AT[24] + 0.55 + j * 0.62
        S.place(out, S.kick(0.3, 90, 40), tt, 0.85); S.place(out, S.kick(0.3, 80, 38), tt + 0.18, 0.5)
    # last charge: rising toms, chords and riser, cut right before the strike
    S.place(out, S.whoosh(T['strike'] - T['gather'], 200, 6000, 3) * 0.35, T['gather'])
    for j, ch in enumerate(([57, 60, 64], [59, 62, 67], [60, 65, 69], [62, 67, 71])): S.place(out, S.brass(ch, 0.4, 2400), T['gather'] + j * 0.4, 0.26)
    seq(out, T['gather'], T['strike'] - 0.08, bpm, lambda i, t: S.place(out, S.tom(80 + i * 5, 0.18), t, 0.28 + 0.012 * i))
    # winner: big major chords under the fanfare, then the warm outro
    for j, ch in enumerate(([60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79])): S.place(out, S.brass(ch, 0.8, 2200), T['win'] + j * 0.75, 0.16)
    S.place(out, S.pad([48, 60, 64, 67], T['end'] - T['win'] + 0.2, 1500) * 0.35, T['win'])
    oprog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    t0, j = T['end'] - 0.2, 0
    while t0 + j * 1.6 < FIGHT_LEN:
        ch, tt = oprog[j % 4], t0 + j * 1.6
        S.place(out, S.pad(ch, 1.9, 1500) * 0.35, tt)
        for q in range(8): S.place(out, S.pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.2, 0.13)
        for q in range(4): S.place(out, K, tt + q * 0.4, 0.25)
        j += 1
    n = int(0.5 * S.SR); out[-n:] *= np.linspace(1, 0, n)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- wheels
    P(S.impact(1.0, 0.5), 0.0, -14); P(S.impact(1.0, 0.5), 1.42, -14)          # name cards
    P(S.whoosh(0.4, 300, 2500), W['split'][0] - 0.1, -10)                       # split opens
    red_db = [-9, -12, -13, -12, -12]
    for k in range(5):
        t0, rs, ss = W['start'][k], W['red'][k], W['spy'][k]
        P(S.pop(500, 1000), t0, -14)
        P(S.whoosh(0.3, 600, 3000, 2), t0 + W['release'] - 0.15, -16)
        tk = blank()
        S.place(tk, S.ticks(t0 + W['release'], rs, rs + 1), 0)
        r2 = W['spy5'] if k == 4 else t0 + W['release'] + 0.03
        S.place(tk, S.ticks(r2, ss, ss + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), rs, -15); P(S.ding(), ss, -13)
        P(S.transform(k == 0), rs + 0.02, red_db[k])
        P(S.transform(k == 4), ss + 0.02, -9 if k == 4 else -12)
    P(S.screech(0.6), W['red'][0] + 0.25, -19)                                  # bats
    P(S.howl(1.6), W['spy'][0] + 0.2, -15)                                      # werewolf
    P(S.water_blast(1.0), W['red'][1] + 0.05, -15)
    P(S.zap(1.1), W['spy'][1] + 0.05, -14)
    P(S.boing(), W['red'][2] + 0.1, -14)                                        # ...a shield?
    P(S.screech(), W['red'][3] + 0.25, -16)                                     # eagle
    P(S.growl(), W['spy'][3] + 0.25, -14)                                       # wolf
    P(S.gong(2.0), W['guarantee'], -13); P(S.magic_sweep(1.0), W['guarantee'], -11)   # guarantee: only rare + legendary left
    P(S.rumble_rise(1.0), W['spy'][4] - 0.6, -13); P(S.shimmer(1.4), W['spy'][4], -13)
    P(S.whoosh(0.7, 200, 2000, 1.5), W['merge'] - 0.3, -12)
    P(S.impact(), W['fight'] - 0.12, -8); P(S.gong(), W['fight'] - 0.12, -14)                 # FIGHT!
    # ---- fight: one sound per hit of the battle log
    o = FIGHT0
    sword = lambda i, db=-9: (P(S.whoosh(0.28, 900, 5000, 2), o + AT[i] - 0.2, -10), P(S.bell(2200, 0.35), o + AT[i], -21), P(S.crunch(1), o + AT[i], db))
    bash = lambda i, db=-8: (P(S.whoosh(0.3, 300, 1800, 1.5), o + AT[i] - 0.25, -12), P(S.impact(0.8, 0.6), o + AT[i], db), P(S.bell(520, 0.6), o + AT[i], -17))
    bolt = lambda i, db=-8: (P(S.zap(0.9, seed=3 + i), o + AT[i] - 0.05, db), P(S.impact(0.9, 0.5), o + AT[i], -11))
    wolf = lambda i: (P(S.growl(0.6), o + AT[i] - 0.45, -14), P(S.crunch(2), o + AT[i], -11))
    water = lambda i: P(S.water_blast(0.9), o + AT[i] - 0.15, -11)
    eagle = lambda i: (P(S.screech(0.7), o + AT[i] - 0.5, -14), P(S.thud(0.3), o + AT[i], -10))
    for i, f in enumerate([sword, bash, bolt, wolf, water, eagle, sword, bash, bolt, wolf, water, eagle, sword, bash, bolt, wolf, None,
                           None, bash, None, wolf, water, eagle, sword, bash, None]):
        if f: f(i)
    P(S.impact(1.4, 0.9), o + AT[8], -8)                                        # the big lightning crit (46)
    P(S.whoosh(0.9, 200, 3500, 1.5), o + T['ultR'], -10)                        # Red jumps
    P(S.whoosh(0.55, 4000, 250, 1.5), o + T['slam'] - 0.5, -9)
    P(S.impact(2.0, 1.3), o + T['slam'], -3); P(S.rumble_rise(0.8)[::-1].copy(), o + T['slam'] + 0.1, -11)
    P(S.magic_sweep(1.0), o + T['charge'] - 0.1, -11); P(S.whoosh(0.4, 400, 3000, 1.5), o + T['throwB'] - 0.05, -10)
    P(S.impact(2.4, 1.5), o + T['boom'], -2); P(S.roar(1.6), o + T['boom'] + 0.05, -12)
    P(S.howl(1.5), o + T['rage'] - 0.35, -9); P(S.zap(1.0, seed=11), o + T['rage'] + 0.2, -13)
    P(S.zap(0.8, seed=12), o + T['block'] - 0.5, -10)
    P(S.bell(640, 1.6), o + T['block'], -7); P(S.impact(1.2, 0.8), o + T['block'], -8); P(S.gong(1.4), o + T['block'], -14)   # blocked!
    P(S.thud(), o + 39.6, -10)                                                  # Spy drops to one knee
    P(S.gong(2.0), o + 40.95, -12)                                              # ...nine!
    P(S.zap(1.7, seed=21), o + T['gather'] + 0.1, -13); P(S.rumble_rise(1.6), o + T['gather'] + 0.2, -11)
    P(S.zap(1.4, seed=22), o + T['strike'], -6); P(S.impact(2.0, 1.4), o + AT[25], -2)
    P(S.whoosh(0.7, 2500, 300, 1.5), o + T['ko'], -12); P(S.thud(), o + T['land'], -5)
    P(S.fanfare(), o + T['win'], -7); P(S.howl(1.4), o + T['win'] + 0.5, -17)
    for tt, db in ((T['end'] + 0.2, -13), (T['end'] + 0.6, -15), (T['you'], -12), (T['follow'], -10), (T['tagline'], -14)): P(S.pop(), o + tt, db)
    return out


def duck(bed, voice, db=-5.0):
    """Lower the effects a little while the narrator talks (the music is ducked by ohm_mix.py)."""
    h = S.SR // 100
    e = np.sqrt(np.convolve(np.square(voice)[::h], np.ones(12) / 12, 'same')) > 0.01
    e = np.convolve(e.astype(float), np.ones(9) / 9, 'same')
    g = np.interp(np.arange(len(bed)) / h, np.arange(len(e)), 1 - (1 - 10 ** (db / 20)) * e)
    return (bed * g).astype(np.float32)


def main():
    global VO_RMS
    VO_RMS = float(np.median([20 * np.log10(np.sqrt(np.mean(S.read(f) ** 2)) + 1e-9) for f in (AUD / 'vo_proc').glob('*.wav')]))
    narr = build_narration()
    S.write(AUD / 'narration.wav', narr)
    S.write(AUD / 'music_wheel.wav', music_wheel())
    S.write(AUD / 'music_fight.wav', music_fight())
    S.write(AUD / 'sfx_bed.wav', duck(S.norm(sfx_bed(), 0.9), narr))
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
