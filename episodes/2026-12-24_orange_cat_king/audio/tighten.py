"""Makes the narration flow: shortens the small breaths between phrases of one sentence (nothing that is spoken is touched).
    python3 tighten.py          list every stop, how long it is
    python3 tighten.py --write  vo_proc/<passage>.wav -> vo_proc/<piece>.wav (s1, s2a, s2b ...) and the cue table engine/episodes/orange_cat_king/vo_cues.js
A passage is only parted where the picture tells the story alone for 1.2 s or more (SPLIT).
Breaths before a quoted order, a reveal or a new feeling (KEEP) stay as the narrator made them."""
import json, re, sys, wave, numpy as np
from pathlib import Path
H = Path(__file__).parent; SR = 48000
KEEP = {  # seconds in vo_proc where the stop ends: the end of a sentence, a quoted order, a reveal, a new feeling
    'b1': [3.28, 4.45, 8.12], 'c1': [5.10], 'd1': [3.37, 5.94, 7.05, 8.55], 'e1': [5.64, 7.09, 7.95, 10.25, 14.40], 'f1': [2.40, 5.87, 8.60],
    'g1': [2.92, 4.74, 6.24, 9.65, 12.55, 13.67], 'h1': [3.24, 5.92, 9.24, 12.25, 13.35, 15.25], 'i1': [2.08]}
SPLIT = {  # passage -> (names of its pieces, stops in vo_proc where it is parted)
    'a1': (['s1'], []), 'b1': (['s2a', 's2b'], [4.45]), 'c1': (['s3'], []), 'd1': (['s4a', 's4b', 's4c'], [5.94, 7.05]), 'e1': (['s5a', 's5b'], [7.95]), 'f1': (['s6'], []),
    'g1': (['s7a', 's7b', 's7c'], [6.24, 13.67]), 'h1': (['s8a', 's8b', 's8c'], [8.44, 13.35]), 'i1': (['s9'], [])}
LEAD, TAIL = 0.25, 2.4
GAP = {'s1': 0.35, 's2a': 1.3, 's2b': 0.35, 's3': 0.4, 's4a': 1.5, 's4b': 1.2, 's4c': 1.6, 's5a': 1.3, 's5b': 3.0, 's6': 0.4, 's7a': 1.5, 's7b': 1.3, 's7c': 3.4, 's8a': 1.8, 's8b': 1.3, 's8c': 0.4}
SHORT = 0.13   # what a breath inside a sentence becomes
def rd(p):
    w = wave.open(str(p)); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
def stops(x, floor=-26, least=0.17):
    n = SR // 100; f = x[:len(x) // n * n].reshape(-1, n); loud = np.sqrt((f ** 2).mean(1) + 1e-12); q = loud < np.quantile(loud, 0.95) * 10 ** (floor / 20); v = np.flatnonzero(~q)
    return [((a + 1) / 100, b / 100) for a, b in zip(v, v[1:]) if (b - a - 1) / 100 >= least]
def save(p, y):
    w = wave.open(str(p), 'wb'); w.setparams((1, 2, SR, 0, 'NONE', '')); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
def texts():
    L = json.loads((H / 'lines.json').read_text()); P = json.loads((H / 'pieces.json').read_text()); a = ''.join(re.sub(r'\[.*?\]|\s', '', v) for v in L.values()); b = ''.join(re.sub(r'\s', '', v) for v in P.values())
    assert a == b, 'pieces.json does not match lines.json'; return P
def main(write):
    P, t, cues, cut = texts(), LEAD, [], 0
    for name, (ids, at) in SPLIT.items():
        x = rd(H / 'vo_proc' / f'{name}.wav'); f = int(0.012 * SR); row = []; pieces = []; y = np.zeros(0, np.float32); last = 0
        def add(y, s, e):
            if not len(y): return x[s:e].copy()
            z = x[max(0, s - f):e].copy(); k = np.linspace(0, 1, f); y = y.copy(); y[-f:] = y[-f:] * (1 - k) + z[:f] * k; return np.concatenate([y, z[f:]])
        for a, b in stops(x):
            if any(abs(b - k) < 0.05 for k in at): row.append(f'{b:.2f}|'); pieces.append(add(y, last, int((a + 0.06) * SR))); y = np.zeros(0, np.float32); last = int((b - 0.05) * SR); continue
            if any(abs(b - k) < 0.05 for k in KEEP.get(name, [])): row.append(f'{b:.2f}*'); continue
            rem = (b - a) - SHORT; m = (a + b) / 2; y = add(y, last, int((m - rem / 2) * SR)); last = int((m + rem / 2) * SR); cut += 1; row.append(f'{b:.2f}')
        pieces.append(add(y, last, len(x))); assert len(pieces) == len(ids), (name, row)
        for i, q in zip(ids, pieces):
            n = int(0.008 * SR); q[:n] *= np.linspace(0, 1, n); q[-n:] *= np.linspace(1, 0, n); d = len(q) / SR; cues.append(dict(id=i, t=round(t, 2), d=round(d, 2), text=P[i])); t += d + GAP.get(i, 0)
            if write: save(H / 'vo_proc' / f'{i}.wav', q)
        print(name, ' '.join(row))
    end = round(t + TAIL, 2); print('shortened', cut, 'end', end)
    for c in cues: print(c['id'], c['t'], round(c['t'] + c['d'], 2), c['text'])
    if write:
        js = "// Voice cues on the final timeline (made by episodes/2026-12-24_orange_cat_king/audio/tighten.py). t = start, d = length, seconds.\nexport const END = %s;\nexport const CUES = [\n" % end + ''.join("  { id: '%s', t: %.2f, d: %.2f, text: %s },\n" % (c['id'], c['t'], c['d'], json.dumps(c['text'], ensure_ascii=False)) for c in cues) + '];\nexport const C = Object.fromEntries(CUES.map((c) => [c.id, c]));\n'
        o = H.parents[2] / 'engine/episodes/orange_cat_king'; o.mkdir(parents=True, exist_ok=True); (o / 'vo_cues.js').write_text(js)
main('--write' in sys.argv)
