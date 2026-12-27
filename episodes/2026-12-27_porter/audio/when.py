"""Print when each subtitle group is spoken, in seconds from the start of its scene (used to time the pictures)."""
import re, json, subprocess
from pathlib import Path
R = Path(__file__).resolve().parents[3]
S = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m=await import('{R}/engine/episodes/porter/vo_cues.js');console.log(JSON.stringify(m.SCENES))"]))
sc = [(k, v) for k, v in S.items() if k != 'end']
sec = lambda x: sum(float(v) * m for v, m in zip(x.split(':'), (3600, 60, 1)))
row = {}
for l in open(R / 'episodes/2026-12-27_porter/subs.ass', encoding='utf8'):
    if l.startswith('Dialogue'):
        p = l.split(',', 9); a = sec(p[1]); k = [x for x in sc if x[1] <= a + 0.01][-1]
        row.setdefault(k[0], []).append(f"{a - k[1] + 0.08:.2f} {re.sub(r'{.*?}', '', p[9]).strip()}")
for k, v in row.items(): print(k, ' | '.join(v))
