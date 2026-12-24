"""Find when every Thai word is said, from the narration WAVs and their text. numpy + ffmpeg only, no cloud service.

How it works: each word is turned into rough speech sounds (phones), and a small statistical model of the channel
voice (one Gaussian HMM per phone) is learned from the lines themselves, starting from an even split and improving
step by step until sounds and text line up. The learned model then gives the start and end of every word.
"""
import re, subprocess
import numpy as np

SR, HOP, WIN, NFFT = 16000, 80, 400, 512          # 5 ms steps, 25 ms windows

# ---------------------------------------------------------------- Thai spelling -> rough speech sounds
CON = dict(zip('กขฃคฅฆงจฉชฌซศษสญยดฎตฏถฐทธฑฒนณบปผพภฝฟมรลฬวหฮอ',
               'k K K K K K G c C C C s s s s y y d d t t T T T T T T n n b p P P P f f m r l l w h h ?'.split()))
FIN = {'k': 'q', 'K': 'q', 'c': 'q', 'C': 'q', 's': 'q', 'd': 'q', 't': 'q', 'T': 'q', 'b': 'q', 'p': 'q', 'P': 'q', 'f': 'q',
       'm': 'm', 'n': 'n', 'r': 'n', 'l': 'n', 'G': 'G', 'y': 'y', 'w': 'w', 'h': '', '?': ''}
CLUSTER = {'กร', 'กล', 'กว', 'ขร', 'ขล', 'ขว', 'คร', 'คล', 'คว', 'ตร', 'ปร', 'ปล', 'พร', 'พล', 'ผล', 'บร', 'บล', 'ดร', 'ฟร', 'ฟล'}
SPECIAL = {'ก็': 'k ɔ', 'เคานต์ดาวน์': 'K a w d a w', 'หุ่นยนต์': 'h u n y o n', 'พลัง': 'P a l a G', 'ผม': 'P o m', 'ชนะ': 'C a n a',
           'ขนม': 'K a n o m', 'ถนน': 'T a n o n', 'ตลาด': 't a l a q', 'น้ำ': 'n a m', 'อนาคต': '? a n a K o q'}
C = '[ก-ฮ]'
VOWEL_SIGN = 'ะัาำิีึืุู็'


