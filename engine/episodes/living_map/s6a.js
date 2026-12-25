// Scene 6a (43.95 - 45.2): the temple in the middle of the jungle. Black ink runs out of its door.
import { T0A } from './times.js';
import { createJungle } from './jungle.js';
import { templeOutside } from './temple.js';
import { createMap } from './map.js';
import { V, PI, rig, ohmActor, addPose, steps, num, ramp, E, clearOf } from './kit.js';
import { holdMap } from './props.js';
const T0 = T0A.s6a;
export default { duration: T0A.s6b - T0, mood: 'day', setup(ctx) {
    const W = createJungle(ctx, { seed: 23, z0: -112, z1: 60, path: () => 0, keep: clearOf([[2, -18, 7], [4, -10, 6], [3, -26, 6]], (x, z, k) => !(z < -44 && Math.abs(x) < 43) && !(z < -14 && Math.abs(x) < (k === 'trunk' ? 17 : 11))), dash: { b: -48 } }), O = ohmActor(ctx, W.cs), Te = templeOutside(ctx.scene, { z: -82 }), M = createMap(ctx.scene, { w: 2.35, glow: 0.24, tone: 0xe4d2ca }); return { W, O, Te, M }; },
  update(t, { camera }, { W, O, Te, M }) {
    const g = T0 + t, d = num([[T0, 0], [44.75, 6.2, E.lin], [45.2, 7.6, E.out]], g), z = -30 - d, stop = ramp(g, 44.6, 44.95); O.place(g, 0, z, PI, addPose(steps(d, { amount: 1 - stop }), { head: [-0.32 * stop, 0, 0] }), 'surprised', { y: 0.33 }); holdMap(O, M, { at: [-1.25, 0.2, 0.9], tilt: 1.0, roll: 0.4, hands: 'R' }); M.bend(g); M.paint({ t: g, sun: 0.62, me: 0.94, red: 0.55, bridge: 0, girl: 1 });
    rig(camera, [[T0, { p: [3.6, 2.0, -17.5], l: [0.2, 6.2, -60], f: 52 }], [45.2, { p: [2.6, 3.0, -21.5], l: [0, 13.5, -62], f: 52 }]], g); W.L.focus(0, -44, 46); W.update(g, camera, { a: 'late', dusk: 0.28, fog: 0.62, shaft: 0.12 }); Te.update(g); W.post.dof(0, 0); void V;
  } };
