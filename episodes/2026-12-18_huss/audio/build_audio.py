"""Huss: build narration, music and SFX (all self-made with ohm_synth.py), then call the OHM mix.

    python3 episodes/2026-12-18_huss/audio/build_audio.py

SHOTS lists every shot in order (all 7 scenes).
Inputs : audio/vo_proc/<id>.wav (ElevenLabs Ohm voice, trimmed, x1.12) + engine/episodes/huss/vo_cues.js
Outputs: audio/narration.wav, audio/music_full.wav, audio/sfx_bed.wav, audio/mix.wav
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-18_huss'
AUD = EP / 'audio'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

SHOTS = [('shot01', 3.8), ('shot02', 1.8), ('shot03', 1.7), ('shot04', 2.0),   # (cue table key, shot length)
         ('shot05', 3.3), ('shot06', 4.0), ('shot07', 7.2)]
OFF = {}; acc = 0.0
for k, d in SHOTS: OFF[k] = acc; acc += d
TOTAL = acc
N = int(TOTAL * S.SR)


BARRAGE = [3.9 + i * 0.18 for i in range(8)]      # same times as engine/episodes/huss/shot07.js


def repitch(x, f):
    """Shift pitch (and length) by factor f with simple resampling."""
    n = int(len(x) / f)
    return np.interp(np.arange(n) * f, np.arange(len(x)), x).astype(np.float32)


def blank(n=N):
    return np.zeros(n, dtype=np.float32)


def build_narration():
    js = ROOT / 'engine/episodes/huss/vo_cues.js'
    cues = json.loads(subprocess.check_output(['node', '-e', f"import('{js.as_posix()}').then(m=>console.log(JSON.stringify(m.CUES)))"]))
    out = blank()
    for shot, _ in SHOTS:
        for c in cues[shot]:
            S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), OFF[shot] + c['t'])
    x1 = S.read(AUD / 'vo_proc' / 'x1.wav')
    for i, t in enumerate(BARRAGE):                    # scene 7: Huss barrage, like the reference clip's rapid 'ฮัส!'
        out_ = repitch(x1, [1.0, 1.06, 0.95, 1.1, 0.98, 1.04, 0.92, 1.08][i])
        S.place(out, out_ * (0.8 if i else 0.9), OFF['shot07'] + t)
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


def music_sad(length):
    """Scene 5 'แต่ผม... ได้ ฮัส': the fun stops. Slow, soft Dm pad with a few lonely low notes."""
    out = blank(int(length * S.SR))
    S.place(out, S.pad([50, 53, 57], length, 900) * 0.3, 0)
    for k, (m, t) in enumerate([(62, 0.3), (60, 1.1), (57, 1.9)]):
        S.place(out, S.pluck(m, 1.2, 1400) * 0.18, t)
    return S.fade(out, 0.2, 0.6)


def music_funny(length):
    """Scenes 6-7: bouncy, cheeky 'prank' theme. 128 BPM, C - G - Am - F, oom-pah bass + staccato plucks."""
    out = blank(int(length * S.SR))
    bpm = 128; bar = 4 * 60 / bpm
    prog = [(36, [60, 64, 67]), (31, [59, 62, 67]), (33, [60, 64, 69]), (29, [60, 65, 69])]
    mel = [72, None, 76, 79, None, 76, 74, None, 72, 74, 76, None, 79, None, 77, 76]
    K, H, C = S.kick(0.3, 130, 50, 0.8), S.hat(), S.clap()
    def step(i, t):
        b = int((t + 1e-6) // bar); root, ch = prog[b % 4]; s = i % 8
        if s in (0, 4): S.place(out, S.bass(root if s == 0 else root + 7, 0.18, 700, 1.4) * 0.45, t)
        if s in (2, 6):
            for m in ch: S.place(out, S.pluck(m, 0.12, 2600) * 0.12, t)
        m = mel[i % 16]
        if m is not None: S.place(out, S.pluck(m + (2 if b % 4 == 2 else 0), 0.16, 4800) * 0.2, t)
        if s == 0: S.place(out, K, t, 0.5)
        if s == 4: S.place(out, C, t, 0.25)
        if s % 2 == 1: S.place(out, H, t, 0.15)
    seq(0, length, bpm, step, spb=2)
    return S.fade(out, 0.05, 0.8)


def music_full():
    """Whole clip on one track: town theme (scenes 1-4) -> stops on 'แต่ผม...' -> sad pad (scene 5)
    -> funny theme from the first real Huss hit (scenes 6-7)."""
    out = blank(int((TOTAL + 0.5) * S.SR))
    t5, t6 = OFF['shot05'], OFF['shot06']
    town = music_town(t5 + 0.25)
    town[int((t5 - 0.05) * S.SR):] *= np.linspace(1, 0, len(town) - int((t5 - 0.05) * S.SR))
    S.place(out, town, 0)
    S.place(out, music_sad(t6 - t5 + 0.2), t5 + 0.1)
    S.place(out, music_funny(TOTAL - t6 + 0.5 - 0.95), t6 + 0.95)
    return out


def sfx_bed():
    out = blank()
    o = OFF['shot01']
    S.place(out, S.magic_sweep(1.2) * 0.6, o + 0.0)        # drone starts: sparkle of magic over the town
    S.place(out, S.whoosh(0.9, 300, 2200) * 0.35, o + 0.2)  # flying down
    for k, t in enumerate([1.3, 2.0, 2.6, 3.1]):            # little magic glows as people come into view
        S.place(out, S.bell(1320 * (1.12 ** k), 0.7) * 0.18, o + t)
    S.place(out, S.shimmer(1.0, 2600) * 0.3, o + 2.0)       # 'พลังวิเศษ'
    o = OFF['shot02']                                        # fire guy lights up
    S.place(out, S.whoosh(0.5, 200, 1500) * 0.35, o + 0.8); S.place(out, S.roar(0.9) * 0.3, o + 0.95)
    o = OFF['shot03']                                        # water girl's rings
    S.place(out, S.water_blast(1.0) * 0.35, o + 0.8)
    o = OFF['shot04']                                        # flyer takes off
    S.place(out, S.whoosh(0.8, 300, 3200) * 0.45, o + 0.5); S.place(out, S.shimmer(0.8, 3000) * 0.2, o + 0.6)
    o = OFF['shot05']                                        # weak little puff, then the joke
    S.place(out, S.whoosh(0.3, 600, 1400) * 0.15, o + 2.22)
    S.place(out, S.sad_trombone() * 0.3, o + 2.8)
    o = OFF['shot06']                                        # first real Huss: air blast hits the fire guy
    S.place(out, S.whoosh(0.35, 500, 3500) * 0.45, o + 0.96); S.place(out, S.pop() * 0.4, o + 1.26)
    S.place(out, S.boing() * 0.35, o + 1.3); S.place(out, S.thud(0.4) * 0.4, o + 2.7)
    o = OFF['shot07']
    for t in (0.89, 1.24, 2.46):                             # Huss hits
        S.place(out, S.whoosh(0.35, 500, 3500) * 0.45, o + t)
    S.place(out, S.pop() * 0.35, o + 1.19); S.place(out, S.boing() * 0.3, o + 1.6)  # water girl, flyer
    S.place(out, S.thud(0.4) * 0.45, o + 2.1)               # flyer hits the road
    S.place(out, S.impact(1.2, 0.6) * 0.35, o + 2.81); S.place(out, S.shimmer(1.0, 2800) * 0.3, o + 2.81)  # everybody
    for t in BARRAGE:
        S.place(out, S.whoosh(0.25, 600, 3800) * 0.25, o + t)
    for k in range(6):                                       # people tumbling down laughing
        S.place(out, S.thud(0.3) * 0.18, o + 5.35 + k * 0.08)
    S.place(out, S.magic_sweep(1.4) * 0.35, o + 5.4)        # camera flies up
    return out


def main():
    S.write(AUD / 'narration.wav', build_narration())
    S.write(AUD / 'music_full.wav', music_full())
    S.write(AUD / 'sfx_bed.wav', sfx_bed())
    (AUD / 'music_cues.csv').write_text(f"# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{AUD / 'music_full.wav'},-14\n")
    (AUD / 'sfx.csv').write_text(f"# time,file,volume_db\n0,{AUD / 'sfx_bed.wav'},-5\n")
    subprocess.check_call([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'),
                           '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                           '--sfx', str(AUD / 'sfx.csv'), '--tail', '0.3', '--out', str(AUD / 'mix.wav')])


if __name__ == '__main__':
    main()
