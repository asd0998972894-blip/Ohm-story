#!/usr/bin/env python3
"""Sound for "the sword nobody could pull out": narration track, score, effects, then the channel mixer (ohm_mix.py).

    python3 episodes/2026-12-22_sword_in_stone/audio/build_audio.py

Input : vo_proc/<id>.wav (locked channel voice, made by ohm_vo_prep.py) + vo_cues.json (line times)
Output: mix.wav (exactly as long as the picture: 3650 frames at 30 fps), plus the stems narration / music / sfx_bed .wav
Everything except the voice is synthesised by music.py, sfx.py and orchestra.py in this folder.
"""
import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

AUD = Path(__file__).resolve().parent
ROOT = AUD.parents[2]
sys.path.insert(0, str(AUD)); sys.dont_write_bytecode = True
import music  # noqa: E402
import sfx  # noqa: E402
S = music.S
SR, FRAMES = S.SR, 3650
LEN = FRAMES / 30
PRE = 2.0            # silent run-up: ohm_mix.py fades music in over 1.5 s, and the first hit of this score is at 0.0
MUSIC_DB, SFX_DB = -11.5, -4.5       # beds, before ducking
UNDER, SFX_DUCK = 12.0, 11.0         # while a line is spoken the music sits exactly this many dB lower; effects step back by up to this much
HEAD = 8.0           # music.wav is written this much lower to leave headroom, the mixer adds it back
GROUPS = [['hook', 'village'], ['attempts', 'night', 'sneaking'], ['party', 'rumble', 'alone'], ['tears', 'memory', 'friends', 'crooked']]


def padded(x):
    x = np.asarray(x, np.float32); x = x[:, None] if x.ndim == 1 else x; out = np.zeros((int((PRE + LEN) * SR), x.shape[1]), np.float32); i = int(PRE * SR); n = min(len(x), len(out) - i); out[i:i + n] = x[:n]; return out


def peak_gain(x, ceil, b=24, look=8, rel=.09):
    """gain curve of a look-ahead peak limiter (4 ms), so that x * gain never passes ceil"""
    y = x[:, None] if x.ndim == 1 else x; n = len(y) // b + 1; p = np.abs(np.pad(y, ((0, n * b - len(y)), (0, 0)))).max(1).reshape(n, b).max(1); g = np.minimum(1, ceil / np.maximum(p, 1e-9))
    w = np.lib.stride_tricks.sliding_window_view(np.pad(g, look, mode='edge'), 2 * look + 1).min(1); c = 1 - np.exp(-b / SR / rel); v = 1.0; r = np.empty(n)
    for i in range(n): v = min(w[i], v + (1 - v) * c); r[i] = v
    r = np.convolve(np.pad(r, look // 2, mode='edge'), np.ones(look + 1) / (look + 1), 'valid')[:n]; return np.interp(np.arange(len(y)), (np.arange(n) + .5) * b, r).astype(np.float32)


def dip(mus, cues, depth=UNDER):
    """music sits a constant `depth` dB lower from the first to the last word of every line, and comes back in the pauses"""
    b = 240; m = len(mus) // b + 1; want = np.zeros(m); e = np.empty(m); v = 0.0; up, dn = np.exp(-b / SR / .16), np.exp(-b / SR / .03)
    for c in cues['lines']: want[int((c['t'] + c['words'][0]['s'] - .06) * SR / b):int((c['t'] + c['words'][-1]['e'] + .02) * SR / b)] = 1
    for i in range(m): k = dn if want[i] > v else up; v = k * v + (1 - k) * want[i]; e[i] = v
    return (mus * 10 ** (-depth * np.interp(np.arange(len(mus)), (np.arange(m) + .5) * b, e) / 20)[:, None]).astype(np.float32)


def undo_mixer(mus, nar_file):
    """ohm_mix.py ducks by voice level, so music would pop up on soft syllables and stay low after a line. The dip is already in the music:
    measure the gain the mixer is going to apply, and divide it out (at most 8x)."""
    n = int((PRE + LEN) * SR); dc = AUD / 'dc.wav'; S.write(dc, np.full(n, .5, np.float32))
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(dc), '-i', str(nar_file), '-filter_complex', '[0:a]aformat=channel_layouts=stereo[m];[1:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=70[k];[m][k]sidechaincompress=threshold=0.015:ratio=20:attack=15:release=350:makeup=1', '-f', 'f32le', '-ac', '1', '-'], check=True, capture_output=True).stdout
    dc.unlink(); g = np.frombuffer(raw, np.float32)[int(PRE * SR):]; g = g[:len(mus)] / .5; g = np.pad(g, (0, len(mus) - len(g)), mode='edge'); return (mus / np.maximum(g, 1 / 8)[:, None]).astype(np.float32)


def loudness(x):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode(); return float(e.split('Summary:')[1].split('I:')[1].split()[0])


