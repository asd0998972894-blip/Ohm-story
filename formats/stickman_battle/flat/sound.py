"""FLAT STYLE — the sound of the fights. Everything is made with ohm_synth.py (numpy only, the channel's own sounds, free for commercial use).

    import sound as F
    F.setup(audio_folder, seconds)          # reads audio_folder/events.json (node render.mjs events episode.html audio/events.json)
    F.run(music)                            # music() -> A.Bus; writes music.wav, sfx_bed.wav, mix.wav (exactly `seconds` long)

The band (instruments, motifs, room, limiter, mix) is the one of the series (EP.1-3). New here: dry, short, close fight sounds.
The picture gives every sound its moment: contacts from s.fx(..., sfx), steps and slides from the feet, the air in front of a blow from the arm or leg.
Event names: dash swing block hit heavy huge clash slam stomp thump grab jump blade chain power + step slide strike (automatic).
"""
import importlib.util, json, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
_sp = importlib.util.spec_from_file_location('band', ROOT / 'episodes/2026-12-23_stickman_series_ep3/audio/band.py')
band = importlib.util.module_from_spec(_sp); sys.modules['band'] = band; _sp.loader.exec_module(band)
A, E, S, SR, rg = band.A, band.E, band.S, band.SR, band.rg
mixd, boom, sub, swish, beam, crackle, reverse, drop = A.mixd, A.boom, A.sub, A.swish, A.beam, A.crackle, A.reverse, A.drop
nz, env, hump, ramp, burst, swell, wind, energy, debris, metal, flap = (getattr(A, k) for k in 'nz env hump ramp burst swell wind energy debris metal flap'.split())
blank = lambda sec: np.zeros(int(sec * SR), dtype=np.float32)
EV, AUD, SEC = [], None, 0.0


def setup(aud, sec):
    """The series' builder works with one global length: set it to this film."""
    global EV, AUD, SEC
    AUD, SEC = Path(aud), sec; EV = sorted(json.loads((AUD / 'events.json').read_text())['events'], key=lambda e: e['t'])
    for m in (A, E): m.AUD, m.EV, m.TOTAL, m.N, m.blank = AUD, EV, sec, int(round(sec * SR)), (lambda s=sec: np.zeros(int(round(s * SR)), dtype=np.float32))


# ================================================================ building blocks
def air(d, lo, hi, pk=0.75, q=1.1, p=2.2):
    """Air in front of a fist: grows until pk * d (there the blow lands), then breaks off."""
    a = pk * d; t = S.t_(d); x = S.sweep_filter(S.noise(d), lambda u: lo * (hi / lo) ** min(1, u / a) if u < a else hi * (0.35 ** ((u - a) / (d - a + 1e-6))), q, 0.004)
    return nz(x * np.where(t < a, (t / a) ** p, np.exp(-(t - a) / (0.22 * (d - a) + 0.004))))


def links(n, d, seed=1, f=1500, a=1.0, b=1.0):
    r = rg(seed); x = blank(d)
    for _ in range(n):
        k, L = f * r.uniform(0.7, 1.5), r.uniform(0.04, 0.12); c = sum(S.sine(k * q, L) * env(L, L / 4) / (1 + 0.6 * i) for i, q in enumerate((1, 1.58, 2.76)))
        S.place(x, S.place(c.astype(np.float32), S.highpass(S.noise(0.008), 3000) * env(0.008, 0.002), 0, 0.8), r.beta(a, b) * (d - L), r.uniform(0.25, 1))
    return nz(x)


def knock(v=0, low=1.0, hard=1.0):
    """Forearm on forearm: short and dry."""
    r = rg(300 + v); f = r.uniform(0.88, 1.14) * low
    return nz(S.soft_clip(mixd(0.2, (S.sine(S.glide(290 * f, 105 * f, 0.09), 0.09) * env(0.09, 0.02), 0, 0.6), (burst(0.06, 900 * f, 0.9, 0.013), 0, 1.35), (burst(0.05, 2100 * f, 0.8, 0.008), 0, 0.7), (S.highpass(S.noise(0.014), 2800) * env(0.014, 0.0035), 0, 0.75 * hard), (S.lowpass(S.noise(0.18), 1300) * env(0.18, 0.034), 0, 0.3)), 2.2))


