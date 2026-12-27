// The places and people of "the power nobody wants". Everything is a pure function of time.
//   createCity(ctx, { mode })  the city on its floating island (day / dusk / night), optionally standing in a meadow
//   createUnder(ctx)           the ledge under the city with the purple heart
import * as THREE from 'three';
import * as B from '../lie_comes_true/world.js'; import * as C from '../../lib/skycity.js';
import { contactShadows } from '../../lib/townsfolk.js';
export * from '../lie_comes_true/world.js'; export { C };
import { createPost } from '../dragon_fire/post.js'; import { beat, flame } from '../dragon_fire/world.js';
export { beat };
const { V, PI, F, T, mix, makePerson, stand, addPose, idle, POSES, rng } = B, { part, mesh } = F;

// ---------- the cast ----------
export const PLOY = { seed: 5, kid: true, female: true, detail: true, skin: 0xffdcc0, hair: 'pigtails', hairColor: 0x2a1a20, top: 'dress', topColor: 0xffc62e, bottomColor: 0xffdcc0, accent: 0xffffff, shoes: 0xe8453a, wide: 1 };
export const HEALER = { seed: 19, female: false, hair: 'bald', hairColor: 0x5a3420, top: 'coat', topColor: 0xf2efe6, bottomColor: 0x4a6a8a, accent: 0x2fa8a0, detail: true };
export const PEOPLE = B.FOLK.map((o, i) => ({ ...o, detail: true, hairColor: [0xa83c22, 0xc88a3a, 0x1c1c24, 0x5a3420, 0x8a4a24, 0x2b1a14, 0x5a3420, 0xa83c22][i] }));
// a person whose hair can turn white: P.white(0..1)
export function person(scene, o) {
  const P = makePerson(o), Q = makePerson({ ...o, hairColor: 0xf4f2ff }), a = [], b = [], D = []; P.root.traverse((m) => m.isMesh && a.push(m)); Q.root.traverse((m) => m.isMesh && b.push(m));
  a.forEach((m, i) => { const p = m.geometry.attributes.color, q = b[i].geometry.attributes.color; if (p && q && p.count === q.count && p.array.some((v, j) => Math.abs(v - q.array[j]) > 1e-4)) D.push([p, p.array.slice(), q.array.slice()]); }); let w = 0;
  P.white = (k) => { k = B.clamp01(k); if (Math.abs(k - w) < 1e-3) return; w = k; for (const [p, f, g] of D) { for (let j = 0; j < f.length; j++) p.array[j] = f[j] + (g[j] - f[j]) * k; p.needsUpdate = true; } };
  P.chest = (y = 1.1) => { P.root.updateMatrixWorld(true); return V(0, y, 0.2).applyMatrix4(P.joints.torso.matrixWorld); }; P.handAt = (s = 'R', y = -0.9) => { P.root.updateMatrixWorld(true); return V(0, y, 0.1).applyMatrix4(P.joints['elbow' + s].matrixWorld); };
  scene.add(P.root); return P;
}
// flying: body stretched forwards along ry
export const FLY = (t, ph = 0) => ({ shoulderL: [-2.95 + 0.06 * Math.sin(t * 5 + ph), 0, 0.12], shoulderR: [-2.95 + 0.06 * Math.sin(t * 5 + ph + 1), 0, -0.12], hipL: [0.12 + 0.12 * Math.sin(t * 6 + ph), 0, 0.05], hipR: [0.12 - 0.12 * Math.sin(t * 6 + ph), 0, -0.05], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0], head: [-0.75, 0, 0] });
export function fly(P, t, at, ry, { pitch = 1.25, roll = 0, ph = 0, pose, ex = 'cheer' } = {}) { P.root.visible = true; F.placeInAir(P.root, at, pitch, ry, roll, P.kid ? 1.9 : 2.9); P.setPose(pose || FLY(t, ph)); P.setExpression(ex); }
// Ohm's left hand holds Ploy's right one (she stands at his left). h: height of the joined hands
export function holdHands(O, P, { h = 2.05, k = 1, side = 1, fwd = 0.35, bias = 0.55 } = {}) { const a = O.root.position, b = P.root.position, q = O.root.rotation.y, m = V(mix(a.x, b.x, bias) + Math.sin(q) * fwd, Math.min(a.y, b.y) + h, mix(a.z, b.z, bias) + Math.cos(q) * fwd); B.reach(O, side > 0 ? 'L' : 'R', m, { k }); B.reach(P, side > 0 ? 'R' : 'L', m, { k, ...B.KID }); return m; }
export const SHAME = { head: [0.38, 0, 0], torso: [0.12, 0, 0], shoulderL: [0.05, 0, 0.06], shoulderR: [0.05, 0, -0.06] };
export const POINT = (t, i) => ({ ...POSES.pointFwd, shoulderR: [-1.5 + 0.07 * Math.sin(t * 7 + i), 0, -0.05], shoulderL: [-0.25, 0, 0.45], elbowL: [-1.2, 0, 0], torso: [0.12, -0.12, 0] });
export const LIE = { hipL: [0, 0, 0.05], hipR: [0, 0, -0.05], shoulderL: [0.05, 0, 0.12], shoulderR: [0.05, 0, -0.12] };

