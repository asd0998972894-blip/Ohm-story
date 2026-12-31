"""Narration start times -> engine/episodes/bounty_cake/vo_cues.js. Every scene is timed from its own start, so a scene can move without touching its pictures.

    python3 episodes/2026-12-31_bounty_cake/audio/make_cues.py
"""
import json, re, subprocess
from pathlib import Path
D = Path(__file__).resolve().parent; ROOT = D.parents[2]
# scene: [(narration passage, seconds of picture without speech before it)], seconds after the last one. The gaps between the parts are pure action.
PLAN = [('s1', [('p1', .30)], .30), ('s2', [('p2', .20)], .30), ('s3', [('p3a', .20), ('p3b', 1.15)], .35), ('s4', [('p4a', .15), ('p4b', .75)], .45),
        ('s5', [('p5a', .15), ('p5b', .55), ('p5c', 1.45)], .40), ('s6', [('p6', .25)], .45), ('s7', [('p7a', .20), ('p7b', .95)], .35),
        ('s8', [('p8a', .30), ('p8b', 1.35), ('p8c', .75)], .35), ('s9', [('p9a', .20), ('p9b', .65), ('p9c', 1.45)], .75),
        ('s10', [('p10a', .20), ('p10b', .75), ('p10c', .85)], .45), ('s11', [('p11', .25)], 1.90)]
# where the split passages are cut in the script: the text after this phrase belongs to the next part
CUT = {'p3': ['หนึ่งที!'], 'p4': ['ไปนิดเดียว'], 'p5': ['สองมือว่างแล้ว', 'สามหมัด'], 'p7': ['เป็นสองซีก!'], 'p8': ['ทีละวง ทีละวง', 'ถล่มลงทันที!'], 'p9': ['กระโดดตามลงไป', 'ดีดนิ้ว!'], 'p10': ['แล้ว...', 'เซอร์ไพรส์!']}
L = json.loads((D / 'lines.json').read_text())
def text(p):
    k = re.match(r'p\d+', p)[0]; s = re.sub(r'\[[a-z]+\]', '', L[k])
    if p == k: return s.replace(' ', '')
    bits = []
    for c in CUT[k]: i = s.index(c) + len(c); bits.append(s[:i]); s = s[i:]
    return (bits + [s])['abcd'.index(p[-1])].replace(' ', '')
t, S, C = 0.0, [], []
for s, parts, tail in PLAN:
    x = 0.0
    for p, gap in parts:
        d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(D / f'vo_proc/{p}.wav')])); x += gap
        C.append(f"  {{ id: '{p}', t: {t + x:.3f}, d: {d:.2f}, text: '{text(p)}' }},"); x += d
    n = round((x + tail) * 30) / 30; S.append((s, round(t, 4), round(n, 4))); t += n          # whole frames, so that the parts join exactly
out = ROOT / 'engine/episodes/bounty_cake/vo_cues.js'; out.parent.mkdir(parents=True, exist_ok=True)
out.write_text('// Narration cue table for "bounty cake" (seconds on the final timeline). Written by audio/make_cues.py; the pictures and audio/build_audio.py are timed from it.\n'
  f'export const DURATION = {t:.4f};\nexport const SCENES = {{ {", ".join(f"{s}: {a}" for s, a, _ in S)}, end: {t:.4f} }};\nexport const LEN = {{ {", ".join(f"{s}: {n}" for s, _, n in S)} }};\nexport const CUES = [\n' + '\n'.join(C) + '\n];\n')
print(out.read_text())
