"""SS1 R1M3: narration track, music and SFX (all self-made with ohm_synth.py), then the OHM mix.

    python3 episodes/2026-12-29_spin_battle_viewers8/R1M3/audio/build_audio.py

All times come from engine/episodes/spin_battle_ss1_r1m3 (vo_cues.js, fight_data.js); the wheel beats below mirror wheel.js.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
AUD = Path(__file__).resolve().parent; ROOT = AUD.parents[3]
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts')); import ohm_synth as S  # noqa: E402
SR = S.SR; ENG = (ROOT / 'engine').as_posix()
D = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"""
import {{CUES, LEN}} from '{ENG}/episodes/spin_battle_ss1_r1m3/vo_cues.js'; import * as F from '{ENG}/episodes/spin_battle_ss1_r1m3/fight_data.js'; import {{MEGA}} from '{ENG}/lib/skills/mega_data.js';
const segs = F.SEGS.map((s) => {{ const r = (f) => s.t0 + s.real(f), o = {{ id: s.key || s.id || s.mega, mega: !!s.mega, t0: s.t0, t1: s.t1 }};
  if (s.mega) Object.assign(o, {{ snd: (s.skill.snd || []).map(([a, k]) => [r(a), k]), hits: (s.skill.hits || []).map((h) => [r(h[0]), h[3], h[4] || 'hit']), rise: r(-0.75), rush: r(s.W.H - 0.32), hit: r(s.W.H), live: MEGA[s.mega].g.map((g) => g[0]) }});
  else Object.assign(o, {{ hits: (s.hits || []).map((h) => [r(h[0]), h[3], h[4]]), cuts: (s.cuts || []).map((c) => r(c[0])), orbs: (s.orbs || []).map((c) => [r(c[0]), r(c[1]), c[3]]), arrows: (s.arrows || []).map((c) => [r(c[0]), r(c[1]), c[2] || 0]), heals: (s.heals || []).map((c) => r(c[0])), pets: (s.pets || []).map((c) => [r(c[0]), c[1], c[2] || '']), beam: s.beam ? s.beam.map(r) : null }}); return o; }});
