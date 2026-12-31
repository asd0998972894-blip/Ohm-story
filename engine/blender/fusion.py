"""Ohm's new form in OHM STORY "The demon king" ep 3 (all ten heroes in one body), after refs/fusion_form.png: black suit with lit seams, wings of feather blades,
star core, floating crown, halo, burning arms.    /opt/blender-venv/bin/python engine/blender/fusion.py engine/models/fusion.sculpt"""
import bpy, sys, os, math, random
import numpy as np
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import sculptio
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; objs = []; R = random.Random(4)
INK = np.array([0.010, 0.007, 0.018]); srgb = lambda h: np.array([(((h >> s & 255) / 255 + 0.055) / 1.055) ** 2.4 if (h >> s & 255) > 10 else (h >> s & 255) / 255 / 12.92 for s in (16, 8, 0)])
COL = {k: srgb(v) for k, v in dict(violet=0x8a2cff, purple=0xc850ff, blue=0x1478ff, green=0x2cf050, red=0xff1a2a, gold=0xffb020, white=0xe4dcff, cyan=0x18d0ff, shade=0x6a48ff, pink=0xff2c9c).items()}
smooth = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, (x - a) / (b - a or 1e-9))))
mix = lambda a, b, k: a + (b - a) * k

def add(joint, V, F, C, piv=(0, 0, 0), name='', mat='fusion', sub=0, angle=0.6, **info):
    me = bpy.data.meshes.new(name or joint); me.from_pydata([tuple(v) for v in V], [], F); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); me.uv_layers.new(name='UV', do_init=False); li = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', li)
    ca.data.foreach_set('color', np.c_[np.array(C)[li], np.ones(len(li))].astype('f4').ravel()); me.validate(); ob = bpy.data.objects.new(me.name, me); sc.collection.objects.link(ob)
    if sub:
        m = ob.modifiers.new('s', 'SUBSURF'); m.levels = sub; me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); ob = bpy.data.objects.new(name or joint, me); sc.collection.objects.link(ob)
    me.shade_smooth(); me.set_sharp_from_angle(angle=angle); objs.append((dict(key=name or f'{joint}{len(objs)}', joint=joint, mat=mat, piv=list(piv), **info), ob)); return ob

# a limb or body: rounded rings from top to bottom, with engraved seams that glow. rings = [(y, half width, half depth, z)], seam(a, y) -> (0..1, colour)
def body(joint, rings, seam, n=112, m=64, p=4.2, side=1, crease=0.010, **o):
    ys = [r[0] for r in rings]; V, C = [], []
    def at(y):
        for a, b in zip(rings, rings[1:]):
            if a[0] >= y >= b[0]: k = smooth(0, 1, (a[0] - y) / (a[0] - b[0])); return [mix(x, z, k) for x, z in zip(a[1:], b[1:])]
        return rings[-1][1:]
    for j in range(m + 1):
        y = mix(ys[0], ys[-1], j / m); w, d, z0 = at(y)
        for i in range(n):
            a = i / n * 2 * math.pi; s, c = math.sin(a), math.cos(a); r = (abs(s) ** p + abs(c) ** p) ** (-1 / p); x, z = s * r, c * r; g, col = seam(x, z, y); q = Vector((x * w, y, z * d + z0)); k = 1 - 0.030 * g + crease * (abs(noise.noise(q * 2.3)) - 0.3) - 0.012 * max(0, 1 - abs(noise.noise(q * 3.1 + Vector((4, 1, 2)))) * 6)
            V.append((x * w * k * side, y, z * d * k + z0)); C.append(mix(INK * (1.0 + 0.8 * (noise.noise(q * 1.7) + 0.4)), col, g))
    F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)]
    for j, up in ((0, 1), (m, 0)):
        V.append((0, ys[0] if up else ys[-1], at(ys[0] if up else ys[-1])[2])); C.append(INK); c = len(V) - 1
        for i in range(n): f = (c, j * n + i, j * n + (i + 1) % n); F.append(f if up else f[::-1])
    if side < 0: F = [f[::-1] for f in F]
    return add(joint, V, F, C, **o)
line = lambda d, w=0.035: max(0.0, 1 - abs(d) / w) ** 0.7
def best(*L): return max(L, key=lambda q: q[0])

