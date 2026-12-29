// "The giant the size of a cat": the bay, its people, Mochi and the light. Everything is a pure function of time.
//   createBay(ctx, { ... })  sea floor, town, sky, light, Ohm, Mochi and whoever the scene asks for
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js'; import * as F from '../../lib/floatworld.js'; import * as B from '../../lib/bayworld.js'; import { createMochi, signal, signalLoop } from '../../lib/mochi.js';
import { contactShadows } from '../../lib/townsfolk.js'; import { addPose, blendPose, idle, walk, clamp01, POSES } from '../../lib/actions.js'; import { rng } from '../../lib/stage.js';
import { createPost } from '../dragon_fire/post.js'; import { dustRing, chips, sparkBurst } from '../dragon_fire/fx.js';
import { V, PI, smooth, ramp, mix, E, num, pick, wob, steps, kick, rig, stand, makePerson, ohmActor, keeper } from '../dragon_fire/world.js';
import { cut, reach, kidHand, tears, HUG, KNEEL } from '../lie_comes_true/world.js';
export { THREE, T, F, B, signal, signalLoop, V, PI, smooth, ramp, mix, E, num, pick, wob, steps, kick, rig, stand, makePerson, ohmActor, keeper, addPose, blendPose, idle, walk, POSES, dustRing, chips, sparkBurst, rng, clamp01, cut, reach, kidHand, tears, HUG, KNEEL };
export const G = B.groundY, BIG = 130;
export const ang = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

// ---------- the cast ----------
export const MIIN = { seed: 6, female: true, detail: true, hair: 'ponytail', hairColor: 0x6a3420, skin: 0xffdcc0, top: 'coat', topColor: 0xffc832, bottomColor: 0x3a5a8a, accent: 0xffffff, shoes: 0xe8504a, scale: 0.92 };
export const BRO = { seed: 9, female: false, detail: true, hair: 'short', hairColor: 0x6a3420, skin: 0xffdcc0, hat: 'cap', top: 'coat', topColor: 0x2f5a9a, bottomColor: 0x4a4458, accent: 0xffd060, shoes: 0x5a3a28, scale: 1.03 };
export const FOLK = [
  { seed: 12, female: false, hair: 'curly', hairColor: 0x1c1c24, top: 'sweater', topColor: 0xe0503a, bottomColor: 0x3a4460, skin: 0xa56a44, detail: true }, { seed: 19, female: true, hair: 'bun', hairColor: 0xe8c060, top: 'dress', topColor: 0x4aa0c8, bottomColor: 0x4aa0c8, skin: 0xffdcc0, detail: true },
  { seed: 27, female: false, hair: 'side', hairColor: 0xd8d4d0, top: 'coat', topColor: 0x5a8a5a, bottomColor: 0x5a4a3a, skin: 0xe2ab80, wide: 1.15, detail: true }, { seed: 33, female: true, hair: 'long', hairColor: 0xa83c22, top: 'sweater', topColor: 0xf0a0b8, bottomColor: 0x6a5a9a, skin: 0xf3c9a4, detail: true },
  { seed: 41, female: false, hair: 'short', hairColor: 0x3a2a20, top: 'puffer', topColor: 0xf0a83a, bottomColor: 0x3a5a4a, skin: 0xc98c60 }, { seed: 47, female: true, hair: 'bob', hairColor: 0x2b1a14, top: 'coat', topColor: 0x9a6ad0, bottomColor: 0x4a4458, skin: 0xffdcc0 },
  { seed: 52, female: false, hair: 'bald', hairColor: 0x2b1a14, top: 'sweater', topColor: 0xf4f0e8, bottomColor: 0x35507a, skin: 0xe2ab80, wide: 1.12 }, { seed: 58, kid: true, female: false, hair: 'short', hairColor: 0x9a5a2a, top: 'sweater', topColor: 0x4ab0a0, bottomColor: 0x6a5a48, skin: 0xf3c9a4 },
];

