#!/usr/bin/env python3
"""สร้างเสียงประกอบทั้งหมดของตัวอย่าง "โอมกางอาณาเขต" ด้วยโค้ดล้วน (numpy) ไม่ใช้ไฟล์เสียงหรือโมเดล AI
ไทม์ไลน์ตรงกับ engine/episodes/2026-12-17_domain_demo/shot01.js
    python3 make_sfx.py out.wav
"""
import sys, wave
import numpy as np

SR = 48000
DUR = 10.0
T_SIGN, T_BOOM, T_END = 1.6, 3.6, 8.4
N = int(SR * DUR)
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)


def t_axis(d):
    return np.arange(int(d * SR)) / SR


def place(sig, at, gain=1.0, pan=0.0):
    """mix a mono (or (2,n) stereo) signal into the bus at time `at` (s); pan -1..1"""
    i = int(at * SR)
    if sig.ndim == 1:
        l, r = sig * np.sqrt(0.5 * (1 - pan)), sig * np.sqrt(0.5 * (1 + pan))
    else:
        l, r = sig
    n = min(len(l), N - i)
    if n <= 0:
        return
    L[i:i + n] += l[:n] * gain
    R[i:i + n] += r[:n] * gain


def onepole_lp(x, fc):
    """one-pole low-pass; fc can be a scalar or an array (sweeping cutoff)"""
    fc = np.broadcast_to(np.asarray(fc, float), x.shape)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s
        y[i] = s
    return y


def hp(x, fc):
    return x - onepole_lp(x, fc)


def env_ad(n, a, d, curve=4.0):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-6), np.exp(-(t - a) / d * curve / 4))
    return e


def saw(f, t, phase=0.0):
    return 2 * ((f * t + phase) % 1.0) - 1


def reverb(x, secs=2.2, mix=0.35, seed=3):
    """cheap stereo reverb: convolve with exponentially decaying noise (FFT)"""
    r = np.random.default_rng(seed)
    n = int(secs * SR)
    decay = np.exp(-np.arange(n) / SR * 6.9 / secs)
    out = []
    for ch in range(2):
        ir = r.standard_normal(n) * decay
        ir = onepole_lp(ir, 5000) if ch == 0 else onepole_lp(ir, 4500)
        ir /= np.sqrt(np.sum(ir ** 2))
        m = len(x) + n - 1
        nfft = 1 << (m - 1).bit_length()
        y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[:len(x)]
        out.append(x * (1 - mix) + y * mix * 2.2)
    return np.array(out)


# ---------------- sounds ----------------
def pop_blip(pitch=1.0):
    t = t_axis(0.12)
    f = (1400 - 700 * np.minimum(1, t / 0.05)) * pitch
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38)
    s += rng.standard_normal(len(t)) * np.exp(-t * 300) * 0.25      # tiny click on the attack
    return s * 0.5


def heartbeat():
    t = t_axis(0.5)
    def thump(t0, amp):
        tt = np.maximum(0, t - t0)
        return np.sin(2 * np.pi * (48 + 30 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14) * (t >= t0) * amp
    return thump(0, 1.0) + thump(0.17, 0.7)


def whoosh(d=0.7, f0=300, f1=3000, peak=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    e = np.sin(np.pi * np.minimum(1, t / d) ** (peak / (1 - peak + 1e-6) * 0.5 + 0.3)) ** 2
    fc = f0 * (f1 / f0) ** np.minimum(1, t / (d * peak))
    return onepole_lp(rng.standard_normal(n), fc) * e * 1.6


def boom():
    t = t_axis(3.0)
    f = 35 + 125 * np.exp(-t * 6)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    sub = np.sin(2 * np.pi * 38 * t) * np.exp(-t * 0.9) * 0.6
    crack = hp(rng.standard_normal(len(t)), 1500) * np.exp(-t * 28) * 0.9
    rumble = onepole_lp(rng.standard_normal(len(t)), 180) * np.exp(-t * 1.2) * 3.0
    return np.tanh((body + sub + crack + rumble) * 1.4)


def shimmer(d=4.5, seed=11):
    r = np.random.default_rng(seed); t = t_axis(d); s = np.zeros(len(t))
    for k, f in enumerate([1174.66, 1760.0, 2349.3, 2637.0, 3520.0, 4698.6]):  # D6 A6 D7 E7 ...
        s += np.sin(2 * np.pi * f * t + r.random() * 6) * np.exp(-t * (0.9 + k * 0.25)) * (0.5 + 0.5 * np.sin(2 * np.pi * (5 + k) * t)) / (k + 1.5)
    return s * np.minimum(1, t / 0.05)


def pad(d):
    """D minor add9 pad, detuned saws through a slowly breathing low-pass"""
    t = t_axis(d); s = np.zeros(len(t))
    notes = [73.42, 110.0, 146.83, 174.61, 220.0, 329.63]          # D2 A2 D3 F3 A3 E4
    for i, f in enumerate(notes):
        for det in (-0.12, 0.0, 0.13):
            s += saw(f * (1 + det / 100 * 6), t, phase=(i * 0.37 + det) % 1) / len(notes)
    fc = 500 + 900 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.18 * t - 1.5))
    s = onepole_lp(onepole_lp(s, fc), fc * 1.5)
    return s * (0.75 + 0.25 * np.sin(2 * np.pi * 0.9 * t))        # gentle pulse


