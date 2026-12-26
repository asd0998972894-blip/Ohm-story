// The places of "the dragon that stole the fire" and everyone in them. Everything is a pure function of time.
//   createVillage(ctx)  snowy village at the foot of the mountain (windows can go out or come back along a wave)
//   createCave(ctx)     the cave on the summit with the stolen fires
//   createSlope(ctx)    the way up: a snowy slope with pines and rocks
//   createLedge(ctx)    the shelf in front of the cave, with the crevice, high above the village
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import * as D from '../../lib/dragon.js';
import { part, mesh } from '../../lib/floatworld.js';
import { createPerson, contactShadows } from '../../lib/townsfolk.js';
import { addPose, blendPose, idle, walk, clamp01, isBlinking } from '../../lib/actions.js';
import { rng } from '../../lib/stage.js';
import { createPost } from './post.js';

export const PI = Math.PI;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const mix = (a, b, k) => a + (b - a) * k;
export const E = { lin: (x) => x, in: (x) => x * x * x, in2: (x) => x * x, out: (x) => 1 - Math.pow(1 - x, 3), io: (x) => x * x * (3 - 2 * x) };
export function num(tr, t, e = E.io) { if (t <= tr[0][0]) return tr[0][1]; for (let i = 0; i < tr.length - 1; i++) { const [a, va] = tr[i], [b, vb, f] = tr[i + 1]; if (t <= b) { const k = (f || e)(clamp01((t - a) / (b - a || 1))); return Array.isArray(va) ? va.map((x, j) => x + (vb[j] - x) * k) : va + (vb - va) * k; } } return tr[tr.length - 1][1]; }
export const pick = (tr, t) => { let v = tr[0][1]; for (const [a, x] of tr) if (t >= a) v = x; return v; };
export const wob = (t, f = 1, p = 0) => Math.sin(t * f * 2 * PI + p);
export const steps = (d, { run = false, amount = 1, stride = run ? 9 : 5.1 } = {}) => walk(d / stride, { speed: 1, run, amount });
export const kick = (t, t0, k = 1, d = 7) => (t < t0 ? 0 : k * Math.exp(-(t - t0) * d));
// one heartbeat of the mountain: every BEAT seconds. beat(t) = 0..1
export const BEAT = 1.1;
export const beat = (t, t0 = 0, p = BEAT) => { const u = (((t - t0) / p) % 1 + 1) % 1; return Math.exp(-Math.pow((u - 0.05) / 0.05, 2)) + 0.7 * Math.exp(-Math.pow((u - 0.27) / 0.06, 2)); };

// keys: [[t, { p, l, f, r }, ease?], ...] with a little hand-held life on top
export function rig(camera, keys, t, { ease = E.io, shake = 0, near = 0.3, life = 1 } = {}) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], k = a === b ? 0 : (b[2] || ease)(clamp01((t - a[0]) / (b[0] - a[0] || 1))), A = a[1], B = b[1], m = (x, y) => x + (y - x) * k;
  const n = (s, f) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.3 + s * 1.7) * 0.4, d = Math.hypot(A.p[0] - A.l[0], A.p[1] - A.l[1], A.p[2] - A.l[2]) * 0.0022 * life;
  camera.position.set(m(A.p[0], B.p[0]) + n(1, 0.9) * d + n(5, 31) * shake, m(A.p[1], B.p[1]) + n(2, 1.1) * d + n(6, 37) * shake, m(A.p[2], B.p[2]) + n(8, 27) * shake * 0.5); camera.fov = m(A.f ?? 38, B.f ?? 38); camera.near = near; camera.updateProjectionMatrix();
  camera.lookAt(m(A.l[0], B.l[0]) + n(3, 0.8) * d, m(A.l[1], B.l[1]) + n(4, 1.0) * d, m(A.l[2], B.l[2])); camera.rotateZ(m(A.r ?? 0, B.r ?? 0) + n(7, 0.7) * 0.0022 * life + n(9, 29) * shake * 0.03); camera.updateMatrixWorld(true);
}

// ---------- the cast ----------
export const BAIKHAO = { seed: 5, kid: true, female: true, detail: true, skin: 0xffd9b8, hair: 'pigtails', hairColor: 0x3a2418, hat: 'none', top: 'puffer', topColor: 0xe8455a, bottomColor: 0x5a4a6a, accent: 0xffe08a, shoes: 0x8a5a3a, scarf: true, gloves: false, wide: 1 };
export const FOLK = [
  { seed: 9, female: false, hair: 'short', hairColor: 0x6a5a50, hat: 'beanie', top: 'coat', topColor: 0x7a5a3a, accent: 0xfff0d0, scarf: true, wide: 1.14 }, { seed: 8, female: true, hair: 'bun', hairColor: 0x8a4a24, hat: 'none', top: 'coat', topColor: 0x4a6aa8, accent: 0xffd23e, scarf: true },
  { seed: 12, female: false, hair: 'curly', hairColor: 0x1c1c24, hat: 'none', top: 'puffer', topColor: 0x3f8a5a, accent: 0xffd23e, skin: 0xa56a44, scarf: true }, { seed: 19, female: false, hair: 'side', hairColor: 0xd8d4d0, hat: 'none', top: 'coat', topColor: 0x6a4a6a, accent: 0xfff0d0, scarf: true },
  { seed: 23, female: true, hair: 'long', hairColor: 0x5a2a1a, hat: 'beanie', top: 'puffer', topColor: 0xd8843a, accent: 0xffffff, scarf: true, skin: 0xffd3b0 }, { seed: 31, female: true, hair: 'ponytail', hairColor: 0xc88a3a, hat: 'none', top: 'coat', topColor: 0x9a3a4a, accent: 0xfff0d0, scarf: true },
];
export const makePerson = (o) => createPerson({ hat: 'none', scarf: false, gloves: false, ...o });
export function stand(P, x, z, ry, pose, expr = 'neutral', { y = 0, rx = 0, rz = 0 } = {}) { P.root.rotation.set(rx, ry, rz, 'YXZ'); P.root.position.set(x, y, z); P.setPose(pose); P.setExpression(expr); }
export const shiver = (t, k = 1, ph = 0) => ({ shoulderL: [-1.05, -0.5, 0.15], elbowL: [-1.55 + 0.05 * k * Math.sin(t * 38 + ph), 0, 0], shoulderR: [-1.05, 0.5, -0.15], elbowR: [-1.55 + 0.05 * k * Math.sin(t * 41 + ph), 0, 0], torso: [0.12, 0.02 * k * Math.sin(t * 33 + ph), 0], head: [0.16, 0.03 * k * Math.sin(t * 36 + ph), 0], hipsY: -0.03 });
export function ohmActor(ctx, W) {
  const ohm = ctx.createOhm({ watch: false }); ctx.scene.add(ohm.root); const J = ohm.joints, world = (j, x, y, z) => { ohm.root.updateMatrixWorld(true); return V(x, y, z).applyMatrix4(j.matrixWorld); };
  return { ohm, joints: J, root: ohm.root,
    place(t, x, z, ry, pose, expr = 'neutral', { y = null, blink = true, rx = 0, rz = 0, shadow = 3.7 } = {}) { const gy = W?.groundAt?.(x, z) ?? 0, yy = y ?? gy; ohm.root.rotation.set(rx, ry, rz, 'YXZ'); ohm.root.position.set(x, yy, z); ohm.setPose(pose); ohm.setExpression(expr, blink && isBlinking(t)); W?.cs?.set(0, x, z, shadow, yy - gy, gy + 0.12); },
    headAt: (y = 0.6, z = 0, x = 0) => world(J.head, x, y, z), handR: (y = -1.2, z = 0.1, x = 0) => world(J.elbowR, x, y, z), handL: (y = -1.2, z = 0.1, x = 0) => world(J.elbowL, x, y, z) };
}
// soft light that keeps Ohm (black clothes) readable at night: from the side of the camera
export function keeper(scene, { color = 0xcfdcff, k = 26 } = {}) { const l = new THREE.PointLight(color, 0, 40, 1.2); scene.add(l); return { l, set(at, camera, m = 1) { const d = camera.position.clone().sub(at); d.y = Math.max(d.y, 0); const n = Math.min(9, d.length() * 0.8); d.normalize().multiplyScalar(n); l.position.copy(at).add(d).add(V(2, 4.5, 0)); l.intensity = k * m; } }; }
export const HOLD = { shoulderR: [-1.35, 0, -0.3], elbowR: [-0.75, 0, 0] };                                    // arm that holds the torch up in front