const SKY = { day: [{ mode: 'day', top: 0x2a7cf0, horizon: 0xb0e0ff, cloud: 0xffffff, cloudDark: 0xa9cdf4, cover: 0.36, swirl: 0.5 }, { mode: 'dusk', top: 0x4a3aa0, horizon: 0xff9a50, cloud: 0xffc090, cloudDark: 0x9a4a90, cover: 0.42, swirl: 0.6 }], night: [{ mode: 'night', top: 0x0a0c30, horizon: 0x3c2f7c, cloud: 0x5a4a9c, cloudDark: 0x1c1c4c, cover: 0.24, swirl: 0.4 }, null] };
const SEA = { day: [0xffffff, 0x8fb4ea], dusk: [0xffd2a0, 0x9a62b0], night: [0x8a7ad0, 0x2a2660] };
const lerpC = (u, a, b, k) => u.value.set(a).lerp(new THREE.Color(b), k);
export function createSky(ctx, { night = false, seaY = -120, sun = [0.1, 0.10, -1], sea = {}, clouds = true, kdir = [16, 30, 16], skySize = 1024 } = {}) {
  const { stage, scene } = ctx, post = createPost(stage), L = B.lighting(ctx, post, kdir), S = SKY[night ? 'night' : 'day'], K = F.gravitySky(stage, scene, { size: skySize, day: S[0], storm: S[1], sunDir: sun, sunColor: 0xffb060 }), low = { value: new THREE.Color() }, M = clouds ? C.cloudSea(scene, { y: seaY, ...sea }) : null;
  K.dome.material.uniforms.low = low; K.dome.material.fragmentShader = K.dome.material.fragmentShader.replace('uniform float k,', 'uniform vec3 low; uniform float k,').replace(', d.y, s * d.x', ', max(d.y, 0.012), s * d.x').replace('o *= mul;', 'o *= mul; o = mix(o, low, smoothstep(0.02, -0.55, d.y));');
  return { post, L, sky: K, sea: M, // dusk 0..1
    set(t, { dusk = 0, spin = 0.012, rot = null, look, look2, k, lo, seaMove = 1.2, sun: sn, rise = null } = {}) { T.tick(t); L.set(look ?? (night ? 'night' : 'day'), look2 ?? (night ? 'night' : 'gold'), k ?? dusk, lo); low.value.set(night ? 0x14143c : 0x3f94ea).lerp(new THREE.Color(night ? 0x14143c : 0x7a4a9c), dusk); K.update(t, { storm: dusk, spin, sun: sn ?? dusk }); if (rot !== null) K.u.rot.value = rot; if (M) { const [a, b] = night ? [SEA.night, SEA.night] : [SEA.day, SEA.dusk]; lerpC(M.material.uniforms.lit, a[0], b[0], dusk); lerpC(M.material.uniforms.shade, a[1], b[1], dusk); M.update(t, (o) => [o.x + t * seaMove, rise === null ? o.y : ((o.y * 3 + rise + 600) % 620 + 620) % 620 - 330, o.z, o.s]); } } };
}
export function createCity(ctx, { mode = 'day', people = 8, meadow = false, market = true, threads = 0, shadows = 8, heart = false, houses = 30, ...sky } = {}) {
  const { scene } = ctx, S = createSky(ctx, { night: mode === 'night', clouds: !meadow, ...sky }), I = C.skyIsland(scene, { mode, market, houses }), H = heart ? C.cityHeart(I.group, { size: 13, light: 1600, reach: 200 }) : null; if (H) H.group.position.y = -112;
  const P = PEOPLE.slice(0, people).map((o) => person(scene, o)), cs = contactShadows(scene, P.length + shadows, { y: 0.14, opacity: 0.42 }), TH = threads ? C.lifeThreads(scene, threads) : null; for (let i = 0; i < P.length + shadows; i++) cs.set(i, 0, -999, 0.01);
  const W = { ...S, island: I, H, people: P, cs, threads: TH, slot: (i) => P.length + 1 + i,          // shadow 0 is Ohm's
    update(t, o = {}) { S.set(t, o); I.set(t, o); if (H) H.set(t, { beat: beat(t), ...(o.heart || {}) }); },
    folk(t, fn) { P.forEach((p, i) => { const o = fn(i, p); p.root.visible = !!o; if (!o) return cs.set(i + 1, 0, -999, 0.01); if (o.fly) { fly(p, t, o.at, o.ry, o); cs.set(i + 1, o.at.x, o.at.z, 4.5, Math.min(5.5, o.at.y * 0.2)); } else { stand(p, o.x, o.z, o.ry, o.pose, o.ex, { y: o.y ?? 0, rx: o.rx ?? 0, rz: o.rz ?? 0 }); cs.set(i + 1, o.x, o.z, 3.2, Math.max(0, o.y ?? 0)); } }); } };
  return W;
}
// people of the market: some stand and talk, some walk, each on a way of their own
export const MARKET = [{ x: 14.2, z: -13.6, ry: -0.75 }, { x: -9, z: 12, a: 4.0, v: 3.8, dir: 1 }, { x: 18.2, z: 6.6, ry: -2.6 }, { x: -13, z: -3, ry: 2.2 }, { x: 8, z: 15, a: 2.0, v: 4.4, dir: -1 }, { x: -10.6, z: -4.8, ry: -1.0 }, { x: 5, z: -14.5, ry: 2.9 }, { x: 11, z: 11.5, a: 0.6, v: 3.4, dir: 1 }];
export const market = (t, ex = 'smile') => (i) => { const m = MARKET[i % 8]; if (!m.v) return { x: m.x, z: m.z, ry: m.ry, ex, pose: addPose({ ...POSES.relaxed, shoulderR: [-0.5 - 0.25 * Math.sin(t * 2 + i), 0, -0.15], elbowR: [-1.1, 0, 0] }, idle(t + i, 1.2)) }; const R = 14.5 + i * 0.7, a = m.a + m.dir * t * m.v / R; return { x: Math.cos(a) * R, z: Math.sin(a) * R, ry: -a + (m.dir > 0 ? 0 : PI), ex, pose: B.steps(t * m.v + i * 3) }; };

