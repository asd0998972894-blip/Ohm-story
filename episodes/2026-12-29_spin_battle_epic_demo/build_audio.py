"""Epic-fight demo: music + SFX only (self-made with ohm_synth.py), no narration. Beat times come from the choreography."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
D = Path(__file__).resolve().parent; ROOT = D.parents[1]; R = D / 'renders'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts')); import ohm_synth as S  # noqa: E402
js = (ROOT / 'engine/shots/demo_epic_fight_data.js').as_posix()
C = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import * as m from '{js}';const r=m.W.real;console.log(JSON.stringify({{T:m.W.duration,H:m.HITS.map(h=>[r(h[0]),h[3],h[4]]),S:m.SND.map(s=>[r(s[0]),s[1]]),cast:r(3.45),ohm:r(4.9),drop:r(5.72),smash:r(7.05),fire:r(9.05),fin:r(10.3),end:r(11.6)}}))"]))
T, N = C['T'], int(C['T'] * S.SR) + S.SR; out = np.zeros(N, np.float32); mus = np.zeros(N, np.float32)
P = lambda x, t, db: S.place(out, S.norm(np.asarray(x, np.float32), .9), t, 10 ** (db / 20))
add = lambda *xs: sum(np.pad(x, (0, max(map(len, xs)) - len(x))) for x in xs)
def low(f0, f1, d):   # the sub-bass drop under everything huge
    x = S.sine(S.glide(f0, f1, d), d); return x * S.env_exp(len(x), d * .4)
def beast(d):         # a giant's voice: slow growl, roar, sub
    x = add(S.growl(d), S.roar(d) * .8, S.lowpass(S.growl(d), 300) * 1.4); return x * np.minimum(1, np.arange(len(x)) / (.08 * S.SR))
SFX = {'whoosh': (S.whoosh(.24, 500, 3000), -12), 'dark': (add(S.pad([33, 34, 40], 1.2, 700), S.zap(1.0) * .5), -7), 'sky': (S.rumble_rise(1.4), -7), 'charge': (S.rumble_rise(.95), -6), 'magic': (S.magic_sweep(.8), -11),
       'erupt': (add(S.impact(1.8, 1.4), S.roar(1.4)), -2), 'roar': (beast(1.3), -5), 'flyby': (S.whoosh(.7, 150, 1400), -7), 'bigroar': (beast(1.0), -2), 'breath': (add(S.roar(1.7), S.whoosh(1.7, 200, 900) * .6), -3), 'growl': (S.growl(1.3), -10)}
for t, k in C['S']: P(SFX[k][0], t, SFX[k][1])
for t, s, k in C['H']:
    if k == 'final': P(S.impact(2.4, 1.6), t, 0); P(low(110, 24, 2.0), t, 0); P(S.roar(1.8), t, -6); P(S.crunch(3), t, -9)
    elif k == 'meteor': P(S.impact(2.2, 1.5), t, -1); P(low(120, 28, 1.6), t, -2); P(S.crunch(4), t, -7); P(S.shimmer(1.0, 2600, 50), t, -14)
    elif k == 'erupt': P(low(100, 30, 1.2), t, -4)
    elif k == 'ground': P(S.impact(1.0, 1.0), t, -7 + 2 * s); P(S.thud(), t, -7)
    elif k == 'hit': P(S.impact(.6, .6 + .5 * s), t, -7 + 3 * s); P(S.thud(), t, -7); P(S.snare(.1), t, -15)
    elif k == 'cast': P(S.zap(.6), t, -11)
# music: 150 bpm drive, held breath for each cast, choir-like brass once the dragon is out
K, H, Sn, dt = S.kick(), S.hat(), S.snare(), 15 / 150; ap = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
def beat(t0, t1, big=False):
    for i in range(int((t1 - t0) / dt)):
        t, s = t0 + i * dt, i % 16; r, ch = ap[(i // 16) % 4]
        if s % 4 == 0: S.place(mus, K, t, .9)
        if s in (4, 12): S.place(mus, Sn, t, .55)
        if s % 2 == 0 or big: S.place(mus, H, t, .2)
        if s % 2 == 0: S.place(mus, S.bass(r + (12 if s % 8 == 6 else 0), .18, 900, 2.2), t, .5)
        if s == 0 or (big and s in (6, 10)): S.place(mus, S.brass(ch + ([ch[0] + 12] if big else []), .4, 2400), t, .32)
beat(0, C['cast']); S.place(mus, S.pad([33, 45, 52, 58], C['ohm'] - C['cast'] + .1, 900), C['cast'], .5)
for i in range(6): S.place(mus, S.tom(110 - 8 * i, .3), C['ohm'] - .75 + i * .12, .5)
beat(C['drop'], C['smash'], True); beat(C['smash'] + .35, C['fin'] - .12, True)
S.place(mus, S.pad([45, 52, 57, 60], T - C['end'] + .3, 1200), C['end'] - .4, .4); S.place(mus, S.brass([45, 57, 60, 64, 69], 1.6, 2600), C['end'], .5)
duck = np.ones(N, np.float32)      # the big hits push the music down for a moment
for t, s, k in C['H']:
    if s >= 1.5: a = int(t * S.SR); m = min(N - a, int(.9 * S.SR)); duck[a:a + m] = np.minimum(duck[a:a + m], .25 + .75 * np.linspace(0, 1, m))
n = int(T * S.SR); mix = np.tanh((S.norm(mus, .8) * duck * .36 + S.norm(out, .9) * .95) * 2.2)[:n]; e = int(.35 * S.SR); mix[-e:] *= np.linspace(1, 0, e)
S.write(R / 'raw.wav', S.norm(S.lowpass(mix, 14000), .7))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', R / 'raw.wav', '-af', 'highpass=f=28,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000', '-ar', '48000', R / 'mix.wav'], check=True); print('audio', round(T, 2))