# a feather blade: a curved black blade with a ridge, burning edges and a flame of colour inside; barbs leave its outer edge
def blade(pts, w, col, edge, thick=0.10, nrm=(0, 0, 1), n=34, barbs=4, inner=0.75, up=1, flame=True):
    P = [Vector(p) for p in pts]; N = Vector(nrm).normalized(); V, C, F = [], [], []
    def bez(u): a, b, c, d = P; v = 1 - u; return a * v ** 3 + b * 3 * v * v * u + c * 3 * v * u * u + d * u ** 3
    def tan(u): return (bez(min(1, u + 0.01)) - bez(max(0, u - 0.01))).normalized()
    def ribbon(cf, tf, wf, cols, nn, th, fl):
        b0 = len(V); X = (-1, -0.86, -0.45, 0, 0.45, 0.86, 1)
        for i in range(nn + 1):
            u = i / nn; c, t = cf(u), tf(u); s = t.cross(N).normalized(); ww = wf(u)
            for side in (1, -1):
                for x in X:
                    h = th * (1 - abs(x)) * min(1, ww / 0.12) * (1 + 0.25 * math.sin(u * 40 + x * 6) * (1 - abs(x))); V.append(c + s * x * ww + N * side * h); e = abs(x) ** 5; f = 0
                    if fl: q = 0.55 + 0.45 * noise.noise(Vector((u * 7, x * 2.2, w * 9))); f = smooth(0.28, 0.55, u) * smooth(0.98, 0.8, u) * smooth(0.52, 0.66, q + 0.22 * x * up) * inner
                    C.append(np.maximum(mix(INK * 1.3, mix(cols[0], cols[1], smooth(0.2, 1, u)) * 1.0, max(e, f * 0.8)), 0))
        k = len(X)
        for i in range(nn):
            for sd in (0, 1):
                for x in range(k - 1): a = b0 + (i * 2 + sd) * k + x; f = (a, a + 1, a + 2 * k + 1, a + 2 * k); F.append(f if sd else f[::-1])
    ribbon(bez, tan, lambda u: w * (math.sin(math.pi * min(1, u * 0.86 + 0.14)) ** 0.8) * (1 - 0.35 * u) + 0.004, (edge, col), n, thick, flame)
    for i in range(barbs):
        u = 0.34 + 0.52 * i / max(1, barbs - 1); c, t = bez(u), tan(u); s = t.cross(N).normalized() * up; W = w * 0.62; L = W * (2.4 + 1.2 * R.random()) * (1.1 - 0.5 * u); a = c + s * W * 0.55; b = a + t * L * 0.95 + s * L * 0.50; m = (a + b) / 2 - s * L * 0.10
        ribbon(lambda v, a=a, b=b, m=m: a * (1 - v) ** 2 + m * 2 * v * (1 - v) + b * v * v, lambda v, a=a, b=b: (b - a).normalized(), lambda v, W=W: W * 0.34 * (1 - v) ** 0.8 * min(1, 0.4 + 4 * v) + 0.003, (col, edge), 9, thick * 0.6, False)
    return V, F, C
def join(L):
    V, F, C = [], [], []
    for v, f, c in L: b = len(V); V += list(v); C += list(c); F += [tuple(i + b for i in q) for q in f]
    return V, F, C

W, VI = COL['white'], COL['violet']
# ---- body ----
def s_torso(x, z, y):
    f = z > 0; a = abs(x); return best((line(a - (0.18 + 0.50 * (y / 2.0) ** 1.5), 0.05) * (f and y > 0.1), W), (line(y - 0.38 - 0.42 * a, 0.045), VI), (line(a - 0.98 + 0.16 * abs(y - 1.0), 0.05) * (abs(z) < 0.95), VI), (line(x, 0.03) * (y < 1.15) * f, VI), (line(y - 1.62 + 0.55 * a, 0.04) * (not f), W), (line(a - 0.10 - 0.3 * y, 0.05) * (not f), VI))
