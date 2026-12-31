"""Shared by the sculpting scripts: soft shadow in the folds (Cycles ambient occlusion on the vertices), then a compact file for lib/blender_sculpt.js.
objs = [(info, object)]; info has 'key' and 'mat', everything else in it is passed on to the engine. The mesh needs the colour layer 'Col' (corner) and the layer 'UV'."""
import bpy, json, struct
import numpy as np

def bake(objs, AO=12, distance=0.42):
    sc = bpy.context.scene
    # soft shadow in the folds
    sc.render.engine = 'CYCLES'; sc.cycles.samples = AO; sc.cycles.device = 'CPU'; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = distance; mt = bpy.data.materials.new('m'); mt.use_nodes = True
    for _, o in objs: o.data.materials.clear(); o.data.materials.append(mt); a = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a
    hero = len({h['key'].split('-')[0] for h, _ in objs}) == 2          # person and suit stand in the same place: each is shaded alone
    for h, o in objs:
        for h2, o2 in objs: o2.hide_render = hero and h2['key'].split('-')[0] != h['key'].split('-')[0]
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')


def save(objs, path, dark=None):
    out, meta, at = [], [], 0
    for h, o in objs:
        me = o.data; me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None; nl = len(me.loops); g = lambda c, n, k: (lambda a: (c.foreach_get(k, a), a)[1].reshape(-1, n))(np.empty(len(c) * n, 'f4'))
        P = g(me.vertices, 3, 'co'); li = np.empty(nl, 'i4'); me.loops.foreach_get('vertex_index', li); C = g(me.color_attributes['Col'].data, 4, 'color')[:, :3]; O = g(me.color_attributes['AO'].data, 4, 'color')[:, 0]; U = g(me.uv_layers['UV'].data, 2, 'uv'); N = g(me.corner_normals, 3, 'vector')
        # an even spread of the noise of few samples
        acc, cnt = O.copy(), np.ones(len(O)); e = np.empty(len(me.edges) * 2, 'i4'); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); np.add.at(acc, e[:, 0], O[e[:, 1]]); np.add.at(acc, e[:, 1], O[e[:, 0]]); np.add.at(cnt, e.ravel(), 1); O = np.clip(acc / cnt, 0, 1)
        k = {'neon': 0.55, 'sculpt-skin': 0.35, 'sculpt-hair': 0.5}.get(h['mat'], 0.62); q = (1 - k) + k * np.clip(O[li] * 1.18, 0, 1) ** 1.2
        if h['mat'] in ('neon', 'fusion', 'mask', 'hot'): q = np.where(C.max(1) > 0.2, 1, q)
        C = np.clip(C * q[:, None], 0, None); cm = max(1.0, float(C.max())); T = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', T)
        key = np.c_[li, np.round(N * 100), np.round(U * 4096), np.round(C * 255)].astype('i4'); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); idx = inv[T]; p = P[li][first]; lo, hi = p.min(0), p.max(0); sz = np.maximum(hi - lo, 1e-6); u = U[first]; ul, uh = u.min(0), np.maximum(u.max(0) - u.min(0), 1e-6)
        B = [np.round((p - lo) / sz * 65535).astype('<u2'), np.round(N[first] * 32767).astype('<i2'), np.round(np.sqrt(C[first] / cm) * 65535).astype('<u2'), np.round((u - ul) / uh * 65535).astype('<u2'), idx.astype('<u4')]
        meta.append(dict(**{k: x for k, x in h.items() if k not in ('v', 'i', 'at', 'm', 'color', 'attrs', 'uv')}, v=len(first), i=len(idx), at=at, lo=lo.tolist(), sz=sz.tolist(), ul=ul.tolist(), us=uh.tolist(), cm=cm)); b = b''.join(x.tobytes() for x in B); b += b'\0' * (-len(b) % 4); out.append(b); at += len(b)
    j = json.dumps(meta).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<I', len(j)) + j + b''.join(out)); print(path, sum(m['v'] for m in meta), 'verts', sum(m['i'] for m in meta) // 3, 'tris', round(at / 1e6, 2), 'MB', '')