// ---------- fire ----------
// A flame that always burns straight up, wherever its holder goes. set(pos, on, t, { wind })
export function flame(scene, { scale = 1, light = 26, reach = 30, seed = 2, shadow = false } = {}) {
  const r = rng(seed), g = new THREE.Group(); scene.add(g); const mk = (c, k, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), transparent: true, opacity: o, depthWrite: false, toneMapped: false, fog: false });
  const L = [[0.50, 1.7, [1.0, 0.22, 0.03], 1.7, 0.75], [0.42, 1.55, [1.0, 0.36, 0.04], 1.9, 0.75], [0.30, 1.15, [1.0, 0.62, 0.10], 2.2, 0.85], [0.17, 0.7, [1.0, 0.92, 0.55], 2.6, 0.95]].map(([rad, h, c, k, o], i) => { const q = new THREE.SphereGeometry(rad, 9, 9), P = q.attributes.position; for (let j = 0; j < P.count; j++) { const y = Math.min(1, P.getY(j) / rad); if (y > 0) { P.setY(j, y * h); const s = Math.pow(1 - y, 0.55) * 0.55 + (1 - y) * 0.45; P.setX(j, P.getX(j) / Math.sqrt(Math.max(1e-3, 1 - y * y)) * s); P.setZ(j, P.getZ(j) / Math.sqrt(Math.max(1e-3, 1 - y * y)) * s); } } const m = new THREE.Mesh(q, mk(c, k, o)); m.renderOrder = 4 + i; g.add(m); return { m, ph: r() * 6.28 }; });
  const tongues = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mk([1, 0.5, 0.06], 2, 0.9)); m.renderOrder = 4; g.add(m); return { m, ph: i / 3 }; });
  const halo = T.glowSprite(g, { color: 0xff7a20, size: 7, intensity: 0.36 }); halo.position.y = 0.6; const L0 = new THREE.PointLight(0xff8a35, 0, reach, 1.5); L0.position.y = 1.1; g.add(L0); if (shadow) { L0.castShadow = true; L0.shadow.mapSize.set(512, 512); L0.shadow.bias = -0.004; L0.shadow.camera.near = 0.5; }
  return { group: g, light: L0, set(p, on, t, { wind = [0, 0], lit = 1 } = {}) { g.visible = on > 0.01; L0.intensity = 0; if (!g.visible) return; g.position.copy(p); const s = scale * on; g.scale.setScalar(s); const fl = 0.86 + 0.09 * Math.sin(t * 13 + seed) + 0.05 * Math.sin(t * 29 + seed * 2); L.forEach(({ m, ph }, i) => { m.scale.set(1 + 0.08 * Math.sin(t * 17 + ph), 0.82 + 0.24 * Math.sin(t * (11 + i * 2) + ph) ** 2, 1 + 0.08 * Math.cos(t * 15 + ph)); m.rotation.set(wind[1] * (0.5 + 0.2 * i) + 0.1 * Math.sin(t * 9 + ph), t * 1.5 + ph, -wind[0] * (0.5 + 0.2 * i) + 0.1 * Math.cos(t * 8 + ph)); });
      tongues.forEach(({ m, ph }) => { const u = (t * 1.3 + ph + seed * 0.31) % 1; m.position.set(0.25 * Math.sin(ph * 20 + t * 3) + wind[0] * u, 0.9 + u * 1.6, 0.25 * Math.cos(ph * 14 + t * 3) + wind[1] * u); m.scale.setScalar(Math.max(0.01, (1 - u) * 1.1)); m.rotation.set(t * 4, t * 3, 0); }); halo.material.opacity = Math.min(1, 0.5 + 0.35 * fl); L0.intensity = light * scale * fl * lit * Math.min(1, on * 1.4); } };
}
// torch in Ohm's right hand
export function torch(scene, O) {
  const g = new THREE.Group(); g.add(mesh([part(new THREE.CylinderGeometry(0.17, 0.12, 2.6, 8), 0x7a4e2c, 0, 0.2, 0), part(new THREE.CylinderGeometry(0.36, 0.22, 0.6, 8), 0x4a4654, 0, 1.55, 0), part(new THREE.CylinderGeometry(0.40, 0.40, 0.12, 8), 0xc8963a, 0, 1.8, 0)])); O.joints.elbowR.add(g); g.position.set(0, -1.12, 0.12); const F = flame(scene, { scale: 1.05, light: 24, reach: 40, seed: 3 });
  return { group: g, F, tip() { O.root.updateMatrixWorld(true); return V(0, 1.85, 0).applyMatrix4(g.matrixWorld); }, set(t, on = 1, { tilt = [1.45, 0, 0], wind = [0, 0], visible = true, lit = 1 } = {}) { g.visible = visible; g.rotation.set(...tilt); F.set(this.tip(), visible ? on : 0, t, { wind, lit }); } };
}
// candle held in both hands
export function candle(scene, P) {
  const g = new THREE.Group(); g.add(mesh([part(new THREE.CylinderGeometry(0.15, 0.17, 0.55, 10), 0xfff4dc, 0, 0.1, 0), part(new THREE.CylinderGeometry(0.42, 0.34, 0.12, 12), 0xc8963a, 0, -0.18, 0)])); scene.add(g); const F = flame(scene, { scale: 0.42, light: 9, reach: 20, seed: 5 });
  const smoke = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: 0xaab4cc, transparent: true, opacity: 0.3, depthWrite: false })); scene.add(m); return m; });
  return { group: g, F, set(t, on, { out = null, visible = true } = {}) { P.root.updateMatrixWorld(true); const a = V(0, -0.85, 0.2).applyMatrix4(P.joints.elbowL.matrixWorld), b = V(0, -0.85, 0.2).applyMatrix4(P.joints.elbowR.matrixWorld); g.visible = visible; g.position.copy(a.add(b).multiplyScalar(0.5)); const tip = g.position.clone().add(V(0, 0.44, 0)); F.set(tip, visible ? on : 0, t); smoke.forEach((m, i) => { const u = out === null ? -1 : t - out - i * 0.13; m.visible = visible && u > 0 && u < 2.2; if (!m.visible) return; m.position.set(tip.x + 0.25 * Math.sin(u * 3 + i) * u, tip.y + u * 1.6, tip.z); m.scale.setScalar(0.4 + u * 0.9); m.material.opacity = 0.34 * (1 - u / 2.2); }); return tip; } };
}

