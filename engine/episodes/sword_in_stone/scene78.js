// Scene 7 (the truth: a splinter) and scene 8 (a friend as big as a house, and one more sword)
import { A, V, W, P, lerp, clamp01, ease, bump, add, POSE, hillY, DRAGON, mixState, THREE } from './kit.js';
import { road, pullOut, ROAD } from './scene12.js';
import { tug, zzz, snore } from './scene34.js';
import { G0, FACE } from './scene56.js';

const CRY = { ...FACE, tilt: -1, wet: 1, pupil: 0.95, jaw: 0.55, lid: 0.08, glow: 0, wing: 0.1, lift: 0, ear: -1 };
const HAPPY = { ...FACE, tilt: -0.35, wet: 0.7, pupil: 1, jaw: 0.35, smile: 0.75, glow: 0, wing: 0.15, lift: 0.1, wag: 2.4, ear: 0.7, blush: 0.7 };
const GENTLE = { ...FACE, head: [0.6, 4.6, 9.6], hr: [0.02, 0, 0], tilt: -0.2, wet: 0.35, pupil: 1, jaw: 0.06, smile: 0.8, glow: 0, wing: 0, lift: 0, wag: 0.8, ear: 0.4, blush: 1 };
const calm = (k, a = 1) => { k.light('storm', 'gold', a); k.w.sign.visible = false; k.w.hill.update(30); };
const hearts = (k, t0, x, y, z, n = 5) => { for (let i = 0; i < n; i++) { const u = (k.T - t0 - i * 0.17) / 1.3; if (u <= 0 || u >= 1) continue; k.fx.heart(i, x + Math.sin(i * 2.6) * 1.8 + Math.sin(u * 7 + i) * 0.4, y + u * 5.5, z + 0.5, (0.55 + (i % 3) * 0.18) * Math.min(1, u * 6) * (1 - u ** 4), k.T + i); } };
// the dragon under its rock, seen through the gap at its eye (memory shots)
function eyeView(k, st, { D = 8.2, shake = 0, cry = 0, power = 0.5 } = {}) {
  const { w, T } = k; w.hill.update(-9, { t: T, eye: 9 }); k.dragon({ ...DRAGON.sleep, crust: 1, tilt: -1, ...st }, { cry, power }); const e = k.at('eyeR'), q = new THREE.Quaternion(); k.d.head.getWorldQuaternion(q); const c = e.clone().addScaledVector(V(-0.98, 0.16, 0.62).normalize().applyQuaternion(q), D); w.shadow(14, 18, 10);
  k.cam([[0, [c.x, c.y, c.z], [e.x, e.y - 0.3, e.z], 42], [9, [c.x, c.y, c.z], [e.x, e.y - 0.3, e.z], 42]], { shake }); return { e, c };
}