def phones(word):
    """Rough phone list of one Thai word."""
    w = re.sub(r'[^ก-๙]', '', word)
    if w in SPECIAL: return SPECIAL[w].split()
    w = re.sub(rf'{C}[ิุ]?์', '', w)                    # silent letters
    w = re.sub(r'[่้๊๋]', '', w).replace('ํา', 'ำ')
    out, i = [], 0

    def onset(i, open_=False):
        """consonant (or cluster) at i -> (phones, next index)"""
        a, b, nx = w[i], w[i + 1:i + 2], w[i + 2:i + 3]
        if a == 'ห' and b and b in 'งญนมยรลว' and (nx or i > 0): return [CON[b]], i + 2
        if a == 'อ' and b == 'ย' and nx: return ['y'], i + 2
        if a + b in ('สร', 'ทร', 'ซร', 'ศร') and nx: return ['s'], i + 2
        if a + b == 'จร' and nx: return ['c'], i + 2
        if a + b in CLUSTER and (nx or open_): return [CON[a], CON[b]], i + 2
        return [CON[a]], i + 1

    def final(i):
        """closing consonant at i, only if it does not start the next syllable"""
        if i < len(w) and w[i] in CON and w[i + 1:i + 2] not in tuple(VOWEL_SIGN) + ('อ',):
            f = FIN[CON[w[i]]]; j = i + 1
            return ([f] if f else []), j
        return [], i

    while i < len(w):
        ch = w[i]
        if ch in 'เแโไใ' and i + 1 < len(w):
            on, j = onset(i + 1, ch in 'ไใ'); rest = w[j:]
            if ch in 'ไใ':
                if rest[:1] == 'ย': j += 1
                out += on + ['a', 'y']; i = j; continue
            if ch == 'โ': v = ['o']
            elif ch == 'แ': v = ['ɛ']; j += rest[:1] in ('็', 'ะ')
            elif rest.startswith('ีย'): v = ['i', 'a']; j += 2
            elif rest.startswith('ือ'): v = ['ɯ', 'a']; j += 2
            elif rest.startswith('าะ'): v = ['ɔ']; j += 2
            elif rest.startswith('า'): v = ['a', 'w']; j += 1; out += on + v; i = j; continue
            elif rest.startswith('ิ'): v = ['ə']; j += 1
            elif rest.startswith('อ'): v = ['ə']; j += 1
            elif rest.startswith('ย') and rest[1:2] not in tuple(VOWEL_SIGN): v = ['ə']
            elif rest[:1] in ('็', 'ะ'): v = ['e']; j += 1
            else: v = ['e']
            if ch == 'โ' and rest[:1] == 'ะ': j += 1
            f, j = final(j); out += on + v + f; i = j; continue
        if ch in CON:
            on, j = onset(i); rest = w[j:]
            if rest.startswith('ัว'): out += on + ['u', 'a']; i = j + 2 + (rest[2:3] == 'ะ'); continue
            if rest.startswith('็อ'): f, j = final(j + 2); out += on + ['ɔ'] + f; i = j; continue
            if rest[:1] == 'ำ': out += on + ['a', 'm']; i = j + 1; continue
            if rest[:1] in tuple('ะาัิีึืุู'):
                v = {'ะ': 'a', 'า': 'a', 'ั': 'a', 'ิ': 'i', 'ี': 'i', 'ึ': 'ɯ', 'ื': 'ɯ', 'ุ': 'u', 'ู': 'u'}[rest[0]]; j += 1
                if rest[0] == 'ื' and w[j:j + 1] == 'อ': j += 1
                f, j = ([], j) if rest[0] == 'ะ' else final(j)
                out += on + [v] + f; i = j; continue
            if rest[:1] == 'อ': f, j = final(j + 1); out += on + ['ɔ'] + f; i = j; continue
            if rest[:1] == 'ว' and rest[1:2] in CON and rest[2:3] not in tuple(VOWEL_SIGN):      # ส่วน, ด้วย
                f, j = final(j + 1); out += on + ['u', 'a'] + f; i = j; continue
            if rest == 'ร': out += on + ['ɔ', 'n']; i = j + 1; continue                          # กร, พร
            f, k = final(j)
            if f: out += on + ['o'] + f; i = k; continue                                         # คน, หมด
            out += on + (['a'] if rest else []); i = j; continue                                 # ขยับ, อนาคต
        i += 1
    return out


# ---------------------------------------------------------------- sound features
def load(path):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path), '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(raw, np.float32).astype(np.float64)


