// Scene 6: the house on the hill, seen from the train. Little Mali's house. Then its lights go out, one after another.
import * as W from './world.js'; import { K6 as K } from './times.js';
const { V, rig, ramp, kick, num } = { ...W, ...W.C }, shot = W.cut(K.but - 0.05);
export default { duration: K.len, mood: 'night', setup(ctx) { const S = W.createHill(ctx, { look: { moonAt: { dir: [-0.34, 0.42, -1], size: 46 } } }), M = W.mali(ctx.scene, { hat: 'party' }); return { S, M }; },
 update(t, { camera }, { S, M }) { const i = shot(t), off = num([[K.off - 0.02, 1], [K.off + 0.10, 0.45], [K.off + 0.16, 0.85], [K.off + 0.26, 0.2], [K.off + 0.32, 0.5], [K.off + 0.42, 0]], t); M.root.visible = false;
  S.L.focus(0, -4, 40); S.update(t, { lights: off, look2: 'dread', L: { exp: 1 - 0.22 * (1 - off) }, k: i === 1 ? 0.95 * ramp(t, K.off, K.off + 0.5) : 0 });
  if (i === 0) rig(camera, [[K.hill, { p: [-34, 17, 92], l: [0, 7.5, -6], f: 34 }], [11.45, { p: [-17, 14, 74], l: [0, 8.0, -6], f: 30 }]], t, { ease: W.E.out });
  if (i === 1) rig(camera, [[K.but - 0.05, { p: [4, 8.0, 46], l: [0, 7.8, -6], f: 38 }], [K.off, { p: [2.4, 7.2, 38], l: [0, 7.6, -6], f: 38 }], [K.len, { p: [2.0, 7.0, 35.5], l: [0, 7.6, -6], f: 38 }]], t, { shake: 0.01 + kick(t, K.off, 0.04, 4) }); void V; } };
