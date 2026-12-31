"""Sculpts a character of the engine again in Blender: same shapes, colours and joints, but the cloth gets real creases, dents and worn edges,
armour gets hammered plates, hair gets strands, and Cycles paints soft shadows into every fold (ambient occlusion on the vertices).
    /opt/blender-venv/bin/python engine/blender/refine.py IN.bin OUT.sculpt [--sub 0.09] [--ao 12] [--view PREVIEW.png]
IN.bin comes from blender/dump.mjs. OUT.sculpt is read by lib/blender_sculpt.js."""
import bpy, bmesh, json, struct, sys, time
import numpy as np
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import sculptio
from mathutils import Matrix, Vector, noise, kdtree
A = sys.argv; opt = lambda n, d: type(d)(A[A.index('--' + n) + 1]) if '--' + n in A else d
SUB, AO, K, T0 = opt('sub', 0.09), opt('ao', 12), opt('k', 1.0), time.time(); KING = 'king' in A[1]
raw = open(A[1], 'rb').read(); hl = struct.unpack_from('<I', raw)[0]; head = json.loads(raw[4:4 + hl]); base = 4 + hl
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

def fold(p, f, s=0.0):                                         # a crease: sharp valley between soft swellings
    q = Vector((p.x * f * 1.25 + s, p.y * f * 0.85 - s, p.z * f * 1.25 + 2 * s)); w = noise.noise_vector(q * 0.6) * 0.55
    return (1 - abs(noise.noise(q + w)) * 2.2)
def height(kind, p):
    if kind in ('sculpt-cloth', 'sculpt-nylon'):
        a, b = max(0, fold(p, 1.9)) ** 3, max(0, fold(p, 4.6, 7)) ** 3
        return K * (-0.032 * a - 0.013 * b - 0.010 * (1 + noise.noise(p * 1.4)))
    if kind == 'neon':                                          # the armour of the dark: chipped stone plates
        d, _ = noise.voronoi(p * 2.1); e = d[1] - d[0]; return -0.045 * max(0, 1 - e / 0.10) ** 2 + 0.012 * noise.noise(p * 5)
    if kind == 'sculpt-hair': return 0.010 * noise.noise(Vector((p.x * 16, p.y * 1.6, p.z * 16)))
    if kind in ('sculpt-rubber',): return 0.004 * noise.noise(p * 9)
    return 0.0