def fist(v=0, low=1.0, hard=1.0):
    """Fist or foot in a body: a deep push with a slap on it."""
    r = rg(320 + v); f = r.uniform(0.9, 1.12) * low
    return nz(S.soft_clip(mixd(0.36, (S.sine(S.glide(185 * f, 50 * f, 0.2), 0.2) * env(0.2, 0.062), 0, 1.25), (burst(0.09, 1550 * f, 0.7, 0.017), 0, 1.15 * hard), (burst(0.14, 560 * f, 0.8, 0.032), 0, 0.85), (S.highpass(S.noise(0.01), 3500) * env(0.01, 0.0025), 0, 0.5 * hard), (S.lowpass(S.noise(0.34), 700) * env(0.34, 0.07), 0, 0.4)), 2.6))


def scrape(d, p, v=0):
    """A shoe over stone."""
    r = rg(340 + v); t = S.t_(d); g = 0.65 + 0.35 * np.sign(np.sin(2 * np.pi * r.uniform(31, 47) * t + 2 * np.sin(9 * t)))
    return nz(S.sweep_filter(S.noise(d) * g, lambda u: r.uniform(0.97, 1.03) * (1900 - 1000 * u / d) * (0.8 + 0.25 * p), 0.8, 0.008) * np.minimum(1, t / 0.018) * (1 - t / d) ** 0.8)


def flameloop(d):
    t = S.t_(d); return S.fade(nz(mixd(d, (nz(S.bandpass(S.noise(d), 520, 0.6) * (0.65 + 0.35 * np.sin(2 * np.pi * 11 * t + 2 * np.sin(5 * t)))), 0, 1.0), (nz(S.bandpass(S.noise(d), 2400, 0.8) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 7.3 * t)))), 0, 0.35), (crackle(int(34 * d), d), 0, 0.4), (nz(S.sine(S.glide(82, 164, d), d) + 0.5 * S.sine(S.glide(123.6, 247, d), d)), 0, 0.5)) * (0.45 + 0.55 * ramp(d, 0.8))), 0.03, 0.04)


