// Scene 1 (hook) and scene 2 (the legend of the sword)
import { A, V, W, P, lerp, clamp01, ease, bump, POSE, hillY, SWORD, THREE } from './kit.js';

export const ROAD = V(Math.cos(Math.PI * 0.375), 0, Math.sin(Math.PI * 0.375));   // a street that leads into the square
export const road = (d, side = 0) => [ROAD.x * d + ROAD.z * side, ROAD.z * d - ROAD.x * side];

export const S1 = [
  // the sword nobody could pull out
  ['1a', 0, 2.2, (k) => {
    const { w, fx, T } = k; k.light('day'); w.shadow(0, 0, 14); w.sword.inHill(0);
    fx.ray(1.0, 12.0, -3, 17, 0.42 + 0.08 * Math.sin(T * 5), T * 0.25, 0xffe9a8); fx.ray(1.0, 12.0, -3.2, 12, 0.3, -T * 0.35, 0xbfe8ff, 1); fx.motes(0.8, 9.6, 0, { n: 46, area: 8, h: 6 });
    fx.star(0.35, 1.45, 13.2, 0.3, { size: 3.2, life: 0.6 }); fx.star(1.25, 0.75, 11.0, 0.3, { size: 2.6, life: 0.5 });
    k.cam([[0, [-2.4, 10.2, 8.6], [0.75, 11.75, 0], 40], [2.2, [2.6, 10.6, 7.2], [0.9, 11.9, 0], 37]], { e: ease.linear }); k.dof(V(0.8, 11.8, 0), 0.0014);
  }],
  ['1b', 2.2, 3.55, (k) => {
    const { c, w, fx, t } = k; k.light('day'); w.shadow(0, 0, 14); const h = 0.5 + 0.5 * Math.sin(t * 9), wob = Math.sin(t * 38) * 0.012; w.sword.inHill(0, wob);
    k.puller(c.strong, h, { x: 1.35, z: -1.5, wob }); k.puller(c.knight, 1 - h, { x: -1.55, z: 0.2, ry: 1.35, wob, expr: 'strain' });
    c.put(c.by.farmer, -3.6, -6.0, { hill: true, ry: 0.5, pose: 'shocked', expr: 'surprised', t: k.T }); c.put(c.by.merchant, 4.6, -5.6, { hill: true, ry: -0.6, pose: 'thinking', expr: 'sad', t: k.T });
    fx.dust(2.2 + Math.floor(t / 0.35) * 0.35, 1.2, 9.5, -0.6, { n: 8, r: 2.4, life: 0.5, size: 1.2 });
    k.cam([[0, [3.2, 11.2, 16], [0.3, 12.5, 0], 40], [1.35, [2.0, 11.6, 12.6], [0.2, 12.7, 0], 38]], { shake: 0.07, e: ease.out }); k.dof(V(0.5, 12, 0), 0.0008);
  }],
  // Ohm pulls: out it comes
  ['1c', 3.55, 5.92, (k) => { const { c, w, fx, T } = k; const tp = W('s01b', 4); k.light('day'); w.shadow(0, 0, 14); pullOut(k, T, tp); c.put(c.by.noble, -2.9, -6.2, { hill: true, ry: 0.35, pose: T > tp ? 'shocked' : 'armsCrossed', expr: T > tp ? 'surprised' : 'smug', t: T }); c.put(c.by.lady, 4.6, -6.6, { hill: true, ry: -0.5, pose: T > tp ? 'shocked' : 'relaxed', expr: T > tp ? 'surprised' : 'smug', t: T });
    fx.set('flash', 0.9 * clamp01(1 - (T - tp) / 0.22) * (T >= tp ? 1 : 0));
    k.cam([[0, [3.4, 11.4, 15.5], [0.6, 12.8, 0], 38], [tp - 3.55, [2.4, 11.6, 13.4], [0.5, 12.9, 0], 38], [tp - 3.55 + 0.6, [1.4, 11.0, 17.6], [0.1, 14.9, 0], 41, ease.out], [2.4, [0.6, 10.8, 16.8], [0.1, 15.0, 0], 41]], { shake: 0.25 * bump(T, tp, 0.5) }); k.dof(V(0.5, 12.5, 0), 0.0009); }],
  // the whole town runs for its life (we do not see why yet)
  ['1d', 5.92, 8.62, (k) => {
    const { c, w, fx, t, T } = k; const g = P(t, 0.0, 1.1); k.light('day', 'storm', g * 0.8); w.shadow(ROAD.x * 34, ROAD.z * 34, 36); w.sign.visible = false; k.face = 0.9;
    c.all.forEach((v, i) => { const lane = (i % 4) * 3.5 - 5.2 + Math.sin(i * 4.1) * 0.7, row = Math.floor(i / 4), sp = 11.2 - row * 0.3 + (i * 7 % 3) * 0.2, d = 33 - row * 6.0 - (i % 4 % 2) * 3 + sp * t, yaw = Math.sin(i * 2.3) * 0.14; const [x, z] = road(d, lane + yaw * 6 * t), [x1, z1] = road(d + 5, lane + yaw * (6 * t + 2)); if (d < 19) { v.root.visible = false; return; }
      const cyc = t * sp / (8.2 * v.root.scale.y) + i * 0.3, run = A.walk(cyc, { speed: 1, run: true }), arms = i % 3 ? { shoulderL: [-2.75 + Math.sin(T * 13 + i) * 0.3, 0, 0.5], shoulderR: [-2.75 + Math.cos(T * 12 + i) * 0.3, 0, -0.5], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0] } : {};
      c.put(v, x, z, { ry: Math.atan2(x1 - x, z1 - z), pose: { ...run, ...arms }, expr: i % 4 === 1 ? 'surprised' : 'scared', t: T, idle: 0 });
      for (let q = 0; q < 2; q++) { const t0 = Math.floor(t / 0.3 - q) * 0.3, dd = 33 - row * 6.0 - (i % 4 % 2) * 3 + sp * t0; if (dd > 19) fx.dust(5.92 + t0 + 0.01, ...((p) => [p[0], 0.2, p[1]])(road(dd - 1, lane)), { n: 3, r: 1.5, life: 0.6, size: 1.7, a: 0.35, seed: i }); } });
    c.staff(-0.25); // Ohm alone on top, staring up at the thing that throws the shadow
    c.put(c.ohm, 0.4, 1.2, { hill: true, ry: 0.39, pose: A.blendPose(A.POSES.lookUp, A.POSES.shocked, P(t, 0.2, 0.7)), expr: 'scared', t: T }); w.sword.inHand(c.handR(c.ohm), 0.5);
    fx.shadowOver(ROAD.x * lerp(-26, 26, g), ROAD.z * lerp(-26, 26, g), lerp(1.4, 2.5, g), 0.55 * g, Math.PI - 0.39);
    const d = 45.5 + t * 10.4, [x, z] = road(d, 0.6); k.cam([[0, [x, 5.6, z], [0, 7.4, 0], 50], [2.7, [x, 5.2, z], [0, 6.6, 0], 46]], { shake: 0.14 + 0.08 * g, e: ease.linear });
  }],
  // rewind: the hook runs backwards like a tape
  ['1e', 8.62, 9.42, null],
];