body('torso', [(2.14, 0.50, 0.42, 0), (2.02, 0.92, 0.50, 0), (1.72, 1.06, 0.56, 0), (1.0, 0.92, 0.50, 0), (0.42, 0.80, 0.45, 0), (0.0, 0.92, 0.49, 0), (-0.10, 0.90, 0.47, 0)], s_torso, n=150, m=100)
body('hips', [(0.14, 0.93, 0.50, 0), (-0.12, 0.98, 0.52, 0), (-0.32, 0.92, 0.48, 0)], lambda x, z, y: best((line(y - 0.06, 0.03), W), (line(y + 0.10 - 0.1 * abs(x), 0.02), VI)), m=22)
for s, n, c, c2 in ((1, 'L', COL['red'], COL['pink']), (-1, 'R', COL['blue'], COL['cyan'])):
    body('shoulder' + n, [(0.38, 0.30, 0.30, 0), (0.28, 0.46, 0.46, 0), (-0.2, 0.50, 0.50, 0), (-0.98, 0.45, 0.45, 0)], lambda x, z, y: best((line(y + 0.62 - 0.12 * z, 0.05), c2), (line(z - 0.15 - 0.5 * y, 0.05) * (x > 0), VI), (line(z + 0.15 + 0.5 * y, 0.05) * (x > 0), VI)), side=s, m=48)
    body('elbow' + n, [(0.10, 0.44, 0.44, 0), (-0.25, 0.53, 0.53, 0), (-0.66, 0.50, 0.50, 0), (-0.90, 0.56, 0.56, 0)], lambda x, z, y: best((line(y + 0.80, 0.05), c2), (line(y + 0.12 + 0.18 * math.cos(3 * math.atan2(x, z)), 0.06), c), (line(y + 0.45 + 0.13 * math.cos(4 * math.atan2(x, z) + 1), 0.06), c)), side=s, m=48)
    L = []                                                        # shards of the shoulder and the burning gauntlet
    for i, (z, k) in enumerate(((0.30, 0.8), (0.0, 1.15), (-0.32, 0.9))): L.append(blade([(s * 0.12, 0.28, z), (s * 0.55, 0.55, z * 1.1), (s * 0.95, 0.62 + 0.16 * k, z * 1.3), (s * (1.10 + 0.35 * k), 0.95 + 0.42 * k, z * 1.6)], 0.24 * k, c2, W, 0.07, (0, 0.35, 1), 18, 2, up=-s))
    add('shoulder' + n, *join(L)); L = []
    for i in range(9):
        a = i / 9 * 2 * math.pi + 0.2; d = Vector((math.sin(a), 0, math.cos(a))); k = 0.75 + 0.5 * R.random(); y0 = -0.72 + 0.34 * (i % 2); p = d * 0.50 + Vector((0, y0, 0)); L.append(blade([p, p + d * 0.22 * k + Vector((0, 0.25, 0)), p + d * 0.30 * k + Vector((0, 0.60 * k, 0)), p + d * (0.42 * k) + Vector((0, 1.05 * k, 0))], 0.15 * k, c, mix(c2, W, 0.4), 0.05, d.cross(Vector((0, 1, 0))).cross(Vector((0, 1, 0))) if False else d, 12, 0, inner=1))
    add('elbow' + n, *join(L)); lc = COL['green'] if s < 0 else COL['pink']; lb = COL['blue'] if s < 0 else COL['gold']
    body('hip' + n, [(0.12, 0.48, 0.49, 0), (-0.4, 0.50, 0.51, 0), (-1.12, 0.45, 0.47, 0)], lambda x, z, y: best((line(x - 0.75 - 0.35 * y, 0.05) * (z > 0), VI), (line(x + 0.55 + 0.3 * y, 0.04) * (z > 0), W), (line(y + 0.86 - 0.12 * abs(x), 0.04), lc)), side=s, m=48)
    body('knee' + n, [(0.12, 0.44, 0.46, 0), (-0.3, 0.47, 0.50, 0), (-0.75, 0.46, 0.48, 0), (-1.02, 0.54, 0.56, 0)], lambda x, z, y: best((line(abs(x) - 0.45 - 0.5 * y, 0.05) * (z > 0), lb), (line(y + 0.86 + 0.10 * abs(x), 0.05), W), (line(x, 0.03) * (z < 0), VI)), side=s, m=48)
    L = [blade([(0, -0.40, 0.50), (0, -0.1, 0.66), (0, 0.15, 0.66), (0, 0.55, 0.62)], 0.22, lc, W, 0.07, (0, 0, 1), 14, 0)]
    for q in (-1, 1): L.append(blade([(q * 0.42, -0.80, 0.1), (q * 0.62, -0.5, 0.0), (q * 0.72, -0.1, -0.1), (q * 0.86, 0.38, -0.25)], 0.16, lb, W, 0.05, (0, 0.1, 1), 14, 1, up=-q))
    add('knee' + n, *join(L))
    V, C, F = [], [], []; prof = [(-0.42, 0.40, 0.62, 0.18), (-0.30, 0.52, 0.80, 0.20), (-0.12, 0.50, 0.72, 0.13), (0.14, 0.47, 0.50, 0)]
    body('foot' + n, [(0.16, 0.48, 0.50, 0), (-0.10, 0.49, 0.66, 0.14), (-0.30, 0.52, 0.80, 0.26), (-0.44, 0.50, 0.80, 0.26)], lambda x, z, y: best((line(y + 0.33, 0.04), W), (line(y - 0.02 + 0.16 * z, 0.04) * (z > 0), lb)), side=s, m=30, p=3.2)
