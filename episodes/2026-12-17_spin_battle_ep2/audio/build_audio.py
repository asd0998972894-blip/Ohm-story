"""Spin Battle EP2: build narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-17_spin_battle_ep2/audio/build_audio.py

Every beat time is read from engine/episodes/spin_battle_ep2/beats.js, so picture and sound cannot drift apart.
Needs audio/vo_proc/*.wav (make them with .claude/skills/ohm-voice/scripts/ohm_vo_prep.py <this folder>).
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
AUD = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

js = ROOT / 'engine/episodes/spin_battle_ep2/beats.js'
D = json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify({{W:m.W,F:m.F,EV:m.EV,CUES:m.CUES}})))"]))
W, F, EV, CUES = D['W'], D['F'], D['EV'], D['CUES']
WL, FL = W['end'], F['end']
N = int((WL + FL) * S.SR)
RED = [W['start'][k] + W['red'][k] for k in range(5)]
NAB = [W['start'][k] + W['nabil'][k] for k in range(5)]


def build_narration():
    out = np.zeros(N, dtype=np.float32)
    for shot, off in (('wheel_split', 0.0), ('fight', WL)):
        for c in CUES[shot]:
            S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), off + c['t'])
    (AUD / 'vo_cues.json').write_text(json.dumps(CUES, ensure_ascii=False, indent=1))
    return out


# ================================================================ extra sounds for this episode
def meow(dur=0.45, f0=620):
    f = np.concatenate([np.linspace(f0, f0 * 1.7, int(dur * 0.4 * S.SR)), np.linspace(f0 * 1.7, f0 * 0.9, int(dur * S.SR) - int(dur * 0.4 * S.SR))])
    x = S.saw(f, dur); n = len(x); x = S.bandpass(x, 1500, 1.2) + 0.3 * S.bandpass(x, 3000, 2)
    return S.norm(S.fade(x * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.6, 0.02, 0.06), 0.8)


def clock_tick(hi=True):
    x = np.zeros(int(0.16 * S.SR), dtype=np.float32); f = 1900 if hi else 1300
    b = S.sine(np.full(len(x), f), 0.16)[:len(x)]; return S.norm(b * S.env_exp(len(b), 0.02) + 0.4 * S.highpass(S.noise(0.16)[:len(b)], 3000) * S.env_exp(len(b), 0.006), 0.8)


def time_stop(dur=1.3):
    """everything winds down: falling tone + low boom"""
    g = S.saw(S.glide(900, 45, dur), dur); g = S.lowpass(g, 1800) * np.linspace(1, 0.1, len(g))
    out = np.zeros(int(2.2 * S.SR), dtype=np.float32); S.place(out, g, 0, 0.6); S.place(out, S.impact(1.4, 0.9), 0.0, 0.7); return S.norm(S.reverb(out, 1.4, 0.35), 0.85)


def bat_hit():
    out = np.zeros(int(0.5 * S.SR), dtype=np.float32); S.place(out, S.pluck(81, 0.12, 6000), 0, 0.9); S.place(out, S.snare(0.12), 0, 0.5); S.place(out, S.thud(0.35), 0, 0.8); return S.norm(out, 0.9)


def scratch():
    out = np.zeros(int(0.4 * S.SR), dtype=np.float32)
    for i in range(3): S.place(out, S.whoosh(0.09, 3000, 6500, 2), i * 0.07, 0.8)
    return S.norm(out, 0.8)


def chair_crash():
    out = np.zeros(int(1.0 * S.SR), dtype=np.float32); S.place(out, S.impact(0.9, 0.7), 0, 0.8)
    for i, t in enumerate((0, 0.05, 0.11, 0.2, 0.33)): S.place(out, S.tom(420 - i * 45, 0.12), t, 0.75 - i * 0.1)
    S.place(out, S.crunch(3), 0.01, 0.6); return S.norm(out, 0.9)


# ================================================================ music
def seq(t0, t1, bpm, fn):
    dt = 60 / bpm / 4; i = 0
    while t0 + i * dt < t1 - 1e-6:
        fn(i, t0 + i * dt); i += 1


def music_wheel():
    """Game-show groove, 120 BPM. Goes dark for the legendary time stop, tense for the last wheel, then builds into FIGHT!"""
    out = np.zeros(int(WL * S.SR), dtype=np.float32)
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    K, H, C, Ho = S.kick(), S.hat(), S.clap(), S.hat(open_=True)
    # opening: a real beat from second 0 (hook), then a roll into the split
    def intro(i, t):
        s = i % 16
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 2 == 0: S.place(out, S.bass(45 if i < 32 else 41, 0.2), t, 0.42)
        if s in (4, 12): S.place(out, C, t, 0.4)
        if s % 2: S.place(out, H, t, 0.28)
    S.place(out, S.brass([57, 60, 64], 0.5, 2400), 0.0, 0.4); seq(0.0, 4.4, 120, intro)
    for j, k in enumerate(np.linspace(0, 1, 22)): S.place(out, S.snare(0.12) * (0.15 + 0.5 * k), 4.4 + j * (1.2 / 22))
    def groove(i, t):
        bar = i // 16; s = i % 16; root, chord = prog[bar % 4]
        if s % 4 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 2: S.place(out, H, t, 0.35)
        if s in (4, 12): S.place(out, C, t, 0.45)
        if s == 14 and bar % 2: S.place(out, Ho, t, 0.2)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42)
        S.place(out, S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.11 if s % 2 else 0.16)
    def dark(i, t):
        s = i % 16
        if s % 8 == 0: S.place(out, K, t, 0.8)
        if s % 4 == 0: S.place(out, S.bass(45 if (i // 16) % 2 == 0 else 44, 0.4, 400), t, 0.45)
        if s % 4 == 2: S.place(out, H, t, 0.2)
        if s in (0, 3, 6, 11): S.place(out, S.pluck([69, 72, 75, 68][(0, 3, 6, 11).index(s)], 0.35, 1800), t, 0.14)
    seq(5.7, RED[1] - 0.05, 120, groove)
    S.place(out, S.pad([45, 57, 60, 63], NAB[1] - RED[1] + 0.3, 900), RED[1], 0.45); seq(RED[1] + 0.5, NAB[1] - 0.05, 120, dark)
    seq(NAB[1] + 0.5, W['start'][4] - 0.02, 120, groove)
    S.place(out, S.pad([57, 60, 63], W['merge'] - W['start'][4], 900), W['start'][4], 0.4); seq(W['start'][4], NAB[4] - 0.05, 120, dark)
    S.place(out, S.whoosh(NAB[4] - RED[4], 150, 5000, 3), RED[4], 0.2)
    def build(i, t):
        s = i % 16
        if s % 4 == 0: S.place(out, K, t, 0.9); S.place(out, S.bass(45, 0.2, 500), t, 0.4)
        if s % 2: S.place(out, H, t, 0.3)
        if t > W['fight'] - 1.0: S.place(out, S.tom(130 - 40 * (t - W['fight'] + 1.0), 0.2), t, 0.45)
    seq(NAB[4] + 0.6, W['fight'] - 0.02, 120, build)
    S.place(out, S.pad([45, 52, 57], WL - W['fight'], 700), W['fight'] + 0.2, 0.4)
    return S.norm(out, 0.8)


def music_fight():
    """Action 150 BPM, Am - F - G - E. Freezes with the time stop, holds its breath for the chair and the dive, stops at the KO."""
    out = np.zeros(int(FL * S.SR), dtype=np.float32)
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    K, Sn, H = S.kick(0.35, 160, 45), S.snare(), S.hat()
    def part(t0, t1, hard, up=0):
        def step(i, t):
            bar = i // 16; s = i % 16; root, chord = prog[bar % 4]; root += up; chord = [c + up for c in chord]
            if s % 4 == 0: S.place(out, K, t, 0.85)
            if hard and s == 10: S.place(out, K, t, 0.6)
            if s in (4, 12): S.place(out, Sn, t, 0.55)
            if s % 2 == 1 or hard: S.place(out, H, t, 0.25 if s % 2 else 0.15)
            if s % 2 == 0: S.place(out, S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5)
            if s == 0: S.place(out, S.brass(chord, 0.35, 2200), t, 0.28)
            if hard and s % 2 == 0: S.place(out, S.pluck(chord[(s // 2) % 3] + 12, 0.14, 3000), t, 0.13)
            if hard and s in (14, 15): S.place(out, S.tom(90 + 15 * (s - 14), 0.2), t, 0.35)
        seq(t0, t1, 150, step)
    part(0.0, F['freeze'] - 0.03, False)
    S.place(out, S.pad([45, 51, 57, 60], F['resume'] - F['freeze'] + 0.1, 700), F['freeze'], 0.55)            # frozen: drone + heartbeat
    for j in range(5): S.place(out, S.kick(0.4, 90, 38), F['freeze'] + 0.6 + j * 0.75, 0.6)
    part(F['resume'], F['montA'][0], False); part(F['montA'][0], F['bombUp'], True)
    S.place(out, S.pad([44, 50, 56], F['bombThrow'] - F['bombUp'] + 0.4, 900), F['bombUp'], 0.5)               # ultimate charging
    for j in range(12): S.place(out, S.tom(80 + j * 6, 0.2), F['bombUp'] + 0.3 + j * 0.19, 0.25 + j * 0.03)
    part(F['bat13'] - 0.4, F['chairUp'], True)
    S.place(out, S.pad([57, 60, 64, 69], F['chair'] - F['chairUp'], 1500), F['chairUp'], 0.5)                   # the chair rises like a holy sword
    for j, m in enumerate((57, 60, 64, 69, 72)): S.place(out, S.brass([m], 0.3, 2000), F['chairUp'] + j * 0.22, 0.25)
    for i in range(6): S.place(out, S.pluck([60, 63, 59, 62, 58, 57][i], 0.3, 1500), 27.0 + i * 0.4, 0.3)       # dizzy
    S.place(out, S.pad([45, 52], 2.6, 600), 26.7, 0.3)
    part(29.45, F['close'], True)
    S.place(out, S.pad([45, 51, 57], F['wind18'] - F['close'], 800), F['close'], 0.5)
    for j in range(5): S.place(out, S.kick(0.4, 90, 38), F['close'] + 0.1 + j * 0.55, 0.65)
    S.place(out, S.pad([50, 57, 62], F['ko'] - 37.0, 1200), 37.0, 0.4)
    for j in range(16): S.place(out, S.snare(0.1), 37.2 + j * (F['ko'] - 37.3) / 16, 0.12 + j * 0.025)
    # funny loser stroll, then the warm outro
    for i in range(14):
        S.place(out, S.bass([48, 55][i % 2], 0.2, 500), F['sit'] + 0.15 + i * 0.28, 0.4); S.place(out, S.pluck([72, 76, 74, 71][i % 4], 0.2, 2200), F['sit'] + 0.29 + i * 0.28, 0.16)
    t0 = F['outro'] - 0.1; oprog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    for j in range(5):
        ch = oprog[j % 4]; tt = t0 + j * 1.6
        if tt >= FL: break
        S.place(out, S.pad(ch, 1.9, 1500), tt, 0.35); S.place(out, S.kick(), tt, 0.5); S.place(out, S.clap(), tt + 0.8, 0.25)
        for q in range(8): S.place(out, S.pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.2, 0.13)
    k = int(0.35 * S.SR); out[-k:] *= np.linspace(1, 0, k)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = np.zeros(N, dtype=np.float32)
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    P(S.impact(1.0, 0.7), 0.0, -12); P(S.pop(), 0.35, -12); P(S.whoosh(0.4, 300, 2500), 1.55, -14); P(S.impact(0.9, 0.6), 3.4, -12)
    P(S.whoosh(0.6, 300, 2500), W['splitIn'][0], -10)
    big = {('n', 0), ('r', 1), ('r', 4)}
    for k in range(5):
        T = W['start'][k]
        P(S.pop(500, 1000), T, -14); P(S.whoosh(0.3, 600, 3000, 2), T + W['release'] - 0.15, -16)
        tk = np.zeros(N, dtype=np.float32)
        S.place(tk, S.ticks(T + W['release'], RED[k], RED[k] + 1), 0); S.place(tk, S.ticks(T + W['release'] + 0.03, NAB[k], NAB[k] + 1) * 0.8, 0); out += tk * 10 ** (-17 / 20)
        for who, st in (('r', RED[k]), ('n', NAB[k])): P(S.ding(), st, -14); P(S.transform((who, k) in big), st + 0.02, -10 if (who, k) in big else -19 if (who, k) in {('n', 1), ('r', 3)} else -13)
    P(S.splat(), RED[0] + 0.1, -9); P(S.boing(0.5), RED[0] + 0.4, -15); P(S.screech(), NAB[0] + 0.15, -20); P(S.whoosh(0.6, 200, 1500), NAB[0] + 0.1, -13)
    for j in range(8): P(clock_tick(j % 2 == 0), RED[1] + 0.15 + j * 0.13, -13)
    P(S.gong(), RED[1], -10); P(S.shimmer(1.6), RED[1] + 0.1, -12); P(time_stop(), RED[1] + 1.2, -11)
    P(S.whoosh(0.8, 300, 1800, 1.0), NAB[1], -18); P(S.sad_trombone(), NAB[1] + 0.65, -17)   # quiet: the voice says 'wind?' here
    P(S.thud(), RED[2] + 0.35, -8); P(bat_hit(), NAB[2] + 0.2, -12)
    P(meow(), RED[3] + 0.6, -10); P(S.screech(), NAB[3] + 0.15, -13); P(S.whoosh(0.5, 400, 2500, 1.4), NAB[3] + 0.3, -13)
    P(S.rumble_rise(0.8), RED[4], -11); P(S.boing(), NAB[4] + 0.05, -13); P(S.sad_trombone(), NAB[4] + 0.4, -14)
    P(S.whoosh(0.7, 200, 2000, 1.5), W['merge'] - 0.3, -12); P(S.impact(), W['fight'], -6); P(S.gong(), W['fight'], -12)
    # ---- fight
    o = WL; Q = lambda x, t, db: P(x, o + t, db)
    P(S.whoosh(0.6, 200, 1500, 1.2), o + 0.75, -13)
    for i, e in enumerate(EV):
        t, k = e['t'], e['kind']; soft = -3 if F['montA'][0] < t < F['montA'][1] or F['montB'][0] < t < F['montB'][1] else 0
        if k in ('chair', 'bomb') or t in (F['wind18'], F['ko']): continue
        if e.get('dodged'): Q(S.whoosh(0.3, 700, 4000, 2), t - 0.12, -10); Q(S.pop(700, 1500), t + 0.04, -14); continue
        if k == 'bat': Q(S.whoosh(0.2, 600, 3000, 2), t - 0.16, -14); Q(bat_hit(), t, -7 + soft)
        elif k == 'hammer': Q(S.whoosh(0.28, 200, 1400, 1.5), t - 0.24, -12); Q(S.impact(0.9 if e['crit'] else 0.7, 0.8), t, -7 + soft); Q(S.thud(), t, -8 + soft)
        elif k == 'wind': Q(S.whoosh(0.5, 250, 2600, 1.1), t - 0.25, -9 + soft); Q(S.thud(0.3), t, -12)
        elif k == 'eagle': Q(S.screech(0.5), t - 0.3, -15 + soft); Q(S.whoosh(0.3, 500, 3500, 1.6), t - 0.25, -13); Q(scratch(), t, -11)
        elif k == 'bolt': Q(S.magic_sweep(0.5), t - 0.45, -17 + soft); Q(S.zap(0.3), t, -13 + soft)
        elif k == 'cat': Q(meow(0.32, 700 + 40 * (i % 3)), t - 0.24, -12 + soft); Q(scratch(), t, -10)
    # time stop
    for j in range(5): Q(clock_tick(j % 2 == 0), F['clock'] + 0.1 + j * 0.12, -11)
    Q(time_stop(), F['freeze'], -5)
    for j in range(8): Q(clock_tick(j % 2 == 0), F['freeze'] + 0.75 + j * 0.45, -15)
    Q(S.whoosh(0.5, 200, 5000, 1.5), F['resume'] - 0.4, -10); Q(S.gong(1.2), F['resume'], -12)
    # ultimate: charge, throw, jump, boom, landing
    Q(S.rumble_rise(F['bombThrow'] - F['bombUp']), F['bombUp'], -10); Q(S.fanfare()[:int(0.3 * S.SR)], 20.15, -16); Q(S.whoosh(0.5, 300, 2500), F['bombThrow'], -10); Q(S.boing(0.5), 21.6, -14)
    Q(S.impact(2.2, 1.3), F['boom'], -2); Q(S.roar(1.6), F['boom'] + 0.05, -10); Q(S.thud(), F['land'], -8)
    # chair
    Q(S.shimmer(1.1), F['chairUp'] + 0.1, -11); Q(S.whoosh(0.5, 300, 3000, 1.6), F['chairThrow'], -8); Q(chair_crash(), F['chair'], -2); Q(S.boing(0.5), F['chair'] + 0.35, -13); Q(S.thud(0.3), 26.95, -10); Q(S.ding(), 27.0, -14)
    Q(S.whoosh(0.4, 400, 2500), 29.4, -14)
    # last round
    Q(S.whoosh(1.2, 120, 1600, 0.9), F['windUp'] + 0.1, -9); Q(S.whoosh(1.4, 1800, 400, 0.9), F['wind18'] - 0.15, -5); Q(S.impact(1.0, 0.7), F['wind18'], -8); Q(S.thud(), 37.45, -10)
    Q(S.screech(1.1), F['diveUp'] + 0.2, -10); Q(S.whoosh(0.75, 300, 5000, 1.8), F['ko'] - 0.7, -7); Q(S.impact(1.8, 1.1), F['ko'], -3); Q(scratch(), F['ko'], -8); Q(S.impact(1.2, 0.9), F['koLand'], -7); Q(S.gong(), F['ko'] + 0.45, -13)
    Q(S.fanfare(), F['win'], -7); Q(S.sad_trombone(), F['sit'] + 2.7, -12)
    for t, db in ((F['comment'] + 0.1, -13), (F['comment'] + 1.6, -15), (F['you'], -12), (F['follow'], -10), (F['follow'] + 0.95, -14)): Q(S.pop(), t, db)
    Q(meow(0.5, 560), 48.75, -16)
    return out


def main():
    S.write(AUD / 'narration.wav', build_narration()); S.write(AUD / 'music_wheel.wav', music_wheel()); S.write(AUD / 'music_fight.wav', music_fight()); S.write(AUD / 'sfx_bed.wav', S.norm(sfx_bed(), 0.9))
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{WL},{AUD / "music_wheel.wav"},-15\n{WL},{WL + FL},{AUD / "music_fight.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-5\n')
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tp', '-3', '--out', str(AUD / 'mix_raw.wav')], check=True)
    # nothing useful lives above 16 kHz, and those clicks made the AAC encoder overshoot the peak limit
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(AUD / 'mix_raw.wav'), '-af', 'lowpass=f=16000', '-t', str(WL + FL), str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