// Ohm (or anybody) pulls the sword out at time tp: hands stay on the grip, then the right arm swings it up over the head.
export function pullOut(k, T, tp, { soft = false, x = 0.95, z = -1.5, face = ['serious', 'surprised'] } = {}) {
  const { c, w, fx } = k, o = c.ohm, u = T - tp;
  if (u < 0) {
    const h = soft ? 0.25 : 0.2 + 0.1 * Math.sin(T * 3), s = soft ? soft : 0; w.sword.inHill(s); k.puller(o, h, { x, z, s, expr: face[0], lean: soft ? 0.12 : 0 });
    return;
  }
  const s = 2.35 * P(u, 0, 0.12, ease.out), up = P(u, 0.1, 0.62, ease.back), root = V(x, hillY(x, z), z);
  o.root.visible = true; const stand = A.blendPose(POSE.STRETCH, { ...A.POSES.relaxed, head: [-0.32, -0.1, 0], torso: [-0.05, 0, 0] }, P(u, 0.05, 0.6)); c.put(o, x, z, { hill: true, pose: stand, expr: u < 0.9 ? face[1] : u < 1.4 ? 'surprised' : 'happy', t: T, idle: 0.6 });
  const g0 = k.grip(s, 0.1), g1 = V(root.x - 1.75, root.y + 6.35, root.z + 0.5), g = g0.lerp(g1, up); const q0 = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), SWORD.axis.clone().negate()), q1 = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-0.12, 1, 0.1).normalize());
  w.sword.at(g, q0.slerp(q1, clamp01(up))); c.reach(o, 'R', g); if (u < 0.12) c.reach(o, 'L', k.grip(s, -0.2));
  fx.spark(tp, 0.2, 9.8, 0.2, { n: 34, r: 6, up: 4, life: 0.8, size: 0.7 }); fx.dust(tp, 0.1, 9.5, 0.2, { n: 12, r: 3.4, life: 0.8 }); fx.star(tp + 0.55, g1.x - 0.4, g1.y + 4.6, g1.z + 0.6, { size: 4, life: 0.7 }); fx.star(tp, 0.4, 10.2, 0.5, { size: 4.6, life: 0.26 });
  fx.ray(g.x, g.y + 2.4, g.z - 1.5, 20, 0.5 * P(u, 0.2, 0.7), T * 0.4, 0xffe9a8); fx.motes(x, 10, 0, { n: 24, area: 7, h: 8 });
}