# ---- collar shards beside the face, star core ----
L = []
for s in (-1, 1):
    for i, (x, h, z, k) in enumerate(((0.62, 1.25, -0.30, 1.0), (0.98, 1.0, -0.22, 0.85), (1.30, 0.62, -0.12, 0.7))): L.append(blade([(s * x * 0.72, 1.75, z), (s * x * 0.95, 2.1, z - 0.05), (s * x * 1.25, 2.1 + h * 0.55, z - 0.15), (s * x * 1.45, 2.0 + h * 1.15, z - 0.12)], 0.22 * k, (COL['purple'], COL['violet'], COL['white'])[i], W, 0.06, (0, 0, 1), 18, 1, up=s))
    L.append(blade([(s * 0.98, 1.98, 0.30), (s * 0.72, 1.72, 0.60), (s * 0.44, 1.2, 0.60), (s * 0.20, 0.42, 0.50)], 0.17, VI, W, 0.05, (s * 0.15, 0, 1), 20, 0))
add('torso', *join(L))
def star(R0, R1, r, z, th, col, rim, thin=0.62):
    V, F, C = [], [], []; n = 8; ring = lambda k: [(math.sin(i / n * 2 * math.pi) * k * ((R0 if i % 4 == 0 else R1) if i % 2 == 0 else r), math.cos(i / n * 2 * math.pi) * k * ((R0 if i % 4 == 0 else R1) if i % 2 == 0 else r)) for i in range(n)]
    for k, h, c in ((1, 0.0, rim), (0.80, th * 0.7, rim), (0.66, th * 0.55, INK), (0.56, th * 0.8, col)): V += [(x, y, z + h) for x, y in ring(k)]; C += [c] * n
    V.append((0, 0, z + th * 1.6)); C.append(col * 0.6 + 0.4); F = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(3) for i in range(n)]; F = [f[::-1] for f in F] + [(3 * n + (i + 1) % n, 3 * n + i, 4 * n) for i in range(n)]; return V, F, C
V, F, C = star(0.62, 0.42, 0.13, 0.0, 0.13, np.array([0.9, 0.82, 1.0]), COL['gold']); add('torso', V, F, C, piv=(0, 1.42, 0.55), name='core', angle=0.2)
# ---- crown that floats over his hair, halo ----
V, F, C = [], [], []; G = COL['gold']; n = 9; seg = n * 8
for j, (y, r, k) in enumerate(((0, 0.74, 1.0), (0.05, 0.80, 0.9), (0.16, 0.80, 0.35), (0.20, 0.76, 1.0), (0.20, 0.70, 0.8), (0.0, 0.68, 0.5))): V += [(math.sin(i / seg * 2 * math.pi) * r, y, math.cos(i / seg * 2 * math.pi) * r) for i in range(seg)]; C += [mix(G * 0.35, mix(G, np.ones(3), 0.25), k)] * seg
F = [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) % 6 * seg + (i + 1) % seg, (j + 1) % 6 * seg + i) for j in range(6) for i in range(seg)]; L = [(V, F, C)]
for i in range(n):
    a = i / n * 2 * math.pi; d = Vector((math.sin(a), 0, math.cos(a))); h = 1.15 if i == 0 else 0.72 if i in (1, n - 1) else 0.46 + 0.14 * (i % 2); p = d * 0.76 + Vector((0, 0.12, 0)); t = Vector((d.z, 0, -d.x))
    L.append(blade([p, p + Vector((0, h * 0.35, 0)) + d * 0.05, p + Vector((0, h * 0.65, 0)) + d * 0.10, p + Vector((0, h, 0)) + d * 0.08], 0.13 + 0.04 * (i == 0), G, mix(G, np.ones(3), 0.55), 0.05, d, 12, 0, inner=0.5))
    for q in (-1, 1): L.append(blade([p, p + t * q * 0.10 + Vector((0, h * 0.2, 0)), p + t * q * 0.17 + Vector((0, h * 0.35, 0)), p + t * q * 0.20 + Vector((0, h * 0.62, 0)) + d * 0.06], 0.06, G, mix(G, np.ones(3), 0.4), 0.03, d, 8, 0, inner=0.5))