def king_hand(me, side):                                        # a clawed hand with knuckles in place of the plain block
    bm = bmesh.new(); bm.from_mesh(me); q = np.array([v.co for v in bm.verts]); lo, hi = q.min(0), q.max(0); bm.free(); c, d = (lo + hi) / 2, hi - lo; bm = bmesh.new(); X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    def seg(at, size, rx=0.0, rz=0.0, tip=1.0):
        r = bmesh.ops.create_cube(bm, size=1)['verts']
        for v in r:
            t = tip if v.co.y < 0 else 1.0; v.co = Vector((v.co.x * size[0] * t, v.co.y * size[1], v.co.z * size[2] * t))
        M = Matrix.Translation(Vector(at) + Vector(c)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X'); bmesh.ops.transform(bm, matrix=M, verts=r)
    seg((0, d[1] * 0.10, 0), (d[0] * 0.62, d[1] * 0.92, d[2] * 0.90))
    for i in range(4):                                            # fingers lie in a row along z and curl towards the palm
        z = (i - 1.5) * d[2] * 0.235; l = (0.92, 1.05, 1.0, 0.84)[i]; o = side * d[0] * 0.24
        seg((o, -d[1] * 0.50, z), (d[0] * 0.27, d[1] * 0.50 * l, d[2] * 0.205)); seg((o - side * d[0] * 0.10, -d[1] * (0.50 + 0.42 * l), z), (d[0] * 0.23, d[1] * 0.42 * l, d[2] * 0.18), 0, -side * 0.45); seg((o - side * d[0] * 0.33, -d[1] * (0.55 + 0.68 * l), z), (d[0] * 0.17, d[1] * 0.48 * l, d[2] * 0.14), 0, -side * 0.95, 0.12)
    seg((-side * d[0] * 0.06, -d[1] * 0.25, d[2] * 0.50), (d[0] * 0.26, d[1] * 0.62, d[2] * 0.24), 0.65); seg((-side * d[0] * 0.10, -d[1] * 0.68, d[2] * 0.62), (d[0] * 0.18, d[1] * 0.50, d[2] * 0.16), 0.1, 0, 0.12)
    bm.to_mesh(me); bm.free(); return me

objs = []
for h in head:
    n, m = h['v'], h['i']; o = base + h['at']; P = np.frombuffer(raw, '<f4', n * 3, o).reshape(-1, 3); C = np.frombuffer(raw, '<f4', n * 3, o + 12 * n).reshape(-1, 3); U = np.frombuffer(raw, '<f4', n * 2, o + 24 * n).reshape(-1, 2); I = np.frombuffer(raw, '<u4', m, o + 32 * n).reshape(-1, 3)
    me = bpy.data.meshes.new(h['key']); me.from_pydata(P.tolist(), [], I.tolist()); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); uv = me.uv_layers.new(name='UV', do_init=False); li = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', li)
    ca.data.foreach_set('color', np.c_[C[li], np.ones(len(li))].astype('f4').ravel()); uv.data.foreach_set('uv', U[li].astype('f4').ravel())
    if KING and h['key'].endswith('-2') and h['key'].count('-') == 4 and h['key'][:5] in ('0-0-4', '0-0-5'):
        col = np.median(C, 0); king_hand(me, 1 if h['key'][4] == '4' else -1); ob = bpy.data.objects.new('t', me); sc.collection.objects.link(ob); bv = ob.modifiers.new('b', 'BEVEL'); bv.width = 0.045; bv.segments = 2; su = ob.modifiers.new('s', 'SUBSURF'); su.levels = 1; me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob)
        for l in list(me.color_attributes): me.color_attributes.remove(l)
        for l in list(me.uv_layers): me.uv_layers.remove(l)
        me.uv_layers.new(name='UV', do_init=False); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', np.tile([*col, 1], len(me.loops)).astype('f4'))
    ob = bpy.data.objects.new(h['key'], me); sc.collection.objects.link(ob); ob.matrix_world = Matrix(np.array(h['m']).reshape(4, 4).T.tolist()); kind = h['mat']; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    # islands: the big ones are sculpted, small things that sit on them (stitches, zips) move along with the cloth under them
    def islands():
        seen, isl = set(), []
        for v in bm.verts:
            if v in seen: continue
            st, g = [v], []; seen.add(v)
            while st:
                a = st.pop(); g.append(a)
                for e in a.link_edges:
                    b = e.other_vert(a)
                    if b not in seen: seen.add(b); st.append(b)
            q = np.array([a.co for a in g]); isl.append((g, float(np.linalg.norm(q.max(0) - q.min(0)))))
        return isl, {a for g, s in isl if s > 0.75 for a in g}
    isl, bigv = islands()
    dressed = h['key'] != '0-0-0-0-3' and (kind.startswith('sculpt') or kind == 'neon')
    if dressed and kind not in ('sculpt-metal', 'sculpt-skin') and bigv:
        for _ in range(4):
            E = [e for e in bm.edges if e.verts[0] in bigv and e.calc_length() > SUB * 1.6]
            if not E or len(bm.verts) > 60000: break
            bmesh.ops.subdivide_edges(bm, edges=E, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces); isl, bigv = islands()
        bm.normal_update(); W = ob.matrix_world; mv = {}
        for v in bigv:
            k = height(kind, W @ v.co + Vector((0, 0, 0)))
            if kind == 'neon' and abs(k) > 0:                    # hard outer edges of the blocks stay straight
                k *= 0.8
            mv[v] = v.normal * k
        kd = kdtree.KDTree(len(mv)); L = list(mv); [kd.insert(v.co, i) for i, v in enumerate(L)]; kd.balance()
        for g, s in isl:
            if s > 0.75: continue
            c = sum((a.co for a in g), Vector()) / len(g); _, i, d = kd.find(c)
            if d < 0.2:
                for a in g: a.co += mv[L[i]]
        if KING:                                                 # embers glow in the deepest cracks of his body
            cl = bm.loops.layers.float_color['Col']
            for v in mv:
                e = (lambda d: d[1] - d[0])(noise.voronoi((W @ v.co) * 2.1)[0]); g = max(0, 1 - e / 0.055)
                for l in v.link_loops:
                    c = l[cl]
                    if g > 0 and max(c[:3]) < 0.05: l[cl] = (c[0] + 0.55 * g, c[1] + 0.012 * g, c[2] + 0.008 * g, 1)
        for v, d in mv.items(): v.co += d
    bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=0.72); objs.append((h, ob))
print('sculpted', sum(len(o.data.polygons) for _, o in objs), 'triangles', round(time.time() - T0, 1), 's', flush=True)

sculptio.bake(objs, AO); sculptio.save(objs, A[2]); print(round(time.time() - T0, 1), 's')
