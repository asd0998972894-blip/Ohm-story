"""The demon king's mask in pieces and his throne room.    /opt/blender-venv/bin/python engine/blender/mask_court.py mask|court OUT.sculpt"""
import bpy, bmesh, sys, os, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import sculptio
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; objs = []; R = random.Random(11); what, out = sys.argv[1:3]
smooth = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, (x - a) / (b - a or 1e-9))))
mix = lambda a, b, k: a + (b - a) * k
def add(key, V, F, C, mat, angle=0.6, **info):
    me = bpy.data.meshes.new(key); me.from_pydata([tuple(v) for v in V], [], F); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); me.uv_layers.new(name='UV', do_init=False); li = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', li)
    ca.data.foreach_set('color', np.c_[np.array(C)[li], np.ones(len(li))].astype('f4').ravel()); ob = bpy.data.objects.new(key, me); sc.collection.objects.link(ob); me.shade_smooth(); me.set_sharp_from_angle(angle=angle); objs.append((dict(key=key, mat=mat, **info), ob)); return ob
if what == 'mask':
    INK, RED, HOT = np.array([0.012, 0.007, 0.012]), np.array([1.0, 0.012, 0.02]), np.array([1.0, 0.42, 0.34]); NA, NY = 230, 170; A0, Y0, Y1 = 1.50, 0.02, 1.24
    def eye(a, y):                                                # the narrow burning eyes: > 0 inside
        s = 1 if a > 0 else -1; x = (abs(a) - 0.34) / 0.21; b = (y - 0.70 - 0.075 * x) / (0.060 + 0.018 * x); return 1 - max(abs(x) ** 1.8 + abs(b) ** 1.5, 0)
    seeds = [Vector((R.uniform(-A0, A0), R.uniform(Y0, Y1) * 1.2)) for _ in range(400)]; S = [Vector((0.02, 0.62))]
    for q in seeds:
        if all((q - p).length > 0.42 for p in S): S.append(q)
    P, C, own = {}, {}, {}
    def surf(a, y, out_):
        p = 3.0; s, c = math.sin(a), math.cos(a); r = 0.685 * (abs(s) ** p + abs(c) ** p) ** (-1 / p); chin = 1 - 0.13 * smooth(0.34, 0.0, y) - 0.05 * smooth(1.0, 1.24, y); return Vector((s * r * chin, y, c * r * chin)), Vector((s, 0, c))
    for i in range(NA + 1):
        for j in range(NY + 1):
            a, y = mix(-A0, A0, i / NA), mix(Y0, Y1, j / NY); e = eye(a, y); b, n = surf(a, y, 0); q = Vector((a * 2, y * 2, 3)); brow = 0.075 * math.exp(-((y - 0.84 - 0.12 * abs(a)) / 0.05) ** 2) * smooth(0.75, 0.3, abs(a)); nose = 0.085 * math.exp(-(a / 0.09) ** 2) * smooth(0.84, 0.46, y) * smooth(0.36, 0.45, y); cheek = 0.05 * math.exp(-((abs(a) - 0.55) / 0.16) ** 2 - ((y - 0.50) / 0.10) ** 2)
            teeth = 0.030 * (1 if (abs(math.sin(a * 13)) > 0.45 and 0.16 < y < 0.32) else 0); d = 0.045 + brow + nose + cheek + teeth - 0.055 * smooth(-0.2, 0.6, e) + 0.010 * noise.noise(q * 4)
            v = noise.voronoi(q * 2.6)[0]; cr = smooth(0.05, 0.0, v[1] - v[0]) * 0.8; vein = smooth(0.045, 0.0, abs(y - 0.70 - 0.30 * (abs(a) - 0.5) + 0.05 * math.sin(a * 21))) * smooth(0.50, 0.62, abs(a)) * smooth(1.2, 0.8, abs(a)); mouth = smooth(0.012, 0.0, abs(y - 0.24)) * smooth(0.55, 0.5, abs(a))
            P[i, j] = (b + n * d, b - n * 0.015); g = max(vein, mouth * 0.9); c = mix(INK * (1 + 0.6 * noise.noise(q * 3)) - 0, RED * 0.8, g * 0.9); C[i, j] = mix(c, mix(RED, HOT, smooth(0.15, 0.6, e)), smooth(-0.05, 0.08, e)); d = d - 0.02 * cr
            w = Vector((a + 0.05 * noise.noise(q * 5), (y + 0.05 * noise.noise(q * 5 + Vector((9, 9, 9)))) * 1.2)); own[i, j] = min(range(len(S)), key=lambda k: (S[k] - w).length)
    for k in range(len(S)):
        cells = [(i, j) for i in range(NA) for j in range(NY) if own[i, j] == k]
        if len(cells) < 30: continue
        cs = set(cells); ids, V, CC, F = {}, [], [], []; B = {}
        for i, j in cells:                                          # the steps of the grid along the crack are drawn out into a clean broken edge
            for (di, dj), (p, q) in (((-1, 0), ((0, 1), (0, 0))), ((1, 0), ((1, 0), (1, 1))), ((0, -1), ((0, 0), (1, 0))), ((0, 1), ((1, 1), (0, 1)))):
                if (i + di, j + dj) not in cs: a, b = (i + p[0], j + p[1]), (i + q[0], j + q[1]); B.setdefault(a, []).append(b); B.setdefault(b, []).append(a)
        Q = {v: P[v] for v in B}
        for _ in range(4): Q = {v: tuple((Q[v][s] * 2 + sum((Q[n][s] for n in B[v]), Vector())) / (2 + len(B[v])) for s in (0, 1)) for v in B}
        pt = lambda i, j, s: Q[i, j][s] if (i, j) in Q else P[i, j][s]
        def vid(i, j, s):
            if (i, j, s) not in ids: ids[i, j, s] = len(V); V.append(pt(i, j, s)); CC.append(C[i, j] if s == 0 else RED * 0.22)
            return ids[i, j, s]
        for i, j in cells:
            F.append([vid(i, j, 0), vid(i + 1, j, 0), vid(i + 1, j + 1, 0), vid(i, j + 1, 0)]); F.append([vid(i, j + 1, 1), vid(i + 1, j + 1, 1), vid(i + 1, j, 1), vid(i, j, 1)])
            for (di, dj), (p, q) in (((-1, 0), ((0, 1), (0, 0))), ((1, 0), ((1, 0), (1, 1))), ((0, -1), ((0, 0), (1, 0))), ((0, 1), ((1, 1), (0, 1)))):
                if (i + di, j + dj) not in cs:
                    b = len(V); V += [pt(i + p[0], j + p[1], 0), pt(i + q[0], j + q[1], 0), pt(i + q[0], j + q[1], 1), pt(i + p[0], j + p[1], 1)]; CC += [mix(RED, HOT, 0.15) * 0.9] * 4; F.append([b, b + 3, b + 2, b + 1])
        c = sum((v for v in V), Vector()) / len(V); add(f'm{k}', [v - c for v in V], F, CC, 'mask', 0.7, joint='head', piv=list(c), a=S[k].x, y=S[k].y / 1.2)
    print(len(objs), 'pieces'); 
    for h, o in objs: a = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.ones(len(o.data.vertices) * 4, 'f4'))