// ---------- light ----------
const LOOK = {                                                                                             // key, sky/ground light, rim, fill, fog, exposure, grade
  day: { key: [0xffeecc, 3.0], hemi: [0xc4e0ff, 0x9a9a7c, 1.05], rim: [0xffffff, 0.9], fill: [0xa8c8ff, 0.4], fog: [0xa8d8f4, 0.0006], exp: 0.88, tint: [1.0, 1.0, 1.0], sat: 1.22, con: 1.12, lift: [0.01, 0.012, 0.03], bloom: 0.28, vig: 0.3 },
  dread: { key: [0xf0e6cc, 2.3], hemi: [0xa8c4cc, 0x7a8478, 0.95], rim: [0xd8f0ff, 1.1], fill: [0x88a8c8, 0.4], fog: [0x9ab8c0, 0.0009], exp: 0.88, tint: [0.98, 1.0, 1.0], sat: 1.02, con: 1.14, lift: [0.01, 0.014, 0.03], bloom: 0.3, vig: 0.42 },
  dark: { key: [0x9ad0e0, 1.2], hemi: [0x6aa8c0, 0x3a5058, 0.95], rim: [0x8ae8f0, 1.9], fill: [0x4a80a8, 0.5], fog: [0x2f6a80, 0.0011], exp: 0.98, tint: [0.96, 1.0, 1.04], sat: 1.12, con: 1.14, lift: [0.008, 0.014, 0.034], bloom: 0.4, vig: 0.52 },
  gold: { key: [0xffd090, 3.5], hemi: [0xffe2c4, 0xa08a60, 1.1], rim: [0xffd8a0, 1.8], fill: [0xb0b0f0, 0.55], fog: [0xf4cc98, 0.0007], exp: 0.88, tint: [1.02, 1.0, 0.97], sat: 1.2, con: 1.1, lift: [0.016, 0.012, 0.028], bloom: 0.36, vig: 0.36 },
  sunset: { key: [0xffa868, 2.6], hemi: [0xd8a8b8, 0x7a6478, 0.95], rim: [0xffb080, 2.2], fill: [0x8a88d8, 0.6], fog: [0xe89a80, 0.0008], exp: 0.92, tint: [1.02, 0.99, 0.98], sat: 1.18, con: 1.12, lift: [0.016, 0.012, 0.034], bloom: 0.42, vig: 0.46 },
  night: { key: [0xa8bcff, 1.6], hemi: [0x6a80d8, 0x2f4458, 0.8], rim: [0xb0c0ff, 2.1], fill: [0x5a70c8, 0.4], fog: [0x1a2450, 0.0013], exp: 1.1, tint: [0.97, 0.99, 1.06], sat: 1.16, con: 1.12, lift: [0.008, 0.011, 0.034], bloom: 0.55, vig: 0.5 },
};
function lighting(ctx, post, kdir) {
  const { scene, lights, stage } = ctx, { key, hemi, rim, fill } = lights, c = new THREE.Color(); scene.fog = new THREE.FogExp2(0xffffff, 0.001); scene.background = null; scene.add(key.target); stage.camera.far = 4000; Object.assign(key.shadow, { bias: -0.0006, normalBias: 0.05, radius: 3 }); key.shadow.mapSize.set(2048, 2048);
  const mc = (o, a, b, k) => o.set(a).lerp(c.set(b), k), u = post.u;
  return {
    set(a = 'day', b = a, k = 0, { dim = 1, exp = 1, fog = 1, bloom = 1, sat = 1, vig = 1 } = {}) { const A = LOOK[a], B2 = LOOK[b], m = (x, y) => x + (y - x) * k; mc(key.color, A.key[0], B2.key[0], k); key.intensity = m(A.key[1], B2.key[1]) * dim; mc(hemi.color, A.hemi[0], B2.hemi[0], k); mc(hemi.groundColor, A.hemi[1], B2.hemi[1], k); hemi.intensity = m(A.hemi[2], B2.hemi[2]) * dim; mc(rim.color, A.rim[0], B2.rim[0], k); rim.intensity = m(A.rim[1], B2.rim[1]) * dim; mc(fill.color, A.fill[0], B2.fill[0], k); fill.intensity = m(A.fill[1], B2.fill[1]) * dim; mc(scene.fog.color, A.fog[0], B2.fog[0], k); scene.fog.density = m(A.fog[1], B2.fog[1]) * fog;
      u.exposure.value = m(A.exp, B2.exp) * exp; u.tint.value.set(...[0, 1, 2].map((i) => m(A.tint[i], B2.tint[i]))); u.sat.value = m(A.sat, B2.sat) * sat; u.contrast.value = m(A.con, B2.con); u.lift.value.set(...[0, 1, 2].map((i) => m(A.lift[i], B2.lift[i]))); u.bloom.value = m(A.bloom, B2.bloom) * bloom; u.vig.value = m(A.vig, B2.vig) * vig; },
    focus(x, z, r = 40, { y = 0, dir = kdir, h = 80 } = {}) { const d = V(...dir).normalize(), D0 = Math.max(130, r * 2.2); key.target.position.set(x, y, z); key.position.set(x, y, z).addScaledVector(d, D0); key.target.updateMatrixWorld(); const s = key.shadow.camera; Object.assign(s, { left: -r, bottom: -r, right: r, top: r, near: 1, far: D0 * 2 + h }); key.shadow.bias = -0.0004 * Math.max(1, r / 60); key.shadow.normalBias = 0.05 * Math.max(1, r / 50); s.updateProjectionMatrix(); },
  };
}

