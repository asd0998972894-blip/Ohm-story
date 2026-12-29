// Scene 11 (p11): nobody laughs any more.  Mochi is the size of a cat again, on its back.  Its belly still blinks, and this time it is not one light.  It is hundreds.
import * as W from './world.js'; import { LEN } from './vo_cues.js';
const { V, PI, ramp, mix, E, G, B } = W, C = W.cut(2.86, 6.2, 9.5, 11.5), TY = B.WALL.y, MX = 0.3, MZ = 176.6;
const CAM = [
  [[0, { p: [-3.4, TY + 6.4, 152], l: [0.2, TY + 5.0, 174], f: 48 }], [3.0, { p: [-1.6, TY + 6.0, 155], l: [0.1, TY + 5.0, 174], f: 46 }]],
  [[2.75, { p: [5.2, TY + 6.0, 189.5], l: [0.1, TY + 2.9, 175.6], f: 44 }], [6.3, { p: [3.0, TY + 5.0, 187.6], l: [0.1, TY + 2.4, 176], f: 40 }]],
  [[6.1, { p: [1.6, TY + 7.0, 183.4], l: [MX, TY + 1.0, MZ - 0.8], f: 34 }], [9.6, { p: [0.7, TY + 6.2, 180.8], l: [MX, TY + 0.9, MZ - 0.9], f: 31 }]],
  [[9.4, { p: [0.7, TY + 6.2, 180.8], l: [MX, TY + 0.9, MZ - 0.9], f: 31 }], [11.6, { p: [0.5, TY + 5.4, 180.2], l: [MX, TY + 1.0, MZ - 0.9], f: 28 }]],
  [[11.4, { p: [0.9, TY + 2.4, 184.8], l: [MX, TY + 1.8, MZ], f: 38 }], [12.8, { p: [0.6, TY + 2.0, 182.9], l: [MX, TY + 1.55, MZ], f: 33 }], [15.45, { p: [MX, TY + 1.55, 180.3], l: [MX, TY + 1.42, MZ], f: 30 }, E.io]],
];
export default { duration: LEN.s11, mood: 'day', bloom: 0.45,
  setup(ctx) { const S = W.createBay(ctx, { dur: LEN.s11, folk: 8, bro: true, sky: 'sunset', night: 1, giants: ['bear', 'knight', 'rock'], crowd: { n: 90, spear: false, skip: (x, z) => Math.abs(x) < 13 }, kdir: [-90, 90, 130], ruin: true }); return { S, clouds: W.F.puffClouds(ctx.scene, [[-150, 110, -420, 46], [130, 150, -460, 52], [20, 190, -470, 40]]), sp: W.sparkBurst(ctx.scene, { count: 90, color: 0xffd070, speed: 3.2, size: 0.055, life: 2.6, gravity: -1.2 }) }; },
  update(t, { camera }, { S, clouds, sp }) {
    const i = C(t), P = S.P, dusk = ramp(t, 9.4, 11.5) * 0.55; S.bay.windows.emissiveIntensity = 0.22; S.update(t, { look: 'sunset', look2: 'night', k: dusk, L: { bloom: i >= 3 ? 0.55 : 0.8, exp: i === 0 ? 0.8 : 1 } }); S.sea.set(t, 0, { amp: 1.0, z: -560 }); clouds.update(t); clouds.material.uniforms.alpha.value = 1;
    // the whole town bows to the two of them; nobody laughs
    const bw = ramp(t, 0.45, 1.05); S.crowd.set(t, { show: true, ry: i === 0 ? PI : 0, up: 0.02, jump: 0, speed: 1 }); S.giants.forEach((g, k) => g.set(t, { x: [-70, 74, 130][k], z: 128, y: G(0, 128) - 6, ry: i === 0 ? 0 : PI, ph: k, lean: i === 0 ? 0.5 * bw : 0.05, look: [0.2, 0] }));
    S.folk.forEach((p, k) => { if (i !== 0) return S.hide(p); const s = k % 2 ? 1 : -1; S.put(p, s * (3.7 + (Math.floor(k / 2) % 2) * 2.7) + 0.4 * Math.sin(k * 5), 173.4 + Math.floor(k / 4) * 3.4 + (k % 3) * 0.7, PI - s * 0.75, W.blendPose(W.addPose(W.POSES.relaxed, W.idle(t + k)), W.BOW, Math.min(1, Math.max(0, bw * 1.4 - 0.1 * (k % 4)))), 'neutral', { y: TY }); });
    if (i === 0) { S.ohm(t, 0, mix(178.5, 173.6, W.smooth(t / 2.6)), PI, W.addPose(W.steps(t * 1.55, { amount: 1 - ramp(t, 2.3, 2.7) }), { head: [-0.04, 0.15 * Math.sin(t * 2), 0] }), 'happy', { y: TY }); S.onHead(t, { arms: 'up', open: 0.22 * (0.5 + 0.5 * Math.sin(t * 6)), tail: 1.4 }); S.hide(P.miin, P.bro); }
    else { // sunset on the wall
      const scr = Math.sin(t * 11), sit = (o = {}) => W.addPose(W.addPose(W.CROUCH2, W.idle(t)), o), far = i === 4;
      S.put(P.miin, -2.35, MZ + 0.1, 1.45, sit(i === 1 ? { torso: [0.22, 0, 0], shoulderR: [-0.15 + 0.12 * scr, 0.2, 0], elbowR: [0.55, 0, 0], shoulderL: [-0.1 - 0.12 * scr, 0, 0], elbowL: [0.55, 0, 0], head: [0.22, 0, 0] } : { head: [0.25, 0, 0], torso: [0.05, 0, 0] }), i === 1 ? 'laugh' : 'wow', { y: TY }); S.put(P.bro, -3.2, MZ - 3.6, 0.7, W.addPose(W.addPose(W.POSES.relaxed, W.idle(t + 1)), { head: [0.3, 0.1, 0], torso: [0.06, 0, 0] }), i === 1 ? 'smile' : 'wow', { y: TY });
      S.ohm(t, i === 2 || i === 3 ? 4.5 : 3.5, MZ - 0.9, -1.2, sit({ head: [0.2, 0, 0] }), i === 1 ? 'happy' : i >= 3 ? 'surprised' : 'neutral', { y: TY }); if (far) S.hide(P.miin);
      const many = i < 3 ? 0 : ramp(t, 9.85, 10.95), lamp = i === 1 ? 0 : i === 2 ? W.signalLoop(t, 1.5, 6.75) : (1 - many) * W.signalLoop(t, 1.5, 6.75);
      if (!far) S.M.set(t, { x: MX, y: TY + 0.62, z: MZ - 0.95, rx: -PI / 2 + 0.12, ry: 0, s: 1.05, arms: i === 1 ? 'up' : 'rest', shut: i === 1 ? 1 : 0, open: i === 1 ? 0.18 + 0.12 * Math.sin(t * 9) : 0, head: [0.35, 0, 0.1 * Math.sin(t * 3)], twist: i === 1 ? 0.06 * scr : 0, lamp, lampK: 0.85, many, tail: 1.2, blink: i >= 2 ? 0 : null, look: i >= 2 ? [0, -0.6] : [0, 0] });
      else { const op = E.io(W.clamp01((t - 12.75) / 2.5)); S.M.set(t, { x: MX, y: TY, z: MZ, ry: 0, s: 1.05, arms: 'belly', many: 1, open: 0.95 * op, shut: 0, blink: t > 12.1 && t < 12.22 ? 1 : 0, look: [0, 0], head: [0, 0, 0.10 * (1 - op)], ears: 0.2 + 0.4 * op, eyeGlow: 0.6 + 1.6 * op, tail: 0.6, lean: 0.03 * op }); S.post.flash(0.85 * E.in2(W.clamp01((t - 14.3) / 1.1)), [1, 0.86, 0.58]); }
      sp.set(i === 3 ? t - 9.9 : i === 4 ? t - 13.2 : -1, V(MX, TY + 1.6, MZ + (i === 4 ? -2.2 : 0))); }
    if (i !== 4) S.post.flash(0); W.rig(camera, CAM[i], t, { shake: i >= 3 ? 0.008 : 0.012 }); S.L.focus(0, 175.5, 26, { y: TY + 2, dir: i === 0 ? [-80, 100, -120] : [-90, 95, 130] }); S.light.set(V(0.2, TY + 2.4, i === 0 ? 174 : MZ), camera, i === 0 ? 0.2 : i >= 3 ? 0.22 : 0.35); S.dof(camera, i === 0 ? V(0, TY + 5, 175) : V(MX, TY + 1.2, MZ), i === 0 ? 0.35 : 0.5); } };
