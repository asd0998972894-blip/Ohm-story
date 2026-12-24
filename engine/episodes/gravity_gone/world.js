// The two places of this episode and everyone in them: the main street, and the hill with the old tree.
// Everything is a pure function of time. "up" says how far things have left the ground (0 = normal day, 1 = the whole town floats).
//   const W = createStreet(ctx, { people: [...], houses: true });   W.update(t, { up: 0.6 });
//   const H = createHill(ctx, { mode: 'dusk' });                    H.update(t, { glow: 0.5 });
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import * as F from '../../lib/floatworld.js';
import { bench } from '../../lib/clocktown.js';
import { createPerson, contactShadows } from '../../lib/townsfolk.js';
import { addPose, blendPose, idle, walk, clamp01, isBlinking } from '../../lib/actions.js';
import { rng } from '../../lib/stage.js';
import { createPost } from './post.js';

export const PI = Math.PI;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const mix = (a, b, k) => a + (b - a) * k;
export const E = { lin: (x) => x, in: (x) => x * x * x, in2: (x) => x * x, out: (x) => 1 - Math.pow(1 - x, 3), io: (x) => x * x * (3 - 2 * x), back: (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2) };
// value tracks: num([[t, value | [..], ease?], ...], t) interpolates, pick([[t, anything], ...], t) steps
export function num(tr, t, e = E.io) { if (t <= tr[0][0]) return tr[0][1]; for (let i = 0; i < tr.length - 1; i++) { const [a, va] = tr[i], [b, vb, f] = tr[i + 1]; if (t <= b) { const k = (f || e)(clamp01((t - a) / (b - a || 1))); return Array.isArray(va) ? va.map((x, j) => x + (vb[j] - x) * k) : va + (vb - va) * k; } } return tr[tr.length - 1][1]; }
export const pick = (tr, t) => { let v = tr[0][1]; for (const [a, x] of tr) if (t >= a) v = x; return v; };
export const HOP = (t, t0, h, d) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : 4 * h * u * (1 - u); };
export const wob = (t, f = 1, p = 0) => Math.sin(t * f * 2 * PI + p);
export const steps = (d, { run = false, amount = 1, stride = run ? 9 : 5.1 } = {}) => walk(d / stride, { speed: 1, run, amount });
export const dist = (camera, p) => camera.position.distanceTo(Array.isArray(p) ? V(...p) : p);
// one hit that dies away: camera shake after a landing, a kick, a snap
export const kick = (t, t0, k = 1, d = 7) => (t < t0 ? 0 : k * Math.exp(-(t - t0) * d));

// ---------- camera ----------
// keys: [[t, { p: [x,y,z], l: [x,y,z], f: fov, r: roll }, ease?], ...] with a little hand-held life on top
export function rig(camera, keys, t, { ease = E.io, shake = 0, near = 0.3, life = 1 } = {}) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], k = a === b ? 0 : (b[2] || ease)(clamp01((t - a[0]) / (b[0] - a[0] || 1))), A = a[1], B = b[1], m = (x, y) => x + (y - x) * k;
  const n = (s, f) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.3 + s * 1.7) * 0.4, d = Math.hypot(A.p[0] - A.l[0], A.p[1] - A.l[1], A.p[2] - A.l[2]) * 0.0022 * life;
  camera.position.set(m(A.p[0], B.p[0]) + n(1, 0.9) * d + n(5, 31) * shake, m(A.p[1], B.p[1]) + n(2, 1.1) * d + n(6, 37) * shake, m(A.p[2], B.p[2]) + n(8, 27) * shake * 0.5); camera.fov = m(A.f ?? 35, B.f ?? 35); camera.near = near; camera.updateProjectionMatrix();
  camera.lookAt(m(A.l[0], B.l[0]) + n(3, 0.8) * d, m(A.l[1], B.l[1]) + n(4, 1.0) * d, m(A.l[2], B.l[2])); camera.rotateZ(m(A.r ?? 0, B.r ?? 0) + n(7, 0.7) * 0.0022 * life + n(9, 29) * shake * 0.03); camera.updateMatrixWorld(true);
}

