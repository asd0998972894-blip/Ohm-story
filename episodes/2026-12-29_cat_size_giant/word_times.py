"""Print when every word is said, counted from the start of its scene (for timing the pictures)."""
import re, json, sys
from pathlib import Path
D = Path(__file__).resolve().parent; R = D.parents[1]
c = (R / 'engine/episodes/cat_size_giant/vo_cues.js').read_text(); S = dict((k, float(v)) for k, v in re.findall(r'(s\d+): ([\d.]+)', re.search(r'SCENES = \{(.*?)\}', c)[1])); names = sorted(S, key=S.get)
out = {n: [] for n in names}
for l in (D / 'subs.ass').read_text().splitlines():
    if not l.startswith('Dialogue'): continue
    f = l.split(',', 9); h, m, s = f[1].split(':'); t = int(h) * 3600 + int(m) * 60 + float(s); sc = [n for n in names if S[n] <= t + .02][-1]
    for tag, d, w in re.findall(r'\\(kf|k)(\d+)[^}]*\}([^{]*)', f[9]):
        if tag == 'kf' and w.strip(): out[sc].append(f'{w.strip()} {t - S[sc]:.2f}')
        t += int(d) / 100
for n in names: print(n, ' | '.join(out[n]))
