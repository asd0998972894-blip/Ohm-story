"""Scene 1 music + SFX, synthesised from code (ohm_synth, owned by us, commercial use OK).
Run from repo root:  python3 side_projects/2026-12-18_gojo_vs_sukuna/audio/build_scene01.py
Writes audio/scene01.wav (48 kHz mono, 16 s)."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../../../.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S

DUR = 16.0
SR = S.SR
mus = np.zeros(int((DUR + 3) * SR), np.float32)
sfx = np.zeros_like(mus)
put = lambda buf, x, t, g=1.0: S.place(buf, x, t, g)

HIT, KICK, LAND = 11.15, 12.45, 12.85

# ---- music
# part 1 (0-8.4): dark drone in D minor + heartbeat + distant taiko
put(mus, S.pad([38, 45, 50, 53], 8.8, cut=900), 0.0, 0.55)
put(mus, S.pad([26, 38], 8.8, cut=300), 0.0, 0.6)
for t in np.arange(0.8, 8.4, 0.9):          # heartbeat
    put(mus, S.kick(0.35, 90, 40), t, 0.45); put(mus, S.kick(0.3, 80, 38), t + 0.22, 0.3)
for t in [2.6, 4.4, 5.65, 6.6, 7.0]:          # taiko on the cuts
    put(mus, S.tom(70, 0.8), t, 0.7)
put(mus, S.pad([50, 53, 57, 62], 2.6, cut=2400), 5.65, 0.25)   # Sukuna tension layer
put(mus, S.rumble_rise(1.2), 6.1, 0.5)

# part 2 (9.2-16): fight groove, 150 bpm, D minor riff with brass stabs
bpm = 150; b = 60 / bpm
riff = [38, 38, 41, 38, 43, 38, 41, 36]
t0 = 9.2
for i in range(int((DUR - t0) / (b / 2))):
    t = t0 + i * b / 2
    if t > DUR: break
    step = i % 8
    if step in (0, 3, 6): put(mus, S.kick(0.4, 140, 42), t, 0.85)
    if step in (4,): put(mus, S.snare(0.25), t, 0.55)
    put(mus, S.hat(0.05), t, 0.18)
    put(mus, S.bass(riff[i % 8], b / 2 * 0.95, cut=500), t, 0.45)
    if i % 16 == 0: put(mus, S.tom(90, 0.5), t, 0.6); put(mus, S.tom(60, 0.7), t + b, 0.6)
for t, ch in [(9.2, [50, 53, 57]), (HIT, [50, 53, 57, 62]), (LAND, [48, 52, 55, 60]), (14.6, [50, 53, 57, 62])]:
    put(mus, S.brass(ch, 0.9), t, 0.35)
put(mus, S.pad([50, 57, 62, 65], 4.0, cut=1600), 12.0, 0.25)
mus = S.reverb(mus, 1.3, 0.18)[: len(mus)]
# drop the music out for a beat at the clash (makes the hit land harder)
env = np.ones(len(mus), np.float32)
a, c = int((HIT - 0.12) * SR), int((HIT + 0.35) * SR)
env[a:c] = np.linspace(0.15, 1, c - a)
mus *= env

# ---- sfx
put(sfx, S.whoosh(0.5, 250, 2500), 0.3, 0.25)
put(sfx, S.whoosh(0.35, 600, 3500, 2), 3.45, 0.5)            # blindfold pulled
put(sfx, S.magic_sweep(1.0), 3.55, 0.6)                       # eyes open
put(sfx, S.shimmer(1.6, 2600, 50, seed=4), 3.7, 0.4)
put(sfx, S.crunch(2), 6.5, 0.35)                               # neck crack
put(sfx, S.impact(1.4, 0.8), 7.3, 0.8); put(sfx, S.roar(1.2), 7.3, 0.45)   # aura burst
put(sfx, S.impact(1.0, 0.6), 8.55, 0.7); put(sfx, S.impact(1.0, 0.6), 8.85, 0.7)
put(sfx, S.impact(1.8, 1.2), 9.2, 0.95); put(sfx, S.gong(2.5), 9.2, 0.35)
put(sfx, S.whoosh(0.5, 300, 4000, 1.2), 10.55, 0.8)           # leap
put(sfx, S.impact(2.2, 1.6), HIT, 1.0); put(sfx, S.thud(0.6), HIT, 0.8)
put(sfx, S.crunch(6), HIT + 0.05, 0.5)                         # glass
put(sfx, S.zap(1.0, seed=5), HIT + 0.05, 0.45)                 # energy grinding
put(sfx, S.whoosh(0.3, 500, 5000, 2), 12.2, 0.7)
put(sfx, S.impact(1.2, 1.0), KICK, 0.85)
put(sfx, S.whoosh(0.45, 2000, 300, 1.5), KICK + 0.02, 0.6)     # falling
put(sfx, S.impact(2.4, 1.8), LAND, 1.0); put(sfx, S.thud(0.8), LAND, 0.9); put(sfx, S.crunch(8), LAND + 0.03, 0.6)
for i in range(10):                                            # rubble settling
    put(sfx, S.thud(0.25) * 0.4, LAND + 0.3 + i * 0.17 + 0.05 * np.sin(i * 3), 0.35)
put(sfx, S.crunch(3), 14.3, 0.3)                               # Sukuna climbing out
put(sfx, S.rumble_rise(1.0), 15.0, 0.35)

mix = mus * 0.55 + sfx * 0.9
mix = mix[: int(DUR * SR)]
fade = int(0.4 * SR); mix[:fade] *= np.linspace(0, 1, fade)
mix = S.soft_clip(mix / (np.max(np.abs(mix)) + 1e-9) * 1.1, 1.3) * 0.89
out = os.path.join(HERE, 'scene01.wav')
S.write(out, mix.astype(np.float32))
print('wrote', out)