def level(x, b=480):
    """loudness of the spoken part of a line, dB"""
    n = len(x) // b; e = np.sqrt((x[:n * b].reshape(n, b) ** 2).mean(1)); return 20 * np.log10(np.sqrt((e[e > e.max() * .08] ** 2).mean()))


def duck(fx, key, depth, block=240):
    """lower the effects while the voice speaks: 10 ms down, 130 ms back up"""
    n = len(key) // block + 1; k = np.pad(key, (0, n * block - len(key))).reshape(n, block); db = 20 * np.log10(np.sqrt((k ** 2).mean(1)) + 1e-6); want = np.clip((db + 40) / 14, 0, 1); g = np.zeros(n); a, r = np.exp(-block / SR / .010), np.exp(-block / SR / .130); v = 0.0
    for i in range(n):
        w = want[min(n - 1, i + 2)]; c = a if w > v else r; v = c * v + (1 - c) * w; g[i] = v
    gain = 10 ** (-depth * np.interp(np.arange(len(fx)), (np.arange(n) + .5) * block, g) / 20); return (fx * gain[:, None]).astype(np.float32)


def main():
    cues = json.loads((AUD / 'vo_cues.json').read_text())
    nar = np.zeros(int(LEN * SR), np.float32)
    lines = {c['id']: S.read(AUD / 'vo_proc' / f"{c['id']}.wav") for c in cues['lines']}; lev = {k: level(x) for k, x in lines.items()}; mid = np.median(list(lev.values()))
    for c in cues['lines']:                                                       # even out quiet and loud lines (three quarters of the difference), keep the acting
        x = lines[c['id']] * 10 ** (np.clip(-.75 * (lev[c['id']] - mid), -4.5, 4.5) / 20); S.place(nar, x, c['t'])
    nar *= peak_gain(nar, .36)
    with ProcessPoolExecutor(3) as ex:
        parts = [ex.submit(music.build, g) for g in GROUPS]; fxj = ex.submit(sfx.fx); mus = music.master(sum(p.result() for p in parts)); fx = fxj.result()
    fit = lambda x: np.pad(x, ((0, max(0, len(nar) - len(x))), (0, 0)))[:len(nar)]; mus, fx = fit(mus), fit(fx); fx = duck(fx, nar, SFX_DUCK); mg, fg = 10 ** (MUSIC_DB / 20), 10 ** (SFX_DB / 20); mus = dip(mus, cues) * mg
    total = nar[:, None] + mus + fx * fg; ceil = 10 ** ((loudness(total) + 11 - .5) / 20)      # -14 LUFS with peaks at -3 dBTP leaves 11 dB between loudness and peaks,
    g = peak_gain(total, ceil)                                                                  # so hold the few higher peaks here; then the mixer only has to turn the volume up
    print('premix %.1f LUFS, peak ceiling %.2f, limiter works %.1f%% of the time, at most %.1f dB' % (loudness(total), ceil, 100 * (g < .99).mean(), -20 * np.log10(g.min())))
    nar, mus, fx = nar * g, mus * g[:, None], fx * g[:, None]; S.write(AUD / 'narration.wav', padded(nar)); mus = undo_mixer(mus, AUD / 'narration.wav') / mg * 10 ** (-HEAD / 20)
    print('music.wav peak %.2f' % np.abs(mus).max()); S.write(AUD / 'music.wav', padded(np.clip(mus, -.99, .99))); S.write(AUD / 'sfx_bed.wav', padded(np.clip(fx, -.99, .99)))
    (AUD / 'sfx.csv').write_text(f"# time_sec,file,volume_db   (one full-length bed; the times of the single effects are in sfx.py)\n0,{AUD / 'sfx_bed.wav'},{SFX_DB}\n")
    tmp = AUD / 'mix_padded.wav'
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(AUD / 'narration.wav'), '--music', str(AUD / 'music.wav'), '--sfx', str(AUD / 'sfx.csv'),
                    '--music-db', str(MUSIC_DB + HEAD), '--duck', '20', '--tp', '-3', '--tail', '2', '--out', str(tmp)], check=True)
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(tmp), '-af', f'atrim={PRE}:{PRE + LEN:.6f},ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]
    lufs, tp = (float(err.split(k)[1].split()[0]) for k in ('I:', 'Peak:')); gain = min(-14.0 - lufs, -1.5 - tp); print(f'mixer gave {lufs} LUFS, {tp} dBTP -> {gain:+.1f} dB')      # last fraction of a dB to the channel's -14 LUFS
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(tmp), '-af', f'volume={gain:.2f}dB,atrim={PRE}:{PRE + LEN:.6f},asetpts=PTS-STARTPTS,afade=t=out:st={LEN - .06:.3f}:d=0.06', '-c:a', 'pcm_s16le', str(AUD / 'mix.wav')], check=True)
    tmp.unlink(); (AUD / 'sfx.csv').unlink()


if __name__ == '__main__':
    main()
