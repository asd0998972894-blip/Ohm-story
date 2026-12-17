"""คลาสที่อ่อนแอที่สุดในโลก: full-episode audio. Narration (channel voice) + self-made music that changes mood per
scene + SFX on the key beats, then one OHM mix (ducking, -14 LUFS).

    python3 episodes/2026-12-17_weakest_class_dragon/audio/build_full.py

Scene lengths and cue times come from engine/episodes/weakest_class_dragon/vo_cues.js (DUR, CUES); event times
mirror the shotNN.js files (same formulas), so change them together.
Outputs audio/full/{narration,music}.wav, sfx/*.wav, sfx.csv, music_cues.csv -> audio/full/mix.wav
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build_audio as B          # noqa: E402  (shared sounds: dragon_roar, thunder, sword_ring, hit, scene-1 music/sfx)
S = B.S
ROOT, AUD = B.ROOT, B.AUD
M = json.loads(subprocess.check_output(['node', '-e',
    f"import('{(ROOT / 'engine/episodes/weakest_class_dragon/vo_cues.js').as_posix()}').then(m=>console.log(JSON.stringify({{c:m.CUES,d:m.DUR}})))"]))
CUES, DUR = M['c'], M['d']
SHOTS = [f'shot{n:02d}' for n in range(1, 16)]
OFF = {}; _t = 0.0
for s in SHOTS: OFF[s] = _t; _t += DUR[s]
TOTAL = _t
cue = lambda shot, i: next(c for c in CUES[shot] if c['id'] == i)


def blank(d): return np.zeros(int(d * S.SR) + 1, dtype=np.float32)


def fade_out(x, sec):
    n = min(len(x), int(sec * S.SR)); x[-n:] *= np.linspace(1, 0, n) ** 1.5; return x


# ---------------------------------------------------------------- music building blocks
def arp(out, t0, t1, chords, bpm, gain=0.3, bright=2600, step=0.5, octave=12):
    beat = 60 / bpm; i = 0; t = t0
    while t < t1:
        ch = chords[int((t - t0) / (beat * 4)) % len(chords)]
        notes = ch + [ch[1] + octave]
        S.place(out, S.pluck(notes[i % len(notes)] + octave, beat * 1.2, bright), t, gain); i += 1; t = t0 + i * beat * step


def pads(out, t0, t1, chords, bpm, gain=0.45, cut=1600, bass_gain=0.4):
    beat = 60 / bpm; k = 0
    while t0 + k * beat * 4 < t1:
        ch = chords[k % len(chords)]; tt = t0 + k * beat * 4
        S.place(out, S.pad(ch, beat * 4.4, cut), tt, gain)
        if bass_gain: S.place(out, S.bass(ch[0] - 12, beat * 3.6, 380, 1.2), tt, bass_gain)
        k += 1


def drums(out, t0, t1, bpm, gain=0.5, snare=True, hats=True, toms=False):
    beat = 60 / bpm; i = 0
    while t0 + i * beat < t1:
        t = t0 + i * beat
        if i % 2 == 0: S.place(out, S.kick(0.4, 120, 45), t, gain)
        elif snare: S.place(out, S.snare(0.22), t, gain * 0.6)
        if hats: S.place(out, S.hat(0.05), t + beat / 2, gain * 0.35)
        if toms and i % 4 == 3: S.place(out, S.tom(90, 0.3), t + beat / 2, gain * 0.6)
        i += 1


def melody(out, t0, notes, bpm, gain=0.35, kind='bell'):
    beat = 60 / bpm; t = t0
    for m, l in notes:
        if m is not None:
            snd = S.bell(S.mtof(m), beat * l * 1.6) if kind == 'bell' else S.brass([m], beat * l * 0.95, 2200)
            S.place(out, snd, t, gain)
        t += beat * l


def finish(out, dur, tail=1.0, rv=(1.4, 0.25)):
    x = S.reverb(out, *rv)[: int((dur + tail) * S.SR)]
    return fade_out(S.norm(x, 0.9), tail + 0.2)


C_MAJ = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]           # C Am F G
A_MIN = [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]]           # Am F C G
D_MIN = [[38, 41, 45], [34, 38, 41], [31, 34, 38], [33, 37, 40]]           # Dm Bb Gm A
HERO = [[38, 41, 45], [34, 38, 41], [36, 40, 43], [33, 37, 40]]            # Dm Bb C A
WARM = [[43, 47, 50], [40, 43, 47], [36, 40, 43], [38, 42, 45]]            # G Em C D


def m_hopeful(dur, start_bright=True):
    out = blank(dur + 2); bpm = 100
    pads(out, 0, dur, C_MAJ, bpm, 0.4, 1800, 0.3)
    arp(out, 0, dur, C_MAJ, bpm, 0.22, 3000)
    melody(out, 60 / bpm * 4, [(76, 1), (79, 1), (81, 2), (79, 1), (76, 1), (74, 2), (72, 1), (74, 1), (76, 2)], bpm, 0.18)
    return finish(out, dur)


def m_guild(dur):
    out = blank(dur + 2); bpm = 92
    pads(out, 0, dur, C_MAJ, bpm, 0.45, 1600, 0.25)
    arp(out, 0, dur, C_MAJ, bpm, 0.16, 2600, step=1)
    melody(out, 60 / bpm * 2, [(72, 2), (76, 2), (79, 3), (77, 1), (76, 2), (74, 2), (79, 4)], bpm, 0.2)
    S.place(out, S.shimmer(2.0, 2500, 40, seed=5), dur - 3.0, 0.25)
    return finish(out, dur)


def m_reveal(dur, dim, reveal):
    """Scene 4: the hopeful pad stumbles at the crystal glitch, silence at the class reveal, then sad piano."""
    out = blank(dur + 2.5); bpm = 70
    hop = blank(dim + 1.0); pads(hop, 0, dim + 0.8, C_MAJ, 92, 0.4, 1600, 0.2); hop = fade_out(hop, 0.6)
    S.place(out, hop, 0)
    S.place(out, S.pad([45, 48, 51], 1.6, 900) * np.linspace(1, 0, int(1.6 * S.SR) + 0)[: len(S.pad([45, 48, 51], 1.6, 900))], dim + 0.5, 0.25)  # sour chord
    t = reveal + 0.9; beat = 60 / bpm
    piano = [(57, 1), (60, 1), (64, 2), (62, 1), (60, 1), (59, 2), (57, 1), (55, 1), (57, 4)]
    for k, ch in enumerate(A_MIN * 2):
        if t + k * beat * 4 > dur + 1: break
        S.place(out, S.pad(ch, beat * 4.4, 900), t + k * beat * 4, 0.3)
    tt = t
    for m, l in piano:
        S.place(out, S.pluck(m + 12, beat * l * 1.8, 1400), tt, 0.4); tt += beat * l
    return finish(out, dur, 1.2, (1.8, 0.35))


def m_sad_resolve(dur):
    out = blank(dur + 2); bpm = 72; beat = 60 / bpm
    pads(out, 0, dur, A_MIN, bpm, 0.35, 1000, 0.25)
    t = 0.3
    for m, l in [(64, 1), (62, 1), (60, 2), (57, 2), (60, 1), (62, 1), (64, 2), (69, 2), (67, 4)]:
        S.place(out, S.pluck(m + 12, beat * l * 1.8, 1400), t, 0.38); t += beat * l
    S.place(out, S.tom(55, 0.6), dur - 2.4, 0.4); S.place(out, S.tom(55, 0.6), dur - 1.6, 0.5); S.place(out, S.rumble_rise(1.4), dur - 1.5, 0.35)
    return finish(out, dur, 1.0, (1.6, 0.3))


def m_mystery(dur, drums_at):
    out = blank(dur + 2); bpm = 110
    pads(out, 0, dur, [[38, 41, 45], [37, 41, 44]], 60, 0.45, 700, 0.35)
    for k in range(int(dur / 1.3)):
        S.place(out, S.bell(S.mtof([74, 77, 81, 76][k % 4]), 1.6), 0.4 + k * 1.3, 0.12)
    beat = 60 / bpm; i = 0
    while drums_at + i * beat < dur:
        t = drums_at + i * beat
        S.place(out, S.tom(60 if i % 2 else 50, 0.45), t, 0.55); S.place(out, S.kick(0.4, 110, 40), t, 0.4 if i % 2 == 0 else 0)
        i += 1
    S.place(out, S.rumble_rise(1.2), drums_at - 1.1, 0.5)
    return finish(out, dur)


def m_tension(dur):
    out = blank(dur + 2); bpm = 128; beat = 60 / bpm
    pads(out, 0, dur, D_MIN, bpm / 2, 0.38, 900, 0.4)
    i = 0
    while i * beat < dur:
        t = i * beat
        S.place(out, S.tom(55 if i % 2 == 0 else 62, 0.3), t, 0.5)
        S.place(out, S.tom(70, 0.2), t + beat / 2, 0.3)
        if i % 4 == 0: S.place(out, S.brass([38, 45], beat * 1.5, 1800), t, 0.3)
        i += 1
    return finish(out, dur)


def m_adventure(dur):
    out = blank(dur + 2); bpm = 124
    ch = [[38, 42, 45], [36, 40, 43], [43, 47, 50], [38, 42, 45]]           # D C G D (mixolydian adventure)
    pads(out, 0, dur, ch, bpm, 0.3, 1600, 0.45)
    arp(out, 0, dur, ch, bpm, 0.2, 3200)
    drums(out, 0, dur, bpm, 0.5, toms=True)
    melody(out, 60 / bpm * 4, [(74, 1), (76, 1), (78, 2), (81, 2), (79, 1), (78, 1), (76, 2), (74, 4)], bpm, 0.24, 'brass')
    return finish(out, dur)


def m_levelup(dur, lv):
    out = blank(dur + 2); bpm = 124
    ch = [[38, 42, 45], [36, 40, 43], [43, 47, 50], [45, 49, 52]]
    pads(out, 0, dur, ch, bpm, 0.32, 1400 + 0, 0.4)
    arp(out, 0, lv, ch, bpm, 0.16, 2400, step=0.25)                          # fast arpeggio climbing into the level-up
    S.place(out, S.rumble_rise(lv - 0.2), 0.2, 0.4)
    drums(out, lv, dur, bpm, 0.55, toms=True)
    S.place(out, S.fanfare(), lv, 0.55)
    melody(out, lv + 1.0, [(78, 1), (81, 1), (86, 3), (85, 1), (83, 1), (81, 3)], bpm, 0.22, 'brass')
    return finish(out, dur)


def m_dark(dur):
    out = blank(dur + 2); bpm = 80; beat = 60 / bpm
    pads(out, 0, dur, [[33, 36, 40], [34, 37, 41], [31, 34, 38], [33, 36, 40]], bpm, 0.5, 600, 0.55)
    for k in range(int(dur / (beat * 2)) + 1):
        S.place(out, S.tom(45, 0.8), k * beat * 2, 0.6); S.place(out, S.brass([33, 40], beat * 1.4, 1200), k * beat * 4, 0.3)
    return finish(out, dur)


def m_hero(dur, build=0.0, big_at=None):
    out = blank(dur + 2); bpm = 96; beat = 60 / bpm
    pads(out, 0, dur, HERO, bpm, 0.42, 1500, 0.45)
    i = 0
    while i * beat < dur:
        t = i * beat; g = 0.35 + 0.3 * min(1, (t / dur) + build)
        S.place(out, S.tom(55 if i % 2 == 0 else 49, 0.5), t, g)
        if build > 0.4: S.place(out, S.tom(66, 0.3), t + beat / 2, g * 0.6)
        i += 1
    melody(out, beat * 2, [(62, 2), (65, 1), (69, 3), (67, 1), (65, 1), (64, 2), (65, 1), (67, 1), (69, 4)], bpm, 0.3 + 0.1 * build, 'brass')
    if big_at is not None: S.place(out, S.rumble_rise(1.2), big_at - 1.2, 0.5)
    return finish(out, dur)


def m_finale(dur, hit_t, dark_t, fall_t, loot_t):
    out = blank(dur + 2); bpm = 96; beat = 60 / bpm
    # peak until the hit, then only a low drone; the warm theme rises under the loot
    pk = blank(hit_t + 1.5); pads(pk, 0, hit_t + 1.2, HERO[:1], bpm, 0.5, 1600, 0.5); S.place(out, fade_out(pk, 1.0), 0)
    S.place(out, S.pad([38, 45, 50], fall_t - hit_t + 1.0, 500), hit_t + 0.6, 0.35)
    S.place(out, S.rumble_rise(1.0), fall_t - 1.0, 0.4)
    w = blank(dur - loot_t + 2); pads(w, 0, dur - loot_t + 1, WARM, 84, 0.42, 1800, 0.35)
    melody(w, 0.3, [(74, 1), (79, 1), (83, 2), (81, 1), (79, 1), (78, 2), (79, 4)], 84, 0.28)
    S.place(out, w, loot_t - 0.6)
    S.place(out, S.fanfare(), loot_t, 0.6)
    return finish(out, dur, 0.8)


def m_ending(dur):
    out = blank(dur + 2); bpm = 84
    pads(out, 0, dur, WARM, bpm, 0.45, 1800, 0.4)
    arp(out, 0, dur, WARM, bpm, 0.14, 2600)
    melody(out, 60 / bpm * 2, [(74, 2), (79, 2), (83, 3), (81, 1), (79, 2), (78, 2), (76, 2), (78, 2), (79, 4), (83, 2), (86, 2), (88, 4), (86, 4)], bpm, 0.26)
    drums(out, dur * 0.55, dur, bpm, 0.32, snare=True, hats=False)
    return finish(out, dur, 1.5)


# ---------------------------------------------------------------- per-scene event times (mirror the shots)
def T(shot, i, add=0.0): return cue(shot, i)['t'] + add


def scene_music():
    s4 = 'shot04'; dim, reveal = 0.6, T(s4, 's04b', 1.25)
    eyes6 = T('shot06', 's06b', 1.3)
    lv9 = T('shot09', 's09a', 2.05)
    hit14, dark14 = 0.15, T('shot14', 's14b', 1.7)
    fall14 = T('shot14', 's14c', 2.9); loot14 = T('shot14', 's14c', 4.0 - 0.1 + 0.35)
    return {
        'shot01': B.music_scene01(DUR['shot01']), 'shot02': m_hopeful(DUR['shot02']), 'shot03': m_guild(DUR['shot03']),
        'shot04': m_reveal(DUR['shot04'], dim, reveal), 'shot05': m_sad_resolve(DUR['shot05']),
        'shot06': m_mystery(DUR['shot06'], eyes6), 'shot07': m_tension(DUR['shot07']), 'shot08': m_adventure(DUR['shot08']),
        'shot09': m_levelup(DUR['shot09'], lv9), 'shot10': m_dark(DUR['shot10']), 'shot11': m_hero(DUR['shot11'], 0.0),
        'shot12': m_hero(DUR['shot12'], 0.35), 'shot13': m_hero(DUR['shot13'], 0.8, big_at=DUR['shot13']),
        'shot14': m_finale(DUR['shot14'], hit14, dark14, fall14, loot14), 'shot15': m_ending(DUR['shot15']),
    }


def scene_sfx():
    W = S.whoosh; roar = B.dragon_roar; ui = lambda: S.norm(S.place(S.bell(2093, 0.5) * 0.5, S.bell(3136, 0.4) * 0.4, 0.05), 0.7)
    row = lambda: S.norm(S.tick() * 1.0, 0.5)
    ev = {s: [] for s in SHOTS}
    ev['shot01'] = [(t, n, x, db) for t, n, x, db in B.sfx_scene01()]
    for h in [T('shot02', 's02b', 0.2), T('shot02', 's02b', 1.0), T('shot02', 's02c', 0.3)]:
        ev['shot02'] += [(h, 'awaken', S.magic_sweep(1.2), -10), (h + 0.2, 'shim', S.shimmer(1.2, 2600, 30, seed=int(h * 10)), -14)]
    ev['shot02'].append((0.0, 'crane', W(2.5, 200, 900, 1.0), -16))
    c3 = T('shot03', 's03b', -0.2)
    ev['shot03'] += [(c3 + 1.1, 'crystal', S.magic_sweep(1.4), -8), (c3 + 1.2, 'chime', S.ding(), -14)]
    s4r = T('shot04', 's04b', 1.25)
    ev['shot04'] += [(0.5, 'glitch', S.zap(0.9, seed=6), -14), (0.9, 'dim', S.thud(0.6), -10), (s4r, 'reveal_hit', S.impact(1.2, 0.5), -12), (s4r, 'ui', ui(), -12)]
    ev['shot04'] += [(s4r + 0.2 + k * 0.28, f'row{k}', row(), -18) for k in range(8)]
    c5 = T('shot05', 's05c', -0.25)
    ev['shot05'] += [(0.2, 'wind', S.highpass(S.lowpass(S.noise(4.0), 900), 200) * np.linspace(0.2, 1, int(4 * S.SR) + 1)[: int(4 * S.SR)], -22), (c5 + 1.0, 'gate_rumble', S.rumble_rise(2.0), -14)]
    e6 = T('shot06', 's06b', 1.3)
    ev['shot06'] += [(0.4, 'golem_rise', S.rumble_rise(1.8), -9), (2.2, 'golem_growl', S.growl(1.4), -8), (0.6, 'stones', S.crunch(4), -14),
                     (e6, 'analyze', S.magic_sweep(1.2), -7), (e6 + 0.75, 'scan', W(1.0, 3000, 600, 2.0), -12), (e6 + 1.65, 'core_on', S.zap(0.8, seed=2), -14), (e6 + 1.85, 'ui', ui(), -10)]
    for k, t0 in enumerate([0.3, 3.0, 5.7]):
        slam = t0 + 0.62 * 1.5
        ev['shot07'] += [(t0 + 0.1, f'warn{k}', S.pop(900, 600, 0.12), -16), (slam - 0.42, f'dodge{k}', W(0.35, 500, 3500), -11), (slam, f'slam{k}', S.impact(1.4, 1.0), -4), (slam + 0.05, f'debris{k}', S.crunch(3), -12)]
    ev['shot08'] += [(0.2, 'leap', W(0.6, 300, 2500), -11), (0.85, 'stab', B.hit(2.0), -5), (0.88, 'crit', S.zap(0.7, seed=8), -10), (1.3, 'crumble', S.crunch(6), -8), (1.8, 'xp', S.shimmer(1.0, 3000, 30, seed=3), -14),
                     (2.62, 'slash', W(0.25, 800, 5000), -9)] + [(2.85 + k * 0.1, f'pop{k}', S.pop(500 + k * 120, 1200 + k * 150, 0.1), -10) for k in range(3)] + [
                     (4.4, 'bat', S.screech(0.7), -14), (4.85, 'step', W(0.25, 600, 3000), -12), (5.1, 'slash2', W(0.25, 900, 5500), -9), (5.15, 'pop_bat', S.pop(700, 1500, 0.12), -10), (6.4, 'xp2', S.shimmer(2.0, 2600, 60, seed=7), -13)]
    lv = T('shot09', 's09a', 2.05)
    ev['shot09'] += [(0.2, 'charge', S.rumble_rise(lv - 0.2), -12), (lv, 'burst', S.impact(1.2, 0.6), -9), (lv, 'chime', S.ding(), -6), (lv + 0.05, 'sparkle', S.shimmer(1.6, 3000, 60, seed=11), -10),
                     (T('shot09', 's09b', 1.75), 'skill', S.magic_sweep(1.3), -8), (T('shot09', 's09b', 1.75), 'ui', ui(), -9)]
    c10a, c10b = T('shot10', 's10b', -0.2), T('shot10', 's10c', -0.15)
    ev['shot10'] += [(0.0, 'eruption', S.rumble_rise(2.4), -7), (2.35, 'roar', roar(2.4), -4), (1.6, 'wings', W(1.2, 100, 700, 1.0), -10),
                     (c10a, 'flyby', W(2.6, 150, 1200, 1.0), -8), (c10b + 1.4, 'roar2', roar(2.2), -3), (c10b, 'thunder', B.thunder(3.0), -10)]
    c11 = T('shot11', 's11c', -0.15)
    ev['shot11'] += [(0.0, 'wind', S.highpass(S.lowpass(S.noise(3.0), 800), 150), -24), (1.3, 'thunder', B.thunder(2.6), -12), (c11 + 0.2, 'roar', roar(2.6), -4), (c11 + 0.4, 'thunder2', B.thunder(3.0), -9)]
    w12 = T('shot12', 's12b', 0.35); core12 = T('shot12', 's12b', 1.0)
    ev['shot12'] += [(0.5, 'eyes', S.magic_sweep(1.2), -8), (2.5, 'scan', W(1.5, 3500, 500, 2.0), -10), (w12, 'ui', ui(), -10), (core12, 'core', S.zap(1.0, seed=4), -11), (core12 + 0.15, 'lock', S.pop(1200, 1800, 0.1), -10)] + [
                     (w12 + 0.2 + k * 0.38, f'row{k}', row(), -18) for k in range(5)]
    ev['shot13'] += [(0.35, 'breath', S.highpass(S.noise(1.6), 200) * S.adsr(int(1.6 * S.SR), 0.1, 0.2, 0.8, 0.4), -8), (0.4, 'roar', roar(1.8), -6), (1.1, 'dash', W(0.35, 500, 4000), -9),
                     (1.2, 'fire_hit', S.impact(1.0, 0.6), -10), (2.95, 'leap', W(1.6, 200, 3000, 1.2), -7), (2.95, 'charge', S.magic_sweep(2.0), -8), (4.5, 'rise', S.rumble_rise(2.0), -10)]
    dark14 = T('shot14', 's14b', 1.7); fall14 = T('shot14', 's14c', 2.9); loot14 = T('shot14', 's14c', 4.25)
    ev['shot14'] += [(0.15, 'hit', B.hit(2.5), -2), (0.15, 'crit', S.zap(1.2, seed=12), -7), (0.2, 'roar_pain', roar(2.0), -6)] + [(0.4 + k * 0.45, f'crack{k}', S.zap(0.5, seed=20 + k), -14) for k in range(5)] + [
                     (dark14 - 0.2, 'power_down', S.whoosh(1.2, 2000, 150, 1.5), -10), (fall14 - 1.2, 'groan', S.growl(1.2), -10), (fall14, 'crash', S.impact(2.0, 1.4), -2), (fall14, 'crash_boom', S.kick(1.6, 60, 25), -6), (fall14 + 0.2, 'debris', S.crunch(8), -10),
                     (loot14, 'loot_ui', ui(), -7)] + [(loot14 + 0.35 + k * 0.38, f'item{k}', S.ding() if k in (0, 2) else row(), -12 if k in (0, 2) else -16) for k in range(6)]
    ev['shot15'] += [(0.0, 'wind', S.highpass(S.lowpass(S.noise(6.0), 700), 150) * np.linspace(1, 0.4, int(6 * S.SR) + 1)[: int(6 * S.SR)], -26), (T('shot15', 's15c', 1.2), 'sparkle', S.shimmer(1.5, 2600, 40, seed=15), -16)]
    return ev


def main():
    d = AUD / 'full'; (d / 'sfx').mkdir(parents=True, exist_ok=True)
    nar = blank(TOTAL + 1)
    for s in SHOTS:
        for c in CUES[s]: S.place(nar, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), OFF[s] + c['t'])
    S.write(d / 'narration.wav', nar[: int(TOTAL * S.SR)])
    mus = blank(TOTAL + 2)
    for s, x in scene_music().items():
        S.place(mus, x, OFF[s] - (0.0 if s == 'shot01' else 0.05))
    S.write(d / 'music.wav', fade_out(mus[: int(TOTAL * S.SR)], 1.5))
    rows = []
    talk = [(OFF[s] + c['t'], OFF[s] + c['t'] + c['d']) for s in SHOTS for c in CUES[s]]
    for s, lst in scene_sfx().items():
        for t, name, snd, db in lst:
            t_abs, t_end = OFF[s] + t, OFF[s] + t + min(1.5, len(snd) / S.SR)
            if any(a < t_end and t_abs < b for a, b in talk): db -= 4      # keep the narration clear over big SFX
            f = d / 'sfx' / f'{s}_{name}.wav'; S.write(f, snd); rows.append(f'{OFF[s] + t:.3f},{f.as_posix()},{db}')
    (d / 'sfx.csv').write_text('# time_sec,file,volume_db\n' + '\n'.join(rows) + '\n')
    (d / 'music_cues.csv').write_text(f'# start,end,file,volume_db\n0,{TOTAL:.3f},{(d / "music.wav").as_posix()},-14\n')
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(d / 'narration.wav'),
                    '--music-cues', str(d / 'music_cues.csv'), '--sfx', str(d / 'sfx.csv'), '--tail', '0', '--out', str(d / 'mix.wav')], check=True)
    print('OK', d / 'mix.wav', f'{TOTAL:.2f}s')
    print('offsets', {k: round(v, 2) for k, v in OFF.items()})


if __name__ == '__main__':
    main()
