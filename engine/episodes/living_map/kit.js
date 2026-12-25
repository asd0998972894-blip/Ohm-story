// Small tools used by every scene of this episode: value tracks, camera rig, Ohm as an actor, arm IK, and the lighting looks.
// Everything is a pure function of time, so any frame can be drawn in any order.
import * as THREE from 'three';
import * as F from '../../lib/floatworld.js';
import { createPerson, contactShadows } from '../../lib/townsfolk.js';
import { addPose, blendPose, idle, walk, clamp01, isBlinking, POSES } from '../../lib/actions.js';
import { rng } from '../../lib/stage.js';

export { addPose, blendPose, idle, walk, clamp01, POSES, rng, contactShadows };
export const PI = Math.PI;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const mix = (a, b, k) => a + (b - a) * k;
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const E = { lin: (x) => x, in: (x) => x * x * x, in2: (x) => x * x, out: (x) => 1 - Math.pow(1 - x, 3), out5: (x) => 1 - Math.pow(1 - x, 5), io: (x) => x * x * (3 - 2 * x), back: (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2) };
// value tracks: num([[t, value | [..], ease?], ...], t) interpolates, pick([[t, anything], ...], t) steps
export function num(tr, t, e = E.io) { if (t <= tr[0][0]) return tr[0][1]; for (let i = 0; i < tr.length - 1; i++) { const [a, va] = tr[i], [b, vb, f] = tr[i + 1]; if (t <= b) { const k = (f || e)(clamp01((t - a) / (b - a || 1))); return Array.isArray(va) ? va.map((x, j) => x + (vb[j] - x) * k) : va + (vb - va) * k; } } return tr[tr.length - 1][1]; }
export const pick = (tr, t) => { let v = tr[0][1]; for (const [a, x] of tr) if (t >= a) v = x; return v; };
export const pop = (t, t0, d = 0.35) => (t <= t0 ? 0 : E.back(clamp01((t - t0) / d)));                         // grows from nothing with a little overshoot
export const HOP = (t, t0, h, d) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : 4 * h * u * (1 - u); };
export const wob = (t, f = 1, p = 0) => Math.sin(t * f * 2 * PI + p);
export const steps = (d, { run = false, amount = 1, stride = run ? 9 : 5.1 } = {}) => walk(d / stride, { speed: 1, run, amount });
export const dist = (camera, p) => camera.position.distanceTo(Array.isArray(p) ? V(...p) : p);
export const kick = (t, t0, k = 1, d = 7) => (t < t0 ? 0 : k * Math.exp(-(t - t0) * d));                      // one hit that dies away
export const boil = (t, f = 8) => Math.floor(t * f);                                                          // hand-drawn things change a little 8 times a second

// ---------- camera ----------
// keys: [[t, { p: [x,y,z], l: [x,y,z], f: fov, r: roll }, ease?], ...] with a little hand-held life on top
export function rig(camera, keys, t, { ease = E.io, shake = 0, near = 0.3, life = 1 } = {}) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], k = a === b ? 0 : (b[2] || ease)(clamp01((t - a[0]) / (b[0] - a[0] || 1))), A = a[1], B = b[1], m = (x, y) => x + (y - x) * k;
  const n = (s, f) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.3 + s * 1.7) * 0.4, d = Math.hypot(A.p[0] - A.l[0], A.p[1] - A.l[1], A.p[2] - A.l[2]) * 0.0022 * life;
  camera.position.set(m(A.p[0], B.p[0]) + n(1, 0.9) * d + n(5, 31) * shake, m(A.p[1], B.p[1]) + n(2, 1.1) * d + n(6, 37) * shake, m(A.p[2], B.p[2]) + n(8, 27) * shake * 0.5); camera.fov = m(A.f ?? 35, B.f ?? 35); camera.near = near; camera.updateProjectionMatrix();
  camera.lookAt(m(A.l[0], B.l[0]) + n(3, 0.8) * d, m(A.l[1], B.l[1]) + n(4, 1.0) * d, m(A.l[2], B.l[2])); camera.rotateZ(m(A.r ?? 0, B.r ?? 0) + n(7, 0.7) * 0.0022 * life + n(9, 29) * shake * 0.03); camera.updateMatrixWorld(true);
}

// for the keep option of the jungle: no plants close to these spots (where the cameras stand or fly)
export const clearOf = (pts, also = () => true) => (x, z, k) => also(x, z, k) && !pts.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + (k === 'trunk' ? 2.4 : k === 'banana' ? 5.5 : k === 'bush' ? 3 : 1));

