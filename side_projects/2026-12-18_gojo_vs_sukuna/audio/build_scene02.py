"""Scene 2 music + SFX (code-synthesised with ohm_synth; owned by us, commercial use OK).
Run:  python3 side_projects/2026-12-18_gojo_vs_sukuna/audio/build_scene02.py  -> audio/scene02.wav (16 s)
Event times below are ANIMATION times from scene02.js; R() converts them to real time (hit-stops)."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../../../.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S

DUR, SR = 16.0, S.SR
STOPS = [(7.8, 0.12), (10.5, 0.08), (13.35, 0.12), (13.72, 0.06)]
def R(t):
    return t + sum(d for s, d in STOPS if t > s)
mus = np.zeros(int((DUR + 3) * SR), np.float32); sfx = np.zeros_like(mus)
put = lambda buf, x, t, g=1.0: S.place(buf, x, t, g)

# ---- music: same 150 bpm D-minor fight groove as scene 1 (continues on the beat), heavier drums
b = 60 / 150
riff = [38, 38, 41, 38, 43, 38, 41, 36, 38, 38, 41, 43, 45, 43, 41, 40]
for i in range(int(DUR / (b / 2)) + 1):
    t = i * b / 2; step = i % 8
    if step in (0, 3, 6) or (i % 16 == 14): put(mus, S.kick(0.4, 140, 42), t, 0.9)
    if step == 4: put(mus, S.snare(0.25), t, 0.6)
    put(mus, S.hat(0.05, open_=(step == 7)), t, 0.2)
    put(mus, S.bass(riff[i % 16], b / 2 * 0.95, cut=550), t, 0.45)
    if i % 16 == 0: put(mus, S.tom(90, 0.5), t, 0.6); put(mus, S.tom(70, 0.6), t + b * 0.5, 0.6); put(mus, S.tom(55, 0.7), t + b, 0.6)
for t, ch in [(0, [50, 53, 57]), (R(4.45), [50, 53, 57, 62]), (R(7.8), [52, 55, 59, 64]), (R(10.5), [50, 53, 57, 62]), (R(13.35), [53, 57, 60, 65])]:
    put(mus, S.brass(ch, 1.0), t, 0.35)
put(mus, S.pad([50, 57, 62, 65], 7.0, cut=1400), R(8.3), 0.25)          # rising tension under the wall run
put(mus, S.rumble_rise(1.5), R(12.0), 0.35)
mus = S.reverb(mus, 1.2, 0.16)[: len(mus)]
env = np.ones(len(mus), np.float32)
for hit in (R(7.8), R(13.35)):                                           # duck music at the big hits
    a, c = int((hit - 0.08) * SR), int((hit + 0.4) * SR); env[a:c] = np.minimum(env[a:c], np.linspace(0.2, 1, c - a))
a, c = int(R(14.6) * SR), int(DUR * SR); env[a:c] = np.minimum(env[a:c], np.linspace(1, 0.45, c - a))  # settle for the eyes
mus *= env

# ---- sfx
def blocked(t, g=1.0):            # fist stopped by Infinity: whoosh + soft "wub" + shimmer tick
    put(sfx, S.whoosh(0.16, 800, 3500, 2), t - 0.08, 0.35 * g)
    put(sfx, S.sine(S.glide(320, 120, 0.25), 0.25) * S.env_exp(int(0.25 * SR), 0.08), t, 0.5 * g)
    put(sfx, S.bell(2200, 0.3), t, 0.12 * g)
put(sfx, S.whoosh(1.2, 2500, 400, 1.2), 0.4, 0.35)                       # Gojo floating down
put(sfx, S.thud(0.4), 1.6, 0.3)
put(sfx, S.crunch(2), 1.5, 0.3)
put(sfx, S.whoosh(0.3, 400, 3000, 1.5), 1.95, 0.7)                        # dash
for i in range(8): blocked(R(2.25 + i * 0.26), 0.9)
put(sfx, S.whoosh(0.3, 300, 2500, 1.2), R(4.3), 0.6); blocked(R(4.45), 1.4)
put(sfx, S.magic_sweep(0.8), R(4.47), 0.4)                                # INFINITY title
put(sfx, S.whoosh(0.5, 600, 2000, 1), R(4.9), 0.5)                        # backflip
put(sfx, S.thud(0.3), R(5.3), 0.4)
put(sfx, S.whoosh(0.3, 500, 4000, 1.5), R(5.45), 0.7); blocked(R(5.62), 1.3)
for i in range(6): blocked(R(5.95 + i * 0.24), 1.0)
put(sfx, S.whoosh(0.2, 500, 5000, 2), R(7.68), 0.6)
put(sfx, S.impact(1.8, 1.4), R(7.8), 1.0); put(sfx, S.thud(0.6), R(7.8), 0.8)   # gut punch
put(sfx, S.impact(1.4, 1.0), R(8.05), 0.85); put(sfx, S.crunch(5), R(8.06), 0.55)  # into the wall
for s in np.arange(8.5, 10.0, 0.185): put(sfx, S.thud(0.18), R(s), 0.22)  # wall-run steps
for s in np.arange(11.1, 12.8, 0.185): put(sfx, S.thud(0.18), R(s), 0.22)
put(sfx, S.whoosh(0.25, 500, 4000, 1.5), R(10.05), 0.6); blocked(R(10.2), 1.2)
put(sfx, S.impact(1.2, 1.0), R(10.5), 0.85)
put(sfx, S.impact(1.2, 0.9), R(10.72), 0.8); put(sfx, S.crunch(4), R(10.73), 0.5)
put(sfx, S.whoosh(0.4, 300, 2500, 1.2), R(12.85), 0.6)
put(sfx, S.zap(0.25, seed=8), R(12.98), 0.45); put(sfx, S.whoosh(0.15, 5000, 800, 2), R(12.98), 0.5)  # blink out
put(sfx, S.zap(0.2, seed=9), R(13.2), 0.45)                                # blink in
put(sfx, S.impact(1.6, 1.3), R(13.35), 1.0)
put(sfx, S.whoosh(0.35, 2500, 400, 1.5), R(13.37), 0.6)
put(sfx, S.impact(2.2, 1.6), R(13.72), 1.0); put(sfx, S.crunch(8), R(13.73), 0.65); put(sfx, S.thud(0.7), R(13.72), 0.8)
for i in range(8): put(sfx, S.thud(0.25), R(13.9) + i * 0.16, 0.25)       # rubble falling
put(sfx, S.rumble_rise(1.2), R(14.8), 0.4); put(sfx, S.hiss(1.0), R(14.9), 0.15)   # red eyes in the dark

mix = (mus * 0.55 + sfx * 0.9)[: int(DUR * SR)]
mix = S.soft_clip(mix / (np.max(np.abs(mix)) + 1e-9) * 1.1, 1.3) * 0.89
out = os.path.join(HERE, 'scene02.wav'); S.write(out, mix.astype(np.float32)); print('wrote', out)
