"""คลาสที่อ่อนแอที่สุดในโลก: build narration, music and SFX (all self-made with ohm_synth) per scene, then mix.

    python3 episodes/2026-12-17_weakest_class_dragon/audio/build_audio.py [scene numbers...]   e.g. 1  (default: all built)

Inputs : audio/vo_proc/<id>.wav (channel voice, trimmed, x1.12) + engine/episodes/weakest_class_dragon/vo_cues.js
Outputs: audio/sceneNN/{narration,music,sfx_bed}.wav + sfx.csv -> audio/sceneNN/mix.wav (OHM mix: ducking, -14 LUFS)
Beat times mirror engine/episodes/weakest_class_dragon/shotNN.js; change them together.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-17_weakest_class_dragon'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

CUES = json.loads(subprocess.check_output(['node', '-e',
    f"import('{(ROOT / 'engine/episodes/weakest_class_dragon/vo_cues.js').as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))


def blank(dur):
    return np.zeros(int(dur * S.SR), dtype=np.float32)


def narration(shot, dur):
    out = blank(dur)
    for c in CUES[shot]:
        S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), c['t'])
    return out


# ---------------------------------------------------------------- shared sounds
def dragon_roar(dur=2.4):
    """Huge creature roar: low growling saw with a falling pitch + breathy noise + crackle, big reverb."""
    tt = S.t_(dur)
    f = 70 + 45 * np.sin(np.pi * np.clip(tt / dur, 0, 1) ** 0.6) * (1 + 0.05 * np.sin(2 * np.pi * 9 * tt))
    voice = S.saw(f, dur) * (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 17 * tt))) + 0.5 * S.square(f * 1.5, dur, 0.3)
    voice = S.bandpass(voice, 420, 0.8) * 1.4 + S.lowpass(voice, 260)
    breath = S.bandpass(S.noise(dur), 1100, 0.7) * 0.5
    x = (voice + breath) * S.adsr(len(tt), 0.18, 0.2, 0.85, 0.7)
    x = S.soft_clip(x * 1.6, 2.2)
    return S.norm(S.reverb(x, 2.0, 0.4, 3500), 0.95)


def thunder(dur=3.0):
    out = blank(dur)
    S.place(out, S.highpass(S.noise(0.12), 1500) * S.env_exp(int(0.12 * S.SR), 0.03) * 0.8, 0)
    S.place(out, S.lowpass(S.noise(dur), 300) * S.env_exp(int(dur * S.SR), 0.7), 0.05)
    return S.norm(S.reverb(out, 2.2, 0.4), 0.9)


def sword_ring(dur=2.0):
    out = S.bell(1760, dur) * 0.6 + S.bell(2637, dur) * 0.4
    S.place(out, S.shimmer(1.0, 3000, 30, seed=4), 0, 0.3)
    return S.norm(S.reverb(out, 1.2, 0.3), 0.8)


def hit(dur=2.5):
    """Trailer hit: impact + low boom + brass stab."""
    out = blank(dur)
    S.place(out, S.impact(1.6, 1.2), 0, 1.0)
    S.place(out, S.kick(1.5, 70, 28) * 0.9, 0)
    S.place(out, S.brass([38, 45, 50], 1.2, 1800) * 0.5, 0)
    return S.norm(S.reverb(out, 1.8, 0.3)[: len(out)], 0.95)


# ---------------------------------------------------------------- scene 1: dark epic hook (D minor, 92 bpm)
def music_scene01(dur=8.1):
    out = blank(dur + 2.0)
    bpm = 92; beat = 60 / bpm
    prog = [(38, [50, 53, 57]), (34, [46, 50, 53]), (31, [43, 46, 50]), (33, [45, 49, 52])]   # Dm Bb Gm A
    # low pad + string-like drone the whole time, swelling into the reveal
    for k, (root, chord) in enumerate(prog * 2):
        t0 = k * beat * 2
        if t0 > dur: break
        S.place(out, S.pad(chord, beat * 2.2, 1400), t0, 0.55)
        S.place(out, S.bass(root, beat * 1.9, 300, 1.4), t0, 0.5)
    # timpani-like toms on every beat, doubled 8ths in the second half
    i, t = 0, 0.0
    while t < dur:
        S.place(out, S.tom(55 if i % 2 == 0 else 49, 0.5), t, 0.55 if t < 4.6 else 0.75)
        if t > 4.6: S.place(out, S.tom(65, 0.3), t + beat / 2, 0.4)
        i += 1; t = i * beat
    # brass ostinato stabs (low) on bar downbeats
    for k in range(0, 6):
        S.place(out, S.brass([38, 45], beat * 0.9, 2000), k * beat * 2, 0.35 + 0.08 * k)
    # rising rumble into the reveal
    S.place(out, S.rumble_rise(1.4), 3.2, 0.6)
    return S.norm(S.reverb(out, 1.6, 0.28)[: int((dur + 0.6) * S.SR)], 0.9)


def sfx_scene01():
    # time, sound, gain (dB)
    return [
        (0.0, 'rumble', S.rumble_rise(1.8), -10),
        (1.05, 'dragon_roar', dragon_roar(2.4), -3),
        (0.35, 'wings', S.whoosh(1.4, 120, 900, 1.2), -9),
        (2.05, 'thunder_far', thunder(2.6), -12),
        (3.5, 'whoosh_cut', S.whoosh(0.35, 600, 4000), -12),
        (4.5, 'hit', hit(2.5), -5),
        (4.5, 'magic', S.magic_sweep(1.2), -9),
        (4.62, 'sword_ring', sword_ring(2.0), -10),
        (5.6, 'whoosh_cut2', S.whoosh(0.35, 500, 3500), -12),
        (5.75, 'thunder', thunder(3.0), -6),
        (5.95, 'dragon_roar2', dragon_roar(2.2), -4),
    ]


SCENES = {1: ('shot01', 8.1, music_scene01, sfx_scene01)}


def build(n):
    shot, dur, music_fn, sfx_fn = SCENES[n]
    d = AUD / f'scene{n:02d}'; (d / 'sfx').mkdir(parents=True, exist_ok=True)
    S.write(d / 'narration.wav', narration(shot, dur))
    S.write(d / 'music.wav', music_fn(dur))
    rows = []
    for t, name, snd, db in sfx_fn():
        S.write(d / 'sfx' / f'{name}.wav', snd); rows.append(f'{t},{(d / "sfx" / f"{name}.wav").as_posix()},{db}')
    (d / 'sfx.csv').write_text('# time_sec,file,volume_db\n' + '\n'.join(rows) + '\n')
    (d / 'music_cues.csv').write_text(f'# start,end,file,volume_db\n0,{dur},{(d / "music.wav").as_posix()},-15\n')
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(d / 'narration.wav'),
                    '--music-cues', str(d / 'music_cues.csv'), '--sfx', str(d / 'sfx.csv'), '--tail', '0', '--out', str(d / 'mix.wav')], check=True)
    print('OK', d / 'mix.wav')


if __name__ == '__main__':
    for n in (map(int, sys.argv[1:]) if len(sys.argv) > 1 else SCENES):
        build(n)