// ---------- people ----------
export const makePerson = (o) => createPerson({ hat: 'none', scarf: false, gloves: false, ...o });
// Ohm in a scene. place() puts him on the ground, air() turns him freely around the middle of his body.
export function ohmActor(ctx, cs = null, groundAt = () => 0) {
  const ohm = ctx.createOhm({ watch: false }), v = V(); ctx.scene.add(ohm.root); const J = ohm.joints, world = (j, x, y, z) => { ohm.root.updateMatrixWorld(true); return V(x, y, z).applyMatrix4(j.matrixWorld); };
  return { ...ohm, ohm,
    place(t, x, z, ry, pose, expr = 'neutral', { y = 0, blink = true, shadow = 3.7, rx = 0, rz = 0, s = 1 } = {}) { ohm.root.scale.setScalar(s); ohm.root.rotation.set(rx, ry, rz, 'YXZ'); ohm.root.position.set(x, y, z); ohm.setPose(pose); ohm.setExpression(expr, blink && isBlinking(t)); const g = groundAt(x, z); if (cs) cs.set(0, x, z, shadow * s, Math.max(0, y - g), 0.1 + g); },
    air(t, at, rx, ry, rz, pose, expr = 'surprised', { h = 3.2, blink = true, s = 1 } = {}) { ohm.root.scale.setScalar(s); F.placeInAir(ohm.root, at, rx, ry, rz, h * s); ohm.setPose(pose); ohm.setExpression(expr, blink && isBlinking(t)); if (cs) cs.set(0, at.x, at.z, 3.7, Math.max(0, at.y - h - groundAt(at.x, at.z)), 0.1 + groundAt(at.x, at.z)); },
    hide() { ohm.root.position.set(0, -500, 0); if (cs) cs.set(0, 0, 0, 0.01, 99); },
    headAt: (y = 0.6, z = 0, x = 0) => world(J.head, x, y, z), handR: (y = -1.2, z = 0.1, x = 0) => world(J.elbowR, x, y, z), handL: (y = -1.2, z = 0.1, x = 0) => world(J.elbowL, x, y, z), chest: (x = 0, y = 1.4, z = 1) => world(J.torso, x, y, z) };
}
export const personAt = (P, j, x, y, z) => { P.root.updateMatrixWorld(true); return V(x, y, z).applyMatrix4(P.joints[j].matrixWorld); };
export const kidHand = (P, s = 'R', y = -0.9) => personAt(P, 'elbow' + s, 0, y, 0.06);
export function stand(P, t, x, z, ry, pose, expr = 'smile', { y = 0, rx = 0, rz = 0 } = {}) { P.root.rotation.set(rx, ry, rz, 'YXZ'); P.root.position.set(x, y, z); P.setPose(pose); P.setExpression(expr); }
export const KID_HAND = 0.8;                                                                              // palm distance for townsfolk arms
// Bend an arm so that the hand is exactly at a world point (hand = distance elbow to palm in the body's own size; pole = where the elbow points).
export function reach(J, side, target, { hand = 1.12, pole = [side === 'L' ? 0.5 : -0.5, -0.6, -1], k = 1 } = {}) {
  const sh = J['shoulder' + side], el = J['elbow' + side], q0 = sh.quaternion.clone(), e0 = el.quaternion.clone(); sh.parent.updateWorldMatrix(true, false); const D = sh.parent.worldToLocal(target.clone()).sub(sh.position), L1 = -el.position.y, L2 = hand, d = Math.min(L1 + L2 - 0.002, Math.max(Math.abs(L1 - L2) + 0.02, D.length())); D.normalize();
  const P = V(...pole); P.addScaledVector(D, -P.dot(D)).normalize(); const c = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), En = D.clone().multiplyScalar(c * L1).addScaledVector(P, Math.sqrt(1 - c * c) * L1), a = En.clone().normalize(), Fd = D.clone().multiplyScalar(d).sub(En).normalize(), y = a.clone().negate(), z = P.clone().negate().addScaledVector(a, P.dot(a)).normalize(), x = V().crossVectors(y, z);
  sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); el.rotation.set(-Math.acos(Math.max(-1, Math.min(1, Fd.dot(a)))), 0, 0); if (k < 1) { sh.quaternion.slerpQuaternions(q0, sh.quaternion.clone(), k); el.quaternion.slerpQuaternions(e0, el.quaternion.clone(), k); } sh.updateMatrixWorld(true);
}