def bell(f=587.33, d=2.5):
    t = t_axis(d); s = np.zeros(len(t))
    for ratio, amp, dec in [(1, 1, 1.5), (2.0, 0.5, 2.2), (3.01, 0.3, 3.0), (4.2, 0.15, 4.0)]:
        s += np.sin(2 * np.pi * f * ratio * t) * amp * np.exp(-t * dec)
    return s * np.minimum(1, t / 0.004) * 0.4


# ---------------- arrangement ----------------
# 1) calm, focused opening: low drone that keeps rising until the domain opens
t = t_axis(T_BOOM)
drone = (np.sin(2 * np.pi * 55 * t) * 0.6 + saw(55.3, t) * 0.25 + saw(82.6, t) * 0.18)
drone = onepole_lp(drone, 180 + 900 * (t / T_BOOM) ** 2)
drone *= np.minimum(1, t / 0.8) * (0.35 + 0.65 * (t / T_BOOM) ** 1.5)
drone[int((T_BOOM - 0.08) * SR):] *= np.linspace(1, 0, len(drone) - int((T_BOOM - 0.08) * SR))  # dead air right before the hit
place(drone, 0, 0.55)
wind = onepole_lp(rng.standard_normal(int(2.2 * SR)), 400) * np.sin(np.pi * np.linspace(0, 1, int(2.2 * SR))) * 1.5
place(wind, 0, 0.25)

# text pops (each line of kinetic type gets a soft blip)
for at, p, pan in [(0.15, 1.0, -0.2), (0.3, 0.8, 0.0), (0.6, 1.2, 0.2), (T_SIGN - 0.05, 1.0, 0.0), (T_SIGN, 0.8, 0.0),
                   (T_BOOM + 0.35, 1.1, 0.1), (T_BOOM + 2.6, 0.9, -0.1), (T_END + 0.1, 1.0, -0.1), (T_END + 0.4, 1.25, 0.1)]:
    place(pop_blip(p), at, 0.35, pan)

# 2) charging: hand sign whoosh, heartbeat speeding up, riser into the hit
place(whoosh(0.55, 400, 4000, 0.7), T_SIGN - 0.25, 0.35)
for at in [1.85, 2.45, 2.95, 3.25, 3.45]:
    place(heartbeat(), at, 0.9)
d = T_BOOM - 0.05 - T_SIGN; t = t_axis(d); k = t / d
riser_noise = onepole_lp(rng.standard_normal(len(t)), 300 * (40 ** k)) * k ** 2 * 1.4
riser_tone = np.sin(2 * np.pi * np.cumsum(180 * (9 ** k)) / SR) * k ** 2.5 * (0.6 + 0.4 * np.sin(2 * np.pi * (4 + 20 * k) * t))
place(reverb(riser_noise + riser_tone * 0.5, 1.2, 0.25), T_SIGN, 0.45)

# 3) DOMAIN EXPANSION: boom + crack + shimmering light, all in a big space
place(reverb(boom(), 2.8, 0.3, seed=5), T_BOOM, 1.0)
place(reverb(shimmer(), 3.0, 0.5, seed=9), T_BOOM + 0.02, 0.5)
place(whoosh(1.2, 2500, 200, 0.15), T_BOOM, 0.45)                 # the shockwave rushing past

# 4) inside the domain: pad + twinkles + camera whoosh
pd = pad(DUR - T_BOOM - 0.1)
fade = np.minimum(1, t_axis(DUR - T_BOOM - 0.1) / 1.0) * np.minimum(1, (DUR - T_BOOM - 0.1 - t_axis(DUR - T_BOOM - 0.1)) / 1.2)
place(reverb(pd * fade, 2.0, 0.35, seed=2), T_BOOM + 0.1, 0.28)
tw = np.random.default_rng(21)
for i in range(16):
    at = T_BOOM + 0.6 + tw.random() * (T_END - T_BOOM)
    f = 2000 * 2 ** (tw.integers(0, 4) * 7 / 12 + tw.integers(0, 2))
    tt = t_axis(0.6)
    place(np.sin(2 * np.pi * f * tt) * np.exp(-tt * 9) * 0.25, at, 0.35, tw.random() * 1.6 - 0.8)
place(whoosh(1.3, 200, 1200, 0.5), T_BOOM + 1.1, 0.25)

# 5) end card: soft bell
place(reverb(bell(587.33) + bell(880.0) * 0.6, 2.5, 0.4, seed=4), T_END + 0.4, 0.45)

# ---------------- master ----------------
mix = np.stack([L, R])
mix = np.tanh(mix * 1.1) / np.tanh(1.1)                         # gentle glue limiter
mix /= np.max(np.abs(mix)) / 0.89
pcm = (np.clip(mix.T, -1, 1) * 32767).astype('<i2')
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'sfx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('OK', sys.argv[1] if len(sys.argv) > 1 else 'sfx.wav')
