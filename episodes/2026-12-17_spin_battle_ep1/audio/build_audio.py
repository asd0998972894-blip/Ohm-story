"""Spin Battle EP1: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-17_spin_battle_ep1/audio/build_audio.py

Inputs : audio/vo_proc/<id>.wav (ElevenLabs narration, trimmed, x1.12) + engine/episodes/spin_battle_ep1/vo_cues.js
Outputs: audio/narration.wav, audio/music_wheel.wav, audio/music_fight.wav, audio/sfx_bed.wav, audio/mix.wav
Beat times below mirror wheel_split.js / fight.js; change them together.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-17_spin_battle_ep1'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

WHEEL_LEN, FIGHT_LEN = 37.05, 34.5
FIGHT0 = WHEEL_LEN
TOTAL = WHEEL_LEN + FIGHT_LEN
N = int(TOTAL * S.SR)

# ---- beats (copied from the shots)
ROUND_START = [3.0, 8.3, 15.2, 20.8, 26.2]
RED_OFF = [2.0, 2.0, 2.0, 2.0, 2.4]
OHM_OFF = [4.24, 3.25, 4.79, 4.37, 4.83]
RELEASE = 0.6
STOP_RED = [ROUND_START[k] + RED_OFF[k] for k in range(5)]
STOP_OHM = [ROUND_START[k] + OHM_OFF[k] for k in range(5)]
MERGE = ROUND_START[4] + 6.5
FIGHT_T = ROUND_START[4] + 9.45
SWAP0 = STOP_OHM[4] + 0.15
FT = dict(slam=3.55, clash=7.3, beamOn=9.4, steam=11.0, land=13.3, bite=13.9, toss=14.9, peelLand=15.7, slip=17.0,
          fallEnd=18.6, blast=19.7, zap=21.5, ko=23.6, win=24.9, end=27.0, you=30.1, follow=31.5)


def blank():
    return np.zeros(N, dtype=np.float32)


# ================================================================ narration
def build_narration():
    js = ROOT / 'engine/episodes/spin_battle_ep1/vo_cues.js'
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
    """Game-show groove, 120 BPM, C - G - Am - F. Drops out for the swap reveal, builds into FIGHT!"""
    L = int(WHEEL_LEN * S.SR); out = np.zeros(L, dtype=np.float32)
    bpm = 120; beat = 0.5
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    K, H, C, Ho = S.kick(), S.hat(), S.clap(), S.hat(open_=True)
    # intro: rising pad + snare roll into the split
    S.place(out, S.pad([60, 64, 67, 72], 3.0, 1400) * 0.5, 0.0)
    r = np.linspace(0, 1, 24)
    for j, k in enumerate(r):
        S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 1.6 + j * (1.3 / 24))
    groove_end = 30.0

    def step(i, t):
        bar = i // 16; s = i % 16
        root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    seq(out, 2.95, groove_end, bpm, step)
    # swap reveal: tense drone + riser, then drums build into FIGHT!
    S.place(out, S.pad([57, 60, 63], MERGE - groove_end + 0.6, 900) * 0.6, groove_end)
    S.place(out, S.whoosh(MERGE - groove_end, 150, 5000, 3) * 0.35, groove_end)
    T = S.tom
    def build(i, t):
        s = i % 16
        if s % 4 == 0: S.place(out, K, t, 0.9)
        if s % 2 == 1: S.place(out, H, t, 0.3)
        if t > FIGHT_T - 1.0 and s % 1 == 0: S.place(out, T(130 - 40 * ((t - (FIGHT_T - 1.0)) / 1.0), 0.2), t, 0.45)
        if s % 4 == 0: S.place(out, S.bass(45, 0.2, 500), t, 0.4)
    seq(out, MERGE, FIGHT_T - 0.02, bpm, build)
    # after FIGHT!: stop (the gong/impact SFX carries it), short low hit tail
    S.place(out, S.pad([45, 52, 57], WHEEL_LEN - FIGHT_T, 700) * 0.4, FIGHT_T + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am - F - G - E. Cuts out for the slip gag, back harder, stops at the KO, warm outro."""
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
    part(0.0, FT['slip'] - 0.08, False)
    part(FT['fallEnd'], FT['ko'] - 0.05, True)
    # outro (after the fanfare SFX): warm C - Am - F - G, soft plucks
    t0 = FT['end'] - 0.3
    oprog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    for j in range(5):
        ch = oprog[j % 4]; tt = t0 + j * 1.6
        if tt >= FIGHT_LEN: break
        S.place(out, S.pad(ch, 1.9, 1500) * 0.35, tt)
        for q in range(8):
            S.place(out, S.pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.2, 0.12)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- wheel round
    P(S.whoosh(0.6, 300, 2500), 2.55, -10)                                   # split opens
    rare_ohm = {0: True, 3: True, 4: True}
    for k in range(5):
        T = ROUND_START[k]
        P(S.pop(500, 1000), T, -14)                                           # banner
        P(S.whoosh(0.3, 600, 3000, 2), T + RELEASE - 0.15, -16)               # arm swipe
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(T + RELEASE, STOP_RED[k], STOP_RED[k] + 1), 0)
        S.place(tk, S.ticks(T + RELEASE + 0.03, STOP_OHM[k], STOP_OHM[k] + 1) * 0.8, 0)
        out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), STOP_RED[k], -15)
        P(S.ding(), STOP_OHM[k], -13)
        P(S.transform(False), STOP_RED[k] + 0.02, -12)
        if k != 2:
            P(S.transform(rare_ohm.get(k, False)), STOP_OHM[k] + 0.02, -10 if rare_ohm.get(k) else -12)
    P(S.roar(1.0), STOP_OHM[1] + 0.05, -18)                                    # Ohm's fire lights up
    P(S.sad_trombone(), STOP_OHM[2] + 0.15, -14)                               # ...a banana?
    P(S.boing(), STOP_OHM[2] + 0.05, -16)
    P(S.howl(), STOP_RED[3] + 0.2, -15)                                        # wolf
    P(S.screech(), STOP_OHM[3] + 0.3, -17)                                     # phoenix
    P(S.rumble_rise(0.8), STOP_RED[4], -10)                                    # Red grows
    P(S.magic_sweep(1.1), SWAP0, -9)                                           # power swap
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)                         # back to one frame
    P(S.impact(), FIGHT_T, -6); P(S.gong(), FIGHT_T, -12)                      # FIGHT!
    # ---- fight (offset)
    o = FIGHT0
    P(S.growl(), o + 0.3, -18)
    P(S.whoosh(0.8, 200, 1500, 1.2), o + 2.4, -12)                             # Red charges
    P(S.whoosh(0.5, 400, 3500, 1.5), o + FT['slam'] - 0.35, -11)               # wings
    P(S.impact(1.8, 1.2), o + FT['slam'], -4)                                  # SLAM
    P(S.screech(), o + 6.3, -15); P(S.howl(1.4), o + 6.6, -17)
    P(S.impact(1.0, 0.6), o + FT['clash'], -9); P(S.crunch(2), o + FT['clash'] + 0.05, -14)
    P(S.roar(FT['steam'] - FT['beamOn'] + 0.8), o + FT['beamOn'], -10)         # fire beam
    P(S.water_blast(1.8), o + FT['beamOn'] + 0.4, -12)                         # water answers
    P(S.hiss(2.4), o + FT['steam'], -11)                                       # steam
    P(S.crunch(3), o + FT['bite'], -10)                                        # eats the banana
    P(S.whoosh(0.35, 800, 3500, 2), o + FT['toss'], -14)                       # tosses the peel
    P(S.splat(), o + FT['peelLand'], -12)
    P(S.slip(), o + FT['slip'], -7)                                            # the gag
    P(S.boing(0.5), o + FT['slip'] + 0.6, -14)
    P(S.thud(), o + FT['fallEnd'], -6)
    P(S.water_blast(1.8), o + FT['blast'], -7)
    P(S.zap(2.0), o + FT['zap'], -8)
    P(S.impact(1.6, 0.8), o + FT['ko'], -5)                                    # KO
    P(S.fanfare(), o + FT['win'], -7)
    for tt, db in ((FT['end'] + 0.2, -13), (FT['end'] + 0.5, -15), (FT['you'], -12), (FT['follow'], -10), (FT['follow'] + 0.95, -14)):
        P(S.pop(), o + tt, db)                                                 # UI pops
    return out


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
