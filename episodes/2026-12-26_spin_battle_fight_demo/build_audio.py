"""Smooth-fight demo: music + SFX only (self-made with ohm_synth.py), no narration. Beat times come from the choreography."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
D = Path(__file__).resolve().parent; ROOT = D.parents[1]; R = D / 'renders'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts')); import ohm_synth as S  # noqa: E402
js = (ROOT / 'engine/shots/demo_smooth_fight_data.js').as_posix()
C = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import * as m from '{js}';const r=m.W.real;console.log(JSON.stringify({{T:m.W.duration,H:m.HITS.map(h=>[r(h[0]),h[3],h[4]]),slow:r(7.1),fin:r(7.52),b:[0.3,1.12,1.26,1.98,2.3,2.62,3.28,3.62,4.2,4.8,5.55,6.7,7.3,7.6].map(r),orb:r(5.02)}}))"]))
T, N = C['T'], int(C['T'] * S.SR); out = np.zeros(N, np.float32); mus = np.zeros(N, np.float32); P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
K, H, Sn = S.kick(), S.hat(), S.snare(); ap = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
def beat(t0, t1):
    dt = 15 / 150
    for i in range(int((t1 - t0) / dt)):
        t, s = t0 + i * dt, i % 16; root, ch = ap[(i // 16) % 4]
        if s % 4 == 0: S.place(mus, K, t, 0.9)
        if s in (4, 12): S.place(mus, Sn, t, 0.55)
        S.place(mus, H, t, 0.22)
        if s % 2 == 0: S.place(mus, S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900, 2.2), t, 0.5)
        if s == 0: S.place(mus, S.brass(ch, 0.35, 2200), t, 0.28)
beat(0, C['slow']); S.place(mus, S.pad([45, 52, 57], C['fin'] - C['slow'], 700), C['slow'], 0.4); beat(C['fin'] + 0.45, T - 1.5)
S.place(mus, S.brass([57, 60, 64, 69], 1.0, 2600), T - 1.45, 0.45); P(S.rumble_rise(C['fin'] - C['slow']), C['slow'], -12)
for t in C['b']: P(S.whoosh(0.22, 500, 2800), t, -13)
P(S.roar(0.7), C['orb'], -14)
for t, s, k in C['H']:
    if k == 'final': P(S.impact(1.8, 1.4), t, -1); P(S.roar(1.0), t, -9); P(S.crunch(2), t, -9)
    elif k == 'boom': P(S.impact(1.5, 1.2), t, -3); P(S.water_blast(0.9), t, -10)
    elif k == 'ground': P(S.impact(1.2, 1.0), t, -4); P(S.thud(), t, -4)
    elif k == 'block': P(S.thud(), t, -9)
    else: P(S.impact(0.5, 0.5 + 0.4 * s), t, -9 + 4 * s); P(S.thud(), t, -8); P(S.snare(0.1), t, -16)
end = int(0.3 * S.SR); mus[-end:] *= np.linspace(1, 0, end); mix = np.tanh((S.norm(mus, 0.8) * 0.4 + S.norm(out, 0.9) * 0.9) * 3.0)          # dense, loud, no overs
S.write(R / 'raw.wav', S.norm(S.lowpass(mix, 14000), 0.68))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', R / 'raw.wav', '-af', 'aresample=48000', '-ar', '48000', R / 'mix.wav'], check=True)
