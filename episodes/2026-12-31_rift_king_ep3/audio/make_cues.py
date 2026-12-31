"""Narration start times -> engine/episodes/rift_king_ep3/vo_cues.js. Every scene is timed from its own start (T), so a scene can move without touching its pictures.

    python3 episodes/2026-12-31_rift_king_ep3/audio/make_cues.py
"""
import json, re, subprocess, sys
from pathlib import Path
D = Path(__file__).resolve().parent; ROOT = D.parents[2]
# scene: (its narration passages, seconds between them, seconds before the voice starts, seconds after it ends)
PLAN = [('s1', ['p1'], 0.30, 0.45), ('s2', ['p2'], 0.30, 0.50), ('s3', ['p3'], 0.35, 0.60), ('s4', ['p4'], 0.30, 0.45), ('s5', ['p5'], 0.25, 0.60), ('s6', ['p6'], 0.35, 0.45), ('s7', ['p7'], 0.25, 0.45), ('s8', ['p8', 'p9'], 0.25, 0.45), ('s9', ['p10'], 0.35, 1.20), ('s10', ['p11'], 0.60, 2.60)]
GAP = 0.70                                                                        # between two passages of one scene
L = json.loads((D / 'lines.json').read_text()); t, S, C = 0.0, [], []
length = lambda p: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(D / f'vo_proc/{p}.wav')]))
for s, P, a, b in PLAN:
    x = a
    for p in P: d = length(p); text = re.sub(r'\[[a-z]+\]| ', '', L[p]); C.append(f"  {{ id: '{p}', t: {t + x:.3f}, d: {d:.2f}, text: '{text}' }},"); x += d + GAP
    n = round((x - GAP + b) * 30) / 30                                            # whole frames, so that the parts join exactly
    S.append((s, round(t, 4), round(n, 4))); t += n
out = ROOT / 'engine/episodes/rift_king_ep3/vo_cues.js'
out.write_text('// Narration cue table for "rift king, episode 3" (seconds on the final timeline). Written by audio/make_cues.py; the pictures and audio/build_audio.py are timed from it.\n'
  f'export const DURATION = {t:.4f};\nexport const SCENES = {{ {", ".join(f"{s}: {a}" for s, a, _ in S)}, end: {t:.4f} }};\nexport const LEN = {{ {", ".join(f"{s}: {n}" for s, _, n in S)} }};\nexport const CUES = [\n' + '\n'.join(C) + '\n];\n')
print(out.read_text()[:900])
