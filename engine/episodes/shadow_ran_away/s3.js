// Scene 3 (21.1 - 33.2): the chase through the town, the dead end, and the torch that makes it worse.
import * as THREE from 'three';
import { places, createLane, createAlley, castLane, crowd, ohmActor, torch, rig, num, pick, ramp, dist, E, V, PI, wob, kick, stand, steps, reach, mix, clamp01, PAD_Y } from './world.js';
import { shadowPuppet, ghostable, noCast } from '../../lib/shadowplay.js';
import { dustRing } from '../gravity_gone/fx.js';
const T0 = 21.1, SPLIT = 25.38;
// two places in one scene: the lane until 25.38, then the alley. Only the one that is needed is built for a part.
export default { duration: 12.1, mood: 'day', setup: (ctx) => places(ctx, { lane: buildLane, alley: buildAlley }),
  update(t, api, at) { const g = T0 + t; if (g < SPLIT) lane(g, api, at('lane')); else alley(g, api, at('alley')); } };

function buildLane(ctx) {
  const W = createLane(ctx, { a: 'morning', b: 'dusk', kdir: [16, 17, 16], sunDir: [0.55, 0.2, 0.8], pad: false }), O = ohmActor(ctx, W), S = shadowPuppet(ctx, {}); noCast(O.ohm.root); const G = ghostable(O.ohm);
  const P = crowd(ctx, [{ who: 0, from: [13.4, -84], to: [13.4, 10], v: 3.6, ph: 20 }, { who: 1, from: [-13.6, 0], to: [-13.6, -90], v: 3.2, ph: 8 }, { who: 2, from: [-16.6, -96], to: [-16.6, 4], v: 4.2, ph: 16 }, { who: 4, x: 15.8, z: -38, ry: -1.9, act: 'talk' }, { who: 3, x: 13.0, z: -40.5, ry: 0.9, act: 'talk' }, { who: 7, x: -15.4, z: -30, ry: 1.6, act: 'down' }], { cs: W.cs, blob: 0.35 });
  return { W, O, S, G, P, puff: dustRing(ctx.scene, { count: 18, size: 0.34, reach: 3, color: 0xcdb89a }) };
}
function lane(g, { camera, actions: A }, { W, O, S, G, P, puff }) {
  const cut = pick([[0, 'a'], [22.62, 'b'], [23.72, 'c']], g), Q = W.post, k = ramp(g, 21.1, 25.4), y = 0.1; W.L.focus(0, cut === 'a' ? -18 : -10, 44); W.update(g, { look: 'morning', look2: 'late', mixK: 0.35 + 0.65 * k, skyK: 0.75 * k }); P.update(g, {}); O.ohm.root.visible = true; const sd = [-0.7, -0.72];
  let x = 0, z = 0, ry = PI, pose, ex = 'determined', sx, sz, sp, yaw = 0, wav = 0.7, wall = false, face = 'happy', yy = y, rx = 0;
  if (cut === 'a') {                                                    // down the road, away from us, both flat out
    const d = 19 * (g - 21.1); x = -1.4; z = 6 - d; pose = A.addPose(steps(d, { run: true, stride: 8.4 }), { torso: [0.12, 0, 0] }); sx = mix(3.7, 1.4, ramp(g, 21.7, 22.4)) + 0.6 * wob(g, 0.9); sz = z - 8.5 + 4.6 * ramp(g, 21.6, 22.3); sp = steps(d + 2, { run: true, stride: 7.6 }); yaw = -0.6;
    const dive = clamp01((g - 22.02) / 0.42); if (dive > 0) { pose = A.blendPose(pose, { torso: [0.35, 0, 0], head: [-0.5, 0, 0], shoulderL: [-2.7, 0, 0.12], shoulderR: [-2.7, 0, -0.12], hipL: [0.25, 0, 0.06], hipR: [0.05, 0, -0.06], kneeL: [0.4, 0, 0] }, dive); yy = y + 1.4 * Math.sin(dive * PI) * 0.8 + 0.2; rx = 1.15 * dive; }
  }
  if (cut === 'b') {                                                    // the shadow slides up a house wall: a joke for the whole street
    const d = 11.5 * (g - 22.62); x = 17.0; z = -9.5 - d; pose = A.addPose(steps(d, { run: true, stride: 8.4 }), { torso: [0.1, 0, 0], shoulderR: [-0.8, 0, -0.3] }); sx = 24.0; sz = z - 4.6; sp = A.addPose(steps(d + 1, { run: true, stride: 7.6 }), { shoulderL: [0, 0, 0.6], shoulderR: [0, 0, -0.6] }); yaw = 0.8; yy = 0.6;
  }
  if (cut === 'c') {                                                    // caught... no. It pours out between his fingers
    const u = clamp01((g - 23.78) / 0.32), slip = ramp(g, 24.2, 24.85); x = 0; z = 2.4 - 3.4 * E.out(u); ry = PI - 0.35 + 0.3 * slip; const down = { torso: [0.75, 0, 0], head: [-0.5, 0.15, 0], hipL: [-1.35, 0, 0.16], hipR: [-0.3, 0, -0.1], kneeL: [1.5, 0, 0], kneeR: [1.75, 0, 0], footR: [0.6, 0, 0], shoulderL: [-1.75, 0, -0.1], shoulderR: [-1.75, 0, 0.1], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0], hipsY: -1.1 };
    pose = A.addPose(A.blendPose(steps(3.4 * u, { run: true }), down, Math.min(1, u * 1.4)), { shoulderL: [0, 0, 0.12 * wob(g, 3) * slip], shoulderR: [0, 0, 0.12 * wob(g, 2.7, 1) * slip] }); ex = slip > 0.4 ? 'surprised' : 'determined'; sx = 0.2 - 3.5 * E.in2(slip); sz = -1.6 - 1.2 * slip; sp = A.blendPose({ shoulderL: [0, 0, 1.0], shoulderR: [0, 0, -1.0], hipL: [0, 0, 0.3], hipR: [0, 0, -0.3] }, A.addPose(steps(g * 9, { run: true, stride: 7 }), { shoulderL: [0, 0, 2.3], elbowL: [0, 0, -0.5 * wob(g, 3)] }), slip); yaw = 0.5 * slip; wav = 0.4 + 2.2 * slip * (1 - slip) * 4;
  }
  O.place(g, x, z, ry, pose, ex, { y: yy, shadow: 2.2, rx }); G.set(1, { elbowR: 0.45, elbowL: 0.55 }); puff.set(cut === 'a' ? g - 22.4 : cut === 'c' ? g - 23.86 : -1, V(x, y, cut === 'a' ? z - 2 : -1.5), 1);
  S.set({ t: g, wav }).pose(sp, { yaw }); if (cut === 'b') S.onWall([sx, 0.8, sz], [-1, 0], { size: 1.5, lift: 0.5 }); else S.onGround([sx, y, sz], cut === 'c' ? [-0.25, -1] : [0.15, -1], { len: 1.25, wide: cut === 'c' ? 1 + 0.35 * Math.sin(g * 9) * (g > 24.2 ? 1 : 0) : 1 }); S.face(cut === 'c' && g < 24.2 ? 'wide' : 'open', { open: 1, x: 0.3 });
  if (cut === 'a') { rig(camera, [[21.1, { p: [-5.4, 8.6, 21], l: [0.2, 1.6, -6], f: 47 }], [22.62, { p: [-3.4, 7.4, -6], l: [0.4, 1.2, -31], f: 50, r: 0.03 }, E.lin]], g, { shake: 0.05 + kick(g, 22.42, 0.2, 8) }); Q.dof(dist(camera, [x, 3, z]), 0.3, 6, 0.4); }
  if (cut === 'b') { rig(camera, [[22.62, { p: [-1.5, 6.6, -11.4], l: [22, 5.0, -12.2], f: 46 }], [23.72, { p: [-1.5, 6.6, -23.6], l: [22, 5.0, -24.4], f: 46 }, E.lin]], g, { shake: 0.05 }); Q.dof(dist(camera, [18, 4, z]), 0.3, 8, 0.4); }
  if (cut === 'c') { rig(camera, [[23.72, { p: [2.6, 11.4, -19.4], l: [-0.2, 0.9, -3.4], f: 42 }], [25.4, { p: [0.2, 12.4, -20.0], l: [-2.6, 0.6, -3.8], f: 46 }]], g, { shake: kick(g, 23.95, 0.15, 8) }); Q.dof(dist(camera, [0, 2, -2]), 0.4, 6, 0.3); }
}

