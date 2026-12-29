"""Narration start times -> engine/episodes/dimension_sword_ep1/vo_cues.js. Every scene is timed from its own start, so a scene can move without touching its pictures.
    python3 episodes/2026-12-29_dimension_sword_ep1/audio/make_cues.py"""
import json, re, wave
from pathlib import Path
D = Path(__file__).resolve().parent; ROOT = D.parents[2]
# scene: seconds before the voice, then passages and the silent moments of picture between them, then seconds after it
PLAN = [('s1', .15, 'a1', .35), ('s2', .30, 'a2', .30), ('s3', .35, 'a3', .60), ('s4', .40, 'a4', .55), ('s5', .30, 'a5a', 1.60, 'a5b', .80), ('s6', .50, 'a6', .45), ('s7', .60, 'a7', .70),
        ('s8', .30, 'a8a', 1.30, 'a8b', 1.40), ('s9', .70, 'a9', .90), ('s10', .30, 'a10a', 1.40, 'a10b', 1.25, 'a10c', 1.90)]
CUT = {'a5a': (0, 'ปิดประตู!'), 'a5b': ('ปิดประตู!', None), 'a8a': (0, 'ทั้งเล่ม'), 'a8b': ('ทั้งเล่ม', None), 'a10a': (0, 'ฉีกออก'), 'a10b': ('ฉีกออก', 'คนใหม่!'), 'a10c': ('คนใหม่!', None)}
L = {k: re.sub(r'\[[a-z]+\]| ', '', v) for k, v in json.loads((D / 'lines.json').read_text()).items()}; t, S, C = 0.0, [], []
def text(p):
    if p in L: return L[p]
    s = L[p[:-1]]; a, b = CUT[p]; i = 0 if a == 0 else s.index(a) + len(a); return s[i:s.index(b) + len(b) if b else None]
def dur(p):
    with wave.open(str(D / f'vo_proc/{p}.wav')) as w: return w.getnframes() / w.getframerate()
for s, *items in PLAN:
    u = 0.0
    for x in items:
        if isinstance(x, str): d = dur(x); C.append(f"  {{ id: '{x}', t: {t + u:.3f}, d: {d:.2f}, text: '{text(x)}' }},"); u += d
        else: u += x
    n = round(u * 30) / 30; S.append((s, round(t, 4), round(n, 4))); t += n          # whole frames, so that the parts join exactly
out = ROOT / 'engine/episodes/dimension_sword_ep1/vo_cues.js'
out.write_text('// Narration cue table for "the wielder of the dimension sword", part 1 (seconds on the final timeline). Written by audio/make_cues.py; the pictures and audio/build_audio.py are timed from it.\n'
  f'export const DURATION = {t:.4f};\nexport const SCENES = {{ {", ".join(f"{s}: {a}" for s, a, _ in S)}, end: {t:.4f} }};\nexport const LEN = {{ {", ".join(f"{s}: {n}" for s, _, n in S)} }};\nexport const CUES = [\n' + '\n'.join(C) + '\n];\n')
print(out.read_text())
