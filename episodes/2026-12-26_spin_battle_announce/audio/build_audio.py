"""Spin Battle announcement: narration + music + SFX (all self-made with ohm_synth.py), then the OHM mix.
Beat times come from engine/episodes/spin_battle_announce/vo_cues.js."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
AUD = Path(__file__).resolve().parent; ROOT = AUD.parents[2]
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402
js = (ROOT / 'engine/episodes/spin_battle_announce/vo_cues.js').as_posix()
C = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import * as m from '{js}';console.log(JSON.stringify({{VO:m.VO,B:m.B,S:m.SCENES}}))"]))
B, SC = C['B'], C['S']; TOTAL = SC[-1]; N = int(TOTAL * S.SR)
blank = lambda: np.zeros(N, dtype=np.float32)


def seq(out, t0, t1, bpm, fn):
    dt = 15 / bpm
    for i in range(int(np.ceil((t1 - t0) / dt - 1e-6))): fn(i, t0 + i * dt)


def music():
    out = blank(); K, H, Cl, Sn = S.kick(), S.hat(), S.clap(), S.snare()
    prog = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    def show(g):                                              # game show, 120 BPM
        def f(i, t):
            s = i % 16; root, ch = prog[(i // 16) % 4]
            if s % 4 == 0: S.place(out, K, t, 0.8 * g)
            if s % 4 == 2: S.place(out, H, t, 0.35 * g)
            if s in (4, 12): S.place(out, Cl, t, 0.45 * g)
            if s % 2 == 0: S.place(out, S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.42 * g)
            S.place(out, S.pluck(ch[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.15)
        return f
    ap = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
    def fight(i, t):                                          # action, 150 BPM
        s = i % 16; root, ch = ap[(i // 16) % 4]
        if s % 4 == 0: S.place(out, K, t, 0.9)
        if s in (4, 12): S.place(out, Sn, t, 0.55)
        S.place(out, H, t, 0.22)
        if s % 2 == 0: S.place(out, S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900, 2.2), t, 0.5)
        if s == 0: S.place(out, S.brass(ch, 0.35, 2200), t, 0.28)
    def build(i, t):                                          # tension before "see you in the arena"
        k = i / 24
        if i % 4 == 0: S.place(out, K, t, 0.8)
        S.place(out, S.tom(130 - 50 * k, 0.2), t, 0.2 + 0.3 * k)
    seq(out, 0.0, SC[1], 120, show(1)); seq(out, SC[1], B['signDrop'], 120, show(0.6)); seq(out, B['signLand'] + 0.4, SC[2], 120, show(0.7))
    seq(out, SC[2], B['spin'], 120, show(1)); seq(out, B['fight'], B['one'], 150, fight)
    for j, ch in enumerate([[60, 64, 67], [65, 69, 72]]): S.place(out, S.pad(ch, 1.5, 1600) * 0.4, B['champ'] + 0.9 + j * 0.75)
    seq(out, SC[3], SC[4], 120, show(0.85)); S.place(out, S.pad([45, 52, 57], 2.9, 900) * 0.45, SC[4]); seq(out, SC[4] + 0.2, B['meet'] - 0.15, 120, build)
    seq(out, B['meet'] + 0.05, TOTAL - 0.75, 150, fight); S.place(out, S.brass([57, 60, 64, 69], 0.6, 2600), TOTAL - 0.72, 0.5)
    out[-int(0.12 * S.SR):] *= np.linspace(1, 0, int(0.12 * S.SR)); return S.norm(out, 0.8)


def sfx():
    out = blank(); P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    P(S.whoosh(0.6, 300, 3000), 0.0, -8); P(S.pop(), 0.95, -12); P(S.impact(1.2, 0.8), B['ten1'], -8); P(S.ding(), B['ten1'] + 0.05, -14)
    P(S.pop(), 4.7, -13); P(S.whoosh(0.45, 2500, 300), B['signDrop'], -10); P(S.impact(1.2, 0.9), B['signLand'], -6)
    for d in (0.35, 0.85, 1.35): P(S.thud(), B['fix'] + d, -8); P(S.ding(), B['fix'] + d, -20)
    P(S.pop(), 9.3, -12); P(S.pop(), B['ten'], -10); tk = blank(); S.place(tk, S.ticks(B['spin'] - 0.1, B['fight'] + 0.2, B['fight'] + 0.5), 0); out[:] += tk * 10 ** (-15 / 20)
    P(S.impact(1.2, 0.9), B['fight'] + 0.3, -6)
    for i, t in enumerate((12.0, 12.2, 12.36, 12.52, 12.66, 12.8, 12.94, 13.07, 13.2)): P(S.pop(420 + i * 60, 900 + i * 110), t, -11); (i % 3 == 0) and P(S.thud(), t, -11)
    P(S.fanfare(), B['champ'], -8); P(S.shimmer(), B['champ'] + 0.1, -14)
    P(S.whoosh(0.5, 300, 2200), SC[3], -10); P(S.pop(700, 1400), B['open'], -7); P(S.whoosh(0.3, 600, 2600), B['open'] + 0.1, -16); P(S.pop(700, 1400), B['tap'], -5); P(S.ding(), B['tap'] + 0.08, -14)
    P(S.shimmer(), B['tuesday'], -17); P(S.pop(), B['tuesday'], -12)
    for i in range(3): P(S.pop(500 + 120 * i, 1100 + 150 * i), B['sign'] + 0.25 + 0.25 * i, -10)
    P(S.pop(), B['only'], -10); P(S.pop(), B['who'], -12); P(S.rumble_rise(1.0), B['meet'] - 1.05, -14); P(S.impact(1.8, 1.2), B['meet'] + 0.1, -4); P(S.gong(), B['meet'] + 0.1, -13); P(S.pop(), 28.35, -11)
    return S.norm(out, 0.9)


subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-voice/scripts/ohm_vo_prep.py'), str(AUD)], check=True)
nar = blank()
for v in C['VO']: S.place(nar, S.read(AUD / 'vo_proc' / f"{v['id']}.wav"), v['t'])
S.write(AUD / 'narration.wav', nar); S.write(AUD / 'music.wav', music()); S.write(AUD / 'sfx_bed.wav', sfx())
(AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made)\n0,{TOTAL},{AUD / "music.wav"},-15\n'); (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-5\n')
subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tp', '-3', '--out', str(AUD / 'mix.wav')], check=True)
