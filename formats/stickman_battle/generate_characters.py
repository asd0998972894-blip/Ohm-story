#!/usr/bin/env python3
"""
OHMSTORY — Stickman Battle Character Generator
==============================================
สร้างตัวละคร Stickman Anime Battle 10 ตัว ด้วยโค้ดล้วน (Pillow + numpy)
ไม่ใช้ AI API ใด ๆ: ไม่มีค่าใช้จ่าย ภาพเป็นของช่องเอง และทุกตัวใช้โครงกระดูกชุดเดียวกัน
จึงมีสัดส่วนเหมือนกันทุกตัว ต่างกันแค่ท่าทาง สีออร่า และเอฟเฟกต์พลัง

วิธีใช้:
    python3 formats/stickman_battle/generate_characters.py

ผลลัพธ์: formats/stickman_battle/OHMSTORY_CHARACTERS/01_RED_BLOOD.png ... 10_MAGENTA_GRAVITY.png
- PNG พื้นหลังโปร่งใส 1024x1024 ตัวละครเต็มตัวอยู่กลางภาพ
- สร้างทีละภาพ แล้วตรวจไฟล์ทันที ถ้าตรวจไม่ผ่านจะสร้างใหม่อัตโนมัติ (สูงสุด 3 ครั้ง)
- จบด้วยรายงานการตรวจของทั้ง 10 ไฟล์ (exit code 1 ถ้ามีไฟล์ไม่ผ่าน)
"""
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 1024          # ขนาดภาพสุดท้าย
SS = 2               # วาดที่ 2 เท่าแล้วย่อ เพื่อให้ขอบเนียน
W = SIZE * SS
OUT_DIR = Path(__file__).resolve().parent / "OHMSTORY_CHARACTERS"
MAX_ATTEMPTS = 3

WHITE = (255, 255, 255)
BLACK = (0, 0, 0)

# ---------------------------------------------------------------------------
# โครงกระดูก Stickman (ใช้ร่วมกันทุกตัว = สัดส่วนเหมือนกันทุกตัว) หน่วยเป็นพิกเซลของภาพ 1024
# ---------------------------------------------------------------------------
HEAD_R = 60
NECK = 14
TORSO = 190
UPPER_ARM = 118
FOREARM = 112
THIGH = 150
SHIN = 148
FOOT = 30
LIMB_W = 24
TORSO_W = 30
FIST_R = 18
GROUND_Y = 872


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def vec(angle_deg):
    """ทิศทางบนจอ: 0 = ลง, 90 = ขวา, 180 = ขึ้น, -90 = ซ้าย"""
    r = math.radians(angle_deg)
    return (math.sin(r), math.cos(r))


def add(p, d, length=1.0):
    return (p[0] + d[0] * length, p[1] + d[1] * length)


def build_skeleton(pose):
    """คำนวณตำแหน่งข้อต่อจากมุมของท่า แล้ววางเท้าบนพื้นและจัดตัวให้อยู่กลางภาพ"""
    lean = pose.get("lean", 0)
    up = vec(180 - lean)
    J = {"P": (0.0, 0.0)}
    J["N"] = add(J["P"], up, TORSO)
    J["S"] = add(J["P"], up, TORSO - 12)
    J["H"] = add(J["N"], up, NECK + HEAD_R)
    for side in "LR":
        ua, la = pose["arm" + side]
        J["e" + side] = add(J["S"], vec(ua), UPPER_ARM)
        J["h" + side] = add(J["e" + side], vec(la), FOREARM)
        ul, ll = pose["leg" + side]
        J["k" + side] = add(J["P"], vec(ul), THIGH)
        J["a" + side] = add(J["k" + side], vec(ll), SHIN)
        fd = -1 if side == "L" else 1
        J["t" + side] = (J["a" + side][0] + fd * FOOT, J["a" + side][1])

    xs = [p[0] for p in J.values()] + [J["H"][0] - HEAD_R, J["H"][0] + HEAD_R]
    feet_y = max(J["aL"][1], J["aR"][1]) + LIMB_W / 2
    dx = SIZE / 2 + pose.get("x_shift", 0) - (min(xs) + max(xs)) / 2
    dy = GROUND_Y - feet_y
    return {k: (x + dx, y + dy) for k, (x, y) in J.items()}


# ---------------------------------------------------------------------------
# เครื่องมือวาด: Mask (ขาวดำ วาดรูปทรง) และ Layer (ระบายสี + เรืองแสง)
# ---------------------------------------------------------------------------
class Mask:
    def __init__(self):
        self.im = Image.new("L", (W, W), 0)
        self.d = ImageDraw.Draw(self.im)

    @staticmethod
    def _p(pts):
        return [(x * SS, y * SS) for x, y in pts]

    def line(self, pts, w, v=255, caps=True):
        if len(pts) < 2:
            return
        self.d.line(self._p(pts), fill=v, width=max(1, int(round(w * SS))), joint="curve")
        if caps and w >= 3:
            for p in (pts[0], pts[-1]):
                self.circle(p, w / 2, v)

    def circle(self, c, r, v=255, width=0):
        x, y, r = c[0] * SS, c[1] * SS, r * SS
        if width:
            self.d.ellipse([x - r, y - r, x + r, y + r], outline=v, width=max(1, int(width * SS)))
        else:
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=v)

    def ellipse(self, c, rx, ry, v=255):
        x, y = c[0] * SS, c[1] * SS
        self.d.ellipse([x - rx * SS, y - ry * SS, x + rx * SS, y + ry * SS], fill=v)

    def poly(self, pts, v=255):
        if len(pts) >= 3:
            self.d.polygon(self._p(pts), fill=v)


def _lut(alpha):
    return [min(255, int(i * alpha)) for i in range(256)]