console.log(JSON.stringify({{ CUES, LEN, segs, ev: F.EVENTS, KO: F.KO, fight: F.DURATION, throwAt: F.at('stand', 1.75), bounce: F.at('bash', 1.42) }}));"""]))
L = D['LEN']; W0 = L['open']; F0 = W0 + L['wheel']; E0 = F0 + D['fight']; TOTAL = E0 + L['end']; N = int(TOTAL * SR) + SR
ROUND = [2.3, 9.1, 17.8, 23.55, 30.45]; SP = [5.12, 12.38, 20.59, 26.36, 37.05]; SB = [8.06, 14.01, 22.52, 28.52, 40.1]; REL, PSPIN, PITY, DOUSE = .6, 34.65, 35.35, 16.02
blank = lambda: np.zeros(N, np.float32)
hp, lp = S.highpass, S.lowpass


def prep_vo():
    (AUD / 'vo_proc').mkdir(exist_ok=True)
    af = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,atempo=1.12'
    for mp3 in sorted((AUD / 'vo').glob('*.mp3')):
        wav = AUD / 'vo_proc' / (mp3.stem + '.wav')
        if not wav.exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af', af, '-ar', str(SR), '-ac', '1', wav], check=True)


def narration():
    out = blank()
    for shot, off in (('open', 0), ('wheel', W0), ('fight', F0), ('end', E0)):
        for c in D['CUES'][shot]: S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), off + c['t'])
    return out


def grid(t0, t1, bpm, fn):
    dt = 15 / bpm; i = 0
    while t0 + i * dt < t1 - 1e-6: fn(i, t0 + i * dt); i += 1


def music():
    out = blank(); P = lambda x, t, g=1.0: S.place(out, x, t, g)
    K, H, C, Ho, Sn, KF = S.kick(), S.hat(), S.clap(), S.hat(open_=True), S.snare(), S.kick(.35, 160, 45)
    # opening: marching drums and low brass into the names, a held breath at "lose and you are out", then the roll
    ch = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    def march(i, t):
        s = i % 16; r, c = ch[(i // 16) % 4]
        if s % 4 == 0: P(K, t, .8); P(S.bass(r, .25, 700), t, .45)
        if s in (4, 12): P(Sn, t, .4)
        if s in (6, 7, 14, 15): P(S.tom(100, .2), t, .3)
        if s == 0: P(S.brass(c, .9, 2000), t, .3)
        if s % 2: P(H, t, .2)
    grid(0, 7.95, 120, march); P(S.brass([57, 60, 64, 69], .9, 2600), 2.58, .4); P(S.brass([57, 62, 65, 69], .9, 2600), 3.95, .4)
    P(S.pad([45, 52, 57, 60], 1.5, 800), 7.95, .65); [P(K, 8.1 + j * .62 + d, g) for j in range(2) for d, g in ((0, .7), (.17, .4))]
    grid(9.38, W0 - .5, 120, march); [P(S.snare(.12), W0 - .62 + j * .07, .15 + .05 * j) for j in range(9)]
    # wheels: game show, 120 BPM, C G Am F; drops out for the water-against-lava joke, tension for the last wheel
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    gaps = [(14.95, ROUND[2])]
    def show(i, t):
        if any(a <= t - W0 < b for a, b in gaps): return
        s = i % 16; r, c = prog[(i // 16) % 4]
        if s % 4 == 0: P(K, t, .8)
        if s % 4 == 2: P(H, t, .35)
        if s in (4, 12): P(C, t, .45)
        if s == 14 and i // 16 % 2: P(Ho, t, .2)
        if s % 2 == 0: P(S.bass(r + (12 if s in (6, 14) else 0), .22), t, .42)
        P(S.pluck(c[(s * 7 // 4) % 3] + 12, .18, 2600), t, .11 if s % 2 else .16)
    grid(W0, W0 + PSPIN - .15, 120, show); P(S.pad([57, 64, 69], 1.8, 1100), W0 + 14.95, .5); P(S.brass([60, 64, 67, 72], .8, 2600), W0 + SB[3], .4)
    a, b = W0 + PSPIN, W0 + SB[4]; P(S.pad([57, 60, 64], b - a, 1100), a, .5)
    def pulse(i, t):
        s = i % 16; k = (t - a) / (b - a)
        if s % 4 == 0: P(K, t, .5 + .35 * k); P(S.bass(45, .2, 400 + 500 * k), t, .4)
        if s % 2 and k > .4: P(H, t, .3 * k)
        if s % 2 == 0: P(S.pluck([57, 60, 64, 69][i // 2 % 4] + 12, .18, 1600 + 1200 * k), t, .12)
        if k > .7: P(S.snare(.1), t, .3 * k)
    grid(a, b - .25, 120, pulse); P(S.brass([57, 60, 64, 69], .7, 2400), W0 + SP[4], .35); P(S.brass([60, 64, 67, 72], 1.0, 2800), b, .5); P(S.pad([48, 60, 64, 67], 1.6, 1800), b, .5)
    grid(b + .9, F0, 150, lambda i, t: (P(S.tom(130 - 4 * i, .2), t, .3 + .02 * i), P(K, t, .8) if i % 4 == 0 else None))
    # fight: 150 BPM, Am F G E; harder from the ultimate on, one step higher after the blocked blast; heartbeats while พอร์ชโตโต้ is down to 1
    def drive(t0, t1, hard, key=0):
        def step(i, t):
            s = i % 16; r, c = ch[(i // 16) % 4]
            if s % 4 == 0 or (hard and s == 10): P(KF, t, .85)
            if s in (4, 12): P(Sn, t, .55)
            if s % 2 or hard: P(H, t, .25 if s % 2 else .15)
            if s % 2 == 0: P(S.bass(r + key + (12 if s % 8 == 6 else 0), .18, 900 if hard else 700, 2.2), t, .5)
            if s == 0 or (hard and s == 10): P(S.brass([m + key for m in c], .35, 2200), t, .28)
            if hard and s in (14, 15): P(S.tom(90 + 15 * (s - 14), .2), t, .35)
        grid(F0 + t0, F0 + t1, 150, step)
    q = lambda i: next(s for s in D['segs'] if s['id'] == i)['t0']
    def quiet(t0, t1, notes, cut_=600):
        P(S.pad(notes, t1 - t0 + .3, cut_), F0 + t0, .6); [P(K, F0 + t0 + .1 + j * .6 + d, g) for j in range(int((t1 - t0) / .6)) for d, g in ((0, .8), (.18, .5))]
    drive(.1, q('nova1') - .05, False); drive(q('nova1'), q('nova0') - .05, True); drive(q('nova0'), q('bash') - .05, True, 2)
    quiet(q('bash'), D['bounce'], [45, 52, 57]); quiet(D['bounce'] + .5, q('โล่') - .05, [45, 52, 60], 500); drive(q('โล่'), q('stand') - .05, True, 2)
    quiet(q('stand'), D['throwAt'], [47, 54, 59, 62], 700); drive(D['throwAt'], D['KO'] - 1.0, True, 2)
    ko = F0 + D['KO']; P(S.whoosh(1.0, 150, 5000, 3), ko - 1.0, .4); P(S.pad([45, 52, 57], E0 - ko - .5, 700), ko + .3, .5)
    # ending: fanfare groove for the winner, then warm C Am F G
    ec = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    def warm(i, t):
        s = i % 16; c = ec[(i // 16) % 4]
        if s == 0: P(S.pad(c, 2.6, 1600), t, .6); P(S.bass(c[0] - 12, .5, 500), t, .4)
        if s % 2 == 0: P(S.pluck(c[(s // 2) % 3] + 12, .3, 2200), t, .22)
        if s in (0, 8): P(K, t, .5)
        if s in (4, 12): P(C, t, .25)
        if s % 4 == 2: P(H, t, .2)
    grid(E0 + .05, TOTAL - .7, 100, warm); P(S.brass([60, 64, 67, 72], 1.2, 2400), E0 + .05, .4); P(S.pad([48, 60, 64, 67, 72], 1.2, 1800), TOTAL - 1.1, .7)
    out = S.norm(out, .8); e = int(.5 * SR); n = int(TOTAL * SR); out[n - e:n] *= np.linspace(1, 0, e); out[n:] = 0
    return out


def seq(f, ts, d=.6):
    x = np.zeros(int(d * SR) + SR // 2, np.float32)
    for t in ts: S.place(x, f(), t, 1)
    return x
def add(*xs): n = max(map(len, xs)); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def low(f0, f1, d): x = S.sine(S.glide(f0, f1, d), d); return x * S.env_exp(len(x), d * .4)
def bark():
    d = .15; x = np.tanh(S.sine(S.glide(560, 240, d), d) * 4) + S.noise(d) * .5; n = int(d * SR); return lp(x[:n], 2600) * S.env_exp(n, .06)
SND = {  # skill sounds: name -> (sound, dB); same recipes as the mega skill catalogue
    'boom': (lambda: S.impact(1.3, 1.1), -4), 'bubble': (lambda: seq(lambda: S.pop(300, 700), [0, .09, .2, .31]), -10), 'charge': (lambda: S.rumble_rise(.6), -13), 'clang': (lambda: S.bell(900, .5) * .7 + S.bell(1370, .5) * .5, -13),
    'ice': (lambda: add(S.shimmer(.8, 2600, 30, 4) * .6, S.crunch(2) * .6), -9), 'freeze': (lambda: add(S.crunch(5), S.shimmer(1.2, 2200, 40, 5) * .6, S.thud(.4) * .4), -8), 'bark': (lambda: seq(bark, [0, .2]), -9), 'bite': (lambda: add(S.crunch(1), hp(S.whoosh(.1, 2000, 6000), 900) * .5), -8),
    'crack': (lambda: S.crunch(2), -9), 'dark': (lambda: S.pad([33, 34, 40], 1.0, 600), -9), 'fire': (lambda: S.roar(.8), -10), 'flap': (lambda: seq(lambda: S.whoosh(.16, 200, 700), [0, .22, .44]), -10), 'heartbeat': (lambda: seq(lambda: S.thud(.3), [0, .22]), -7),
    'hiss': (lambda: S.hiss(.7), -15), 'hit': (lambda: S.thud(.3), -7), 'holy': (lambda: S.pad([69, 73, 76, 81], .9, 4000), -11), 'magic': (lambda: S.magic_sweep(.7), -12), 'meow': (lambda: S.sine(np.concatenate([S.glide(520, 900, .14), S.glide(900, 480, .26)]), .4) * np.hanning(int(.4 * SR)), -11),
    'poof': (lambda: lp(S.noise(.3), 1800) * S.env_exp(int(.3 * SR), .09), -8), 'pop': (lambda: S.pop(), -9), 'roar': (lambda: S.growl(.8), -9), 'rocket': (lambda: S.whoosh(.6, 300, 2500), -9), 'rumble': (lambda: lp(S.noise(.9), 160) * np.hanning(int(.9 * SR)) * 4, -7), 'screech': (lambda: S.screech(.45), -17),
    'shatter': (lambda: add(S.shimmer(.7, 2600, 60), hp(S.noise(.2), 3000) * S.env_exp(int(.2 * SR), .05)), -8), 'slash': (lambda: hp(S.whoosh(.16, 1500, 7000), 900), -9), 'spit': (lambda: S.splat(), -9), 'stab': (lambda: hp(S.whoosh(.1, 2000, 6000), 900), -9), 'stomp': (lambda: S.thud(), -5),
    'thud': (lambda: S.thud(), -6), 'thunder': (lambda: add(S.zap(.7) * .5, S.impact(1.4, 1.2) * .8), -5), 'whoosh': (lambda: S.whoosh(.24, 500, 3000), -10), 'zap': (lambda: S.zap(.4), -12), 'bow': (lambda: add(S.pluck(48, .25, 3000) * .6, S.whoosh(.2, 900, 5000)), -8), 'water': (lambda: S.water_blast(.6), -11), 'wave': (lambda: S.water_blast(1.2), -7), 'splash': (lambda: S.water_blast(.9), -8), 'rattle': (lambda: S.crunch(3), -11), 'neigh': (lambda: S.howl(.5) * (1 + .5 * np.sin(np.arange(len(S.howl(.5))) / SR * 2 * np.pi * 16)), -13), 'lava': (lambda: add(S.roar(.7), seq(lambda: S.pop(200, 90, .12), [0, .1, .24, .33]) * .6), -9),
    'gong': (lambda: S.gong(1.8), -8), 'bell': (lambda: S.gong(1.8), -8)}


def sfx():
    out = blank(); cache = {}
    def P(x, t, db): S.place(out, S.norm(np.asarray(x, np.float32), .9), t, 10 ** (db / 20))
    def Q(k, t, off=0): cache.setdefault(k, SND[k][0]()); P(cache[k], t, SND[k][1] + off)
    # opening
    P(S.whoosh(.9, 200, 2500), 0, -11); P(S.impact(1.0, .6), .05, -10); [P(S.pop(500 + 90 * i, 1000 + 90 * i), .15 + .2 * i, -11) for i in range(4)]; P(S.ding(), 1.5, -13); P(S.whoosh(.35, 300, 3000), 2.2, -9)
    for t in (2.58, 3.95): P(S.impact(1.1, .9), t, -6); Q('thunder', t, -7)
    P(S.whoosh(.35, 300, 2500), 4.57, -11); [P(S.impact(.8, .5), 5.17 + d, -9) for d in (0, .45)]; P(S.shimmer(1.0), 5.25, -13); P(S.pop(), 7.18, -11); P(S.impact(.9, .8), 8.2, -8); P(S.whoosh(.35, 300, 3000), 9.2, -9); P(S.impact(1.2, 1.0), 9.54, -6)
    P(S.whoosh(.4, 400, 3500), W0 - .3, -8)
    # wheels
    w = lambda x, t, db: P(x, W0 + t, db)
    for k in range(5):
        T, rb = ROUND[k], PSPIN if k == 4 else ROUND[k] + REL; w(S.pop(500, 1000), T, -13); w(S.whoosh(.3, 600, 3000, 2), rb - .15, -15)
        S.place(out, S.ticks(rb, SP[k], SP[k] + 1), W0, 10 ** (-15 / 20)); S.place(out, S.ticks(rb, SB[k], SB[k] + 1) * .8, W0, 10 ** (-15 / 20))
        w(S.ding(), SP[k], -13); w(S.ding(), SB[k], -13); w(S.transform(k in (0, 2)), SP[k] + .02, -10); w(S.transform(k == 4), SB[k] + .02, -9 if k == 4 else -11)
    for t in (SP[0], SB[0]): w(S.crunch(3), t + .05, -9); w(S.thud(), t + .1, -8)
    Q('water', W0 + SP[1]); w(S.shimmer(.6), SP[1] + .1, -15); Q('lava', W0 + SB[1]); Q('splash', W0 + DOUSE, -2); w(S.hiss(1.0), DOUSE + .1, -13); w(S.boing(), DOUSE + .2, -13)
    Q('bow', W0 + SP[2] + .05); Q('clang', W0 + SB[2] + .03, 1); w(S.thud(), SB[2] + .03, -9); Q('rattle', W0 + SP[3] + .1); Q('hiss', W0 + SP[3] + .3)
    w(S.impact(1.2, .9), SB[3], -7); w(S.shimmer(1.6), SB[3], -9); Q('holy', W0 + SB[3], -1); Q('neigh', W0 + SB[3] + .25)
    w(S.whoosh(.3, 600, 3000, 2), PSPIN - .15, -12); w(S.impact(.9, .5), PITY, -8); w(S.shimmer(.9), PITY + .05, -12)
    for t in (SP[4], SB[4]): w(S.magic_sweep(.8), t - .15, -11); w(S.impact(1.4, 1.0), t, -7); w(S.shimmer(1.2), t + .2, -13)
    w(S.gong(), SB[4], -11)
    # fight
    f = lambda x, t, db: P(x, F0 + t, db); f(S.impact(1.4, 1.0), .12, -6); f(S.gong(), .12, -11)
    big, th, sm = S.impact(1.4, 1.2), S.thud(), S.impact(.5, .7)
    beast = add(S.growl(1.0), S.roar(1.0) * .8, lp(S.growl(1.0), 300) * 1.4) * np.minimum(1, np.arange(SR) / (.08 * SR))
    G = dict(cast=S.rumble_rise(.7), sweep=S.magic_sweep(.7), rise=add(S.impact(1.1, 1.1), S.whoosh(.7, 150, 1400) * .6), rush=S.whoosh(.34, 250, 3200), blast=add(S.impact(2.0, 1.5), S.roar(1.2) * .5), sub=low(115, 26, 1.5), debris=S.crunch(3))
    for s in D['segs']:
        for t, k, kind in s['hits']:
            if kind == 'ground': f(th, t, -8 + 3 * min(k, 1.5))
            elif k >= 1.3: f(big, t, -7 + 2 * min(k, 2)); f(th, t, -6)
            else: f(sm, t, -11 + 5 * k); f(th, t, -11 + 4 * k)
            if kind == 'clash': Q('clang', F0 + t, 2)
            if kind == 'water': Q('splash', F0 + t, 1)
            if kind == 'lava': Q('lava', F0 + t, 1)
            if kind == 'arrow': Q('stab', F0 + t, 1)
            if kind == 'force': Q('zap', F0 + t, 1)
            if kind == 'block': Q('clang', F0 + t, 5); f(S.gong(1.2), t, -10)
        if s['mega']:
            for t, k in s['snd']: Q(k, F0 + t)
            f(G['cast'], s['t0'], -9); f(G['sweep'], s['t0'] + .1, -14); f(G['rise'], s['rise'], -7); f(G['rush'], s['rush'], -8); f(G['blast'], s['hit'], -2); f(G['sub'], s['hit'], -3); f(G['debris'], s['hit'] + .1, -10)
            if {'beast', 'skull', 'avatar'} & set(s['live']): f(beast, s['rise'] + .1, -8)
        else:
            for t in s['cuts']: Q('slash', F0 + t); f(S.whoosh(.3, 250, 1800), t - .06, -12)
            for a, b, kind in s['orbs']: Q({'water': 'water', 'lava': 'fire', 'force': 'zap'}[kind], F0 + a - .05, -3); f(S.whoosh(max(.2, b - a), 400, 1800, 2), a, -12)
            for a, b, blocked in s['arrows']:
                Q('bow', F0 + a - .02, 1)
                if blocked: Q('clang', F0 + b, 5); f(S.gong(1.0), b, -11); Q('shatter', F0 + b)
            for t in s['heals']: Q('holy', F0 + t - .2, -1); Q('neigh', F0 + t - .3, -2); f(S.shimmer(1.3), t, -11)
            for t, who, m in s['pets']: Q('rattle', F0 + t - .4); f(S.whoosh(.2, 900, 3500), t - .1, -11); Q('stab', F0 + t); Q('hiss', F0 + t + .05)
            if s['beam']:
                a, m, g_, h_, z = s['beam']; Q('charge', F0 + a - .45); f(add(S.roar(h_ - a) * .7, S.zap(h_ - a) * .35), a, -9); Q('zap', F0 + m); f(S.shimmer(h_ - g_ + .2), g_, -11); f(S.whoosh(.5, 300, 5000), h_ - .5, -9); Q('splash', F0 + h_, 2); f(S.hiss(z - a), m, -14)
    for e in D['ev']:
        if e['kind'] == 'burn': f(S.pop(420, 160, .14), e['t'], -12); f(S.roar(.35), e['t'], -16)
        if e['crit']: f(S.bell(1760, .6), e['t'] + .03, -13)
        if e['kind'] == 'heal': f(S.transform(True), e['t'], -10)
        if e.get('stood'): f(S.shimmer(1.2), e['t'] + .3, -12); f(S.brass([57, 64, 69], .8, 2400), e['t'] + .35, -12)
    ko = D['KO']; f(S.impact(1.8, 1.3), ko, -2); f(low(110, 25, 1.6), ko, -3); f(S.impact(1.2, .9), ko + .72, -8); f(S.gong(), ko + .75, -10)
    # ending
    e = lambda x, t, db: P(x, E0 + t, db); e(S.fanfare(), .15, -8); e(S.shimmer(1.6), 1.35, -13); e(S.pop(), 1.36, -11); e(S.whoosh(.4, 300, 2000), 1.1, -14)
    e(S.thud(.3), 5.15, -5); e(S.clap(), 5.15, -10); e(S.shimmer(.8), 5.2, -14); e(S.whoosh(.35, 300, 2500), 6.15, -11); e(S.ding(), 6.6, -14); e(S.pop(), 7.6, -11); e(S.ding(), 7.65, -11); e(S.whoosh(.35, 300, 2500), 9.35, -11)
    S.place(out, S.ticks(0, 3.7, 4.0, 9, 8), E0 + 9.5, 10 ** (-21 / 20)); e(S.whoosh(.35, 300, 2500), 13.2, -11); e(S.pop(600, 1200), 14.25, -8); e(S.pop(700, 1400), 14.85, -8); e(S.ding(), 15.4, -14)
    e(S.whoosh(.7, 200, 2200), 16.35, -9); e(S.thud(), 17.0, -9); e(S.shimmer(.9), 17.9, -11); e(S.pop(), 18.7, -12); e(S.pop(), 20.8, -12)
    # the narrator always wins: effects step back about 10 dB while a line is spoken (fast down, slow up)
    v = narration(); h = SR // 100; e = np.array([np.sqrt(np.mean(v[i:i + h] ** 2)) for i in range(0, N - h, h)]); on = (e > .012).astype(float); g = np.zeros(len(on)); x = 0.0
    for i in range(len(on)): j = on[i:i + 5].max(); x += (j - x) * (.45 if j > x else .07); g[i] = x
    duck = 10 ** (-10 * np.interp(np.arange(N), np.arange(len(g)) * h, g) / 20)
    return S.norm((np.tanh(out * 1.2) * duck).astype(np.float32), .9)


if __name__ == '__main__':
    prep_vo(); n = int(TOTAL * SR)
    for name, x in (('narration', narration()), ('music', music()), ('sfx_bed', sfx())): S.write(AUD / f'{name}.wav', x[:n])
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{AUD / "music.wav"},-14.5\n'); (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-5\n')
    subprocess.run([sys.executable, ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py', '--narration', AUD / 'narration.wav', '--music-cues', AUD / 'music_cues.csv', '--sfx', AUD / 'sfx.csv', '--tp', '-3', '--out', AUD / 'mix.wav'], check=True)
    # AAC adds overshoot on the loud blasts: limit once more, oversampled, with room to spare
    raw = AUD / 'mix_raw.wav'; (AUD / 'mix.wav').replace(raw)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'highpass=f=28,lowpass=f=14000,volume=1.6dB,aresample=192000,alimiter=limit=0.56:attack=2:release=60:level=false,aresample=48000', '-ar', '48000', AUD / 'mix.wav'], check=True)
    print('total', round(TOTAL, 2))
