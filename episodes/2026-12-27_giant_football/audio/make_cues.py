"""Narration start times -> engine/episodes/giant_football/vo_cues.js. Every scene is timed from its own start (T), so a scene can move without touching its pictures.

    python3 episodes/2026-12-27_giant_football/audio/make_cues.py
"""
import json, re, subprocess
from pathlib import Path
D = Path(__file__).resolve().parent; ROOT = D.parents[2]
# scene, its narration passage, seconds before the voice starts, seconds after it ends
PLAN = [('s1', 'p1', 0.15, 0.30), ('s2', 'p2', 0.30, 0.35), ('s3', 'p3', 0.20, 0.55), ('s4', 'p4', 0.30, 0.70), ('s5', 'p5', 0.35, 0.60), ('s6', 'p6', 0.25, 0.90), ('s7', 'p7', 0.20, 0.70), ('s8', 'p8', 0.40, 1.20), ('s9', 'p9', 0.30, 1.50), ('s10', 'p10', 0.50, 1.50)]
L = json.loads((D / 'lines.json').read_text()); t, S, C = 0.0, [], []
for s, p, a, b in PLAN:
    d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(D / f'vo_proc/{p}.wav')]))
    n = round((a + d + b) * 30) / 30                                             # whole frames, so that the parts join exactly
    S.append((s, round(t, 4), round(n, 4))); text = re.sub(r'\[[a-z]+\]| ', '', L[p])
    C.append(f"  {{ id: '{p}', t: {t + a:.3f}, d: {d:.2f}, text: '{text}' }},"); t += n
out = ROOT / 'engine/episodes/giant_football/vo_cues.js'
out.write_text('// Narration cue table for "the substitute, number 99" (seconds on the final timeline). Written by audio/make_cues.py; the pictures and audio/build_audio.py are timed from it.\n'
  f'export const DURATION = {t:.4f};\nexport const SCENES = {{ {", ".join(f"{s}: {a}" for s, a, _ in S)}, end: {t:.4f} }};\nexport const LEN = {{ {", ".join(f"{s}: {n}" for s, _, n in S)} }};\nexport const CUES = [\n' + '\n'.join(C) + '\n];\n')
print(out.read_text()[:700])