export const S2 = [
  ['2a', 9.42, 11.35, (k) => {
    const { w, fx, t, T } = k; k.light('morning'); w.shadow(0, 0, 60); w.sword.inHill(0); w.birds.visible = true; w.birds.children.forEach((b, i) => { const u = b.userData; b.position.set(-66 + u.x * 0.7 + t * 15, 62 + u.y, 92 + u.z - t * 9); b.rotation.set(0, 1.9, 0); b.scale.setScalar(1.5); const f = Math.sin(T * 13 + u.p) * 0.7; b.children[0].rotation.z = f; b.children[1].rotation.z = -f; });
    fx.star(10.6, 1.4, 13, 1, { size: 12, life: 0.6 });
    k.cam([[0, [-104, 84, 176], [-8, 26, -60], 44], [1.93, [-46, 50, 112], [0, 12, -20], 42]], { e: ease.inOut });
  }],
  ['2b', 11.35, 13.1, (k) => {
    const { c, w, t, T } = k; k.light('morning'); const d = 124 - t * 5.6, [ox, oz] = road(d, 1.2); w.shadow(ox, oz, 26); w.sign.visible = false;
    c.go(c.ohm, t, [road(124, 1.2), road(60, 1.2)], { t0: 0, speed: 5.6, expr: 'neutral' }); c.ohm.joints.head.rotation.y = Math.sin(t * 1.6 + 0.4) * 0.4;
    const f = c.by; c.go(f.lady, t, [road(108, -5), road(170, -6)], { t0: -1.2, speed: 4.4, expr: 'happy' }); c.go(f.boy, t, [road(140, 9), road(131, -4), road(112, -12)], { t0: -0.4, speed: 11, run: true, expr: 'laugh' }); c.put(f.merchant, ...road(133, 7.2), { ry: 1.2, pose: 'wave', expr: 'happy', t: T }); c.put(f.granny, ...road(137.5, 5.2), { ry: -1.6, pose: 'thinking', expr: 'happy', t: T }); c.go(f.farmer, t, [road(150, -3), road(90, -7)], { t0: -2, speed: 3.9, expr: 'neutral' });
    const [cx, cz] = road(d - 15.5, -1.4), [lx, lz] = road(d + 2, 0.4); k.cam([[0, [cx, 4.6, cz], [lx, 4.4, lz], 40], [1.75, [cx, 4.0, cz], [lx, 4.3, lz], 38]]); k.dof(V(ox, 4, oz), 0.0007);
  }],
  ['2c', 13.1, 15.12, (k) => {
    const { c, w, t, T, fx } = k; k.light('morning'); w.shadow(0, 14, 44); w.sword.inHill(0); town(k, 13.1);
    c.go(c.ohm, t, [[3.5, 36.5], [2.1, 26]], { t0: 0, speed: 4.4, expr: 'neutral' }); fx.star(14.5, 1.45, 13.2, 0.6, { size: 5, life: 0.6 });
    k.cam([[0, [6.8, 4.4, 49], [2.4, 6.2, 20], 42], [2.02, [6.0, 7.0, 45.5], [1.6, 8.6, 0], 40]]);
  }],
  ['2d', 15.12, 16.45, (k) => {
    const { w, fx, t, T } = k; k.light('morning'); w.shadow(0, 2, 22); w.sword.inHill(0); fx.ray(1.0, 12.2, -4, 20, 0.4, T * 0.3, 0xffe9a8); fx.star(W('s02b', 6), 1.5, 13.3, 0.4, { size: 5, life: 0.6 }); fx.motes(0.8, 9.6, 0, { n: 30, area: 9, h: 7 });
    k.cam([[0, [-6.5, 5.4, 25], [0.4, 10.8, 0], 40], [1.33, [-3.2, 8.6, 15.5], [0.8, 11.6, 0], 36]]);
  }],
  ['2e', 16.45, 18.36, (k) => {
    const { c, w, t, T } = k; k.light('morning'); w.shadow(-10, 24, 20); w.sword.inHill(0); w.sign.position.set(-10.5, 0, 23); w.sign.rotation.y = 0.1; const n = c.by.noble, talk = Math.sin(T * 7);
    c.go(c.ohm, t, [[-0.5, 32], [-5.3, 27.4]], { t0: -0.9, speed: 4.4, expr: 'thinking', after: 'thinking', afterRy: Math.PI + 0.75 }); c.go(n, t, [[-24, 16], [-17.6, 20.4]], { t0: 0, speed: 3.4, after: 'relaxed' }); void talk;
    c.go(c.by.lady, t, [[2, 14], [-26, 20]], { t0: -2, speed: 4.2 }); c.put(c.by.oldman, 3.2, 21, { ry: -0.4, t: T, pose: 'lookUp', expr: 'happy' });
    k.cam([[0, [-6.6, 4.6, 53.5], [-8.7, 5.3, 23], 38], [1.91, [-8.0, 4.9, 50.2], [-8.9, 5.2, 23], 38]], { e: ease.out });
  }],
  ['2f', 18.36, 19.5, (k) => {
    const { c, w, fx, T, t } = k; k.light('morning'); const n = c.by.noble; w.shadow(-14, 26, 12); c.put(n, -14.2, 26.2, { ry: 0.12, pose: { torso: [-0.02, 0, 0], shoulderL: [-0.08, 0, -0.1], elbowL: [-0.98, 0, 0], shoulderR: [-0.08, 0, 0.1], elbowR: [-0.98, 0, 0], head: [-0.08 + 0.05 * Math.sin(t * 9), 0, 0.06] }, expr: 'happy', t: T }); crownOn(k, n, true); const p = w.crown.group.position; w.crown.group.rotation.y += t * 0.8; p.z += 0.55; w.crown.cushion.position.z += 0.55;
    fx.ray(p.x, p.y + 1.4, 24.8, 15, 0.5, T * 0.5, 0xffe08a); for (let i = 0; i < 4; i++) fx.star(18.45 + i * 0.27, p.x + Math.sin(i * 2.4) * 0.8, p.y + 0.4 + (i % 2) * 0.6, p.z + 0.8, { size: 1.6, life: 0.4 });
    k.cam([[0, [-12.0, 6.6, 40.5], [-14.1, 4.1, 26.5], 32], [1.14, [-13.4, 6.4, 38.2], [-14.1, 4.2, 26.5], 31]], { e: ease.out }); k.dof(p, 0.0012);
  }],
  ['2g', 19.5, 22.0, (k) => {
    const { c, w, t, T, fx } = k; const fast = W('s02d', 6); const cyc = Math.max(0, T - fast) * 2.6; const seq = ['day', 'sunset', 'night', 'morning', 'day'], i = Math.min(3, Math.floor(cyc)), f = clamp01((cyc - i) * 1.6); T < fast ? k.light('day') : k.light(seq[i], seq[i + 1], f); w.shadow(0, 6, 50); w.sword.inHill(0); w.sign.visible = false;
    const tt = t + (T > fast ? (T - fast) * 2.2 : 0);
    // everybody comes from another side and walks up to the hill at their own speed
    c.all.forEach((v, j) => { const a = j < 11 ? 0.92 + (j % 6) * 0.26 + (j > 5 ? 0.13 : 0) : -2.1 + (j - 11) * 0.27, far = 47 + (j * 11 % 9), near = (j > 5 && j < 11 ? 27.5 : 20.5) + (j * 7 % 5) * 0.7, e = [Math.cos(a) * near * 1.05, Math.sin(a) * near]; c.go(v, tt, [[Math.cos(a + 0.25) * far, Math.sin(a + 0.25) * far], e], { t0: -1.4, speed: 6.2 + (j * 5 % 7) * 0.75, expr: j % 3 ? 'happy' : 'neutral', after: j % 2 ? 'pointFwd' : 'relaxed', afterRy: Math.atan2(-e[0], -e[1]), phase: j * 0.3 }); });
    c.hidden = null; const q = c.knight; k.puller(q, 0.5 + 0.5 * Math.sin(T * 9), { x: 1.15 }); void fx;
    k.cam([[0, [16, 62, 66], [0, 2, 2], 44], [2.5, [-6, 70, 58], [0, 2, 1], 43]], { e: ease.linear });
  }],
];
// people of the town around the hill in the morning: everyone does something else
export function town(k, a) { const f = k.c.by; k.milling([f.lady, f.baker, f.girl, f.oldman, f.smith, f.redhair, f.youth, f.granny, f.teen, k.c.knight], [
  { path: [[-30, 30], [24, 38]], t0: a - 3, speed: 4.4 }, { stand: [-17, 26], ry: 2.6, pose: 'wave' }, { path: [[24, 40], [6, 22], [-12, 18]], t0: a - 0.5, speed: 9.5, run: true, expr: 'laugh' }, { stand: [-12.6, 27.5], ry: -2.2, pose: 'thinking' }, { stand: [21, 27], ry: -2.4, pose: 'armsCrossed', expr: 'neutral' },
  { path: [[34, 20], [-8, 40]], t0: a - 1.6, speed: 4.9 }, { stand: [24.6, 24], ry: 1.3, pose: 'pointFwd' }, { path: [[-34, 12], [-20, 38]], t0: a - 3, speed: 3.1 }, { stand: [-4, 24], ry: 3.0, pose: 'lookUp' }, { path: [[12, 22], [40, 34]], t0: a - 1, speed: 4.2, expr: 'neutral' }]); }
export function crownOn(k, n, both = false) { const { w } = k; n.root.updateMatrixWorld(true); const p = V(), q = V(); n.hands.L.getWorldPosition(p); if (both) { n.hands.R.getWorldPosition(q); p.lerp(q, 0.5); } p.y += 0.28; w.crown.cushion.visible = w.crown.group.visible = true; w.crown.cushion.position.copy(p); w.crown.cushion.rotation.y = n.root.rotation.y; w.crown.group.position.copy(p).y += 0.3; w.crown.group.rotation.y = n.root.rotation.y + 0.2; }
