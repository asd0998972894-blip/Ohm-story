// Scene 10: ten seconds to midnight.
import * as W from './world.js'; import { K10 as K } from './times.js';
const { rig, E, kick } = { ...W, ...W.C };
export default { duration: K.len, mood: 'night', setup(ctx) { return { S: W.createTower(ctx, { time: [23, 59], breakable: false }) }; },
 update(t, { camera }, { S }) { const s = 49 + (t - 1.15), f = Math.floor(s), u = s - f; S.dial.setTime(23, 59, f + E.out(Math.min(1, u / 0.18))); S.L.focus(0, 10, 40); S.update(t, {}); rig(camera, [[1.15, { p: [2.4, -17.0, 47], l: [0.2, -18.0, 17], f: 42 }], [2.95, { p: [1.0, -15.4, 35], l: [0.1, -15.6, 17], f: 36 }]], t, { ease: E.lin, shake: 0.008 + kick(u, 0, 0.03, 9) }); } };
