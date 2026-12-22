"""Spin Battle "sundaysunthai vs Red": narration track, music and SFX bed (all self-made), then the OHM mix.

    python3 episodes/2026-12-22_spin_battle_sundaysunthai/audio/build_audio.py

Every beat time is read from engine/episodes/spin_battle_sundaysunthai/timeline.js (the shots use the same file).
Music = the channel's Spin Battle style (see formats/spin_battle/SOUND.md), adapted from EP1.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
AUD = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

JS = ROOT / 'engine/episodes/spin_battle_sundaysunthai/timeline.js'
D = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import * as m from '{JS.as_posix()}'; console.log(JSON.stringify({{C:m.CUES,W:m.WHEEL,F:m.FIGHT,E:m.EVENTS}}))"]))
C, W, F, E = D['C'], D['W'], D['F'], D['E']
WL, FL = round(W['duration'] * 30) / 30, round(F['duration'] * 30) / 30       # whole video frames
TOTAL = WL + FL
N = int(TOTAL * S.SR)
blank = lambda: np.zeros(N, dtype=np.float32)


def narration():
    out = blank()
    for shot, off in (('wheel', 0.0), ('fight', WL)):
        for c in C[shot]:
            S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), off + c['t'])
    return out


def seq(t0, t1, bpm, fn):
    dt = 60 / bpm / 4; i = 0
    while t0 + i * dt < t1 - 1e-6:
        fn(i, t0 + i * dt); i += 1


def music_wheel():
    """Game show, 120 BPM, C-G-Am-F. Tension at "same ultimate?!", build into FIGHT!"""
    out = np.zeros(int(WL * S.SR), dtype=np.float32); P = lambda x, t, g=1.0: S.place(out, x, t, g)
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    K, H, Cl, Ho = S.kick(), S.hat(), S.clap(), S.hat(open_=True)
    s0 = W['splitIn'][0]
    P(S.pad([60, 64, 67, 72], 2.8, 1400) * 0.5, 0.0); P(S.pad([57, 60, 64, 69], 2.8, 1600) * 0.5, 2.5)
    for q in range(20): P(S.pluck([60, 64, 67, 72][q % 4] + 12, 0.25, 2200), 0.2 + q * 0.25, 0.12)
    for j, k in enumerate(np.linspace(0, 1, 24)): P(S.snare(0.12) * (0.15 + 0.5 * k), s0 - 1.3 + j * 1.3 / 24)

    def groove(i, t):
        bar, s = i // 16, i % 16; root, ch = prog[bar % 4]
        if s % 4 == 0: P(K, t, 0.8)
        if s % 4 == 2: P(H, t, 0.35)
        if s in (4, 12): P(Cl, t, 0.45)
        if s == 14 and bar % 2: P(Ho, t, 0.2)
        if s % 2 == 0: P(S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        P(S.pluck(ch[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    seq(s0, W['react'], 120, groove)
    P(S.pad([57, 60, 63], W['merge'] - W['react'] + 0.6, 900) * 0.6, W['react']); P(S.whoosh(W['merge'] - W['react'], 150, 5000, 3) * 0.35, W['react'])

    def build(i, t):
        if i % 4 == 0: P(K, t, 0.9); P(S.bass(45, 0.2, 500), t, 0.4)
        if i % 2: P(H, t, 0.3)
        if t > W['fight'] - 1: P(S.tom(130 - 40 * (t - W['fight'] + 1), 0.2), t, 0.45)
    seq(W['merge'], W['fight'] - 0.02, 120, build)
    P(S.pad([45, 52, 57], WL - W['fight'], 700) * 0.4, W['fight'] + 0.2)
    return S.norm(out, 0.8)


def music_fight():
    """Action, 150 BPM, Am-F-G-E. Thin while the chicken walks, silent for the gag, back harder; low drone at low HP; stops at the KO; warm outro."""
    out = np.zeros(int(FL * S.SR), dtype=np.float32); P = lambda x, t, g=1.0: S.place(out, x, t, g)
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()

    def part(t0, t1, hard):
        def fn(i, t):
            bar, s = i // 16, i % 16; root, ch = prog[bar % 4]
            if s % 4 == 0: P(K, t, 0.85)
            if hard and s == 10: P(K, t, 0.6)
            if s in (4, 12): P(Sn, t, 0.55)
            if s % 2 or hard: P(H, t, 0.25 if s % 2 else 0.15)
            if s % 2 == 0: P(S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5)
            if s == 0: P(S.brass(ch, 0.35, 2200), t, 0.28)
            if hard and s in (14, 15): P(S.tom(90 + 15 * (s - 14), 0.2), t, 0.35)
        seq(t0, t1, 150, fn)

    def tense(t0, t1):                                              # heartbeat + minor pad under the low-HP lines
        P(S.pad([45, 52, 57, 60], t1 - t0 + 0.2, 900) * 0.7, t0); t = t0
        while t < t1 - 0.2: P(K, t, 0.7); P(K, t + 0.18, 0.4); t += 0.72
    part(0, F['chicken'][0], False)
    t, q = F['chicken'][0], 0                                       # tiptoe plucks while the chicken struts
    while t < F['gag'] - 0.15: P(S.pluck([69, 64, 65, 64][q % 4], 0.15, 1800), t, 0.4); t += 0.2; q += 1
    part(F['gagEnd'] + 0.1, F['low'], True); tense(F['low'], F['low'] + 2.4)
    part(F['low'] + 2.4, F['five'] - 0.1, True); tense(F['five'] - 0.1, F['five'] + 2.7)
    part(F['five'] + 2.7, F['bombR']['charge'], True); tense(F['bombR']['charge'], F['bombR']['throw'])
    ch0 = F['bombR']['charge']; P(S.whoosh(F['bombR']['throw'] - ch0, 120, 4000, 3) * 0.4, ch0)
    P(S.pad([45, 48, 52], F['win'] - F['ko'] + 0.2, 600) * 0.5, F['ko'] + 0.2)
    oprog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]; t0 = F['why'] - 0.1; j = 0
    while t0 + j * 1.6 < FL:
        ch, tt = oprog[j % 4], t0 + j * 1.6; P(S.pad(ch, 1.9, 1500) * 0.4, tt)
        for q in range(8): P(S.pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.2, 0.14)
        j += 1
    out = S.norm(out, 0.8); n = int(0.8 * S.SR); out[-n:] *= np.linspace(1, 0, n) ** 1.5
    return out


def cluck(n=3, gap=0.13):
    out = np.zeros(int((n * gap + 0.35) * S.SR), dtype=np.float32)
    for i in range(n):
        d = 0.07 if i < n - 1 else 0.22; f = S.glide(620, 820, d) if i < n - 1 else S.glide(760, 1180, d)
        S.place(out, S.fade(S.bandpass(S.saw(f, d), 1500, 1.2), 0.005, 0.03), i * gap)
    return S.norm(out, 0.8)


def croak():
    d = 0.32; x = S.saw(S.glide(150, 105, d), d); t = np.arange(len(x)) / S.SR
    return S.norm(S.fade(S.bandpass(x * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 34 * t))), 700, 1.0), 0.01, 0.08), 0.8)


def sfx():
    out = blank(); P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    P(S.pop(), 0.4, -12); P(S.shimmer(1.0), W['tag'], -13); P(S.impact(1.2, 0.6), W['tag'] + 0.55, -12); P(S.whoosh(0.6, 300, 2500), W['splitIn'][0] - 0.1, -10)
    for k in range(5):
        T, r, v = W['roundStart'][k], W['stopRed'][k], W['stopView'][k]
        P(S.pop(500, 1000), T, -14); P(S.whoosh(0.3, 600, 3000, 2), T + W['release'] - 0.15, -16)
        tk = blank(); S.place(tk, S.ticks(T + W['release'], r, r + 1), 0); S.place(tk, S.ticks(T + W['release'] + 0.03, v, v + 1) * 0.8, 0); out[:] += tk * 10 ** (-17 / 20)
        P(S.ding(), r, -15); P(S.ding(), v, -13)
        if k: P(S.transform(k == 4), r + 0.02, -10 if k == 4 else -12)
        if k != 3: P(S.transform(k in (2, 4)), v + 0.02, -10 if k in (2, 4) else -12)
    P(S.boing(), W['stopRed'][0] + 0.05, -14)                                       # Red gets: a plain human
    for s in (W['stopRed'][1], W['stopView'][1]): P(S.water_blast(0.9), s + 0.05, -16)
    P(croak(), W['stopRed'][3] + 0.25, -9); P(cluck(4), W['stopView'][3] + 0.1, -9); P(S.sad_trombone(), W['stopView'][3] + 0.45, -14)
    P(S.magic_sweep(1.1), W['pity'], -10); P(S.whoosh(0.7, 200, 2000, 1.5), W['merge'] - 0.3, -12)
    P(S.impact(), W['fight'], -6); P(S.gong(), W['fight'], -12)
    o = WL
    for e in E:
        t, crit = o + e['t'], e.get('crit'); miss = e.get('miss'); k = e['k']
        if k == 'arrow': P(S.whoosh(0.25, 900, 4000, 2), t - 0.22, -12); P(S.thud(0.3), t, -10)
        if k == 'bash': P(S.whoosh(0.4, 200, 1800, 1.2), t - 0.35, -12); P(S.impact(1.6 if crit else 0.9, 1.0 if crit else 0.5), t, -5 if crit else -10)
        if k == 'beam': P(S.water_blast(0.9), t - 0.25, -13)
        if k == 'peck': P(cluck(2, 0.1), t - 0.1, -9)
        if k == 'tongue': P(croak(), t - 0.35, -11); P(S.splat(), t, -7 if crit else -11)
        if k == 'tongue' and crit: P(S.impact(1.4, 0.9), t, -7)
        if miss == 'dodge': P(S.whoosh(0.35, 500, 3500, 2), t - 0.15, -11)
        if miss == 'block': P(S.bell(880, 0.8), t, -10); P(S.thud(0.3), t, -9)
    P(S.water_blast(2.2), o + F['duel'][0], -10); P(S.water_blast(1.5), o + F['blockBeam'][0], -11); P(S.water_blast(1.3), o + F['lastBeam'][0], -9)
    P(cluck(5), o + F['chicken'][0] + 0.2, -8); P(cluck(4), o + F['chicken'][0] + 1.2, -8); P(S.boing(0.5), o + F['gag'] + 0.05, -10)
    for b in (F['bombV'], F['bombR']):
        P(S.rumble_rise(b['throw'] - b['charge']), o + b['charge'], -9); P(S.whoosh(0.6, 300, 3000, 1.5), o + b['throw'], -9); P(S.impact(2.0, 1.4), o + b['boom'], -3); P(S.water_blast(1.8), o + b['boom'], -9)
    P(S.thud(), o + F['ko'] + 0.7, -8); P(cluck(3), o + F['ko'] + 1.1, -12); P(S.fanfare(), o + F['win'], -8); P(S.bell(1047, 1.0), o + F['why'] + 2.36, -14)
    for t, db in ((F['end'] + 0.2, -13), (F['end'] + 0.5, -15), (F['you'], -12), (F['follow'], -10), (F['follow'] + 0.95, -14)): P(S.pop(), o + t, db)
    return S.norm(out, 0.9)


if __name__ == '__main__':
    S.write(AUD / 'narration.wav', narration()); S.write(AUD / 'music_wheel.wav', music_wheel()); S.write(AUD / 'music_fight.wav', music_fight()); S.write(AUD / 'sfx_bed.wav', sfx())
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{WL:.4f},{AUD / "music_wheel.wav"},-15\n{WL:.4f},{TOTAL:.4f},{AUD / "music_fight.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-5\n')
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)
    print('wheel', WL, 'fight', FL, 'total', TOTAL)