# ================================================================ one recipe per event: (level, number of takes, time of the contact inside the sound, recipe(take))
R = {
    'block': (0.7, 6, 0, lambda v: mixd(0.42, (knock(v), 0, 1), (fist(v, 1.35, 0.6), 0, 0.28), (burst(0.3, 1500, 0.6, 0.05), 0.004, 0.12))),
    'hit': (0.85, 5, 0, lambda v: mixd(0.6, (fist(v), 0, 1), (sub(0.5, 120, 40), 0, 0.35))),
    'heavy': (1.05, 5, 0, lambda v: mixd(1.3, (fist(10 + v, 0.86, 1.1), 0, 1.1), (boom(1.2, 0.75), 0, 0.62), (swish(0.34, 3200, 260), 0.015, 0.3), (debris(4, 0.7, 350 + v), 0.05, 0.12))),
    'huge': (1.5, 2, 0, lambda v: mixd(3.0, (fist(20 + v, 0.72, 1.2), 0, 1.0), (boom(2.8, 1.6), 0, 1.25), (E.distort(burst(0.4, 420, 0.7, 0.09), 3), 0, 0.5), (S.whoosh(1.1, 4800, 150, 0.9), 0.01, 0.5), (S.roar(1.4), 0.02, 0.3), (metal(104, 1.8, 352 + v), 0, 0.2), (debris(14, 1.8, 354 + v, 1.4), 0.1, 0.25))),
    'clash': (1.05, 3, 0, lambda v: mixd(1.4, (knock(20 + v, 0.8, 1.2), 0, 1.1), (fist(30 + v, 0.8), 0, 0.6), (boom(1.2, 0.7), 0, 0.6), (metal(390 + 50 * v, 0.9, 356 + v), 0, 0.13), (swish(0.5, 4200, 240), 0.01, 0.35))),
    'slam': (1.25, 3, 0, lambda v: mixd(1.9, (boom(1.7, 1.0), 0, 1.0), (fist(40 + v, 0.62, 0.8), 0, 0.8), (S.crunch(3), 0, 0.35), (debris(18, 1.6, 360 + v, 1.3), 0.02, 0.5))),
    'stomp': (0.92, 3, 0, lambda v: mixd(1.2, (boom(1.0, 0.6), 0, 0.8), (knock(30 + v, 0.55, 0.8), 0, 0.8), (S.crunch(2), 0, 0.3), (debris(10, 1.0, 364 + v, 1.2), 0.02, 0.45))),
    'thump': (0.6, 3, 0, lambda v: mixd(0.6, (S.thud(0.4), 0, 1), (burst(0.2, 520, 0.7, 0.05), 0, 0.6), (debris(4, 0.5, 368 + v), 0.05, 0.25))),
    'grab': (0.7, 4, 0, lambda v: mixd(0.4, (burst(0.06, 1250 + 120 * v, 0.8, 0.013), 0, 1), (burst(0.14, 480, 0.8, 0.03), 0, 0.8), (S.thud(0.2), 0, 0.45), (burst(0.09, 2300, 0.8, 0.03), 0.045, 0.25))),
    'jump': (0.5, 3, 0.03, lambda v: mixd(0.5, (S.thud(0.2), 0.02, 0.7), (air(0.42, 240, 2600, 0.45, 1.0, 1.2), 0, 0.8), (flap(v, 0.4), 0.03, 0.25))),
    'dash': (0.62, 5, 0.03, lambda v: mixd(0.6, (S.thud(0.22), 0.02, 0.7), (air(0.5, 230 + 30 * v, 4300 + 300 * v, 0.34, 0.9, 1.2), 0, 1.0), (burst(0.2, 1500, 0.7, 0.05), 0.02, 0.3), (flap(v, 0.4), 0.05, 0.2))),
    'swing': (0.5, 6, 0.15, lambda v: air(0.3, 280 + 40 * v, 3000 + 260 * v, 0.5, 1.0, 1.8)),
    'blade': (0.84, 4, 0, lambda v: mixd(1.1, (metal((1480, 1710, 1320, 1890)[v], 0.9, 372 + v), 0, 0.75), (metal((2790, 3160, 2510, 3380)[v], 0.6, 376 + v), 0.002, 0.4), (knock(40 + v, 1.1), 0, 0.5), (S.bandpass(S.noise(0.14), 5200, 1.2) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 90 * S.t_(0.14)))) * ramp(0.14, 0.5)[::-1], 0, 0.3))),
    'chain': (0.84, 4, 0, lambda v: mixd(0.9, (metal(820 + 120 * v, 0.6, 380 + v), 0, 0.5), (links(16, 0.7, 384 + v, 1500, 1, 2.4), 0, 0.7), (knock(50 + v, 1.2), 0, 0.6), (S.highpass(S.noise(0.05), 2400) * env(0.05, 0.009), 0, 0.5))),
    'power': (0.62, 1, 0, lambda v: mixd(1.6, (swish(0.4, 220, 5200), 0, 0.6), (S.thud(0.4), 0, 0.6), (S.zap(0.5, 5), 0, 0.35), (S.roar(1.0), 0, 0.5))),
    'step': (0.2, 9, 0, lambda v: mixd(0.16, (S.sine(S.glide(130, 62, 0.09), 0.09) * env(0.09, 0.024), 0, 1), (burst(0.05, 1300 + 170 * v, 0.7, 0.011), 0, 0.6), (burst(0.07, 3600, 0.9, 0.012), 0.012, 0.15))),
}
PUNCH = lambda v: air(0.17, 420 + 40 * v, 3300 + 220 * v, 0.82, 1.0)
KICK = lambda v: air(0.25, 210 + 20 * v, 2100 + 160 * v, 0.84, 0.9)
EDGE = lambda v: mixd(0.4, (air(0.2, 1500, 7600 + 300 * v, 0.8, 1.2), 0, 1), (metal(3050 + 210 * v, 0.24, 390 + v), 0.1, 0.07))
BLADES = {'GREEN'}                                                                           # their blows cut the air
HEAVY = {'RAVEN': 0.74}                                                                      # deeper steps and blows for the big ones
DUCK = {'huge': 0.42, 'slam': 0.62, 'heavy': 0.78, 'clash': 0.72}                            # the music steps back for them