// ---------- the cast ----------
export const WHO = {
  girl: { seed: 5, kid: true, female: true, detail: true, skin: 0xffd9b8, hair: 'pigtails', hairColor: 0x8a4a24, hat: 'none', top: 'dress', topColor: 0xffc42e, bottomColor: 0xf4f0ea, accent: 0xff5a4a, shoes: 0xe0453a, scarf: false, gloves: false, wide: 1 },
  uncle: { seed: 9, female: false, detail: true, skin: 0xf3c9a4, hair: 'bald', hairColor: 0x6a5a50, hat: 'none', top: 'sweater', topColor: 0x2a9d8f, bottomColor: 0x5a4636, accent: 0xfff0d0, scarf: false, wide: 1.18, gloves: false },
};
export const makePerson = (o) => createPerson({ hat: 'none', scarf: false, gloves: false, ...o });
// Ohm in a scene. place() puts him on the ground, air() turns him freely around the middle of his body.
export function ohmActor(ctx, W = null) {
  const ohm = ctx.createOhm({ watch: false }), v = V(); ctx.scene.add(ohm.root); const J = ohm.joints, world = (j, x, y, z) => { ohm.root.updateMatrixWorld(true); return V(x, y, z).applyMatrix4(j.matrixWorld); };
  return { ...ohm, ohm,
    place(t, x, z, ry, pose, expr = 'neutral', { y = 0, blink = true, shadow = 3.7, rx = 0, rz = 0 } = {}) { ohm.root.rotation.set(rx, ry, rz, 'YXZ'); ohm.root.position.set(x, y, z); ohm.setPose(pose); ohm.setExpression(expr, blink && isBlinking(t)); if (W) W.cs.set(0, x, z, shadow, y - (W.groundAt?.(x, z) ?? 0), 0.1 + (W.groundAt?.(x, z) ?? 0)); },
    air(t, at, rx, ry, rz, pose, expr = 'surprised', { h = 3.2, blink = true } = {}) { F.placeInAir(ohm.root, at, rx, ry, rz, h); ohm.setPose(pose); ohm.setExpression(expr, blink && isBlinking(t)); if (W) W.cs.set(0, at.x, at.z, 3.7, at.y - h); },
    headAt: (y = 0.6, z = 0, x = 0) => world(J.head, x, y, z), handR: (y = -1.2, z = 0.1, x = 0) => world(J.elbowR, x, y, z), handL: (y = -1.2, z = 0.1, x = 0) => world(J.elbowL, x, y, z), pocketR: (x = -0.62) => world(J.hipR, x, -0.6, 0.05), pocketL: (x = 0.62) => world(J.hipL, x, -0.6, 0.05), footR: (y = 0.1) => world(J.footR, 0, y, 0), footL: (y = 0.1) => world(J.footL, 0, y, 0) };
}
// a see-through golden copy of Ohm: what would happen if...
export function ghostOhm(ctx) {
  const o = ctx.createOhm({ watch: false }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { k: { value: 1 }, c: { value: new THREE.Color(1.5, 0.95, 0.32) } }, vertexShader: 'varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float k; uniform vec3 c; varying vec3 vN, vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(c * (0.55 + 1.1 * f), k * (0.26 + 0.6 * f)); }' }); o.root.traverse((q) => { if (q.isMesh) { q.castShadow = false; if (q.material?.map && q.material.transparent) q.renderOrder = 4; else { q.material = m; q.renderOrder = 3; } } }); ctx.scene.add(o.root); return { ...o, ohm: o, set: (k) => { m.uniforms.k.value = k; o.root.visible = k > 0.01; } };
}
export const personAt = (P, j, x, y, z) => { P.root.updateMatrixWorld(true); return V(x, y, z).applyMatrix4(P.joints[j].matrixWorld); };
export const kidHand = (P, s = 'R', y = -0.9) => personAt(P, 'elbow' + s, 0, y, 0.06);
export function stand(P, t, x, z, ry, pose, expr = 'smile', { y = 0, rx = 0, rz = 0 } = {}) { P.root.rotation.set(rx, ry, rz, 'YXZ'); P.root.position.set(x, y, z); P.setPose(pose); P.setExpression(expr); }
export function hover(P, at, rx, ry, rz, pose, expr = 'wow') { F.placeInAir(P.root, at, rx, ry, rz, (P.kid ? 2.9 : 3.0) * P.scale); P.setPose(pose); P.setExpression(expr); }

// Bend an arm so that the hand is exactly at a world point (hand = distance elbow to palm in the body's own size; pole = where the elbow points).
export function reach(J, side, target, { hand = 1.12, pole = [side === 'L' ? 0.5 : -0.5, -0.6, -1], k = 1 } = {}) {
  const sh = J['shoulder' + side], el = J['elbow' + side], q0 = sh.quaternion.clone(), e0 = el.quaternion.clone(); sh.parent.updateWorldMatrix(true, false); const D = sh.parent.worldToLocal(target.clone()).sub(sh.position), L1 = -el.position.y, L2 = hand, d = Math.min(L1 + L2 - 0.002, Math.max(Math.abs(L1 - L2) + 0.02, D.length())); D.normalize();
  const P = V(...pole); P.addScaledVector(D, -P.dot(D)).normalize(); const c = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), En = D.clone().multiplyScalar(c * L1).addScaledVector(P, Math.sqrt(1 - c * c) * L1), a = En.clone().normalize(), Fd = D.clone().multiplyScalar(d).sub(En).normalize(), y = a.clone().negate(), z = P.clone().negate().addScaledVector(a, P.dot(a)).normalize(), x = V().crossVectors(y, z);
  sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); el.rotation.set(-Math.acos(Math.max(-1, Math.min(1, Fd.dot(a)))), 0, 0); if (k < 1) { sh.quaternion.slerpQuaternions(q0, sh.quaternion.clone(), k); el.quaternion.slerpQuaternions(e0, el.quaternion.clone(), k); } sh.updateMatrixWorld(true);
}
export const KID_HAND = 0.8;                                                                              // palm distance for townsfolk arms

