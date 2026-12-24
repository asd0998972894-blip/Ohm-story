// New Year wishes (97.2 - 105.2 s), put in between shots c and d of scene 7: the greeting with palms together and a flex ("healthy and strong"),
// a river of gold coins ("money that never stops"), and a jump with friends that hangs in warm light ("may the good times stop and stay with us").
import * as THREE from 'three';
import { createWorld, rig, num, pick, ramp, STOP, V, E, dist } from './world.js';
import { ohmActor, sparkBurst, HOP, wob } from './fx.js';
import { goldCoins } from '../../lib/coins.js';
import { timeRing } from '../../lib/clock_interior.js';
const T0 = 97.2, TWELVE = 92.86, GO = 93.12, PI = Math.PI, HOME = [0, 2.6];
const CUT_B = 99.24, CUT_C = 101.58, HOLD = 103.36, FREE = 104.80;           // HOLD = the word "stop" and the beat of the music; FREE = time runs on
const WAI = { shoulderL: [-0.926, -0.75, -0.516], elbowL: [-1.433, 0, 0], shoulderR: [-0.926, 0.75, 0.516], elbowR: [-1.433, 0, 0] };
const FLEX = { shoulderL: [-0.12, 0, 1.42], elbowL: [0, 0, 1.92], shoulderR: [-0.12, 0, -1.42], elbowR: [0, 0, -1.92] };
// everything except the camera runs on this clock: normal, almost standing still from HOLD to FREE, normal again
const SLOW = 0.03, D1 = 0.12, D2 = 0.22, warp = (g) => { let u = g - HOLD; if (u <= 0) return g; const R = FREE - HOLD, a = (x) => x - (1 - SLOW) * x * x / (2 * D1), I1 = a(D1); if (u < D1) return HOLD + a(u); const IR = I1 + SLOW * (R - D1); if (u < R) return HOLD + I1 + SLOW * (u - D1); u -= R; const b = (x) => SLOW * x + (1 - SLOW) * x * x / (2 * D2); return HOLD + IR + (u < D2 ? b(u) : b(D2) + u - D2); };
// friends who jump with Ohm in the last shot: [person, x, z, start of the jump, height, length]
const FRIENDS = [[6, -3.9, -1.2, 102.97, 2.3, 0.86], [7, 4.1, -1.7, 102.91, 2.7, 0.94], [4, -7.2, -7.0, 102.93, 2.2, 0.88], [9, 7.6, -7.8, 102.98, 2.4, 0.84]];
const JUMP = { shoulderL: [-0.2, 0, 2.55], shoulderR: [-0.2, 0, -2.55], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0] };
const legs = (air, sq) => ({ hipL: [-0.7 * air - 0.35 * sq, 0, 0.1 + 0.12 * air], kneeL: [1.2 * air + 0.7 * sq, 0, 0], hipR: [-0.1 * air - 0.35 * sq, 0, -0.1 - 0.12 * air], kneeR: [0.75 * air + 0.7 * sq, 0, 0], footL: [0.3 * air - 0.35 * sq, 0, 0], footR: [0.4 * air - 0.35 * sq, 0, 0], hipsY: -0.26 * sq });
// the wrists for that greeting: both hands open flat and stand upright, palm to palm in front of the chest (k = 0 puts them back as they were)
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), P0 = V(0, 0, 0), S0 = V(1, 1, 1), HAND = V(0, -0.9, 0), ONE = V(1, 1, 1);
function palms(O, k) {
  O.ohm.root.updateMatrixWorld(true); const flat = V(0.62, 1.32, 0.96);
  for (const s of [1, -1]) { const e = O.joints[s > 0 ? 'elbowL' : 'elbowR'], h = e.children.find((c) => c.isGroup && Math.abs(c.userData.wrist ?? c.position.y + 0.9) < 1e-3); h.userData.wrist = 0;
    M1.compose(V(s * 0.245, 1.56, 1.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI + 0.2, 0, 0)), flat); M2.copy(e.matrixWorld).invert().multiply(O.joints.torso.matrixWorld).multiply(M1).decompose(P0, Q0, S0);
    h.position.lerpVectors(HAND, P0, k); h.quaternion.identity().slerp(Q0, k); h.scale.lerpVectors(ONE, flat, k); }
}
const near = (g, t, w = 0.08) => Math.exp(-Math.pow((g - t) / w, 2));

