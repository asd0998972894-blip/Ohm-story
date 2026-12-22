// Scene 5 (the hill wakes up) and scene 6 (alone with a dragon)
import { A, V, W, P, lerp, clamp01, ease, bump, add, POSE, AUD, hillY, DRAGON, mixState, THREE } from './kit.js';
import { pullOut, crownOn } from './scene12.js';

export const G0 = [0.5, 22];          // where Ohm lands, in front of the dragon
const BURST = 68.72;
// Ohm on top of the hill with the sword (after the pull)
const onTop = (k, o = {}) => { const { c, w } = k; c.put(c.ohm, o.x ?? 0.4, o.z ?? -0.4, { hill: true, ry: o.ry ?? 0, pose: o.pose ?? 'relaxed', expr: o.expr ?? 'neutral', t: k.T, idle: o.idle ?? 1, rz: o.rz || 0 }); w.sword.inHand(c.handR(c.ohm), o.tilt ?? 0.35); };
// the dragon looking down on Ohm, not friendly at all (as far as Ohm knows)
export const MENACE = { ...DRAGON.stand, y: 9.4, pitch: 0.06, head: [0.3, 20, 13], hr: [0.62, 0, 0], tilt: 0.75, pupil: 0.05, glow: 0.7, wing: 0.75, lift: 0.3, jaw: 0.12 };
export const FACE = { ...DRAGON.bow, y: 6.8, head: [0.4, 6.0, 10.6], hr: [0.12, 0, 0], tilt: 0.7, pupil: 0.06, glow: 0.6, jaw: 0.1, wing: 0.35, lift: 0.2 };

const cheer = (k, n = 16, amt = 1) => k.crowd(n, (v, i) => { const j = k.jump(k.T, i, 1.9 * amt, 2.0 + (i % 3) * 0.15); return { y: j, pose: add(i % 4 === 3 ? A.POSES.wave : A.POSES.victory, { hipL: [-j * 0.12, 0, 0], kneeL: [j * 0.3, 0, 0], kneeR: [j * 0.3, 0, 0], shoulderL: [0, 0, Math.sin(k.T * 12 + i) * 0.2], shoulderR: [0, 0, Math.sin(k.T * 11 + i * 2) * 0.2] }), expr: i % 3 ? 'laugh' : 'happy', idle: 0 }; });