class Layer:
    def __init__(self):
        self.img = Image.new("RGBA", (W, W), (0, 0, 0, 0))

    def _over(self, mask, color, alpha):
        a = mask if alpha == 1 else mask.point(_lut(alpha))
        lay = Image.new("RGBA", (W, W), tuple(color) + (0,))
        lay.putalpha(a)
        self.img.alpha_composite(lay)

    def add(self, mask, color, alpha=1.0, glow=(), core=True, core_color=None, blur=0):
        m = mask.im if isinstance(mask, Mask) else mask
        if blur:
            m = m.filter(ImageFilter.GaussianBlur(blur * SS))
        for radius, strength in glow:
            self._over(m.filter(ImageFilter.GaussianBlur(radius * SS)), color, alpha * strength)
        if core:
            self._over(m, core_color or color, alpha)


# ---------------------------------------------------------------------------
# ตัวช่วยเรขาคณิต
# ---------------------------------------------------------------------------
def resample(path, n):
    """แบ่งเส้นทาง (หลายจุด) เป็น n จุดเท่า ๆ กัน คืน (x, y, nx, ny) โดย n = เวกเตอร์ตั้งฉาก"""
    seg = [math.dist(a, b) for a, b in zip(path, path[1:])]
    total = sum(seg) or 1
    out = []
    for i in range(n):
        s = total * i / (n - 1)
        k = 0
        while k < len(seg) - 1 and s > seg[k]:
            s -= seg[k]
            k += 1
        a, b = path[k], path[k + 1]
        t = min(1.0, s / (seg[k] or 1))
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        out.append((a[0] + dx * t, a[1] + dy * t, -dy / L, dx / L))
    return out


def ellipse_pts(c, rx, ry, rot=0.0, t0=0.0, t1=2 * math.pi, n=160):
    cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    pts = []
    for i in range(n + 1):
        t = t0 + (t1 - t0) * i / n
        x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append((c[0] + x * cr - y * sr, c[1] + x * sr + y * cr))
    return pts


def ring_halves(c, rx, ry, rot=0.0):
    """คืน (ครึ่งหลัง, ครึ่งหน้า) ของวงแหวนเอียง เพื่อให้วงแหวนอ้อมหลังและหน้าตัวละคร"""
    back = ellipse_pts(c, rx, ry, rot, math.pi, 2 * math.pi)
    front = ellipse_pts(c, rx, ry, rot, 0, math.pi)
    return back, front


def annulus(rng, c, rmin, rmax, n, squash=1.0, amin=0, amax=360):
    pts = []
    for _ in range(n):
        a = math.radians(rng.uniform(amin, amax))
        r = math.sqrt(rng.uniform(rmin ** 2, rmax ** 2))
        pts.append((c[0] + r * math.cos(a), c[1] + r * math.sin(a) * squash))
    return pts


def bolt(rng, a, b, disp, depth=5):
    """เส้นฟ้าผ่าหยัก ๆ แบบ midpoint displacement"""
    pts = [a, b]
    for _ in range(depth):
        new = [pts[0]]
        for p, q in zip(pts, pts[1:]):
            dx, dy = q[0] - p[0], q[1] - p[1]
            L = math.hypot(dx, dy) or 1
            off = rng.uniform(-disp, disp)
            new += [((p[0] + q[0]) / 2 - dy / L * off, (p[1] + q[1]) / 2 + dx / L * off), q]
        pts = new
        disp *= 0.55
    return pts


def flame_poly(base, h, w, sway):
    left, right = [], []
    for i in range(13):
        u = i / 12
        hw = w / 2 * (1 - u) ** 0.85 * min(1.0, 0.45 + u * 3)
        x = base[0] + sway * u * u
        y = base[1] - u * h
        left.append((x - hw, y))
        right.append((x + hw, y))
    return [(base[0], base[1] + w * 0.25)] + left + right[::-1]


def rock_poly(rng, c, r):
    n = rng.randint(6, 9)
    a0 = rng.uniform(0, math.tau)
    return [(c[0] + r * rng.uniform(0.65, 1.1) * math.cos(a0 + math.tau * i / n),
             c[1] + r * rng.uniform(0.65, 1.1) * math.sin(a0 + math.tau * i / n)) for i in range(n)]


def shard_poly(c, length, width, ang):
    d = (math.cos(ang), math.sin(ang))
    nrm = (-d[1], d[0])
    return [add(c, d, length / 2), add(c, nrm, width / 2), add(c, d, -length / 2), add(c, nrm, -width / 2)]


def sparkle(m, c, r, w=2):
    m.line([(c[0] - r, c[1]), (c[0] + r, c[1])], w, caps=False)
    m.line([(c[0], c[1] - r), (c[0], c[1] + r)], w, caps=False)
    m.circle(c, w * 1.2)


def center(J):
    return ((J["S"][0] + J["P"][0]) / 2, (J["S"][1] + J["P"][1]) / 2)


def forearm_dir(J, side):
    e, h = J["e" + side], J["h" + side]
    L = math.dist(e, h) or 1
    return ((h[0] - e[0]) / L, (h[1] - e[1]) / L)


# ---------------------------------------------------------------------------
# วาดร่าง Stickman สีดำสนิท
# ---------------------------------------------------------------------------
def draw_body(m, J, pose, offset=(0, 0), scale=1.0, v=255):
    piv = J["P"]

    def T(p):
        return (piv[0] + (p[0] - piv[0]) * scale + offset[0], piv[1] + (p[1] - piv[1]) * scale + offset[1])

    lw, tw = LIMB_W * scale, TORSO_W * scale
    m.line([T(J["P"]), T(J["N"])], tw, v)
    m.line([T(J["N"]), T(J["H"])], tw * 0.6, v)
    m.circle(T(J["H"]), HEAD_R * scale, v)
    for side in "LR":
        m.line([T(J["P"]), T(J["k" + side]), T(J["a" + side])], lw, v)
        m.line([T(J["a" + side]), T(J["t" + side])], lw * 0.85, v)
        m.line([T(J["S"]), T(J["e" + side]), T(J["h" + side])], lw, v)
        hand = pose.get("hands", {}).get(side, "fist")
        d = forearm_dir(J, side)
        h = T(J["h" + side])
        if hand == "fist":
            m.circle(add(h, d, 5 * scale), FIST_R * scale, v)
        else:  # มือแบ: ฝ่ามือ + นิ้ว 4 นิ้วกางออก
            m.circle(add(h, d, 4 * scale), 13 * scale, v)
            base = math.degrees(math.atan2(d[0], d[1]))
            for off in (-34, -12, 10, 32):
                f = vec(base + off)
                m.line([add(h, d, 6 * scale), add(add(h, d, 6 * scale), f, 24 * scale)], 7 * scale, v)