export default { duration: 8.0, mood: 'mystery', setup(ctx) {
  const { scene } = ctx, W = createWorld(ctx, { crowd: 'countdown' }), O = ohmActor(ctx, W); if (W.kid) W.kid.biteYaw = -0.2;
  const coins = goldCoins(scene, { river: { path: [[34, 74, -70], [25, 52, -48], [15.5, 31, -28], [9.5, 16, -12], [5.8, 7.6, -1.5], [4.6, 4.2, 3.0], [2.4, 2.0, 5.6], [-1.0, 1.3, 6.0], [-3.9, 1.9, 4.6], [-4.8, 3.2, 1.4], [-2.6, 4.6, -1.6], [1.2, 5.9, -1.8], [4.4, 7.6, 0.2], [3.4, 9.8, 2.2], [-1.2, 11.8, 0.6], [-5.5, 15, -4]], start: 97.3, speed: 36, flow: 78, count: 370, wide: [2.3, 0.7] }, rain: { count: 520, from: 98.75, to: 105.4, ease: 0.8, area: [-17, 17, -30, 5.5], height: 34 }, keepOut: [[0, 2.6, 2.3], ...W.list.map((p) => [p.x, p.z, 1.5]), ...FRIENDS.map(([, x, z]) => [x, z, 1.9])] });
  const gold = new THREE.PointLight(0xffb545, 0, 34, 1.6); scene.add(gold); const ring = timeRing(scene, { radius: 6.2, color: 0xffb63c, intensity: 0.8 }), glint = sparkBurst(scene, { count: 34, color: 0xffd070, speed: 7, life: 0.75, size: 0.3, gravity: 0, seed: 9 }), burst = sparkBurst(scene, { count: 70, color: 0xffc050, speed: 15, life: 1.2, size: 0.34, gravity: 5, seed: 6, up: 0.4, intensity: 1.7 });
  const lines = { a: [[1.6, 10.6, 0, 2.6]], b: [[-3.4, 15.4, 0, 2.6], [-3.4, 15.4, 0, -14]], c: [[9, 11.8, 0, 2.6], [6.4, 13.4, 0, 2.6], [2.6, 14.9, 0, 2.6], [9, 11.8, -3.9, -1.2], [9, 11.8, 4.1, -1.7], [2.6, 14.9, -3.9, -1.2], [2.6, 14.9, 4.1, -1.7]] }, B = Object.fromEntries(Object.entries(lines).map(([k, l]) => [k, W.blockers(9, 17.5, l, 2.4)]));
  return { W, O, coins, gold, ring, glint, burst, B }; },
update(t, { camera, actions: A, stage }, { W, O, coins, gold, ring, glint, burst, B }) {
  const g = T0 + t, w = warp(g), P = W.post, cut = pick([[0, 'a'], [CUT_B, 'b'], [CUT_C, 'c']], g), lt = STOP + w - GO, held = ramp(g, HOLD - 0.02, HOLD + 0.14) * (1 - ramp(g, FREE, FREE + 0.25)), H = stage.height;
  W.focus(0, cut === 'a' ? -2 : -6, cut === 'a' ? 26 : 34); const c = cut === 'c'; W.hide(c ? FRIENDS.map(([, x, z]) => [x, z, 3.9]) : [], B[cut]); const s = w - TWELVE;
  // in the last shot a new volley of fireworks opens just before time holds still
  W.update(w, { lt, air: c ? 5.36 - (HOLD - w) * 1.0 : lt, scoop: 'bitten', clock: [0, 0, s % 60] }); W.confetti.mesh.visible = true; W.confetti.update(c ? 6.4 + (w - CUT_C) : lt); coins.update(w, { river: !c, rain: true });
  // ---- Ohm ----
  const idl = A.idle(w, 1), base = { shoulderL: [-0.05, 0, 0.14], shoulderR: [-0.05, 0, -0.14], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0] }; let pose, y = 0, ry = 0, ex = 'happy', shut = false;
  if (cut === 'a') {                                                       // palms together and a bow, then "strong!"
    const wai = num([[97.1, 0.35], [97.46, 1], [98.16, 1], [98.42, 0]], g), bow = ramp(g, 97.5, 97.74) * (1 - ramp(g, 98.0, 98.26)), fx = num([[98.2, 0], [98.5, 1, E.back]], g), pump = Math.max(0, wob(g - 98.52, 2.1)) * ramp(g, 98.5, 98.6);
    pose = A.blendPose(A.blendPose(base, WAI, wai), FLEX, fx); pose = A.addPose(pose, { torso: [0.2 * bow - 0.07 * fx, 0, 0.035 * fx], head: [0.21 * bow - 0.05 * fx, 0, 0.09 * fx], elbowL: [0, 0, 0.18 * pump], elbowR: [0, 0, -0.18 * pump], hipsY: -0.1 * near(g, 98.34, 0.07) + 0.05 * pump, hipL: [0, 0, 0.1 * fx], hipR: [0, 0, -0.1 * fx] }); shut = bow > 0.55; ry = 0.1; }
  if (cut === 'b') {                                                       // he sees the coins coming, then jumps in the middle of them
    const see = 1 - ramp(g, 100.3, 100.6), J = [[100.68, 1.5, 0.62], [101.32, 1.7, 0.66]]; y = J.reduce((k, [a, h, d]) => k + HOP(g, a, h, d), 0); const air = Math.min(1, y / 1.1), up = ramp(g, 100.42, 100.7), sq = Math.max(near(g, 100.62), near(g, 101.32));
    pose = A.blendPose({ shoulderL: [-0.55, 0, 0.75], elbowL: [-1.1, 0, 0], shoulderR: [-0.55, 0, -0.75], elbowR: [-1.1, 0, 0], torso: [-0.12, 0, 0], head: [-0.42, -0.5 * see, 0] }, A.addPose({ ...JUMP, shoulderL: [-0.2, 0, 2.5 + 0.16 * wob(g, 2.6)], shoulderR: [-0.2, 0, -2.5 + 0.16 * wob(g, 2.6)] }, legs(air, sq)), up); ex = pick([[99, 'surprised'], [100.3, 'happy']], g); ry = -0.12; }
  const hop = (a, h, d) => { const y = HOP(w, 102.0 + (a - 102.95) * 1.6, h * 0.42, 0.62) + HOP(w, a, h, d); return [y, Math.min(1, y / (h * 0.55)), Math.max(near(w, 102.0 + (a - 102.95) * 1.6, 0.07), near(w, a - 0.02, 0.09), 0.8 * near(w, a + d, 0.07))]; };
  if (c) { const [yy, air, sq] = hop(102.95, 3.1, 0.9), up = ramp(w, 101.72, 102.0); y = yy; pose = A.blendPose({ ...base, shoulderL: [-0.9, 0, 0.7], elbowL: [-1.6, 0, 0], shoulderR: [-0.9, 0, -0.7], elbowR: [-1.6, 0, 0] }, A.addPose({ ...JUMP, shoulderL: [-0.2, 0, 2.5 + 0.15 * wob(w, 2.4) - 0.7 * sq], shoulderR: [-0.2, 0, -2.5 + 0.15 * wob(w, 2.4) + 0.7 * sq] }, legs(air, sq)), up);
    FRIENDS.forEach(([i, x, z, a, h, d], k) => { const F = W.people[i], [fy, fa, fs] = hop(a, h, d), sw = 0.16 * wob(w, 2.2 + 0.3 * k, k); F.root.visible = true; F.root.position.set(x, fy, z); F.root.rotation.y = -x * 0.045; F.setPose(A.addPose(A.addPose({ ...JUMP, shoulderL: [-0.25, 0, 2.5 + sw - 0.6 * fs], shoulderR: [-0.25, 0, -2.5 + sw + 0.6 * fs] }, legs(fa, fs)), A.idle(w + k, 1))); F.setExpression('cheer'); W.cs.set(i, x, z, 3.2, fy); }); }
  O.place(w, HOME[0], HOME[1], ry, A.addPose(pose, idl), ex, { y }); if (shut) O.ohm.setExpression('happy', true); palms(O, cut === 'a' ? num([[97.1, 0.3], [97.44, 1], [98.14, 1], [98.34, 0]], g) : 0); O.watch.set(-w * 1.0, 0.8);
  // ---- light and small effects ----
  const inB = cut === 'b' ? ramp(g, 99.6, 100.5) : 0; if (cut === 'a') gold.position.set(1.0, 3.6, 9.5); else gold.position.set(2.5, 8, 5.5); gold.intensity = cut === 'a' ? 9 * (1 - ramp(g, 98.2, 98.5)) : 12 * inB + 10 * held; glint.set(g - 98.52, V(cut === 'a' ? 2.75 : -99, 5.2, 3.3), H); burst.set(g - 100.72, V(0, 5, 2.6), H);
  ring.update(w, { on: c ? num([[HOLD - 0.04, 0], [HOLD + 0.2, 1, E.back], [FREE, 1], [FREE + 0.22, 0]], g) : 0, spin: 0.35 });
  // ---- camera and finish ----
  P.flash(0); P.u.zoom.value.z = 0; P.u.chroma.value = 0; P.u.shock.value.set(0, 0, 0, 0); P.u.exposure.value = 1.2 + 0.07 * held; P.u.tint.value.set(0.99 + 0.09 * held, 0.97 + 0.03 * held, 1.05 - 0.19 * held);
  if (cut === 'a') { rig(camera, [[97.2, { p: [1.5, 3.3, 12.0], l: [0, 4.7, 2.6], f: 46 }], [98.26, { p: [1.1, 3.4, 11.0], l: [0, 4.65, 2.6], f: 45 }, E.out], [98.54, { p: [0.7, 2.3, 17.6], l: [0, 5.3, 2.6], f: 47 }], [CUT_B, { p: [0.5, 2.3, 16.6], l: [0, 5.2, 2.6], f: 47 }, E.lin]], g, { shake: 0.10 * Math.exp(-Math.max(0, g - 98.5) * 8) * (g > 98.45 ? 1 : 0) }); P.dof(dist(camera, [0, 4.5, 3]), 0.5); }
  if (cut === 'b') { rig(camera, [[CUT_B, { p: [-3.4, 1.7, 15.6], l: [1.2, 10.4, -8], f: 62 }], [100.6, { p: [-2.6, 1.7, 15.0], l: [0.6, 8.8, -6], f: 61 }], [CUT_C, { p: [-1.4, 1.8, 14.2], l: [0, 8.2, -5], f: 62 }]], g, { shake: 0.05 * ramp(g, 100.6, 100.8) }); P.dof(dist(camera, [0, 4, 2.6]), 0.25); P.flash(0.10 * Math.exp(-Math.max(0, g - 100.72) * 8) * (g > 100.72 ? 1 : 0), [1, 0.86, 0.5]); }
  if (c) {                                                                 // low, from the side; while time holds still the camera swings round him, the clock ring stays behind him like a halo
    const az = num([[CUT_C, 0.78], [HOLD - 0.1, 0.66], [FREE + 0.1, 0.22], [105.2, 0.20]], g), R = num([[CUT_C, 12.9], [HOLD, 12.2], [FREE, 12.0], [105.2, 12.5]], g), at = { p: [Math.sin(az) * R, 0.8, HOME[1] + Math.cos(az) * R], f: 73 };
    rig(camera, [[CUT_C, { ...at, l: [0.4, 7.0, 0] }], [HOLD, { ...at, l: [0.2, 7.7, 0] }], [105.2, { ...at, l: [0, 7.7, 0] }]], g); P.dof(dist(camera, [0, 5, 2.6]), 0.2); if (g > HOLD) P.flash(0.16 * Math.exp(-(g - HOLD) * 9), [1, 0.86, 0.52]);
    const mid = V(0, 6.1, HOME[1]), away = mid.clone().sub(camera.position).normalize(); ring.group.position.copy(mid).addScaledVector(away, 7); ring.group.lookAt(camera.position); gold.position.copy(mid).addScaledVector(away, -6.5); gold.position.y += 1.5;
  }
} };