def bed(ev=None):
    """All sounds of the picture on one stereo bus. Before a huge blow the tails of everything older are pushed down: it lands in a clean space."""
    B, cache, cnt, last = A.Bus(), {}, {}, {}
    def get(k, f):
        if k not in cache: S._rng = rg(sum(map(ord, str(k)))); cache[k] = np.asarray(f(), dtype=np.float32)
        return cache[k]
    ev = EV if ev is None else ev; miss = {e['sfx'] for e in ev} - set(R) - {'strike', 'slide', 'silence', 'flame'}
    if miss: raise SystemExit(f'no recipe for: {sorted(miss)}')
    for e in ev:
        t, n, p, pan, v = e['t'], e['sfx'], e.get('p', 1), float(np.clip(0.62 * e['pan'], -0.85, 0.85)), cnt.get(e['sfx'], 0); cnt[n] = v + 1; who = e.get('id')
        if n == 'silence': B.cut(t, 0.08, 1 - p); continue
        if n in ('huge', 'slam'): B.cut(max(0, t - 0.035), 0.035, 0.4 if n == 'huge' else 0.6)
        if n == 'strike':
            k = 'E' if who in BLADES and not e.get('kick') else 'K' if e.get('kick') else 'P'; x = get((k, v % 5), lambda: {'E': EDGE, 'K': KICK, 'P': PUNCH}[k](v % 5)); at = {'E': 0.16, 'K': 0.21, 'P': 0.14}[k]
            if who in HEAVY: x = get((k, v % 5, 'low'), lambda: nz(S.lowpass(np.interp(np.arange(0, len(x), HEAVY[who]), np.arange(len(x)), x).astype(np.float32), 5200))); at /= HEAVY[who]; B.put(get(('rattle', v % 4), lambda: links(7, 0.4, 330 + v % 4, 1700)), t - 0.05, 0.05 * p, pan)
            B.put(x, t - at, 0.3 * p, pan)
        elif n == 'slide':
            if t - last.get(('s', who), -9) < 0.12: continue
            d = round(min(1.1, 0.1 + e['n'] / 24), 2); last[('s', who)] = t + d - 0.1; B.put(get((n, d, round(p, 1), v % 3), lambda: scrape(d, p, v % 3)), t - 0.02, 0.12 * p, pan)
        elif n == 'step':
            low = HEAVY.get(who, 1); x = get((n, v % 9, low), lambda: nz(R['step'][3](v % 9)) if low == 1 else nz(np.interp(np.arange(0, int(0.16 * SR), low), np.arange(int(0.16 * SR)), R['step'][3](v % 9)).astype(np.float32))); B.put(x, t, R['step'][0] * (0.35 + 0.65 * p) * (1 if low == 1 else 1.35), pan)
        elif n == 'flame': B.put(get((n, e['n']), lambda: flameloop(e['n'] / 24)), t, 0.4 * p, pan)
        else:
            lv, takes, c, f = R[n]; B.put(get((n, v % takes), lambda: nz(f(v % takes))), t - c, lv * (0.55 + 0.45 * p), pan * (0.5 if n in ('huge', 'slam') else 1))
    return B


