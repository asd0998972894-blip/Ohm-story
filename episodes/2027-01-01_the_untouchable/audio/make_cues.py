"""Narration start times -> engine/episodes/the_untouchable/vo_cues.js. Every scene is timed from its own start (T), so a scene can move without touching its pictures.

    python3 episodes/2027-01-01_the_untouchable/audio/make_cues.py
"""
import json, re, subprocess, sys
from pathlib import Path
D = Path(__file__).resolve().parent; ROOT = D.parents[2]
# scene: (its narration passage, seconds before the voice starts, scene length). The script asks for action between the lines, so a scene is longer than its voice.
PLAN = [('s1', 'p1', 1.2, 10.4), ('s2', 'p2', 1.6, 12.4), ('s3', 'p3', 0.5, 8.6), ('s4', 'p4', 1.9, 9.8), ('s5', 'p5', 0.5, 9.2), ('s6', 'p6', 0.6, 10.4), ('s7', 'p7', 1.5, 9.4), ('s8', 'p8', 0.6, 14.6), ('s9', 'p9', 0.5, 11.0), ('s10', 'p10', 0.4, 16.0), ('s11', 'p11', 1.6, 10.6), ('s12', 'p12', 0.4, 13.4), ('s13', 'p13', 2.4, 13.4)]
L = json.loads((D / 'lines.json').read_text()); t, S, C = 0.0, [], []
length = lambda p: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(D / f'vo_proc/{p}.wav')]))
for s, p, a, n in PLAN:
    d = length(p); text = re.sub(r'\[[a-z]+\]| ', '', L[p]); C.append(f"  {{ id: '{p}', t: {t + a:.3f}, d: {d:.2f}, text: '{text}' }},"); n = round(n * 30) / 30
    assert a + d < n, s
    S.append((s, round(t, 4), round(n, 4))); t += n
out = ROOT / 'engine/episodes/the_untouchable/vo_cues.js'
out.write_text('// Narration cue table for "The Untouchable" (seconds on the final timeline). Written by audio/make_cues.py; the pictures and audio/build_audio.py are timed from it.\n'
  f'export const DURATION = {t:.4f};\nexport const SCENES = {{ {", ".join(f"{s}: {a}" for s, a, _ in S)}, end: {t:.4f} }};\nexport const LEN = {{ {", ".join(f"{s}: {n}" for s, _, n in S)} }};\nexport const CUES = [\n' + '\n'.join(C) + '\n];\n')
print(out.read_text()[:900])
