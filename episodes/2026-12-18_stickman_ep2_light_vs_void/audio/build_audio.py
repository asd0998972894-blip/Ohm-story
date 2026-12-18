"""Stickman Battle EP2 (LIGHT vs VOID): music + SFX, all self-made with ohm_synth.py, then the OHM mix.

    python3 episodes/2026-12-18_stickman_ep2_light_vs_void/audio/build_audio.py

Built scene by scene like battle.html. Done so far: scene 1 (hook, 0-3 s).
No narration in this format (action only), so a silent narration track is passed to ohm_mix.py.
Beat times mirror battle.html (B): change both together.
Outputs: audio/music.wav, audio/sfx_bed.wav, audio/mix.wav
"""
import subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
AUD = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

TOTAL = 3.0
B = dict(eyeW=0.3, eyeV=0.6, burst=0.95, title=1.15)


def blank(sec=TOTAL):
    return np.zeros(int(sec * S.SR), dtype=np.float32)


# ================================================================ music
def music():
    out = blank()
    # scene 1 hook: dark drone under the glowing eyes, then the epic Am pad after the aura burst
    S.place(out, S.pad([33, 45, 52], 1.1, 500) * 0.7, 0.0)
    S.place(out, S.kick(0.9, 90, 30), B['burst'], 1.0)
    S.place(out, S.pad([45, 52, 57, 60], TOTAL - B['burst'], 1300) * 0.45, B['burst'])
    S.place(out, S.bass(33, TOTAL - B['burst'], 300), B['burst'], 0.5)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = blank()
    P = lambda x, t, g=1.0: S.place(out, x, t, g)
    P(S.shimmer(0.7, 3200, 24, seed=1), B['eyeW'], 0.45)                 # WHITE's eyes open: bright sparkle
    P(S.whoosh(0.5, 2500, 150, 1.2), B['eyeV'], 0.5)                     # VOID's eyes open: falling suck-in
    P(S.rumble_rise(B['burst'] - B['eyeV']), B['eyeV'], 0.55)            # the void pulls in light
    P(S.impact(1.6, 1.3), B['burst'], 1.0); P(S.magic_sweep(1.2), B['burst'], 0.6)
    P(S.shimmer(1.4, 2600, 50, seed=2), B['burst'], 0.5); P(S.zap(1.8, seed=4), B['burst'] + 0.05, 0.25)  # seam crackle
    for t in (B['title'], B['title'] + 0.15, B['title'] + 0.3): P(S.thud(), t, 0.6)
    return S.norm(out, 0.9)


def main():
    S.write(AUD / 'music.wav', music())
    S.write(AUD / 'sfx_bed.wav', sfx_bed())
    S.write(AUD / 'silence.wav', blank(max(0.5, TOTAL - 1.5)))  # ohm_mix adds a 1.5 s tail
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{AUD / "music.wav"},-14\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-8\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-4', '--out', str(AUD / 'mix.wav')], check=True)


if __name__ == '__main__':
    main()
