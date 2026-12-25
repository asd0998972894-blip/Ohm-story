// Scene 1 (0 - 5.75): Ohm stops walking. His shadow does not.
import * as THREE from 'three';
import { createTown, ohmActor, ohmPuppet, rig, num, pick, ramp, dist, E, V, PI, steps, kick, mix } from './world.js';
import { shade, onGround } from './shadow.js';
export default { duration: 5.75, mood: 'day', setup(ctx) {
    const W = createTown(ctx, { stall: false }), O = ohmActor(ctx), P = ohmPuppet(ctx), S = shade(ctx, P.group); O.root.traverse((o) => (o.castShadow = false));
    return { W, O, P, S }; },
  update(g, { camera, actions: A }, { W, O, P, S }) {
    const cut = pick([[0, 'a'], [2.72, 'b'], [4.2, 'c']], g), idl = A.idle(g, 1), D = W.post; W.L.focus(0, 0, 40, { dir: [-14, 26, -22] }); W.update(g, { tod: 0.12, sunAt: [0.3, 0.8, -1], clear: [[0, 6, 4]] });
    const STOP = 0.62, v = 5.4, dO = Math.min(g, STOP) * v, z0 = -4.2, zO = z0 + dO, halt = A.ease.out(A.clamp01((g - STOP) / 0.3));
    // Ohm: three steps, then he freezes with one foot in front
    let pose = A.blendPose(steps(dO, { amount: 1 }), { ...A.POSES.relaxed, hipL: [-0.22, 0, 0.04], hipR: [0.16, 0, -0.04], kneeL: [0.12, 0, 0], kneeR: [0.2, 0, 0] }, halt), ex = 'neutral', ry = 0.04;
    pose = A.blendPose(pose, { ...A.POSES.alert, head: [0.42, 0, 0], torso: [0.1, 0, 0] }, ramp(g, 0.95, 1.3)); if (g > 1.25) ex = 'surprised'; if (cut === 'a') pose = A.addPose(pose, { head: [0.0, 0.1 * Math.sin(g * 5) * ramp(g, 1.4, 1.7), 0] });
    // the shadow walks on, towards us
    const dS = g < STOP ? dO : dO + (g - STOP) * 1.9, zS = z0 + dS + 0.35; let sp = steps(dS + 0.9, { amount: 1.05 }), sr = -0.38, o = 0, open = 0, lx = 0, s = 1;
    sp = A.addPose(sp, { shoulderL: [0, 0, 0.3], shoulderR: [0, 0, -0.3], hipL: [0, 0, 0.09], hipR: [0, 0, -0.09] });
    if (cut === 'a') { P.set(sp, sr); P.eyes.set(0); S.set(onGround(S, 0.15, zS, 0.10, { len: 1.18 }), { t: g, k: 0.86 }); }
    if (cut === 'b') {                                                    // seen from behind Ohm: it stops, its head turns round, two eyes open
      const u = ramp(g, 2.85, 3.3), back = ramp(g, 3.95, 4.2); open = ramp(g, 3.12, 3.26) * (g > 3.62 && g < 3.74 ? 0.08 : 1); P.set(A.addPose({ ...A.POSES.relaxed, hipL: [0.3 * (1 - u), 0, 0.1], hipR: [-0.3 * (1 - u), 0, -0.1], shoulderL: [0.1, 0, 0.32], shoulderR: [-0.1, 0, -0.32], torso: [0, 0.8 * u, 0.05], head: [0.02, 1.95 * u, 0.12 * u], hipsY: -0.2 * back }, idl), PI - 0.1 + 0.35 * u); P.eyes.set(open, -0.3, 0, 1.15); zO; S.set(onGround(S, 1.2, 5.2, -0.06, { s: 1.12, len: 1.2 }), { t: g, k: 0.86 });
      ry = 0; pose = A.addPose({ ...A.POSES.alert, head: [0.3, 0, 0], shoulderL: [-0.2, 0, 0.35], shoulderR: [-0.2, 0, -0.35] }, idl); }
    if (cut === 'c') {                                                    // and off it goes
      const d = E.in2(Math.min(1, (g - 4.2) / 0.5)) * 2.2 + Math.max(0, g - 4.7) * 15; P.set(A.addPose(steps(d * 1.0 + 2, { run: true }), { shoulderL: [0, 0, 0.35], shoulderR: [0, 0, -0.35] }), PI - 0.75); P.eyes.set(0); S.u.wob.value = 0.012; const w = Math.sin(d * 0.12) * 2.2; S.set(onGround(S, 1.6 + w, -3.5 - d, PI - 0.12 * Math.cos(d * 0.12), { s: 1.2, len: 1.5 }), { t: g, k: 0.88 });
      const run = ramp(g, 5.0, 5.3); ry = PI; pose = A.blendPose({ ...A.POSES.alert, shoulderR: [-1.5 - 0.1 * Math.sin(g * 9), 0, -0.1], elbowR: [-0.15, 0, 0], torso: [0.18, 0, 0], hipL: [-0.3, 0, 0], hipR: [0.3, 0, 0] }, steps(Math.max(0, g - 5.0) * 11, { run: true }), run); O.place(g, -2.2, 3.4 - Math.max(0, g - 5.05) * 9 * run, ry, pose, 'surprised'); } else { S.u.wob.value = 0; O.place(g, cut === 'b' ? -2.3 : 0, cut === 'b' ? 1.6 : zO, cut === 'b' ? 0.3 : ry, pose, ex, { blink: g > 2 }); }
    if (cut === 'a') { rig(camera, [[0, { p: [1.6, 6.9, 16.6], l: [0.25, 2.1, 1.0], f: 44, r: 0.02 }], [0.62, { p: [1.3, 7.6, 17.2], l: [0.2, 1.9, 1.6], f: 44, r: 0.01 }], [2.72, { p: [0.9, 13.0, 20.6], l: [0.2, 0.9, 4.4], f: 45, r: -0.01 }]], g); D.dof(dist(camera, [0, 3, zO]), 0.35, 7, 0.3); }
    if (cut === 'b') { rig(camera, [[2.72, { p: [-1.2, 14.6, -5.4], l: [0.0, 0.6, 7.9], f: 44, r: -0.03 }], [4.2, { p: [-0.6, 13.6, -3.6], l: [0.4, 0.5, 8.7], f: 41, r: 0 }]], g); D.dof(dist(camera, [0.7, 0, 10]), 0.4, 7, 0.25); }
    if (cut === 'c') { rig(camera, [[4.2, { p: [2.8, 11.5, 15.4], l: [0.4, 1.4, -8], f: 44, r: 0.03 }], [5.75, { p: [2.0, 10.5, 10.6], l: [0.2, 2.2, -16], f: 48, r: -0.01 }]], g, { shake: 0.02 }); D.dof(20, 0.2, 6, 0.6); }
  } };
