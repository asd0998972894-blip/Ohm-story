"""Word City: build narration track, music cues and SFX with the channel's own synth (ohm_synth.py, commercial-safe).

    python3 episodes/2026-12-18_word_city/audio/make_audio.py

Writes audio/narration.wav, audio/music/*.wav, audio/sfx/*.wav, audio/cues.csv, audio/sfx.csv.
Main theme is written to sit close to the user's reference clip: light, bouncy plucks, ~140 BPM (half-time feel),
D minor (i-VI-III-VII), soft kick/hat - composed here from scratch, no samples from the clip.
"""
import sys, subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

A = Path(__file__).resolve().parent
(A / 'music').mkdir(exist_ok=True); (A / 'sfx').mkdir(exist_ok=True)
SR = S.SR

# ---------------- narration timeline (episode seconds) ----------------
VO = [('l01', 0.3), ('l02', 3.5), ('l03', 5.8), ('l04', 8.0), ('l05', 10.8),
      ('l06', 14.7), ('l07', 16.3), ('l08', 20.6), ('l09', 22.1),
      ('l10', 25.2), ('l11', 28.2), ('l12', 31.3),
      ('l13', 34.5), ('l14', 36.9), ('l15', 39.15), ('l16', 41.9), ('l17', 43.75),
      ('l18', 46.6), ('l19', 49.4), ('l20', 50.8), ('l21', 53.4),
      ('l22', 56.9), ('l23', 60.3)]
TOTAL = 65.1
nar = np.zeros(int((TOTAL + 0.5) * SR), dtype=np.float32)
for lid, t in VO:
    x = S.read(str(A / 'vo_proc' / f'{lid}.wav'))
    S.place(nar, x, t)
S.write(str(A / 'narration.wav'), nar)

# ---------------- music helpers ----------------
def chord_notes(root, minor):
    return [root, root + (3 if minor else 4), root + 7]

BPM = 140; BEAT = 60 / BPM; EIGHTH = BEAT / 2
PROG = [(50, True), (46, False), (53, False), (48, False)]     # Dm  Bb  F  C  (one bar each)

def theme(dur, drums=True, bright=3200, soft=False):
    out = np.zeros(int(dur * SR) + SR, dtype=np.float32)
    bar = BEAT * 4; t = 0.0; bi = 0
    pattern = [0, 2, 1, 2, 0, 2, 1, 3]                    # bouncy arpeggio over 8 eighths
    while t < dur:
        root, minor = PROG[bi % 4]; ns = chord_notes(root, minor) + [root + 12]
        for k, idx in enumerate(pattern):
            m = ns[idx] + 12
            S.place(out, S.pluck(m, 0.28, bright) * (0.55 if k % 2 else 0.75), t + k * EIGHTH)
            if not soft and k in (3, 7):                   # little marimba-like answer an octave up
                S.place(out, S.bell(S.mtof(ns[(idx + 1) % 4] + 24), 0.35) * 0.12, t + k * EIGHTH + EIGHTH / 2)
        S.place(out, S.bass(root - 12, BEAT * 1.6, 500) * 0.5, t)
        S.place(out, S.bass(root - 12, BEAT * 0.8, 500) * 0.4, t + BEAT * 2.5)
        S.place(out, S.pad(chord_notes(root, minor), bar, 1400) * (0.18 if soft else 0.12), t)
        if drums:
            for b in range(4):
                if b in (0, 2): S.place(out, S.kick(0.35, 130, 45) * 0.55, t + b * BEAT)
                if b in (1, 3): S.place(out, S.clap(0.2) * 0.22, t + b * BEAT)
                S.place(out, S.hat(0.05) * 0.18, t + b * BEAT + EIGHTH)
        t += bar; bi += 1
    return S.fade(out[: int(dur * SR)], 0.02, 0.6)

def mystery(dur):
    out = np.zeros(int(dur * SR) + SR, dtype=np.float32)
    seq = [(50, True), (55, True), (50, True), (57, False)]          # Dm Gm Dm A
    bar = 60 / 70 * 4; t = 0; i = 0
    while t < dur:
        root, minor = seq[i % 4]; ns = chord_notes(root, minor)
        S.place(out, S.pad(ns, bar + 0.4, 1100) * 0.22, t)
        for k, m in enumerate([ns[0] + 12, ns[2] + 12, ns[1] + 24, ns[2] + 12]):
            S.place(out, S.pluck(m, 0.6, 1600) * 0.35, t + k * bar / 4 + 0.05)
        S.place(out, S.bell(S.mtof(ns[2] + 24), 1.5) * 0.08, t + bar * 0.62)
        t += bar; i += 1
    return S.fade(S.reverb(out, 1.6, 0.3)[: int(dur * SR)], 0.8, 0.8)