def draw_eyes(m, J, pose):
    hx, hy = J["H"]
    fx = pose.get("face", 0) * 14
    for sgn in (-1, 1):
        ex, ey = hx + fx + sgn * 21, hy + 2
        # ตาเฉียงเข้าหากลางหน้า ให้ดูดุดัน
        m.poly([(ex + sgn * 14, ey - 9), (ex - sgn * 11, ey - 1),
                (ex - sgn * 10, ey + 5), (ex + sgn * 12, ey + 4)])


def ground_glow(back, J, c, alpha=0.4):
    m = Mask()
    gx = (J["aL"][0] + J["aR"][0]) / 2
    m.ellipse((gx, GROUND_Y + 4), 150, 22)
    back.add(m, c, alpha, blur=18)


# ---------------------------------------------------------------------------
# เอฟเฟกต์พลังของแต่ละตัว: ฟังก์ชันวาดลงชั้นหลัง (back) และชั้นหน้า (front)
# ---------------------------------------------------------------------------
def fx_red(J, c, rng, back, front):
    light = mix(c, WHITE, 0.35)
    # ริบบิ้นเลือดหมุนเป็นเกลียวรอบแขน แล้วม้วนวนรอบกำปั้น
    rib = Mask()
    for side in "LR":
        pts = resample([J["S"], J["e" + side], J["h" + side]], 90)
        for ph in (0, math.pi):
            line = []
            for i, (x, y, nx, ny) in enumerate(pts):
                t = i / (len(pts) - 1)
                o = (8 + 24 * t) * math.sin(t * 5 * math.pi + ph)
                line.append((x + nx * o, y + ny * o))
            hx, hy = J["h" + side]
            for k in range(26):
                a = ph + k * 0.22
                r = 26 + k * 0.7
                line.append((hx + r * math.cos(a), hy + r * math.sin(a) * 0.8))
            rib.line(line, 5)
    front.add(rib, c, glow=[(12, 1.0), (4, 1.3)], core_color=light)
    # เส้นเลือดพลังงานแตกแขนงออกจากร่าง
    vein = Mask()
    limb = resample([J["hL"], J["eL"], J["S"], J["P"], J["kR"], J["aR"]], 30)
    for x, y, nx, ny in limb[::2]:
        s = rng.choice((-1, 1))
        end = (x + nx * s * rng.uniform(45, 95), y + ny * s * rng.uniform(45, 95))
        vein.line(bolt(rng, (x, y), end, 14, 4), 2.2, caps=False)
    back.add(vein, (150, 0, 25), glow=[(6, 1.2)], core_color=c)
    # เศษพลังสีแดงลอยรอบตัว
    drops = Mask()
    for p in annulus(rng, center(J), 150, 330, 55, 1.25):
        drops.circle(p, rng.uniform(2, 8))
    front.add(drops, c, glow=[(8, 1.2)], core_color=light)


def fx_blue(J, c, rng, back, front):
    light = mix(c, WHITE, 0.45)
    # น้ำแข็งแผ่กระจายบนพื้นใต้เท้า
    g = ((J["aL"][0] + J["aR"][0]) / 2, GROUND_Y + 6)
    patch = Mask()
    patch.ellipse(g, 240, 42)
    back.add(patch, light, 0.35, blur=10)
    cracks = Mask()
    for i in range(16):
        a = math.radians(i * 22.5 + rng.uniform(-8, 8))
        L = rng.uniform(120, 300)
        pts = bolt(rng, (0, 0), (L * math.cos(a), L * math.sin(a)), 22, 4)
        cracks.line([(g[0] + x, g[1] + y * 0.26) for x, y in pts], 3, caps=False)
    back.add(cracks, c, glow=[(6, 1.2)], core_color=WHITE)
    # ผลึกน้ำแข็งลอยรอบตัว + กลุ่มผลึกที่มือที่ยื่นออกไป
    hand = add(J["hR"], forearm_dir(J, "R"), 60)
    spots = annulus(rng, center(J), 180, 340, 22, 1.15) + annulus(rng, hand, 10, 70, 7)
    for i, p in enumerate(spots):
        L = rng.uniform(22, 62) if i < 22 else rng.uniform(30, 70)
        ang = math.atan2(p[1] - center(J)[1], p[0] - center(J)[0]) + rng.uniform(-0.6, 0.6)
        poly = shard_poly(p, L, L * 0.34, ang)
        fill, edge = Mask(), Mask()
        fill.poly(poly)
        edge.line(poly + [poly[0]], 2, caps=False)
        edge.line([poly[0], poly[2]], 1.5, caps=False)
        layer = back if (i % 3 == 0 and i < 22) else front
        layer.add(fill, light, 0.75 if layer is front else 0.45, glow=[(10, 0.9)])
        layer.add(edge, WHITE, 0.9)
    # เกล็ดหิมะเล็ก ๆ
    snow = Mask()
    for p in annulus(rng, center(J), 120, 360, 40, 1.2):
        snow.circle(p, rng.uniform(1.5, 3.5))
    for p in annulus(rng, center(J), 150, 330, 9, 1.2):
        r = rng.uniform(6, 11)
        for k in range(3):
            d = vec(k * 60 + 30)
            snow.line([add(p, d, -r), add(p, d, r)], 1.6, caps=False)
    front.add(snow, WHITE, glow=[(5, 1.0)])