else:
    st = lambda k=1.0: np.array([0.046, 0.036, 0.066]) * k; RED = np.array([1.0, 0.03, 0.02]); bms = {'stone': bmesh.new(), 'hot': bmesh.new()}
    for b in bms.values(): b.loops.layers.float_color.new('Col')
    def rock(size, at, rot=(0, 0, 0), taper=1.0, tip=None, k=1.0, cuts=3, rough=1.0, kind='stone'):  # a hewn block: bevelled, chipped, with worn edges
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); 
        for v in bm.verts:
            t = taper if v.co.y > 0 else 1; v.co = Vector((v.co.x * size[0] * t, v.co.y * size[1], v.co.z * size[2] * t))
            if tip and v.co.y > 0: v.co += Vector(tip)
        m = min(size); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=m * 0.07, segments=1, affect='EDGES'); 
        for _ in range(cuts):
            E = [e for e in bm.edges if e.calc_length() > max(0.55, m * 0.3)]
            if E: bmesh.ops.subdivide_edges(bm, edges=E, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=bm.faces); M = Matrix.Translation(Vector(at)) @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[2], 4, 'Z'); bmesh.ops.transform(bm, matrix=M, verts=bm.verts); bm.normal_update()
        D = {v: v.normal * (-(0.16 * max(0, noise.noise(v.co * 0.55)) + 0.10 * max(0, 1 - (lambda q: q[1] - q[0])(noise.voronoi(v.co * 0.42)[0]) / 0.12) ** 2) * rough * min(1, m)) for v in bm.verts}
        for v, d in D.items(): v.co += d
        sh = k * R.uniform(0.8, 1.25); cl = bm.loops.layers.float_color.new('Col')
        for f in bm.faces:
            for l in f.loops: 
                c = st(sh * (1 + 0.35 * noise.noise(l.vert.co * 0.9))) * (1.5 if sum(1 for e in l.vert.link_edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.5) > 1 else 1) if kind == 'stone' else RED; l[cl] = (*c, 1)
        t = bpy.data.meshes.new('t'); bm.to_mesh(t); bm.free(); bms[kind].from_mesh(t); bpy.data.meshes.remove(t)
    # the stairs and the throne, facing +z; the seat is at y = 7
    for i in range(7): rock((26 - i * 2.5, 1.0, 15 - i * 1.55), (0, 0.45 + i * 0.95, -0.2 - i * 0.70), (0, R.uniform(-0.01, 0.01), 0), k=0.9 + 0.05 * i)
    rock((7.4, 2.0, 5.4), (0, 7.6, -4.4)); rock((6.8, 9.0, 1.4), (0, 12.2, -6.8), taper=0.80, k=0.9)
    for s in (-1, 1):
        rock((1.5, 3.6, 4.6), (s * 3.7, 9.4, -4.4), k=1.1); rock((1.8, 0.7, 5.2), (s * 3.75, 11.4, -4.2), k=1.35); rock((1.3, 2.4, 1.3), (s * 3.75, 12.4, -2.2), taper=0.1, k=1.2)
        for i, (x, h, lean) in enumerate(((2.6, 9.5, 0.10), (4.3, 7.6, 0.24), (6.0, 5.6, 0.42), (7.4, 3.8, 0.62))): rock((1.5 - 0.12 * i, h, 1.2), (s * x, 12.8 + h * 0.36 - i * 1.7, -7.0 + 0.1 * i), (0, 0, -s * lean), taper=0.06, k=1.0 + 0.08 * i, tip=(s * 0.4, 0, 0))
    rock((2.0, 13.0, 1.5), (0, 20.5, -7.0), taper=0.05, k=1.1); rock((1.0, 1.7, 0.4), (0, 15.4, -5.98), (0, 0, math.pi / 4), kind='hot', cuts=0, rough=0)
    # two rows of claws of stone that bend over the way to the throne, a bowl of fire in front of each
    for i in range(5):
        for s in (-1, 1):
            z = 4 + i * 10.0; x = s * 16.5; y = -1; lean = 0
            for q in range(7):
                h = 4.4 - q * 0.22; w = 3.7 - q * 0.46; lean = 0.02 * q * q * 0.5; rock((w, h, w), (x, y + h / 2, z), (0, R.uniform(-0.25, 0.25), s * lean), taper=0.88 if q < 6 else 0.05, k=0.85 + 0.03 * q, cuts=2); y += h * 0.92; x -= s * (0.12 + 0.24 * q)
            rock((1.4, 2.6, 1.4), (s * 11.6, 0.9, z), taper=0.7, cuts=2); rock((2.7, 0.8, 2.7), (s * 11.6, 2.5, z), taper=1.25, k=1.3, cuts=2)
    for k, b in bms.items():
        me = bpy.data.meshes.new(k); b.to_mesh(me); me.uv_layers.new(name='UV', do_init=False); ob = bpy.data.objects.new(k, me); sc.collection.objects.link(ob); me.shade_smooth(); me.set_sharp_from_angle(angle=0.45); objs.append((dict(key=k, mat=k, joint='root', piv=[0, 0, 0]), ob))
    sculptio.bake(objs, 10, 3.0)
sculptio.save(objs, out)
