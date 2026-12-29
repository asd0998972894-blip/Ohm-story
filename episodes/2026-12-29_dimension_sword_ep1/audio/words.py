"""Start of every subtitle group, in seconds from the start of its scene (to time the pictures). Reads subs.ass and vo_cues.js."""
import json, re, subprocess
from pathlib import Path
D = Path(__file__).resolve().parents[1]; X = D.parents[1] / 'engine/episodes/dimension_sword_ep1/vo_cues.js'
SC = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"const m = await import('{X}'); console.log(JSON.stringify(m.SCENES))"])); out = {}
for l in (D / 'subs.ass').read_text().splitlines():
    m = re.match(r'Dialogue: 1,(\d+):(\d+):([\d.]+),[^,]*,karaoke,a(\d+)[a-d]?,', l)
    if m: t = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3]) - SC['s' + m[4]]; out.setdefault('s' + m[4], []).append(f"{t:.2f} {re.sub(r'{[^}]*}', '', l.split(',', 9)[9])}")
for s, w in out.items(): print(s, ' | '.join(w))
