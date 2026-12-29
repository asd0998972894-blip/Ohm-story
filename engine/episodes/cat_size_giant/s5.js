// Scene 5 (p5): Ohm runs through the water, her leg is under the old tower, nothing moves it, and a second wave covers the sun.
import * as W from './world.js'; import { LEN } from './vo_cues.js';
const { V, PI, ramp, mix, E, G, B } = W, C = W.cut(2.18, 4.1, 5.76, 7.45, 8.5, 10.05), [SX, SZ] = W.SPOT, Y = G(SX, SZ);
const CAM = [
  [[0, { p: [7, -11, 16], l: [0, -11.6, 46], f: 50 }], [2.3, { p: [5, -11.4, -14], l: [0, -11.6, 16], f: 50 }, E.lin]],
  [[2.1, { p: [5.4, Y + 5.4, SZ + 12.5], l: [-0.6, Y + 2.3, SZ + 0.6], f: 44 }], [4.2, { p: [3.8, Y + 4.2, SZ + 11.2], l: [-0.5, Y + 2.3, SZ + 0.6], f: 39 }]],
  [[4.0, { p: [-4.6, Y + 3.8, SZ + 12.2], l: [0.2, Y + 3.0, SZ - 0.6], f: 43 }], [5.85, { p: [-3.0, Y + 3.5, SZ + 11.4], l: [0.2, Y + 3.0, SZ - 0.6], f: 39 }]],
  [[5.66, { p: [4.4, Y + 2.6, SZ + 13.4], l: [3.2, Y + 2.0, SZ + 2.8], f: 36 }], [7.55, { p: [3.9, Y + 2.3, SZ + 11.6], l: [3.1, Y + 1.9, SZ + 2.8], f: 33 }]],
  [[7.35, { p: [1.4, Y + 5.2, SZ + 14.5], l: [0.4, Y + 2.9, SZ], f: 42 }], [8.6, { p: [1.0, Y + 5.0, SZ + 13.8], l: [0.4, Y + 2.9, SZ], f: 41 }]],
  [[8.4, { p: [1.5, Y + 2.6, SZ + 17], l: [1, 12, SZ - 60], f: 60 }], [10.15, { p: [1.0, Y + 2.2, SZ + 19], l: [1, 44, SZ - 90], f: 72 }]],
  [[9.95, { p: [5.4, Y + 3.0, SZ - 12.5], l: [-0.6, Y + 3.8, SZ], f: 42 }], [11.9, { p: [4.0, Y + 3.0, SZ - 11], l: [-0.7, Y + 4.0, SZ], f: 36 }]],
];
export default { duration: LEN.s5, mood: 'day', bloom: 0.3,
  setup(ctx) { const S = W.createBay(ctx, { dur: LEN.s5, sky: 'dread', sky2: 'dark', giants: W.LYING, wave: true, waveOpt: { width: 2400, foam: 420, spray: 500 }, kdir: [60, 140, 90], town: true }); return { S, sl: W.slab(ctx.scene), wk: W.wakes(ctx.scene, 3), cry: W.tears(S.P.miin), sp: [0, 1, 2, 3, 4, 5, 6].map((k) => B.burst(ctx.scene, { count: 34, seed: k + 3 })) }; },
  update(t, { camera }, { S, sl, wk, cry, sp }) {
    const i = C(t), dk = ramp(t, 9.2, 11.0); S.update(t, { look: 'dread', look2: 'dark', k: dk, sky: { storm: dk } }); W.layGiants(S, t); const WL = Y + 0.85; S.sea.set(t, WL, { amp: 0.32, z: -560, x: 0 });
    const strain = i === 2 ? Math.sin(t * 9) * ramp(t, 4.2, 4.5) : i === 3 ? Math.sin(t * 8) * ramp(t, 6.7, 7.1) : 0; sl.set(strain);
    S.wave.set(t, { show: t > 8.3, z: mix(-430, -190, E.lin(W.clamp01((t - 8.4) / 3.4))), h: mix(60, 172, W.smooth((t - 8.5) / 2.4)), y: B.FLOOR, curl: 0.75, foam: 0.6, bow: 0.05 });
    // Miin, sitting in the water with one leg under the block
    if (i > 0) { S.put(S.P.miin, SX, SZ, 0, W.addPose(W.STUCK(t), i === 1 ? { torso: [0.15 * Math.sin(t * 5), 0, 0], head: [0.1, 0.2 * Math.sin(t * 3), 0], shoulderL: [-1.5, 0, -0.3], shoulderR: [-1.5, 0, 0.3] } : i === 2 ? { shoulderL: [-3.0, 0, -0.45], shoulderR: [-3.0, 0, 0.45], elbowL: [0.1, 0, 0], elbowR: [0.1, 0, 0], torso: [-0.1 - 0.05 * strain, 0, 0] } : i >= 5 ? { head: [-0.15, 1.0, 0], torso: [0, 0.5, 0] } : {}), i >= 5 ? 'wow' : 'sad', { y: Y + 0.1 }); } else S.hide(S.P.miin); cry(t, i === 1 || i === 3 ? 1 : 0);
    let spots = [[SX, WL + 0.12, SZ, 2.4]];
    if (i === 0) { const z = mix(52, -4, t / 2.2), y = G(0, z); S.ohm(t, 0, z, PI, W.addPose(W.run(t, 11.5), { torso: [0.16, 0, 0] }), 'determined', {}); S.onShoulder(t, { arms: 'up', look: [0, 0.2] }); sp.forEach((b, k) => { const t0 = k * 0.273, z0 = mix(52, -4, t0 / 2.2); b.set(t - t0, V(k % 2 ? 0.7 : -0.7, Math.max(WL, G(0, z0)) + 0.1, z0 - 0.6), 0.55); }); spots = [[0, WL + 0.12, z, 2.2]]; }
    else { sp.forEach((b, k) => b.set(k === 0 && i === 2 ? t - 4.35 : k === 1 && i === 2 ? t - 5.05 : -1, V(0.6, WL, SZ - 1.6), 0.4));
      if (i === 1) { S.ohm(t, -3.3, SZ - 0.2 - 5 * (1 - ramp(t, 2.1, 2.6)), 1.15, W.addPose(W.CROUCH2, W.idle(t, 2)), 'surprised', { y: Y }); S.small(t, 3.7, SZ + 0.4, -1.1, { y: Y + 0.5, ears: 0.2, sad: 1 }); spots.push([-3.3, WL + 0.12, SZ - 0.2, 2.0], [3.7, WL + 0.12, SZ + 0.4, 1.2]); }
      else if (i <= 4) { const give = i === 4 ? ramp(t, 7.5, 7.9) : 0, p = i === 3 ? ramp(t, 6.75, 7.1) : i === 4 ? 1 : 0; S.ohm(t, 0, SZ - 2.3, 0, W.blendPose(W.PULL(t), W.addPose(W.CROUCH2, { head: [0.3, 0, 0] }), give), i === 4 ? 'scared' : 'angry', { y: Y }); S.small(t, (i === 2 ? 5.4 : mix(6.6, 4.25, i === 4 ? 1 : ramp(t, 5.9, 6.7))) + 0.05 * strain * p, SZ + 3.3, -PI / 2 + 0.25, { y: Y + 0.5, arms: i === 2 ? 'rest' : 'push', shut: i === 4 ? 1 - give : p, lean: 0.35 * p * (1 - give), step: i === 3 ? (t < 6.7 ? t * 14 : t * 9) : 0, open: 0.25 * p * (1 - give), tail: 1.4, sad: 1 }); spots.push([0, WL + 0.12, SZ - 2.5, 2.0], [4.4, WL + 0.12, SZ + 3.3, 1.2]); }
      else { S.ohm(t, -2.6, SZ - 1.2, PI, W.addPose(W.POSES.lookUp, W.idle(t, 2)), i === 6 ? 'scared' : 'surprised', { y: Y }); S.small(t, 3.2, SZ + 3.2, PI, { y: Y + 1.6, ears: 0, sad: 1, look: [0, 0.6], head: [-0.3, 0, 0], tail: 0.1 }); spots.push([-2.6, WL + 0.12, SZ - 1.2, 2.0]); } }
    wk(t, spots); W.rig(camera, CAM[i], t, { shake: i === 0 ? 0.06 : i === 2 || i === 3 ? 0.03 : i >= 5 ? 0.05 + 0.1 * dk : 0.01 }); S.L.focus(0, i === 0 ? camera.position.z + 26 : SZ, 34, { y: Y + 3, dir: [60, 130, i === 6 ? -40 : 100] }); S.light.set(V(0.4, Y + 3, i === 0 ? camera.position.z + 26 : SZ), camera, i === 6 ? 0.25 : 0.1); S.dof(camera, i === 3 ? V(4, Y + 1.6, SZ + 3.3) : V(0, Y + 3, SZ), i === 0 || i === 5 ? 0 : 0.5); } };
