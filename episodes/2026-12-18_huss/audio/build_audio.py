"""Huss: build narration, music and SFX (all self-made with ohm_synth.py), then call the OHM mix.

    python3 episodes/2026-12-18_huss/audio/build_audio.py

Built scene by scene (house rule 11): SHOTS lists the shots that exist so far, in order.
Inputs : audio/vo_proc/<id>.wav (ElevenLabs Ohm voice, trimmed, x1.12) + engine/episodes/huss/vo_cues.js
Outputs: audio/narration.wav, audio/music_town.wav, audio/sfx_bed.wav, audio/mix.wav
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-18_huss'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

SHOTS = [('shot01', 3.8)]                       # (cue table key, shot length) — add shots as they are approved
OFF = {}; acc = 0.0
for k, d in SHOTS: OFF[k] = acc; acc += d
TOTAL = acc
N = int(TOTAL * S.SR)


def blank(n=N):
    return np.zeros(n, dtype=np.float32)


def build_narration():
    js = ROOT / 'engine/episodes/huss/vo_cues.js'
    cues = json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))
    out = blank()
    for shot, _ in SHOTS:
        for c in cues[shot]:
            S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), OFF[shot] + c['t'])
    (AUD / 'vo_cues.json').write_text(json.dumps(cues, ensure_ascii=False, indent=1))
    return out


def seq(t0, t1, bpm, fn, spb=4):
    dt = 60 / bpm / spb; i = 0
    while t0 + i * dt < t1 - 1e-6:
        fn(i, t0 + i * dt); i += 1


def music_town(length):
    """Bright, curious 'magic town' theme: 112 BPM, F - C - Dm - Bb. Plucked arpeggios + soft pad, light drums
    come in on 'ทุกคนเกิดมา'. Used for the happy intro (scenes 1-4)."""
    out = blank(int(length * S.SR))
    bpm = 112; bar = 4 * 60 / bpm
    prog = [(41, [65, 69, 72]), (36, [64, 67, 72]), (38, [62, 65, 69]), (34, [62, 65, 70])]
    for b in range(int(length / bar) + 1):
        root, ch = prog[b % 4]
        S.place(out, S.pad(ch, bar + 0.4, 1500) * 0.35, b * bar)
    K, H = S.kick(0.35, 120, 45, 0.7), S.hat()
    def step(i, t):
        b = int((t + 1e-6) // bar); root, ch = prog[b % 4]; s = i % 16
        arp = [ch[0], ch[1], ch[2], ch[1] + 12 if s % 8 == 6 else ch[2] + 5]
        S.place(out, S.pluck(arp[s % 4] + 12, 0.22, 4200) * (0.32 if s % 2 == 0 else 0.22), t)
        if t >= 0.95:                                   # drums join on the second phrase
            if s % 8 == 0: S.place(out, K, t, 0.55)
            if s % 4 == 2: S.place(out, H, t, 0.22)
            if s % 16 == 0: S.place(out, S.bass(root, 0.4, 500, 1.2) * 0.4, t)
    seq(0, length, bpm, step)
    return S.fade(out, 0.3, 0.4)


def sfx_bed():
    out = blank()
    o = OFF['shot01']
    S.place(out, S.magic_sweep(1.2) * 0.6, o + 0.0)        # drone starts: sparkle of magic over the town
    S.place(out, S.whoosh(0.9, 300, 2200) * 0.35, o + 0.2)  # flying down
    for k, t in enumerate([1.3, 2.0, 2.6, 3.1]):            # little magic glows as people come into view
        S.place(out, S.bell(1320 * (1.12 ** k), 0.7) * 0.18, o + t)
    S.place(out, S.shimmer(1.0, 2600) * 0.3, o + 2.0)       # 'พลังวิเศษ'
    return out


def main():
    S.write(AUD / 'narration.wav', build_narration())
    S.write(AUD / 'music_town.wav', music_town(TOTAL + 0.5))
    S.write(AUD / 'sfx_bed.wav', sfx_bed())
    (AUD / 'music_cues.csv').write_text(f"# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{AUD / 'music_town.wav'},-14\n")
    (AUD / 'sfx.csv').write_text(f"# time,file,volume_db\n0,{AUD / 'sfx_bed.wav'},-5\n")
    subprocess.check_call([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'),
                           '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                           '--sfx', str(AUD / 'sfx.csv'), '--tail', '0.3', '--out', str(AUD / 'mix.wav')])


if __name__ == '__main__':
    main()