def clock_face(m, c0, r, ticks=12, hands=None, width=4):
    m.circle(c0, r, width=width)
    for i in range(ticks):
        d = vec(i * 360 / ticks)
        long_ = (i % (ticks // 12 or 1) == 0) and ticks > 12
        m.line([add(c0, d, r - (16 if long_ else 9)), add(c0, d, r - 2)], 5 if long_ else 2.5, caps=False)
    if hands:
        for ang, frac, w in hands:
            m.line([c0, add(c0, vec(ang), r * frac)], w)
        m.circle(c0, width * 1.6)


def fx_yellow(J, c, rng, back, front):
    light = mix(c, WHITE, 0.5)
    C = center(J)
    # หน้าปัดนาฬิกาขนาดใหญ่ลอยอยู่หลังตัว
    dial = Mask()
    clock_face(dial, (C[0], C[1] - 30), 300, ticks=60, width=5)
    for i in range(12):
        p = add((C[0], C[1] - 30), vec(i * 30), 262)
        dial.poly(shard_poly(p, 20, 11, math.radians(i * 30 + 90)))
    dial.circle((C[0], C[1] - 30), 272, width=2)
    back.add(dial, c, 0.85, glow=[(10, 1.0)], core_color=light)
    # วงแหวนเวลาเอียงรอบเอว (อ้อมหลังและหน้า) เป็นเส้นประ
    bk, fr = ring_halves((C[0], J["P"][1] - 10), 330, 78, -10)
    for pts, layer in ((bk, back), (fr, front)):
        m = Mask()
        for i in range(0, len(pts) - 6, 10):
            m.line(pts[i:i + 6], 4, caps=False)
        layer.add(m, c, glow=[(8, 1.1)], core_color=light)
    # นาฬิกาหยุดเวลาลอยหน้าฝ่ามือ
    hc = add(J["hR"], forearm_dir(J, "R"), 78)
    hand_clock = Mask()
    clock_face(hand_clock, hc, 62, ticks=12, hands=[(150, 0.55, 5), (-70, 0.8, 3)])
    hand_clock.circle(hc, 48, width=1.5)
    front.add(hand_clock, c, glow=[(14, 1.2), (5, 1.0)], core_color=light)
    # เศษกระจกเวลา
    for p in annulus(rng, C, 150, 340, 18, 1.2):
        s = rng.uniform(14, 38)
        a0 = rng.uniform(0, math.tau)
        tri = [add(p, (math.cos(a0 + k * 2.1), math.sin(a0 + k * 2.1)), s * rng.uniform(0.6, 1.0)) for k in range(3)]
        f, e = Mask(), Mask()
        f.poly(tri)
        e.line(tri + [tri[0]], 1.8, caps=False)
        front.add(f, light, 0.45, glow=[(6, 0.8)])
        front.add(e, WHITE, 0.9)
    # เส้นแสงสีทองนิ่งค้าง (เวลาหยุด)
    streak = Mask()
    for p in annulus(rng, C, 160, 360, 14, 1.1):
        L = rng.uniform(60, 160)
        streak.line([(p[0] - L / 2, p[1]), (p[0] + L / 2, p[1])], 2)
    dots = Mask()
    for p in annulus(rng, C, 140, 360, 30, 1.2):
        dots.circle(p, rng.uniform(1.5, 4))
    front.add(streak, c, 0.8, glow=[(5, 1.0)], core_color=light)
    front.add(dots, light, glow=[(5, 1.2)])


def fx_purple(J, c, rng, back, front, pose):
    dark = (70, 0, 110)
    # เงาร่างซ้อนด้านหลัง 2 ชั้น
    for off, a in (((-115, -14), 0.35), ((-58, -7), 0.65)):
        m = Mask()
        draw_body(m, J, pose, offset=off)
        back.add(m, c, a * 0.8, glow=[(12, 1.0)], core=False)
        back.add(m, (95, 10, 150), a, blur=2)
    # ควันเงาหมุนวนรอบร่าง (ส่วนที่อยู่หน้าตัวไปชั้นหน้า ส่วนหลังไปชั้นหลัง)
    C = center(J)
    for k in range(7):
        ph = rng.uniform(0, math.tau)
        om = rng.uniform(2.2, 3.6) * math.pi
        top = rng.uniform(0.7, 1.0)
        segs = {True: [], False: []}
        cur, side = [], None
        for i in range(120):
            t = i / 119 * top
            ang = om * t + ph
            R = 95 + 140 * t
            p = (C[0] + R * math.sin(ang), GROUND_Y - 10 - t * 640)
            f = math.cos(ang) > 0
            if side is not None and f != side:
                segs[side].append(cur)
                cur = [cur[-1]]
            cur.append(p)
            side = f
        segs[side].append(cur)
        w = rng.uniform(16, 30)
        for is_front, lines in segs.items():
            smoke, core = Mask(), Mask()
            for ln in lines:
                smoke.line(ln, w, caps=False)
                core.line(ln, 2.5, caps=False)
            layer = front if is_front else back
            layer.add(smoke, (90, 0, 140), 0.35 if is_front else 0.8, glow=[(14, 0.9)], core=False, blur=6)
            layer.add(core, c, 0.9 if is_front else 0.6, glow=[(6, 1.2)])
    flecks = Mask()
    for p in annulus(rng, C, 140, 340, 35, 1.3):
        flecks.circle(p, rng.uniform(2, 5))
    front.add(flecks, mix(c, WHITE, 0.25), glow=[(6, 1.2)])


def fx_cyan(J, c, rng, back, front):
    core = mix(c, WHITE, 0.75)
    C = center(J)
    m, limb = Mask(), Mask()
    # สายฟ้าวิ่งตามแขนและขา (อยู่หลังร่าง ให้ร่างดำยังเด่น) แล้วแตกออกจากมือและเท้า
    for path in ([J["S"], J["eL"], J["hL"]], [J["S"], J["eR"], J["hR"]],
                 [J["P"], J["kL"], J["aL"]], [J["P"], J["kR"], J["aR"]]):
        pts = resample(path, 12)
        for i in range(0, 10, 3):
            a, b = pts[i], pts[min(i + 3, 11)]
            limb.line(bolt(rng, a[:2], b[:2], 26, 4), 2.6, caps=False)
        end = pts[-1]
        for _ in range(2):
            ang = rng.uniform(0, math.tau)
            tgt = (end[0] + math.cos(ang) * rng.uniform(70, 150), end[1] + math.sin(ang) * rng.uniform(70, 150))
            m.line(bolt(rng, end[:2], tgt, 28, 5), 2.4, caps=False)
    # สายฟ้าแผ่รอบตัว
    for p in annulus(rng, C, 70, 130, 8, 1.4):
        ang = math.atan2(p[1] - C[1], p[0] - C[0]) + rng.uniform(-0.3, 0.3)
        tgt = (C[0] + math.cos(ang) * rng.uniform(240, 330), C[1] + math.sin(ang) * rng.uniform(260, 360))
        m.line(bolt(rng, p, tgt, 40, 6), 2.2, caps=False)
    back.add(limb, c, glow=[(18, 1.1), (6, 1.4)], core_color=core)
    back.add(m, c, glow=[(18, 1.1), (6, 1.4)], core_color=core)
    # ประกายไฟฟ้า
    sp = Mask()
    for p in annulus(rng, C, 120, 360, 45, 1.25):
        sp.circle(p, rng.uniform(1.5, 3.5))
    front.add(sp, core, glow=[(5, 1.3)])
    # เส้นความเร็วด้านหลัง (พร้อมพุ่งไปทางขวา)
    st = Mask()
    for _ in range(9):
        y = rng.uniform(J["H"][1], GROUND_Y - 20)
        x0 = C[0] - rng.uniform(140, 200)
        st.line([(x0, y), (x0 - rng.uniform(90, 200), y)], 2.5)
    back.add(st, c, 0.6, glow=[(5, 1.0)])


def fx_green(J, c, rng, back, front):
    dark = (20, 110, 20)
    C = center(J)
    # หมอกพิษรอบตัว เข้มด้านล่าง และพวยพุ่งออกจากมือ
    fog_b, fog_f = Mask(), Mask()
    for p in annulus(rng, (C[0], GROUND_Y - 120), 40, 300, 26, 0.55):
        fog_b.ellipse(p, rng.uniform(50, 110), rng.uniform(25, 60))
    for side in "LR":
        d = forearm_dir(J, side)
        for k in range(6):
            p = add(J["h" + side], d, 30 + k * 28)
            p = (p[0] + rng.uniform(-20, 20), p[1] + rng.uniform(-20, 20))
            fog_b.ellipse(p, 28 + k * 10, 20 + k * 7)
    for p in annulus(rng, (C[0], GROUND_Y - 40), 30, 260, 10, 0.35):
        fog_f.ellipse(p, rng.uniform(50, 100), rng.uniform(18, 35))
    back.add(fog_b, dark, 0.7, glow=[(30, 0.8)], core=False, blur=12)
    back.add(fog_b, c, 0.35, glow=[(40, 0.6)], core=False, blur=22)
    front.add(fog_f, c, 0.3, glow=[(30, 0.6)], core=False, blur=16)
    # ฟองและอนุภาคพิษ
    bub, dots = Mask(), Mask()
    for p in annulus(rng, C, 140, 340, 24, 1.25):
        r = rng.uniform(4, 12)
        bub.circle(p, r, width=2)
        bub.circle((p[0] - r * 0.35, p[1] - r * 0.35), max(1.2, r * 0.22))
    for p in annulus(rng, C, 120, 360, 45, 1.25):
        dots.circle(p, rng.uniform(1.5, 4))
    front.add(bub, mix(c, WHITE, 0.3), glow=[(6, 1.1)])
    front.add(dots, c, glow=[(6, 1.3)], core_color=mix(c, WHITE, 0.4))


def fx_white(J, c, rng, back, front):
    hc = (J["H"][0], J["H"][1] + 45)
    # ลำแสงแผ่จากด้านหลัง
    rays = Mask()
    for i in range(24):
        a = math.radians(i * 15 + rng.uniform(-4, 4))
        da = math.radians(rng.uniform(1.2, 2.6))
        L = rng.uniform(260, 340)
        rays.poly([hc, (hc[0] + L * math.sin(a - da), hc[1] - L * math.cos(a - da)),
                   (hc[0] + L * math.sin(a + da), hc[1] - L * math.cos(a + da))])
    back.add(rays, WHITE, 0.22, blur=5)
    # วงแหวนแสงด้านหลัง
    halo = Mask()
    halo.circle(hc, 165, width=9)
    halo.circle(hc, 188, width=2)
    for i in range(8):
        p = add(hc, vec(i * 45), 165)
        halo.poly(shard_poly(p, 26, 12, math.radians(i * 45 + 90)))
    back.add(halo, (255, 250, 230), glow=[(22, 1.0), (8, 1.2)])
    # เส้นพลังงานแสงพุ่งขึ้น
    streak = Mask()
    for p in annulus(rng, (J["P"][0], GROUND_Y - 200), 100, 300, 14, 0.9):
        streak.line([p, (p[0], p[1] - rng.uniform(60, 200))], 2)
    back.add(streak, WHITE, 0.7, glow=[(6, 1.0)])
    # อนุภาคแสง
    sp = Mask()
    for p in annulus(rng, center(J), 150, 340, 18, 1.25):
        sparkle(sp, p, rng.uniform(6, 13))
    for p in annulus(rng, center(J), 120, 360, 40, 1.25):
        sp.circle(p, rng.uniform(1.5, 3.5))
    front.add(sp, WHITE, glow=[(7, 1.3)])


def fx_void(J, c, rng, back, front):
    bright = mix(c, WHITE, 0.45)
    rim = (150, 70, 230)
    C = center(J)
    # วงแหวนมิติรอบตัว
    for rx, ry, rot in ((270, 70, 18), (240, 60, -28)):
        bk, fr = ring_halves(C, rx, ry, rot)
        for pts, layer in ((bk, back), (fr, front)):
            m = Mask()
            m.line(pts, 3, caps=False)
            layer.add(m, rim, 0.8, glow=[(8, 1.2)])
    # หลุมดำลอยข้างลำตัว ตรงปลายมือที่ยื่นออกไป
    bh = add(J["hR"], forearm_dir(J, "R"), 105)
    bk, fr = ring_halves(bh, 120, 30, -15)
    acc_b, acc_f = Mask(), Mask()
    acc_b.line(bk, 9, caps=False)
    acc_f.line(fr, 9, caps=False)
    lens = Mask()
    lens.circle(bh, 70)
    front.add(lens, c, 0.9, glow=[(30, 1.0)], core=False)
    front.add(acc_b, rim, glow=[(10, 1.3)], core_color=bright)
    ring = Mask()
    ring.circle(bh, 58, width=4)
    front.add(ring, bright, glow=[(8, 1.4)], core_color=(235, 215, 255))
    disc = Mask()
    disc.circle(bh, 55)
    front.add(disc, BLACK)
    front.add(acc_f, rim, glow=[(10, 1.3)], core_color=bright)
    # เศษวัตถุถูกดูดเป็นเกลียวเข้าหลุมดำ
    deb, trail = Mask(), Mask()
    for _ in range(22):
        th = rng.uniform(0, math.tau)
        r = rng.uniform(80, 230)
        p = (bh[0] + r * math.cos(th), bh[1] + r * math.sin(th) * 0.8)
        deb.poly(rock_poly(rng, p, rng.uniform(4, 11)))
        arc = [(bh[0] + (r + 4 * k) * math.cos(th - 0.06 * k), bh[1] + (r + 4 * k) * math.sin(th - 0.06 * k) * 0.8)
               for k in range(9)]
        trail.line(arc, 1.6, caps=False)
    front.add(trail, rim, 0.55, glow=[(4, 1.0)])
    front.add(deb, rim, glow=[(5, 1.0)], core=False)
    front.add(deb, (45, 35, 60))
    # ฝุ่นมิติ
    dots = Mask()
    for p in annulus(rng, C, 140, 340, 30, 1.25):
        dots.circle(p, rng.uniform(1.5, 3.5))
    front.add(dots, bright, glow=[(5, 1.2)])


def fx_orange(J, c, rng, back, front):
    outer, inner = (255, 45, 0), (255, 225, 110)
    C = center(J)
    # ควันลอยขึ้นด้านบน
    smoke = Mask()
    for p in annulus(rng, (C[0], J["H"][1] - 20), 30, 220, 14, 0.6):
        smoke.ellipse(p, rng.uniform(40, 80), rng.uniform(30, 55))
    back.add(smoke, (70, 60, 60), 0.4, core=False, glow=[(25, 1.0)])
    # เปลวไฟลุกจากแขนและขา (ใหญ่ขึ้นที่กำปั้น)
    limb_bases, fist_bases = [], []
    for side in "LR":
        for x, y, *_ in resample([J["e" + side], J["h" + side]], 6):
            limb_bases.append(((x, y), rng.uniform(70, 115), rng.uniform(34, 48)))
        fist_bases.append((J["h" + side], rng.uniform(100, 135), 44))
        for x, y, *_ in resample([J["k" + side], J["a" + side]], 5):
            limb_bases.append(((x, y), rng.uniform(60, 100), rng.uniform(32, 44)))
    for p in annulus(rng, ((J["aL"][0] + J["aR"][0]) / 2, GROUND_Y - 6), 0, 160, 9, 0.15):
        limb_bases.append((p, rng.uniform(40, 90), rng.uniform(26, 40)))
    # เปลวไฟตามแขนขาอยู่หลังร่าง (ร่างดำยังเด่น) ส่วนไฟที่กำปั้นอยู่หน้าร่าง
    for bases, layer in ((limb_bases, back), (fist_bases, front)):
        mo, mm, mi = Mask(), Mask(), Mask()
        for base, h, w in bases:
            sway = rng.uniform(-18, 18)
            b = (base[0] + rng.uniform(-6, 6), base[1] + rng.uniform(-4, 4))
            mo.poly(flame_poly(b, h, w, sway))
            mm.poly(flame_poly(b, h * 0.68, w * 0.66, sway * 0.7))
            mi.poly(flame_poly(b, h * 0.36, w * 0.36, sway * 0.4))
        layer.add(mo, outer, 0.92, glow=[(18, 1.0), (6, 0.8)], blur=1.5)
        layer.add(mm, c, 0.95, blur=1)
        layer.add(mi, inner, blur=1)
    # ประกายไฟ
    sp = Mask()
    for p in annulus(rng, C, 120, 360, 55, 1.3):
        L = rng.uniform(5, 14)
        a = math.radians(rng.uniform(-30, 30))
        sp.line([p, (p[0] + L * math.sin(a), p[1] - L * math.cos(a))], 2.2)
    front.add(sp, inner, glow=[(6, 1.3)])


def fx_magenta(J, c, rng, back, front):
    light = mix(c, WHITE, 0.4)
    C = center(J)
    # คลื่นบิดเบือนอากาศ (วงขาด ๆ ซ้อนกัน)
    waves = Mask()
    for r in (190, 245, 305, 360):
        a0 = rng.uniform(0, 360)
        for k in range(6):
            s = a0 + k * 60
            box = [(C[0] - r) * SS, (C[1] - r) * SS, (C[0] + r) * SS, (C[1] + r) * SS]
            waves.d.arc(box, s, s + rng.uniform(25, 45), fill=255, width=2 * SS)
    back.add(waves, c, 0.45, glow=[(6, 1.0)])
    # วงแหวนแรงโน้มถ่วงเอียงรอบตัว
    for rx, ry, rot in ((310, 72, 12), (265, 60, -32), (225, 50, 58)):
        bk, fr = ring_halves(C, rx, ry, rot)
        for pts, layer in ((bk, back), (fr, front)):
            m = Mask()
            m.line(pts, 4, caps=False)
            layer.add(m, c, glow=[(10, 1.2)], core_color=light)
    # เศษหินลอยขึ้นรอบตัว
    for i, p in enumerate(annulus(rng, C, 200, 350, 16, 1.15)):
        r = rng.uniform(12, 40)
        poly = rock_poly(rng, p, r)
        layer = back if i % 4 == 0 else front
        fill, top, edge, dust = Mask(), Mask(), Mask(), Mask()
        fill.poly(poly)
        top.poly([(x * 0.7 + p[0] * 0.3, y * 0.7 + (p[1] - r * 0.25) * 0.3) for x, y in poly])
        edge.line(poly + [poly[0]], 2, caps=False)
        for _ in range(3):
            dx = rng.uniform(-r * 0.6, r * 0.6)
            dust.line([(p[0] + dx, p[1] + r), (p[0] + dx, p[1] + r + rng.uniform(15, 45))], 1.6, caps=False)
        layer.add(fill, (45, 35, 50))
        layer.add(top, (80, 62, 85))
        layer.add(edge, c, glow=[(6, 1.1)], core_color=light)
        layer.add(dust, c, 0.55)
    # กรวดเล็กลอยขึ้นจากพื้น
    pebble = Mask()
    for p in annulus(rng, ((J["aL"][0] + J["aR"][0]) / 2, GROUND_Y - 40), 60, 230, 14, 0.4):
        pebble.poly(rock_poly(rng, p, rng.uniform(4, 9)))
    front.add(pebble, (60, 48, 66))


# ---------------------------------------------------------------------------
# ข้อมูลตัวละคร 10 ตัว: มุมแขน/ขา (บน, ล่าง) ตามระบบ vec(): 0 = ลง, 90 = ขวา, 180 = ขึ้น
# ---------------------------------------------------------------------------
CHARACTERS = [
    dict(file="01_RED_BLOOD.png", name="RED", power="Blood Manipulation", color="#FF1744", fx=fx_red,
         aura=[((120, 0, 20), 75, 0.6)],
         pose=dict(lean=6, face=0.6, armR=(62, 150), armL=(-30, 120), legR=(30, 12), legL=(-30, -14))),
    dict(file="02_BLUE_ICE.png", name="BLUE", power="Ice Manipulation", color="#00BFFF", fx=fx_blue,
         aura=[((0, 60, 120), 70, 0.5)],
         pose=dict(lean=0, face=0.4, x_shift=-60, armR=(86, 90), armL=(-12, -6), legR=(11, 4), legL=(-11, -4),
                   hands={"R": "open", "L": "open"})),
    dict(file="03_YELLOW_TIME.png", name="YELLOW", power="Time Manipulation", color="#FFD700", fx=fx_yellow,
         aura=[((140, 90, 0), 70, 0.45)],
         pose=dict(lean=-8, face=0.5, x_shift=-60, armR=(72, 110), armL=(-22, -36), legR=(14, 6), legL=(-8, -14),
                   hands={"R": "open", "L": "open"})),
    dict(file="04_PURPLE_SHADOW.png", name="PURPLE", power="Shadow Manipulation", color="#A020F0", fx=fx_purple,
         aura=[((50, 0, 80), 80, 0.7)],
         pose=dict(lean=18, face=0.8, x_shift=40, armR=(105, 55), armL=(-62, -118), legR=(62, 8), legL=(-45, -10),
                   hands={"R": "open", "L": "fist"})),
    dict(file="05_CYAN_LIGHTNING.png", name="CYAN", power="Lightning Manipulation", color="#00E5FF", fx=fx_cyan,
         aura=[((0, 80, 110), 70, 0.5)],
         pose=dict(lean=34, face=1.0, x_shift=30, armR=(40, 125), armL=(-78, -112), legR=(70, 4), legL=(-40, -62))),
    dict(file="06_GREEN_POISON.png", name="GREEN", power="Poison Manipulation", color="#39FF14", fx=fx_green,
         aura=[((10, 80, 10), 75, 0.55)],
         pose=dict(lean=0, face=0, armR=(40, 56), armL=(-40, -56), legR=(9, 4), legL=(-9, -4),
                   hands={"R": "open", "L": "open"})),
    dict(file="07_WHITE_DIVINE.png", name="WHITE", power="Divine Light", color="#FFFFFF", fx=fx_white,
         aura=[((200, 210, 255), 80, 0.45)],
         pose=dict(lean=0, face=0, armR=(36, 46), armL=(-36, -46), legR=(5, 2), legL=(-5, -2),
                   hands={"R": "open", "L": "open"})),
    dict(file="08_BLACK_VOID.png", name="VOID", power="Void Manipulation", color="#4B0082", fx=fx_void,
         eye_core=(205, 150, 255),
         aura=[(BLACK, 45, 0.45), ((120, 50, 200), 22, 0.8)],
         pose=dict(lean=0, face=0.4, x_shift=-120, armR=(84, 92), armL=(-10, -4), legR=(10, 4), legL=(-10, -4),
                   hands={"R": "open", "L": "open"})),
    dict(file="09_ORANGE_FIRE.png", name="ORANGE", power="Fire Manipulation", color="#FF6D00", fx=fx_orange,
         aura=[((140, 30, 0), 75, 0.55)],
         pose=dict(lean=-5, face=-0.6, armL=(-68, -102), armR=(48, -25), legR=(28, 14), legL=(-32, -12))),
    dict(file="10_MAGENTA_GRAVITY.png", name="MAGENTA", power="Gravity Manipulation", color="#FF00FF", fx=fx_magenta,
         aura=[((110, 0, 110), 75, 0.55)],
         pose=dict(lean=0, face=0, armR=(112, 132), armL=(-112, -132), legR=(15, 6), legL=(-15, -6),
                   hands={"R": "open", "L": "open"})),
]


def render_character(ch, seed):
    c = hex2rgb(ch["color"])
    pose = ch["pose"]
    rng = random.Random(seed)
    J = build_skeleton(pose)
    back, front, mid = Layer(), Layer(), Layer()

    ground_glow(back, J, c)
    if ch["fx"] is fx_purple:
        fx_purple(J, c, rng, back, front, pose)
    else:
        ch["fx"](J, c, rng, back, front)

    body = Mask()
    draw_body(body, J, pose)
    # ออร่ารอบร่าง: ชั้นนอกตามสีเฉพาะตัว + ชั้นในสีพลัง
    for col, radius, strength in ch["aura"]:
        mid.add(body, col, strength, glow=[(radius, 1.4)], core=False)
    mid.add(body, c, glow=[(40, 0.9), (16, 1.3), (5, 1.6)], core=False)
    mid.add(body, BLACK)  # ร่างสีดำสนิท

    eyes = Mask()
    draw_eyes(eyes, J, pose)
    mid.add(eyes, c, glow=[(16, 1.3), (6, 1.6)], core_color=ch.get("eye_core", mix(c, WHITE, 0.6)))

    img = back.img
    img.alpha_composite(mid.img)
    img.alpha_composite(front.img)
    # ย่อแบบ premultiplied alpha เพื่อไม่ให้ขอบโปร่งใสเป็นสีดำเพี้ยน
    return img.convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")


# ---------------------------------------------------------------------------
# ระบบตรวจสอบไฟล์
# ---------------------------------------------------------------------------
def verify(path, color_hex):
    """คืนรายการปัญหา (ว่าง = ผ่าน) และข้อมูลสรุป"""
    problems = []
    if not path.exists():
        return ["ไม่พบไฟล์"], {}
    if path.stat().st_size < 10_000:
        problems.append(f"ไฟล์เล็กผิดปกติ ({path.stat().st_size} bytes)")
    try:
        with Image.open(path) as im:
            im.load()
            size, mode = im.size, im.mode
            a = np.asarray(im.convert("RGBA")).astype(np.int32)
    except Exception as e:  # ไฟล์เสีย เปิดไม่ได้
        return [f"เปิดไฟล์ไม่ได้: {e}"], {}
    if size != (SIZE, SIZE):
        problems.append(f"ขนาด {size} ไม่ใช่ {SIZE}x{SIZE}")
    if mode != "RGBA":
        problems.append(f"โหมดสี {mode} ไม่ใช่ RGBA (ไม่มีพื้นหลังโปร่งใส)")
    alpha = a[..., 3]
    corners = [alpha[0, 0], alpha[0, -1], alpha[-1, 0], alpha[-1, -1]]
    if max(corners) > 0:
        problems.append("มุมภาพไม่โปร่งใส")
    transparent = float((alpha == 0).mean())
    if transparent < 0.25:
        problems.append(f"พื้นที่โปร่งใสน้อยเกินไป ({transparent:.0%})")
    black = (a[..., :3].max(axis=2) < 12) & (alpha > 245)
    nblack = int(black.sum())
    if nblack < 15_000:
        problems.append(f"ไม่พบร่าง Stickman สีดำ (พบ {nblack} px)")
    else:
        ys, xs = np.nonzero(black)
        body_cx = (xs.min() + xs.max()) / 2
        if not (0.15 * SIZE < body_cx < 0.85 * SIZE):
            problems.append(f"ตัวละครไม่อยู่กลางภาพ (กึ่งกลาง x = {body_cx:.0f})")
        if ys.min() < 5 or ys.max() > SIZE - 5:
            problems.append("ตัวละครถูกตัดขอบ (ไม่เห็นเต็มตัว)")
    c = np.array(hex2rgb(color_hex))
    near = (np.abs(a[..., :3] - c).sum(axis=2) < 120) & (alpha > 60)
    ncolor = int(near.sum())
    if ncolor < 3_000:
        problems.append(f"ไม่พบสีออร่า {color_hex} (พบ {ncolor} px)")
    edge = np.concatenate([alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1]])
    info = dict(size=size, mode=mode, transparent=transparent, black_px=nblack, aura_px=ncolor,
                edge_max_alpha=int(edge.max()))
    return problems, info


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"โฟลเดอร์ผลลัพธ์: {OUT_DIR}")
    results = []
    # สร้างทีละภาพ (ไม่ต้องพึ่งระบบที่สร้างพร้อมกันหลายภาพ)
    for idx, ch in enumerate(CHARACTERS, start=1):
        path = OUT_DIR / ch["file"]
        problems, info = ["ยังไม่ได้สร้าง"], {}
        for attempt in range(1, MAX_ATTEMPTS + 1):
            print(f"[{idx:02d}/10] สร้าง {ch['file']} ({ch['name']} — {ch['power']}) ครั้งที่ {attempt} ...", flush=True)
            try:
                img = render_character(ch, seed=idx * 1000 + attempt - 1)
                img.save(path, "PNG", optimize=True)
            except Exception as e:
                problems = [f"สร้างภาพล้มเหลว: {e}"]
                print("   ✗", problems[0])
                continue
            problems, info = verify(path, ch["color"])
            if not problems:
                print(f"   ✓ ผ่าน  {info['size'][0]}x{info['size'][1]} {info['mode']}  "
                      f"โปร่งใส {info['transparent']:.0%}  ร่างดำ {info['black_px']} px  ออร่า {info['aura_px']} px")
                if info["edge_max_alpha"] > 40:
                    print("   ! หมายเหตุ: เอฟเฟกต์บางส่วนแตะขอบภาพ")
                break
            print("   ✗ ไม่ผ่าน:", "; ".join(problems))
        results.append((ch["file"], problems))

    print("\n===== รายงานการตรวจไฟล์ =====")
    ok = 0
    for f, problems in results:
        if problems:
            print(f"✗ {f}: {'; '.join(problems)}")
        else:
            ok += 1
            print(f"✓ {f}")
    print(f"ผ่าน {ok}/{len(results)} ไฟล์")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
