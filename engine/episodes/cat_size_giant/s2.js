// Scene 2 (p2): Miin and the light in Mochi's belly.  Then the sea leaves, and she runs out onto its floor.
import * as W from './world.js'; import { LEN } from './vo_cues.js';
const { V, PI, ramp, mix, E, G } = W, C = W.cut(2.3, 4.9, 7.12, 9.62, 11.9, 13.7), X0 = 0, Z0 = 153, Y = G(0, 153), AT = [5.58, 5.84, 6.5];
const CAM = [
  [[0, { p: [-2.4, Y + 3.2, 166], l: [0.3, Y + 2.9, 153], f: 40 }], [2.4, { p: [-1.2, Y + 3.0, 164.6], l: [0.3, Y + 2.8, 153], f: 39 }]],
  [[2.2, { p: [1.6, Y + 2.7, 161.4], l: [-1.0, Y + 2.3, 153], f: 38 }], [5.0, { p: [1.3, Y + 2.3, 160.0], l: [-0.9, Y + 2.1, 153], f: 36 }]],
  [[4.8, { p: [0.3, Y + 1.6, 158.2], l: [0.25, Y + 1.15, 153], f: 34 }], [7.2, { p: [0.3, Y + 1.35, 156.9], l: [0.25, Y + 0.95, 153], f: 32 }]],
  [[7.0, { p: [0, 31, 188], l: [0, 12, 110], f: 58 }], [9.7, { p: [0, 36, 187], l: [0, -4, 60], f: 62 }]],
  [[9.6, { p: [-3, 31.5, 190], l: [2, 27, 100], f: 46 }], [11.95, { p: [-1, 30, 188], l: [2, 27.5, 100], f: 27 }]],
  [[11.85, { p: [16, -5, 88], l: [3, -11, 54], f: 46 }], [13.75, { p: [14, -6, 66], l: [0, -11, 30], f: 48 }, E.lin]],
  [[13.6, { p: [-34, 44, 66], l: [0, -14, 8], f: 50 }], [14.95, { p: [-40, 74, 86], l: [0, -14, -14], f: 54 }]],
];
export default { duration: LEN.s2, mood: 'day', bloom: 0.3,
  setup(ctx) { const S = W.createBay(ctx, { dur: LEN.s2, folk: 6, crowd: { n: 80, spear: false, skip: (x, z) => Math.abs(x) < 14 }, sky2: 'dread', wave: true, waveOpt: { width: 2600 }, kdir: [80, 130, 90], seaOpt: { size: 1700, seg: 130 } }); return { S, bell: W.F.puffClouds(ctx.scene, [[-150, 130, -420, 46], [130, 170, -460, 52]]) }; },
  update(t, { camera }, { S, bell }) {
    const i = C(t), d = i >= 3 ? ramp(t, 7.3, 9.6) : 0; S.update(t, { look: 'day', look2: 'dread', k: d, sky: { storm: d } }); bell.update(t);
    // the sea runs out: the level falls and the edge flees to the horizon
    const out = i < 3 ? 0 : E.in2(W.clamp01((t - 7.35) / 2.1)); S.sea.set(t, i < 3 ? 0 : mix(0, -19, W.smooth(out * 1.15)), { amp: i < 3 ? 1.1 : 1.1 + 1.6 * Math.sin(Math.min(1, out) * PI), z: -560 - 260 * out, show: out < 0.98 }); S.wave.set(t, { show: i >= 4, z: i === 4 ? mix(-760, -700, (t - 9.6) / 2.3) : -900, h: i === 4 ? mix(50, 105, ramp(t, 9.7, 11.8)) : 46, curl: 0.55, bow: 0, foam: 1.3 });
    const lamp = i <= 2 ? W.signal(t, AT) : 0, soft = i < 2 ? 0.0 * W.signalLoop(t, 2.3, -0.2) : 0;
    // Mochi sits between the two of them
    if (i <= 2) { S.small(t, 0.25, Z0, i === 2 ? 0 : 0.15, { s: 1.1, arms: i === 2 ? 'rest' : 'belly', lamp: Math.max(lamp, soft), lampK: 0.9, look: i === 2 ? [0, 0.2] : [-0.6, 0.6], tail: 1, head: [i === 2 ? -0.05 : -0.18, 0, 0.12 * Math.sin(t * 2)] }); S.put(S.P.miin, -2.5, Z0 + 0.3, 1.05, W.addPose(W.addPose(W.CROUCH2, W.idle(t)), { head: [0.12 + 0.04 * Math.sin(t * 5), 0.2, 0.05] }), 'smile'); S.ohm(t, 3.3, Z0 - 0.4, -0.95, W.addPose(W.addPose(W.CROUCH2, W.idle(t)), { head: [0.12, -0.15, 0] }), 'happy'); S.folk.forEach((p, k) => (k < 4 && i < 2 ? S.put(p, [-16, 14, -11, 20][k] + Math.sin(k) * (t * 0.3), [143, 141, 138.5, 146][k], [1.2, -1.4, 0.4, -0.6][k], W.addPose(W.POSES.relaxed, W.idle(t + k)), 'neutral') : S.hide(p))); }
    else if (i === 3 || i === 4) { const y = W.B.WALL.y, back = W.addPose(W.POSES.alert, W.idle(t)); S.ohm(t, 3.3, 175.6, PI, back, 'surprised', { y }); S.put(S.P.miin, -2.6, 175.4, PI, W.addPose(back, { shoulderL: [-0.6, 0, 0], elbowL: [-0.6, 0, 0] }), 'wow', { y }); W.B.WALL && S.M.set(t, { x: 0.4, y: y + 2.1, z: 171.0, ry: PI, s: 1.1, ears: 0.4, tail: 0.3 }); S.folk.forEach((p, k) => { const s = k % 2 ? 1 : -1, q = (t - 9.6) * 9; S.put(p, s * (10 + k * 3.4) + (i === 4 ? s * q * 0.4 : 0), 174 + (k % 3) * 1.6, i === 4 ? s * PI / 2 : PI, i === 4 ? W.addPose(W.run(t, 10, k), W.FLAIL(t + k)) : back, 'wow', { y }); }); }
    else { S.noOhm(); S.M.set(t, { visible: false }); S.folk.forEach((p) => S.hide(p)); const z = i === 5 ? mix(54, 26, (t - 11.9) / 1.8) : mix(26, 6, (t - 13.7) / 1.3); S.put(S.P.miin, i === 5 ? 3 - (54 - z) * 0.1 : 0.2, z, PI + 0.1, W.addPose(W.run(t, 14), { torso: [0.12, 0, 0] }), 'wow'); }
    S.crowd.set(t, { ry: PI, jump: i === 4 ? 0.9 : 0.1, speed: i === 4 ? 13 : 5, up: i === 4 ? 0.7 : 0.05, show: i >= 3 && i !== 5 });
    W.rig(camera, CAM[i], t, { shake: i === 4 ? 0.02 : 0, near: 0.5 }); const F = i <= 2 ? [0, Z0, 22, Y] : i <= 4 ? [0, i === 3 ? 110 : 170, i === 3 ? 130 : 40, 10] : [0, i === 5 ? 40 : 10, i === 5 ? 40 : 90, -12]; S.L.focus(F[0], F[1], F[2], { y: F[3] }); S.light.set(V(0, Y + 3, Z0), camera, i <= 2 ? 0.35 : 0); S.dof(camera, V(0.2, Y + 1.5, Z0), i <= 1 ? 0.6 : i === 2 ? 0.7 : 0); } };
