// Scene 7a (57.4 - 62.95): the map starts to write by itself, in red crayon: "พี่โอม" "หนีไป!" - and the red trail Ohm ran away from all day.
import * as THREE from 'three';
import { createHall } from './temple.js';
import { createMap, pathAt, EDGE } from './map.js';
import { V, PI, rig, reach, ohmActor, addPose, blendPose, idle, num, pick, ramp, E, kick, mix, POSES, wob, clamp01 } from './kit.js';
import { layMap, mapCam } from './props.js';
import { createDemon, inkOhm } from './cast.js';
import { T0A } from './times.js';
const T0 = T0A.s7a;
export default { duration: T0A.s7b - T0, mood: 'day', setup(ctx) {
    const W = createHall(ctx), O = ohmActor(ctx, W.cs), D = createDemon(ctx.scene), M = createMap(ctx.scene, { w: 2.9, glow: 0.24, tone: 0xe4d2ca }), IH = inkOhm(O.ohm, { hands: true }); IH.set(99); const red = new THREE.PointLight(0xff4a30, 0, 14, 1.5), eye = new THREE.PointLight(0xffe0a0, 0, 30, 1.4); ctx.scene.add(red, eye); return { W, O, D, M, red, eye }; },
  update(t, { camera }, { W, O, D, M, red, eye }) {
    const g = T0 + t, P = W.post, J = O.joints, cut = pick([[0, 'a'], [58.34, 'b'], [61.02, 'c']], g), look = num([[57.85, 0], [58.05, 1, E.out]], g), b2 = num([[57.4, 0], [57.95, 1.5, E.out]], g);
    O.place(g, -0.3, cut === 'a' ? 11.4 + b2 : 60, PI, addPose({ ...POSES.sitGround, torso: [-0.12, 0, 0], head: [mix(-0.3, 0.42, look), mix(0, -0.22, look), 0], shoulderL: [0.55, 0, 0.45], shoulderR: [0.55, 0, -0.45], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], hipL: [-1.2 + 0.35 * Math.sin(g * 14) * (1 - ramp(g, 57.7, 57.95)), 0, 0.2], hipR: [-1.2 - 0.35 * Math.sin(g * 14) * (1 - ramp(g, 57.7, 57.95)), 0, -0.2], kneeL: [0.9, 0, 0], kneeR: [0.9, 0, 0] }, idle(g * 1.6)), g < 57.95 ? 'scared' : 'surprised', { y: 0.02, blink: false });
    layMap(M, 0.5, 0.07, 9.9, 0.28); M.bend(g, { k: 0.02, flap: 0.004 }); const w1 = num([[58.72, 0], [60.12, 1, E.lin]], g), w2 = num([[60.26, 0], [60.86, 1, E.lin]], g), sh = kick(g, 60.86, 1, 1.4); M.paint({ t: g, sun: 0.78, me: cut === 'c' ? 0.96 : 0.96, red: cut === 'c' ? num([[61.02, 0.12], [62.7, EDGE - 0.012, E.lin]], g) : EDGE - 0.012, girl: 0, bridge: 0, msg: cut === 'c' ? 0 : w1, msg2: cut === 'c' ? 0 : w2, shake: 3 + 12 * sh, step: 0.04, blot: 1 });
    const pulse = cut === 'a' ? ramp(g, 57.7, 57.9) * (0.75 + 0.25 * Math.sin(g * 26)) : 0; red.position.set(0.4, 0.9, 10.4); red.intensity = 7.5 * pulse; if (cut === 'a') M.paper && 0;
    const near = num([[57.4, 0], [58.34, 1]], g); D.set(g, { x: 0.4, y: 0, z: -1.5 + 2 * near, rise: cut === 'a' ? 1 : 0, lean: 0.24, roar: 0.25, nod: 0.3, L: V(6, 8, 6 + near), R: V(-5, 7.5, 6.4 + near), glow: 0.6 }); eye.position.set(0, 9, 4); eye.intensity = cut === 'a' ? 12 : 0;
    if (cut === 'a') rig(camera, [[57.4, { p: [2.5, 1.9, 5.2], l: [-0.1, 2.6, 13], f: 46 }], [58.34, { p: [1.5, 2.1, 6.2], l: [0, 2.2, 12.6], f: 42 }]], g, { shake: 0.03 });
    if (cut === 'b') { const k = ramp(g, 58.34, 60.2); mapCam(camera, M, { px: 512, py: mix(700, 770, k), d: mix(4.7, 5.35, k) - 0.35 * kick(g, 60.4, 1, 2), f: 48, lean: 0.08, roll: mix(-0.05, 0.02, k), t: g, shake: 0.05 * sh }); }
    if (cut === 'c') { const u = num([[61.02, 0.08], [62.72, EDGE - 0.03, E.io]], g), [ax, ay] = pathAt(u); mapCam(camera, M, { px: mix(ax, 512, 0.15), py: ay - 26, d: mix(1.9, 2.3, ramp(g, 61, 62.8)), f: 50, lean: 0.4, side: mix(-0.2, 0.2, ramp(g, 61, 62.8)), roll: 0.05 * wob(g, 0.3), t: g }); }
    W.L.focus(0, 6, 34); W.L.fillFrom(3, 8, -14); W.L.rimFrom(-6, 16, -24); W.update(g, camera, { shaft: 0.35, key: cut === 'a' ? 0.75 : 0.62, exp: 1.04, fire: 0.4 }); W.L.lights.fill.intensity *= cut === 'a' ? 2.6 : 1;
    if (cut === 'a') P.dof(camera.position.distanceTo(O.headAt(0.5, 0.6)), 0.7, 9, 0.14); else if (cut === 'c') P.dof(1.95, 1.4, 9, 0.2); else P.dof(0, 0); P.u.shock.value.w = 0; void reach; void blendPose; void clamp01; void THREE;
  } };