export const S5 = [
  // nobody can believe it
  ['5a1', 58.12, 58.97, (k) => { const { w } = k; k.light('day', 'gold', 0.5); w.shadow(0, 32, 22); w.sign.visible = false; k.crowd(16, (v, i) => ({ pose: { torso: [-0.05, 0, 0], head: [-0.16, 0.05 * Math.sin(i), 0], shoulderL: [0.05, 0, 0.1], shoulderR: [0.05, 0, -0.1] }, expr: 'surprised', idle: 0.3 })); k.cam([[0, [-1.6, 5.0, 14.0], [-0.6, 4.0, 30], 44], [0.85, [-1.2, 4.9, 16.2], [-0.4, 4.0, 30], 42]]); }],
  ['5a2', 58.97, 60.3, (k) => { const { w, fx } = k; k.light('day', 'gold', 0.5); w.shadow(0, 32, 24); w.sign.visible = false; cheer(k); fx.confetti(59.0, 0, 3, 27, { n: 170, r: 15, up: 13, life: 4.5 }); k.cam([[0, [2.6, 5.6, 14.5], [0.8, 5.6, 30], 48], [1.33, [-2.4, 7.4, 13.0], [-0.6, 5.2, 30], 48]], { shake: 0.06, e: ease.linear }); }],
  // the crown for the new king
  ['5a3', 60.3, 61.66, (k) => {
    const { c, w, fx, T, t } = k; k.light('day', 'gold', 0.5); k.face = 1.0; w.shadow(1, 1, 14); const n = c.by.noble; c.put(n, 4.0, 2.6, { hill: true, ry: -1.35, pose: A.blendPose(POSE.offer, POSE.kneel, P(t, 0, 0.35)), expr: 'happy', t: T, idle: 0.4 }); crownOn(k, n, true);
    onTop(k, { x: -0.8, z: 1.4, ry: 0.55, pose: { ...A.POSES.relaxed, head: [0.12, 0.42, 0.1], shoulderR: [-0.35, 0, -0.35], elbowR: [-0.5, 0, 0] }, expr: t > 0.5 ? 'surprised' : 'neutral', tilt: 0.9 }); fx.confetti(59.3, 0.5, 12, 0, { n: 90, r: 9, up: 9, life: 4 }); const p = w.crown.group.position; fx.ray(p.x + 0.4, p.y + 0.4, p.z - 3, 9, 0.45, T * 0.5, 0xffe08a);
    k.cam([[0, [2.6, 11.6, 23.0], [1.4, 12.0, 1], 38], [1.36, [1.6, 11.8, 20.6], [1.3, 12.1, 1], 37]], { e: ease.out }); k.dof(V(1, 12, 2), 0.0008);
  }],
  // wait ...
  ['5b1', 61.66, 62.98, (k) => {
    const { w, fx, T, t } = k; k.light('day', 'gold', 0.5 * (1 - P(t, 0.4, 1.3))); w.shadow(0, 1, 11); const s = 0.25 + 0.75 * P(t, 0.3, 1.3); w.hill.update(-9, { shake: s * 0.35, t: T });
    onTop(k, { pose: add(A.POSES.alert, { head: [0.12 + 0.4 * P(t, 0.75, 1.0), 0.5 * Math.sin(P(t, 0.1, 0.7) * 6.28), 0] }), expr: t < 0.75 ? 'neutral' : 'surprised', idle: 0.3 });
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 1.6 + (i % 4) * 0.75, h = Math.abs(Math.sin(T * (13 + i % 5) + i)) * 0.5 * s; fx.pebble(i, Math.cos(a) * r, 9.55 + h, 1.4 + Math.sin(a) * r * 0.8, 0.13 + (i % 3) * 0.05, T * 9 + i); }
    k.cam([[0, [1.6, 11.6, 13.6], [0.2, 12.4, 0], 38], [1.32, [1.0, 11.0, 11.6], [0.2, 11.8, 0], 38]], { shake: 0.05 * s });
  }],
  ['5b2', 62.98, 64.36, (k) => {
    const { c, w, fx, T, t } = k; k.light('day', 'storm', 0.35 * P(t, 0, 1.3)); w.shadow(0, 14, 34); w.hill.update(-9, { shake: 1.5, breathe: 1.2 * P(t, 0.2, 1.3), t: T }); w.sign.rotation.z = Math.sin(T * 21) * 0.05;
    k.crowd(16, (v, i) => ({ y: Math.abs(Math.sin(T * 19 + i)) * 0.18, rz: Math.sin(T * 15 + i * 1.7) * 0.1, pose: add(A.POSES.shocked, { shoulderL: [0, 0, 0.5 + 0.4 * Math.sin(T * 13 + i)], shoulderR: [0, 0, -0.5 - 0.4 * Math.sin(T * 13 + i)] }), expr: i % 2 ? 'surprised' : 'scared', idle: 0, ry: Math.atan2(-AUD[i][0], -AUD[i][1]) }));
    onTop(k, { rz: Math.sin(T * 15) * 0.09, pose: add(A.POSES.shocked, { shoulderL: [0, 0, 0.6] }), expr: 'scared', idle: 0 }); for (let i = 0; i < 10; i++) { const a = i * 0.63 + 0.1, u = 63.0 + (i * 7 % 10) * 0.11; fx.dust(u, Math.cos(a) * 16.5, 1.5, Math.sin(a) * 15, { n: 8, r: 2.6, up: 3, life: 1.0, size: 2.2, seed: i }); }
    k.cam([[0, [7.5, 9.5, 49], [0.5, 6.6, 6], 46], [1.38, [5.0, 8.0, 46], [1.5, 6.6, 6], 45]], { shake: 0.34 });
  }],
  // "that big rock over there ..."
  ['5c1', 64.36, 65.75, (k) => {
    const { c, w, fx, T, t } = k; k.light('day', 'storm', 0.4); w.shadow(12, 18, 18); w.hill.update(-9, { shake: 0.35, t: T, eye: (T - 65.1) * 1.5 }); k.dragon({ ...DRAGON.sleep, lid: 1 });
    c.put(c.by.girl, 5.9, 31.6, { ry: 2.55, pose: add(A.POSES.pointFwd, { shoulderR: [0.05 * Math.sin(T * 9), 0, 0] }), expr: 'surprised', t: T }); c.put(c.by.baker, 1.2, 28.6, { ry: 2.4, pose: 'shocked', expr: 'surprised', t: T }); for (let i = 0; i < 3; i++) fx.dust(65.1 + i * 0.1, 11.5, 3 - i * 0.8, 19, { n: 7, r: 2, life: 0.8, size: 1.5, seed: i });
    k.cam([[0, [6.8, 5.4, 46], [8.4, 4.4, 22], 40], [1.39, [10.2, 4.6, 37.5], [14.4, 3.6, 18], 36]], { shake: 0.06 });
  }],
  // ... opens its eye
  ['5c2', 65.75, 67.12, (k) => {
    const { w, fx, T } = k, op = W('s05c', 5); k.light('day', 'storm', 0.45); w.shadow(14, 18, 10); w.hill.update(-9, { t: T, eye: (T - 65.1) * 1.5 }); const o = P(T, op - 0.02, op + 0.24, ease.back), look = P(T, op + 0.42, op + 0.55); k.dragon({ ...DRAGON.sleep, crust: 1, lid: lerp(1, 0.04, o), pupil: lerp(1, 0.12, P(T, op + 0.3, op + 0.42)), glow: 0.35 * o, gx: lerp(0.45, -0.15, look), gy: 0.05, tilt: 0 });
    const e = k.at('eyeR'), q = new THREE.Quaternion(); k.d.head.getWorldQuaternion(q); const dir = V(-0.98, 0.16, 0.62).normalize().applyQuaternion(q), z = P(T, op, op + 0.18, ease.out), D = lerp(9.4, 7.2, clamp01((T - 65.75) / 1.37)) - 1.2 * z, cam = e.clone().addScaledVector(dir, D);
    fx.star(op + 0.12, e.x + dir.x * 2.6, e.y + 0.9, e.z + dir.z * 2.6, { size: 2.6, life: 0.35 }); k.cam([[0, [cam.x, cam.y, cam.z], [e.x, e.y - 0.2, e.z], 40], [9, [cam.x, cam.y, cam.z], [e.x, e.y - 0.2, e.z], 40]], { shake: 0.05 + 0.12 * bump(T, op, 0.3) });
  }],
  // this is not a hill
  ['5d1', 67.12, 68.68, (k) => {
    const { w, fx, T, t } = k; k.light('day', 'storm', lerp(0.45, 0.75, P(t, 0, 1.5))); w.shadow(0, 2, 16); const g = P(t, 0.1, 1.5, ease.in); w.hill.update(-9, { shake: 1.2 + g, breathe: 1 + 5 * g, t: T }); const y = 9.4 * 0.028 * 5 * g;
    onTop(k, { rz: Math.sin(T * 13) * 0.14, pose: add(A.POSES.shocked, { head: [0.45, 0.3 * Math.sin(T * 6), 0], shoulderL: [-0.3, 0, 0.9 + 0.3 * Math.sin(T * 12)], shoulderR: [0, 0, -0.5], hipL: [-0.2, 0, 0.2], kneeL: [0.4, 0, 0], hipR: [0, 0, -0.2], hipsY: -0.12 }), expr: 'scared', idle: 0 }); k.c.ohm.root.position.y += y; w.sword.group.position.y += y;
    for (let i = 0; i < 9; i++) { const a = i * 0.7; fx.dust(67.2 + (i * 5 % 9) * 0.15, Math.cos(a) * (4 + i % 3 * 2), 9.2, Math.sin(a) * 5 + 1, { n: 6, r: 1.6, up: 3.4, life: 0.8, size: 1.4, seed: i + 3 }); }
    k.cam([[0, [-4.6, 10.4, 19.5], [0.2, 12.2, 0], 42], [1.56, [-2.4, 9.6, 17.4], [0.2, 12.4, 0], 42]], { shake: 0.16 + 0.2 * g, roll: 0.07 * Math.sin(t * 3) });
  }],
  // it is the back of a DRAGON
  ['5d2', 68.68, 69.92, (k) => {
    const { c, w, fx, T, t } = k, u = T - BURST; k.light('day', 'storm', lerp(0.75, 1, P(t, 0, 0.5))); w.shadow(0, 6, 46); w.sign.visible = false; w.hill.update(u + 0.15, { shake: 2, breathe: 6, t: T });
    const s = u < 0.42 ? mixState({ ...DRAGON.sleep, lid: 0 }, DRAGON.crouch, P(u, 0, 0.42, ease.out)) : mixState(DRAGON.crouch, { ...DRAGON.roar, jaw: 0.25 }, P(u, 0.42, 1.1, ease.back)); k.dragon({ ...s, crust: 1 - P(u, 0.05, 0.6), horn: P(u, 0.1, 0.5, ease.back) });
    // Ohm is thrown off
    const f = clamp01((u - 0.06) / 1.0), fy = 9.6 + 13.5 * f - 23.1 * f * f; if (f < 1) c.roll(c.ohm, lerp(0.4, G0[0], f), fy + 2.6, lerp(-0.4, G0[1], f), 0.05, f * 6.283, 'scared'); else c.put(c.ohm, G0[0], G0[1], { ry: Math.PI, pose: A.POSES.sitGround, expr: 'scared', t: T }); w.sword.inHand(c.handR(c.ohm), 0.3);
    for (let i = 0; i < 12; i++) { const a = i * 0.52; fx.dust(68.7 + (i % 4) * 0.08, Math.cos(a) * 14, 3, Math.sin(a) * 13, { n: 9, r: 7, up: 6, life: 1.4, size: 4.2, a: 0.5, seed: i }); } fx.set('flash', 0.6 * clamp01(1 - u / 0.14) * (u > 0 ? 1 : 0));
    k.cam([[0, [8.5, 4.2, 49.5], [1, 9.5, 2], 50], [0.45, [8.0, 3.6, 49.0], [0.5, 12, 4], 54, ease.out], [1.24, [6.2, 3.0, 49.5], [0, 18.5, 6], 62]], { shake: 0.75 * Math.exp(-Math.max(0, u) * 1.6) });
  }],
  ['5d3', 69.92, 71.02, (k) => {
    const { c, w, fx, T, t } = k; k.light('storm'); w.shadow(0, 10, 40); w.sign.visible = false; w.hill.update(T - BURST, { t: T }); const j = P(t, 0, 0.16, ease.out); k.dragon({ ...DRAGON.roar, jaw: lerp(0.25, 1.05, j) + 0.04 * Math.sin(T * 40), hr: [lerp(-0.38, 0.2, j) + 0.03 * Math.sin(T * 34), 0.05 * Math.sin(T * 9), 0], head: [0, lerp(27, 21.5, j), lerp(13.5, 16.5, j)] }); k.face = 0.9;
    c.put(c.ohm, G0[0], G0[1], { ry: Math.PI - 0.1, pose: add(A.POSES.sitGround, { torso: [-0.35, 0, 0], shoulderL: [0.5, 0, 0.3], head: [-0.35, 0, 0], shoulderR: [-1.7, 0, -0.1], elbowR: [-0.7, 0, 0] }), expr: 'scared', t: T, idle: 0 }); c.ohm.root.position.x += Math.sin(T * 60) * 0.05; w.sword.inHand(c.handR(c.ohm), 1.2);
    for (let i = 0; i < 9; i++) fx.dust(69.95 + i * 0.1, -9 + (i * 7 % 9) * 2.2, 1, 24 + (i % 3) * 3, { n: 7, r: 6, up: 2, life: 0.6, size: 2.6, a: 0.35, seed: i }); fx.set('lines', 0.85); fx.U.lc.value.set(0.5, 0.64);
    k.cam([[0, [-4.6, 1.7, 45.5], [0.2, 13.2, 10], 54], [1.1, [-3.8, 1.6, 43.5], [0.2, 13.6, 10], 56]], { shake: 0.42, e: ease.linear });
  }],
];