// ---------- lights ----------
const LOOK = {                                                                                             // key colour + strength, sky light, ground light, rim, fill, fog, exposure, grade
  day: { key: [0xfff0d0, 3.3], hemi: [0xcfe8ff, 0x7fae60, 1.35], rim: [0xffffff, 1.1], fill: [0xa8c8ff, 0.5], fog: [0xbfe2ff, 0.0011], exp: 1.0, tint: [1.0, 1.0, 1.0], sat: 1.24, con: 1.1, lift: [0.01, 0.012, 0.03], bloom: 0.3, vig: 0.3 },
  dusk: { key: [0xffa250, 3.7], hemi: [0xffc4a0, 0x6a5a50, 1.5], rim: [0xff9a70, 2.2], fill: [0x9a8ad0, 1.15], fog: [0xf0a07a, 0.0013], exp: 1.05, tint: [1.03, 0.99, 0.95], sat: 1.2, con: 1.1, lift: [0.02, 0.012, 0.035], bloom: 0.42, vig: 0.4 },
  storm: { key: [0xffb478, 2.7], hemi: [0xb8b4f0, 0x5a6a50, 1.15], rim: [0xb8a0ff, 2.0], fill: [0x8080c0, 0.8], fog: [0xb890a8, 0.0012], exp: 1.05, tint: [1.0, 0.98, 1.02], sat: 1.22, con: 1.12, lift: [0.016, 0.01, 0.04], bloom: 0.46, vig: 0.44 },
  night: { key: [0x8aa0ff, 0.16], hemi: [0x5a68b0, 0x14142a, 0.2], rim: [0x7a8aff, 0.35], fill: [0x4a5490, 0.14], fog: [0x0a0c20, 0.002], exp: 1.1, tint: [1.0, 0.98, 1.02], sat: 1.15, con: 1.08, lift: [0.008, 0.009, 0.022], bloom: 0.6, vig: 0.45 },
};
function lighting(ctx, post, kdir) {
  const { scene, lights, stage } = ctx, { key, hemi, rim, fill } = lights, c = new THREE.Color(); scene.fog = new THREE.FogExp2(0xffffff, 0.001); scene.add(key.target); stage.camera.far = 4000; Object.assign(key.shadow, { bias: -0.0006, normalBias: 0.03, radius: 3 }); key.shadow.mapSize.set(2048, 2048);
  const mc = (o, a, b, k) => o.set(a).lerp(c.set(b), k), u = post.u;
  return {
    set(a = 'day', b = a, k = 0, { dim = 1, exp = 1 } = {}) { const A = LOOK[a], B = LOOK[b], m = (x, y) => x + (y - x) * k; mc(key.color, A.key[0], B.key[0], k); key.intensity = m(A.key[1], B.key[1]) * dim; mc(hemi.color, A.hemi[0], B.hemi[0], k); mc(hemi.groundColor, A.hemi[1], B.hemi[1], k); hemi.intensity = m(A.hemi[2], B.hemi[2]) * dim; mc(rim.color, A.rim[0], B.rim[0], k); rim.intensity = m(A.rim[1], B.rim[1]) * dim; mc(fill.color, A.fill[0], B.fill[0], k); fill.intensity = m(A.fill[1], B.fill[1]) * dim; mc(scene.fog.color, A.fog[0], B.fog[0], k); scene.fog.density = m(A.fog[1], B.fog[1]);
      u.exposure.value = m(A.exp, B.exp) * exp; u.tint.value.set(...[0, 1, 2].map((i) => m(A.tint[i], B.tint[i]))); u.sat.value = m(A.sat, B.sat); u.contrast.value = m(A.con, B.con); u.lift.value.set(...[0, 1, 2].map((i) => m(A.lift[i], B.lift[i]))); u.bloom.value = m(A.bloom, B.bloom); u.vig.value = m(A.vig, B.vig); },
    // aim the shadow light at what the camera shows (r = half size of the area with shadows)
    focus(x, z, r = 46, { y = 0, dir = kdir, h = 60 } = {}) { const d = V(...dir).normalize().multiplyScalar(90); key.target.position.set(x, y, z); key.position.set(x + d.x, y + d.y, z + d.z); key.target.updateMatrixWorld(); const s = key.shadow.camera; Object.assign(s, { left: -r, bottom: -r, right: r, top: r, near: 90 - h - r, far: 90 + r + 30 }); s.near = Math.max(1, s.near); s.updateProjectionMatrix(); },
  };
}

