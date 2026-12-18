"""Stickman Battle EP2 (TIME vs GRAVITY): music + SFX, all self-made with ohm_synth.py, then the OHM mix.

    python3 episodes/2026-12-18_stickman_ep2_time_vs_gravity/audio/build_audio.py

No narration (action only), so a silent narration track is passed to ohm_mix.py.
Beat times mirror battle.html: change both together.
Sound plan (skill sound-design): silence before the payoff = TIME STOP (music out, only a clock ticking),
the loudest hit is the payoff at 44.15; repeated sounds get small pitch/gain variations.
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
FLURRY = [9.9, 10.1, 10.3, 10.5, 10.7, 10.9, 11.1]
ROCKS = [12.45, 12.75, 13.05]
RUSH = [14.28, 14.45, 14.62]
BLADES = [22.3, 22.6, 22.9]
TICKS = [30.6, 31.6, 32.4]
TS_HITS = [41.15, 41.33, 41.51, 41.69, 41.87, 42.05, 42.24, 42.42]
B = dict(burst=0.95, yintro=3.65, mintro=6.15, fight=8.45, clash=9.58, crumble=13.5, big=15.15, press=16.85, roar=21.28,
         hole=23.9, air=25.05, crush0=26.45, crush=29.0, rise=33.05, beams=35.05, stop=39.1, snap=43.88, boom=44.15, win=50.05, outro=55.0)
rng = np.random.default_rng(7)


def blank(sec=TOTAL):
    return np.zeros(int(sec * S.SR), dtype=np.float32)


def seq(t0, t1, bpm, step_fn, steps_per_beat=4):
    dt = 60 / bpm / steps_per_beat
    i = 0
    while t0 + i * dt < t1 - 1e-6:
        step_fn(i, t0 + i * dt); i += 1


def tk(f=2400, g=0.8):
    """clock tick with a chosen pitch (varied so repeats don't sound copied)"""
    n = int(0.03 * S.SR)
    x = S.sine(f, 0.03) * S.env_exp(n, 0.004) * g + S.sine(f * 0.5, 0.03) * S.env_exp(n, 0.008) * 0.4 * g
    x[: int(0.004 * S.SR)] += S.highpass(S.noise(0.004), 4000) * 0.3
    return S.fade(x.astype(np.float32), 0, 0.004)


def snap():
    x = S.highpass(S.noise(0.05), 2500) * S.env_exp(int(0.05 * S.SR), 0.006)
    return S.fade(x.astype(np.float32), 0, 0.005)


def cut(x, sec):
    """truncate a sound with a 10 ms fade (time stop cuts everything at once)"""
    y = x[: int(sec * S.SR)].copy()
    n = min(len(y), int(0.01 * S.SR)); y[-n:] *= np.linspace(1, 0, n)
    return y


# ================================================================ music
def music():
    out = blank()
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()
    S.place(out, S.pad([45, 52, 57], 1.2, 600) * 0.6, 0.0)
    # intro: half-time build, Am, a clock ticking on the off-beats under YELLOW's intro
    S.place(out, S.pad([45, 52, 57, 60], 7.6, 1200) * 0.45, B['burst'])
    def intro(i, t):
        s = i % 16; k = (t - B['burst']) / (B['fight'] - B['burst'])
        if s in (0, 10): S.place(out, S.kick(0.6, 120, 38), t, 0.9)
        if s == 8: S.place(out, Sn, t, 0.45)
        if s % 4 == 2 and k > 0.3: S.place(out, S.tom(100, 0.3), t, 0.35)
        if s % 2 == 1 and k > 0.6: S.place(out, H, t, 0.2)
        if s % 8 == 0: S.place(out, S.bass(33, 0.5, 400), t, 0.5)
        if s % 4 == 0 and 3.6 < t < 5.6: S.place(out, tk(1800 + 200 * (s // 4 % 2), 0.6), t + 60 / 140 / 2, 0.5)
    seq(B['burst'], B['fight'] - 0.5, 140, intro)
    for j in range(12):
        S.place(out, S.snare(0.1) * (0.12 + 0.035 * j), B['fight'] - 0.5 + j * 0.04)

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
        seq(t0, t1, 150, step)
    part(B['fight'] + 0.4, B['crush0'], False)
    # GRAVITY CRUSH: drums out, a heavy low drone under the black hole
    S.place(out, S.pad([33, 40, 45], B['crush'] - B['crush0'], 400) * 0.5, B['crush0'])
    # looks beaten: cold pad only, the ticks are SFX
    S.place(out, S.pad([45, 48, 52], B['rise'] - B['crush'], 500) * 0.35, B['crush'])
    # comeback: harder, cut dead at TIME STOP
    tmp = out.copy(); out[:] = 0
    part(B['rise'] + 0.05, B['stop'], True)
    hard = out.copy(); out[:] = tmp
    i0, i1 = int(B['rise'] * S.SR), int(B['stop'] * S.SR)
    out[i0:i1] += hard[i0:i1]
    # TIME STOP: no music, only a faint low hum and a riser in the last 2 s (stopped by the snap)
    S.place(out, S.pad([33, 45], B['boom'] - B['stop'], 300) * 0.18, B['stop'] + 0.05)
    S.place(out, cut(S.rumble_rise(2.4) * 0.35, B['snap'] - (B['snap'] - 2.4)), B['snap'] - 2.4)
    # payoff stab: heavy low chord + kicks on the explosion (music joins the loudest moment)
    S.place(out, S.brass([33, 45, 52, 57], 1.6, 1600), B['boom'], 0.9)
    for d in (0, 0.07): S.place(out, S.kick(0.8, 120, 30), B['boom'] + d, 1.0)
    S.place(out, S.gong(2.5), B['boom'], 0.6)
    # aftermath and victory
    S.place(out, S.pad([45, 52, 57], 3.0, 900) * 0.4, B['boom'] + 0.8)
    S.place(out, S.pad([41, 48, 57], 2.4, 900) * 0.4, B['boom'] + 3.6)
    for j in range(6):
        ch = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]][j % 4]
        S.place(out, S.brass(ch, 0.7, 2400), B['win'] + 0.9 + j * 0.8, 0.22)
        S.place(out, S.kick(0.4, 140, 45), B['win'] + 0.9 + j * 0.8, 0.6)
    S.place(out, S.pad([45, 48, 52, 55], 5.0, 1000) * 0.4, B['outro'] + 0.1)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = blank()
    P = lambda x, t, g=1.0: S.place(out, x, t, g * (1 + rng.uniform(-0.1, 0.1)))
    imp_big, imp = S.impact(1.6, 1.2), S.impact(1.0, 0.6)
    P(S.shimmer(0.6, 2500, 20, seed=1), 0.25, 0.4); P(S.shimmer(0.6, 1800, 20, seed=2), 0.55, 0.4)
    P(imp_big, B['burst'], 0.9); P(S.magic_sweep(1.2), B['burst'], 0.5); P(S.rumble_rise(0.6), B['burst'], 0.4)
    for t in (1.15, 1.3, 1.45): P(S.thud(), t, 0.6)
    P(S.bell(1568, 2.0), B['yintro'], 0.5); P(S.magic_sweep(1.4), B['yintro'], 0.6); P(imp, B['yintro'] + 0.05, 0.4)
    P(S.whoosh(0.4, 300, 4000), 5.45, 0.6)
    P(S.rumble_rise(0.5), 5.7, 0.5); P(imp, B['mintro'], 0.8); P(S.crunch(3), B['mintro'], 0.6); P(S.thud(0.6), B['mintro'], 0.6)
    P(S.gong(), B['fight'], 0.45); P(imp_big, B['fight'], 0.35)
    P(S.whoosh(0.4, 200, 3000), 9.15, 0.35); P(imp_big, B['clash'], 0.65)
    for i, t in enumerate(FLURRY): P(S.thud(0.3), t, 0.55 + 0.1 * (i % 2)); P(S.highpass(S.noise(0.04), 2000) * 0.5, t, 0.5)
    P(imp, 11.42, 0.6); P(S.whoosh(0.45, 2000, 300, 1.0), 11.45, 0.5)
    for i, t in enumerate(ROCKS):
        P(S.whoosh(0.35, 300, 1800), t, 0.5); P(tk(2200 + 250 * i), t + 0.3, 0.9); P(S.bell(2093 + 120 * i, 0.6), t + 0.3, 0.25)
    P(snap(), 13.45, 0.8); P(S.crunch(4), B['crumble'], 0.9)
    P(S.whoosh(0.35, 500, 5000), 13.85, 0.6)
    for i, t in enumerate(RUSH): P(S.thud(0.3), t, 0.7); P(S.highpass(S.noise(0.05), 2500) * 0.6, t, 0.5)
    P(S.whoosh(0.25, 3000, 400), 14.9, 0.4); P(imp_big, B['big'], 0.8); P(S.magic_sweep(0.8), B['big'], 0.4)
    P(S.thud(), 16.0, 0.6)
    P(imp, B['press'], 0.9); P(S.rumble_rise(1.0), B['press'], 0.6); P(S.crunch(5), 17.05, 0.9); P(S.thud(0.6), 17.05, 0.8)
    P(S.whoosh(0.4, 200, 2000), 17.95, 0.5); P(S.whoosh(0.3, 2500, 300), 18.4, 0.6); P(S.thud(), 18.65, 0.8)
    P(S.rumble_rise(0.8), 20.45, 0.5); P(imp_big, B['roar'], 0.75); P(S.magic_sweep(1.6), B['roar'], 0.7); P(S.bell(1319, 1.6), B['roar'], 0.4)
    for i, t in enumerate(BLADES): P(S.whoosh(0.55, 1500 + 300 * i, 6000, 2.5), t, 0.5); P(tk(2600 + 200 * i, 0.6), t, 0.6)
    P(S.rumble_rise(1.45), 22.45, 0.45)
    P(imp_big, B['hole'], 0.65); P(S.crunch(4), B['hole'] + 0.05, 0.6)
    P(S.whoosh(0.45, 200, 3500), 24.6, 0.6); P(imp_big, B['air'], 0.75); P(S.thud(), 25.8, 0.6)
    P(S.rumble_rise(1.9), B['crush0'], 0.4); P(S.magic_sweep(1.8), B['crush0'], 0.5)
    P(S.whoosh(0.6, 4000, 150, 1.0), 28.35, 0.5)
    P(imp_big, B['crush'], 0.8); P(S.crunch(6), B['crush'], 0.9); P(S.gong(2.0), B['crush'], 0.35)
    for i, t in enumerate(TICKS): P(tk(1900 + 150 * i, 1.0), t, 0.9 + 0.1 * i); P(S.bell(988 + 60 * i, 0.9), t, 0.2 + 0.08 * i)
    P(imp_big, B['rise'], 0.8); P(S.magic_sweep(1.6), B['rise'], 0.8); P(S.bell(1568, 1.8), B['rise'], 0.5)
    P(S.rumble_rise(1.15), 33.9, 0.6)
    P(imp_big, 35.2, 0.65)
    beam_len = B['stop'] - B['beams']
    P(cut(S.zap(beam_len + 0.5, seed=4), beam_len), B['beams'], 0.35); P(cut(S.hiss(beam_len + 0.5), beam_len), B['beams'], 0.3)
    P(cut(S.rumble_rise(beam_len + 0.5), beam_len), B['beams'], 0.3)
    # TIME STOP: everything cut, a reversed-feeling whoosh, a low bell, then a clock ticking every 0.5 s
    P(S.whoosh(0.5, 6000, 150, 1.2), B['stop'], 0.6); P(S.bell(392, 3.0), B['stop'], 0.5); P(imp, B['stop'], 0.4)
    t = B['stop'] + 0.5; k = 0
    while t < B['snap'] - 0.1:
        P(S.reverb(np.pad(tk(1600 if k % 2 else 2000, 1.0), (0, int(0.4 * S.SR))), 1.2, 0.35), t, 0.9); t += 0.5; k += 1
    for t in TS_HITS: P(S.lowpass(S.thud(0.25), 400), t, 0.35)  # muffled: hits in stopped time make no real sound
    P(S.whoosh(0.4, 400, 3000), 42.7, 0.4)
    P(snap(), B['snap'], 1.0)
    # payoff: the loudest moment
    P(imp_big, B['boom'], 1.0); P(imp_big, B['boom'] + 0.07, 1.0); P(S.impact(2.0, 1.5), B['boom'] + 0.03, 0.9); P(S.gong(3.0), B['boom'], 0.55); P(S.crunch(6), B['boom'] + 0.05, 0.7)
    for i, t in enumerate(TS_HITS): P(S.thud(0.3), B['boom'] + 0.02 * i, 0.4)
    P(S.thud(), 45.1, 0.6); P(S.thud(), 47.45, 0.7)
    P(S.fanfare(), B['win'], 0.9); P(S.magic_sweep(1.0), B['win'], 0.4)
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
