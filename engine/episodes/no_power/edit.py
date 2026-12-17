#!/usr/bin/env python3
"""Final edit for เด็กไร้พลัง: 26 shots on exact frame boundaries (short renders padded by holding the
last frame), Thai subtitles + end title burned in (subtitles.ass, from make_subs.py), mix.wav as the audio.
Output: episodes/2026-12-17_no_power/renders/edit.mp4  (1080x1920, 30 fps, 60.0 s)."""
import json, subprocess, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
EP = HERE.parents[2] / 'episodes' / '2026-12-17_no_power'
R = EP / 'renders'
subprocess.run([sys.executable, str(HERE / 'make_subs.py'), str(EP / 'subtitles.ass')], check=True, cwd=HERE)
shots = json.load(open(EP / 'shots.json'))['shots']
FPS = 30
args, parts = [], []
for i, s in enumerate(shots):
    n = round(s['end'] * FPS) - round(s['start'] * FPS)
    args += ['-i', str(R / f"shot{s['id'][1:]}.mp4")]
    parts.append(f"[{i}:v]fps={FPS},tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame={n},setpts=PTS-STARTPTS[v{i}]")
ass = str(EP / 'subtitles.ass').replace(':', r'\:')
filt = (';'.join(parts) + ';' + ''.join(f'[v{i}]' for i in range(len(shots))) +
        f"concat=n={len(shots)}:v=1:a=0,ass='{ass}'[v]")
out = R / 'edit.mp4'
cmd = ['ffmpeg', '-y', '-v', 'error', *args, '-i', str(EP / 'audio' / 'mix.wav'), '-filter_complex', filt,
       '-map', '[v]', '-map', f'{len(shots)}:a', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p',
       '-c:a', 'aac', '-b:a', '192k', '-t', '60', str(out)]
subprocess.run(cmd, check=True)
print('OK', out)