// ---------- the main street ----------
// Road along z (half width 10.8), pavements to x = 19.8, lamp posts at x = 12.6 and z = 18 - 48 k, trees at x = 17.4 and z = 42 - 48 k.
export const POST = [12.6, 12.4, 18];                                                                     // the lamp post of the girl: x, height of the arm, z
const HOUSES = [[-33, 44, 1, 3], [-34, 12, 1, 8], [-33, -20, 1, 12], [-34, -53, 1, 21], [-33, -86, 1, 5], [-34, -119, 1, 17], [-33, -152, 1, 30], [34, 48, -1, 14], [33, 16, -1, 6], [34, -17, -1, 26], [33, -50, -1, 11], [34, -83, -1, 9], [33, -116, -1, 24], [34, -149, -1, 2]];
export const CARS = [                                                                                             // x, z, turn, type, colour, how high it goes, tumble
  { x: -5.2, z: -9, ry: 0.0, type: 'hatch', color: 0xe23a34, h: 13, a: [0.32, 0.5, -0.28] }, { x: 5.6, z: -26, ry: PI, type: 'taxi', h: 22, a: [-0.25, -0.6, 0.35] }, { x: -6.0, z: -44, ry: 0, type: 'van', color: 0x3a8ae0, h: 16, a: [0.2, 0.7, 0.3] }, { x: 5.2, z: -62, ry: PI, type: 'sedan', color: 0x3ab86a, h: 30, a: [0.4, 0.3, -0.4] }, { x: -5.4, z: -88, ry: 0, type: 'pickup', color: 0xff8a3a, h: 24, a: [-0.3, 0.8, 0.2] }, { x: 5.6, z: -112, ry: PI, type: 'hatch', color: 0xf2f2f2, h: 34, a: [0.3, -0.5, 0.3] }, { x: -5.4, z: 34, ry: 0, type: 'sedan', color: 0x8a5ad8, h: 18, a: [0.25, -0.5, -0.3] },
];
export const CROWD = [                                                                                     // everyone has their own spot, height and way of floating
  { x: 13.6, z: -8, h: 11, k: 'flail', a: [0.4, 0.5, 0.5], o: { seed: 3, female: false, hair: 'short', hairColor: 0xa83c22, top: 'sweater', topColor: 0xf07a30, accent: 0xfff0d0 } },
  { x: -14.6, z: -14, h: 15, k: 'swim', a: [1.1, -0.5, 0.2], o: { seed: 8, female: true, hair: 'ponytail', hairColor: 0xc88a3a, top: 'dress', topColor: 0xf27fa6, accent: 0xffffff } },
  { x: -1.2, z: -20, h: 23, k: 'flail', a: [2.7, 0.4, 0.2], o: { seed: 12, female: false, hair: 'curly', hairColor: 0x1c1c24, top: 'coat', topColor: 0x4a5ad0, accent: 0xffd23e, skin: 0xa56a44 } },
  { x: 15.8, z: -32, h: 19, k: 'sit', a: [0.15, -0.9, 0.2], news: true, o: { seed: 19, female: false, hair: 'side', hairColor: 0xd8d4d0, top: 'coat', topColor: 0x8a6a4a, accent: 0xfff0d0 } },
  { x: -15.4, z: -36, h: 26, k: 'flail', a: [-0.5, 0.9, -0.7], o: { seed: 23, female: true, hair: 'bun', hairColor: 0x8a4a24, top: 'dress', topColor: 0x20a5a0, accent: 0xffd23e, skin: 0xffd3b0 } },
  { x: 1.4, z: -50, h: 32, k: 'super', a: [0.9, 0.7, 0.0], o: { seed: 17, kid: true, female: false, hair: 'short', hairColor: 0x5a3420, top: 'sweater', topColor: 0xe0453a, accent: 0xffd23e } },
  { x: 14.2, z: -66, h: 24, k: 'flail', a: [0.8, 0.2, 0.9], o: { seed: 37, female: true, hair: 'long', hairColor: 0x2b1a14, top: 'sweater', topColor: 0x9a5fd0, accent: 0xfff0d0 } },
  { x: -13.6, z: -72, h: 34, k: 'swim', a: [1.2, 0.8, 0.0], o: { seed: 29, female: false, hair: 'bald', hairColor: 0x5a3420, top: 'sweater', topColor: 0xf0b02e, accent: 0xe0453a, wide: 1.1 } },
  { x: 14.4, z: 34, h: 15, k: 'reach', a: [-0.3, -2.4, 0.3], o: { seed: 41, female: true, hair: 'bob', hairColor: 0xa83c22, top: 'coat', topColor: 0x3fae6a, accent: 0xffffff } },
  { x: -15.0, z: 26, h: 12, k: 'flail', a: [0.5, 2.2, -0.4], o: { seed: 44, female: false, hair: 'side', hairColor: 0x2b1a14, top: 'sweater', topColor: 0x2f8fd0, accent: 0xffffff } },
];
const ITEMS = (() => { const r = rng(77), kinds = ['box', 'paper', 'ball', 'pot', 'paper', 'apple', 'umbrella', 'paper', 'can', 'shoe', 'apple', 'box'], out = []; let g = 0; while (out.length < 44 && g++ < 900) { const s = r() < 0.5 ? -1 : 1, x = r() < 0.3 ? (r() - 0.5) * 16 : s * (12.5 + r() * 7), z = 40 - r() * 150, type = kinds[out.length % kinds.length]; if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 5) || CARS.some((c) => Math.abs(c.x - x) < 4 && Math.abs(c.z - z) < 8) || CROWD.some((c) => Math.hypot(c.x - x, c.z - z) < 4) || Math.hypot(x - 12.6, z - 18) < 5 || Math.hypot(x - 3, z - 8) < 9) continue; out.push({ type, x, z, h: 6 + r() * 26, ph: r(), s: 0.85 + r() * 0.35, w: [(r() - 0.5) * 0.7, (r() - 0.5) * 0.9, (r() - 0.5) * 0.7] }); } return out; })();
const REST = { box: 0.58, ball: 0.6, pot: 0.38, apple: 0.32, paper: 0.02, umbrella: 1.35, shoe: 0.25, can: 0.8 };

