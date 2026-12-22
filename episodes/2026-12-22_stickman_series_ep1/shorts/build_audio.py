"""EP.1 Short: one continuous music track + the episode's own SFX recipes, moved to the Short's cut times. Self-made, no samples.

    node formats/stickman_battle/series/render.mjs <ep>/shorts/short.html --events <ep>/shorts/events.json
    python3 <ep>/shorts/build_audio.py        -> shorts/mix.wav (58.3 s)
"""
import json, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'audio'))
import build_audio as A  # noqa: E402
S, SR, ROOT = A.S, A.SR, A.ROOT
T = 58.3; N = int(round(T * SR))
A.EV = [e for e in json.loads((HERE / 'events.json').read_text())['events'] if e.get('sfx') != 'clock']


def music():
    out = np.zeros(N + 6 * SR, np.float32); P = lambda x, t, g=1.0: S.place(out, x, t, g)

    def heroic(t0, t1, start=0, power=1.2):
        dt = 0.1; i = 0
        while t0 + i * dt < t1 - 1e-6:
            t, s, bar = t0 + i * dt, i % 16, i // 16 + start; ch, rt = A.HERO[bar % 4]
            if s in (0, 6, 8, 11): P(A.KICK, t, 0.9)
            if s in (4, 12): P(A.SNARE, t, 0.62)
            P(A.HAT, t, 0.24 if s % 4 == 2 else 0.11)
            if s % 2 == 0: P(A.bass(rt + (12 if s in (6, 14) else 0), 0.184), t, 0.52)
            if s == 0: P(A.pad(tuple(ch) + (ch[0] + 12,), 1.6, 2100), t, 0.42)
            if s in (0, 3, 6): P(A.brass(tuple(ch), 0.22, 2800), t, 0.24 * power)
            for q, m, L in A.MEL:
                if i % 32 == q: P(A.lead(m, round(min(L * dt, t1 - t), 3)), t, 0.24 * power)
            i += 1

    def dark(t0, t1, power=1.1):
        dt = 0.1; i = 0
        while t0 + i * dt < t1 - 1e-6:
            t, s, bar = t0 + i * dt, i % 16, i // 16
            if s in (0, 3, 8, 10): P(A.KICK, t, 0.95)
            if s in (4, 12): P(A.SNARE, t, 0.6)
            if s % 2 == 0: P(A.HAT, t, 0.13)
            if s in (0, 6): P(A.taiko(55), t, 0.5)
            P(A.bass(28 + (1 if s in (6, 7) else 6 if s in (14, 15) else 0) + (12 if s % 4 == 3 else 0), 0.09, 950, 4.0), t, 0.42)
            for q, m in A.VILL:
                if s == q: P(A.brass((m, m + 12, m + (6 if q == 11 else 7)), 0.24, 1900), t, 0.4 * power)
            if s == 0 and bar % 2 == 0: P(A.choir((52, 53 if bar % 4 else 58, 64), 3.2), t, 0.2)
            i += 1

    st = {q['a']: q['t0'] for q in SEG}; end = lambda a: next(q['t0'] + q['b'] - q['a'] for q in SEG if q['a'] == a)
    P(A.pad((28, 29, 35), 2.2, 500), 0, 0.9); P(A.riser(1.2, 6000), 0, 0.5); P(A.choir((52, 53, 58), 2.4, 1.2), 1.6, 0.4)
    P(A.taiko(48, 1.2), st[51.6], 0.9); dark(st[51.6] + 0.4, st[80.9])                      # the villain wins
    P(A.crash(), st[80.9], 0.5); heroic(st[80.9], st[99.7])                                 # seven against one
    dark(st[99.7], st[110.6], 1.25)
    for i in range(12): P(A.taiko(60), st[110.6] + 0.2 * i, 0.3 + 0.05 * i)                 # they power up
    for i, m in enumerate((64, 67, 71, 76, 79, 83)): P(A.lead(m, 0.42), st[110.6] + 0.4 * i, 0.2)
    P(A.choir((52, 59, 64, 71), 2.5, 1.3), st[110.6], 0.5); P(A.riser(2.3, 9000), st[110.6] + 0.1, 0.5)
    P(A.crash(), st[113.4], 0.6); heroic(st[113.4], end(120.0), 0, 1.4)
    P(A.pad((36, 43), 1.3, 500), st[125.0], 0.5); P(A.pad((28, 29, 34), 1.9, 500), st[128.2], 0.9); P(A.choir((52, 53, 58), 1.8), st[128.2], 0.4)
    t, k = st[130.6] + 1.0, 0
    while t < st[136.9] + 0.2: ch = ((40, 52, 59, 64), (41, 53, 60, 65), (40, 52, 58, 64), (39, 51, 58, 63))[k % 4]; P(A.choir(ch, 1.4, 1.5), t, 0.7); P(A.brass(ch[:2], 1.1, 1500), t, 0.5); P(A.taiko(44, 1.3), t, 1.0); P(A.taiko(52, 0.6), t + 0.66, 0.6); t += 1.33; k += 1
    out[int((st[136.9] + 1.26) * SR):] = 0                                                   # silence, two heartbeats, then the end card
    e = st[150]; P(A.pad((28, 35, 40), 4.2, 700), e, 0.9); P(A.choir((40, 52, 59, 64), 4.0, 1.4), e, 0.7); P(A.taiko(44, 1.4), e, 1.0)
    for r in (0, 1.6):
        for q, m in A.VILL: P(A.brass((m, m + 12), 0.3, 2000), e + 0.5 + r + q * 0.1, 0.5)
    return out[:N]


SEG = json.loads((HERE / 'segments.json').read_text())


def build(kind):
    S._rng = np.random.default_rng(7 if kind == 'music' else 11)
    x = music() * 0.8 if kind == 'music' else A.sfx_bed()[:N] * 0.75
    if kind == 'music':
        g = np.ones(N, np.float32)
        for e in A.EV:
            if e.get('hit') == 4 or e.get('sfx') in ('meteor', 'boomdeep', 'explodebig', 'titleboom'):
                i = int(e['t'] * SR); L = int(0.5 * SR); g[i:i + L] = np.minimum(g[i:i + L], np.linspace(0.35, 1, L)[: max(0, N - i)])
        x = x * g
    y = A.stereo(S.soft_clip(x, 1.3), 1.2, 0.2, 21 if kind == 'music' else 31)[:N]
    k = int(0.15 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]
    S.write(HERE / f'{kind}.wav', y / np.abs(y).max() * 0.92)


if __name__ == '__main__':
    with ProcessPoolExecutor(2) as ex: list(ex.map(build, ('music', 'sfx')))
    S.write(HERE / 'silence.wav', np.zeros(int((T - 1.5) * SR), np.float32))
    r = HERE.relative_to(ROOT)
    (HERE / 'music_cues.csv').write_text(f'# start,end,file,volume_db\n0,{T},{r}/music.wav,-4.5\n'); (HERE / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{r}/sfx.wav,-8\n')
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(HERE / 'silence.wav'), '--music-cues', str(HERE / 'music_cues.csv'), '--sfx', str(HERE / 'sfx.csv'), '--tp', '-4', '--out', str(HERE / 'mix.wav')], check=True, cwd=ROOT)