// ---------- the bay ----------
const SKIES = { dread: { top: 0x3f7a94, horizon: 0xb8d4cc, cloud: 0xc8d8d8, cloudDark: 0x5a7a88, cover: 0.66, swirl: 0.8 }, dark: { top: 0x123c58, horizon: 0x5aa0a8, cloud: 0x6a98a8, cloudDark: 0x1c3c54, cover: 0.72, swirl: 1.4 }, gold: { top: 0x3a80d8, horizon: 0xffdca0, cloud: 0xfff0d8, cloudDark: 0xd0a8a8, cover: 0.45, swirl: 0.3 }, sunset: { top: 0x3a3a8a, horizon: 0xffa468, cloud: 0xffb8a0, cloudDark: 0x7a4a88, cover: 0.5, swirl: 0.4 }, night: { top: 0x060c30, horizon: 0x22386c, cloud: 0x3a4a80, cloudDark: 0x0e1638, cover: 0.55, swirl: 0.8 } };
export function createBay(ctx, { dur = 12, kdir = [70, 150, 110], sky = {}, sky2 = null, skySize = 1024, folk = 0, miin = true, bro = false, giants = [], crowd = null, sea = true, seaOpt = {}, wave = false, waveOpt = {}, ruin = true, night = 0, town = true, coral = true, boats = true, mochi2 = false, shadows = 14 } = {}) {
  const { stage, scene } = ctx, post = createPost(stage), L = lighting(ctx, post, kdir), S = F.gravitySky(stage, scene, { size: skySize, day: { swirl: 0.25, cover: 0.42, top: 0x1f78e0, horizon: 0xa8dcff, cloud: 0xffffff, cloudDark: 0x9ab8e8, ...(SKIES[sky] || sky) }, storm: sky2 ? SKIES[sky2] || sky2 : null, sunDir: kdir });
  const bay = B.bay(scene, { night, town, coral, boats }), cs = contactShadows(scene, shadows, { opacity: 0.42 }); for (let i = 0; i < shadows; i++) cs.set(i, 0, -999, 0.01);
  const W = { post, L, sky: S, bay, cs, groundAt: G, scene, sea: sea ? B.seaPlane(scene, seaOpt) : null, wave: wave ? B.bigWave(scene, waveOpt) : null, ruin: ruin ? B.ruin(scene) : null, light: keeper(scene, { k: 60, color: 0xffeeda }) };
  W.O = ohmActor(ctx, W); W.M = createMochi(scene); W.M2 = mochi2 ? createMochi(scene) : null; W.P = {}; const person = (o) => { const p = makePerson(o); scene.add(p.root); return p; };
  if (miin) W.P.miin = person(MIIN); if (bro) W.P.bro = person(BRO); W.folk = FOLK.slice(0, folk).map(person); W.giants = giants.map((k) => B.townGiant(scene, k)); W.crowd = crowd ? B.crowdRow(scene, crowd) : null; let slot = 1; const slots = new Map();
  Object.assign(W, {
    update(t, { look = 'day', look2 = look, k = 0, L: lo = {}, sky: so = {}, mul = [1, 1, 1] } = {}) { T.tick(t); L.set(look, look2, k, lo); S.update(t, { spin: 0.006, ...so }); S.u.mul.value.setRGB(...mul); },
    put(p, x, z, ry, pose, ex = 'neutral', o = {}) { if (!p) return; p.root.visible = true; const g = o.y ?? G(x, z); stand(p, x, z, ry, pose, ex, { ...o, y: g }); if (!slots.has(p)) slots.set(p, slot++); cs.set(slots.get(p), x, z, o.shadow ?? 3.2, 0, (o.gy ?? g) + 0.12); },
    hide(...l) { l.forEach((p) => { if (!p) return; p.root.visible = false; if (slots.has(p)) cs.set(slots.get(p), 0, -999, 0.01); }); },
    ohm(t, x, z, ry, pose, ex, o = {}) { W.O.root.visible = true; W.O.place(t, x, z, ry, pose, ex, o); }, noOhm() { W.O.root.visible = false; cs.set(0, 0, -999, 0.01); },
    // Mochi the size of a cat: on the ground, on Ohm's head or on his shoulder
    small(t, x, z, ry, o = {}) { W.M.set(t, { x, z, y: G(x, z), ry, s: 1.05, ...o }); },
    onHead(t, o = {}) { W.O.root.updateMatrixWorld(true); const p = V(0, 1.42, -0.02).applyMatrix4(W.O.joints.head.matrixWorld), q = new THREE.Euler().setFromQuaternion(W.O.joints.head.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); W.M.set(t, { x: p.x, y: p.y, z: p.z, ry: q.y, rx: q.x * 0.6, rz: q.z, s: 0.9, feetAt: [[-0.02, 0, 0.22, -1.1], [0.02, 0, 0.22, -1.1]], hipY: -0.10, tail: 1, ...o }); },
    onShoulder(t, o = {}) { W.O.root.updateMatrixWorld(true); const p = V(0.98, 2.12, -0.05).applyMatrix4(W.O.joints.torso.matrixWorld); W.M.set(t, { x: p.x, y: p.y, z: p.z, ry: W.O.root.rotation.y, s: 0.62, feetAt: [[0.1, 0, 0.1], [-0.1, 0, 0.1]], tail: 1, ...o }); },
    shot(camera, CAM, i, t, o = {}) { rig(camera, CAM[i], t, o); }, dof(camera, at, k = 0.5, r = 9, band = 0.12) { post.dof(camera.position.distanceTo(at), k, r, band); },
    big(t, o = {}) { W.M.set(t, { s: BIG, y: B.FLOOR, ...o }); },
  });
  return W;
}