// ---------- under the city ----------
// A rock ledge (z -4 .. 26) with stairs behind; the heart hangs at HEART; the rock of the city is the roof; open sky all around.
export const HEART = V(0, 12.5, -20);
export function createUnder(ctx, { threads = 34, dusk = true, size = 8.5, people = false } = {}) {
  const { scene } = ctx, S = createSky(ctx, { seaY: -70, sun: [-0.55, 0.10, -1], sea: { inner: 40, count: 90 }, kdir: [-14, 12, 10] }), H = C.cityHeart(scene, { size, light: 150, reach: 80 }); H.group.position.copy(HEART);
  const led = C.rockBody(19, 26, { seed: 9, seg: 22, rings: 6, grass: 0x8a82a0, soil: [0x6e6688, 0x7a7294] }); led.position.set(0, 0, 9); led.scale.set(0.95, 1, 1.25); scene.add(led);
  const L = [], r = rng(8), st = [0x9a94ae, 0x8a849e, 0xa8a2ba]; for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 22, z = -8 + r() * 34; if (Math.hypot(x / 17, (z - 9) / 21) > 0.9) continue; L.push(part(new THREE.CylinderGeometry(1.5 + r(), 1.6 + r(), 0.3, 7), st[i % 3], x, 0.08, z, 0, r() * 6)); } for (let i = 0; i < 16; i++) L.push(part(new THREE.BoxGeometry(9, 1.25, 2.4), st[i % 3], 0, 0.6 + i * 1.2, 27 + i * 2.1)); for (const s of [-1, 1]) for (const [z, h] of [[-6, 7], [6, 10], [19, 13]]) { L.push(part(new THREE.CylinderGeometry(0.9, 1.3, h, 7), st[1], s * 14.5, h / 2, z), part(new THREE.IcosahedronGeometry(1.0, 0), 0xb46aff, s * 14.5, h + 0.9, z)); } scene.add(mesh(L));
  // the roof: the underside of the island
  const roof = C.rockBody(95, 30, { seed: 4, seg: 40, rings: 8, end: 0.12, grass: 0x6a6078, soil: [0x6a6078, 0x7d7488] }); roof.position.y = 66; roof.castShadow = false; scene.add(roof); const D = []; for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 10 + r() * 50, h = 6 + r() * 14; D.push(part(new THREE.ConeGeometry(1.5 + r() * 2.4, h, 6), [0x6a6078, 0x5c5470, 0x7d7488][i % 3], Math.cos(a) * d, 40 + d * 0.32 - h / 2, -10 + Math.sin(a) * d, PI)); } const dm = mesh(D); dm.castShadow = false; scene.add(dm);
  const TH = C.lifeThreads(scene, threads, { width: 0.12 }), ends = Array.from({ length: threads }, (_, i) => { const a = i * 2.39996, d = 8 + 34 * Math.sqrt((i + 0.5) / threads); return V(Math.cos(a) * d, 44 + d * 0.25, -16 + Math.sin(a) * d * 0.8); }), cs = contactShadows(scene, 4, { y: 0.32, opacity: 0.5 }), up = V(0, 6.4, 0).add(HEART);
  return { ...S, H, threads: TH, cs, ends, up, groundAt: () => 0.24, update(t, camera, { awake = 1, th = 1, beat: bt = beat(t), ...o } = {}) { S.set(t, o); H.set(t, { k: awake, beat: bt }); up.copy(H.group.position); up.y += 6.4; ends.forEach((e, i) => TH.set(i, e, V(up.x + 3.4 * Math.sin(i * 1.7), up.y - 1 + Math.cos(i * 2.1), up.z + 2.0 * Math.cos(i * 1.7)), camera, t, { k: typeof th === 'function' ? th(i) : th, bow: 2.6 })); } };
}
// ---------- things ----------

