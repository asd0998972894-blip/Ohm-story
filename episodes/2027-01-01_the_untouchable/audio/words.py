"""Start of every subtitle group, in seconds from the start of its scene (to time the pictures). Reads subs.ass and vo_cues.js."""
import json, re, subprocess
from pathlib import Path
D = Path(__file__).resolve().parents[1]; X = D.parents[1] / 'engine/episodes/the_untouchable/vo_cues.js'
SC, CU = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{X}'); console.log(JSON.stringify([m.SCENES, m.CUES]))"])); out = {}
WHERE = {c['id'][1:]: max((s for s in SC if s != 'end' and SC[s] <= c['t']), key=SC.get) for c in CU}
for l in (D / 'subs.ass').read_text().splitlines():
    m = re.match(r'Dialogue: 1,(\d+):(\d+):([\d.]+),[^,]*,karaoke,p(\d+),', l)
    if m: t = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3]) - SC[WHERE[m[4]]]; out.setdefault(WHERE[m[4]], []).append(f"{t:.2f} {re.sub(r'{[^}]*}', '', l.split(',', 9)[9])}")
for s, w in out.items(): print(s, ' | '.join(w))
