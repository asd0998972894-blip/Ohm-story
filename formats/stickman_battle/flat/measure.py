"""Compares a film with the look of the owner's reference clip: how much strong colour, how much of the picture moves, how bright, how the sizes change.
    python3 measure.py film.mp4 [from to]        (seconds)     prints one line per number: middle value and the range of 80 % of the pictures
Clip (0:20-3:15): strong colour 0.1-0.9 %, see the table in README.md."""
import subprocess, sys, numpy as np
f = sys.argv[1]; a = ['-ss', sys.argv[2], '-t', str(float(sys.argv[3]) - float(sys.argv[2]))] if len(sys.argv) > 3 else []
W, H = 480, 270; raw = subprocess.run(['ffmpeg', '-v', 'error', *a, '-i', f, '-an', '-vf', f'fps=12,scale={W}:{H}:flags=area,format=rgb24', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3); C, M, D, L = [], [], [], []; p = None
for x in v:
    x = x.astype(np.int16); mx, mn = x.max(2), x.min(2); C.append(((mx - mn) > 0.5 * np.maximum(mx, 1)).__and__(mx > 76).mean() * 100); g = x.mean(2); D.append((g < 48).mean() * 100); L.append(g.mean() / 2.55)
    if p is not None: M.append((np.abs(g - p) > 14).mean() * 100)
    p = g
for n, q in (('strong colour %', C), ('picture that moves (1/12 s) %', M), ('black %', D), ('brightness %', L)): q = np.array(q); print(f'{n:32s} middle {np.median(q):5.1f}   range {np.percentile(q, 10):5.1f} - {np.percentile(q, 90):5.1f}')
