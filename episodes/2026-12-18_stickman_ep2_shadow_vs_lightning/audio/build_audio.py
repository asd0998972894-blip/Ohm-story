"""Stickman Battle EP2 (SHADOW vs LIGHTNING): music + SFX, all self-made with ohm_synth.py, then the OHM mix.

    python3 episodes/2026-12-18_stickman_ep2_shadow_vs_lightning/audio/build_audio.py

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

TOTAL = 90.0
FL = [13.65, 13.8, 13.95, 14.1, 14.25, 14.4, 14.55, 14.7]
STORM = [34.6, 35.3, 35.9, 36.4, 37.2, 37.6, 38.1, 38.5, 38.9, 39.3]
B = dict(burst=0.95, bolt=8.6, fight=12.0, dragon=34.2, dragon_hit=39.8, flare=50.0, slam=56.2, raijin=62.5,
         beams=65.55, abyss=70.6, boom=76.0, win=82.5, outro=86.0)


def blank(sec=TOTAL):
    return np.zeros(int(sec * S.SR), dtype=np.float32)


def seq(out, t0, t1, bpm, step_fn, steps_per_beat=4):
    dt = 60 / bpm / steps_per_beat
    i = 0
    while t0 + i * dt < t1 - 1e-6:
        step_fn(i, t0 + i * dt); i += 1


def crack(seed=1):  # sharp lightning crack
    out = S.zap(0.4, seed=seed) * 0.5
    S.place(out, S.norm(S.highpass(S.noise(0.12), 2500) * S.env_exp(int(0.12 * S.SR), 0.02), 0.9) * 0.8, 0.0)
    return out


def thunder(dur=2.5):  # low rolling thunder
    x = S.lowpass(S.noise(dur), 300) * S.env_exp(int(dur * S.SR), dur * 0.35)
    return S.norm(x, 0.9)


# ================================================================ music
def music():
    out = blank()
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()
    # hook: dark drone under the glowing eyes, then the aura burst
    S.place(out, S.pad([45, 52, 57], 1.2, 600) * 0.6, 0.0)
    # intros (0.95 - 12.0): half-time 140 BPM, Am, toms getting busier, snare roll into FIGHT!
    S.place(out, S.pad([45, 52, 57, 60], 11.0, 1200) * 0.45, B['burst'])
    def intro(i, t):
        s = i % 16; k = (t - B['burst']) / (B['fight'] - B['burst'])
        if s in (0, 10): S.place(out, S.kick(0.6, 120, 38), t, 0.9)
        if s == 8: S.place(out, Sn, t, 0.45)
        if s % 4 == 2 and k > 0.35: S.place(out, S.tom(100, 0.3), t, 0.35)
        if s % 2 == 1 and k > 0.65: S.place(out, H, t, 0.2)
        if s % 8 == 0: S.place(out, S.bass(33, 0.5, 400), t, 0.5)
    seq(out, B['burst'], B['fight'] - 0.5, 140, intro)
    for j in range(12):
        S.place(out, S.snare(0.1) * (0.2 + 0.06 * j), B['fight'] - 0.5 + j * 0.04)

    # fight 150 BPM, Am - F - G - E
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
    part(B['fight'] + 0.4, B['dragon'], False)
    # THUNDER DRAGON: epic swell, toms like thunder drums, riser into the hit
    S.place(out, S.pad([45, 52, 57, 64], B['dragon_hit'] - B['dragon'], 1600) * 0.5, B['dragon'])
    def epic(i, t):
        s = i % 8
        if s in (0, 3, 6): S.place(out, S.tom(70, 0.5), t, 0.55)
        if s == 0: S.place(out, S.kick(0.6, 110, 36), t, 0.8)
    seq(out, B['dragon'] + 0.3, B['dragon_hit'] - 0.8, 120, epic, 2)
    S.place(out, S.rumble_rise(2.5) * 0.45, B['dragon_hit'] - 2.5)
    # seems lost: music cut, cold sad pad
    S.place(out, S.pad([45, 48, 52], 5.0, 500) * 0.35, B['dragon_hit'] + 0.6)
    S.place(out, S.pad([41, 45, 48], 4.6, 500) * 0.35, B['dragon_hit'] + 5.4)
    # comeback (titan): heavy, darker
    S.place(out, S.pad([33, 40, 45], 3.0, 400) * 0.6, B['flare'] + 0.1)
    part(B['flare'] + 1.0, B['raijin'] - 0.1, True)
    # final clash: hardest + riser into the explosion
    part(B['raijin'], B['boom'] - 0.02, True)
    S.place(out, S.whoosh(3.0, 120, 6000, 3) * 0.5, B['boom'] - 3.0)
    S.place(out, S.rumble_rise(3.0) * 0.4, B['boom'] - 3.0)
    # aftermath: low sad pad
    S.place(out, S.pad([45, 52, 57], 3.4, 900) * 0.4, B['boom'] + 1.2)
    S.place(out, S.pad([41, 48, 57], 2.4, 900) * 0.4, B['boom'] + 4.2)
    # victory: C major brass groove after the fanfare
    for j in range(4):
        ch = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]][j % 4]
        S.place(out, S.brass(ch, 0.7, 2400), B['win'] + 0.9 + j * 0.8, 0.22)
        S.place(out, S.kick(0.4, 140, 45), B['win'] + 0.9 + j * 0.8, 0.6)
    # outro: mysterious pad
    S.place(out, S.pad([45, 48, 52, 55], 4.0, 1000) * 0.4, B['outro'] + 0.1)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = blank()
    P = lambda x, t, g=1.0: S.place(out, x, t, g)
    imp_big, imp = S.impact(1.6, 1.2), S.impact(1.0, 0.6)
    # hook
    P(S.shimmer(0.6, 2500, 20, seed=1), 0.3, 0.3); P(S.shimmer(0.6, 3500, 20, seed=2), 0.6, 0.3)
    P(imp_big, B['burst'], 0.9); P(crack(1), B['burst'], 0.7); P(S.growl(1.0), B['burst'], 0.5)
    # PURPLE rises from the shadow
    P(S.whoosh(1.6, 120, 900, 1.2), 4.0, 0.5); P(S.growl(1.2), 4.6, 0.4); P(S.roar(1.6), 6.3, 0.6); P(imp, 6.3, 0.5)
    # CYAN arrives as lightning
    P(crack(2), B['bolt'], 1.0); P(thunder(2.5), B['bolt'], 0.9); P(imp_big, B['bolt'], 0.8)
    P(S.zap(1.2, seed=3), 10.3, 0.6); P(crack(4), 10.35, 0.5); P(crack(5), 10.7, 0.4)
    P(S.gong(), B['fight'], 0.8); P(imp_big, B['fight'], 0.7)
    # exchange
    P(S.whoosh(0.3, 300, 5000), 13.0, 0.7); P(S.zap(0.3, seed=6), 13.0, 0.5); P(imp_big, 13.3, 1.0); P(crack(6), 13.3, 0.4)
    for i, t in enumerate(FL): P(S.thud(0.3), t, 0.55 + 0.1 * (i % 2)); P(S.highpass(S.noise(0.04), 2000) * 0.5, t, 0.5)
    P(S.whoosh(0.3, 2000, 300), 14.95, 0.5); P(imp_big, 15.05, 1.0)
    for t in (15.8, 16.0, 16.15): P(S.thud(0.2), t, 0.25)  # footsteps of the run
    P(imp, 16.5, 0.6); P(imp, 16.9, 0.8)
    P(S.whoosh(0.3, 300, 3000), 17.3, 0.5); P(imp_big, 17.4, 1.0); P(crack(7), 17.4, 0.5)
    P(S.whoosh(0.4, 200, 2500), 17.68, 0.5); P(imp_big, 18.3, 1.0); P(S.thud(), 19.06, 0.6)
    for t in (20.5, 20.7, 20.9): P(S.thud(0.2), t, 0.25)
    for t in (21.35, 21.65, 22.05): P(imp, t, 0.7)
    P(S.thud(0.3), 22.42, 0.6); P(crack(8), 22.8, 0.9); P(imp_big, 22.8, 0.9); P(S.thud(), 23.33, 0.6)
    # shadow portal + serpents
    P(S.whoosh(0.5, 900, 120, 1.0), 26.1, 0.6); P(S.growl(0.6), 26.2, 0.4)
    P(S.whoosh(0.3, 150, 1500), 27.0, 0.6); P(imp_big, 27.25, 1.0)
    P(S.rumble_rise(0.6), 27.7, 0.4); P(imp_big, 28.3, 0.8); P(S.growl(2.0), 28.3, 0.6)
    for t in (28.6, 28.85, 29.25, 29.6, 30.0): P(S.whoosh(0.35, 200, 1200), t, 0.5)
    P(S.thud(0.3), 29.25, 0.5)
    P(S.rumble_rise(0.6), 30.0, 0.4); P(crack(9), 30.6, 1.0); P(thunder(2.0), 30.6, 0.8); P(imp_big, 30.6, 0.9)
    # THUNDER DRAGON
    P(S.magic_sweep(1.6), 34.2, 0.6); P(S.zap(5.5, seed=10), 34.3, 0.25)
    for i, t in enumerate(STORM): P(crack(11 + i), t, 0.35); P(thunder(1.6), t, 0.4)
    P(S.howl(2.2), 36.0, 0.5); P(S.roar(2.0), 37.0, 0.6)
    P(S.whoosh(0.8, 300, 5000, 1.5), 39.0, 0.7); P(S.roar(1.0), 39.2, 0.6)
    P(imp_big, B['dragon_hit'], 1.0); P(imp_big, B['dragon_hit'] + 0.07, 0.9); P(thunder(3.5), B['dragon_hit'], 1.0); P(crack(30), B['dragon_hit'], 0.8)
    P(S.thud(), 40.38, 0.7)
    for i, t in enumerate((44.6, 45.9, 47.3, 48.5)): P(S.zap(0.25, seed=40 + i), t, 0.2)
    # comeback: eyes flare, titan rises
    P(imp_big, B['flare'], 0.9); P(S.growl(1.5), B['flare'], 0.6)
    P(S.rumble_rise(3.2), 50.8, 0.7); P(S.growl(2.4), 52.0, 0.6); P(S.roar(2.5), 54.0, 0.9); P(imp, 54.0, 0.5)
    P(S.whoosh(0.6, 120, 1200, 1.0), 55.6, 0.6); P(S.whoosh(0.25, 300, 5000), 55.9, 0.6)
    P(imp_big, B['slam'], 1.0); P(imp_big, B['slam'] + 0.08, 0.9); P(S.crunch(6), B['slam'], 0.8)
    P(S.growl(1.6), 57.7, 0.6); P(S.whoosh(0.25, 300, 5000), 58.5, 0.6); P(S.thud(0.3), 59.05, 0.7)
    # RAIJIN MODE + beams
    P(S.rumble_rise(0.5), 62.0, 0.5); P(crack(50), B['raijin'], 1.0); P(thunder(3.0), B['raijin'], 1.0); P(imp_big, B['raijin'], 0.9)
    P(S.rumble_rise(0.95), 64.6, 0.6)
    P(imp_big, B['beams'], 0.9); P(S.zap(10.4, seed=51), B['beams'], 0.3); P(S.roar(10.4), B['beams'], 0.35); P(S.hiss(10.4), B['beams'], 0.25)
    P(imp, B['abyss'], 0.9); P(S.growl(1.5), B['abyss'], 0.7)
    P(imp_big, B['boom'], 1.0); P(imp_big, B['boom'] + 0.07, 0.9); P(S.gong(3.0), B['boom'], 0.5); P(thunder(3.0), B['boom'], 0.7)
    P(S.thud(), 76.7, 0.6); P(S.thud(0.6), 80.7, 0.5)
    P(S.fanfare(), B['win'], 0.9); P(S.roar(1.2), B['win'], 0.5)
    for i in range(8): P(S.bell(1200 + 160 * i, 0.8), 86.3 + i * 0.22, 0.18)
    # v2 acrobatics (StickRig flips): air whoosh at the flip start, light thud on landing (times match battle.html)
    for t0, land in ((15.1, 15.68), (17.5, 19.02), (22.9, 23.38), (27.3, 28.05), (28.75, 29.22), (30.65, 31.2),
                     (39.85, 40.4), (58.5, 58.92), (76.05, 76.7)):
        P(S.whoosh(0.35, 400, 2600), t0, 0.45); P(S.whoosh(0.3, 2200, 500), t0 + 0.3, 0.3)
        if land not in (76.7,): P(S.thud(0.3), land, 0.45)
    return S.norm(out, 0.9)


def main():
    S.write(AUD / 'music.wav', music())
    S.write(AUD / 'sfx_bed.wav', sfx_bed())
    S.write(AUD / 'silence.wav', blank(TOTAL - 1.5))  # ohm_mix adds a 1.5 s tail -> 90 s total
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{AUD / "music.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-8\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-4', '--out', str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