export function createStreet(ctx, { crowd = CROWD, cars = CARS, houses = HOUSES, items = ITEMS, mode = 'day', storm = true, sky = {}, kdir = [16, 30, 14], skySize = 1280, benchAt = [16.6, 4, -PI / 2] } = {}) {
  const { stage, scene } = ctx; const S = T.street(scene, { mode: 'day', houses: false, carsParked: 0, seed: 4 }), old = scene.children.find((o) => o.material?.uniforms?.swirlDir); if (old) { scene.remove(old); old.geometry.dispose(); old.material.dispose(); }
  const post = createPost(stage), L = lighting(ctx, post, kdir), Sk = F.gravitySky(stage, scene, { size: skySize, day: { top: 0x2a7cf0, horizon: 0xa6dcff, cloud: 0xffffff, cloudDark: 0xa9cdf4, cover: 0.42, swirl: 1.5 }, storm: storm ? undefined : null, ...sky });
  const H = houses.map(([x, z, s, seed]) => { const h = F.tornHouse(scene, { x, z, ry: s > 0 ? PI / 2 : -PI / 2, seed }); h.ph = (seed * 0.37) % 1; return h; });
  const C = cars.map((c, i) => { const k = T.car(scene, { ...c, scale: T.WORLD, seed: i + 3 }); if (!c.keep) F.squash(k.group); return { ...c, ...k, ph: (i * 0.37 + 0.2) % 1, len: k.length * 3 }; });
  const P = crowd.map((p, i) => { const q = makePerson(p.o); scene.add(q.root); q.p = { ph: (i * 0.29 + 0.1) % 1, ...p }; if (p.news) { const n = F.mesh([F.part(new THREE.BoxGeometry(1.9, 1.3, 0.03), 0xf4f0e4), F.part(new THREE.BoxGeometry(1.5, 0.12, 0.04), 0x3a3a44, 0, 0.45, 0), F.part(new THREE.BoxGeometry(0.7, 0.5, 0.04), 0x9aa4b4, -0.4, -0.05, 0), ...[0, 1, 2].map((k) => F.part(new THREE.BoxGeometry(0.6, 0.06, 0.04), 0x9aa0aa, 0.42, 0.15 - k * 0.2, 0))]); n.position.set(0, 1.35, 1.75); n.rotation.x = -0.25; q.joints.torso.add(n); } return q; });
  const I = F.clutter(scene, items), cs = contactShadows(scene, P.length + 12, { opacity: 0.42 }), B = bench(scene, { x: 0, z: 0 }); B.scale.setScalar(3); const cat = F.sleepingCat(); cat.group.visible = false; scene.add(cat.group);
  { const r = rng(5), g = []; for (let i = 0; i < 420; i++) { const s = r() < 0.5 ? -1 : 1; const x = s * (20.6 + r() * r() * 34), z = 60 - r() * 170; if (H.some((h) => Math.hypot(h.x - x, h.z - z) < h.R + 0.8)) continue; g.push([x, z, 1.4 + r() * 1.1]); } F.tufts(scene, g, { flowers: 0.16 }); }
  const dust = T.floaters(scene, { count: 160, center: [0, 0, -6], area: 60, height: 30, color: 0xfff4d8, size: 0.32, rise: 1.5 });
  const W = { S, post, L, sky: Sk, houses: H, cars: C, people: P, items: I, cs, bench: B, cat, dust, extraShadow: 1 + P.length,
    // where a floating car or person is at time t (used for steps on car roofs and for keeping people apart)
    carAt(c, t, up) { const k = up * (0.8 + c.ph * 0.4); return { p: V(c.x + Math.sin(t * 0.21 + c.ph * 9) * 0.9 * Math.min(1, up), c.h * k + Math.sin(t * 0.8 + c.ph * 6) * 0.35 * Math.min(1, up * 3), c.z + Math.cos(t * 0.17 + c.ph * 5) * 0.8 * Math.min(1, up)), r: c.a.map((v, i) => v * Math.min(1.35, up * 1.5) + Math.sin(t * 0.5 + c.ph * 7 + i * 2) * 0.08 * Math.min(1, up * 3)) }; },
    personAt(p, t, up) { const u = up * (0.8 + p.ph * 0.4), k = Math.min(1, u * 2.2); return { p: V(p.x + Math.sin(t * 0.3 + p.ph * 8) * 1.1 * k, 3 * (p.o.kid ? 0.64 : 1) + p.h * u + Math.sin(t * 0.9 + p.ph * 6) * 0.4 * k, p.z + Math.cos(t * 0.26 + p.ph * 5) * 0.9 * k), r: [p.a[0] * k + Math.sin(t * 0.5 + p.ph * 5) * 0.14 * k, p.a[1] + Math.sin(t * 0.23 + p.ph * 4) * 0.5 * k, p.a[2] * k + Math.sin(t * 0.4 + p.ph * 9) * 0.14 * k], k }; },
    // ground = pose for people who are still (or again) standing
    update(t, { up = 0, homes = 0, look = 'day', look2 = look, mixK = 0, dim = 1, exp = 1, spin = 0.03, twist = 0, sun = 0, dark = 0, houseFn = null, carFn = null, personFn = null, itemFn = null, bench: bf = null, ground = null } = {}) {
      T.tick(t); L.set(look, look2, mixK, { dim, exp }); Sk.update(t, { storm: look2 === 'storm' ? mixK : look === 'storm' ? 1 : 0, spin, twist, sun, dark }); dust.update(t); dust.points.material.opacity = 0.55 * Math.min(1, up * 2) * (1 - dark);
      H.forEach((h, i) => { const o = houseFn?.(h, i, t); if (o) return h.set(...o); const u = Math.max(0, homes - h.ph * 0.25); h.set(u * 26 + (u > 0 ? Math.sin(t * 0.6 + h.ph * 7) * 0.5 * Math.min(1, u * 2) : 0), Math.sin(t * 0.31 + h.ph * 5) * 0.07 * Math.min(1, u * 2), Math.sin(t * 0.37 + h.ph * 9) * 0.09 * Math.min(1, u * 2)); });
      C.forEach((c, i) => { const o = carFn?.(c, i, t), a = o || W.carAt(c, t, up); c.group.position.copy(a.p); c.group.rotation.set(a.r[0], c.ry + a.r[1], a.r[2], 'YXZ'); if (c.keep) c.update(t, { speed: Math.min(1, up * 4) * 2.2 }); });
      P.forEach((q, i) => { const p = q.p, o = personFn?.(q, i, t); if (o === false) { q.root.visible = false; cs.set(1 + i, 0, -999, 0.01); return; } q.root.visible = true; if (o) { cs.set(1 + i, q.root.position.x, q.root.position.z, q.kid ? 2.2 : 3.2, Math.max(0, q.root.position.y)); return; } const a = W.personAt(p, t, up), g = ground?.(q, i, t); const fl = F.floatPose(t, p.ph, p.k), st = g?.pose ?? addPose({ shoulderL: [0.05, 0, 0.12], shoulderR: [0.05, 0, -0.12], elbowL: [-0.25, 0, 0], elbowR: [-0.25, 0, 0] }, idle(t + p.ph * 9, 1.3)); hover(q, a.p, ...a.r, blendPose(st, fl, a.k), a.k > 0.15 ? (p.k === 'sit' ? 'neutral' : p.k === 'super' ? 'laugh' : 'wow') : g?.expr ?? 'smile'); if (a.k < 0.02) q.root.position.y = 0; cs.set(1 + i, a.p.x, a.p.z, q.kid ? 2.2 : 3.2, a.p.y - 3); });
      I.update(t, (o) => { const x = itemFn?.(o, t); if (x) return x; const u = up * (0.75 + o.ph * 0.5), k = Math.min(1, u * 2.5); return [o.x + Math.sin(t * 0.3 + o.ph * 7) * 0.8 * k, REST[o.type] * o.s + o.h * u + Math.sin(t * 0.9 + o.ph * 5) * 0.3 * k, o.z + Math.cos(t * 0.27 + o.ph * 9) * 0.8 * k, (o.w[0] * t + o.ph) * k, o.ph * 6 + o.w[1] * t * k, (o.w[2] * t) * k]; });
      const b = bf || (() => { const k = Math.min(1, up * 1.6); return [benchAt[0] + Math.sin(t * 0.3) * 0.5 * k, 10 * up + Math.sin(t * 0.7) * 0.3 * k, benchAt[1], 0.35 * k, benchAt[2] + 0.3 * k, 0.25 * k + Math.sin(t * 0.4) * 0.08 * k]; })(); B.position.set(b[0], b[1], b[2]); B.rotation.set(b[3], b[4], b[5], 'YXZ');
    } };
  return W;
}

