"""Subtitle look of this episode only: bigger letters (ohm_subs.py --size 186) with a thick black edge. Rewrites the two styles in subs.ass; words and times stay as ohm_subs.py made them.

    python3 .claude/skills/ohm-subs/scripts/ohm_subs.py episodes/2026-12-31_fake_hero --cues engine/episodes/fake_hero/vo_cues.js --size 186
    python3 episodes/2026-12-31_fake_hero/style_subs.py
    ffmpeg -i renders/edit.mp4 -vf ass=subs.ass ... renders/edit_subs.mp4
"""
import re
from pathlib import Path
f = Path(__file__).resolve().parent / 'subs.ass'; s = f.read_text(encoding='utf8')
s, a = re.subn(r'^(Style: karaoke,[^\n]*?),&H00260E14,&H80000000,(.*?),1,\d+,\d+,5,', r'\1,&H00000000,&H60000000,\2,1,14,5,5,', s, flags=re.M)
s, b = re.subn(r'^(Style: glow,[^\n]*?),1,\d+,0,5,', r'\1,1,24,0,5,', s, flags=re.M)
assert (a, b) == (1, 1), 'styles not found (already changed?)'
f.write_text(s, encoding='utf8'); print('OK', [l for l in s.splitlines() if l.startswith('Style:')])