export const WALLPOSE = (A, g) => A.addPose({ ...A.POSES.stand, shoulderL: [0, 0, 0.35], shoulderR: [0, 0, -0.35], elbowL: [0, 0, 0.15], elbowR: [0, 0, -0.15], hipL: [0, 0, 0.1], hipR: [0, 0, -0.1] }, {});
export function buildAlley(ctx) { const W = createAlley(ctx, {}), O = ohmActor(ctx, W), S = shadowPuppet(ctx, { rim: [0.5, 0.95, 1.9] }), H = shadowPuppet(ctx, { kind: 'horn', color: 0x0a0716, alpha: 0.9 }); noCast(O.ohm.root); return { W, O, S, H, G: ghostable(O.ohm), T: torch(ctx.scene) }; }
export function alley(g, { camera, actions: A }, { W, O, S, H, G, T }) {
  const cut = pick([[0, 'a'], [26.5, 'b'], [27.42, 'c'], [29.15, 'd'], [31.05, 'e'], [32.35, 'f']], g), Q = W.post, idl = A.idle(g, 1), k = ramp(g, 27, 32), on = g < 27.08 ? 0 : g < 27.16 ? 0.7 : g < 27.22 ? 0.15 : 1; W.L.focus(0, 12, 30); W.update(g, { look: 'late', look2: 'dusk', mixK: 0.15 + 0.6 * k, dim: mix(0.95, 0.62, k * on) });
  // Ohm walks closer and closer with the torch
  const oz = num([[25.38, 27], [26.4, 21.5, E.out], [29.15, 21], [31.4, 12.5, E.io], [33.2, 11.6]], g), ox = 1.2, draw = ramp(g, 26.55, 26.95), scared = ramp(g, 31.2, 31.8); let pose = g < 26.4 ? A.addPose(steps(27 - oz, { run: true, stride: 8 }), {}) : A.addPose(oz > 12.6 && g > 29.3 ? steps(27 - oz, { amount: 0.6 }) : A.POSES.stand, idl);
  pose = A.addPose(pose, { torso: [0.08 - 0.2 * scared, 0, 0], head: [mix(0.02, -0.5, scared), 0, 0] }); const tgt = V(0.2 - 0.4 * k, num([[29.1, 6.5], [31.6, 10], [33.2, 14]], g), 0.1); O.place(g, ox, oz, PI + 0.04, pose, g > 31.3 ? 'scared' : g > 27.5 ? 'determined' : 'happy', { y: 0.05, shadow: 2.2 }); G.set(1, { elbowR: 0.55, elbowL: 0.55 });
  const hand = cut === 'e' ? V(ox + 1.9, 2.7, oz - 2.2) : V(ox + 1.35, 3.9 - 0.7 * (1 - draw), oz - 2.3); if (draw > 0) reach(O.ohm.joints, 'R', hand, {}); const tip = hand.clone().add(V(0, 0.12, -0.35)); T.group.visible = draw > 0.05; T.set(draw > 0.05 ? on * (cut === 'e' ? 0.5 : 1) : 0, tip, tgt, 0.42, cut === 'c' ? 95 : 180); Q.u.bloom.value *= cut === 'c' ? 0.45 : 0.75;
  // the shadow: back to the wall, small. The nearer the light, the bigger it gets
  const big = num([[25.38, 1.18], [29.2, 1.25], [31.4, 2.75, E.io], [33.2, 4.3, E.in2]], g), ap = ramp(g, 31.3, 33.1); let sp = A.addPose(WALLPOSE(A, g), { head: [0, 0, 0.05 * wob(g, 0.5)] }), face = 'wide', wav = 0.25 + 0.5 * k;
  if (cut === 'a') { sp = A.addPose(steps(g * 7, { run: true, stride: 7, amount: 1 - ramp(g, 25.9, 26.2) }), { shoulderL: [0, 0, 0.5 + 0.9 * ramp(g, 26, 26.3)], shoulderR: [0, 0, -0.5 - 0.9 * ramp(g, 26, 26.3)] }); }
  if (cut === 'c') face = g > 28.25 ? 'wide' : 'open';
  // in the light the outline stops looking like Ohm: it turns into something else, with horns (32.35 on)
  const hk = ramp(g, 31.9, 32.9); S.set({ t: g, wav, alpha: mix(0.88, 0.985, on) * (1 - ramp(g, 32.42, 32.6)) }).pose(sp, { yaw: cut === 'a' ? 0.4 : 0 }).onWall([0.2, 0.2, 0.12], [0, 1], { size: big, lift: 0.2 }).face(face, { open: 1, a: 1 - ramp(g, 32.0, 32.3), x: 0.0, y: cut === 'c' ? 0.5 : 0.9 * ramp(g, 29.2, 30) }); S.visible = g < 32.6;
  H.set({ t: g, wav: 0.6, alpha: 0.985 * ramp(g, 32.05, 32.42) }).pose({ shoulderL: [0, 0, mix(0.4, 1.25, hk)], shoulderR: [0, 0, -mix(0.4, 1.25, hk)], elbowL: [0, 0, 0.7 * hk], elbowR: [0, 0, -0.7 * hk], head: [0, 0, 0.05 * wob(g, 0.7)] }).onWall([0.2, 0.2 - 3 * (1 - hk), 0.12], [0, 1], { size: mix(2.1, 2.95, hk), lift: 0.24 }).face('evil', { open: ramp(g, 32.72, 32.95) }); H.visible = hk > 0.01;
  if (cut === 'a') { rig(camera, [[25.38, { p: [-4.4, 7.4, 39], l: [0.4, 4.6, 6], f: 44 }], [26.5, { p: [-3.2, 6.8, 33.4], l: [0.3, 4.6, 4], f: 42 }]], g, { shake: 0.03 }); Q.dof(dist(camera, [ox, 3, oz]), 0.25, 6, 0.4); }
  if (cut === 'b') { rig(camera, [[26.5, { p: [6.4, 4.6, 12.2], l: [1.9, 3.7, 19.6], f: 40 }], [27.42, { p: [5.6, 4.7, 13.0], l: [1.8, 3.9, 19.6], f: 38 }]], g); Q.dof(dist(camera, [1.8, 3.7, 19]), 0.6, 8, 0.2); }
  if (cut === 'c') { rig(camera, [[27.42, { p: [-1.6, 5.2, 13.0], l: [0.2, 5.4, 0], f: 42 }], [29.15, { p: [-0.6, 5.2, 11.6], l: [0.2, 5.5, 0], f: 42 }]], g); Q.dof(dist(camera, [0, 5, 0]), 0.4, 8, 0.3); }
  if (cut === 'd') { rig(camera, [[29.15, { p: [-3.8, 5.0, 34.0], l: [0.4, 6.2, 2], f: 42 }], [31.05, { p: [-3.6, 3.8, 27.0], l: [0.4, 8.4, 2], f: 46 }]], g); Q.dof(dist(camera, [0, 7, 6]), 0.2, 8, 0.5); }
  if (cut === 'e') { rig(camera, [[31.05, { p: [3.4, 3.2, 4.4], l: [0.9, 5.0, 13.4], f: 42 }], [32.35, { p: [2.6, 2.5, 4.0], l: [0.9, 5.4, 12.4], f: 44, r: 0.04 }]], g); Q.dof(dist(camera, [ox, 5, oz]), 0.5, 8, 0.25); }
  if (cut === 'f') { rig(camera, [[32.35, { p: [-2.4, 2.2, 26.0], l: [0.4, 10.0, 0], f: 50, r: -0.03 }], [33.2, { p: [-1.8, 2.0, 24.6], l: [0.3, 11.4, 0], f: 53, r: -0.03 }]], g, { shake: 0.04 + 0.1 * ramp(g, 32.6, 33) }); Q.dof(dist(camera, [0, 9, 4]), 0.2, 8, 0.5); }
}
