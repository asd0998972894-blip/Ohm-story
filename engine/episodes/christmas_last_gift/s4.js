// Scene 4, first half (44.4 - 51.5 s): the bell was never broken, and the fawn can fly.
import * as K from './kit.js';
import { SCENES, at, hit } from './vo_cues.js';
import { pineSlope, horizonGlow, snowPile } from '../../lib/christmas_sets.js';
import { snowfall, snowBurst, powder, burstPuffs, SWAY, snowLight } from '../../lib/snow.js';
import { goldSwirl, goldTrail, halo } from '../../lib/christmas.js';
import { fawnLie, fawnBlend, fawnStand, fawnGallop } from '../../lib/christmas_cast.js';
import { flyRig, ridePose } from './fly.js';
const { THREE, T, V, PI, E, num, ramp, clamp01, pick } = K;
const T0 = SCENES.s4, SMILE = 46.02, STAND = 48.0, FLY = hit('c2') - 0.05, GO = at('c3') - 0.02;
const kneel = { hipsY: -1.2, hipL: [-1.5, 0, 0.1], kneeL: [1.5, 0, 0], hipR: [-0.05, 0, -0.1], kneeR: [1.65, 0, 0], footR: [0.5, 0, 0], torso: [0.08, 0, 0] };
const FW = { x: 4.7, z: -9.3, ry: -0.75 }, OK = { x: 2.2, z: -9.0, ry: 0.5 }, UP = { x: 3.6, z: -9.2 };
// the ride: a wobbly start, then straight up
const PF = (t) => { if (t < GO) { const u = t - FLY; return [UP.x + 0.5 * Math.sin(u * 5), 3.1 + 3.6 * Math.pow(clamp01(u / 1.2), 0.8) + 0.35 * Math.sin(u * 9), UP.z + 0.4 * Math.cos(u * 4)]; } const u = t - GO; return [UP.x + 0.5 * Math.sin((GO - FLY) * 5) - 1.5 * u, 6.6 + 16 * u + 62 * u * u, UP.z + 6 * u]; };
export default {
  duration: 7.1, mood: 'mystery', bloom: 0.4,
  setup(ctx) {
    const { scene, stage } = ctx, LT = K.light(ctx, 'night'), post = K.look(ctx), set = pineSlope(stage, scene, {}), F = snowfall(scene, { color: 0xcdd7f6, count: 3000, size: 0.12, box: [50, 40, 50] }), sh = K.shadowsFor(scene, 4, 0.2), dawn = horizonGlow(scene, { dir: [0.62, -0.78], dist: 205, width: 460, height: 210 }), h = set.heightAt;
    const ohm = K.ohmActor(ctx, sh, 0), gift = K.createGift({}), bell = K.createBell({ scale: 0.95 }), fawn = K.createFawn(); scene.add(gift.root, bell.root, fawn.root); bell.root.remove(bell.light); snowPile(scene, FW.x + 1.2, FW.z - 1.9, 3.0, 0.9, 9);
    const sw = goldSwirl(scene, { count: 300, radius: 4.0, height: 6.5, size: 0.2 }), sw2 = goldSwirl(scene, { count: 220, radius: 1.7, height: 1.8, size: 0.2, speed: 3.4, seed: 7 }), glow = halo(scene, { color: 0xffb040, size: 14, intensity: 0.5 }), gold = K.faceLight(scene, { color: 0xffb860 }), fl = K.faceLight(scene, { color: 0xffe0b8 });
    const R = flyRig(ctx, {}), tr = goldTrail(scene, PF, { t0: FLY - 0.05, t1: 51.6, rate: 420, life: 1.6, spread: 0.9, size: 0.45, intensity: 1.7, seed: 8 }), kick = powder(scene, [...burstPuffs(FLY, [UP.x, 0.6, UP.z], { n: 16, r: 2.0, speed: 7, life: 1.0, a: 0.4, seed: 4 }), ...burstPuffs(GO, [UP.x, 1.0, UP.z], { n: 26, r: 3.2, speed: 16, life: 1.0, a: 0.5, seed: 5 })], { color: 0xd2dcff }), chunk = snowBurst(scene, [[GO, UP.x, 0.4, UP.z, 0.8]], { count: 40, size: 0.45, seed: 3 });
    return { LT, post, set, F, sh, dawn, ohm, gift, bell, fawn, sw, sw2, glow, gold, fl, R, tr, kick, chunk, h };
  },
  update(t, { camera, actions: A, stage, lights, scene }, S) {
    const g = T0 + t, px = stage.height, cut = pick([[0, 'a'], [SMILE, 'b'], [STAND, 'c'], [FLY, 'd'], [GO, 'e']], g), I = A.idle(g, 0.9), h = S.h, ride = cut === 'd' || cut === 'e'; T.tick(t); S.set.sky.update(g); S.set.moon.follow(camera); SWAY.uSway.value = 0.12; SWAY.uSwayT.value = g; snowLight(0.40, 0.47, 0.76); S.dawn.set(0.32, camera); S.kick.update(g); S.chunk.update(g);
    S.F.update(g, camera, { wind: [0.8, 0.4], fall: 3.2, amount: 0.45, streak: 0.1 });
    S.ohm.root.visible = S.fawn.root.visible = S.gift.root.visible = S.bell.root.visible = !ride; for (const o of [S.R.ohm, S.R.fawn, S.R.gift, S.R.bell]) o.root.visible = ride; S.tr.points.visible = ride; S.tr.update(g, px);
    let B = V(0, 0, 0);
    if (!ride) {
      const oy = h(OK.x, OK.z) - 0.12; let op, ex, ox = OK.x, oz = OK.z, ory = OK.ry;
      if (cut === 'a') { op = A.addPose({ ...kneel, head: [0.04, num([[44.4, -0.2], [45.2, -0.3]], g), 0.05], torso: [0.05, 0.04, 0] }, I); ex = g < 45.55 ? 'surprised' : 'happy'; }
      if (cut === 'b') { const l = num([[SMILE, -0.2], [46.6, 0.34], [47.5, 0.4]], g); op = A.addPose({ ...kneel, head: [0.06, l, num([[46.4, 0], [46.9, 0.12]], g)], torso: [0.06, 0.12, 0] }, I); ex = 'happy'; }
      if (cut === 'c') { const w = ramp(g, 48.62, 48.9); ox = 0.7; oz = -10.4 - 0.5 * w; ory = 0.7; op = A.addPose({ torso: [0.08 - 0.22 * w, 0, 0], head: [num([[48.6, 0.12], [49.2, -0.2]], g), 0.1, 0], shoulderL: [-0.35 - 0.75 * w, 0, 0.2 + 0.75 * w], shoulderR: [-0.35 - 0.75 * w, 0, -0.2 - 0.75 * w], elbowL: [-0.5 - 0.7 * w, 0, 0], elbowR: [-0.5 - 0.7 * w, 0, 0], hipL: [-0.12, 0, 0.05], hipR: [0.1 * w, 0, -0.05], hipsY: -0.03 }, I); ex = g < 48.6 ? 'happy' : 'surprised'; }
      S.ohm.place(g, ox, oz, ory, op, ex, { y: cut === 'c' ? h(ox, oz) - 0.1 : oy, blink: cut !== 'b' }); S.sh.set(0, ox, oz, 3.8, 0, oy + 0.3);
      // the bell in his right hand
      if (cut !== 'c') { const lift = ramp(g, 44.35, 44.9), ringing = Math.sin(g * 15) * 0.35 * (0.5 + 0.5 * Math.sin(g * 1.9)), q = S.ohm.at('torso', -1.12, 0.6 + 1.55 * lift + 0.05 * Math.sin(g * 2.2), 1.55); S.ohm.reach('R', q, { pole: [1, -0.8, -0.3] }); const hd = S.ohm.hand('R'); S.bell.root.position.copy(hd).add(V(0.12, -0.36, 0.30)); S.bell.root.rotation.set(0, OK.ry, 0); S.bell.root.scale.setScalar(0.95); S.bell.ring(ringing * (cut === 'b' ? 1.2 : 0.7), -ringing * 1.6); const pet = ramp(g, 46.5, 47.0); if (cut === 'b') { S.fawn.root.updateMatrixWorld(true); S.ohm.reach('L', V(-0.15, 0.3, -0.5).applyMatrix4(S.fawn.neck.matrixWorld).add(V(0, 0.08 * Math.sin(g * 5), 0)), { k: pet, pole: [0.9, -0.2, -0.6] }); } }
      else { S.gift.root.position.set(-0.4, h(-0.4, -7.6) - 0.12, -7.7); S.gift.root.rotation.set(0, 0.5, 0); S.gift.root.visible = true; K.wearBell(S.ohm, S.bell, { swing: 0.3 * Math.sin(g * 14) }); S.bell.root.scale.setScalar(0.8); }
      if (cut !== 'c') { S.gift.root.position.set(-1.0, h(-1, -7) - 0.14, -7.4); S.gift.root.rotation.set(0, 0.35, 0); S.gift.root.visible = cut === 'b'; }
      S.gift.brush(0); S.bell.glow(cut === 'c' ? 0.4 : 0.30 + 0.05 * Math.sin(g * 7), g); S.bell.halo.scale.setScalar(cut === 'c' ? 2 : 2.3); B = S.bell.root.position.clone().add(V(0, -0.4, 0));
      // fawn: lies next to him, nuzzles him, then stands up and leaves the ground
      const nz = cut === 'b' ? ramp(g, 46.35, 46.85) * (0.75 + 0.25 * Math.sin(g * 4.5)) : 0, st = cut === 'c' ? ramp(g, STAND - 0.1, STAND + 0.42) : 0, up = cut === 'c' ? ramp(g, 48.72, FLY + 0.15) : 0, fx = cut === 'c' ? UP.x : FW.x - 0.35 * nz, fz = cut === 'c' ? UP.z : FW.z; S.fawn.root.position.set(fx, h(fx, fz) - 0.12 + 1.55 * up + 0.12 * up * Math.sin(g * 6), fz); S.fawn.root.rotation.set(0, cut === 'c' ? 0.42 : FW.ry - 0.1 * nz, 0.06 * up * Math.sin(g * 5));
      const lie = fawnLie(g, { up: 1.06, curl: -0.08 - 0.26 * nz }), paddle = fawnGallop(g * 1.7, { amount: 0.55 }), stand = fawnStand(g, { look: [cut === 'c' ? -0.35 * (1 - up) : 0, 0.5 * (1 - up) * ramp(g, 48.4, 48.6)] }); S.fawn.pose(cut === 'c' ? fawnBlend(fawnBlend(lie, stand, st), paddle, up * 0.9) : { ...lie, ears: [0.15 + 0.3 * nz, 0.15 + 0.3 * nz], tail: 0.35 * Math.sin(g * 11) * nz }); S.fawn.lid(cut === 'b' ? (g > 46.7 && g < 47.7 ? 1 : 0) : (g % 2.9 < 0.1 ? 1 : 0), 1); S.fawn.smile(1); S.fawn.brows(0); S.fawn.frost(0); S.fawn.glow(0.3 + 0.35 * up); S.fawn.root.updateMatrixWorld(true); S.sh.set(1, fx, fz + 0.4, 4.2 - 1.6 * up, 0, h(fx, fz) + 0.24);
      S.sw.set(g, V(cut === 'c' ? UP.x : 3.4, h(3, -9) + 0.1, -9.2), cut === 'c' ? 0.55 : 0.8, px); S.sw2.set(g, V(UP.x, h(UP.x, UP.z) + 0.1 + 1.2 * up, UP.z), cut === 'c' ? ramp(g, 48.45, 48.8) : 0, px); S.glow.position.copy(B); S.glow.material.opacity = cut === 'c' ? 0 : 0.17 + 0.05 * Math.sin(g * 9); S.gold.set(cut === 'c' ? V(UP.x, 0.8 + up, UP.z + 1.2) : B.clone().add(V(0.7, 0.2, 1.1)), cut === 'c' ? 4 * ramp(g, 48.45, 48.9) : 2.6);
    } else {
      const p = V(...PF(g)), q = PF(g + 0.03), o = PF(g - 0.03), u = g - FLY, dir = cut === 'd' ? V(0.55 + 0.35 * Math.sin(u * 4), 0.30 + 0.12 * Math.sin(u * 7), 0.9) : V(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize().lerp(V(0.55, 0.3, 0.9).normalize(), 1 - ramp(g, GO, GO + 0.16)); const fr = 1 - ramp(g, FLY + 0.55, FLY + 0.8);
      const pose = ridePose(g, { wave: cut === 'e' ? 1 : 0, lean: cut === 'd' ? 0.0 + 0.2 * Math.sin(u * 8) * fr : 0.3 }); if (cut === 'd') { pose.shoulderR = [-0.6 - 0.5 * Math.sin(u * 13) * fr, 0, -0.5 - 1.2 * fr]; pose.elbowR = [-0.5 * fr - 0.5, 0, 0]; pose.head = [-0.05 + 0.3 * fr, 0.1 * Math.sin(u * 6), 0.08 * Math.sin(u * 9) * fr]; }
      S.R.set(g, p, dir, { roll: cut === 'd' ? 0.16 * Math.sin(u * 6.5) : 0.2 * (g - GO), gallop: g * 2.4, pose, expr: cut === 'd' && u < 0.62 ? 'surprised' : 'happy', blink: false, glow: 0.45 }); S.sw.set(g, V(UP.x, 0, UP.z), 0.6, px); S.sw2.set(g, V(p.x, p.y - 4.2, p.z), cut === 'd' ? 0.9 : 0, px); S.glow.position.copy(p); S.glow.material.opacity = 0.25; S.gold.set(p.clone().add(V(0, -2.5, 2.2)), 5); S.sh.set(0, 0, -999, 1); S.sh.set(1, p.x, p.z, 3.4, 0, 0.3); B = p;
    }
    const C = { a: [[44.4, { p: [4.8, 3.5, -0.8], l: [1.85, 3.2, -9], f: 34 }], [SMILE, { p: [4.5, 3.5, -1.6], l: [1.85, 3.3, -9], f: 33 }]],
      b: [[SMILE, { p: [5.4, 3.2, -0.2], l: [2.95, 3.05, -9], f: 37 }], [STAND, { p: [5.1, 3.1, -1.4], l: [2.95, 3.0, -9], f: 36 }]],
      c: [[STAND, { p: [6.0, 1.3, -1.0], l: [2.5, 2.5, -9.4], f: 41 }], [48.7, { p: [6.1, 1.0, -1.2], l: [2.5, 2.4, -9.4], f: 41 }], [FLY, { p: [6.2, 0.9, -1.2], l: [2.6, 3.4, -9.4], f: 42 }]],
      d: [[FLY, { p: [8.6, 3.6, 2.4], l: [3.6, 3.8, -9], f: 40 }], [GO, { p: [8.8, 4.4, 3.4], l: [3.4, 7.0, -9], f: 41 }]], e: [[GO, { p: [4.4, 58, -2.0], l: [2.6, 6, -8.0], f: 44 }], [51.5, { p: [4.8, 66, -1.0], l: [2.6, 10, -7.0], f: 48 }, E.lin]] }[cut];
    K.rig(camera, C, g, { shake: 0.10 * K.decay(g, GO, 5) + 0.05 * K.decay(g, FLY, 6) }); const foc = { a: [8.0, 0.8], b: [9.2, 0.6], c: [9.2, 0.45], d: [13, 0.35], e: [50, 0] }[cut]; S.post.dof(foc[0], foc[1], 9, 0.1);
    S.LT.focus(3, 0, -9, cut === 'e' ? 34 : 14); const hd = ride ? S.R.ohm.at('head', 0, 0.6, 0) : S.ohm.at('head', 0, 0.6, 0); S.fl.set(hd.add({ a: V(1.8, 1.4, 4.4), b: V(2.4, 1.4, 4.6), c: V(3, 0.6, 5), d: V(2.6, 1.0, 5), e: V(0.5, 7, 1) }[cut]), { a: 7, b: 8, c: 9, d: 10, e: 14 }[cut]);
    S.post.u.tint.value.set(1.03, 0.99, 0.99); S.post.flash(g > 51.3 ? 0.9 * ramp(g, 51.3, 51.5) : g > GO ? 0.3 * K.decay(g, GO, 10) : 0, [0.9, 0.94, 1]); S.post.u.zoom.value.set(0.5, 0.5, cut === 'e' ? 0.06 : 0);
  },
};
