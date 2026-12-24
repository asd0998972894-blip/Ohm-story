// Scene 5, outside (56.4 - 64.8 s): they land at the last house. It is Ohm's own house, and the gift is for him.
import * as K from './kit.js';
import { SCENES, at, hit } from './vo_cues.js';
import { homeYard } from '../../lib/christmas_home.js';
import { snowfall, snowBurst, powder, burstPuffs, snowLight } from '../../lib/snow.js';
import { goldTrail, halo } from '../../lib/christmas.js';
import { fawnStand, fawnGallop, fawnBlend } from '../../lib/christmas_cast.js';
import { flyRig, ridePose } from './fly.js';
const { THREE, T, V, PI, E, num, ramp, clamp01, pick } = K;
const T0 = SCENES.s5, LAND = 57.12, STOPS = 57.75, REV = 57.98, FACE = 59.35, BOX = 60.40, TAG = 62.05, READ = hit('d3'), LOOK = 64.04;
const OH = { x: -3.4, z: 13.2 }, FA = { x: 0.7, z: 12.4 };
const PL = (t) => { if (t < LAND) { const k = clamp01((t - 55.7) / (LAND - 55.7)), e = 1 - (1 - k) * (1 - k); return [-1.6 + 13 * (1 - e) * Math.cos(k * 1.4), 3.05 + 44 * Math.pow(1 - k, 1.7), 16.2 + 96 * (1 - k)]; } const k = clamp01((t - LAND) / (STOPS - LAND)), e = 1 - (1 - k) ** 2; return [-1.6 - 0.5 * e, 3.05 + 0.55 * Math.abs(Math.sin(k * 6)) * (1 - k), 16.2 - 3.6 * e]; };
export default {
  duration: 8.4, mood: 'mystery', bloom: 0.4,
  setup(ctx) {
    const { scene, stage } = ctx, LT = K.light(ctx, 'night'), post = K.look(ctx), set = homeYard(stage, scene, { time: 'night' }), F = snowfall(scene, { color: 0xc4cff2, count: 2200, size: 0.12 }), sh = K.shadowsFor(scene, 4, 0.3), h = set.heightAt;
    const ohm = K.ohmActor(ctx, sh, 0), gift = K.createGift({}), bell = K.createBell({ scale: 0.8 }), fawn = K.createFawn(); scene.add(gift.root, bell.root, fawn.root); bell.root.remove(bell.light); const R = flyRig(ctx, {}), tr = goldTrail(scene, PL, { t0: 55.6, t1: STOPS, rate: 420, life: 1.7, spread: 0.9, size: 0.45, intensity: 1.7, seed: 8 });
    const sl = []; for (let t = LAND; t < STOPS - 0.05; t += 0.06) { const p = PL(t); sl.push([t, p[0], p[2]]); } const chunk = snowBurst(scene, [[LAND, -1.6, 0.2, 15.2, 0.9, 0, -8], ...sl.map(([t, x, z], i) => [t, x + (i % 2 ? 1.4 : -1.4), 0.2, z - 1.4, 0.55, i % 2 ? 5 : -5, -5])], { count: 24, size: 0.45, seed: 6 }), puff = powder(scene, [...burstPuffs(LAND, [-1.6, 0.5, 15.4], { n: 18, r: 2.6, speed: 9, life: 1.1, a: 0.45, seed: 2 }), ...sl.flatMap(([t, x, z], i) => burstPuffs(t, [x, 0.4, z - 1], { n: 4, r: 1.6, speed: 6, life: 0.8, a: 0.36, seed: 30 + i }))], { color: 0xc9d5fa });
    const crumbs = snowBurst(scene, [[62.9, -2.9, 3.6, 13.6, 0.16, 3, 3], [63.08, -2.5, 3.6, 13.6, 0.16, 3, 3], [63.26, -2.1, 3.6, 13.6, 0.16, 3, 3]], { count: 14, size: 0.16, seed: 11, gravity: 14 }), spark = halo(scene, { color: 0xffd070, size: 3.4, intensity: 0.5 }); spark.material.depthTest = false;
    return { sh0: ohm.joints.shoulderR.position.clone(), LT, post, set, F, sh, h, ohm, gift, bell, fawn, R, tr, chunk, puff, crumbs, spark, fl: K.faceLight(scene, { color: 0xffe2c0 }) };
  },
  update(t, { camera, actions: A, stage, lights, scene }, S) {
    const g = T0 + t, px = stage.height, cut = pick([[0, 'a'], [REV, 'r'], [FACE, 'b'], [BOX, 'm'], [TAG, 't'], [LOOK, 'l']], g), I = A.idle(g, 0.9), h = S.h, ride = cut === 'a'; T.tick(t); S.set.update(g, camera, { glow: cut === 'a' ? 1.0 : 0.25 }); S.chunk.update(g); S.puff.update(g); S.crumbs.update(g); snowLight(0.38, 0.45, 0.76);
    S.F.update(g, camera, { wind: [0.6, 0.3], fall: 3.4, amount: 0.5 }); for (const o of [S.R.ohm, S.R.fawn, S.R.gift, S.R.bell]) o.root.visible = ride; S.ohm.root.visible = S.fawn.root.visible = S.gift.root.visible = S.bell.root.visible = !ride; S.tr.points.visible = ride || cut === 'r'; S.tr.update(g, px); S.set.box.visible = cut !== 'a' && cut !== 'r';
    if (ride) {
      const p = V(...PL(g)), q = PL(g + 0.05), o = PL(g - 0.05), d = V(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(), br = ramp(g, LAND - 0.12, LAND + 0.05), on = ramp(g, STOPS - 0.2, STOPS); d.y *= 1 - br; d.y += 0.22 * br * (1 - on); if (g > STOPS - 0.05) d.set(-0.1, 0, -1); d.normalize();
      const brace = { ...fawnStand(g), FL: [-0.75, 0.15], FR: [-0.7, 0.15], BL: [-0.35, 0.3], BR: [-0.4, 0.3], y: 1.75 }, fp = fawnBlend(fawnBlend(fawnGallop(g * 2.2), brace, br), fawnStand(g), on), jolt = K.decay(g, LAND, 4) * Math.sin((g - LAND) * 16);
      const pose = ridePose(g, { wave: 0.6 * (1 - br), lean: 0.3 * (1 - br) - 0.15 * br + 0.35 * jolt + 0.1 }); if (br > 0.5 && on < 0.6) { pose.shoulderR = [-1.0 + 0.5 * Math.sin(g * 24), 0, -1.7]; pose.elbowR = [-0.4, 0, 0]; }
      S.R.set(g, p.add(V(0, h(p.x, p.z) - 0.1, 0)), d, { roll: 0.12 * Math.sin(g * 5) * (1 - br), fpose: fp, pose, expr: g < LAND - 0.25 ? 'happy' : g < STOPS ? 'surprised' : 'happy', blink: false, glow: 0.45 * (1 - 0.6 * on) }); S.sh.set(0, p.x, p.z, 4.6 * br, 0, 0.3); S.sh.set(1, 0, -999, 1); S.fl.set(p.clone().add(V(1.5, 1.5, -5)), 9);
    } else {
      // ---- Ohm on foot ----
      let ox = OH.x, oz = OH.z, ory = PI, op = {}, ex = 'neutral', carry = true, hold = false;
      if (cut === 'r') { ox = -4.75; ory = PI - 0.12; op = { torso: [0.02, 0, 0], head: [-0.05, num([[58.4, 0.12], [59.1, -0.12]], g), 0] }; }
      if (cut === 'b') { ory = PI; ex = pick([[0, 'neutral'], [59.62, 'thinking'], [60.22, 'surprised']], g); op = { torso: [0.05, 0, 0], head: [num([[59.45, 0], [59.75, 0.08]], g), num([[60.16, 0.08], [60.36, 0.62]], g), num([[59.5, 0], [59.78, 0.24], [60.14, 0.24], [60.32, 0]], g)] }; }
      if (cut === 'm') { const lk = num([[BOX, 0], [61.18, 0], [61.34, 1]], g); ox = -1.15; oz = 10.6; ory = num([[BOX, 1.25], [61.18, 1.25], [61.4, 0.5]], g); ex = g < 61.2 ? 'surprised' : 'neutral'; op = { torso: [0.22 - 0.2 * lk, 0, 0], head: [0.02 - 0.02 * lk, -0.1 - 0.38 * lk, 0.04], shoulderR: [-0.2, 0, -0.15], elbowR: [-0.3, 0, 0] }; }
      if (cut === 't' || cut === 'l') { ox = -2.6; oz = 12.2; ory = 0; hold = true; carry = false; ex = cut === 't' ? 'neutral' : 'surprised'; op = { torso: [0.04, 0, 0], head: [cut === 't' ? 0.3 : num([[LOOK, 0.36], [64.28, 0.36], [64.42, -0.04]], g), cut === 'l' ? num([[64.28, 0], [64.42, 0.1]], g) : 0, 0] }; }
      S.ohm.joints.shoulderR.position.copy(S.sh0); S.ohm.place(g, ox, oz, ory, A.addPose(op, I), ex, { y: h(ox, oz) - 0.1, blink: !(cut === 'l' || cut === 'm') }); S.sh.set(0, ox, oz, 3.8, 0, 0.32); K.wearBell(S.ohm, S.bell, { swing: 0.06 * Math.sin(g * 4) }); S.bell.glow(0.12, g);
      const wipe = E.io(clamp01((g - 62.8) / 0.58)), sweep = num([[62.35, 0], [62.78, 1]], g);
      if (carry) K.carryGift(S.ohm, S.gift); if (hold) { K.holdGift(S.ohm, S.gift, { up: cut === 'l' ? 0.2 : 0.42, d: 1.5, hands: [1, cut === 'l' ? 1 : 0] }); if (cut === 't') { const G = S.gift.root.matrixWorld, away = K.lin(g, 63.34, 63.62) ** 1.3, sx = -0.78 + 1.5 * wipe, q = V(sx * sweep - 1.15 * (1 - sweep) - 2.4 * away, S.gift.height * 0.8 - 0.36 - 0.05 * Math.sin(wipe * 14) - 0.9 * (1 - sweep) - 1.2 * away, 1.22 + 0.35 * (1 - sweep) + 0.25 * away).applyMatrix4(G); const sh = S.ohm.joints.shoulderR; sh.position.set(S.sh0.x - 0.8 + 1.15 * wipe - 2.9 * away, S.sh0.y - 0.95 - 1.5 * away, S.sh0.z + 2.35); S.ohm.root.updateMatrixWorld(true); S.ohm.reach('R', q, { pole: [1, -0.5, 0.6] }); } }
      S.gift.brush(cut === 'l' ? 1.5 : cut === 't' ? wipe * 1.3 : 0);
      // ---- fawn ----
      let fx = FA.x, fz = FA.z, fy = PI + 0.1, look = [0, 0], tilt = 0; if (cut === 'r') { fx = -0.45; fz = 12.6; look = [num([[58.3, 0.5], [59.0, 0.1]], g), 0.1]; } if (cut === 'b') { fx = 0.2; fz = 14.8; } if (cut === 'm') { fx = 3.9; fz = 6.9; fy = -0.35; look = [-0.25, 0]; tilt = 0.22 * ramp(g, 61.4, 61.6); } if (cut === 't' || cut === 'l') { fx = 0.55; fz = cut === 'l' ? 12.7 : 11.0; fy = cut === 'l' ? -0.95 : -0.35; look = cut === 'l' ? [0.12, 0.1] : [-0.6, 0.4]; tilt = 0.2 * ramp(g, 64.2, 64.4); }
      S.fawn.root.position.set(fx, h(fx, fz) - 0.12, fz); S.fawn.root.rotation.set(0, fy, 0); const fp = fawnStand(g, { look }); fp.head[2] += tilt; S.fawn.pose(fp); S.fawn.lid((g % 2.7) < 0.1 ? 1 : 0, 1); S.fawn.glow(0.1); S.sh.set(1, fx, fz, 4.0, 0, 0.32); S.fl.set(cut === 'r' ? V(-2, 7, 20) : cut === 'b' ? V(-1, 6.0, 7.6) : S.ohm.at('head', 0, 0.6, 0).add(V(1.6, 1.4, 5)), { r: 5, b: 8, m: 9, t: 9, l: 9 }[cut]);
    }
    S.spark.visible = cut === 't' && g > READ - 0.1; if (S.spark.visible) { S.spark.position.copy(V(0, S.gift.height * 0.55, 0.7).applyMatrix4(S.gift.root.matrixWorld)); S.spark.material.opacity = 0.75 * K.decay(g, READ - 0.05, 3.5); }
    // ---- camera ----
    const tp = V(0.02, S.gift.height * 0.52, 0.9).applyMatrix4(S.gift.root.matrixWorld), C = { a: [[56.4, { p: [1.2, 2.3, 0.6], l: [0.8, 9.0, 24], f: 50 }], [LAND, { p: [0.6, 2.5, 1.0], l: [-1.4, 4.6, 16], f: 44 }], [REV, { p: [0.3, 2.7, 1.8], l: [-1.9, 4.2, 13], f: 42 }]], r: [[REV, { p: [-2.3, 6.0, 28.5], l: [-2.6, 5.6, -8], f: 43 }], [FACE, { p: [-2.4, 5.5, 25.6], l: [-2.6, 5.9, -8], f: 42 }, E.lin]],
      b: [[FACE, { p: [-2.5, 4.9, 4.6], l: [-3.35, 4.75, 13], f: 34 }], [BOX, { p: [-2.6, 4.8, 5.6], l: [-3.35, 4.8, 13], f: 33 }]], m: [[BOX, { p: [2.0, 4.9, 19], l: [2.0, 4.85, 9.4], f: 18.5 }], [60.72, { p: [2.0, 4.9, 19], l: [2.0, 4.85, 9.4], f: 17.6 }], [61.02, { p: [0.65, 5.0, 24.8], l: [0.5, 4.5, 9.8], f: 39 }, E.out], [TAG, { p: [0.6, 4.95, 24.1], l: [0.46, 4.55, 9.8], f: 38.4 }]],
      t: [[TAG, { p: [tp.x + 0.6, tp.y + 1.5, tp.z + 5.2], l: [tp.x, tp.y + 0.15, tp.z], f: 30 }], [LOOK, { p: [tp.x + 0.3, tp.y + 1.0, tp.z + 4.4], l: [tp.x, tp.y + 0.05, tp.z], f: 26 }]], l: [[LOOK, { p: [-1.6, 5.0, 23.4], l: [-2.0, 4.45, 12], f: 36 }], [64.8, { p: [-1.7, 5.0, 22.4], l: [-2.05, 4.55, 12], f: 35 }]] }[cut];
    K.rig(camera, C, g, { shake: 0.16 * K.decay(g, LAND, 5) }); const foc = { a: [13, 0.3], r: [15, 0.12], b: [8.0, 0.8], m: [num([[60.72, 9.4], [61.02, 13]], g), 0.55], t: [4.9, 0.9], l: [11, 0.6] }[cut]; S.post.dof(foc[0], foc[1], 9, 0.1);
    S.LT.focus(cut === 'r' ? 0 : -1.5, 0, cut === 'r' ? 0 : 11, cut === 'r' ? 28 : 14); S.post.flash(0.4 * K.decay(g, T0, 7), [0.88, 0.92, 1]); S.post.u.zoom.value.set(0.5, 0.5, 0);
  },
};