// ---------- the hill with the old tree, and the town in the valley behind it ----------
export const DROP = 17;                                                                                   // how far the valley lies below the hill top
export const HILLTOP = 20;
export function hillY(x, z) { const r = Math.hypot(x, z), k = clamp01((r - HILLTOP) / 92); return -DROP * smooth(k); }
export const TOWN = [-26, -205];                                                                          // middle of the town seen from the hill
export function createHill(ctx, { mode = 'day', town = 78, sky = {}, kdir = [-20, 13, -10], skySize = 1280, clouds = null, storm = true, sunDir, tufts = true } = {}) {
  const { stage, scene } = ctx, post = createPost(stage), L = lighting(ctx, post, kdir), dusk = { top: 0x3a4ab0, horizon: 0xffb070, cloud: 0xffd2a8, cloudDark: 0xb86a8a, cover: 0.4, swirl: 0.25 }, day = { top: 0x2a7cf0, horizon: 0xa6dcff, cloud: 0xffffff, cloudDark: 0xa9cdf4, cover: 0.42, swirl: 1.5 };
  const Sk = F.gravitySky(stage, scene, { size: skySize, day: mode === 'dusk' ? dusk : day, storm: storm ? undefined : null, ...(sunDir ? { sunDir } : {}), ...sky }); T.tick(0);
  const base = new THREE.Group(); base.position.y = -DROP; scene.add(base); const far = new THREE.Group(); far.scale.setScalar(T.WORLD); base.add(far); T.mountains(far, { mode, seed: 6, radius: 250, count: 16, height: [30, 62] }); T.toonGround(far, { mode, seed: 5, flatRadius: 170, hill: 26 });
  // the hill itself, in the same grass colours as the plain
  const Pl = T.PALETTE[mode], noise = T.createNoise2D(9), hg = new THREE.PlaneGeometry(236, 236, 78, 78); hg.rotateX(-PI / 2); { const p = hg.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(Pl.grass), b = new THREE.Color(Pl.grassVary), c = new THREE.Color(), e = new THREE.Color(0xb89c60); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, r > 113 ? -DROP - 0.6 : hillY(x, z) + (r > 24 ? T.fbm(noise, x * 0.05, z * 0.05, 3) * 1.1 * clamp01((r - 24) / 12) * clamp01((112 - r) / 20) : 0)); c.copy(a).lerp(b, 0.5 + 0.5 * T.fbm(noise, x * 0.05 + 9, z * 0.05, 3)); const path = Math.abs(x - pathX(z)); if (z > 9 && path < 3.4) c.lerp(e, 0.75 * (1 - smooth((path - 2.0) / 1.4))); if (r < 9.5) c.lerp(e, 0.35); col.set([c.r, c.g, c.b], i * 3); } hg.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const hill = new THREE.Mesh(hg.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); hill.geometry.computeVertexNormals(); hill.receiveShadow = true; scene.add(hill);
  const tree = F.giantTree(scene, { greens: mode === 'dusk' ? [0x3f8a3a, 0x68a83e, 0xa8bc48, 0x4a963e] : undefined });
  // the town: one long street, and lanes of houses around it
  const r = rng(12), sp = [], road = (x, z) => Math.abs(x - TOWN[0]) < 9 && z > TOWN[1] - 130 && z < -95; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) sp.push([TOWN[0] + s * 24, TOWN[1] + 92 - i * 20, s > 0 ? -PI / 2 : PI / 2]); let g = 0; while (sp.length < town && g++ < 4000) { const a = r() * 6.28, d = 45 + r() * 120, x = TOWN[0] + Math.sin(a) * d * 1.05, z = TOWN[1] + Math.cos(a) * d; if (Math.hypot(x, z) < 124 || Math.abs(x - TOWN[0]) < 40 || sp.some((q) => Math.hypot(q[0] - x, q[1] - z) < 22)) continue; sp.push([x, z]); }
  const Tn = F.floatTown(scene, sp, { mode, y: -DROP, seed: 8 }); { const m = new THREE.Mesh(new THREE.PlaneGeometry(17, 250), T.mat(mode === 'dusk' ? 0x6f666c : 0x6c6e78, { rough: 0.95 })); m.rotation.x = -PI / 2; m.position.set(TOWN[0], -DROP + 0.12, TOWN[1] + 6); m.receiveShadow = true; scene.add(m); const L2 = []; for (let i = 0; i < 20; i++) L2.push(F.part(new THREE.BoxGeometry(0.7, 0.05, 6), 0xf4d060, TOWN[0], -DROP + 0.2, TOWN[1] + 118 - i * 12)); for (const s of [-1, 1]) L2.push(F.part(new THREE.BoxGeometry(6, 0.3, 250), 0xc4b48c, TOWN[0] + s * 11.5, -DROP + 0.1, TOWN[1] + 6)); scene.add(F.mesh(L2, { cast: false })); }
  { const a = [], b = []; for (let i = 0; i < 420; i++) { const an = r() * 6.28, d = 128 + r() * 420, x = Math.sin(an) * d, z = Math.cos(an) * d; if (sp.some((q) => Math.hypot(q[0] - x, q[1] - z) < 17) || road(x, z) || Math.abs(x - TOWN[0]) < 18 && z < -90 && z > -340) continue; (Math.hypot(x - TOWN[0], z - TOWN[1]) < 170 ? a : b).push([x / 3, z / 3]); } T.toonTrees(far, { positions: a, kind: 'round', mode: 'day', seed: 4, scale: [0.6, 1.0], colors: mode === 'dusk' ? [0x3a7a3a, 0x8aa040] : undefined }); T.toonTrees(far, { positions: b, kind: 'pine', mode: 'day', seed: 6, scale: [1, 1.7], colors: mode === 'dusk' ? [0x2f6a3a, 0x5a8a3a] : undefined }); }
  if (tufts) { const s = []; for (let i = 0; i < 520; i++) { const a = r() * 6.28, d = 8 + r() * 44, x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 4 && Math.abs(x - pathX(z)) < 3.0 || Math.hypot(x, z - 7) < 5.6) continue; s.push([x, z, 0.9 + r() * 0.8]); } F.tufts(scene, s, { heightAt: hillY, colors: mode === 'dusk' ? [0x5a8a34, 0xb0b84a] : undefined, flowers: 0.14 }); }
  const cs = contactShadows(scene, 6, { opacity: 0.45 }), CL = clouds ? F.puffClouds(scene, clouds, {}) : null;
  // leaves lying around the roots; they are the first things to leave the ground
  const lr = rng(31), LV = Array.from({ length: 90 }, () => { const a = lr() * 6.28, d = 3 + lr() * 15; return { x: Math.sin(a) * d * 1.1, z: 5 + Math.cos(a) * d * 0.9, ph: lr(), s: 0.7 + lr() * 0.6, c: [0xe8842a, 0xd8542a, 0xf2b03a, 0x9ab83a][Math.floor(lr() * 4)], w: [(lr() - 0.5) * 3, (lr() - 0.5) * 3, (lr() - 0.5) * 3] }; }), lg = F.part(new THREE.IcosahedronGeometry(0.3, 0), 0xffffff, 0, 0, 0, 0, 0, 0, [1.1, 0.16, 0.7]), leaves = new THREE.InstancedMesh(lg, F.paint(true, 0.8), LV.length); leaves.castShadow = true; leaves.frustumCulled = false; scene.add(leaves); const cc = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(); LV.forEach((o, i) => leaves.setColorAt(i, cc.set(o.c)));
  const motes = T.floaters(scene, { count: 130, center: [0, 0, 6], area: 30, height: 14, color: 0xffd070, size: 0.26, rise: 0.8 });
  return { post, L, sky: Sk, tree, town: Tn, cs, clouds: CL, leaves, motes, groundAt: hillY, far, ground: hill,
    update(t, { look = mode, look2 = look, mixK = 0, dim = 1, exp = 1, spin = 0.012, twist = 0, sun = 0, dark = 0, glow = 0.35, open = 0, pulse = 0, lift = 0, liftT = 0, up = 0, townFn = null, cloudFn } = {}) {
      T.tick(t); L.set(look, look2, mixK, { dim, exp }); Sk.update(t, { storm: look2 === 'storm' ? mixK : look === 'storm' ? 1 : 0, spin, twist, sun, dark }); tree.update(t, { glow, open, pulse }); motes.update(t); motes.points.material.opacity = 0.25 + 0.6 * Math.min(1, glow);
      Tn.update(townFn || ((o) => { const u = Math.max(0, up - o.ph * 0.3); return [u * (18 + o.h * 46) + (u > 0 ? Math.sin(t * 0.5 + o.ph * 9) * 0.8 * Math.min(1, u * 2) : 0), Math.sin(t * 0.3 + o.ph * 7) * 0.12 * Math.min(1, u * 2), Math.sin(t * 0.34 + o.ph * 4) * 0.12 * Math.min(1, u * 2)]; })); if (CL) CL.update(t, cloudFn);
      LV.forEach((o, i) => { const u = lift > 0 ? Math.max(0, (t - liftT - o.ph * 1.6)) * lift : 0, k = Math.min(1, u * 1.5), y = hillY(o.x, o.z) + 0.1 + u * (0.7 + o.ph) + u * u * 0.35; q.setFromEuler(eu.set(o.w[0] * u + 0.1, o.ph * 6 + o.w[1] * u, o.w[2] * u)); leaves.setMatrixAt(i, M.compose(V(o.x + Math.sin(t * 1.3 + o.ph * 9) * 0.5 * k, y, o.z + Math.cos(t * 1.1 + o.ph * 7) * 0.5 * k), q, V(o.s, o.s, o.s))); }); leaves.instanceMatrix.needsUpdate = true;
    } };
}
export function pathX(z) { return Math.sin(z * 0.05) * 7 * clamp01((z - 9) / 30); }