add('head', *join(L), piv=(0, 2.12, -0.02), name='crown')
L = []
for r, w, c in ((2.55, 0.045, mix(VI, np.ones(3), 0.45)), (2.28, 0.018, W)):
    n = 120; V = [(math.sin(i / n * 2 * math.pi) * (r + dx * w), math.cos(i / n * 2 * math.pi) * (r + dx * w), dz * w * 0.6) for i in range(n) for dx, dz in ((1, 0), (0, 1), (-1, 0), (0, -1))]; L.append((V, [(i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) % n * 4 + (k + 1) % 4, (i + 1) % n * 4 + k) for i in range(n) for k in range(4)], [c] * len(V)))
for i in range(4):
    a = i / 4 * 2 * math.pi; V, F, C = star(0.75 if i == 0 else 0.5, 0.26, 0.08, 0, 0.08, np.array([0.95, 0.9, 1.0]), [W, COL['gold'], VI, COL['gold']][i]); ca, sa = math.cos(a), math.sin(a); L.append(([(x * ca + y * sa + math.sin(a) * 2.42, -x * sa + y * ca + math.cos(a) * 2.42, z) for x, y, z in V], F, C))
add('torso', *join(L), piv=(0, 3.05, -0.95), name='halo', angle=0.3)
# ---- wings: five blades up, six blades down on each side; every blade is its own mesh, so the engine can spread and beat them ----
UP = {1: [('red', 'gold', 62, 4.7), ('gold', 'white', 40, 5.2), ('red', 'pink', 21, 4.4), ('white', 'gold', 2, 4.3), ('violet', 'white', -16, 3.6)], -1: [('green', 'white', 66, 4.2), ('pink', 'red', 42, 5.2), ('violet', 'pink', 22, 4.6), ('cyan', 'blue', 2, 4.6), ('blue', 'white', -17, 3.7)]}
DN = {1: [('purple', 'white', -34, 4.9), ('violet', 'white', -46, 5.2), ('cyan', 'white', -57, 5.0), ('green', 'cyan', -68, 4.6), ('shade', 'white', -80, 4.5)], -1: [('cyan', 'white', -34, 4.9), ('gold', 'white', -46, 5.2), ('pink', 'purple', -57, 5.0), ('white', 'cyan', -68, 4.6), ('purple', 'white', -80, 4.5)]}
for s, n in ((1, 'L'), (-1, 'R')):
    for grp, T, py in (('up', UP, 1.62), ('dn', DN, 1.05)):
        for i, (c, e, deg, l) in enumerate(T[s]):
            a = math.radians(deg); d = Vector((s * math.cos(a), math.sin(a), 0)); o = Vector((-s * math.sin(a), math.cos(a), 0)) * s; q = 1 if grp == 'up' else 0.9; bend = (0.16 if grp == 'up' else 0.13) * l; oo = Vector((0, 1, 0)) - d * d.y; oo = oo.normalized() if oo.length > 0.1 else Vector((s, 0, 0))
            P = [Vector((0, 0, 0)), d * l * 0.32 + oo * bend * 0.8, d * l * 0.70 + oo * bend * 1.1, d * l - oo * bend * (0.9 if grp == 'up' else 0.2) + Vector((0, 0, -0.35))]
            V, F, C = blade(P, 0.36 * q + 0.02 * i, COL[c], mix(COL[e], np.ones(3), 0.15), 0.09, (0, 0, 1), 36, 4, up=-s if grp == 'up' else s); add('torso', V, F, C, piv=(s * (0.42 - 0.03 * i), py - 0.12 * i, -0.62 - 0.07 * i - (0 if grp == 'up' else 0.05)), name=f'{grp}_{n}_{i}', side=s, grp=grp, idx=i, angle=0.9)
sculptio.bake([q for q in objs if '_' not in q[0]['key']], 8)
for h, o in objs:
    if 'AO' not in o.data.color_attributes: a = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.ones(len(o.data.vertices) * 4, 'f4'))
sculptio.save(objs, sys.argv[1])
