"""Spin Battle EP2 (@ก้าว vs เรด): build the narration track, music and SFX bed (all self-made), then call the OHM mix.

    python3 episodes/2026-12-17_spin_battle_ep2/audio/build_audio.py

Inputs : audio/vo_proc/<id>.wav (ElevenLabs channel voice, trimmed, x1.12)
         engine/episodes/spin_battle_ep2/*.js (vo_cues.js and each shot's exported TIMING: the same numbers the picture uses)
Outputs: audio/narration.wav, audio/music.wav, audio/sfx_bed.wav, audio/mix.wav, audio/mix_final.wav (delivery master)
Music and SFX come only from ohm_synth.py (numpy, written for the channel): no samples, no AI music models.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
EP = ROOT / 'episodes/2026-12-17_spin_battle_ep2'
AUD = EP / 'audio'
ENG = ROOT / 'engine'
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

SHOTS = ['intro', 'wheel_split', 'fight', 'outro']


def load_timing():
    js = ("Promise.all([import('./episodes/spin_battle_ep2/vo_cues.js'),"
          + ','.join(f"import('./episodes/spin_battle_ep2/{s}.js')" for s in SHOTS)
          + "]).then(([v,...m])=>{const o={CUES:v.CUES,LEN:v.SHOT_LENGTH};"
          + ''.join(f"o['{s}']=m[{i}].TIMING();" for i, s in enumerate(SHOTS))
          + "console.log(JSON.stringify(o))})")
    return json.loads(subprocess.check_output(['node', '-e', js], cwd=ENG))


TM = load_timing()
LEN = TM['LEN']
OFF = {}; _t = 0.0
for s in SHOTS:
    OFF[s] = _t; _t += LEN[s]
TOTAL = _t
N = int(TOTAL * S.SR)
CUE = {c['id']: dict(c, shot=s) for s in SHOTS for c in TM['CUES'][s]}
def at(cid): c = CUE[cid]; return OFF[c['shot']] + c['t'] + c.get('rv', 0)   # global time of the reveal word
def start(cid): c = CUE[cid]; return OFF[c['shot']] + c['t']

I, W, F, O = OFF['intro'], OFF['wheel_split'], OFF['fight'], OFF['outro']
WT, FT, OT, IT = TM['wheel_split'], TM['fight'], TM['outro'], TM['intro']
MERGE = W + WT['T']['merge']
SLIPS = [F + s for s in FT['SLIPS']]
DOWN = [[F + a, F + b] for a, b in FT['DOWN']]
FTT = {k: F + v for k, v in FT['T'].items()}
OTT = {k: O + v for k, v in OT['T'].items()}


def blank():
    return np.zeros(N, dtype=np.float32)


# ================================================================ narration
def build_narration():
    out = blank()
    for s in SHOTS:
        for c in TM['CUES'][s]:
            S.place(out, S.read(AUD / 'vo_proc' / f"{c['id']}.wav"), OFF[s] + c['t'])
    (AUD / 'vo_cues.json').write_text(json.dumps({'offsets': OFF, 'cues': TM['CUES']}, ensure_ascii=False, indent=1))
    return out


# ================================================================ music (one continuous file, moods change with the story)
def seq(t0, t1, bpm, fn, steps_per_beat=4):
    dt = 60 / bpm / steps_per_beat; i = 0
    while t0 + i * dt < t1 - 1e-6:
        fn(i, t0 + i * dt); i += 1


def music():
    out = blank()
    P = lambda x, t, g=1.0: S.place(out, x, t, g)
    K, H, C, Ho, Sn = S.kick(), S.hat(), S.clap(), S.hat(open_=True), S.snare()
    show = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]       # C G Am F
    fight = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]      # Am F G E
    hero = [(48, [60, 64, 67]), (43, [55, 59, 62]), (45, [57, 60, 64]), (41, [57, 60, 65])]       # C G Am F

    def gameshow(t0, t1, light=False):
        def step(i, t):
            bar = i // 16; s = i % 16; root, chord = show[bar % 4]
            if s % 4 == 0: P(K, t, 0.75)
            if s % 4 == 2: P(H, t, 0.3)
            if s in (4, 12) and not light: P(C, t, 0.42)
            if s == 14 and bar % 2: P(Ho, t, 0.18)
            if s % 2 == 0: P(S.bass(root + (12 if s in (6, 14) else 0), 0.22), t, 0.4)
            if not light or s % 4 == 0: P(S.pluck(chord[(s * 7 // 4) % 3] + 12, 0.18, 2600), t, 0.1 if s % 2 else 0.15)
        seq(t0, t1, 120, step)

    def action(t0, t1, prog, hard):
        def step(i, t):
            bar = i // 16; s = i % 16; root, chord = prog[bar % 4]
            if s % 4 == 0: P(S.kick(0.35, 160, 45), t, 0.85)
            if hard and s == 10: P(S.kick(0.35, 160, 45), t, 0.6)
            if s in (4, 12): P(Sn, t, 0.55)
            if s % 2 == 1 or hard: P(H, t, 0.24 if s % 2 else 0.14)
            if s % 2 == 0: P(S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900 if hard else 700, 2.2), t, 0.5)
            if s == 0: P(S.brass(chord, 0.35, 2200), t, 0.26)
            if hard and s in (14, 15): P(S.tom(90 + 15 * (s - 14), 0.2), t, 0.33)
        seq(t0, t1, 150, step)

    # ---- intro: a hit on the hook line, light groove, riser into Red's landing
    P(S.impact(1.2, 0.5), I + 0.28, 0.5); P(S.pad([60, 64, 67, 72], 2.6, 1600) * 0.45, I + 0.3)
    gameshow(I + 0.3, I + IT['RED_IN'] - 0.6, light=True)
    P(S.riser(1.0, 300, 3000) * 0.5, I + IT['RED_IN'] - 1.0)
    # ---- wheels: the game-show groove until "no rare yet...", tension, then the build into "สู้!"
    gameshow(I + IT['RED_IN'], W + WT['T']['pityWarn'])
    warn, pity = W + WT['T']['pityWarn'], W + WT['T']['pity']
    P(S.pad([57, 60, 63], pity - warn + 0.4, 900) * 0.6, warn)
    def build(i, t):
        s = i % 16
        if s % 4 == 0: P(K, t, 0.9)
        if s % 2 == 1: P(H, t, 0.28)
        if s % 4 == 0: P(S.bass(45, 0.2, 500), t, 0.4)
        if t > MERGE - 1.0: P(S.tom(130 - 40 * ((t - (MERGE - 1.0)) / 1.0), 0.2), t, 0.45)
    seq(pity, MERGE - 0.02, 120, build)
    P(S.riser(MERGE - pity, 150, 4000) * 0.35, pity)
    P(S.pad([45, 52, 57], F - MERGE + 0.4, 700) * 0.35, MERGE + 0.2)
    # ---- fight: action; drops out for both slips (the gag plays alone); harder from round 7
    action(F, SLIPS[0] - 0.05, fight, False)
    action(DOWN[0][1], SLIPS[1] - 0.05, fight, False)
    action(DOWN[1][1], FTT['call'], fight, True)
    # meteor called: no drums, a low pulse and a dark pad until the hit
    call, hit = FTT['call'], FTT['meteorHit']
    P(S.pad([45, 48, 51], hit - call + 0.2, 800) * 0.55, call)
    seq(call, hit - 0.05, 150, lambda i, t: P(S.bass(33, 0.16, 400), t, 0.55 if i % 2 == 0 else 0.3), 2)
    # Kao down: a soft sad pad, then silence for "แต่เดี๋ยวก่อน..."
    P(S.pad([57, 60, 64], 2.4, 1100) * 0.3, F + 47.0); P(S.pad([53, 57, 60], 1.4, 1000) * 0.25, F + 48.9)
    # revive: the heroic part in C major, stops dead on the KO
    rev, ko = FTT['revive'], FTT['ko']
    P(S.brass([60, 64, 67, 72], 0.9, 2600), rev, 0.35)
    action(rev + 0.4, ko - 0.05, hero, True)
    P(S.riser(ko - FTT['jump'], 300, 3500) * 0.4, FTT['jump'])
    # ---- outro: warm after the fanfare (SFX), then a quiet mysterious bed for the "?" and a bright lift on "ติดตาม"
    t0 = O + 1.4
    warm = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    for j in range(4):
        ch = warm[j]; tt = t0 + j * 1.6
        P(S.pad(ch, 1.9, 1500) * 0.32, tt)
        for q in range(8): P(S.pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.2, 0.11)
    dark, fol = OTT['dark'], OTT['follow']
    P(S.pad([57, 64, 71], fol - dark + 0.3, 900) * 0.4, dark)
    for q, m in enumerate([69, 76, 72, 76]): P(S.bell(S.mtof(m), 1.0) * 0.25, dark + 0.2 + q * 0.38)
    P(S.pad([60, 64, 67, 72], TOTAL - fol, 1800) * 0.45, fol)
    for q in range(int((TOTAL - fol) / 0.2)): P(S.pluck([72, 76, 79, 84][q % 4], 0.3, 2400), fol + q * 0.2, 0.1)
    fade_n = int(0.8 * S.SR); out[-fade_n:] *= np.linspace(1, 0, fade_n)
    return S.norm(out, 0.8)


# ================================================================ SFX
def sfx_bed():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    # ---- intro
    P(S.whoosh(0.5, 300, 3000), I + 0.2, -12); P(S.pop(), I + 0.35, -12); P(S.pop(600, 1300), I + 0.7, -14)
    for k in range(5): P(S.thud(0.2) * 0.4, I + IT['KAO_IN'] - 1.5 + k * 0.32, -24)              # footsteps
    P(S.shimmer(0.9, 2400, 30), I + IT['KAO_IN'], -16); P(S.pop(), I + IT['KAO_IN'] + 0.1, -13)
    P(S.whoosh(0.45, 4000, 300, 1.5), I + IT['RED_IN'] - 0.45, -10)                              # Red drops
    P(S.impact(1.4, 1.0), I + IT['RED_IN'], -5); P(S.pop(500, 900), I + IT['RED_IN'] + 0.12, -12)
    # ---- wheels
    rare = {('kao', 3), ('red', 4)}
    for k in range(5):
        P(S.pop(500, 1000), W + WT['BANNER'][k], -14)
        for who, rel, stop, db in (('red', WT['REL_RED'][k], WT['STOP_RED'][k], -17), ('kao', WT['REL_KAO'][k], WT['STOP_KAO'][k], -16)):
            P(S.whoosh(0.3, 600, 3000, 2), W + rel - 0.15, -16)
            tk = np.zeros(N, dtype=np.float32); S.place(tk, S.ticks(W + rel, W + stop, W + stop + 1), 0); out[:] += tk * 10 ** (db / 20)
            P(S.ding(), W + stop, -14)
            r = (who, k) in rare
            P(S.transform(r), W + stop + 0.02, -9 if r else -12)
    SR_, SK = [W + s for s in WT['STOP_RED']], [W + s for s in WT['STOP_KAO']]
    P(S.squish(), SR_[0] + 0.1, -10)                                   # slime
    P(S.growl(0.5), SK[0] + 0.15, -18); P(S.pop(900, 1600), SK[0] + 0.3, -16)       # goblin
    P(S.rumble_rise(0.7), SR_[1] + 0.05, -12)                          # earth
    P(S.hiss(1.0), SK[1] + 0.05, -15)                                  # poison
    P(S.boing(), SR_[2] + 0.05, -15); P(S.sad_trombone(), SR_[2] + 0.2, -16)        # ...a banana
    P(S.stab(), SK[2] + 0.1, -12)                                      # spear
    P(S.cluck(3), SR_[3] + 0.15, -12)                                  # chicken
    P(S.screech(), SK[3] + 0.3, -15)                                   # phoenix (rare)
    fg = W + WT['T']['fireGag']
    P(S.roar(1.0), fg, -12); P(S.hiss(1.0), fg + 0.3, -15); P(S.squish(), fg + 0.35, -13)   # slime vs fire
    P(S.shout_blast(0.8), SK[4] + 0.1, -13)                            # scare shout
    P(S.heartbeat(2, 0.7), W + WT['T']['pityWarn'] + 0.1, -10)          # Red's wheel shudders
    P(S.magic_sweep(1.1), W + WT['T']['pity'], -8)                      # guarantee: the face flips
    P(S.meteor_fall(1.2), SR_[4] + 0.05, -14)                           # meteor won
    P(S.whoosh(0.7, 200, 2000, 1.5), MERGE - 0.3, -12)
    P(S.impact(), MERGE, -6); P(S.gong(), MERGE, -12)                   # "สู้!"
    # ---- fight: one sound per beat of the log
    stab, swing, hitb = S.stab(), S.whoosh(0.3, 500, 2500, 2), S.thud(0.35)
    for b in FT['B']:
        t, k = F + b['t'], b['k']
        if k == 'spear':
            P(stab, t - 0.08, -9 if not b.get('final') else -6)
            if b.get('final'): P(S.impact(1.6, 1.2), t + 0.05, -4)
        elif k == 'banana':
            P(swing, t - 0.25, -14)
            if not b.get('miss'): P(hitb, t, -12 if not b.get('weak') else -20); P(S.boing(0.35), t + 0.02, -20)
            if b.get('peel'): P(S.splat(), t + 0.6, -16)
        elif k == 'dodge': P(S.whoosh(0.25, 800, 4000, 2), t, -12)
        elif k == 'regen': P(S.squish(0.35), t, -16); P(S.shimmer(0.6, 2600, 14), t + 0.05, -22)
        elif k == 'poison': P(S.hiss(0.8), t - 0.45, -15); P(S.water_blast(0.6), t - 0.2, -22)
        elif k == 'fire': P(S.roar(0.9), t - 0.5, -12)
        elif k == 'rock':
            P(S.rumble_rise(0.5), t - 1.0, -18); P(S.whoosh(0.45, 300, 1500, 1.5), t - 0.45, -13)
            if b.get('miss'): P(S.thud(0.4), t + 0.5, -16)
            elif b.get('crit'): P(S.impact(1.2, 0.9), t, -6); P(S.crunch(3), t, -12)
            else: P(S.thud(), t, -9); P(S.crunch(2), t + 0.02, -15)
        elif k == 'peck': P(S.cluck(2, seed=int(b['t'] * 10)), t - 0.45, -14); P(S.pop(1200, 700, 0.05), t, -14)
        elif k == 'tick': P(S.hiss(0.3), t, -24)
        elif k == 'slip': P(S.slip(), t, -7); P(S.boing(0.5), t + 0.45, -14); P(S.thud(), t + 0.75, -7)
        elif k == 'shout': P(S.shout_blast(1.3), t + 0.2, -6)
        elif k == 'call': P(S.rumble_rise(1.2), t, -10)
        elif k == 'meteor': P(S.impact(2.0, 1.6), t, -3); P(S.thud(0.8), t + 0.05, -6)
        elif k == 'revive': P(S.magic_sweep(1.6), t - 0.1, -7); P(S.roar(1.6), t, -12); P(S.screech(1.1), t + 0.3, -12)
        elif k == 'ko': P(S.splat(), t + 0.05, -8); P(S.squish(0.5), t + 0.15, -10)
    P(S.meteor_fall(FTT['meteorHit'] - FTT['meteorIn']), FTT['meteorIn'], -7)
    P(S.heartbeat(4, 0.72), F + 47.6, -9)                                # "แต่เดี๋ยวก่อน..."
    P(S.whoosh(0.8, 300, 3000, 1.5), FTT['jump'], -10)                  # the final leap
    # ---- outro
    P(S.fanfare(), O + 0.45, -6); P(S.pop(), O + OT['T']['win'], -12)
    rb = O + OT['RED_BACK']
    P(S.magic_sweep(0.7) * 0.5, rb - 0.35, -18); P(S.squish(0.5), rb + 0.1, -11); P(S.boing(0.4), rb + 0.9, -18)   # Red pulls back together, "งอน"
    P(S.pop(), O + OT['T']['name'] + 0.1, -14)
    P(S.cluck(2, seed=9), O + 4.3, -20)
    P(S.pop(), OTT['next'], -13); P(S.pop(600, 1200), OTT['next'] + 0.35, -13); P(S.pop(700, 1400), OTT['comment'], -11)
    P(S.thud(0.6), OTT['dark'], -10); P(S.hiss(0.4), OTT['dark'] + 0.02, -22)                         # lights off, spotlight on
    P(S.pop(), start('e4') + 0.05, -14)
    P(S.pop(500, 1300, 0.1), OTT['follow'], -9); P(S.ding(), OTT['follow'] + 0.05, -15)
    return out


def prep_vo():
    """vo/<id>.mp3 -> vo_proc/<id>.wav: trim silence, speed up x1.12, 48 kHz mono (already done for this episode)."""
    (AUD / 'vo_proc').mkdir(exist_ok=True)
    af = ('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,'
          'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,atempo=1.12')
    for mp3 in sorted((AUD / 'vo').glob('*.mp3')):
        wav = AUD / 'vo_proc' / (mp3.stem + '.wav')
        if not wav.exists():
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-af', af, '-ar', str(S.SR), '-ac', '1', str(wav)], check=True)


def main():
    prep_vo()
    print(f'total {TOTAL:.2f}s  offsets {OFF}')
    S.write(AUD / 'narration.wav', build_narration())
    S.write(AUD / 'music.wav', music())
    S.write(AUD / 'sfx_bed.wav', S.norm(sfx_bed(), 0.9))
    (AUD / 'music_cues.csv').write_text('# start,end,file,volume_db (self-made with ohm_synth.py)\n'
                                       f'0,{TOTAL},{AUD / "music.wav"},-15\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-5\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'narration.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-3', '--tail', '0.5', '--out', str(AUD / 'mix.wav')], check=True)
    # master for delivery: cut sub-bass (it makes the AAC encoder overshoot the peak), lift to -14 LUFS under a limiter.
    # Checked after AAC 192k: about -14.2 LUFS, -2.2 dBTP. Export with: ohm_export.py --audio audio/mix_final.wav
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(AUD / 'mix.wav'), '-af',
                    'highpass=f=35:poles=2,volume=2.8dB,alimiter=limit=0.66:attack=1:release=80:level=disabled',
                    '-ar', str(S.SR), str(AUD / 'mix_final.wav')], check=True)


if __name__ == '__main__':
    main()
