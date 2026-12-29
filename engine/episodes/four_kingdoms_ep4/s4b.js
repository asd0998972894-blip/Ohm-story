// Scene 4, the end: the sacred flame is almost out.
import * as W from './world.js'; import { K4 as K } from './times.js'; const { V, rig, ramp } = W;
export default { duration: K.len, mood: 'night', setup(ctx) { const S = W.createThrone(ctx), th = W.thread(ctx.scene, [V(0, 50, -14), V(1.5, 34, -14), V(-1, 18, -14), V(0, 7, -14)], { r: 0.16 }); return { S, th }; },
  update(t, { camera }, { S, th }) { const u = t - K.hall, k = 0.75 - 0.5 * ramp(u, 0.2, 1.2) - 0.17 * ramp(u, 1.2, 1.9) + 0.05 * Math.sin(t * 15) * (u < 1.5); S.update(t, { k, dark: 0.15 * ramp(u, 0.4, 1.8), sides: 0.7 - 0.62 * ramp(u, 0.1, 1.0), light: { dim: 1 - 0.35 * ramp(u, 0.3, 1.8) } }); S.L.focus(0, -10, 44); th.set(0.55 * (0.7 + 0.3 * Math.sin(t * 9)) * (1 - 0.6 * ramp(u, 1, 2)), t, 1);
    rig(camera, [[K.hall, { p: [6, 9.5, 24], l: [0, 12.5, -16], f: 50 }], [K.len, { p: [2.2, 10.8, 5], l: [0, 8.8, -15], f: 44 }]], t); } };