export const S7 = [
  ['7a1', 83.55, 84.66, (k) => {
    const { T, t } = k; calm(k, 0); k.face = 0.7; k.w.shadow(0, 16, 18); const lip = P(t, 0.45, 0.95), tr = Math.sin(T * 46) * 0.05 * lip; k.dragon({ ...mixState({ ...FACE, jaw: 1.0, hr: [-0.12, 0, 0] }, { ...CRY, jaw: 0.3 }, lip), jaw: lerp(1.0, 0.28, lip) + tr, wet: lip });
    k.cam([[0, [1.6, 4.2, 30.5], [0.5, 6.2, 14], 46], [1.1, [1.0, 4.6, 27.5], [0.5, 6.4, 14], 44]], { shake: 0.04 });
  }],
  // it is ... crying?
  ['7a2', 84.66, 85.62, (k) => { const { T, t } = k; calm(k, 0.25 * P(t, 0, 0.9)); k.face = 0.8; k.w.shadow(0, 16, 18); const s = Math.sin(T * 13); k.dragon({ ...CRY, jaw: 0.4 + 0.1 * s, hr: [0.2 + 0.05 * s, 0.05 * Math.sin(T * 5), 0], lid: 0.12 + 0.1 * s }, { cry: P(t, 0.02, 0.16), power: 1.2 }); k.cam([[0, [0.8, 9.2, 29.0], [0.5, 6.0, 13], 48], [0.96, [0.4, 9.6, 30.8], [0.5, 6.4, 13], 50]], { shake: 0.08 }); }],
  // soaked hero
  ['7b1', 85.62, 86.92, (k) => {
    const { c, w, fx, T, t } = k; calm(k, lerp(0.25, 0.6, P(t, 0, 1.2))); k.face = 0.95; w.shadow(0, 24, 10); const hold = P(t, 0.35, 0.65, ease.back);
    c.put(c.ohm, G0[0], G0[1] + 1.4, { ry: Math.PI + 0.12, pose: A.blendPose({ ...A.POSES.relaxed, head: [-0.2, 0, 0.08], shoulderL: [-0.7, 0, 0.1], elbowL: [-0.95, 0, 0], shoulderR: [-0.7, 0, -0.1], elbowR: [-0.95, 0, 0] }, { ...A.POSES.relaxed, shoulderL: [-2.75, 0, 0.18], elbowL: [-0.35, 0, 0], shoulderR: [-2.75, 0, -0.18], elbowR: [-0.35, 0, 0], head: [-0.05, 0, 0.1 * Math.sin(T * 5)] }, hold), expr: t < 0.45 ? 'surprised' : 'neutral', t: T, idle: 0.4 });
    const cu = w.crown.cushion; cu.visible = true; cu.position.set(G0[0], lerp(3.6, 6.75, hold), G0[1] + lerp(0.1, 1.2, hold)); cu.rotation.set(0, Math.PI, 0.05 * Math.sin(T * 9)); fx.rain(G0[0], G0[1] + 1.4, { n: 90, r: 7, top: 15, speed: 21 });
    k.cam([[0, [2.6, 4.0, 11.4], [0.5, 4.6, 23.5], 42], [1.3, [1.2, 4.2, 12.4], [0.5, 4.8, 23.5], 41]]);
  }],
  // happy tears
  ['7b2', 86.92, 88.14, (k) => { const { c, T, t, fx } = k; calm(k, lerp(0.6, 1, P(t, 0, 0.8))); k.w.shadow(0, 8, 34); const b = Math.abs(Math.sin(t * 7.4)); k.dragon({ ...HAPPY, y: 8.0 + b * 1.6, head: [0.4 + Math.sin(t * 7) * 1.2, 9.6 + b * 2.0, 13.5], hr: [0.22, 0.12 * Math.sin(t * 7), 0.16 * Math.sin(t * 7)], n1: 8, tail: [Math.sin(t * 15) * 8, 7, -15, Math.sin(t * 15 - 0.5) * 15, 10, -20, Math.sin(t * 15 - 1) * 20, 14, -22], fl: [5.6, b * 2.0, 10], fr: [-5.6, (1 - b) * 2.0, 10] }, { cry: 0.8, power: 0.9 }); c.put(c.ohm, 3.0, 28.5, { ry: 3.0, pose: add(A.POSES.shocked, { head: [-0.2, 0, 0] }), expr: 'surprised', t: T }); for (let i = 0; i < 6; i++) fx.dust(86.95 + i * 0.21, i % 2 ? 6 : -6, 0.3, 11, { n: 8, r: 3, life: 0.7, size: 2.2, a: 0.4, seed: i }); k.cam([[0, [8.4, 9.4, 49], [0.4, 8.4, 8], 46], [1.22, [6.4, 9.8, 46], [0.4, 8.6, 8], 45]], { shake: 0.10 * b }); }],
  // the magic sword everybody wanted ...
  ['7c', 88.14, 90.5, (k) => {
    const { c, w, fx, T, t } = k; k.light('gold'); k.face = 0.9; w.sign.visible = false; w.hill.update(30); w.shadow(0, 24, 10); const [x, z] = [G0[0], G0[1] + 1.4]; c.put(c.ohm, x, z, { ry: 0.25, pose: { ...A.POSES.relaxed, head: [-0.38, -0.12, 0], torso: [-0.06, 0, 0] }, expr: 'happy', t: T }); const g = V(x - 1.2, 6.9, z + 0.75); w.sword.at(g, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, T * 1.1, 0.05))); c.reach(c.ohm, 'R', g);
    fx.ray(g.x, g.y + 2.6, g.z - 3, 20, 0.55, T * 0.35, 0xffe9a8); fx.ray(g.x, g.y + 2.6, g.z - 3.2, 14, 0.35, -T * 0.5, 0xbfe8ff, 1); fx.motes(g.x, 5, g.z, { n: 40, area: 9, h: 9 }); fx.star(88.7, g.x + 0.2, g.y + 4.9, g.z + 0.5, { size: 3.6, life: 0.6 }); fx.star(89.7, g.x - 0.3, g.y + 1.0, g.z + 0.6, { size: 3, life: 0.5 });
    k.cam([[0, [-3.8, 3.6, 36.5], [-0.2, 7.6, z], 42], [2.36, [2.4, 3.2, 37.0], [-0.2, 7.9, z], 42]], { e: ease.linear });
  }],
  // ... is really ...
  ['7d1', 90.5, 92.46, (k) => {
    const { c, w, T, t } = k; calm(k, 1); k.face = 0.8; w.shadow(0, 14, 26); const q = P(t, 0.55, 1.5); k.dragon({ ...mixState(GENTLE, { ...GENTLE, y: 6.2, head: [6.5, 12.5, 11], hr: [-0.1, 1.9, 0], wing: 0.5, lift: 0.5, wag: 0.4, blush: 0 }, q), tilt: -0.9, wet: 0.8, smile: 0, jaw: 0.05 }, { x: 1.7 * (1 - q), ry: -0.55 * q });
    c.put(c.ohm, -3.9, 23.5, { ry: lerp(2.0, 2.7, q), pose: add(A.POSES.relaxed, { head: [-0.15, 0.25 * Math.sin(t * 3), 0.12] }), expr: t < 0.8 ? 'neutral' : 'thinking', t: T }); w.sword.inHand(c.handR(c.ohm), 0.5);
    k.cam([[0, [-1.0, 5.6, 45], [0.2, 6.0, 16], 44], [0.6, [-1.0, 5.8, 44.4], [0.2, 6.2, 16], 44], [1.96, [-3.0, 14.5, 43.0], [0.4, 8.8, 10], 44]]);
  }],
  // ... a splinter
  ['7d2', 92.46, 93.78, (k) => {
    const { c, w, fx, T, t } = k; calm(k, 1); k.face = 0.75; w.shadow(0, 4, 18); const pop = P(T, 93.0, 93.2, ease.back); k.dragon({ ...GENTLE, y: 6.2, pitch: 0, head: [5.6, 15.6 + 0.3 * Math.sin(T * 6), 9.4], hr: [-0.75, 2.75, 0.1 * Math.sin(T * 6)], n1: 9, n2: 6, nUp: 1.1, tilt: -1, wet: 1, smile: 0, jaw: 0.08, blush: 0, wag: 0 }, { cry: 0.35, power: 0.5 }); k.bandaid(pop); const b = k.at('back');
    c.put(c.ohm, b.x - 2.9, b.z - 0.4, { y: b.y - 0.5, ry: 1.75, pose: { ...A.POSES.relaxed, head: [0.35, 0.1, 0], shoulderR: [-1.0, 0, 0], elbowR: [-0.5, 0, 0] }, expr: t < 0.35 ? 'surprised' : 'neutral', t: T, idle: 0.6 }); w.sword.inHand(c.handR(c.ohm), -0.5); fx.star(93.02, b.x, b.y + 1.6, b.z, { size: 4, life: 0.35 });
    const u = P(t, 0, 0.18, ease.out); k.cam([[0, [1.5, lerp(39, 36, u), -4.4], [1.3, 8, 5.4], 50], [1.32, [1.4, lerp(37.5, 35, u), -4.0], [1.3, 8, 5.6], 49]], { shake: 0.12 * bump(t, 0, 0.3) });
  }],
  // the snoring at night ...
  ['7e1', 93.78, 95.62, (k) => { const { w, T } = k; k.light('night'); k.mem(); w.shadow(4, 10, 26); w.sword.inHill(0); w.hill.update(-9, { breathe: 0.5 + snore(T + 0.3) * 2.2, t: T }); zzz(k, 93.1, 7.4, 8.6, 19); k.cam([[0, [2.0, 6.4, 52], [5.4, 7.0, 8], 40], [1.84, [5.6, 5.4, 44], [8.6, 6.4, 10], 38]]); }],
  // ... was crying in pain
  ['7e2', 95.62, 96.76, (k) => { const { fx, T, t } = k; k.light('night'); k.mem(); k.face = 1.0; const s = Math.sin(T * 9), { e, c } = eyeView(k, { lid: 0.34 + 0.08 * s, wet: 1, pupil: 0.95, gx: -0.1, gy: -0.1 }, { D: 9.2 - t * 0.8, cry: 0.45, power: 0.42 }); const m = e.clone().lerp(c, 0.35), h = W('s07e', 6); if (T > h - 0.1) fx.text('โอ๊ย...', m.x, m.y + 0.95 + (T - h) * 0.35, m.z, 1.05 * P(T, h - 0.1, h + 0.08, ease.back), { color: '#cfe4ff', stroke: '#26305e', rot: 0.08 }); }],
  // a hundred years of hard pulls
  ['7f1', 96.76, 98.12, (k) => { const { c, w, fx, T, t } = k; k.light('day'); k.mem(); w.shadow(0, 0, 14); const h = 0.5 + 0.5 * Math.sin(t * 9), wob = Math.sin(t * 38) * 0.012; w.sword.inHill(0, wob); k.puller(c.strong, h, { x: 1.35, z: -1.5, wob }); k.puller(c.knight, 1 - h, { x: -1.55, z: 0.2, ry: 1.35, wob }); fx.dust(96.8 + Math.floor(t / 0.35) * 0.35, 1.2, 9.5, -0.6, { n: 8, r: 2.4, life: 0.5, size: 1.2 }); k.cam([[0, [-3.6, 11.0, 16.5], [0.2, 12.6, 0], 40], [1.36, [-2.2, 11.4, 14.0], [0.2, 12.7, 0], 39]], { shake: 0.06 }); }],
  ['7f2', 98.12, 99.4, (k) => { tug(k); k.mem(); const [x, z] = road(63, 5.5), [x1, z1] = road(59.5, 6.5), [lx, lz] = road(40, 0); k.cam([[0, [x, 7.0, z], [lx, 4.6, lz], 38], [1.28, [x1, 6.4, z1], [lx, 4.6, lz], 37]], { shake: 0.05 }); }],
  // the more they pull, the more it hurts
  ['7f3', 99.4, 100.76, (k) => { const { fx, T, t } = k; k.light('day', 'night', 0.35); k.mem(); k.face = 0.8; const p1 = W('s07f', 8), p2 = W('s07f', 10), j = Math.max(Math.exp(-Math.max(0, T - p1) * 6) * (T > p1), Math.exp(-Math.max(0, T - p2) * 3.5) * (T > p2)); const { e, c } = eyeView(k, { lid: lerp(0.22, 0.93, j), wet: 1, pupil: 0.6, gx: 0, gy: 0 }, { D: 9.0 - t * 0.7, cry: 0.3 + 0.7 * j, power: 0.4 + 0.45 * j, shake: 0.05 + 0.3 * j }); const m = e.clone().lerp(c, 0.35); if (T > p2) fx.text('โอ๊ย!!', m.x, m.y + 1.15, m.z, 1.25 * P(T, p2, p2 + 0.12, ease.back), { color: '#ffe14a', stroke: '#5a1020', rot: -0.1 + 0.05 * Math.sin(T * 40) }); }],
  // only Ohm was gentle
  ['7g1', 100.76, 102.1, (k) => { const { w, t, T, fx } = k; k.light('gold'); k.mem(); w.shadow(0, 0, 8); pullOut(k, T, 199, { soft: 0.1 + 0.5 * P(t, 0, 1.3, ease.linear), face: ['thinking', 'surprised'] }); fx.motes(0.6, 11, 0.6, { n: 26, area: 6, h: 6 }); k.cam([[0, [3.6, 12.2, 9.6], [0.7, 12.9, -0.3], 36], [1.34, [2.9, 12.4, 8.6], [0.7, 13.1, -0.3], 35]], { e: ease.linear }); k.dof(V(0.9, 13, -0.4), 0.0014); }],
  ['7g2', 102.1, 103.72, (k) => {
    const { c, w, T, t } = k; calm(k, 1); k.face = 0.85; w.shadow(0, 18, 12); const n = P(t, 0.0, 0.5), rub = Math.sin(t * 7) * n; k.dragon({ ...GENTLE, head: [0.6 + rub * 0.18, 4.5, lerp(8.8, 9.9, n)], hr: [0.02, 0.05 * rub, 0.05 * rub], lid: lerp(0.15, 0.72, P(t, 0.4, 0.8)), smile: 0.95 }); k.bandaid(1); const s = k.at('snout');
    w.deco.visible = false; w.hill.hide(); c.put(c.ohm, s.x - 0.7, s.z + 1.75, { ry: Math.PI + 0.25, pose: { ...A.POSES.relaxed, head: [0.0, 0.1, 0.05 * rub], torso: [0.1, 0, 0] }, expr: 'happy', t: T, idle: 0.6 }); c.reach(c.ohm, 'R', V(s.x - 0.75, s.y + 0.55 + rub * 0.25, s.z + 0.1)); hearts(k, 102.6, s.x + 0.2, s.y + 3.6, s.z);
    k.cam([[0, [-25, 7.6, 17.5], [0.4, 5.7, 15.6], 46], [1.62, [-23, 7.0, 17.5], [0.4, 5.6, 15.8], 45]]);
  }],
];