def tension(dur):
    out = np.zeros(int(dur * SR) + SR, dtype=np.float32)
    e = 60 / 150 / 2; t = 0; n = 0
    while t < dur:
        k = t / dur
        root = 38 if (n // 16) % 2 == 0 else 41
        S.place(out, S.bass(root, e * 0.9, 700 + 900 * k, 2.0) * (0.45 + 0.3 * k), t)
        if n % 4 == 0: S.place(out, S.kick(0.3, 120, 42) * 0.6, t)
        if n % 8 == 4: S.place(out, S.snare(0.2) * 0.25, t)
        if n % 2 == 1: S.place(out, S.hat(0.04) * (0.1 + 0.15 * k), t)
        if n % 16 == 0: S.place(out, S.pad([root + 12, root + 15, root + 19], e * 16, 1500) * 0.15, t)
        t += e; n += 1
    S.place(out, S.rumble_rise(min(2.5, dur)) * 0.35, max(0, dur - 2.5))
    return S.fade(out[: int(dur * SR)], 0.05, 0.08)

def warm(dur):
    out = np.zeros(int(dur * SR) + SR, dtype=np.float32)
    seq = [(53, False), (48, False), (50, True), (46, False)]         # F C Dm Bb
    bar = 60 / 80 * 4; t = 0; i = 0
    while t < dur:
        root, minor = seq[i % 4]; ns = chord_notes(root, minor)
        S.place(out, S.pad(ns, bar + 0.5, 1300) * 0.2, t)
        S.place(out, S.bass(root - 12, bar * 0.9, 300, 1.0) * 0.3, t)
        for k, m in enumerate([ns[0] + 12, ns[1] + 12, ns[2] + 12, ns[1] + 24, ns[2] + 12, ns[1] + 12]):
            S.place(out, S.bell(S.mtof(m), 1.4) * 0.22, t + k * bar / 6)
        t += bar; i += 1
    return S.fade(S.reverb(out, 1.8, 0.35)[: int(dur * SR)], 0.6, 1.0)

S.write(str(A / 'music/theme.wav'), theme(22.4))
S.write(str(A / 'music/mystery.wav'), mystery(11.6))
S.write(str(A / 'music/tension.wav'), tension(9.4))
S.write(str(A / 'music/warm.wav'), warm(11.2))
S.write(str(A / 'music/theme_end.wav'), theme(9.6, drums=False, bright=2200, soft=True))

# cues: start,end,file,volume_db (music stops for the "เดี๋ยวนะ" gag and right before the shout)
(A / 'cues.csv').write_text('\n'.join([
    '# start,end,file,volume_db',
    '0,22.0,music/theme.wav,-15',
    '22.9,34.4,music/mystery.wav,-15',
    '34.3,43.6,music/tension.wav,-14',
    '45.4,56.6,music/warm.wav,-15',
    '56.4,66.0,music/theme_end.wav,-15',
]) + '\n')

# ---------------- SFX ----------------
def zip_sfx():
    d = 0.28; x = S.sweep_filter(S.noise(d), lambda tt: 1500 + 9000 * tt / d, 3) * (0.6 + 0.4 * (np.sin(2 * np.pi * 60 * S.t_(d)) > 0))
    return S.norm(S.fade(x, 0.005, 0.03), 0.7)

def horn():
    d = 0.5; x = S.square(415, d, 0.5) + S.square(523, d, 0.5) * 0.8
    return S.norm(S.fade(S.lowpass(x, 2500) * S.adsr(int(d * SR), 0.01, 0.05, 0.9, 0.05), 0.005, 0.03), 0.6)

def tire_screech(d=1.0):
    tt = S.t_(d); x = S.bandpass(S.noise(d), 2800, 4) * (0.7 + 0.3 * np.sin(2 * np.pi * 23 * tt))
    x += S.sine(2600 + 300 * np.sin(2 * np.pi * 7 * tt), d) * 0.25
    return S.norm(S.fade(x * S.adsr(int(d * SR), 0.03, 0.2, 0.8, 0.3), 0.005, 0.2), 0.7)

def fall_slide():
    d = 0.7; return S.norm(S.sine(S.glide(1400, 250, d), d) * S.adsr(int(d * SR), 0.01, 0.1, 0.8, 0.15), 0.6)

def tick_train(t0, t1, n):
    out = np.zeros(int((t1 - t0 + 0.2) * SR), dtype=np.float32); tk = S.tick()
    for i in range(n):
        k = i / max(1, n - 1); t = (t1 - t0) * (1 - (1 - k) ** 1.6)
        S.place(out, tk, t, 0.5)
    return out

sfx = {
    'tick': S.tick(), 'pop': S.pop(), 'zip': zip_sfx(), 'horn': horn(), 'screech': tire_screech(), 'thud': S.thud(0.35),
    'fall': fall_slide(), 'shimmer': S.shimmer(1.2, 2200, 30), 'magic': S.magic_sweep(1.2), 'ding': S.ding(),
    'impact': S.impact(1.2, 0.6), 'whoosh': S.whoosh(0.5), 'ticks_fast': tick_train(0, 4.0, 60),
}
for k, x in sfx.items():
    S.write(str(A / f'sfx/{k}.wav'), x)

rows = ['# time,file,volume_db',
        '0.2,sfx/whoosh.wav,-12']
rows += [f'{t:.2f},sfx/tick.wav,-6' for t in (4.0, 4.6, 5.2, 6.2, 7.15, 8.5, 8.85, 9.2)]
rows += ['9.25,sfx/zip.wav,-6', '12.35,sfx/pop.wav,-8',
         '14.5,sfx/whoosh.wav,-12', '16.4,sfx/ticks_fast.wav,-8', '20.45,sfx/pop.wav,-6', '20.6,sfx/fall.wav,-8',
         '29.7,sfx/shimmer.wav,-10',
         '35.2,sfx/thud.wav,-6', '38.0,sfx/horn.wav,-9', '43.75,sfx/impact.wav,-6', '43.75,sfx/whoosh.wav,-8',
         '43.85,sfx/tick.wav,-4', '44.45,sfx/tick.wav,-4', '44.75,sfx/tick.wav,-4', '44.3,sfx/screech.wav,-8', '44.9,sfx/zip.wav,-6',
         '51.2,sfx/magic.wav,-8', '52.2,sfx/shimmer.wav,-8', '53.0,sfx/ding.wav,-8', '52.3,sfx/zip.wav,-10',
         '56.6,sfx/whoosh.wav,-12']
(A / 'sfx.csv').write_text('\n'.join(rows) + '\n')
print('ok', TOTAL)
