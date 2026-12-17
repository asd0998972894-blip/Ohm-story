#!/usr/bin/env python3
"""Join the 26 rendered shots on exact frame boundaries (from shots.json) and lay the narration on top.
Output: episodes/2026-12-17_no_power/renders/rough_cut.mp4  (preview only, no music/SFX yet)."""
import json, subprocess, pathlib
EP = pathlib.Path(__file__).resolve().parents[3] / 'episodes' / '2026-12-17_no_power'
R = EP / 'renders'
shots = json.load(open(EP / 'shots.json'))['shots']
FPS = 30
args, parts = [], []
for i, s in enumerate(shots):
    n = round(s['end'] * FPS) - round(s['start'] * FPS)
    args += ['-i', str(R / f"shot{s['id'][1:]}.mp4")]
    parts.append(f"[{i}:v]trim=end_frame={n},setpts=PTS-STARTPTS,fps={FPS}[v{i}]")
filt = ';'.join(parts) + ';' + ''.join(f'[v{i}]' for i in range(len(shots))) + f'concat=n={len(shots)}:v=1:a=0[v]'
cmd = ['ffmpeg', '-y', '-v', 'error', *args, '-i', str(EP / 'audio' / 'narration_take2.mp3'), '-filter_complex', filt,
       '-map', '[v]', '-map', f'{len(shots)}:a', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p',
       '-c:a', 'aac', '-b:a', '192k', '-t', '60', str(R / 'rough_cut.mp4')]
subprocess.run(cmd, check=True)
print('OK', R / 'rough_cut.mp4')
