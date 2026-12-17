"""Join the 15 rendered shots (frame-exact to the narration timeline in vo_cues.js DUR) into edit.mp4.
    python3 episodes/2026-12-17_weakest_class_dragon/assemble.py
"""
import json, subprocess
from pathlib import Path
EP = Path(__file__).resolve().parent; ROOT = EP.parents[1]; FPS = 30
DUR = json.loads(subprocess.check_output(['node', '-e', f"import('{(ROOT / 'engine/episodes/weakest_class_dragon/vo_cues.js').as_posix()}').then(m=>console.log(JSON.stringify(m.DUR)))"]))
shots = [f'shot{n:02d}' for n in range(1, 16)]
t, edges = 0.0, [0]
for s in shots: t += DUR[s]; edges.append(round(t * FPS))
inputs, parts = [], []
for i, s in enumerate(shots):
    n = edges[i + 1] - edges[i]
    inputs += ['-i', str(EP / 'renders' / f'{s}.mp4')]
    parts.append(f'[{i}:v]trim=end_frame={n},setpts=PTS-STARTPTS,fps={FPS}[v{i}]')
fc = ';'.join(parts) + ';' + ''.join(f'[v{i}]' for i in range(len(shots))) + f'concat=n={len(shots)}:v=1:a=0[out]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[out]', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', str(EP / 'edit.mp4')], check=True)
print('OK edit.mp4', edges[-1], 'frames', edges[-1] / FPS, 's')
