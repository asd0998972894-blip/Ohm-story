"""SS1 R3M1: narration track, music and SFX (all self-made with ohm_synth.py), then the OHM mix.

    python3 episodes/2026-12-29_spin_battle_viewers8/R3M1/audio/build_audio.py

All times come from engine/episodes/spin_battle_ss1_r3m1 (vo_cues.js, fight_data.js); the wheel beats below mirror wheel.js.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
AUD = Path(__file__).resolve().parent; ROOT = AUD.parents[3]
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts')); import ohm_synth as S  # noqa: E402
SR = S.SR; ENG = (ROOT / 'engine').as_posix()
D = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"""
import {{CUES, LEN}} from '{ENG}/episodes/spin_battle_ss1_r3m1/vo_cues.js'; import * as F from '{ENG}/episodes/spin_battle_ss1_r3m1/fight_data.js'; import {{MEGA}} from '{ENG}/lib/skills/mega_data.js';
const segs = F.SEGS.map((s) => {{ const r = (f) => s.t0 + s.real(f), o = {{ id: s.key || s.id || s.mega, mega: !!s.mega, t0: s.t0, t1: s.t1 }};
  if (s.mega) Object.assign(o, {{ snd: (s.skill.snd || []).map(([a, k]) => [r(a), k]), hits: (s.skill.hits || []).map((h) => [r(h[0]), h[3], h[4] || 'hit']), rise: r(-0.75), rush: r(s.W.H - 0.32), hit: r(s.W.H), live: MEGA[s.mega].g.map((g) => g[0]) }});
  else Object.assign(o, {{ hits: (s.hits || []).map((h) => [r(h[0]), h[3], h[4]]), cuts: (s.cuts || []).map((c) => r(c[0])), orbs: (s.orbs || []).map((c) => [r(c[0]), r(c[1]), c[3], c[5] || '']), arrows: (s.arrows || []).map((c) => c.map(r)), drain: (s.drain || []).map((c) => r(c)), pets: (s.pets || []).map((c) => [r(c[0]), c[1], c[2] || '']), whips: (s.whips || []).map((c) => [r(c[0]), r(c[1]), c[2] || '']), hold: !!s.hold, beam: s.beam ? s.beam.map(r) : null, gone: (s.gone || []).map((c) => [r(c[1]), r(c[2])]), sky: s.sky && s.sky[1] > 0 ? r(s.sky[1]) : null }}); return o; }});
