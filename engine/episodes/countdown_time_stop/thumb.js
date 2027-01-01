// Cover plate of this episode: the whole town hangs in the air under the clock, the Time Eater looms behind, and only Ohm can move.
// node render_ep.mjs thumb.js ../../../episodes/2026-12-23_countdown_time_stop/thumbnail/plate.jpg --at 0 --cols 1 --w 1080 --h 1920
import * as THREE from 'three';
import { createWorld, rig, STOP } from './world.js';
import { ohmActor } from './fx.js';
import { createTimeEater } from './cast.js';
export default { duration: 1, mood: 'mystery', setup(ctx) { const W = createWorld(ctx, { crowd: 'countdown' }), O = ohmActor(ctx, W), M = createTimeEater(ctx.scene), key = new THREE.PointLight(0xfff0dc, 30, 26, 1.2); ctx.scene.add(key); return { W, O, M, key }; },
  update(_, { camera, actions: A }, { W, O, M, key }) {
    const g = 46.9, P = W.post; W.focus(0, 2, 44); W.hide([[1.5, 9, 6]]);
    W.update(g, { lt: STOP, cold: 1, sky: 1, clock: [23, 59, 59.93], fwk: 0.5, dim: 0.72, dial: 0.6 });
    O.place(g, 0, 5, 0.05, { ...A.POSES.shocked, shoulderL: [-1.05, 0, -0.3], elbowL: [-0.25, 0, -0.92], shoulderR: [-0.5, 0, -0.45], elbowR: [-1.1, 0, 0], head: [-0.02, 0.05, 0.04] }, 'surprised', { blink: false }); O.watch.set(1.2, 1.9); key.position.set(4, 8, 14);
    M.root.position.set(0, -2.6, -11); M.root.rotation.y = 0; M.root.scale.setScalar(1.25); M.update(g, { pose: M.mix('high', 'spread', 0.35), open: 1, glow: 1, eat: 0, look: [0.22, 0, 0], wild: 1, spin: 1 });
    W.lights.rim.color.lerp(new THREE.Color(0xff2a2a), 0.75); W.lights.rim.intensity *= 1.6;
    const c = { p: [0.5, 3.6, 16.2], l: [0, 8.6, -6], f: 54 };
    rig(camera, [[0, c], [9, c]], 0, { life: 0 }); P.dof(11, 0.08); P.flash(0); P.u.fade.value = 1; P.u.exposure.value = 1.12; P.bloom = 0.5;
  } };