// ---------- light ----------
const LOOK = {                                                                                             // key, sky/ground light, rim, fill, fog, exposure, grade
  night: { key: [0xa8c0ff, 1.7], hemi: [0x7a90d8, 0x38406a, 0.85], rim: [0x9a8cff, 1.6], fill: [0x5a6ab0, 0.5], fog: [0x2a3468, 0.0014], exp: 1.12, tint: [0.96, 0.99, 1.07], sat: 1.2, con: 1.1, lift: [0.008, 0.012, 0.035], bloom: 0.42, vig: 0.42 },
  dark: { key: [0x90aaf0, 1.1], hemi: [0x5a70b8, 0x283058, 0.75], rim: [0x8aa0ff, 1.1], fill: [0x4a5aa0, 0.35], fog: [0x1c2550, 0.0018], exp: 1.05, tint: [0.94, 0.99, 1.09], sat: 1.08, con: 1.12, lift: [0.006, 0.01, 0.032], bloom: 0.45, vig: 0.5 },
  cave: { key: [0x8aa6ff, 0.5], hemi: [0x5a68b0, 0x4a3040, 0.62], rim: [0x7a9cff, 1.4], fill: [0x5a4a80, 0.35], fog: [0x1a1c3c, 0.003], exp: 1.12, tint: [1.02, 0.99, 1.02], sat: 1.2, con: 1.1, lift: [0.012, 0.01, 0.03], bloom: 0.5, vig: 0.5 },
  dawn: { key: [0xffb060, 3.6], hemi: [0xffd0a8, 0x7a6a90, 1.35], rim: [0xffa070, 1.8], fill: [0xa090d8, 0.8], fog: [0xf6b890, 0.0010], exp: 1.02, tint: [1.03, 1.0, 0.96], sat: 1.22, con: 1.08, lift: [0.018, 0.012, 0.03], bloom: 0.4, vig: 0.36 },
  day: { key: [0xfff0d0, 3.2], hemi: [0xcfe8ff, 0x8fae80, 1.3], rim: [0xffffff, 1.0], fill: [0xa8c8ff, 0.5], fog: [0xcfe4ff, 0.0009], exp: 1.0, tint: [1.02, 1.0, 0.99], sat: 1.22, con: 1.08, lift: [0.01, 0.012, 0.03], bloom: 0.32, vig: 0.3 },
};
function lighting(ctx, post, kdir) {
  const { scene, lights, stage } = ctx, { key, hemi, rim, fill } = lights, c = new THREE.Color(); scene.fog = new THREE.FogExp2(0xffffff, 0.001); scene.background = null; scene.add(key.target); stage.camera.far = 4000; Object.assign(key.shadow, { bias: -0.0006, normalBias: 0.05, radius: 3 }); key.shadow.mapSize.set(2048, 2048);
  const mc = (o, a, b, k) => o.set(a).lerp(c.set(b), k), u = post.u;
  return {
    set(a = 'night', b = a, k = 0, { dim = 1, exp = 1, fog = 1 } = {}) { const A = LOOK[a], B = LOOK[b], m = (x, y) => x + (y - x) * k; mc(key.color, A.key[0], B.key[0], k); key.intensity = m(A.key[1], B.key[1]) * dim; mc(hemi.color, A.hemi[0], B.hemi[0], k); mc(hemi.groundColor, A.hemi[1], B.hemi[1], k); hemi.intensity = m(A.hemi[2], B.hemi[2]) * dim; mc(rim.color, A.rim[0], B.rim[0], k); rim.intensity = m(A.rim[1], B.rim[1]) * dim; mc(fill.color, A.fill[0], B.fill[0], k); fill.intensity = m(A.fill[1], B.fill[1]) * dim; mc(scene.fog.color, A.fog[0], B.fog[0], k); scene.fog.density = m(A.fog[1], B.fog[1]) * fog;
      u.exposure.value = m(A.exp, B.exp) * exp; u.tint.value.set(...[0, 1, 2].map((i) => m(A.tint[i], B.tint[i]))); u.sat.value = m(A.sat, B.sat); u.contrast.value = m(A.con, B.con); u.lift.value.set(...[0, 1, 2].map((i) => m(A.lift[i], B.lift[i]))); u.bloom.value = m(A.bloom, B.bloom); u.vig.value = m(A.vig, B.vig); },
    focus(x, z, r = 40, { y = 0, dir = kdir, h = 60 } = {}) { const d = V(...dir).normalize(), D0 = Math.max(120, r * 2); key.target.position.set(x, y, z); key.position.set(x, y, z).addScaledVector(d, D0); key.target.updateMatrixWorld(); const s = key.shadow.camera; Object.assign(s, { left: -r, bottom: -r, right: r, top: r, near: 1, far: D0 * 2 + h }); key.shadow.bias = -0.0004 * Math.max(1, r / 60); key.shadow.normalBias = 0.05 * Math.max(1, r / 50); s.updateProjectionMatrix(); },
  };
}
// sky that can move from night to dawn: two skies, the second fades in
export function sky(scene, { night = {}, dawn = {} } = {}) {
  const u = { t: { value: 0 }, k: { value: 0 }, moon: { value: V(-0.42, 0.42, -0.8).normalize() }, sun: { value: V(0.3, 0.06, -1).normalize() }, day: { value: 0 } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, k, day; uniform vec3 moon, sun; varying vec3 vD; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 3.1; a *= 0.5; } return s; }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0); vec3 N = mix(vec3(0.115, 0.16, 0.42), vec3(0.012, 0.02, 0.085), pow(y, 0.55)); vec3 W = mix(vec3(1.05, 0.56, 0.26), vec3(0.24, 0.32, 0.72), pow(y, 0.5)); vec3 B = mix(vec3(0.72, 0.86, 1.0), vec3(0.13, 0.36, 0.85), pow(y, 0.55)); W = mix(W, B, day);
        vec2 q = d.xz / (0.22 + y) * 1.3 + t * 0.012; float a = length(q) * 0.25; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; float c = smoothstep(0.46, 0.74, fbm(q)) * smoothstep(0.0, 0.16, d.y);
        N = mix(N, vec3(0.13, 0.17, 0.40), c * 0.75); W = mix(W, mix(vec3(1.25, 0.72, 0.55), vec3(1.0), day), c * 0.8);
        vec2 g = vec2(atan(d.z, d.x) * 60.0, asin(d.y) * 70.0), id = floor(g); float r = h(id); if (r > 0.93) { vec2 f = fract(g) - 0.5 - (vec2(h(id + 3.0), h(id + 7.0)) - 0.5) * 0.6; N += vec3(0.9, 0.95, 1.2) * smoothstep(0.12, 0.0, length(f)) * (0.6 + 0.4 * sin(t * 3.0 + r * 900.0)) * (1.0 - c) * smoothstep(0.05, 0.3, d.y); }
        float md = dot(d, moon); N += vec3(0.9, 0.95, 1.15) * smoothstep(0.9982, 0.9988, md) * 1.5 + vec3(0.25, 0.32, 0.6) * pow(max(md, 0.0), 60.0) * 0.6;
        float sd = dot(d, sun); W += vec3(1.5, 0.9, 0.4) * smoothstep(0.9965, 0.998, sd) * 1.6 + vec3(1.0, 0.5, 0.2) * pow(max(sd, 0.0), 24.0) * 0.55;
        gl_FragColor = vec4(mix(N, W, k), 1.0); }` }), s = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), m); s.renderOrder = -10; s.frustumCulled = false; scene.add(s);
  return { mesh: s, u, set(t, k = 0, camera = null, day = 0) { u.t.value = t; u.k.value = k; u.day.value = day; if (camera) s.position.copy(camera.position); } };
}
let PX = 1920;                                                                                             // picture height, so that points keep their size in small previews
export function snowfall(scene, { count = 700, area = 70, height = 40, size = 0.34, speed = 4, seed = 4 } = {}) {
  const r = rng(seed), g = new THREE.BufferGeometry(), a = new Float32Array(count * 3), b = new Float32Array(count); for (let i = 0; i < count; i++) { a.set([r() * area, r() * height, r() * area], i * 3); b[i] = r(); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(b, 1));
  const u = { t: { value: 0 }, c: { value: V() }, A: { value: V(area, height, area) }, s: { value: size }, w: { value: new THREE.Vector2(0.6, 0) }, v: { value: speed }, k: { value: 1 }, px: { value: PX }, col: { value: new THREE.Color(0.85, 0.93, 1.15) } };
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'attribute float aR; uniform float t, s, v, px; uniform vec3 c, A; uniform vec2 w; varying float vA; void main(){ vec3 q = position + vec3(t * w.x + sin(t * (0.6 + aR) + aR * 30.0) * 0.8, -t * v * (0.6 + 0.7 * aR), t * w.y + cos(t * 0.7 + aR * 20.0) * 0.8); q = c + mod(q - c + A * 0.5, A) - A * 0.5; vec4 e = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = clamp(px * s * (0.5 + aR) / -e.z, 1.0, px * 0.011); vA = smoothstep(1.5, 6.0, -e.z) * (0.45 + 0.55 * aR); }', fragmentShader: 'uniform vec3 col; uniform float k; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(col, smoothstep(1.0, 0.25, d) * vA * k); }' })); p.frustumCulled = false; p.renderOrder = 8; scene.add(p);
  return { u, set(t, camera, { k = 1, wind = [0.6, 0], v = speed, col = null } = {}) { u.t.value = t; u.c.value.copy(camera.position); u.k.value = k; u.w.value.set(...wind); u.v.value = v; if (col) u.col.value.setRGB(...col); p.visible = k > 0.01; } };
}
// rising embers
export function embers(scene, { count = 90, seed = 6 } = {}) {
  const r = rng(seed), g = new THREE.BufferGeometry(), a = new Float32Array(count * 4); for (let i = 0; i < count * 4; i++) a[i] = r(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4)); const u = { t: { value: 0 }, p: { value: V() }, R: { value: V(4, 14, 1) }, k: { value: 1 }, px: { value: PX } };
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'attribute vec4 a; uniform float t, k, px; uniform vec3 p, R; varying float vA; void main(){ float f = fract(a.w + t * (0.16 + 0.2 * a.y) * R.z), an = a.x * 6.28 + t * 0.6; vec3 q = p + vec3(cos(an) * R.x * sqrt(a.z) * (0.6 + f), f * R.y, sin(an) * R.x * sqrt(a.z) * (0.6 + f)); vA = sin(f * 3.14) * k; vec4 e = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = clamp(px * 0.13 * (0.5 + a.y) / -e.z, 1.0, px * 0.008); }', fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(3.0, 1.25, 0.25) * pow(max(0.0, 1.0 - d), 1.6) * vA, 1.0); }' })); p.frustumCulled = false; p.renderOrder = 7; scene.add(p);
  return { set(t, at, { r: R = 4, h = 14, speed = 1, k = 1 } = {}) { u.t.value = t; u.p.value.copy(at); u.R.value.set(R, h, speed); u.k.value = k; p.visible = k > 0.01; } };
}
// tumbling rocks: L = [{ t0, t1, a:[x,y,z], b:[x,y,z], s, arc }]
export function rocks(scene, L, { seed = 3, color = 0x5c6f86, u = null } = {}) {
  const r = rng(seed), ms = L.map((o) => { const q = new THREE.IcosahedronGeometry(1, 1), P = q.attributes.position, h = {}; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => v.toFixed(2)).join(), f = h[k] || (h[k] = 0.78 + r() * 0.42); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); } q.computeVertexNormals(); const base = new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true }), m = new THREE.Mesh(q, u ? D.snowMat(base, u) : base); m.castShadow = m.receiveShadow = true; m.scale.setScalar(o.s); scene.add(m); return m; });
  return { ms, set(t) { L.forEach((o, i) => { const m = ms[i], k = (t - o.t0) / (o.t1 - o.t0); m.visible = k >= 0 && (k <= 1 || o.stay); if (!m.visible) return; const f = Math.min(1, k); m.position.set(mix(o.a[0], o.b[0], f), mix(o.a[1], o.b[1], o.fall === false ? f : f * f) + (o.arc || 0) * 4 * f * (1 - f), mix(o.a[2], o.b[2], f)); m.rotation.set(f * (o.w || 5) + i, f * 3 + i * 2, f * 2); }); } };
}

// ---------- ground ----------
export function terrain(scene, h, { size = 400, seg = 110, x = 0, z = 0, color = 0xc4d0e6, color2 = 0xaebcd8, colorAt = null, u = null } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-PI / 2); g.translate(x, 0, z); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getZ(i), jx = (Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1, k = size / seg * 0.3; const X = a + jx * k, Z = b - jx * k; P.setXYZ(i, X, h(X, Z), Z); } const q = g.toNonIndexed(), Q = q.attributes.position, C = new Float32Array(Q.count * 3), c = new THREE.Color(), a = new THREE.Color(color), b = new THREE.Color(color2);
  for (let i = 0; i < Q.count; i += 3) { const X = (Q.getX(i) + Q.getX(i + 1) + Q.getX(i + 2)) / 3, Z = (Q.getZ(i) + Q.getZ(i + 1) + Q.getZ(i + 2)) / 3; c.copy(a).lerp(b, Math.abs(Math.sin(X * 3.7 + Z * 5.1) * 0.7)); if (colorAt) colorAt(c, X, Z, Q.getY(i)); for (let k = 0; k < 3; k++) C.set([c.r, c.g, c.b], (i + k) * 3); } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.computeVertexNormals(); const base = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }), m = new THREE.Mesh(q, u ? D.snowMat(base, u) : base); m.receiveShadow = true; scene.add(m); return m;
}
const base = (ctx, kdir, look) => { PX = ctx.stage.height; const post = createPost(ctx.stage), L = lighting(ctx, post, kdir); L.set(look); const cs = contactShadows(ctx.scene, 14, { opacity: 0.4 }); return { post, L, cs }; };

// ---------- the village ----------
// The mountain stands to the north (-z). Village centre (0, 0), open square of radius ~20 in the middle.
export const VILLAGE = { inner: 13, outer: 62, count: 74 };
export function createVillage(ctx, { mode = 'night', mountain = true, mz = -430, seed = 11, people = 6, snowy = 1, avoid = () => false, green = 0 } = {}) {
  const { scene } = ctx, B = base(ctx, [-0.5, 0.8, 0.55], mode === 'night' ? 'night' : 'dawn'), snow = D.snowU({ snow: snowy, lo: 0.3, hi: 0.5 }), S = T.WORLD, W = new THREE.Group(); W.scale.setScalar(S); scene.add(W);
  const hill = (x, z) => { const r = Math.hypot(x, z); return r < 200 ? 0 : 26 * smooth((r - 200) / 160) * (0.55 + 0.45 * Math.sin(x * 0.021) * Math.cos(z * 0.017)); }; const g = terrain(scene, hill, { size: 1500, seg: 90, color: 0xc6d2e8, color2: 0xb0bedb });
  const path = new THREE.Mesh(new THREE.CircleGeometry(19, 30), new THREE.MeshStandardMaterial({ color: 0xc2cfe6, roughness: 1 })); path.rotation.x = -PI / 2; path.position.y = 0.06; path.receiveShadow = true; scene.add(path);
  const vill = T.village(W, { inner: VILLAGE.inner, outer: VILLAGE.outer, count: VILLAGE.count, mode: 'night', kind: 'house', lit: 1, spacing: 9.5, seed, avoid: (x, z) => (Math.abs(x) < 5.5 && z > 0) || avoid(x, z) });
  const r = rng(seed + 3), tp = []; while (tp.length < 150) { const a = r() * 6.28, d = 66 + r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!(Math.abs(x) < 9 && z > 0) && !(Math.abs(x) < 34 && z < -66)) tp.push([x, z]); } T.toonTrees(W, { positions: tp, kind: 'pine', mode: 'night', scale: [1.0, 2.1], seed, heightAt: (x, z) => hill(x * S, z * S) / S });
  // windows: a wave of light that leaves or comes back. lit(world position) = 1 where the light is on
  const wu = { mode: { value: 0 }, w: { value: -1e4 }, k: { value: 1 }, dir: { value: new THREE.Vector2(0, 1) } };
  D.snowify(W, snow, (o) => o.material.emissiveIntensity > 1); W.traverse((o) => { if (o.isMesh && o.material.emissiveIntensity > 1 && o.material.emissive.r > 0.5) { const m = o.material.clone(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { wMode: wu.mode, wW: wu.w, wK: wu.k, wD: wu.dir }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPW;').replace('#include <project_vertex>', '#include <project_vertex>\nvPW = (modelMatrix * vec4(transformed, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPW; uniform float wMode, wW, wK; uniform vec2 wD;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat wd = (wMode < 0.5 ? dot(vPW.xz, wD) : length(vPW.xz)) + sin(floor(vPW.x / 9.0) * 5.1 + floor(vPW.z / 9.0) * 3.3) * 6.0; float wo = wMode < 0.5 ? smoothstep(wW - 3.0, wW + 3.0, wd) : 1.0 - smoothstep(wW - 3.0, wW + 3.0, wd); totalEmissiveRadiance *= mix(0.0, 1.0, wo) * wK; diffuseColor.rgb = mix(vec3(0.05, 0.07, 0.14), diffuseColor.rgb, wo);'); }; m.customProgramCacheKey = () => 'win'; o.material = m; } });
  const M = mountain ? D.createMountainDragon() : null; if (M) { M.root.position.set(0, -4, mz); scene.add(M.root); M.u.heartP.value.set(0, 62, mz + 88); }
  const far = new THREE.Group(); { const q = [], rr = rng(5); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28 + 0.1, d = 760 + rr() * 200, h = 90 + rr() * 150; if (mountain && Math.abs(Math.atan2(Math.cos(a), -Math.sin(a))) < 0.5) continue; const c = new THREE.ConeGeometry(h * 1.2, h, 7, 3); q.push(part(c, 0x5a6c98, Math.cos(a) * d, h / 2 - 12, Math.sin(a) * d, 0, rr() * 6, 0)); } const m = mesh(q); m.castShadow = false; m.material = D.snowMat(m.material, snow); far.add(m); } scene.add(far);
  const SK = sky(scene), SN = snowfall(scene), G = makePerson(BAIKHAO), C = candle(scene, G), folk = FOLK.slice(0, people).map((o) => makePerson(o)); scene.add(G.root); folk.forEach((p) => scene.add(p.root));
  return { ...B, M, SK, SN, G, C, folk, snow, wu, vill, spots: vill.spots.map(([x, z]) => [x * S, z * S]), groundAt: hill,
    windows(modeN, w, k = 1, dir = [0, 1]) { wu.mode.value = modeN; wu.w.value = w; wu.k.value = k; wu.dir.value.set(...dir); } };
}

// ---------- the cave ----------
// Round room of radius ~27, opening towards +z, fires at (0, 0, -6).
export function createCave(ctx) {
  const { scene } = ctx, B = base(ctx, [0.15, 0.55, 1], 'cave'), r = rng(21);
  const q = new THREE.IcosahedronGeometry(1, 14), P = q.attributes.position, tri = []; const f = (x, y, z) => { const n = D.ridged(x * 2.6 + z * 1.3 + 4, y * 2.8 + z * 1.1 + 2), k = 0.86 + 0.3 * n; return V(x * 30 * k, y * 27 * k + 3, z * 33 * k); }; for (let i = 0; i < P.count; i += 3) { const v = [0, 1, 2].map((j) => f(P.getX(i + j), P.getY(i + j), P.getZ(i + j))), c = v[0].clone().add(v[1]).add(v[2]).divideScalar(3); if (c.z > 12 && Math.hypot(c.x / 11.5, (c.y - 5) / 13) < 1) continue; if (c.y < -5) continue; tri.push(...v); }
  const g = new THREE.BufferGeometry().setFromPoints(tri), C = new Float32Array(tri.length * 3), c = new THREE.Color(), a = new THREE.Color(0x5a6284), b = new THREE.Color(0x474a6c); for (let i = 0; i < tri.length; i += 3) { c.copy(a).lerp(b, Math.abs(Math.sin(i * 1.7))); for (let k = 0; k < 3; k++) C.set([c.r, c.g, c.b], (i + k) * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); const u = D.snowU({ snow: 0, at: [0, -4, -6], radius: 34, crack: 0.16 }), wall = new THREE.Mesh(g, D.snowMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }), u)); wall.receiveShadow = true; scene.add(wall);
  const gh = (x, z) => 0.25 * Math.sin(x * 0.4) * Math.cos(z * 0.36) * smooth((Math.hypot(x, z) - 8) / 8) - (z > 30 ? (z - 30) * 0.5 : 0); terrain(scene, gh, { size: 110, seg: 50, color: 0x6d7398, color2: 0x5a6088, u, colorAt: (cc, x, z) => { if (z > 20) cc.lerp(new THREE.Color(0xdfe9fb), smooth((z - 20) / 8)); } });
  const rs = []; for (let i = 0; i < 46; i++) { const an = r() * 6.28, d = 20 + r() * 8, x = Math.cos(an) * d, z = Math.sin(an) * d; if (z > 12 && Math.abs(x) < 11) continue; const s = 0.8 + r() * 2.4; rs.push(part(new THREE.IcosahedronGeometry(1, 0), [0x5a6284, 0x6a7296, 0x4a4f72][i % 3], x, s * 0.35, z, r() * 3, r() * 3, 0, [s, s * 0.9, s * 1.1])); } for (let i = 0; i < 26; i++) { const an = r() * 6.28, d = 6 + r() * 16, h = 3 + r() * 6, q2 = new THREE.ConeGeometry(0.5 + r() * 0.8, h, 6); rs.push(part(q2, 0x525a7e, Math.cos(an) * d, 27 - d * 0.32 - h * 0.2, Math.sin(an) * d - 2, PI, 0, 0)); } scene.add(mesh(rs));
  // the stolen fires: a big heap with little lamps, candles and lanterns in it
  const F0 = V(0, 0.4, -6), heap = []; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.28; heap.push(part(new THREE.CylinderGeometry(0.34, 0.4, 5.2, 7), i % 2 ? 0x6a4026 : 0x553420, Math.cos(an) * 1.5, 1.0, F0.z + Math.sin(an) * 1.5, Math.sin(an) * 0.95, 0, -Math.cos(an) * 0.95)); } for (let i = 0; i < 15; i++) { const an = i / 15 * 6.28 + 0.2, d = 4.2 + (i % 3) * 0.7, x = Math.cos(an) * d, z = F0.z + Math.sin(an) * d; heap.push(part(new THREE.CylinderGeometry(0.42, 0.5, 0.2, 6), 0xc8963a, x, 0.3, z), part(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 6), 0x54432e, x, 0.8, z), part(new THREE.ConeGeometry(0.5, 0.4, 6), 0xc8963a, x, 1.45, z)); } scene.add(mesh(heap));
  const big = [flame(scene, { scale: 3.0, light: 23, reach: 60, seed: 4, shadow: true }), flame(scene, { scale: 2.4, light: 0, seed: 7 }), flame(scene, { scale: 2.2, light: 0, seed: 9 }), flame(scene, { scale: 2.0, light: 0, seed: 12 })], bp = [[0, 0.8, 0], [1.4, 0.4, 0.8], [-1.5, 0.4, 0.5], [0.2, 0.4, 1.7]].map((v) => V(...v).add(F0)); const lamps = T.floaters(scene, { count: 40, center: [0, 0.4, F0.z], area: 11, height: 1.8, color: 0xffb040, size: 1.0, rise: 0 });
  const SK = sky(scene), EM = embers(scene, { count: 110 });
  return { ...B, SK, EM, u, F0, groundAt: gh, wall, fire(t, on = 1) { big.forEach((f, i) => f.set(bp[i], on, t)); EM.set(t, F0, { r: 3, h: 18, k: on }); lamps.points.visible = on > 0.3; lamps.update(t); } };
}

// ---------- the way up ----------
// A slope that climbs towards -z: height = 0.42 * -z, with a path that winds through pines and rocks.
export const slopeY = (x, z) => -z * 0.42 + 1.1 * Math.sin(x * 0.11 + z * 0.05) * smooth((Math.abs(x - pathX(z)) - 5) / 12) + smooth((Math.abs(x - pathX(z)) - 9) / 26) * 9 * (0.5 + 0.5 * Math.sin(z * 0.06 + x * 0.02));
export const pathX = (z) => 6 * Math.sin(z * 0.035);
export function createSlope(ctx) {
  const { scene } = ctx, B = base(ctx, [-0.6, 0.75, 0.35], 'night'), r = rng(31), u = D.snowU({ snow: 1, at: [0, 60, -170], radius: 80, crack: 0.06 });
  // near the top the snow is melting: patches of wet, dark rock and steam
  const melt = (z) => smooth((-z - 70) / 90); terrain(scene, slopeY, { size: 420, seg: 120, z: -80, color: 0xc6d2e8, color2: 0xb0bedb, colorAt: (c, x, z) => { const h = 1 - D.ridged(x * 0.045 + 3, z * 0.045); if (h < melt(z) * 0.5) c.set(0x76869e).lerp(new THREE.Color(0x5c6a84), h * 1.6); else if (Math.abs(x - pathX(z)) < 4.4) c.lerp(new THREE.Color(0xb6c6e4), 0.75); } });
  const tp = []; while (tp.length < 120) { const z = 90 - r() * 260, x = (r() - 0.5) * 190; if (Math.abs(x - pathX(z)) > 11 && r() > melt(z) * 0.7) tp.push([x, z]); } const G = new THREE.Group(); scene.add(G); T.toonTrees(G, { positions: tp, kind: 'pine', mode: 'night', scale: [1.7, 3.6], heightAt: (x, z) => slopeY(x, z) - 0.5 });
  const rs = []; for (let i = 0; i < 90; i++) { const z = 80 - r() * 260, s = 0.8 + r() * r() * 5, x = pathX(z) + (r() < 0.5 ? -1 : 1) * (6 + s + r() * 46); rs.push(part(new THREE.IcosahedronGeometry(1, 1), [0x5c6f86, 0x6a7c94][i % 2], x, slopeY(x, z) + s * 0.2, z, r() * 3, r() * 3, 0, [s * 1.2, s, s])); } G.add(mesh(rs)); D.snowify(G, u);
  // the summit ahead: rock teeth and the glowing mouth of the cave
  const top = [], N = 13; for (let i = 0; i < N; i++) { const a = (i / (N - 1) - 0.5) * 2.6, x = Math.sin(a) * 120, z = -370 - Math.cos(a) * 40, h = 70 + 70 * Math.cos(a) + r() * 26; if (Math.abs(x) < 14) continue; top.push(part(new THREE.ConeGeometry(h * 0.8, h, 7, 3), 0x55698a, x, 84 + h * 0.3, z, 0, r() * 6, 0)); } top.push(part(new THREE.ConeGeometry(120, 150, 8, 3), 0x5a6e90, 0, 170, -430)); const TM = mesh(top); TM.material = D.snowMat(TM.material, u); scene.add(TM); const glow = T.glowSprite(scene, { color: 0xff8a30, size: 28, intensity: 0.8, position: [0, 102, -226] });
  const steam = Array.from({ length: 26 }, (_, i) => { const m = T.glowSprite(scene, { color: 0xa8b8dc, size: 1, intensity: 0.34 }); const z = -96 - r() * 90; return { m, x: pathX(z) + (r() - 0.5) * 34, z, p: r(), s: 0.8 + r() * 1.4 }; });
  const arch = new THREE.Mesh(new THREE.CircleGeometry(6, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.36, 0.08), toneMapped: false, fog: false })); arch.position.set(0, 98, -227); scene.add(arch);
  const SK = sky(scene), SN = snowfall(scene, { count: 600 });
  return { ...B, SK, SN, u, glow, groundAt: slopeY, steam(t) { for (const o of steam) { const k = (t * 0.32 + o.p) % 1; o.m.position.set(o.x + Math.sin(t + o.p * 9) * 0.8, slopeY(o.x, o.z) + k * 9, o.z); o.m.scale.setScalar(o.s * (3 + k * 5)); o.m.material.opacity = 0.5 * Math.sin(k * PI); } } };
}

// ---------- the ledge in front of the cave ----------
// Flat shelf (radius ~32) on the mountain; cave mouth behind it at z = -24, the valley with the village far below in front.
// The crevice runs across at z = 5..9, x = -13..3 (only drawn in the scenes that need it).
export const ledgeY = (x, z) => { const r = Math.hypot(x * 0.9, z - 4), n = 0.35 * Math.sin(x * 0.5 + 1) * Math.cos(z * 0.45) * smooth((r - 9) / 9); if (z < -20) return n + smooth((-z - 20) / 22) * 34 * (0.75 + 0.25 * Math.sin(x * 0.13)); return n - smooth((r - 30) / 60) * 74 - Math.max(0, r - 60) * 0.5; };
export function createLedge(ctx, { crack = false, village = true, look = 'night' } = {}) {
  const { scene } = ctx, B = base(ctx, [-0.55, 0.75, 0.5], look), r = rng(41), u = D.snowU({ snow: 1, at: [-5, -3, 7], radius: 13, crack: 0.42 });
  terrain(scene, ledgeY, { size: 300, seg: 100, color: 0xc4d0e6, color2: 0xaebcd8, u, colorAt: (c, x, z, y) => { if (y < -30 || z < -24) c.lerp(new THREE.Color(0x6a7c98), 0.55); } });
  // cave mouth: an arch of big stones, dark inside
  const st = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI, x = Math.cos(a) * 9.4, y = Math.sin(a) * 12.5 + 0.5, s = 3.6 + r() * 2.0; st.push(part(new THREE.IcosahedronGeometry(1, 1), [0x5c6f86, 0x6a7c94, 0x50627a][i % 3], x * (1 + r() * 0.1), y, -21 + r() * 2, r() * 3, r() * 3, 0, [s, s * 0.9, s * 1.2])); } for (let i = 0; i < 30; i++) { const a = r() * PI, d = 1.35 + r() * 1.3, x = Math.cos(a) * 11 * d, y = Math.sin(a) * 14 * d, s = 4 + r() * 4; st.push(part(new THREE.IcosahedronGeometry(1, 0), [0x5c6f86, 0x6a7c94, 0x50627a][i % 3], x, y, -27 - r() * 5, r() * 3, r() * 3, 0, [s * 1.3, s, s])); } for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 21 + r() * 8, x = Math.cos(a) * d, z = 4 + Math.sin(a) * d, s = 0.7 + r() * 1.6; if (z < -12 && Math.abs(x) < 9) continue; st.push(part(new THREE.IcosahedronGeometry(1, 0), 0x647690, x, ledgeY(x, z) + s * 0.2, z, r() * 3, r() * 3, 0, [s * 1.2, s, s])); } const SM = mesh(st); SM.material = D.snowMat(SM.material, u); scene.add(SM);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(12.5, 28), new THREE.MeshBasicMaterial({ color: 0x0a0a1c })); hole.position.set(0, 4, -20.6); scene.add(hole); const inner = T.glowSprite(scene, { color: 0xff7a28, size: 24, intensity: 0.8, position: [0, 5, -18] });
  // the crevice
  let CR = null; if (crack) { const g = new THREE.Group(); scene.add(g); const N = 15, up = [], dn = []; for (let i = 0; i <= N; i++) { const k = i / N, x = -14 + 18 * k, w = 1.75 * Math.pow(Math.sin(PI * Math.min(1, k * 0.96 + 0.02)), 0.7), c = 7 + 1.1 * Math.sin(k * 7) + (r() - 0.5) * 0.8; up.push(V(x, 0.42, c - w - r() * 0.5)); dn.push(V(x, 0.42, c + w + r() * 0.5)); } const t3 = [], uv = []; for (let i = 0; i < N; i++) { t3.push(up[i], dn[i], up[i + 1], dn[i], dn[i + 1], up[i + 1]); uv.push(0, i, 1, i, 0, i + 1, 1, i, 1, i + 1, 0, i + 1); } const q = new THREE.BufferGeometry().setFromPoints(t3); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const cu = { k: { value: 0.5 }, t: { value: 0 } }, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: cu, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k, t; varying vec2 vU; varying vec3 vP; void main(){ float e = 1.0 - abs(vU.x * 2.0 - 1.0); float n = 0.75 + 0.25 * sin(vP.x * 3.1 + t * 1.3) * sin(vP.z * 4.0 - t); vec3 c = mix(vec3(0.02, 0.015, 0.04), vec3(0.35, 0.04, 0.03), smoothstep(0.05, 0.5, e) * (0.35 + 0.65 * k)); c += vec3(3.4, 0.85, 0.16) * pow(e, 2.2) * n * k; gl_FragColor = vec4(c, 1.0); }' }); g.add(new THREE.Mesh(q, m)); const lips = []; for (const [arr, s] of [[up, -1], [dn, 1]]) arr.forEach((p, i) => { const z = 0.55 + r() * 0.75; lips.push(part(new THREE.IcosahedronGeometry(1, 0), [0x5c6f86, 0x50627a][i % 2], p.x + r() * 0.4, 0.15, p.z + s * z * 0.75, r() * 3, r() * 3, 0, [z * 1.25, z * 0.75, z])); }); const lm = mesh(lips); lm.material = D.snowMat(lm.material, u); g.add(lm); const l = new THREE.PointLight(0xff4a1a, 0, 30, 1.4); l.position.set(-5, 2.2, 7); g.add(l); CR = { group: g, light: l, set(t, k) { cu.k.value = k; cu.t.value = t; l.intensity = 34 * k; } }; }
  // the village far below
  const VG = new THREE.Group(); VG.position.set(20, -92, 330); VG.scale.setScalar(2.2); let win = null; if (village) { scene.add(VG); T.village(VG, { inner: 8, outer: 46, count: 60, mode: 'night', kind: 'house', lit: 0, spacing: 9, seed: 11 }); D.snowify(VG, D.snowU({ snow: 1, lo: 0.3, hi: 0.5 })); const m = terrain(scene, (x, z) => -93 + 60 * smooth((Math.hypot(x - 20, z - 330) - 190) / 300), { size: 1500, seg: 60, z: 420, x: 20 }); const q = [], rr = rng(8); for (let i = 0; i < 16; i++) { const a = -0.3 + i / 15 * 3.8, d = 820 + rr() * 200, h = 150 + rr() * 170; q.push(part(new THREE.ConeGeometry(h * 1.2, h, 7, 3), 0x5a6c98, 20 + Math.cos(a) * d, h / 2 - 100, 330 + Math.sin(a) * d * 0.9, 0, rr() * 6, 0)); } const fm = mesh(q); fm.castShadow = false; fm.material = D.snowMat(fm.material, D.snowU()); scene.add(fm); }
  const SK = sky(scene), SN = snowfall(scene, { count: 600 });
  return { ...B, SK, SN, u, inner, CR, VG, groundAt: ledgeY };
}

// the girl holds her candle in front of her chest; hug = 1 closer to the body
export const hugCandle = (t, k = 1) => ({ shoulderL: [-0.2, -0.42, 0.05], elbowL: [-1.0, 0, 0], shoulderR: [-0.2, 0.42, -0.05], elbowR: [-1.0, 0, 0], torso: [0.06, 0.015 * k * Math.sin(t * 34), 0], head: [0.14, 0.02 * k * Math.sin(t * 31), 0] });
// ice that grows out of the ground around somebody's feet
export function iceRing(scene, spots, { seed = 5 } = {}) {
  const r = rng(seed), L = [], m = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.1, emissive: 0x2a7ad0, emissiveIntensity: 0.35, flatShading: true, transparent: true, opacity: 0.86 }); spots.forEach(([x, z, R = 1.6], j) => { for (let i = 0; i < 13; i++) { const a = r() * 6.28, d = R * (0.75 + r() * 0.7), h = 0.5 + r() * 1.3, g = new THREE.ConeGeometry(0.16 + r() * 0.24, h, 5); g.translate(0, h / 2, 0); const q = new THREE.Mesh(g, m); q.position.set(x + Math.cos(a) * d, 0, z + Math.sin(a) * d); q.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); scene.add(q); L.push({ q, d: r() * 0.6, j }); } });
  return { set(k) { for (const { q, d } of L) { const s = smooth((k * 1.6 - d)); q.visible = s > 0.01; q.scale.set(s, s, s); } } };
}
export const ry2 = (from, to) => Math.atan2(to[0] - from[0], to[2 in to ? 2 : 1] - from[2 in from ? 2 : 1]);