// ---------- light looks ----------
export const LOOK = {                                                                                      // key colour + strength, sky light, ground light, rim, fill, fog, exposure, grade
  room: { key: [0xffe6bc, 3.2], hemi: [0xdce8ff, 0xc8946a, 1.08], rim: [0xffffff, 0.7], fill: [0xb8c8ff, 0.5], fog: [0xf4e8d8, 0.0008], exp: 0.94, tint: [1.02, 1.0, 0.97], sat: 1.28, con: 1.17, lift: [0.008, 0.007, 0.018], bloom: 0.3, vig: 0.36 },
  gold: { key: [0xffe2a6, 3.0], hemi: [0xe2ecc0, 0x4a7440, 0.92], rim: [0xfff2c8, 1.5], fill: [0x8ab8e0, 0.7], fog: [0xd6cc82, 0.0082], exp: 0.94, tint: [1.0, 1.0, 0.98], sat: 1.22, con: 1.18, lift: [0.012, 0.016, 0.024], bloom: 0.34, vig: 0.4 },
  late: { key: [0xffb25c, 3.3], hemi: [0xf0d0a0, 0x486a48, 0.9], rim: [0xffc070, 2.3], fill: [0x8a9ce0, 0.95], fog: [0xe2a05a, 0.0095], exp: 0.95, tint: [1.0, 0.99, 0.97], sat: 1.18, con: 1.18, lift: [0.016, 0.012, 0.03], bloom: 0.4, vig: 0.44 },
  crimson: { key: [0xff9458, 3.0], hemi: [0xc8a29a, 0x3f4450, 0.9], rim: [0xff9464, 2.4], fill: [0x7a90d8, 1.0], fog: [0xb45a44, 0.0095], exp: 0.98, tint: [1.0, 0.98, 1.0], sat: 1.12, con: 1.16, lift: [0.02, 0.01, 0.036], bloom: 0.46, vig: 0.48 },
  ink: { key: [0x7a8cff, 1.0], hemi: [0x4a5ab8, 0x15152c, 0.85], rim: [0x8aa0ff, 1.8], fill: [0x4a5490, 0.4], fog: [0x10163a, 0.013], exp: 1.05, tint: [0.96, 0.98, 1.08], sat: 1.12, con: 1.12, lift: [0.01, 0.012, 0.034], bloom: 0.62, vig: 0.5 },
  hall: { key: [0xffdf9c, 4.6], hemi: [0x5c98a8, 0x2c2a26, 0.55], rim: [0x8ad8e8, 1.1], fill: [0x5a86b8, 0.3], fog: [0x16302f, 0.0105], exp: 1.05, tint: [1.0, 1.0, 1.0], sat: 1.24, con: 1.18, lift: [0.006, 0.014, 0.026], bloom: 0.5, vig: 0.5 },
};
// L.set('gold', 'late', 0.4) mixes two looks; L.focus(x, z, r) aims the shadow light at what the camera shows
export function lighting(ctx, post, kdir = [0.4, 0.75, 0.5]) {
  const { scene, lights, stage } = ctx, { key, hemi, rim, fill } = lights, c = new THREE.Color(); scene.fog = new THREE.FogExp2(0xffffff, 0.001); scene.add(key.target); stage.camera.far = 4000; Object.assign(key.shadow, { bias: -0.0006, normalBias: 0.03, radius: 3 }); key.shadow.mapSize.set(2048, 2048);
  const mc = (o, a, b, k) => o.set(a).lerp(c.set(b), k), u = post.u;
  return { lights, kdir,
    set(a = 'gold', b = a, k = 0, { dim = 1, exp = 1, key: kk = 1, fog = 1 } = {}) { const A = LOOK[a], B = LOOK[b], m = (x, y) => x + (y - x) * k; mc(key.color, A.key[0], B.key[0], k); key.intensity = m(A.key[1], B.key[1]) * dim * kk; mc(hemi.color, A.hemi[0], B.hemi[0], k); mc(hemi.groundColor, A.hemi[1], B.hemi[1], k); hemi.intensity = m(A.hemi[2], B.hemi[2]) * dim; mc(rim.color, A.rim[0], B.rim[0], k); rim.intensity = m(A.rim[1], B.rim[1]) * dim; mc(fill.color, A.fill[0], B.fill[0], k); fill.intensity = m(A.fill[1], B.fill[1]) * dim; mc(scene.fog.color, A.fog[0], B.fog[0], k); scene.fog.density = m(A.fog[1], B.fog[1]) * fog;
      u.exposure.value = m(A.exp, B.exp) * exp; u.tint.value.set(...[0, 1, 2].map((i) => m(A.tint[i], B.tint[i]))); u.sat.value = m(A.sat, B.sat); u.contrast.value = m(A.con, B.con); u.lift.value.set(...[0, 1, 2].map((i) => m(A.lift[i], B.lift[i]))); u.bloom.value = m(A.bloom, B.bloom); u.vig.value = m(A.vig, B.vig); },
    rimFrom(x, y, z) { rim.position.set(x, y, z); }, fillFrom(x, y, z) { fill.position.set(x, y, z); },
    focus(x, z, r = 40, { y = 0, dir = kdir, h = 60 } = {}) { const d = V(...dir).normalize().multiplyScalar(110); key.target.position.set(x, y, z); key.position.set(x + d.x, y + d.y, z + d.z); key.target.updateMatrixWorld(); const s = key.shadow.camera; Object.assign(s, { left: -r, bottom: -r, right: r, top: r, near: Math.max(1, 110 - h - r), far: 110 + r + 40 }); s.updateProjectionMatrix(); },
  };
}
