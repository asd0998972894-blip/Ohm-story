"""Stickman Battle EP1 (FIRE vs ICE): music + SFX, all self-made with ohm_synth.py, then the OHM mix.

    python3 episodes/2026-12-18_stickman_ep1_fire_vs_ice/audio/build_audio.py

No narration in this format (action only), so a silent narration track is passed to ohm_mix.py.
Beat times mirror battle.html: change both together.
Outputs: audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
"""
import subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
AUD = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

TOTAL = 60.0
N = int(TOTAL * S.SR)
FLURRY = [9.9, 10.1, 10.3, 10.5, 10.7, 10.9, 11.1]
B = dict(burst=0.95, fight=8.45, clash=9.58, freeze=29.3, shatter=33.05, beams=35.05, push=39.1, boom=44.15, win=50.05, outro=55.0)


def blank(sec=TOTAL):
    return np.zeros(int(sec * S.SR), dtype=np.float32)


def seq(out, t0, t1, bpm, step_fn, steps_per_beat=4):
    dt = 60 / bpm / steps_per_beat
    i = 0
    while t0 + i * dt < t1 - 1e-6:
        step_fn(i, t0 + i * dt); i += 1


# ================================================================ music
def music():
    out = blank()
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()
    # hook: dark drone under the glowing eyes, then the aura burst
    S.place(out, S.pad([45, 52, 57], 1.2, 600) * 0.6, 0.0)
    # intro (0.95 - 8.45): epic half-time build, Am, toms getting busier
    S.place(out, S.pad([45, 52, 57, 60], 7.6, 1200) * 0.45, B['burst'])
    def intro(i, t):
        s = i % 16; k = (t - B['burst']) / (B['fight'] - B['burst'])
        if s in (0, 10): S.place(out, S.kick(0.6, 120, 38), t, 0.9)
        if s == 8: S.place(out, Sn, t, 0.45)
        if s % 4 == 2 and k > 0.3: S.place(out, S.tom(100, 0.3), t, 0.35)
        if s % 2 == 1 and k > 0.6: S.place(out, H, t, 0.2)
        if s % 8 == 0: S.place(out, S.bass(33, 0.5, 400), t, 0.5)
    seq(out, B['burst'], B['fight'] - 0.5, 140, intro)
    for j in range(12):  # snare roll into FIGHT!
        S.place(out, S.snare(0.1) * (0.2 + 0.06 * j), B['fight'] - 0.5 + j * 0.04)

    # fight (150 BPM, Am - F - G - E), EP1 style
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    def part(t0, t1, hard):
        def step(i, t):
            bar = i // 16; s = i % 16
            root, chord = prog[bar % 4]
            if s % 4 == 0: S.place(out, K, t, 0.85)
            if hard and s == 10: S.place(out, K, t, 0.6)
            if s in (4, 12): S.place(out, Sn, t, 0.55)
            if s % 2 == 1 or hard: S.place(out, H, t, 0.25 if s % 2 else 0.15)
            if s % 2 == 0: S.place(out, S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5)
            if s == 0: S.place(out, S.brass(chord, 0.35, 2200), t, 0.28)
            if hard and s in (14, 15): S.place(out, S.tom(90 + 15 * (s - 14), 0.2), t, 0.35)
        seq(out, t0, t1, 150, step)
    part(B['fight'] + 0.4, B['freeze'], False)
    # frozen: music cut, only a cold drone (SFX carry the cracks)
    S.place(out, S.pad([45, 48, 52], B['shatter'] - B['freeze'], 500) * 0.35, B['freeze'])
    # comeback: harder, riser into the final explosion
    part(B['shatter'] + 0.05, B['boom'] - 0.02, True)
    S.place(out, S.whoosh(3.0, 120, 6000, 3) * 0.5, B['boom'] - 3.0)
    S.place(out, S.rumble_rise(3.0) * 0.4, B['boom'] - 3.0)
    # aftermath: low sad pad (Am - F)
    S.place(out, S.pad([45, 52, 57], 3.0, 900) * 0.4, B['boom'] + 0.8)
    S.place(out, S.pad([41, 48, 57], 2.4, 900) * 0.4, B['boom'] + 3.6)
    # victory (after the fanfare): C major brass groove
    for j in range(6):
        ch = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]][j % 4]
        S.place(out, S.brass(ch, 0.7, 2400), B['win'] + 0.9 + j * 0.8, 0.22)
        S.place(out, S.kick(0.4, 140, 45), B['win'] + 0.9 + j * 0.8, 0.6)
    # outro: mysterious pad, the next challengers appear
    S.place(out, S.pad([45, 48, 52, 55], 5.0, 1000) * 0.4, B['outro'] + 0.1)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = blank()
    P = lambda x, t, g=1.0: S.place(out, x, t, g)
    imp_big, imp = S.impact(1.6, 1.2), S.impact(1.0, 0.6)
    P(S.shimmer(0.6, 2500, 20, seed=1), 0.25, 0.4); P(S.shimmer(0.6, 3500, 20, seed=2), 0.55, 0.4)
    P(imp_big, B['burst'], 0.9); P(S.roar(1.6), B['burst'], 0.6); P(S.magic_sweep(1.2), B['burst'], 0.5)
    for t in (1.15, 1.3, 1.45): P(S.thud(), t, 0.6)
    P(S.roar(2.0), 3.7, 0.8); P(imp, 3.7, 0.5)
    P(S.whoosh(0.4, 300, 4000), 5.45, 0.6)
    P(S.crunch(3), 6.15, 0.8); P(S.shimmer(1.2, 2200, 40, seed=3), 6.15, 0.5)
    P(S.gong(), B['fight'], 0.8); P(imp_big, B['fight'], 0.7)
    P(S.whoosh(0.4, 200, 3000), 9.15, 0.6); P(imp_big, B['clash'], 1.0)
    for i, t in enumerate(FLURRY): P(S.thud(0.3), t, 0.55 + 0.1 * (i % 2)); P(S.highpass(S.noise(0.04), 2000) * 0.5, t, 0.5)
    P(imp, 11.42, 0.9); P(S.whoosh(0.45, 2000, 300, 1.0), 11.45, 0.5)
    for t in (12.15, 12.5, 12.85): P(S.roar(0.5), t, 0.5); P(S.whoosh(0.35, 400, 2500), t, 0.4)
    for t in (12.57, 12.92, 13.27): P(imp, t, 0.6); P(S.hiss(0.6), t, 0.4)
    P(S.crunch(2), 12.28, 0.7); P(S.shimmer(0.8, 2500, 30, seed=4), 12.28, 0.4)
    P(S.crunch(4), 13.55, 0.9); P(S.whoosh(0.5, 3000, 600), 13.55, 0.5)
    P(S.whoosh(0.4, 300, 2000), 13.85, 0.5); P(S.whoosh(0.35, 500, 3000), 14.4, 0.5)
    P(S.roar(0.5), 14.82, 0.6); P(S.whoosh(0.35, 3000, 300), 14.82, 0.5)
    P(imp_big, 15.15, 1.0); P(S.roar(1.4), 15.15, 0.8)
    P(S.thud(), 17.0, 0.6); P(S.crunch(5), 17.12, 0.9); P(imp, 17.53, 0.9); P(S.thud(), 18.65, 0.8)
    P(S.rumble_rise(0.8), 20.45, 0.6); P(imp_big, 21.28, 1.0); P(S.roar(1.6), 21.28, 0.9)
    P(S.roar(1.6), 22.4, 0.7); P(S.whoosh(1.4, 200, 1500, 1.2), 22.4, 0.5)
    P(S.shimmer(0.8, 2000, 30, seed=5), 22.8, 0.5); P(S.crunch(2), 22.8, 0.6)
    P(imp_big, 23.9, 1.0); P(S.hiss(2.2), 23.9, 0.7); P(S.crunch(4), 24.05, 0.6)
    P(S.whoosh(0.45, 200, 3500), 24.6, 0.6); P(imp_big, 25.05, 1.0); P(S.thud(), 25.8, 0.6)
    P(S.magic_sweep(1.6), 26.45, 0.7); P(S.rumble_rise(1.8), 26.45, 0.5); P(S.shimmer(1.8, 1800, 60, seed=6), 26.6, 0.4)
    P(S.hiss(1.0), 28.35, 0.7); P(S.whoosh(0.9, 4000, 800, 1.0), 28.35, 0.6); P(S.shimmer(0.9, 3000, 40, seed=7), 28.35, 0.5)
    P(S.crunch(5), 29.0, 0.9); P(S.shimmer(1.0, 2500, 30, seed=8), 29.0, 0.5)
    for t, n in ((30.6, 1), (31.6, 2), (32.4, 3)): P(S.crunch(n), t, 0.8)
    P(S.thud(0.6), 32.05, 0.7)
    P(imp_big, B['shatter'], 1.0); P(S.roar(2.0), B['shatter'], 0.9); P(S.crunch(6), B['shatter'], 0.9)
    P(S.rumble_rise(1.15), 33.9, 0.6)
    P(imp_big, 35.2, 0.9)
    P(S.roar(9.0), B['beams'], 0.55); P(S.hiss(9.0), B['beams'], 0.35); P(S.zap(9.0, seed=4), 35.2, 0.25)
    P(imp, B['push'], 0.9); P(S.roar(1.5), B['push'], 0.7)
    P(imp_big, B['boom'], 1.0); P(imp_big, B['boom'] + 0.07, 0.9); P(S.gong(3.0), B['boom'], 0.5)
    P(S.thud(), 47.45, 0.7)
    P(S.fanfare(), B['win'], 0.9); P(S.roar(1.2), B['win'], 0.6)
    for i in range(8): P(S.bell(1200 + 160 * i, 0.8), 55.8 + i * 0.22, 0.18)
    return S.norm(out, 0.9)


def main():
    S.write(AUD / 'music.wav', music())
    S.write(AUD / 'sfx_bed.wav', sfx_bed())
    S.write(AUD / 'silence.wav', blank(TOTAL - 1.5))  # ohm_mix adds a 1.5 s tail -> 60 s total
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{AUD / "music.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-8\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-4', '--out', str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