_mel = None
def features(x):
    """MFCC + deltas every 5 ms; also the plain loudness curve in dB (0 = loudest)."""
    global _mel
    if _mel is None:
        hz = lambda m: 700 * (10 ** (m / 2595) - 1); mel = lambda f: 2595 * np.log10(1 + f / 700)
        pts = hz(np.linspace(mel(80), mel(7800), 30)); fr = np.arange(NFFT // 2 + 1) * SR / NFFT
        _mel = np.array([np.clip(np.minimum((fr - a) / (b - a), (c - fr) / (c - b)), 0, None) for a, b, c in zip(pts, pts[1:], pts[2:])])
    p = np.pad(x, (WIN // 2, WIN)); n = len(x) // HOP + 1
    idx = np.arange(WIN)[None] + HOP * np.arange(n)[:, None]; fr = p[idx]
    db = 10 * np.log10((fr ** 2).mean(1) + 1e-10); db = db - db.max()
    e = np.diff(p, prepend=0)[idx] * 1.0 + 0.03 * fr
    lm = np.log((np.abs(np.fft.rfft(e * np.hamming(WIN), NFFT)) ** 2) @ _mel.T + 1e-7)
    k = np.arange(lm.shape[1]); dct = np.cos(np.pi * np.outer(np.arange(13), k + 0.5) / lm.shape[1])
    c = lm @ dct.T; c[:, 0] = db * 0.6
    def delta(a, r=4):
        q = np.pad(a, ((r, r), (0, 0)), 'edge'); return sum(i * (q[r + i:len(a) + r + i] - q[r - i:len(a) + r - i]) for i in range(1, r + 1)) / (2 * sum(i * i for i in range(1, r + 1)))
    d = delta(c)
    return np.hstack([c, d * 4, delta(d) * 8]), db


# ---------------------------------------------------------------- the model
NST = 3
class Line:
    """One sentence: its features and the chain of phone states it must pass through."""
    def __init__(self, words, x, key=''):
        self.key, self.x = key, x; self.F, self.db = features(x); self.words = []
        for w in words:                                                 # "ๆ" repeats the word before it
            self.words.append([w, phones(self.words[-1][0] if w.startswith('ๆ') else w)])
        self.pause_after = [bool(re.search(r'\.\.|,', w)) for w in words]
        st, wid = [('sil', 0)], [-1]
        for i, (w, ph) in enumerate(self.words):
            for p in ph: st += [(p, k) for k in range(NST)]; wid += [i] * NST
            st.append(('sil', 0)); wid.append(-1)
        self.states, self.wid = st, np.array(wid)
        self.is_sil = self.wid < 0


class Model:
    def __init__(self, lines, seed=0):
        self.lines, self.rng = lines, np.random.default_rng(seed)
        allF = np.vstack([l.F for l in lines]); self.mu0, self.sd0 = allF.mean(0), allF.std(0) + 1e-6
        for l in lines: l.Z = (l.F - self.mu0) / self.sd0
        self.names = sorted({s for l in lines for s in l.states}); self.id = {s: i for i, s in enumerate(self.names)}
        for l in lines: l.ids = np.array([self.id[s] for s in l.states])
        S, D = len(self.names), allF.shape[1]; self.mu, self.var = np.zeros((S, D)), np.ones((S, D))

    WEIGHT = {'a': 2.2, 'i': 1.9, 'u': 1.9, 'ɯ': 1.9, 'e': 1.9, 'ɛ': 2.2, 'o': 2.2, 'ɔ': 2.3, 'ə': 2.0, 's': 1.6, 'C': 1.5, 'K': 1.3, 'T': 1.3, 'P': 1.3, 'q': 1.1}
    def even_split(self, l):
        """First guess: quiet frames are pauses, the speech between the script's pauses is shared out evenly."""
        T = len(l.db); quiet = l.db < -36; g = np.zeros((T, len(l.ids)))
        runs, t = [], 0
        while t < T:
            u = t
            while u < T and quiet[u] == quiet[t]: u += 1
            runs.append((quiet[t], t, u)); t = u
        gaps = sorted([(b - a, a, b) for q, a, b in runs if q and a > 0 and b < T], reverse=True)[:sum(l.pause_after[:-1])]
        gaps = sorted((a, b) for n, a, b in gaps if n >= 12)
        parts, start = [], 0
        for i, p in enumerate(l.pause_after):
            if (p and i < len(l.words) - 1) or i == len(l.words) - 1: parts.append((start, i + 1)); start = i + 1
        if len(gaps) != len(parts) - 1: parts, gaps = [(0, len(l.words))], []
        speech = np.where(~quiet)[0]; edges = [speech[0]] + [v for a, b in gaps for v in (a, b)] + [speech[-1] + 1]
        lab = np.zeros(T, int)
        for (w0, w1), a, b in zip(parts, edges[::2], edges[1::2]):
            j = np.where((l.wid >= w0) & (l.wid < w1))[0]
            wt = np.array([self.WEIGHT.get(l.states[k][0], 1.0) for k in j]) * self.rng.uniform(0.85, 1.15, len(j)); cum = np.concatenate([[0], np.cumsum(wt)]) / wt.sum()
            fr = np.arange(a, b); lab[a:b] = j[np.clip(np.searchsorted(cum, (fr - a + 0.5) / (b - a), 'right') - 1, 0, len(j) - 1)]
            if a > 0: lab[:a][lab[:a] == 0] = j[0] - 1
        g[np.arange(T), lab] = 1
        g[quiet] = 0; g[quiet, np.where(l.is_sil, 1, 0).argmax()] = 1
        return g

    def fit_from(self, gammas, floor):
        S, D = self.mu.shape; n, m1, m2 = np.zeros(S), np.zeros((S, D)), np.zeros((S, D))
        for l, g in zip(self.lines, gammas):
            o = g @ np.eye(S)[l.ids]; n += o.sum(0); m1 += o.T @ l.Z; m2 += o.T @ (l.Z ** 2)
        prior = 6.0; ph = np.array([s[0] for s in self.names]); mu, var = np.zeros((S, D)), np.zeros((S, D))
        for p in set(ph):                                               # rare states lean on the whole phone
            k = ph == p; N = n[k].sum() + 1e-9; pm = m1[k].sum(0) / N; pv = m2[k].sum(0) / N - pm ** 2
            mu[k] = (m1[k] + prior * pm) / (n[k][:, None] + prior)
            var[k] = (m2[k] + prior * (pv + pm ** 2)) / (n[k][:, None] + prior) - mu[k] ** 2
        self.mu, self.var, self.n = mu, np.maximum(var, floor), n

    def loglik(self, l):
        v = self.var[l.ids]; m = self.mu[l.ids]
        return -0.5 * ((l.Z ** 2) @ (1 / v).T - 2 * l.Z @ (m / v).T + (m ** 2 / v).sum(1) + np.log(v).sum(1))

    def arcs(self, l):
        """log cost to enter state j from j-1, and from j-2 when j-1 is an optional pause"""
        S = len(l.ids); step = np.full(S, np.log(0.2)); skip = np.full(S, -np.inf); stay = np.full(S, np.log(0.8)); stay[l.is_sil] = np.log(0.97)
        for j in np.where(l.is_sil)[0]:
            if j == 0: continue
            w = l.wid[j - 1]; pause = l.pause_after[w] if w < len(l.words) else True
            step[j] = np.log(0.2 * (0.9 if pause else 0.04))
            if j + 1 < S: skip[j + 1] = np.log(0.2 * (0.1 if pause else 0.96)); step[j + 1] = np.log(0.03)
        return step, skip, stay

    def pack(self):
        """put all lines side by side so one training step handles them together"""
        L = self.lines; self.T = np.array([len(l.db) for l in L]); T, S = self.T.max(), max(len(l.ids) for l in L)
        self.arc = np.zeros((3, len(L), S)); self.end = np.zeros((len(L), S))
        for i, l in enumerate(L):
            step, skip, stay = self.arcs(l); n = len(l.ids); self.arc[:, i, :n] = np.exp([stay, step, skip]); self.arc[1, i, 0] = 0; self.end[i, n - 2:n] = 1
        self.shape = (len(L), T, S)

    def posteriors(self, beta):
        """how likely each line is in each state at each moment (all lines at once)"""
        n, T, S = self.shape; stay, step, skip = self.arc; F, R = np.zeros((T, n, S)), np.zeros((T, n, S)); total = 0.0
        for i, l in enumerate(self.lines):
            B = self.loglik(l) * beta; top = B.max(1, keepdims=True); total += top.sum(); B = np.exp(B - top); m, k = B.shape; F[:m, i, :k] = B; R[:m, i, :k] = B[::-1]
        A, Bk = np.zeros((T, n, S)), np.zeros((T, n, S)); live = np.arange(T)[:, None] < self.T[None]
        a = np.zeros((n, S)); a[:, 0] = F[0, :, 0]; a[:, 1] = 0.5 * F[0, :, 1]
        for t in range(T):
            if t:
                c = a * stay; c[:, 1:] += a[:, :-1] * step[:, 1:]; c[:, 2:] += a[:, :-2] * skip[:, 2:]; a = c * F[t]
            z = a.sum(1); z = np.where(z > 0, z, 1); a = a / z[:, None]; A[t] = a; total += np.log(z[live[t]]).sum()
        b = self.end.copy(); Bk[0] = b
        for t in range(1, T):
            z = b * R[t - 1]; c = z * stay; c[:, :-1] += z[:, 1:] * step[:, 1:]; c[:, :-2] += z[:, 2:] * skip[:, 2:]; q = c.sum(1); b = c / np.where(q > 0, q, 1)[:, None]; Bk[t] = b
        out = []
        for i, l in enumerate(self.lines):
            m, k = self.T[i], len(l.ids); g = A[:m, i, :k] * Bk[:m, i, :k][::-1]; out.append(g / np.maximum(g.sum(1, keepdims=True), 1e-300))
        return out, total

    def viterbi(self, l):
        B = self.loglik(l); T, S = B.shape; step, skip, stay = self.arcs(l); d = np.full(S, -np.inf); d[0] = B[0, 0]; d[1] = B[0, 1] + np.log(0.5); back = np.zeros((T, S), np.int8)
        for t in range(1, T):
            c = np.stack([d + stay, np.concatenate([[-np.inf], d[:-1]]) + step, np.concatenate([[-np.inf] * 2, d[:-2]]) + skip]); k = c.argmax(0); back[t] = k; d = c[k, np.arange(S)] + B[t]
        j = S - 1 if d[-1] >= d[-2] else S - 2; path = np.zeros(T, int); score = d[j]
        for t in range(T - 1, -1, -1): path[t] = j; j -= int(back[t, j])
        return path, score

    def train(self, iters=26, log=None):
        self.pack(); self.fit_from([self.even_split(l) for l in self.lines], 0.25)
        for it in range(iters):
            beta = min(1.0, 0.06 * 1.22 ** it); g, self.score = self.posteriors(beta)
            self.fit_from(g, 0.10 if it > 12 else 0.2)
            if log: log(it, beta, self.score)
        return self

    def words(self, l):
        """[(word, start, end)] in seconds"""
        path, _ = self.viterbi(l); w = l.wid[path]; out = []
        for i, (txt, _) in enumerate(l.words):
            f = np.where(w == i)[0]; a, b = f[0], f[-1] + 1
            if i == 0: a = 0 if a < 40 else a                           # a soft first sound belongs to the word
            elif a - last > 8:                                          # after a pause: wait for the voice to rise
                v = a + int(np.argmax(l.db[a:b] > l.db[a:b].max() - 12))  # surely voice; go back to where that sound began
                while v > a and l.db[max(v - 4, a):v].max() > -32: v -= 1
                a = v
            out.append((txt, a * HOP / SR, b * HOP / SR)); last = b
        return out

    def save(self, path):
        np.savez_compressed(path, names=np.array([f'{p} {k}' for p, k in self.names]), mu=self.mu.astype(np.float32), var=self.var.astype(np.float32), mu0=self.mu0.astype(np.float32), sd0=self.sd0.astype(np.float32))

    def adapt(self, path, iters=6, weight=40.0):
        """Start from a saved model of the same voice and fine-tune it on these lines."""
        z = np.load(path); at = {n: i for i, n in enumerate(z['names'])}; k = [at[f'{p} {j}'] for p, j in self.names]
        self.mu0, self.sd0 = z['mu0'].astype(float), z['sd0'].astype(float)
        for l in self.lines: l.Z = (l.F - self.mu0) / self.sd0
        m0, v0 = z['mu'][k].astype(float), z['var'][k].astype(float); self.mu, self.var = m0, v0; self.pack()
        for _ in range(iters):
            g, self.score = self.posteriors(1.0); S, D = m0.shape; n, a, b = np.zeros(S), np.zeros((S, D)), np.zeros((S, D))
            for l, q in zip(self.lines, g):
                o = q @ np.eye(S)[l.ids]; n += o.sum(0); a += o.T @ l.Z; b += o.T @ (l.Z ** 2)
            N = (n + weight)[:, None]; self.mu = (a + weight * m0) / N; self.var = np.maximum((b + weight * (v0 + m0 ** 2)) / N - self.mu ** 2, 0.1)
        return self


def read_subs(path):
    """subs.txt -> {id: [[word, ...] per group]}, the ids that show no subtitles, and word starts set by hand (word@seconds in its line)"""
    d, hidden, fixed = {}, set(), {}
    for ln in open(path, encoding='utf8'):
        ln = ln.strip()
        if not ln or ln[0] == '#': continue
        k, v = ln.split(':', 1); v = v.strip()
        if v.startswith('- '): hidden.add(k); v = v[2:]
        d[k] = [g.split() for g in v.split('|')]; i = 0
        for g in d[k]:
            for j, w in enumerate(g):
                if '@' in w: g[j], s = w.split('@'); fixed.setdefault(k, {})[i] = float(s)
                i += 1
    return d, hidden, fixed
