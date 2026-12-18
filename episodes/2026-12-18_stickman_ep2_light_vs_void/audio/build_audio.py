"""Stickman Battle EP2 (LIGHT vs VOID): music + SFX, all self-made with ohm_synth.py, then the OHM mix.

    node   episodes/2026-12-18_stickman_ep2_light_vs_void/audio/dump_events.mjs   # cue times from battle.html
    python3 episodes/2026-12-18_stickman_ep2_light_vs_void/audio/build_audio.py

Every sound-effect time comes from events.json (dumped from battle.html), and the music sections use the same
beat times (B), so picture and sound never drift apart.
No narration in this format (action only), so a silent narration track is passed to ohm_mix.py.
Outputs: audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
AUD = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

EV = json.loads((AUD / 'events.json').read_text())
TOTAL, B = float(EV['duration']), EV['B']


def blank(sec=TOTAL):
    return np.zeros(int(sec * S.SR), dtype=np.float32)


def seq(t0, t1, bpm, step_fn, steps_per_beat=4):
    dt = 60 / bpm / steps_per_beat
    i = 0
    while t0 + i * dt < t1 - 1e-6:
        step_fn(i, t0 + i * dt); i += 1


# ================================================================ music
def music():
    out = blank()
    P = lambda x, t, g=1.0: S.place(out, x, t, g)
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()
    # scene 1 hook: dark drone under the glowing eyes, boom on the aura burst
    P(S.pad([33, 45, 52], 1.1, 500) * 0.7, 0.0)
    P(S.kick(0.9, 90, 30), B['burst'], 1.0)
    # scene 2 intros: epic half-time 140 BPM in A minor, toms getting busier, snare roll into FIGHT!
    P(S.pad([45, 52, 57, 60], B['fight'] - B['burst'], 1200) * 0.45, B['burst'])

    def intro(i, t):
        s = i % 16; k = (t - B['burst']) / (B['fight'] - B['burst'])
        if s in (0, 10): P(S.kick(0.6, 120, 38), t, 0.9)
        if s == 8: P(Sn, t, 0.45)
        if s % 4 == 2 and k > 0.3: P(S.tom(100, 0.3), t, 0.35)
        if s % 2 == 1 and k > 0.6: P(H, t, 0.2)
        if s % 8 == 0: P(S.bass(33, 0.5, 400), t, 0.5)
    seq(B['burst'], B['fight'] - 0.5, 140, intro)
    for j in range(12):
        P(S.snare(0.1) * (0.2 + 0.06 * j), B['fight'] - 0.5 + j * 0.04)

    # fight: action 150 BPM, Am - F - G - E (same family as Spin Battle / EP1); 'hard' adds double kicks and toms
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]

    def part(t0, t1, hard):
        def step(i, t):
            bar, s = i // 16, i % 16
            root, chord = prog[bar % 4]
            if s % 4 == 0: P(K, t, 0.85)
            if hard and s in (6, 10): P(K, t, 0.6)
            if s in (4, 12): P(Sn, t, 0.55)
            if s % 2 == 1 or hard: P(H, t, 0.25 if s % 2 else 0.15)
            if s % 2 == 0: P(S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5)
            if s == 0: P(S.brass(chord, 0.35, 2200), t, 0.28)
            if hard and s in (14, 15): P(S.tom(90 + 15 * (s - 14), 0.2), t, 0.35)
        seq(t0, t1, 150, step)
    part(B['fight'] + 0.4, 37.0, False)
    part(37.0, 48.3, True)
    part(48.3, 59.8, False)
    part(59.8, B['ult1'], True)
    # first ultimate: drums drop out, a pad rises under the magic circle
    P(S.pad([45, 52, 57, 64], B['cut'] - B['ult1'], 1600) * 0.5, B['ult1'])
    for j in range(16):
        P(S.tom(80 + 4 * j, 0.25), B['ult1'] + 0.2 + j * 0.115, 0.2 + 0.02 * j)
    # "one side looks beaten": music cut, cold pad + slow heartbeat
    P(S.pad([45, 48, 52], B['rise'] - B['cut'], 500) * 0.4, B['cut'])
    t = B['cut'] + 0.6
    while t < B['rise'] - 0.2:
        P(S.kick(0.3, 70, 35), t, 0.55); P(S.kick(0.3, 70, 35), t + 0.22, 0.4); t += 0.9
    # comeback: dark build, then the beam clash in the hardest mix, riser into the big explosion
    P(S.bass(33, B['beams'] - B['rise'], 300) * 0.6, B['rise'])
    seq(B['burst2'], B['beams'] - 0.1, 150, lambda i, tt: (i % 2 == 0) and P(S.tom(70 + i * 1.5, 0.25), tt, 0.25 + 0.012 * i))
    part(B['beams'] + 0.05, B['boom'] - 0.02, True)
    P(S.whoosh(3.0, 120, 6000, 3) * 0.5, B['boom'] - 3.0)
    P(S.rumble_rise(3.0) * 0.4, B['boom'] - 3.0)
    # result: low sad pad, then victory brass (C major) and a mysterious pad as the screen goes dark
    P(S.pad([45, 52, 57], 2.4, 900) * 0.4, B['boom'] + 0.8)
    P(S.pad([41, 48, 57], 2.0, 900) * 0.4, B['boom'] + 3.1)
    for j in range(6):
        ch = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]][j % 4]
        P(S.brass(ch, 0.7, 2400), B['win'] + 0.9 + j * 0.8, 0.22)
        P(S.kick(0.4, 140, 45), B['win'] + 0.9 + j * 0.8, 0.6)
    P(S.pad([45, 48, 52, 55], TOTAL - B['dark'], 1000) * 0.4, B['dark'])
    return S.norm(out, 0.8)


# ================================================================ SFX (times from battle.html)
def mx(*parts):
    """overlay sounds of any length: mx((sound, gain), ...)"""
    n = max(len(x) for x, _ in parts)
    out = np.zeros(n, dtype=np.float32)
    for x, g in parts:
        out[: len(x)] += x * g
    return out


def sfx_lib():
    lp = S.lowpass
    return {
        'impact': lambda: S.impact(1.0, 0.6),
        'impact_big': lambda: S.impact(1.6, 1.2),
        'thud': lambda: S.thud(0.4),
        'whoosh': lambda: S.whoosh(0.4, 300, 4000),
        'whoosh_down': lambda: S.whoosh(0.45, 2000, 300, 1.0),
        'shimmer': lambda: S.shimmer(0.7, 3000, 24, seed=1),
        'magic': lambda: S.magic_sweep(1.2),
        'zap': lambda: S.zap(1.6, seed=4),
        'gong': lambda: S.gong(2.5),
        'crack': lambda: S.crunch(2),
        'glass': lambda: mx((S.crunch(5), 0.8), (S.shimmer(0.9, 3500, 40, seed=5), 0.6)),
        'rumble': lambda: S.rumble_rise(1.5),
        'charge': lambda: mx((S.rumble_rise(1.45), 1), (S.shimmer(1.45, 2200, 40, seed=6), 0.4)),
        'riser2': lambda: mx((S.rumble_rise(2.0), 0.7), (S.whoosh(2.0, 200, 5000, 2), 0.5)),
        'judgment': lambda: S.norm(mx((S.magic_sweep(1.6), 0.6), (S.roar(1.6), 0.6), (S.shimmer(1.6, 2600, 60, seed=7), 0.5)), 0.9),
        'beam': lambda: S.norm(mx((S.roar(12.75), 0.5), (S.zap(12.75, seed=8), 0.35), (S.hiss(12.75), 0.25)), 0.85),
        'spear': lambda: mx((S.whoosh(0.3, 1000, 5000), 1), (S.shimmer(0.3, 4000, 12, seed=9), 0.5)),
        'orb': lambda: S.whoosh(0.35, 300, 1500),
        'rift': lambda: mx((S.whoosh(0.5, 3000, 200, 1.0), 1), (S.growl(0.5), 0.6)),
        'roar_void': lambda: S.norm(mx((S.growl(0.9), 1), (lp(S.roar(1.4), 900), 0.6)), 0.85),
        'suck': lambda: mx((S.whoosh(0.6, 2500, 150, 1.2), 1), (S.rumble_rise(0.6), 0.5)),
        'tendril': lambda: mx((S.growl(0.8), 1), (S.whoosh(0.8, 200, 900), 0.6)),
        'wings': lambda: mx((S.whoosh(0.5, 600, 2500), 1), (S.shimmer(0.5, 2500, 20, seed=10), 0.6)),
        'dash_light': lambda: mx((S.whoosh(0.25, 800, 6000), 1), (S.shimmer(0.3, 3500, 10, seed=11), 0.5)),
        'slash_light': lambda: mx((S.whoosh(0.2, 1500, 8000), 1), (S.shimmer(0.3, 4000, 10, seed=12), 0.5)),
        'slash_void': lambda: mx((S.whoosh(0.3, 4000, 300), 1), (S.growl(0.3), 0.6)),
        'fanfare': lambda: S.fanfare(),
        'bell': lambda: S.bell(1200, 1.2),
    }


def sfx_bed():
    out, lib, cache = blank(), sfx_lib(), {}
    missing = sorted({n for _, n, _ in EV['sfx'] if n not in lib})
    if missing:
        raise SystemExit(f'no sound for cue(s): {missing}')
    for t, name, gain in EV['sfx']:
        if name not in cache:
            cache[name] = lib[name]()
        S.place(out, cache[name], t, gain)
    return S.norm(out, 0.9)


def main():
    S.write(AUD / 'music.wav', music())
    S.write(AUD / 'sfx_bed.wav', sfx_bed())
    S.write(AUD / 'silence.wav', blank(TOTAL - 1.5))  # ohm_mix adds a 1.5 s tail
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{AUD / "music.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-8\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-5', '--out', str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
