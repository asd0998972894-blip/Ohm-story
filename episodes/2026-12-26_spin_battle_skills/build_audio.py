"""Skill catalogue: music + SFX only (self-made with ohm_synth.py), no narration. Times come from hits/snd of every skill."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
D = Path(__file__).resolve().parent; ROOT = D.parents[1]; R = D / 'renders'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts')); import ohm_synth as S  # noqa: E402
L = (ROOT / 'engine/lib').as_posix()
C = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"""
import {{SKILLS}} from '{L}/skills/defs.js'; import {{timeWarp}} from '{L}/brawl.js';
const W=(s)=>timeWarp({{stops:[...(s.hits||[]).filter(h=>h[3]>=0.9&&h[0]<s.d).map(h=>[h[0],h[3]>=1.5?0.12:0.06]).filter((h,i,L)=>!i||h[0]-L[i-1][0]>0.12)],slow:s.slow||[],end:s.d}});
const o=[],h=[],n=[]; let F=0; const sec=[];
for(const w of ['race','power','weapon','pet','ult','combo']){{ let t=0; sec.push([w,F/30]);
 for(const [l,s] of Object.entries(SKILLS).filter(([k,s])=>s.wheel===w)){{ const q=W(s),b=F/30+t; n.push([b,w]); for(const [a,k] of s.snd||[]) o.push([b+q.real(a),k]); for(const x of s.hits||[]) h.push([b+q.real(x[0]),x[3],x[4]||'hit']); t+=q.duration+0.12; }}
 F+=Math.round(t*30); }}