const SITBY = { ...GENTLE, head: [4.9, 6.4, 12.2], hr: [0.0, -0.12, 0], n1: 8, blush: 0.6, pupil: 0.95 };
const headOf = (k) => { const h = V(); k.c.ohm.root.updateMatrixWorld(true); k.c.ohm.joints.head.getWorldPosition(h); h.y += 0.6; return h; };
const inHandCrown = (k) => { const { c, w } = k, p = V(), q = V(); c.ohm.root.updateMatrixWorld(true); c.handL(c.ohm).getWorldPosition(p); c.handR(c.ohm).getWorldPosition(q); p.lerp(q, 0.5); w.crown.group.visible = true; w.crown.group.position.set(p.x, p.y + 0.02, p.z).add(V(Math.sin(c.ohm.root.rotation.y), 0, Math.cos(c.ohm.root.rotation.y)).multiplyScalar(0.35)); return w.crown.group.position; };
const HOLD = { shoulderL: [-0.42, 0, -0.12], elbowL: [-0.98, 0, 0], shoulderR: [-0.42, 0, 0.12], elbowR: [-0.98, 0, 0] };
export const S8 = [
  ['8a1', 103.72, 105.56, (k) => {
    const { c, w, T, t } = k; calm(k, 1); k.face = 0.85; w.shadow(2, 20, 16); k.dragon({ ...SITBY, hr: [0.06, -0.45, 0.05], head: [4.9, 6.6 + 0.25 * Math.sin(T * 2.5), 12.2] }); k.bandaid(1);
    c.put(c.ohm, -2.0, 25, { ry: 0.12, pose: add({ ...A.POSES.relaxed, ...HOLD }, { head: [0.38 - 0.4 * P(t, 1.1, 1.4), 0.1 * Math.sin(t * 4), 0.1 * Math.sin(t * 3)] }), expr: t < 1.15 ? 'thinking' : 'neutral', t: T }); inHandCrown(k);
    k.cam([[0, [0.6, 5.2, 47.5], [1.0, 5.6, 20], 42], [1.84, [0.2, 5.0, 45.0], [0.9, 5.5, 20], 42]]);
  }],
  // not a king: the crown goes to somebody else
  ['8a2', 105.56, 106.8, (k) => {
    const { c, w, fx, T, t } = k; calm(k, 1); k.face = 0.85; w.shadow(2, 20, 16); const land = 106.3, th = 105.72, sq = bump(T, land, 0.3); k.dragon({ ...SITBY, hr: [0.06 + 0.12 * sq - 0.12 * P(T, 105.8, 106.1) * (T < land), -0.2, 0], gy: T < land ? 0.45 * P(T, 105.75, 105.95) : 0, smile: T > land ? 0.95 : 0.3, blush: T > land ? 1 : 0.3, wag: T > land ? 2.5 : 0.5, y: SITBY.y - 0.4 * sq }); k.bandaid(1);
    const shr = P(T, 106.0, 106.25); c.put(c.ohm, -2.0, 25, { ry: 0.12, pose: T < th ? { ...A.POSES.relaxed, ...HOLD } : A.blendPose({ ...A.POSES.relaxed, shoulderL: [-2.5, 0, 0.3], elbowL: [-0.3, 0, 0], shoulderR: [-2.5, 0, -0.3], elbowR: [-0.3, 0, 0] }, POSE.shrug, shr), expr: T < 106.0 ? 'neutral' : 'happy', t: T, idle: 0.4 });
    const h = k.crownHead().clone(), q1 = w.crown.group.quaternion.clone(); if (T < th) inHandCrown(k), w.crown.group.scale.setScalar(1), w.crown.group.rotation.set(0, 0, 0); else if (T < land) { const u = (T - th) / (land - th), a = V(-2.0, 4.0, 26.4); w.crown.group.position.set(lerp(a.x, h.x, u), lerp(a.y, h.y, u) + 7.5 * 4 * u * (1 - u) * 0.5, lerp(a.z, h.z, u)); w.crown.group.scale.setScalar(lerp(1, 1.9, u)); w.crown.group.rotation.set(u * 12.56, u * 3, 0); } else w.crown.group.quaternion.copy(q1); fx.star(land, h.x + 0.6, h.y + 1.4, h.z + 1.6, { size: 3.4, life: 0.4 });
    k.cam([[0, [0.4, 5.2, 46.5], [1.0, 6.8, 20], 44], [1.24, [0.9, 5.2, 45.0], [1.2, 6.8, 20], 44]]);
  }],
  // a new friend
  ['8b1', 106.8, 107.98, (k) => {
    const { c, w, T, t } = k; calm(k, 1); k.face = 0.9; w.shadow(1, 20, 14); const j = Math.max(0, Math.sin(t * 9)) * 0.12; k.dragon({ ...SITBY, head: [3.7, 5.6 + j, 12.6], hr: [0.04, -0.12, 0.12 * Math.sin(t * 5)], smile: 0.9, blush: 1, jaw: 0.28, wag: 2.2 }); k.bandaid(1); k.crownHead(); c.put(c.ohm, -2.7, 23.4, { ry: 0.12, y: j, pose: add({ ...A.POSES.relaxed, shoulderL: [-0.9, 0, 0.95], elbowL: [-0.4, 0, 0], shoulderR: [-0.25, 0, -2.35], elbowR: [-0.7, 0, -0.25 * Math.sin(t * 14)] }, { torso: [0, 0, -0.08], head: [-0.05, 0, -0.12] }), expr: 'happy', t: T, idle: 0.4 });
    hearts(k, 106.9, 1.6, 8.5, 20, 4); k.cam([[0, [-0.8, 5.0, 45.5], [0.7, 6.0, 20], 40], [1.18, [0.2, 5.0, 43.5], [0.7, 6.0, 20], 40]]);
  }],
  // as big as a house
  ['8b2', 107.98, 109.1, (k) => {
    const { c, w, T, t } = k; k.light('gold', 'sunset', 0.45); w.hill.update(30); w.sign.visible = false; const [x, z] = road(92, 0); w.shadow(x, z, 40); k.dragon({ ...DRAGON.sit, smile: 0.7, blush: 0.8, wag: 2, jaw: 0.2, head: [0, 21.5 + 0.4 * Math.sin(T * 5), 12.5], hr: [0.25, 0.1 * Math.sin(T * 4), 0.1 * Math.sin(T * 4)] }, { x, z, ry: Math.PI + 0.39 }); k.bandaid(1); k.crownHead();
    const [ox, oz] = road(74, -4.4); c.put(c.ohm, ox, oz, { ry: Math.PI + 0.3, pose: { ...A.POSES.relaxed, shoulderL: [-0.2, 0, 2.2 + 0.2 * Math.sin(T * 9)], elbowL: [-0.4, 0, 0] }, expr: 'happy', t: T }); [[c.by.baker, 75, 7.2, 0.3], [c.by.girl, 67.5, 5.0, 0.6], [c.by.oldman, 80, -9.6, -0.4], [c.by.lady, 64.5, -6.0, -0.3]].forEach(([v, d, s, a], i) => { const [px, pz] = road(d, s); c.put(v, px, pz, { ry: a, pose: i % 2 ? 'wave' : 'lookUp', expr: i % 2 ? 'happy' : 'surprised', t: T }); });
    const [cx, cz] = road(36, -2), [dx, dz] = road(33, 1.5); k.cam([[0, [cx, 7.0, cz], [x, 12.0, z], 42], [1.12, [dx, 9.0, dz], [x, 12.6, z], 42]]);
  }],
  // riding home
  ['8c1', 109.1, 110.62, (k) => { const { t, T } = k; k.light('sunset'); k.face = 0.5; const f = k.flight({ ...DRAGON.fly, smile: 0.6, jaw: 0.25, blush: 0.5 }, { roll: 0.05 * Math.sin(T * 2) }); k.bandaid(1); k.crownHead(); k.ride({ ...POSE.ride, shoulderL: [-0.2, 0, 2.5], shoulderR: [-0.2, 0, -2.5], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0] }, 'happy'); k.cam([[0, f.arr(32, 16, 84), f.arr(0, 3, 6), 44], [1.52, f.arr(22, -2, 66), f.arr(0, 5, 6), 44]]); }],
  ['8c2', 110.62, 112.25, (k) => { const { t, T } = k; k.light('sunset'); k.face = 1.05; const f = k.flight({ ...DRAGON.fly, smile: 0.7, jaw: 0.2, blush: 0.5 }, { roll: 0.05 * Math.sin(T * 2) }); k.bandaid(1); k.crownHead(); const s = Math.sin(T * 6) * 0.12; k.ride({ ...POSE.ride, shoulderL: [-0.2, 0, 2.45 + s], shoulderR: [-0.2, 0, -2.45 + s], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [-0.12, 0.25, 0] }, 'happy'); k.cam([[0, f.arr(12.5, 9.5, 22.5), f.arr(0.6, 7.0, 6.0), 40], [1.63, f.arr(9.5, 8.6, 19.5), f.arr(0.4, 7.2, 6.4), 38]]); void t; }],
  // wait, why is it flying crooked?
  ['8d1', 112.25, 113.56, (k) => { const { t, T } = k; k.light('sunset'); k.face = 0.85; const r = 0.42 * P(t, 0.1, 0.9), f = k.flight({ ...DRAGON.fly, smile: 0.1, tilt: -0.5 }, { roll: r + 0.05 * Math.sin(T * 7) }); k.bandaid(1); k.crownHead(); k.ride({ ...POSE.ride, head: [0.0, 0.35 * Math.sin(t * 4), -r * 0.7], torso: [0.05, 0, -r * 0.5] }, t < 0.45 ? 'happy' : 'surprised'); const h = headOf(k); k.cam([[0, f.arr(6.5, 9.6, 21.0), [h.x, h.y - 0.9, h.z], 38], [1.31, f.arr(2.4, 10.4, 20.2), [h.x, h.y - 0.9, h.z], 38]]); }],
  ['8d2', 113.56, 114.92, (k) => { const { t, T } = k; k.light('sunset'); k.face = 0.5; const r = 0.5 + 0.1 * Math.sin(t * 8), f = k.flight({ ...DRAGON.fly, tilt: -0.7, jaw: 0.15, flap: 0.7, tail: [Math.sin(t * 9) * 2, 0.6, -18, Math.sin(t * 9 - 0.6) * 4, 0.2, -25, Math.sin(t * 9 - 1.2) * 6, 1.2, -32] }, { roll: r, bob: 2 }); k.bandaid(1); k.crownHead(); k.rumpSword(); k.ride({ ...POSE.ride, torso: [0.3, 0, -0.4], head: [-0.2, 0, -0.2], shoulderL: [-1.0, 0, 0.6 + 0.4 * Math.sin(T * 12)] }, 'scared'); k.cam([[0, f.arr(-10, 20, 92), f.arr(0, 3, 6), 44], [1.36, f.arr(4, 17, 84), f.arr(0, 3, 6), 44]], { e: ease.linear }); }],
  // aha ...
  ['8e1', 114.92, 116.24, (k) => { const { t, T } = k; k.light('sunset'); k.face = 0.85; const f = k.flight({ ...DRAGON.fly, tilt: -0.6 }, { roll: 0.36 + 0.05 * Math.sin(T * 7) }), l = P(t, 0.15, 0.6); k.bandaid(1); k.crownHead(); k.rumpSword(); k.ride({ ...POSE.ride, torso: [0.05, 0.75 * l, -0.2], head: [0.1, 0.95 * l, -0.1], shoulderL: [-0.4, 0, 0.5 * l] }, T > 115.65 ? 'surprised' : 'thinking'); const h = headOf(k), sp = k.w.sword2.group.position, m = h.clone().lerp(sp, 0.42 * l); k.cam([[0, f.arr(2.4, 11.0, 20.0), [m.x, m.y - 0.6, m.z], 40], [1.32, f.arr(3.4, 12.6, 20.4), [m.x, m.y - 0.6, m.z], 42]]); }],
  // ... its behind has another one!
  ['8e2', 116.24, 118.4, (k) => {
    const { fx, t, T } = k; k.light('sunset'); k.face = 0.8; const hit = W('s08e', 5), f = k.flight({ ...DRAGON.fly, tilt: -0.8, tail: [Math.sin(t * 6) * 1.2 - 2, 0.4, -18, -4, -0.6, -25, -7, 0, -31] }, { roll: 0.3 + 0.04 * Math.sin(T * 6) }); k.bandaid(1); k.crownHead(); const s = k.rumpSword(); k.ride({ ...POSE.ride, torso: [0.1, 1.0, -0.1], head: [0.15, 1.15, 0], shoulderL: [-1.3, 0.2, 0.5], elbowL: [-0.1, 0, 0] }, 'surprised'); const p = s.p, a = P(t, 0, 0.95), z = P(T, hit - 0.12, hit + 0.12, ease.out);
    fx.star(hit, p.x, p.y + 0.6, p.z, { size: 5, life: 0.5 }); fx.star(116.9, p.x, p.y, p.z, { size: 3, life: 0.4 }); const bk = f.W(-2, 8, 2); if (z > 0) fx.ray(bk.x, p.y, bk.z, 18, 0.45 * z, T * 0.4, 0xffd0a0); const e = f.W(lerp(4.5, 7.6, a), lerp(15.5, 11.2 - 1.8 * z, a), lerp(-37, -24.5 + 4.4 * z, a)), l = p.clone().add(V(0, lerp(0.6, -0.2, z), 0)); k.cam([[0, [e.x, e.y, e.z], [l.x, l.y, l.z], 40 - 4 * z], [9, [e.x, e.y, e.z], [l.x, l.y, l.z], 40 - 4 * z]], { shake: 0.08 * bump(T, hit, 0.3) });
  }],
  // who volunteers?
  ['8f1', 118.4, 119.96, (k) => { const { t, T } = k; k.light('sunset'); k.face = 0.95; const f = k.flight({ ...DRAGON.fly, tilt: -1, wet: 1, pupil: 1, head: [1.0, 5.2 + 0.25 * Math.sin(T * 4), 20.5], hr: [-0.3, 0.14 + 0.05 * Math.sin(T * 3), 0.2 * Math.sin(T * 3.4)], jaw: 0.0, smile: 0.0 }, { roll: 0.08 }); k.bandaid(1); k.crownHead(); k.rumpSword(); k.ride({ ...POSE.ride, torso: [0, 0.7, 0], head: [0, 0.35, 0.06 * Math.sin(T * 6)], shoulderR: [-1.2, 0, 0.3], elbowR: [-0.5, 0, 0], shoulderL: [-0.9, 0, 1.2], elbowL: [-0.4, 0, 0] }, 'neutral'); k.cam([[0, f.arr(6.5, 17.5, 46), f.arr(0.6, 7.6, 17), 40], [1.56, f.arr(5.0, 16.5, 43), f.arr(0.6, 7.6, 17), 40]]); void t; }],
  ['8f2', 119.96, 121.04, (k) => { const { t, T } = k; k.light('sunset'); k.face = 1.0; const f = k.flight({ ...DRAGON.fly, tilt: -0.6, smile: 0.5 }, { roll: 0.08 }); k.bandaid(1); k.crownHead(); const q = P(t, 0, 0.18, ease.back); k.ride({ ...POSE.ride, torso: [0, 0.55, 0], head: [0, 0.3, 0], shoulderL: [-1.5 * q - 0.2, 0.35, 0.1], elbowL: [-0.12, 0, 0], shoulderR: [-0.6, 0, -0.5], elbowR: [-1.3, 0, 0] }, 'happy'); const h = headOf(k), cp = f.W(lerp(11.5, 10.0, P(t, 0, 1.08)), 9.0, lerp(20.0, 18.2, P(t, 0, 1.08))), sh = V(); k.c.ohm.joints.shoulderL.getWorldPosition(sh); k.c.reach(k.c.ohm, 'L', sh.clone().lerp(sh.clone().add(cp.clone().add(V(0, -1.0, 0)).sub(sh).normalize().multiplyScalar(2.03)), 0.35 + 0.65 * q)); k.cam([[0, [cp.x, cp.y, cp.z], [h.x, h.y - 0.9, h.z], 36], [9, [cp.x, cp.y, cp.z], [h.x, h.y - 0.9, h.z], 36]]); void T; }],
  // back to where it began: a sword nobody has pulled out yet
  ['8f3', 121.04, 121.7, (k) => { const { fx, t, T } = k; k.light('sunset'); k.face = 0.8; const f = k.flight({ ...DRAGON.fly, tail: [-3, 0.4, -18, -6, -0.6, -25, -9, 0, -31] }, { roll: 0.1 }); k.bandaid(1); const { p } = k.rumpSword(), o = f.W(1, 0, 0).sub(f.D); const bk = f.W(-2, 8, 2); fx.ray(bk.x, p.y, bk.z, 18, 0.45, T * 0.4, 0xffe0b0); fx.star(121.2, p.x, p.y + 0.4, p.z, { size: 3.4, life: 0.45 }); const e = f.W(8.6, 8.2, -19.6 + t * 1.6); k.cam([[0, [e.x, e.y, e.z], [p.x, p.y - 0.7, p.z], 38], [9, [e.x, e.y, e.z], [p.x, p.y - 0.7, p.z], 38]]); void o; }],
];
void clamp01; void hillY; void ROAD;