export const S6 = [
  // the cheering crowd: gone
  ['6a', 71.02, 74.2, (k) => {
    const { c, w, fx, T, t } = k, gone = W('s06a', 4) - 0.04; k.light('storm'); k.face = 0.85; w.shadow(0, 32, 26); w.sign.visible = false; w.hill.hide();
    fx.confetti(69.6, 0, 6, 29, { n: 90, r: 14, up: 7, life: 5.2, fall: 1.7 });
    k.crowd(16, (v, i) => { const u = T - gone - i * 0.012, fear = T > 72.0 + (i * 7 % 10) * 0.05, dz = u > 0 ? 260 * u * u + 20 * u : 0; if (u > 0) { fx.dust(gone + i * 0.012, AUD[i][0], 1.4, AUD[i][1], { n: 11, r: 2.2, up: 2.6, life: 1.1, size: 2.6, a: 0.62, seed: i, color: 0xcfc4d8 }); for (let q = 1; q < 4; q++) fx.dust(gone + i * 0.012 + q * 0.03, AUD[i][0], 0.8, AUD[i][1] + q * 5, { n: 3, r: 1, up: 1, life: 0.6, size: 1.8, a: 0.4, seed: i + q * 20, color: 0xcfc4d8 }); } if (dz > 60) return { skip: true };
      const tr = fear ? Math.sin(T * 52 + i) * 0.045 : 0; return { dx: tr, dz, ry: u > 0 ? 0 : undefined, pose: u > 0 ? { ...A.walk(u * 9, { speed: 1, run: true }), torso: [0.5, 0, 0] } : { ...(i % 4 === 3 ? A.POSES.wave : A.POSES.victory), head: [fear ? -0.32 : -0.2, 0, 0] }, expr: fear ? 'scared' : i % 3 ? 'laugh' : 'happy', idle: 0 }; });
    // only the crown is left, dropping out of the air
    const g = w.crown.group, f = T - gone; if (f > 0) { const y = f < 0.52 ? 7.2 - 26.6 * f * f : 1.5 * Math.abs(Math.sin((f - 0.52) * 9)) * Math.exp(-(f - 0.52) * 6); g.visible = true; g.position.set(-0.4, Math.max(0.05, y), 26); g.rotation.set(f < 0.52 ? f * 9 : 0.5 * Math.exp(-(f - 0.52) * 5) * Math.sin(f * 24), f * 5, 0); g.scale.setScalar(1.25); fx.dust(gone + 0.52, -0.4, 0.2, 26, { n: 8, r: 1.6, life: 0.5, size: 1 }); }
    k.cam([[0, [1.2, 5.4, 13.5], [0.2, 4.9, 30], 48], [2.2, [0.4, 5.0, 14.8], [0, 4.4, 30], 46], [3.18, [0.0, 4.2, 16.4], [-0.2, 2.8, 27], 44]], { shake: 0.03 + 0.2 * bump(T, gone, 0.35), e: ease.linear });
  }],
  // the crown rolls to Ohm's feet
  ['6b1', 74.2, 75.72, (k) => {
    const { c, w, T, t } = k; k.light('storm'); k.face = 0.8; w.shadow(1, 23, 12); w.sign.visible = false; w.hill.update(20); k.dragon({ ...MENACE, hr: [0.5, 0, 0] });
    c.put(c.ohm, G0[0], G0[1], { ry: 0.2, pose: add(A.blendPose(A.POSES.sitGround, A.POSES.alert, P(t, 0.05, 0.55)), { head: [0.35 * P(t, 0.7, 1.0), 0.35 * Math.sin(t * 5) * (1 - P(t, 0.7, 1.0)), 0] }), expr: 'scared', t: T, idle: 0.6 }); w.sword.inHand(c.handR(c.ohm), 0.3);
    const g = w.crown.group, r = P(t, 0, 1.0, ease.out), fall = P(t, 0.95, 1.4); g.visible = true; const x = lerp(8.5, 2.7, r) + Math.sin(r * 3) * 0.7, z = lerp(31, 25.2, r); g.rotation.order = 'YXZ'; g.rotation.set(lerp(Math.PI / 2, 0, fall) + (fall > 0 && fall < 1 ? Math.sin(t * 34) * 0.12 : 0), 0.8, (1 - r) * 9); g.position.set(x, lerp(0.88, 0.06, fall), z);
    k.cam([[0, [5.6, 1.7, 34.5], [2.6, 2.6, 22], 40], [1.52, [4.0, 1.9, 33.2], [1.5, 2.8, 22], 38]]); k.dof(V(1.2, 2, 23), 0.0009);
  }],
  // small king, big dragon
  ['6b2', 75.72, 77.2, (k) => {
    const { c, w, T, t } = k; k.light('storm'); w.shadow(0, 16, 40); w.sign.visible = false; w.hill.update(20); k.dragon({ ...MENACE, hr: [0.6 + 0.03 * Math.sin(T * 2), 0, 0] }); c.put(c.ohm, G0[0], G0[1], { ry: Math.PI, pose: add(A.POSES.lookUp, { torso: [-0.1, 0, 0] }), expr: 'scared', t: T }); w.sword.inHand(c.handR(c.ohm), 0.3); w.crown.group.visible = true; w.crown.group.position.set(2.7, 0.06, 25.2);
    k.cam([[0, [15, 40, -8], [1.0, 3, 19], 44], [1.48, [11, 44, -10], [0.8, 2, 19.5], 42]], { e: ease.linear });
  }],
  // the head comes down ...
  ['6c1', 77.2, 79.2, (k) => {
    const { c, w, fx, T, t } = k; k.light('storm'); w.shadow(0, 16, 26); w.sign.visible = false; w.hill.update(20); const q = P(t, 0.25, 1.75); k.dragon({ ...mixState(MENACE, FACE, q), head: [0.4, lerp(20, 6.2, q), lerp(13, 10.4, q) + Math.sin(q * Math.PI) * 3] });
    c.put(c.ohm, G0[0], G0[1] + 1.2 * P(t, 0.9, 1.7), { ry: Math.PI, pose: add(A.POSES.shocked, { head: [lerp(-0.45, 0.05, q), 0, 0], torso: [-0.12 * q, 0, 0] }), expr: 'scared', t: T, idle: 0.4 }); w.sword.inHand(c.handR(c.ohm), 0.3); if (t > 1.2) for (let i = 0; i < 4; i++) fx.dust(78.45 + i * 0.16, 0.4 + (i % 2 ? 1.4 : -1.4), 5, 18, { n: 6, r: 2.4, up: 1.2, life: 0.7, size: 1.8, a: 0.35, color: 0xf0e4ff, seed: i });
    k.cam([[0, [-4.6, 3.2, 35], [0.4, 13.0, 12], 50], [1.75, [-4.0, 3.6, 33.6], [0.4, 6.0, 14], 46], [2.0, [-3.9, 3.6, 33.2], [0.4, 5.8, 14], 46]], { shake: 0.05 });
  }],
  // ... and the mouth opens wide
  ['6c2', 79.2, 79.88, (k) => {
    const { c, w, T, t } = k; k.light('storm'); k.face = 0.5; w.shadow(0, 16, 20); w.sign.visible = false; w.hill.update(20); const j = P(T, W('s06c', 4) - 0.05, W('s06c', 4) + 0.55, ease.inOut); k.dragon({ ...FACE, jaw: lerp(0.12, 1.08, j), hr: [lerp(0.1, -0.16, j), 0, 0], head: [0.4, 6.6, 9.8] });
    c.put(c.ohm, G0[0], G0[1] + 1.2, { ry: Math.PI, pose: add(A.POSES.shocked, { torso: [-0.2, 0, 0], shoulderL: [-0.6, 0, 0.3], shoulderR: [-0.4, 0, -0.3] }), expr: 'scared', t: T, idle: 0.4 }); w.sword.inHand(c.handR(c.ohm), 0.3);
    k.cam([[0, [8.2, 3.4, 35.5], [-0.2, 6.2, 16], 47], [0.8, [7.4, 3.2, 34.0], [-0.2, 5.9, 16], 48]], { shake: 0.05 + 0.1 * j, e: ease.linear });
  }],
  // seen from inside the mouth
  ['6c3', 79.88, 80.42, (k) => {
    const { c, w, T, t } = k; k.light('storm'); k.face = 0.9; w.shadow(0, 16, 20); w.sign.visible = false; w.hill.update(20); k.dragon({ ...FACE, jaw: 1.08, hr: [-0.1, 0, 0], head: [0.4, 6.2, 9.8] });
    c.put(c.ohm, G0[0], G0[1] + 2.2, { ry: Math.PI, pose: add(A.POSES.shocked, { torso: [-0.2 + 0.02 * Math.sin(T * 40), 0, 0], shoulderL: [-0.6, 0, 0.3], shoulderR: [-0.4, 0, -0.3] }), expr: 'scared', t: T, idle: 0.4 }); w.sword.inHand(c.handR(c.ohm), 0.3); const p = k.at('mouth', V(0, -0.5, -3.7 + t * 1.0)); k.cam([[0, [p.x, p.y, p.z], [0.5, 3.7, 24], 66], [9, [p.x, p.y, p.z], [0.5, 3.7, 24], 66]], { shake: 0.04 });
  }],
  // the hero raises his sword
  ['6d1', 80.42, 81.95, (k) => {
    const { c, w, fx, T, t } = k; k.light('storm'); k.face = 1.0; w.shadow(0, 24, 14); w.sign.visible = false; w.hill.update(20); const up = P(T, W('s06d', 1) - 0.1, W('s06d', 1) + 0.35, ease.back);
    c.put(c.ohm, G0[0], G0[1] + 1.2, { ry: Math.PI + 0.1, pose: A.blendPose(A.POSES.shocked, { ...POSE.heroSword, shoulderR: [-1.15, 0, 0.12], elbowR: [-0.95, 0, 0], shoulderL: [-1.15, 0, -0.35], elbowL: [-0.85, 0, 0], torso: [0.02, 0.1, 0], head: [0, -0.05, 0] }, up), expr: up > 0.5 ? 'determined' : 'scared', t: T, idle: 0.4 }); w.sword.inHand(c.handR(c.ohm), lerp(0.3, -0.62, up), 0); fx.star(81.25, 1.6, 10.6, 21, { size: 3.4, life: 0.45 }); fx.set('lines', 0.4 * up);
    k.cam([[0, [2.6, 2.0, 9.6], [0.5, 5.8, 23], 45], [1.53, [1.4, 1.8, 10.4], [0.5, 6.6, 23], 46]]);
  }],
  // ... but his legs do not agree
  ['6d2', 81.95, 83.55, (k) => {
    const { c, w, T, t } = k; k.light('storm'); k.face = 1.35; w.shadow(0, 24, 9); w.sign.visible = false; w.hill.update(20); const s = Math.sin(T * 58), s2 = Math.sin(T * 47 + 1), a = 0.5 + 0.5 * P(t, 0, 0.6);
    c.put(c.ohm, G0[0] + s * 0.03, G0[1] + 1.2, { ry: Math.PI + 0.1, pose: add({ ...POSE.heroSword, shoulderR: [-1.15, 0, 0.12], elbowR: [-0.95, 0, 0], shoulderL: [-1.15, 0, -0.35], elbowL: [-0.85, 0, 0], hipL: [-0.32, 0, -0.1], kneeL: [0.6, 0, 0], hipR: [-0.32, 0, 0.1], kneeR: [0.6, 0, 0], hipsY: -0.16 }, { hipL: [0.12 * s * a, 0, 0.16 * s2 * a], hipR: [-0.12 * s * a, 0, 0.16 * s2 * a], kneeL: [0.2 * s * a, 0, 0], kneeR: [-0.2 * s * a, 0, 0], torso: [0.02 * s, 0.03 * s2, 0] }), expr: 'scared', t: T, idle: 0 }); w.sword.inHand(c.handR(c.ohm), -0.62 + s * 0.05, s2 * 0.04);
    k.cam([[0, [-2.0, 3.2, 11.6], [0.5, 4.6, 23], 38], [0.55, [-1.8, 1.7, 12.6], [0.5, 1.9, 23], 34], [1.6, [-1.2, 1.6, 13.4], [0.5, 1.9, 23], 33]], { shake: 0.02 });
  }],
];