// ---------- poses ----------
export const LAUGH = (t, ph = 0) => ({ torso: [0.28 + 0.07 * Math.sin(t * 17 + ph), 0, 0], head: [-0.25 + 0.08 * Math.sin(t * 17 + ph + 1), 0, 0], shoulderL: [-0.55, -0.5, 0.05], elbowL: [-1.5, 0, 0], shoulderR: [-1.5, 0.15, -0.1], elbowR: [-0.1, 0, 0], hipsY: -0.05 });
export const BELLYLAUGH = (t, ph = 0) => ({ torso: [-0.12 + 0.08 * Math.sin(t * 16 + ph), 0, 0.03 * Math.sin(t * 8 + ph)], head: [-0.38 + 0.08 * Math.sin(t * 16 + ph + 1), 0, 0.1], shoulderL: [-0.85, -0.5, 0.1], elbowL: [-1.35, 0, 0], shoulderR: [-0.85, 0.5, -0.1], elbowR: [-1.35, 0, 0], hipsY: 0.04 * Math.abs(Math.sin(t * 8 + ph)) });
export const CHEER = (t, ph = 0) => ({ torso: [-0.1, 0, 0], head: [-0.25, 0, 0], shoulderL: [-0.2, 0, 2.6 + 0.2 * Math.sin(t * 12 + ph)], shoulderR: [-0.2, 0, -2.6 - 0.2 * Math.sin(t * 12 + ph + 1)], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], hipsY: 0.1 * Math.abs(Math.sin(t * 9 + ph)) });
export const PROUD = (t, ph = 0) => ({ torso: [-0.1, 0, 0], head: [-0.12, 0.06 * Math.sin(t * 1.3 + ph), 0], shoulderL: [0.15, 0, 0.75], elbowL: [-1.5, 0, 0], shoulderR: [0.15, 0, -0.75], elbowR: [-1.5, 0, 0], hipL: [0, 0, 0.14], hipR: [0, 0, -0.14] });
export const SHAME = { torso: [0.18, 0, 0], head: [0.42, 0, 0], shoulderL: [0.05, 0, 0.05], shoulderR: [0.05, 0, -0.05] };
export const CROUCH2 = { hipL: [-1.75, 0, 0.16], kneeL: [2.15, 0, 0], hipR: [-1.75, 0, -0.16], kneeR: [2.15, 0, 0], footL: [-0.3, 0, 0], footR: [-0.3, 0, 0], hipsY: -1.45, torso: [0.22, 0, 0], shoulderL: [-0.9, -0.25, 0.1], elbowL: [-0.9, 0, 0], shoulderR: [-0.9, 0.25, -0.1], elbowR: [-0.9, 0, 0], head: [0.1, 0, 0] };
export const SIT = { hipL: [-1.52, 0, 0.1], hipR: [-1.52, 0, -0.1], kneeL: [1.45, 0, 0], kneeR: [1.45, 0, 0], hipsY: -0.25 };     // on a wall or step: the seat is at the feet + 2.1
export const PULL = (t) => ({ torso: [-0.42 + 0.05 * Math.sin(t * 24), 0, 0], head: [0.18, 0, 0], shoulderL: [-0.95, 0.12, 0.0], elbowL: [-0.1, 0, 0], shoulderR: [-0.95, -0.12, 0.0], elbowR: [-0.1, 0, 0], hipL: [-0.75, 0, 0.18], kneeL: [0.55, 0, 0], hipR: [-0.15, 0, -0.18], kneeR: [0.8, 0, 0], hipsY: -0.42 });
export const STUCK = (t, ph = 0) => ({ torso: [-0.18, 0, 0], head: [0.1, 0, 0], hipL: [-1.5, 0, 0.12], kneeL: [0.25, 0, 0], hipR: [-1.2, 0, -0.18], kneeR: [1.5, 0, 0], shoulderL: [0.55, 0, 0.35], elbowL: [-0.2, 0, 0], shoulderR: [0.55, 0, -0.35], elbowR: [-0.2, 0, 0], hipsY: -1.95 });   // sitting, one leg under the rock
export const WEEP = (t, ph = 0) => ({ torso: [0.5 + 0.05 * Math.sin(t * 7 + ph), 0, 0], head: [0.4, 0, 0], shoulderL: [-1.5, -0.35, 0.1], shoulderR: [-1.5, 0.35, -0.1], elbowL: [-1.7, 0, 0], elbowR: [-1.7, 0, 0] });
export const SHOUT = { torso: [-0.2, 0, 0], head: [-0.4, 0, 0], shoulderL: [0.7, 0, 0.6], shoulderR: [0.7, 0, -0.6], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], hipL: [-0.2, 0, 0.2], hipR: [0.15, 0, -0.2], kneeL: [0.25, 0, 0], kneeR: [0.2, 0, 0], hipsY: -0.08 };
export const BOW = { torso: [0.75, 0, 0], head: [0.3, 0, 0], shoulderL: [-0.35, 0, 0.06], shoulderR: [-0.35, 0, -0.06] };
export const FLAIL = (t) => ({ torso: [0.35, 0, 0], head: [-0.4, 0, 0], shoulderL: [-1.6 + Math.sin(t * 22) * 0.6, 0, 1.0], shoulderR: [-1.6 + Math.cos(t * 22) * 0.6, 0, -1.0], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0] });
export const run = (t, sp = 11, ph = 0) => steps(t * sp + ph, { run: true });
// thin rings of water around things that stand in it
export function wakes(scene, n = 3) { const g = new THREE.RingGeometry(0.86, 1, 40); g.rotateX(-PI / 2); const L = Array.from({ length: n * 2 }, () => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xf4ffff, transparent: true, depthWrite: false })); m.renderOrder = 3; scene.add(m); return m; }); return (t, spots) => L.forEach((m, i) => { const s = spots[Math.floor(i / 2)]; m.visible = !!s; if (!s) return; const u = (t * 0.7 + (i % 2) * 0.5) % 1; m.position.set(s[0], s[1], s[2]); m.scale.setScalar(s[3] * (0.7 + 1.1 * u)); m.material.opacity = 0.6 * (1 - u) * Math.min(1, u * 5); }); }

