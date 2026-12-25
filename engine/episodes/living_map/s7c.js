// Scene 7c (69.1 - 69.85): Ohm understands what he has done - and runs.
import { createHall } from './temple.js';
import { V, PI, rig, ohmActor, addPose, blendPose, idle, steps, num, ramp, E, mix, POSES } from './kit.js';
import { createDemon, inkOhm } from './cast.js';
import { T0A } from './times.js';
const T0 = T0A.s7c;
export default { duration: T0A.s8 - T0, mood: 'day', setup(ctx) { const W = createHall(ctx), O = ohmActor(ctx, W.cs), D = createDemon(ctx.scene), IH = inkOhm(O.ohm, { hands: true, spots: true }); IH.set(0.6); return { W, O, D }; },
  update(t, { camera }, { W, O, D }) {
    const g = T0 + t, up = ramp(g, 69.5, 69.72), d = Math.max(0, g - 69.62) * 9; O.place(g, 0, 14 + d, PI * ramp(g, 69.46, 69.68) * 0.0 + 0, blendPose(addPose({ ...POSES.sad, head: [mix(0.3, 0.02, ramp(g, 69.12, 69.42)), 0, 0], hipsY: -0.2 }, idle(g * 1.5)), addPose(steps(d, { run: true }), { head: [0.06, 0, 0] }), up), g < 69.45 ? 'sad' : 'determined', { y: 0.02, blink: g < 69.2 });
    D.set(g, { x: 0, y: 0, z: -3, rise: 1, lean: 0.25, roar: 0.4, nod: 0.25, glow: 0.55, L: V(6, 11, 4), R: V(-6, 10, 4) });
    rig(camera, [[69.1, { p: [0.9, 4.7, 21.0], l: [0.1, 4.75, 14], f: 38 }], [69.5, { p: [0.6, 4.7, 20.2], l: [0, 4.75, 14], f: 36 }], [69.85, { p: [0.5, 4.4, 20.8], l: [0, 4.6, 14], f: 44 }, E.in2]], g, { shake: 0.04 });
    W.L.focus(0, 8, 34); W.L.fillFrom(4, 9, 30); W.L.rimFrom(-6, 14, -20); W.update(g, camera, { shaft: 0.4, key: 0.6, exp: 1.06, fire: 0.5 }); W.L.lights.fill.intensity *= 6; W.L.lights.fill.color.set(0xd8dcea); W.post.dof(camera.position.distanceTo(O.headAt(0.5, 0.6)), 0.9, 9, 0.08); void num;
  } };
