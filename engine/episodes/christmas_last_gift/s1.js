// Scene 1 (0 - 4.2 s): the sleigh falls out of the moonlit sky and stops right in front of Ohm.
import * as K from './kit.js';
import { SCENES, hit } from './vo_cues.js';
import { createSquare, furrow, SLEIGH, SANTA, OHM } from './square.js';
import { snowBurst, powder, burstPuffs } from '../../lib/snow.js';
import { goldTrail, halo } from '../../lib/christmas.js';
import { sparkBurst } from '../countdown_time_stop/fx.js';
const { THREE, T, V, PI, E, num, ramp, clamp01 } = K;
const T0 = SCENES.s1, HIT = hit('h1') + 0.05, STOP = 2.42, POP = 2.95;
// flight path of the sleigh: out of the moon, corkscrewing, down onto the road, then sliding
const A0 = [-29, 62, -86], A1 = [-1.6, 0.2, -38];
export function sleighAt(t) {
  if (t < HIT) { const k = t / HIT, e = k < 0 ? 0.3 * k : 0.3 * k + 0.7 * Math.pow(k, 1.7), w = Math.min(1, 1 - k) * 2.2; return { p: [A0[0] + (A1[0] - A0[0]) * e + Math.sin(k * 9) * w, A0[1] + (A1[1] - A0[1]) * e + Math.cos(k * 8) * w * 0.6, A0[2] + (A1[2] - A0[2]) * e], r: [0.62 - 0.25 * k + Math.sin(k * 7) * 0.22, 0.22 + Math.sin(k * 6) * 0.35, Math.sin(k * 10) * 0.75 * (1 - k * 0.6)] }; }
  const k = clamp01((t - HIT) / (STOP - HIT)), e = 1 - Math.pow(1 - k, 2.1), z = A1[2] + (SLEIGH.z - A1[2]) * e, x = num([[A1[2], A1[0]], [-28, 0.4], [SLEIGH.z, SLEIGH.x]], z, E.lin), b = Math.exp(-(t - HIT) * 5) * Math.abs(Math.sin((t - HIT) * 13)) * 1.6;
  return { p: [x, b - 0.35, z], r: [0.05 + Math.exp(-(t - HIT) * 4) * 0.25 * Math.cos((t - HIT) * 15), 0.2 + (SLEIGH.ry - 0.2) * K.smooth(k), Math.sin((t - HIT) * 11) * 0.22 * (1 - k)] };
}
export default {
  duration: 4.2, mood: 'mystery', bloom: 0.4,
  setup(ctx) {
    const W = createSquare(ctx), { scene } = ctx, slide = []; for (let t = HIT; t < STOP; t += 0.045) { const s = sleighAt(t + 0.02); slide.push([t, s.p[0], s.p[2]]); }
    const chunks = snowBurst(scene, [[HIT, A1[0], 0, A1[2], 1.5, 0, 14], ...slide.filter((_, i) => i % 2 === 0).map(([t, x, z], i) => [t, x + (i % 2 ? 1.6 : -1.6), 0.1, z + 3.4, 0.85 - (t - HIT) * 0.35, i % 2 ? 6 : -6, 9]), [STOP - 0.12, SLEIGH.x - 2.4, 0.2, SLEIGH.z + 5, 0.75, -6, 7]], { count: 26, size: 0.62, seed: 4 });
    const pow = powder(scene, [...burstPuffs(HIT, [A1[0], 0.6, A1[2]], { n: 26, r: 5, speed: 17, life: 1.9, a: 0.62, seed: 3 }), ...slide.flatMap(([t, x, z], i) => burstPuffs(t, [x, 0.5, z + 2.5], { n: 5, r: 2.5 - (t - HIT), speed: 9, life: 0.95 - 0.35 * (t - HIT), a: 0.42, seed: 10 + i, up: 0.9 })), ...burstPuffs(STOP - 0.18, [SLEIGH.x - 3.5, 0.6, SLEIGH.z + 6], { n: 20, r: 3.0, speed: 12, life: 0.72, a: 0.5, seed: 60 }), ...burstPuffs(POP, [SANTA.x, 1.4, SANTA.z], { n: 9, r: 1.2, speed: 7, life: 0.6, a: 0.4, seed: 77, up: 1 })], { color: 0xc9d5fa });
    const puff = snowBurst(scene, [[POP, SANTA.x, 1.2, SANTA.z, 0.8], [POP + 0.42, SANTA.x, 3.6, SANTA.z, 0.35]], { count: 34, size: 0.42, seed: 9 });
    const trail = goldTrail(scene, (t) => sleighAt(t).p, { t0: -0.25, t1: HIT + 0.6, rate: 330, life: 1.5, spread: 1.9, size: 0.8, intensity: 1.7, fall: 2.5 }), smoke = powder(scene, Array.from({ length: 30 }, (_, i) => { const t = 0.55 + i / 30 * (HIT - 0.55), s = sleighAt(t); return { t, p: s.p, v: [Math.sin(i * 2.4) * 2, 1.5, Math.cos(i * 1.7) * 2], r0: 1.6, r1: 6.5, life: 1.5, a: 0.34, c: 0x7f88c4 }; }));
    const glow = halo(scene, { color: 0xffa848, size: 34, intensity: 0.9 }), spark = sparkBurst(scene, { count: 150, color: 0xffb040, size: 1.6, speed: 34, life: 1.0, gravity: 16, seed: 8 }), santa2 = K.createSanta(); scene.add(santa2.root);
    return { ...W, chunks, pow, puff, trail, smoke, glow, spark, rider: santa2, slide };
  },
  update(t, { camera, actions: A, stage }, S) {
    const g = T0 + t, px = stage.height, s = sleighAt(g), one = g < 2.58; T.tick(t); S.update(g, camera, {});
    S.sleigh.root.position.set(...s.p); S.sleigh.root.rotation.set(s.r[0], s.r[1], s.r[2], 'YXZ'); S.sleigh.broken(ramp(g, HIT, HIT + 0.2)); S.set.ground.deform((x, z) => g < HIT ? 0 : furrow(x, z, { from: A1[2] - 1, to: s.p[2] + 1 }));
    S.piles.nose.visible = S.piles.side.visible = g > STOP - 0.2; S.piles.nose.scale.setScalar(Math.max(0.01, ramp(g, STOP - 0.2, STOP))); S.piles.hole.scale.set(1, g > POP - 0.02 ? 1 : 0.75, 1); S.piles.hole.visible = g > STOP - 0.1; S.sack.visible = false;
    S.chunks.update(g); S.pow.update(g); S.puff.update(g); S.trail.update(g, px, 0.10 + 0.90 * ramp(g, 0.35, 0.95)); { const m = 0.70 + 0.28 * ramp(g, 0.45, 1.1); S.set.moon.disc.material.color.setRGB(m, 0.94 * m, 0.80 * m); S.set.moon.halos[0].material.uniforms.k.value = 0.5 + 0.5 * ramp(g, 0.4, 1.1); } S.smoke.update(g); S.glow.position.set(s.p[0], s.p[1] + 2, s.p[2]); S.glow.material.opacity = g < HIT ? 0.85 * ramp(g, 0.5, HIT) : 0.9 * Math.exp(-(g - HIT) * 5); S.spark.set(g - HIT, V(A1[0], 0.8, A1[2] + 2), px);
    // Santa hanging on while it falls (small figure in the seat), then he pops out of the snow
    const R = S.rider; R.root.visible = g < HIT + 0.25; if (R.root.visible) { S.sleigh.body.updateWorldMatrix(true, false); R.root.position.set(0, 1.0, -1.7).applyMatrix4(S.sleigh.body.matrixWorld); S.sleigh.body.getWorldQuaternion(R.root.quaternion); const w = Math.sin(g * 26) * 0.35; R.setPose({ shoulderL: [-0.4, 0, 2.3 + w], shoulderR: [-0.4, 0, -2.3 + w], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], hipL: [-1.4, 0, 0.2], hipR: [-1.4, 0, -0.2], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0], hipsY: -0.6 }); R.setExpression('wow'); R.hat(-0.5, 0.5 + w); }
    // Ohm: looks up, jumps back, then stares at Santa
    const back = ramp(g, 1.72, 2.12), hop = K.HOP(g, 1.72, 1.1, 0.42), lookUp = { ...A.POSES.lookUp, head: [-0.42 + 0.42 * ramp(g, 0.9, 1.6), 0.1, 0], shoulderL: [0.05, 0, 0.14], shoulderR: [0.05, 0, -0.14] }, scared = { torso: [-0.22, 0, 0], head: [-0.02, 0, 0], shoulderL: [-1.15, 0, 0.85], shoulderR: [-1.15, 0, -0.85], elbowL: [-1.0, 0, 0], elbowR: [-1.0, 0, 0], hipL: [-0.55, 0, 0.1], hipR: [0.35, 0, -0.1], kneeL: [0.5, 0, 0], kneeR: [0.3, 0, 0], hipsY: -0.12 }, look = { torso: [0.24, 0, 0], head: [0.16, 0, 0.05 * Math.sin(g * 5)], shoulderL: [-0.5, 0, 0.55], shoulderR: [-0.5, 0, -0.55], elbowL: [-1.3, 0, 0], elbowR: [-1.3, 0, 0], hipsY: -0.06 };
    const pose = K.poses([[1.6, lookUp], [1.86, scared, E.out], [3.02, scared], [3.3, look]], g); const ox = one ? OHM.x : -1.75, oz = OHM.z + 1.4 * back; S.ohm.place(g, ox, oz, K.face(ox, oz, ...(one ? [-0.5, -30] : [SANTA.x, SANTA.z])), A.addPose(pose, A.idle(g, 0.8)), g < 0.9 ? 'neutral' : 'surprised', { y: hop, blink: g < 1 });
    // Santa pops up to the waist, hat askew, dizzy
    const up = num([[POP - 0.05, -5.6], [POP + 0.16, -1.05, E.out], [POP + 0.34, -1.75]], g), sw = Math.sin((g - POP) * 7) * 0.12 * Math.exp(-(g - POP) * 1.2); S.santa.root.visible = g > POP - 0.06; S.santa.place(g, SANTA.x, SANTA.z, PI + 0.12, { torso: [0.05, 0, sw], head: [Math.sin((g - POP) * 9) * 0.1, sw * 1.5, sw * 1.6], shoulderL: [-0.7, 0, num([[POP, 2.4], [POP + 0.4, 0.75]], g)], shoulderR: [-0.7, 0, -num([[POP, 2.4], [POP + 0.45, 0.7]], g)], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0] }, g < 3.75 ? 'dizzy' : 'pain', { y: up }); S.santa.hat(0.5 + 0.2 * Math.sin((g - POP) * 9) * Math.exp(-(g - POP) * 2), -0.75);
    if (g < POP) S.sh.set(1, 0, -999, 1);
    // camera: one take from the sky down to the ground, then a reverse angle on both faces
    const kick = 0.42 * K.decay(g, HIT, 3.6) + (g > HIT && g < STOP + 0.2 ? 0.1 : 0) + 0.16 * K.decay(g, POP, 8);
    if (one) { K.rig(camera, [[0, { p: [1.5, 2.6, 15.6], l: [-8.4, 24, -40], f: 50 }], [0.7, { p: [1.4, 2.6, 15.3], l: [-6.2, 19, -40], f: 50 }, E.lin], [HIT, { p: [1.2, 2.8, 14.9], l: [-1.6, 6, -30], f: 51 }, E.in2], [2.6, { p: [0.6, 3.1, 14.6], l: [-0.5, 3.4, -9], f: 51 }]], g, { shake: kick, life: 0.8 }); S.LT.focus(0, 0, -12, 34); S.post.dof(24, 0); }
    else { K.rig(camera, [[2.58, { p: [0.1, 2.9, -15.6], l: [-0.32, 3.35, -2], f: 45.5 }], [4.2, { p: [-0.1, 3.0, -14.2], l: [-0.34, 3.35, -2], f: 44.5 }, E.out]], g, { shake: kick * 0.6 }); S.LT.focus(-1, 0, -2, 16); S.post.dof(10.5, 0.4, 8, 0.2); }
    S.post.u.zoom.value.set(0.5, 0.5, g > 0.9 && g < HIT ? 0.05 * ramp(g, 0.9, HIT) : 0); S.post.flash(g < 2.58 ? 0.5 * K.decay(g, HIT, 14) : 0.55 * K.decay(g, 2.58, 9), [0.86, 0.91, 1]); S.post.u.fade.value = 1;
  },
};