// ---------- the place where she is caught: a fallen piece of the old tower on the sea floor ----------
export const SPOT = [0, -26];
export function slab(scene) { const g = new THREE.Group(), box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 3, 2, 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); }; box(5.0, 1.25, 2.3, 0xe8e4da, 0, 0.62, 0); box(1.5, 1.27, 2.34, 0xc8402e, -0.5, 0.62, 0); box(1.5, 1.27, 2.34, 0xc8402e, 1.9, 0.62, 0); box(0.7, 0.3, 0.8, 0x3f7a4a, -2.0, 1.3, 0.5); scene.add(g); const x = SPOT[0] + 0.7, z = SPOT[1] + 3.3; return { g, set(k = 0) { g.position.set(x, G(x, z) + 0.35 + 0.07 * Math.abs(k), z); g.rotation.set(0.05, 0.08, 0.03 + 0.025 * k); } }; }
// the held second wave and the giants lying in the shallows, seen in scenes 5 to 9
export const FALLEN = [['rock', -118, -40, 0.3], ['bear', -104, -92, -0.2], ['knight', 88, -78, 0.35], ['tree', 126, -30, -0.4], ['crab', -150, 40, 0.8], ['tin', 160, 34, -0.7]];
export const layGiants = (S, t, show = true) => S.giants.forEach((g, k) => { const [, x, z, r] = FALLEN[k]; g.set(t, { x, z, y: B.FLOOR + 5, ry: r, fall: 1, visible: show, ph: k, bob: 0.3, armL: [-0.4 + 0.1 * Math.sin(t * 2 + k), 0, 0.5], armR: [-0.3, 0, -0.6] }); });
export const LYING = FALLEN.map((f) => f[0]);