console.log(JSON.stringify({{ CUES, LEN, segs, ev: F.EVENTS, KO: F.KO, fight: F.DURATION }}));"""]))
L = D['LEN']; W0 = L['open']; F0 = W0 + L['wheel']; E0 = F0 + D['fight']; TOTAL = E0 + L['end']; N = int(TOTAL * SR) + SR
ROUND = [2.3, 8.55, 18.05, 23.45, 29.75]; SP = [4.75, 11.17, 20.53, 26.16, 36.0]; SB = [7.66, 13.02, 22.28, 28.85, 39.2]; REL = .6; PSPIN, PITY, BEATS, BEATS2 = 33.4, 34.25, 15.4, 16.45   # the last wheels wait for the guarantee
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
    # opening: marching drums and low brass into the names, a held breath at "the last fight", then the roll
    ch = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    def march(i, t):
        s = i % 16; r, c = ch[(i // 16) % 4]
        if s % 4 == 0: P(K, t, .8); P(S.bass(r, .25, 700), t, .45)
        if s in (4, 12): P(Sn, t, .4)
        if s in (6, 7, 14, 15): P(S.tom(100, .2), t, .3)
        if s == 0: P(S.brass(c, .9, 2000), t, .3)
        if s % 2: P(H, t, .2)
    grid(0, 8.1, 120, march); P(S.brass([57, 60, 64, 69], .9, 2600), 2.8, .4); P(S.brass([57, 62, 65, 69], .9, 2600), 3.69, .4)
    P(S.pad([45, 52, 57, 60], 1.4, 800), 8.1, .65); [P(K, 8.25 + j * .62 + d, g) for j in range(2) for d, g in ((0, .7), (.17, .4))]
    grid(9.35, W0 - .5, 120, march); [P(S.snare(.12), W0 - .62 + j * .07, .15 + .05 * j) for j in range(9)]
    # wheels: game show, 120 BPM, C G Am F; a held breath before the guarantee, then a build-up to the last wheel
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    def show(i, t):
        s = i % 16; r, c = prog[(i // 16) % 4]
        if s % 4 == 0: P(K, t, .8)
        if s % 4 == 2: P(H, t, .35)
        if s in (4, 12): P(C, t, .45)
        if s == 14 and i // 16 % 2: P(Ho, t, .2)
        if s % 2 == 0: P(S.bass(r + (12 if s in (6, 14) else 0), .22), t, .42)
        P(S.pluck(c[(s * 7 // 4) % 3] + 12, .18, 2600), t, .11 if s % 2 else .16)
    grid(W0, W0 + 31.9, 120, show); P(S.pad([45, 52, 57, 60], 2.3, 800), W0 + 31.9, .6); [P(K, W0 + 32.1 + j * .62 + d, g) for j in range(3) for d, g in ((0, .7), (.17, .4))]; P(S.brass([60, 64, 67, 72], .8, 2800), W0 + PITY, .5); P(S.brass([60, 64, 67, 72], .8, 2600), W0 + SP[1], .4); P(S.brass([57, 60, 63, 69], .9, 2600), W0 + SB[1], .4)
    a, b = W0 + PITY + .1, W0 + SB[4]; P(S.pad([57, 60, 64], b - a, 1100), a, .5)
    def pulse(i, t):
        s = i % 16; k = (t - a) / (b - a)
        if s % 4 == 0: P(K, t, .5 + .35 * k); P(S.bass(45, .2, 400 + 500 * k), t, .4)
        if s % 2 and k > .4: P(H, t, .3 * k)
        if s % 2 == 0: P(S.pluck([57, 60, 64, 69][i // 2 % 4] + 12, .18, 1600 + 1200 * k), t, .12)
        if k > .7: P(S.snare(.1), t, .3 * k)
    grid(a, b - .25, 120, pulse); P(S.brass([60, 64, 67, 72], 1.0, 2800), b, .5); P(S.pad([48, 60, 64, 67], 1.6, 1800), b, .5)
    grid(b + 1.0, F0 - .05, 150, lambda i, t: (P(S.tom(130 - 4 * i, .2), t, .3 + .02 * i), P(K, t, .8) if i % 4 == 0 else None))
    # fight: 150 BPM, Am F G E; harder from the first big wave on; the music holds its breath before the power blast, right after it, and while พีช gathers the last fire; one step higher from the big bash on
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
    hold, em = q('hold'), q('ember')
    drive(.1, q('wave1') - .05, False); drive(q('wave1'), q('answer') + 1.2, True); quiet(q('answer') + 1.4, q('ระเบิดพลัง') + .1, [45, 48, 52], 650); P(S.whoosh(1.6, 150, 5000, 3), F0 + hold - 1.6, .35)
    quiet(hold + 1.0, q('โล่') - .3, [41, 48, 53], 700); drive(q('โล่') - .1, em - .05, True, 2)
    quiet(em, em + 1.9, [47, 54, 59], 600); drive(em + 2.1, D['KO'] - 1.0, True, 2)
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
def servo(): d = .5; x = np.sign(S.sine(np.concatenate([S.glide(180, 520, d / 2), S.glide(520, 300, d / 2)]), d)) * .4; return lp(x, 1800) * np.hanning(len(x))
def links(): return seq(lambda: S.bell(2300, .08) * .5 + S.bell(3100, .08) * .4, [0, .05, .11, .16, .23, .29], .4)
def bark():
    d = .15; x = np.tanh(S.sine(S.glide(560, 240, d), d) * 4) + S.noise(d) * .5; n = int(d * SR); return lp(x[:n], 2600) * S.env_exp(n, .06)
SND = {  # skill sounds: name -> (sound, dB); same recipes as the mega skill catalogue
    'boom': (lambda: S.impact(1.3, 1.1), -4), 'bubble': (lambda: seq(lambda: S.pop(300, 700), [0, .09, .2, .31]), -10), 'charge': (lambda: S.rumble_rise(.6), -13), 'clang': (lambda: S.bell(900, .5) * .7 + S.bell(1370, .5) * .5, -13),
    'ice': (lambda: add(S.shimmer(.8, 2600, 30, 4) * .6, S.crunch(2) * .6), -9), 'freeze': (lambda: add(S.crunch(5), S.shimmer(1.2, 2200, 40, 5) * .6, S.thud(.4) * .4), -8), 'bark': (lambda: seq(bark, [0, .2]), -9), 'bite': (lambda: add(S.crunch(1), hp(S.whoosh(.1, 2000, 6000), 900) * .5), -8),
    'crack': (lambda: S.crunch(2), -9), 'dark': (lambda: S.pad([33, 34, 40], 1.0, 600), -9), 'fire': (lambda: S.roar(.8), -10), 'flap': (lambda: seq(lambda: S.whoosh(.16, 200, 700), [0, .22, .44]), -10), 'heartbeat': (lambda: seq(lambda: S.thud(.3), [0, .22]), -7),
    'hiss': (lambda: S.hiss(.7), -15), 'hit': (lambda: S.thud(.3), -7), 'holy': (lambda: S.pad([69, 73, 76, 81], .9, 4000), -11), 'magic': (lambda: S.magic_sweep(.7), -12), 'meow': (lambda: S.sine(np.concatenate([S.glide(520, 900, .14), S.glide(900, 480, .26)]), .4) * np.hanning(int(.4 * SR)), -11),
    'servo': (servo, -11), 'chain': (links, -9), 'links': (links, -10), 'poof': (lambda: lp(S.noise(.3), 1800) * S.env_exp(int(.3 * SR), .09), -8), 'pop': (lambda: S.pop(), -9), 'roar': (lambda: S.growl(.8), -9), 'rocket': (lambda: S.whoosh(.6, 300, 2500), -9), 'rumble': (lambda: lp(S.noise(.9), 160) * np.hanning(int(.9 * SR)) * 4, -7), 'screech': (lambda: S.screech(.45), -17),
    'shatter': (lambda: add(S.shimmer(.7, 2600, 60), hp(S.noise(.2), 3000) * S.env_exp(int(.2 * SR), .05)), -8), 'slash': (lambda: hp(S.whoosh(.16, 1500, 7000), 900), -9), 'spit': (lambda: S.splat(), -9), 'stab': (lambda: hp(S.whoosh(.1, 2000, 6000), 900), -9), 'stomp': (lambda: S.thud(), -5),
    'thud': (lambda: S.thud(), -6), 'thunder': (lambda: add(S.zap(.7) * .5, S.impact(1.4, 1.2) * .8), -5), 'whoosh': (lambda: S.whoosh(.24, 500, 3000), -10), 'zap': (lambda: S.zap(.4), -12), 'bow': (lambda: add(S.pluck(48, .25, 3000) * .6, S.whoosh(.2, 900, 5000)), -8), 'water': (lambda: S.water_blast(.6), -11), 'wave': (lambda: S.water_blast(1.2), -7), 'splash': (lambda: S.water_blast(.9), -8), 'rattle': (lambda: S.crunch(3), -11), 'neigh': (lambda: S.howl(.5) * (1 + .5 * np.sin(np.arange(len(S.howl(.5))) / SR * 2 * np.pi * 16)), -13), 'lava': (lambda: add(S.roar(.7), seq(lambda: S.pop(200, 90, .12), [0, .1, .24, .33]) * .6), -9),
    'snap': (lambda: add(S.clap(), hp(S.noise(.05), 2500) * S.env_exp(int(.05 * SR), .012)), -8),
    'gravity': (lambda: add(S.pad([33, 34, 40], .8, 600), low(90, 30, .8) * .8), -8), 'drain': (lambda: S.magic_sweep(.9)[::-1], -10), 'gong': (lambda: S.gong(1.8), -8), 'bell': (lambda: S.gong(1.8), -8)}


def sfx():
    out = blank(); cache = {}
    def P(x, t, db): S.place(out, S.norm(np.asarray(x, np.float32), .9), t, 10 ** (db / 20))
    def Q(k, t, off=0): cache.setdefault(k, SND[k][0]()); P(cache[k], t, SND[k][1] + off)
    # opening
    P(S.whoosh(.9, 200, 2500), 0, -11); P(S.impact(1.0, .6), .05, -10); [P(S.pop(500 + 90 * i, 1000 + 90 * i), .15 + .2 * i, -11) for i in range(4)]; P(S.ding(), 1.4, -11); P(S.shimmer(.8), 1.45, -13); P(S.whoosh(.35, 300, 3000), 2.46, -9)
    for t in (2.8, 3.69): P(S.impact(1.1, .9), t, -6); Q('servo', t + .05, 2)
    P(S.whoosh(.35, 300, 2500), 4.35, -11); [P(S.pop(600, 900), 4.55 + d, -12) for d in (0, .55)]; P(S.impact(.9, .7), 5.65, -8); P(S.shimmer(1.0), 5.7, -13); P(S.pop(), 7.05, -11); P(S.shimmer(.8), 7.1, -13); P(S.impact(.9, .8), 8.25, -8); P(S.whoosh(.35, 300, 3000), 9.06, -9); P(S.impact(1.2, 1.0), 9.46, -6)
    P(S.whoosh(.4, 400, 3500), W0 - .3, -8)
    # wheels
    w = lambda x, t, db: P(x, W0 + t, db)
    for k in range(5):
        T = ROUND[k]; ra = PSPIN if k == 4 else T + REL; rb = ra; w(S.pop(500, 1000), T, -13); w(S.whoosh(.3, 600, 3000, 2), ra - .15, -15)
        S.place(out, S.ticks(ra, SP[k], SP[k] + 1), W0, 10 ** (-15 / 20)); S.place(out, S.ticks(rb, SB[k], SB[k] + 1) * .8, W0, 10 ** (-15 / 20))
        w(S.ding(), SP[k], -13); w(S.ding(), SB[k], -13); w(S.transform(k in (0, 1)), SP[k] + .02, -10); w(S.transform(k == 4), SB[k] + .02, -9 if k == 4 else -11)
    for t in (SP[0], SB[0]): Q('servo', W0 + t, 4); Q('zap', W0 + t + .08, 0); Q('clang', W0 + t + .35, 0)
    Q('splash', W0 + SP[1], 1); Q('bubble', W0 + SP[1] + .3); Q('fire', W0 + SB[1], 2); Q('lava', W0 + SB[1] + .1)
    w(S.pop(400, 900), BEATS, -9); Q('splash', W0 + BEATS + .05, 0); Q('hiss', W0 + BEATS + .2, 1); w(S.pop(400, 900), BEATS2, -9); Q('zap', W0 + BEATS2 + .05, 2); Q('zap', W0 + BEATS2 + .5, -1)
    Q('clang', W0 + SP[2] + .03, 2); w(S.thud(), SP[2] + .03, -7); Q('links', W0 + SB[2] + .03, 4); f_ = S.whoosh(.3, 300, 2500); [w(f_, SB[2] + .15 + .42 * i, -11) for i in range(2)]; Q('links', W0 + SB[2] + 1.0, 2)
    for t in (SP[3], SB[3]): Q('meow', W0 + t + .12, 2); w(S.boing(), t + .05, -14)
    w(S.impact(1.0, .9), PITY, -8); w(S.shimmer(1.2), PITY + .05, -10); w(S.ding(), PITY, -10)
    for t in (SP[4], SB[4]): w(S.magic_sweep(.8), t - .15, -11); w(S.impact(1.4, 1.0), t, -7); Q('charge', W0 + t - .5, 0); Q('rumble', W0 + t, 0); w(S.shimmer(1.2), t + .2, -11)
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
            if kind == 'fire': Q('fire', F0 + t, 3); f(low(140, 40, .6), t, -8)
            if kind == 'bash': Q('clang', F0 + t, 0); Q('hit', F0 + t, 1)
            if kind == 'water': Q('splash', F0 + t, 2)
            if kind == 'blade': Q('links', F0 + t, 4); Q('clang', F0 + t, -2)
        if s['mega']:
            for t, k in s['snd']: Q(k, F0 + t)
            f(G['cast'], s['t0'], -9); f(G['sweep'], s['t0'] + .1, -14); f(G['rise'], s['rise'], -7); f(G['rush'], s['rush'], -8); f(G['blast'], s['hit'], -2); f(G['sub'], s['hit'], -3); f(G['debris'], s['hit'] + .1, -10)
            if {'beast', 'skull', 'avatar'} & set(s['live']): f(beast, s['rise'] + .1, -8)
        else:
            for a, b, m in s['whips']: [f(S.whoosh(.2, 400, 1800), a - .5 + .24 * i, -14) for i in range(2)]; Q('links', F0 + a - .3, 0); f(S.whoosh(.25, 700, 5000), a - .02, -7); Q('links', F0 + b + .1, -1)
            if s['hold']:
                h0 = s['t0']; f(S.impact(2.0, 1.5), h0, -1); f(low(110, 25, 1.6), h0, -3); f(S.roar(1.4), h0, -6); f(S.impact(1.4, 1.0), h0 + .12, -5); Q('clang', F0 + h0 + .12, 5); f(S.gong(), h0 + .15, -9); f(S.crunch(4), h0 + .2, -9); f(S.shimmer(1.2), h0 + 1.45, -9); Q('clang', F0 + h0 + 1.45, 0)
            for a, b, kind, stop in s['orbs']:
                if stop: Q('clang', F0 + b, 5); f(S.impact(.9, .8), b, -6); Q('hiss', F0 + b + .1, 1)
                if kind == 'water': [Q('zap', F0 + b + d, -1 - 2 * n) for n, d in enumerate((.15, .55, 1.0))]
                Q('charge', F0 + a - .5, 1); Q('water' if kind == 'water' else 'fire', F0 + a - .1); f(S.whoosh(max(.2, b - a), 300, 1500, 2), a, -11)
            for t, who, m in s['pets']:
                Q('meow', F0 + t - .6, 2); f(S.whoosh(.2, 900, 3500), t - .1, -11)
                if m == 'block': Q('clang', F0 + t, 4); f(S.impact(.9, .8), t, -7); Q('meow', F0 + t + .35, -3)
                else: Q('slash', F0 + t, 3); Q('slash', F0 + t + .2, 1); Q('hit', F0 + t)
    for e in D['ev']:
        if e['crit']: f(S.bell(1760, .6), e['t'] + .03, -13)
        if e['kind'] == 'heal' and e['amt'] > 2: f(S.transform(True), e['t'], -10)
    ko = D['KO']; f(S.impact(1.8, 1.3), ko, -2); f(low(110, 25, 1.6), ko, -3); f(S.impact(1.2, .9), ko + .72, -8); f(S.gong(), ko + .75, -10)
    # ending
    e = lambda x, t, db: P(x, E0 + t, db); e(S.fanfare(), .15, -8); e(S.whoosh(.4, 300, 2000), 1.0, -13); e(S.impact(1.0, .7), 1.25, -9); e(S.shimmer(1.6), 1.25, -11); e(S.ding(), 1.7, -11); [e(S.clap() * .7, 1.55 + .185 * i, -17) for i in range(11)]
    e(S.thud(.3), 5.05, -5); e(S.clap(), 5.05, -10); e(S.shimmer(.8), 5.1, -14); e(S.whoosh(.35, 300, 2500), 6.25, -11); e(S.impact(1.1, .9), 7.47, -7); e(S.shimmer(1.4), 7.5, -10); e(S.ding(), 7.5, -10); e(S.whoosh(.35, 300, 2500), 8.85, -11)
    e(S.pop(), 9.3, -11); e(S.pop(400, 900), 10.5, -8); e(S.impact(.8, .5), 10.5, -10); e(S.whoosh(.35, 300, 2500), 11.65, -11); e(S.pop(600, 1200), 12.75, -8); e(S.pop(700, 1400), 13.35, -8); e(S.ding(), 13.9, -14)
    e(S.whoosh(.7, 200, 2200), 14.85, -9); e(S.thud(), 15.5, -9); e(S.shimmer(.9), 16.7, -11); e(S.pop(), 17.4, -12); e(S.pop(), 19.4, -12)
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
