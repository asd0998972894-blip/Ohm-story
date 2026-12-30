"""Special episode (Ohm vs ThanchanokAom): narration track, music and SFX (all self-made with ohm_synth.py), then the OHM mix.

    python3 episodes/2026-12-30_spin_battle_special_waenmanima/audio/build_audio.py

Times come from engine/episodes/spin_battle_special (vo_cues.js, fight_data.js); the beats of the opening and the finale mirror open.js and finale.js.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
AUD = Path(__file__).resolve().parent; ROOT = AUD.parents[2]
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts')); import ohm_synth as S  # noqa: E402
SR = S.SR; ENG = (ROOT / 'engine').as_posix()
D = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"""
import {{CUES, LEN}} from '{ENG}/episodes/spin_battle_special/vo_cues.js'; import * as F from '{ENG}/episodes/spin_battle_special/fight_data.js';
console.log(JSON.stringify({{ CUES, LEN, F: Object.fromEntries(Object.entries(F.F).map(([k, v]) => [k, F.R(v)])), hits: F.HITS.map((h) => [F.R(h[0]), h[3], h[5] || 0]), ev: F.EVENTS }}));"""]))
L = D['LEN']; F = D['F']; F0 = L['open']; Z0 = F0 + L['fight']; E0 = Z0 + L['finale']; TOTAL = E0 + L['end']; N = int(TOTAL * SR) + SR
OFF = {'open': 0, 'fight': F0, 'finale': Z0, 'end': E0}
C1, VS, P1, CH, P2, SEAL, P3, DR, P4, WO, LOCK, ALL = 3.86, 6.08, 7.4, 8.65, 10.85, 12.7, 14.0, 15.05, 16.35, 17.86, 19.25, 20.06      # open.js
SNAP, WIDE, IN, FREEZE, UPF, ARMS, CORE, CAPE, CROWN, HERO, GATHER, FP, GO, OUT, BURST = 4.08, 4.34, 5.85, 6.45, 9.05, 9.55, 10.2, 10.75, 11.45, 12.0, 13.2, 14.7, 16.62, 19.35, 20.1   # finale.js
blank = lambda: np.zeros(N, np.float32)
hp, lp = S.highpass, S.lowpass


CUT = {'h2': (0.97, 1.24), 'w2': (0.68, 1.06)}   # seconds of the mp3 taken out: the name is said as one word, without a hole in the middle
def prep_vo():
    (AUD / 'vo_proc').mkdir(exist_ok=True)
    af = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,atempo=1.12'
    for mp3 in sorted((AUD / 'vo').glob('*.mp3')):
        wav = AUD / 'vo_proc' / (mp3.stem + '.wav')
        if not wav.exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af', (f"aselect='not(between(t,{CUT[mp3.stem][0]},{CUT[mp3.stem][1]}))',asetpts=N/SR/TB," if mp3.stem in CUT else '') + af, '-ar', str(SR), '-ac', '1', wav], check=True)


def narration():
    out = blank()
    for shot, off in OFF.items():
        for c in D['CUES'][shot]: S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), off + c['t'])
    return out


def grid(t0, t1, bpm, fn):
    dt = 15 / bpm; i = 0
    while t0 + i * dt < t1 - 1e-6: fn(i, t0 + i * dt); i += 1


def music():
    out = blank(); P = lambda x, t, g=1.0: S.place(out, x, t, g)
    K, H, Sn, C, KF = S.kick(), S.hat(), S.snare(), S.clap(), S.kick(.35, 160, 45)
    ch = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    # opening: marching drums and brass; darker and heavier with every power
    def march(i, t):
        s = i % 16; r, c = ch[(i // 16) % 4]; hard = t > P1
        if s % 4 == 0: P(K, t, .8); P(S.bass(r, .25, 700), t, .45)
        if s in (4, 12): P(Sn, t, .4)
        if s in (6, 7, 14, 15): P(S.tom(100, .2), t, .3)
        if s == 0: P(S.brass(c, .9, 2000), t, .28)
        if s % 2: P(H, t, .2)
        if hard and s % 4 == 2: P(S.bass(r + 12, .15, 900), t, .3)
    grid(0, C1 - .1, 120, march); P(S.brass([57, 60, 64, 69], .9, 2600), .1, .4); P(S.brass([60, 64, 67, 72], .9, 2600), 2.85, .4)
    P(S.pad([33, 45, 52, 57], VS - C1 + .2, 700), C1, .65); [P(K, C1 + .15 + j * .55, .8) for j in range(4)]
    P(S.brass([57, 62, 65, 69], 1.0, 2600), VS, .45); grid(VS, WO - .35, 120, march)
    P(S.pad([33, 40, 45, 51], L['open'] - WO + .1, 900), WO, .7); grid(WO + .25, L['open'] - .1, 150, lambda i, t: (P(S.tom(125 - 2 * i, .2), t, .28 + .012 * i), P(K, t, .8) if i % 4 == 0 else None))
    # fight: 150 BPM, Am F G E; harder from the sword on, one step higher when Ohm breaks through the fire, low and dark in the chain world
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
    drive(.1, F['draw'] - .05, False); drive(F['draw'], F['cube'] - .05, True); drive(F['cube'], F['dash'] - .05, False); drive(F['dash'], F['clap'] - .1, True, 2)
    a, b = F['clap'], F['final']; P(S.pad([33, 40, 45, 51], b - a, 800), F0 + a, .7)
    def doom(i, t):
        s = i % 16
        if s in (0, 6, 10): P(KF, t, .9)
        if s == 8: P(Sn, t, .6); P(S.tom(70, .4), t, .5)
        if s % 2 == 0: P(S.bass([33, 33, 34, 33, 36, 34, 33, 32][s // 2], .2, 700, 2.4), t, .5)
        if s in (0, 8): P(S.brass([45, 51, 57], .5, 1500), t, .3)
    grid(F0 + F['world'], F0 + b - .1, 130, doom)
    # one health point left: almost nothing but the heart
    h0 = F0 + F['land'] + .25; P(S.pad([45, 52, 57], Z0 + 3.3 - h0, 500), h0, .55); t = h0 + .1
    while t < Z0 + 3.3: P(K, t, .8); P(K, t + .2, .5); t += .8
    z = lambda x, t, g=1.0: P(x, Z0 + t, g)
    # finale: a held breath, the snap, the drone of the domain, the change, the charge, silence, and the wave
    z(S.pad([33, 45, 52, 58], UPF - WIDE + .2, 700), WIDE, .8); [z(S.pluck(m, .9, 1800), IN + .35 + i * .4, .2) for i, m in enumerate([69, 72, 76, 81, 76, 72, 69])]; [z(K, IN + .4 + i * .8, .7) for i in range(4)]
    up = [(ARMS, [57, 60, 64]), (CORE, [59, 62, 67]), (CAPE, [60, 64, 69]), (CROWN, [62, 65, 69, 74])]; z(S.pad([45, 57, 60, 64], HERO - UPF, 1500), UPF, .5)
    grid(Z0 + UPF + .1, Z0 + HERO - .1, 150, lambda i, t: (P(S.tom(90 + 2 * i, .2), t, .2 + .01 * i), P(KF, t, .8) if i % 4 == 0 else None))
    for t, c in up: z(S.brass(c, .5, 2400), t, .42)
    z(S.brass([60, 64, 67, 72], 1.3, 3000), HERO, .55); z(S.pad([48, 60, 64, 67, 72], 1.4, 2200), HERO, .6)
    n = [57, 60, 64, 69, 72, 76]
    grid(Z0 + GATHER, Z0 + GO - .25, 150, lambda i, t: (P(S.pluck(n[i % 6] + 12 * (i // 12 % 2), .16, 1600 + 60 * i), t, .16 + .006 * i), P(KF, t, .75) if i % 4 == 0 or i > 26 and i % 2 == 0 else None, P(S.snare(.12), t, .02 * max(0, i - 14))))
    z(S.pad([45, 57, 64, 69], GO - GATHER - .2, 1400), GATHER, .5)
    win = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]
    def wave(i, t):
        s = i % 8; c = win[(i // 8) % 4]
        if s % 2 == 0: P(KF, t, .95)
        if s in (2, 6): P(Sn, t, .6)
        if s == 0: P(S.brass(c, .75, 3200), t, .5); P(S.pad([c[0] - 12] + c, .85, 2600), t, .5)
        P(S.bass(c[0] - 24, .16, 1000, 2.4), t, .5); P(S.pluck(c[i % 4] + 12, .15, 4000), t, .2)
    grid(Z0 + GO, Z0 + BURST - .05, 150, wave); z(S.pad([48, 55, 60, 64], L['finale'] - BURST, 900), BURST + .3, .5)
    # ending: warm C Am F G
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


def chain(n=6, dt=.05): return seq(lambda: hp(S.crunch(1), 1200) * .5 + np.pad(S.bell(1500, .12) * .35, (0, max(0, len(S.crunch(1)) - len(S.bell(1500, .12)))))[:len(S.crunch(1))], [i * dt for i in range(n)], n * dt + .3)
def snap():  # a finger snap: a dry crack and a short room
    n = int(.12 * SR); x = hp(S.noise(.12)[:n], 1400) * S.env_exp(n, .010) + S.sine(S.glide(2300, 1500, .12), .12)[:n] * S.env_exp(n, .014); return S.reverb(np.pad(x, (0, int(.8 * SR))), 1.4, .35)
def beam(d):  # the wave: deep roar, bright tremble and a chord that never stops
    n = int(d * SR); x = np.tanh(S.roar(d)[:n] * 1.6) * .8 + lp(S.noise(d)[:n], 140) * 4; c = sum(S.saw(f, d)[:n] for f in (110, 164.8, 220, 277.2, 329.6, 440)) / 6; return (x + lp(c, 3500) * (1 + .4 * np.sin(np.arange(n) / SR * 2 * np.pi * 17)) * .9) * np.minimum(1, np.arange(n) / (.03 * SR)) * np.minimum(1, (n - np.arange(n)) / (.12 * SR))


def sfx():
    out = blank(); cache = {}
    def P(x, t, db): S.place(out, S.norm(np.asarray(x, np.float32), .9), t, 10 ** (db / 20))
    def Q(k, t, off=0): cache.setdefault(k, SND[k][0]()); P(cache[k], t, SND[k][1] + off)
    big, th, sm = S.impact(1.4, 1.2), S.thud(), S.impact(.5, .7); beast = add(S.growl(1.0), S.roar(1.0) * .8, lp(S.growl(1.0), 300) * 1.4) * np.minimum(1, np.arange(SR) / (.08 * SR)); lash = add(chain(7, .04), S.whoosh(.3, 400, 4000) * .7)
    # opening: the comment, the challenger, his four powers
    P(S.whoosh(.5, 200, 2500), 0, -11); P(S.impact(1.0, .6), .2, -10); [P(S.pop(500 + 90 * i, 1000 + 90 * i), 1.3 + .38 * i, -14) for i in range(5)]; P(S.shimmer(1.0), 2.9, -11); P(S.whoosh(.35, 300, 3000), C1 - .3, -9)
    P(big, C1 + .05, -7); [Q('stomp', C1 + .15 + i * .48, -4) for i in range(4)]; P(chain(14, .07), C1 + .2, -13); P(S.impact(1.1, .9), 4.45, -8); P(S.whoosh(.3, 300, 3000), VS - .25, -9); P(big, VS + .02, -5); Q('thunder', VS + .05, -6)
    for t in (P1, P2, P3, P4): P(S.whoosh(.3, 600, 3000, 2), t - .15, -12); P(S.pop(), t + .05, -13)
    P(lash, CH - .05, -6); P(chain(8, .05), CH + .5, -9); P(big, CH + .97, -5); Q('crack', CH + .97, 2)
    P(S.magic_sweep(.8), P2 + .1, -12); P(add(S.impact(1.2, 1.0), S.gong(1.2) * .4), SEAL, -6); P(lash, SEAL + .02, -9); Q('shatter', SEAL)
    P(SND['rumble'][0](), DR - .8, -8); P(beast, DR - .1, -5); P(S.roar(.9), DR + .05, -9); P(S.rumble_rise(1.2), P4 + .2, -11)
    P(big, WO, -5); P(chain(26, .06), WO + .05, -9); P(lash, LOCK - .1, -7); P(beast, ALL - .05, -6); P(S.roar(1.3), ALL, -8); P(big, ALL, -6)
    # fight
    f = lambda x, t, db: P(x, F0 + t, db); f(S.impact(1.4, 1.0), .12, -6); f(S.gong(), .12, -11)
    for t, k, ground in D['hits']:
        if k >= 1.3: f(big, t, -7 + 2 * min(k, 2)); f(th, t, -6)
        else: f(sm, t, -11 + 5 * k); f(th, t, -11 + 4 * k)
        if ground: f(S.crunch(3), t + .03, -9)
    f(S.whoosh(.4, 250, 2500), .55, -9); f(lash, F['throw'] - .05, -5); f(chain(6, .05), F['wrap'], -8); f(S.whoosh(.4, 250, 3200), F['yank'], -8); f(chain(8, .05), F['yank'], -10); f(S.whoosh(.4, 200, 1800), F['slam1'] - .4, -9); f(chain(6, .05), F['slam1'] - .3, -11); f(S.whoosh(.4, 200, 1800), F['slam2'] - .4, -9); f(chain(6, .05), F['slam2'] - .3, -11)
    f(S.shimmer(1.0), F['draw'] - .2, -10); f(S.bell(1900, .8), F['draw'], -11); [Q('slash', F0 + F[k] - .02, 3) for k in ('cut1', 'cut2', 'cut3')]; f(S.bell(1500, .5), F['cut3'], -12)
    f(S.magic_sweep(.8), F['cube'] - .5, -11); f(S.whoosh(.4, 1500, 200), F['cube'], -9); f(add(S.impact(1.2, 1.0), S.gong(1.2) * .4), F['lock'], -5); f(lash, F['lock'] + .05, -8); f(S.boing(), F['empty'], -14)
    Q('rumble', F0 + F['rise'], 1); f(beast, F['rise'] + .5, -5); f(beast, F['fire'] - .45, -8); d = F['fireEnd'] - F['fire'] - .3; f(S.roar(d), F['fire'] - .05, -8); f(SND['lava'][0](), F['fire'] + .1, -8); f(S.whoosh(.9, 200, 3500), F['dash'] + .1, -7)
    f(S.rumble_rise(.8), F['clap'] - .75, -9); f(big, F['clap'], -5); f(big, F['world'], -4); f(chain(34, .055), F['world'] + .02, -8); f(S.pad([26, 33, 34], 2.0, 500), F['world'], -8); f(lash, F['bind'] - .35, -5); f(chain(12, .06), F['bind'], -9)
    f(lash, F['whip'] - .3, -5); [(f(S.whoosh(.4, 1500, 200), F[k] - .4, -8), f(S.impact(.9, 1.0), F[k], -6)) for k in ('c1', 'c2', 'c3')]; f(beast, F['dfire'] - .5, -6); f(S.roar(F['dend'] - F['dfire'] + .2), F['dfire'], -8); f(S.rumble_rise(.7), F['final'] - .75, -7); f(low(110, 25, 1.6), F['final'], -3); f(S.crunch(4), F['final'] + .05, -8); f(S.whoosh(.5, 1800, 200), F['drop'], -11); f(S.bell(220, 1.6), F['land'] + .75, -11)
    for e in D['ev']:
        if e['amt'] >= 18: f(S.bell(1760, .6), e['t'] + .03, -14)
    # finale
    z = lambda x, t, db: P(x, Z0 + t, db); z(S.thud(.3), 1.1, -11); z(S.magic_sweep(.9), 1.4, -13); z(S.whoosh(.3, 400, 2500), 3.1, -11); z(chain(5, .05), 3.3, -11)
    z(snap(), SNAP, 0); z(low(90, 24, 2.0), SNAP + .06, -2); z(add(S.impact(1.8, 1.4), S.gong(1.8) * .4), WIDE, -4); z(S.whoosh(1.5, 90, 1400), WIDE, -5); z(S.pad([24, 31, 36], 2.0, 500), WIDE, -6); z(S.impact(1.3, 1.0), IN, -7); z(chain(3, .09), IN + .1, -11); Q('freeze', Z0 + FREEZE - .05, 1); Q('heartbeat', Z0 + 7.0); Q('heartbeat', Z0 + 8.0)
    z(S.rumble_rise(.6), UPF - .1, -9); z(S.magic_sweep(1.0), UPF, -10)
    for i, t in enumerate((ARMS, CORE, CAPE, CROWN)): z(S.impact(.9, .9), t, -8); z(S.transform(i > 1), t, -9); z(S.zap(.3), t, -15)
    z(S.whoosh(.6, 200, 1200), CAPE, -8); z(big, HERO, -3); z(S.shimmer(1.6), HERO, -8); z(S.gong(), HERO, -11)
    for i in range(10): z(S.bell(440 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i] / 12), .6), GATHER + .1 + i * .13, -14)
    r = GO - GATHER - .3; z(S.rumble_rise(r), GATHER, -6); z(S.whoosh(r, 120, 3500), GATHER, -9); [z(S.zap(.25, 3 + i), FP + .1 + i * .3, -15) for i in range(5)]
    z(low(130, 22, 2.2), GO, 0); z(add(S.impact(2.0, 1.6), S.roar(1.2) * .5), GO, 0); z(beam(BURST - GO), GO + .02, -4); z(S.shimmer(2.5, 1800, 70), GO + .1, -10); [Q('crack', Z0 + OUT + .05 + i * .16, i) for i in range(4)]
    z(add(S.impact(2.0, 1.6), S.roar(1.0) * .4), BURST, -1); Q('shatter', Z0 + BURST, 3); z(S.shimmer(2.0, 2400, 70), BURST + .05, -8); z(th, BURST + .45, -4); z(S.impact(1.3, 1.0), 21.1, -5); z(S.gong(), 21.1, -9)
    # ending
    e = lambda x, t, db: P(x, E0 + t, db); e(S.fanfare(), .15, -8); e(S.pop(), 1.45, -11); e(S.magic_sweep(.8), 1.95, -12); e(S.whoosh(.35, 300, 2500), 2.55, -12); e(S.thud(.3), 5.0, -5); e(S.clap(), 5.0, -10); e(S.shimmer(.8), 5.05, -14); e(S.whoosh(.35, 300, 2500), 6.6, -11); e(S.pop(600, 1200), 7.9, -8); e(S.pop(700, 1400), 8.45, -8); e(S.whoosh(.35, 300, 2500), 9.8, -11); e(S.pop(), 10.15, -12); e(S.pop(), 11.0, -12); e(S.pop(), 12.35, -12); e(S.thud(), 14.4, -10)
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