# ================================================================ mix
VOL, CEIL = A.VOL, 0.62


def master():
    """The blows push the music down for a moment, then one limiter holds both together (the light touch of EP.3)."""
    m, s = A.eq(A.rd(AUD / 'music_raw.wav')), A.eq(A.rd(AUD / 'sfx_bed_raw.wav')); a, b = (10 ** (VOL[k] / 20) for k in ('music', 'sfx_bed')); N = A.N; h = SR // 200; k = N // h; pos = (np.arange(k) + 0.5) * h; t = np.arange(N)
    e = A.follow(np.sqrt(((s[:k * h] * b).reshape(k, h, 2) ** 2).mean((1, 2))), 0.12, h / SR); m *= np.interp(t, pos, 1 - 0.36 * np.clip(e / 0.2, 0, 1)).astype(np.float32)[:, None]
    A.N = k * h; over = np.maximum(1, A.true_peak((m * a + s * b)[:k * h], h) / CEIL); A.N = N; over = np.maximum.reduce([np.roll(over, -i) for i in range(-1, 4)]); G = 1 / (1 + A.follow(over - 1, 0.09, h / SR))
    print(f'limiter: works {np.mean(G < 0.98) * 100:.0f}% of the time, most {20 * np.log10(G.min()):.1f} dB'); G = np.interp(t, pos, G).astype(np.float32)[:, None]; S.write(AUD / 'music.wav', m * G); S.write(AUD / 'sfx_bed.wav', s * G)


def run(music, ambience=None, vol=(-4.0, -4.5), fade=0.3, black=()):
    """music(): returns a Bus. ambience(bus): adds quiet long sounds of the place to the effects. black: [(from, to)] complete silence."""
    N = A.N; VOL.update(music=vol[0], sfx_bed=vol[1])
    def done(y, name):
        for a, b in black: i, j, f = int(a * SR), int(b * SR), int(0.12 * SR); y[i:i + f] *= (np.linspace(1, 0, f) ** 2)[:, None]; y[i + f:j] = 0
        y[-int(fade * SR):] *= np.linspace(1, 0, int(fade * SR))[:, None]; S.write(AUD / name, y / np.max(np.abs(y)) * 0.92)
    def build(kind):
        if kind == 'music':
            S._rng = rg(7); x = music().x; g = np.ones(N, dtype=np.float32)
            for e in EV:
                k = DUCK.get(e['sfx'])
                if k: i = int(e['t'] * SR); L = min(int(0.42 * SR), N - i); g[i:i + L] = np.minimum(g[i:i + L], np.linspace(k, 1, L))
            done(A.room(S.soft_clip(x * g * 0.8, 1.2), 1.4, 0.2, 21), 'music_raw.wav')
        else:
            B = bed()
            if ambience: S._rng = rg(5); ambience(B)
            done(A.room(S.soft_clip(B.x * 0.75, 1.3), 1.2, 0.13, 31), 'sfx_bed_raw.wav')
        return kind
    A.build, A.master = build, master; build_and_mix(build)


def build_and_mix(build):
    import subprocess
    kinds = [k for k in ('music', 'sfx') if len(sys.argv) < 2 or k in sys.argv[1:]]
    for k in kinds: build(k)
    master(); S.write(AUD / 'silence.wav', np.zeros(int(round((SEC - 1.5) * SR)), dtype=np.float32))      # ohm_mix adds a 1.5 s tail
    rel = lambda f: (AUD / f).resolve().relative_to(ROOT)
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{SEC},{rel("music.wav")},{VOL["music"]}\n'); (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{rel("sfx_bed.wav")},{VOL["sfx_bed"]}\n')
    subprocess.run([sys.executable, str(ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'), '--sfx', str(AUD / 'sfx.csv'), '--tp', '-2.0', '--out', str(AUD / 'mix.wav')], check=True, cwd=ROOT)