console.log(JSON.stringify({{T:F/30,o,h,n,sec}}));"""]))
T, N = C['T'], int(C['T'] * S.SR) + S.SR; out = np.zeros(N, np.float32); mus = np.zeros(N, np.float32)
hp, lp = S.highpass, S.lowpass
def seq(f, ts, d=0.6):
    x = np.zeros(int(d * S.SR) + S.SR // 2, np.float32)
    for t in ts: S.place(x, f(), t, 1)
    return x
def add(*xs):
    n = max(map(len, xs)); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def trem(x, f): return x * (0.6 + 0.4 * np.sin(2 * np.pi * f * np.arange(len(x)) / S.SR))
SFX = {  # name: (sound, dB)
    'bark': (lambda: S.bark(2), -9), 'beam': (lambda: add(S.water_blast(0.9) * .5, S.zap(0.9) * .5), -8), 'bell': (lambda: S.gong(1.8), -8), 'gong': (lambda: S.gong(1.8), -8),
    'bite': (lambda: S.crunch(1), -8), 'boom': (lambda: S.impact(1.3, 1.1), -4), 'bow': (lambda: S.whoosh(.2, 900, 5000), -9), 'bubble': (lambda: seq(lambda: S.pop(300, 700), [0, .09, .2, .31]), -10),
    'chain': (lambda: seq(lambda: S.bell(2600, .12) * .6, [0, .05, .1, .15, .2]), -14), 'charge': (lambda: S.rumble_rise(.6), -13), 'clang': (lambda: S.bell(900, .5) * .7 + S.bell(1370, .5) * .5, -13),
    'crack': (lambda: S.crunch(2), -9), 'dark': (lambda: S.pad([33, 34, 40], 1.0, 600), -9), 'drain': (lambda: S.whoosh(.8, 2500, 300), -11), 'fire': (lambda: S.roar(.8), -10), 'flap': (lambda: seq(lambda: S.whoosh(.16, 200, 700), [0, .22, .44]), -10),
    'flutter': (lambda: seq(lambda: S.whoosh(.07, 700, 1600), [0, .08, .16, .24, .32]), -12), 'freeze': (lambda: S.shimmer(.6, 3000, 30), -11), 'fuse': (lambda: S.hiss(.5), -15), 'gravity': (lambda: S.rumble_rise(.9), -12),
    'heartbeat': (lambda: seq(lambda: S.thud(.3), [0, .22]), -7), 'hiss': (lambda: S.hiss(.7), -15), 'hit': (lambda: S.thud(.3), -7), 'holy': (lambda: S.pad([69, 73, 76, 81], .9, 4000), -11), 'howl': (lambda: S.howl(.9), -13),
    'ice': (lambda: S.shimmer(.5, 4000, 26), -12), 'laser': (lambda: S.zap(.5), -12), 'magic': (lambda: S.magic_sweep(.7), -12), 'meow': (lambda: S.sine(np.concatenate([S.glide(520, 900, .14), S.glide(900, 480, .26)]), .4) * np.hanning(int(.4 * S.SR)), -13),
    'neigh': (lambda: trem(S.howl(.5), 16), -13), 'pew': (lambda: S.sine(S.glide(2200, 300, .16), .16) * S.env_exp(int(.16 * S.SR), .07), -12), 'poof': (lambda: lp(S.noise(.3), 1800) * S.env_exp(int(.3 * S.SR), .09), -8), 'pop': (lambda: S.pop(), -9),
    'rattle': (lambda: S.crunch(3), -12), 'roar': (lambda: S.growl(.8), -9), 'rocket': (lambda: S.whoosh(.6, 300, 2500), -9), 'rumble': (lambda: lp(S.noise(.9), 160) * np.hanning(int(.9 * S.SR)) * 4, -7), 'screech': (lambda: S.screech(.45), -17),
    'servo': (lambda: S.saw(S.glide(120, 420, .3), .3) * np.hanning(int(.3 * S.SR)), -19), 'shatter': (lambda: add(S.shimmer(.7, 2600, 60), hp(S.noise(.2), 3000) * S.env_exp(int(.2 * S.SR), .05)), -8), 'slash': (lambda: hp(S.whoosh(.16, 1500, 7000), 900), -9),
    'snap': (lambda: S.clap(.15), -7), 'spit': (lambda: S.splat(), -9), 'splash': (lambda: S.water_blast(.9), -8), 'stab': (lambda: hp(S.whoosh(.1, 2000, 6000), 900), -9), 'stomp': (lambda: S.thud(), -5), 'suck': (lambda: S.whoosh(.3, 3000, 200), -8), 'thud': (lambda: S.thud(), -6),
    'thunder': (lambda: add(S.zap(.7) * .5, S.impact(1.4, 1.2) * .8), -5), 'tick': (lambda: S.tick(), -8), 'timestop': (lambda: S.gong(1.4), -8), 'water': (lambda: S.water_blast(.6), -13), 'wave': (lambda: S.water_blast(1.2), -8), 'whoosh': (lambda: S.whoosh(.24, 500, 3000), -10), 'zap': (lambda: S.zap(.4), -12)}
miss = {k for _, k in C['o']} - set(SFX); assert not miss, miss
P = lambda x, t, db: S.place(out, S.norm(x.astype(np.float32), 0.9), t, 10 ** (db / 20)); cache = {}
for t, k in C['o']: cache.setdefault(k, SFX[k][0]()); P(cache[k], t, SFX[k][1])
imp, th, sm = S.impact(1.4, 1.2), S.thud(), S.impact(.5, .7)
for t, s, k in C['h']:
    if k == 'ground': P(th, t, -8 + 3 * min(s, 1.5))
    elif s >= 1.3: P(imp, t, -6 + 2 * min(s, 2)); P(th, t, -6)
    else: P(sm, t, -12 + 5 * s); P(th, t, -12 + 4 * s)
for t, w in C['n']: P(S.pop(600, 1300), t + 0.03, -17)
# music: one 150 bpm drive, a new key and more layers for every wheel; the last two wheels are the heaviest
K, H, Sn, dt = S.kick(), S.hat(), S.snare(), 15 / 150; key = {'race': 0, 'power': 2, 'weapon': -2, 'pet': 5, 'ult': 3, 'combo': -1}
ends = [s[1] for s in C['sec'][1:]] + [T]
for (w, t0), t1 in zip(C['sec'], ends):
    k, big = key[w], w in ('ult', 'combo'); ap = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    bs = {(r, o): S.bass(r + k + o, .18, 900, 2.2) for r, _ in ap for o in (0, 12)}; br = {r: S.brass([m + k for m in ch], .35, 2200) for r, ch in ap}
    for i in range(int((t1 - t0 - (0.5 if w == 'combo' else 0)) / dt)):
        t, s = t0 + i * dt, i % 16; r, ch = ap[(i // 16) % 4]
        if s % 4 == 0: S.place(mus, K, t, .9)
        if s in (4, 12): S.place(mus, Sn, t, .5)
        if s % 2 == 0 or big: S.place(mus, H, t, .2)
        if s % 2 == 0: S.place(mus, bs[r, 12 if s % 8 == 6 else 0], t, .5)
        if s == 0 or (big and s == 10): S.place(mus, br[r], t, .28)
        if s in (0, 3, 6, 10, 13) and not big: S.place(mus, S.pluck(ch[(i // 3) % 3] + k + 12, .25), t, .16)
mix = np.tanh((S.norm(mus, .8) * .34 + S.norm(out, .9) * .95) * 2.6)[:int(T * S.SR)]; e = int(.4 * S.SR); mix[-e:] *= np.linspace(1, 0, e)
S.write(R / 'raw.wav', S.norm(lp(mix, 14000), .68))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', R / 'raw.wav', '-af', 'highpass=f=30,lowpass=f=13000,volume=7dB,aresample=192000,alimiter=limit=0.64:attack=2:release=60:level=false,aresample=48000', '-ar', '48000', R / 'mix.wav'], check=True)
print('seconds', round(T, 2), 'skills', len(C['n']), 'sfx', len(C['o']), 'hits', len(C['h']))