export const flameAt = (scene, o = {}) => flame(scene, { light: 14, reach: 22, ...o });
export function crate(color = 0xe8b04a) { return mesh([part(new THREE.BoxGeometry(1.5, 1.2, 1.2), color), part(new THREE.BoxGeometry(1.56, 0.18, 1.26), 0xffffff, 0, 0.12, 0), part(new THREE.BoxGeometry(0.2, 1.24, 1.26), 0xffffff)]); }
export function bench(scene) { const L = [part(new THREE.BoxGeometry(7.2, 0.3, 1.9), 0xb8804a, 0, 1.75, 0), part(new THREE.BoxGeometry(7.2, 1.0, 0.25), 0xc8905a, 0, 3.0, -1.0)]; for (const s of [-1, 1]) L.push(part(new THREE.BoxGeometry(0.4, 1.7, 1.7), 0x5a5a72, s * 3, 0.85, 0), part(new THREE.BoxGeometry(0.3, 1.9, 0.25), 0x5a5a72, s * 3, 2.4, -1.0)); const m = mesh(L); m.position.set(0.2, 0, 2.6); scene.add(m); return m; }

// threads that are seen through the rock (the city from outside)
export const xray = (TH, on = true) => TH.list.forEach((o) => { o.material.depthTest = !on; });
// a ring of light + shards when the heart cannot eat Ohm's hand
export function burst(scene, { color = 0xc070ff, n = 26, size = 0.5 } = {}) { const g = new THREE.Group(); scene.add(g); const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })), r = rng(5), sh = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(size * (0.5 + r()), 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), toneMapped: false })); g.add(m); return { m, d: V(r() - 0.5, r() - 0.4, r() - 0.5).normalize(), s: 6 + r() * 9 }; }); g.add(ring);
  return { set(u, at, camera, R = 12) { g.visible = u > 0 && u < 1.1; if (!g.visible) return; g.position.copy(at); ring.quaternion.copy(camera.quaternion); const k = 1 - Math.pow(1 - Math.min(1, u / 0.7), 3); ring.scale.setScalar(0.3 + k * R); ring.material.opacity = 0.8 * (1 - k); sh.forEach(({ m, d, s }, i) => { m.position.copy(d).multiplyScalar(s * (1 - Math.exp(-u * 3)) * 0.6); m.position.y -= 5 * u * u; m.rotation.set(u * 9 + i, u * 7, i); m.scale.setScalar(Math.max(0.001, 1 - u / 1.05)); }); } }; }
