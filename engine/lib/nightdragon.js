// The night dragon: a long black dragon with a golden, glowing belly, big enough to ride (used first in the episode "dragon_moon").
// Its whole body is drawn along a line of points (`spine`, head first, world coordinates), so it can fly along any path, coil around something or lie down.
//   const d = createNightDragon(); scene.add(d.root);
//   d.pose(t, { spine: [Vector3...], up, roll, wing: 0..1 folded..open, flap, bend, tear: 0..1 ripped wings, legs: 0 tucked..1 standing, headR, jaw, lid, look, glow })
//   d.seat(0.2) -> Matrix4 of a place on its back (x = its left, y = up, z = forward);  d.mouth() -> where fire leaves the mouth
//   right: a fixed sideways direction instead of `up` (for a neck that bends right back; add neckRoll: PI to keep the head upright)
//   trail(curve, dist, length) -> spine that follows a curve;  coil(...) -> spine that lies in a ring
// Everything is a pure function of the values that are passed in.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part } from './floatworld.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, k) => a + (b - a) * k, smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), cone = (r, h, n = 5) => { const g = new THREE.ConeGeometry(r, h, n); g.translate(0, h / 2, 0); return g; };
export const NIGHT = { skin: 0x23264a, skin2: 0x171a38, plate: 0xffb43a, horn: 0xe9dcc0, spike: 0x4a3f86, web: 0x4b3a8e, web2: 0x2a2358, eye: 0xffc23a, mouth: 0x5a1a30, rim: 0x7f8cff };

// black scales that stay readable at night: soft violet edge light, and a belly that glows from the fire inside
function scales(u, { glow = false, side = THREE.FrontSide, tear = false, rough = 0.5 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0.05, flatShading: true, side });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${glow ? 'attribute vec2 aG; varying vec2 vG;' : ''}${tear ? 'attribute vec2 aU; varying vec2 vWU;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${glow ? 'vG = aG;' : ''}${tear ? 'vWU = aU;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uGlow, uT, uRim, uTear; uniform vec3 uRimC, uGold; ${glow ? 'varying vec2 vG;' : ''}${tear ? 'varying vec2 vWU;' : ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${tear ? `if (uTear > 0.0) { float a = vWU.x, v = vWU.y, j = 0.05 * sin(v * 31.0) + 0.03 * sin(v * 67.0 + a); for (int i = 0; i < 5; i++) { float c = i == 0 ? 0.55 : i == 1 ? 1.42 : i == 2 ? 2.35 : i == 3 ? 2.75 : 3.5, dp = i == 0 ? 0.5 : i == 1 ? 0.72 : i == 2 ? 0.45 : i == 3 ? 0.8 : 0.55; if (abs(a - c + j) < uTear * 0.2 * smoothstep(1.0 - dp, 1.0, v)) discard; } if (length(vec2((a - 1.9) * 1.1, (v - 0.62) * 3.0)) < 0.24 * uTear || length(vec2(a - 3.1, (v - 0.4) * 3.2)) < 0.2 * uTear) discard; }` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat rf = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.6); totalEmissiveRadiance += uRimC * rf * uRim;\n${glow ? 'float bw = 0.72 + 0.28 * sin(vG.y * 26.0 - uT * 5.0); totalEmissiveRadiance += uGold * vG.x * uGlow * bw;' : ''}${tear ? 'totalEmissiveRadiance += vec3(0.32, 0.14, 0.42) * 0.10 * uRim + uGold * 0.05 * uGlow * (1.0 - vWU.y);' : ''}`);
  };
  m.customProgramCacheKey = () => `night${glow}${tear}${side}`; return m;
}
const mesh = (list, m) => { const o = new THREE.Mesh(mergeGeometries(list, false), m); o.castShadow = o.receiveShadow = true; return o; };
const joint = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

// ---------- head: long snout, horns swept back, golden slit eyes. Looks along +z, the neck comes in at the origin ----------
function head(u, C) {
  const g = new THREE.Group(), M = scales(u), L = [], T = [];
  L.push(part(ico(1, 2), C.skin, 0, 0.35, 0.9, 0, 0, 0, [1.45, 1.15, 1.75]), part(ico(1, 1), C.skin2, 0, 0.25, 2.9, 0.06, 0, 0, [0.92, 0.62, 1.75]), part(ico(1, 1), C.skin, 0, 0.62, 2.3, 0.18, 0, 0, [0.6, 0.38, 1.6]), part(ico(0.5, 1), C.skin2, 0, 0.42, 4.35, 0, 0, 0, [1.35, 0.8, 0.9]));
  for (const s of [-1, 1]) {
    L.push(part(ico(1, 1), C.skin2, s * 0.95, 1.12, 1.75, 0.25, s * 0.3, s * -0.35, [0.62, 0.22, 0.95]));                         // heavy brow over the eye
    L.push(part(ico(1, 1), C.skin, s * 1.15, -0.1, 0.9, 0, 0, 0, [0.55, 0.6, 0.95]));
    let p = V(s * 0.75, 1.2, 0.2), d = V(s * 0.28, 0.62, -0.85); for (let i = 0; i < 5; i++) { const l = 1.15 - i * 0.08, r0 = 0.40 - i * 0.075; const q = new THREE.CylinderGeometry(Math.max(0.02, r0 - 0.075), r0, l, 6); q.translate(0, l / 2, 0); d.normalize(); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); L.push(part(q, C.horn, p.x, p.y, p.z)); p = p.clone().addScaledVector(d, l * 0.94); d.add(V(s * 0.04, i < 2 ? -0.22 : 0.34, 0)); }
    for (let i = 0; i < 3; i++) L.push(part(cone(0.22 - i * 0.03, 1.5 - i * 0.3, 4), i ? C.spike : C.horn, s * (1.35 - i * 0.05), -0.25 - i * 0.32, 0.25 - i * 0.1, -1.9 + i * 0.1, 0, s * (0.7 + i * 0.1)));   // spikes behind the cheek
    T.push(part(ico(0.13, 0), 0xffa040, s * 0.36, 0.62, 4.62));                                                                       // warm nostrils
    for (let i = 0; i < 5; i++) L.push(part(cone(0.1 + (i === 4 ? 0.05 : 0), 0.34 + (i === 4 ? 0.3 : 0), 4), 0xfff3dc, s * (0.78 - i * 0.07), -0.05, 2.1 + i * 0.52, PI, 0, 0));
  }
  for (let i = 0; i < 4; i++) L.push(part(cone(0.24, 0.85 - i * 0.12, 4), C.spike, 0, 1.35 - i * 0.02 - (i === 0 ? 0.45 : 0), 1.2 - i * 0.7 + (i === 0 ? 0.9 : 0), -0.7, PI / 4, 0));
  g.add(mesh(L, M)); const nose = mesh(T, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); nose.castShadow = false; g.add(nose);
  const jaw = joint(g, 0, -0.32, 0.7), J = [part(ico(1, 1), C.skin2, 0, -0.18, 1.9, 0, 0, 0, [0.82, 0.32, 1.95]), part(ico(1, 1), C.skin, 0, -0.2, 0.3, 0, 0, 0, [1.05, 0.5, 0.95])]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) J.push(part(cone(0.09, 0.3, 4), 0xfff3dc, s * (0.6 - i * 0.06), 0.02, 1.6 + i * 0.55)); for (let i = 0; i < 3; i++) J.push(part(cone(0.16, 0.6, 4), C.spike, 0, -0.42, 2.6 - i * 0.7, PI - 0.5, 0, 0)); jaw.add(mesh(J, M));
  const throat = new THREE.Mesh(ico(1, 2), new THREE.MeshBasicMaterial({ color: 0x5a1a30, toneMapped: false })); throat.scale.set(0.62, 0.3, 1.5); throat.position.set(0, -0.16, 2.2); g.add(throat);
  const eyes = [-1, 1].map((s) => { const e = joint(g, s * 1.02, 0.72, 1.95); e.rotation.set(-0.05, s * 0.82, 0); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14), new THREE.MeshStandardMaterial({ color: C.eye, emissive: C.eye, emissiveIntensity: 1.1, roughness: 0.2 })); ball.scale.set(1, 0.9, 0.7); e.add(ball);
    const pu = joint(e), p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshBasicMaterial({ color: 0x0a0612 })); p.scale.set(0.55, 1.55, 0.5); p.position.z = 0.27; pu.add(p); const h = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); h.position.set(-0.12, 0.15, 0.36); e.add(h);
    const lid = joint(e), q = new THREE.SphereGeometry(0.54, 16, 8, 0, PI * 2, 0, PI / 2), lm = mesh([part(q, C.skin2)], scales(u, { side: THREE.DoubleSide })); lm.scale.z = 0.78; lid.add(lm); const low = joint(e), lo = lm.clone(); low.add(lo); return { ball, pu, p, h, lid, low, s }; });
  return { g, jaw, throat, eyes, nose, set({ jaw: j = 0, lid = 0.25, look = [0, 0], sad = 0, glow = 1, fire = 0, pupil = 1 } = {}) {
    jaw.rotation.x = 0.05 + j * 0.62; const c = mix(0.35, 1.0, clamp(glow)); throat.material.color.setRGB(0.35 * c + 5.0 * fire, 0.10 * c + 2.4 * fire, 0.12 + 0.5 * fire); nose.material.color.setScalar(0.25 + 1.0 * glow + 2 * fire);
    for (const e of eyes) { e.lid.rotation.set(mix(-0.5, 1.5, lid), 0, e.s * (0.32 - sad * 0.75)); e.low.rotation.set(PI + mix(0.75, -0.15, lid > 0.8 ? (lid - 0.8) * 5 : 0), 0, 0); e.pu.rotation.set(-look[1], look[0], 0); e.p.scale.x = 0.55 * pupil; e.h.visible = lid < 0.6; e.ball.material.emissiveIntensity = 0.55 + 0.75 * glow; } } };
}

// ---------- wing: five long fingers, flat like a real flying wing. x = away from the body, y = up, z = forward ----------
const LEN = [16.5, 15.6, 13.6, 11.4, 9.0], AO = [-0.22, 0.24, 0.66, 1.06, 1.42], AF = [1.30, 1.36, 1.42, 1.48, 1.54], NU = 4, NV = 6;
function wing(side, u, C) {
  const g = new THREE.Group(), n = 5 * NU * NV * 6 + 3, geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), U = new Float32Array(n * 2), K = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  { const a = new THREE.Color(C.web), b = new THREE.Color(C.web2), c = new THREE.Color(); let i = 0; for (let k = 0; k < 5; k++) for (let x = 0; x < NU; x++) for (let y = 0; y < NV; y++) { c.copy(a).lerp(b, 0.75 * (y / NV) + 0.25 * hash(k * 9 + x, y)); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) { U.set([k + (x + dx) / NU, (y + dy) / NV], i * 2); K.set([c.r, c.g, c.b], i * 3); i++; } } for (let j = 0; j < 3; j++) { K.set([a.r, a.g, a.b], i * 3); i++; } }
  geo.setAttribute('aU', new THREE.BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.BufferAttribute(K, 3)); const web = new THREE.Mesh(geo, scales(u, { side: THREE.DoubleSide, tear: true, rough: 0.7 })); web.castShadow = true; web.receiveShadow = true; web.frustumCulled = false; g.add(web);
  const M = scales(u), bone = (r0, r1) => { const q = new THREE.CylinderGeometry(r1, r0, 1, 6); q.translate(0, 0.5, 0); const m = mesh([part(q, C.skin)], M); g.add(m); return m; }, arm = [bone(0.7, 0.5), bone(0.5, 0.36)], fing = LEN.map(() => [bone(0.26, 0.2), bone(0.2, 0.07)]), claw = mesh([part(cone(0.3, 1.6, 5), C.horn)], M); g.add(claw); const UP = V(0, 1, 0), d = V();
  const put = (m, a, b) => { d.subVectors(b, a); m.position.copy(a); m.scale.set(1, Math.max(0.01, d.length()), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
  return { group: g, set(open = 1, bend = 0) {
    const k = clamp(open), S = V(), El = V(side * mix(1.6, 3.6, k), mix(2.4, 0.9, k), mix(-1.2, -0.7, k)), W = V(side * mix(2.0, 7.6, k), mix(2.6, 0.7, k), mix(1.4, 1.9, k)); const R0 = 24;
    const F = LEN.map((l, i) => { const a = mix(AF[i], AO[i], k), L = l * mix(0.72, 1, k); return (v) => { const x = W.x + side * Math.cos(a) * L * v, z = W.z - Math.sin(a) * L * v, r = Math.hypot(x, z) / R0; return V(x, W.y - bend * 7.5 * r * r - (1 - k) * v * (3.0 + i * 0.35) + 0.5 * k * Math.sin(v * PI), z); }; });
    const B = (v) => V(side * 0.4, -0.3, mix(-0.5, mix(-6, -8.6, k), v)); F.push(B); let i = 0; const w = (p) => { P[i++] = p.x; P[i++] = p.y; P[i++] = p.z; };
    for (let j = 0; j < 5; j++) { const a = F[j], b = F[j + 1], q = (x, y) => { const s = 4 * x * (1 - x), v = y * (1 - 0.17 * s * y * mix(0.4, 1, k)), p = a(v).lerp(b(v), x); p.y -= 1.0 * s * y * k; return p; }, G = []; for (let x = 0; x <= NU; x++) { G.push([]); for (let y = 0; y <= NV; y++) G[x].push(q(x / NU, y / NV)); } for (let x = 0; x < NU; x++) for (let y = 0; y < NV; y++) { w(G[x][y]); w(G[x + 1][y]); w(G[x][y + 1]); w(G[x + 1][y]); w(G[x + 1][y + 1]); w(G[x][y + 1]); } }
    w(S); w(W); w(V(side * 0.6, 0, mix(1.5, 4.2, k))); geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    put(arm[0], S, El); put(arm[1], El, W); fing.forEach((f, j) => { const m = F[j](0.5); put(f[0], W, m); put(f[1], m, F[j](1)); }); claw.position.copy(W); claw.rotation.set(0.9, 0, -side * 0.5);
  } };
}

// ---------- the dragon ----------
const NS = 46, NQ = 14, rad = (s) => { const a = [[0, 0.95], [0.06, 0.92], [0.14, 1.15], [0.24, 2.15], [0.34, 2.45], [0.46, 2.1], [0.56, 1.55], [0.75, 0.85], [0.92, 0.36], [1, 0.12]]; for (let i = 0; i < a.length - 1; i++) if (s <= a[i + 1][0]) return mix(a[i][1], a[i + 1][1], smooth((s - a[i][0]) / (a[i + 1][0] - a[i][0]))); return 0.12; };
export function createNightDragon({ colors = NIGHT, scale = 1 } = {}) {
  const C = colors, K = scale, root = new THREE.Group(), u = { uGlow: { value: 1 }, uT: { value: 0 }, uRim: { value: 0.5 }, uTear: { value: 0 }, uRimC: { value: new THREE.Color(C.rim) }, uGold: { value: new THREE.Color(1.5, 0.62, 0.10) } };
  const geo = new THREE.BufferGeometry(), n = NS * NQ * 6, P = new Float32Array(n * 3), col = new Float32Array(n * 3), aG = new Float32Array(n * 2); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  { const a = new THREE.Color(C.skin), b = new THREE.Color(C.skin2), p = new THREE.Color(C.plate), c = new THREE.Color(); let i = 0; for (let s = 0; s < NS; s++) for (let q = 0; q < NQ; q++) { const an = (q + 0.5) / NQ * 2 * PI, belly = Math.sin(an) < -0.62 && s < NS * 0.8, edge = Math.sin(an) < -0.35 && !belly; c.copy(a).lerp(b, hash(s, q)); if (belly) c.copy(p).multiplyScalar(s % 2 ? 0.5 : 0.42); if (edge) c.lerp(new THREE.Color(0x3a2c5a), 0.5); for (const [ds] of [[0], [1], [0], [0], [1], [1]]) { col.set([c.r, c.g, c.b], i * 3); aG.set([belly ? (s % 2 ? 1 : 0.62) * (1 - 0.7 * smooth((s / NS - 0.55) / 0.25)) : edge ? 0.06 : 0, (s + ds) / NS], i * 2); i++; } } }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aG', new THREE.BufferAttribute(aG, 2)); const body = new THREE.Mesh(geo, scales(u, { glow: true })); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; root.add(body);
  const M = scales(u), NN = 24, sp = new THREE.InstancedMesh(mergeGeometries([part(cone(0.42, 1.5, 4), C.spike, 0, 0, 0, -0.55, PI / 4, 0)]), M, NN); sp.castShadow = true; sp.frustumCulled = false; root.add(sp);
  const tip = mesh([part(new THREE.OctahedronGeometry(1, 0), C.spike, 0, 0, -1.2, 0, 0, 0, [1.3, 0.22, 2.0])], M); root.add(tip);
  const H = joint(root), hd = head(u, C); hd.g.scale.setScalar(1.12); H.add(hd.g); H.matrixAutoUpdate = false;
  const wj = [1, -1].map((s) => { const a = joint(root), b = joint(a), w = wing(s, u, C); b.add(w.group); a.matrixAutoUpdate = false; return { a, b, w, s }; });
  const legs = []; for (const [s0, big] of [[0.25, 0], [0.52, 1]]) for (const s of [1, -1]) { const a = joint(root), h = joint(a, s * (big ? 1.45 : 1.55), -0.9, 0), z = big ? 1.12 : 1; h.scale.setScalar(z); h.add(mesh([part(ico(1, 1), C.skin, 0, -0.9, 0, 0, 0, 0, [0.72, 1.5, 0.95])], M)); const kn = joint(h, 0, -2.0, 0.1); kn.add(mesh([part(new THREE.CylinderGeometry(0.5, 0.32, 2.0, 6), C.skin2, 0, -0.9, 0), part(ico(0.55, 1), C.skin, 0, 0, 0)], M)); const ft = joint(kn, 0, -1.85, 0); ft.add(mesh([part(ico(1, 1), C.skin2, 0, -0.1, 0.45, 0, 0, 0, [0.62, 0.34, 0.95]), ...[-1, 0, 1].map((k) => part(cone(0.16, 0.8, 5), C.horn, k * 0.36, -0.15, 1.1, 1.75, k * 0.25, 0))], M)); a.matrixAutoUpdate = false; legs.push({ a, h, kn, ft, s0, s, big }); }
  let frames = []; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion();
  const frameAt = (s) => { const x = clamp(s) * NS, i = Math.min(NS - 1, Math.floor(x)), k = x - i, a = frames[i], b = frames[i + 1], X = a.X.clone().lerp(b.X, k).normalize(), Y = a.Y.clone().lerp(b.Y, k).normalize(), F = X.clone().cross(Y).normalize(); return { p: a.p.clone().lerp(b.p, k), X, Y, F, r: mix(a.r, b.r, k) }; };
  const mat = (f, up = 0) => new THREE.Matrix4().makeBasis(f.X, f.Y, f.F).setPosition(f.p.clone().addScaledVector(f.Y, up));
  const api = {
    root, u, head: hd, scale: K, wings: wj, legs, frameAt,
    seat(s = 0.2, up = 0.95) { const f = frameAt(s); return mat(f, f.r * up); },
    at(s, x = 0, y = 0, z = 0) { return V(x * K, y * K, z * K).applyMatrix4(mat(frameAt(s))); },
    mouth(z = 5) { return V(0, -0.1, z).applyMatrix4(hd.g.matrixWorld); }, headAt(x, y, z) { return V(x, y, z).applyMatrix4(hd.g.matrixWorld); },
    pose(t, { spine, up = V(0, 1, 0), right = null, roll = 0, neckRoll = 0, wing: w = 1, flap = 0, bend = null, tear = 0, legs: lg = 0, legR = null, headR = [0, 0, 0], glow = 1, rim = 0.5, breath = 1, stretch = 1, wingR = null, ...face } = {}) {
      u.uT.value = t; u.uGlow.value = glow; u.uRim.value = rim; u.uTear.value = tear; const cv = new THREE.CatmullRomCurve3(spine), D = 1e-3; frames = [];
      for (let i = 0; i <= NS; i++) { const s = i / NS, p = cv.getPoint(s), F = cv.getPoint(Math.max(0, s - D)).sub(cv.getPoint(Math.min(1, s + D))).normalize(), uh = typeof up === 'function' ? up(s) : up, X = right ? right.clone().addScaledVector(F, -right.dot(F)) : V().crossVectors(uh, F); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); const Y = V().crossVectors(F, X), ro = mix(neckRoll, roll, smooth(s / 0.25)) * (1 - 0.6 * smooth((s - 0.55) / 0.4)); if (ro) { X.applyAxisAngle(F, ro); Y.applyAxisAngle(F, ro); } frames.push({ p, X, Y, F, r: rad(s) * K * (1 + 0.025 * breath * Math.sin(t * 1.9) * (s > 0.2 && s < 0.5 ? 1 : 0)) }); }
      let i = 0; const ring = frames.map((f, s) => Array.from({ length: NQ }, (_, q) => { const a = q / NQ * 2 * PI, sn = Math.sin(a), o = f.r * (1 + 0.05 * (hash(s, q) - 0.5)); return f.p.clone().addScaledVector(f.X, Math.cos(a) * o * 0.94).addScaledVector(f.Y, sn * o * (sn < 0 ? 0.96 : 1.08)); })), v = (p) => { P[i++] = p.x; P[i++] = p.y; P[i++] = p.z; };
      for (let s = 0; s < NS; s++) for (let q = 0; q < NQ; q++) { const a = ring[s][q], b = ring[s][(q + 1) % NQ], c = ring[s + 1][q], d = ring[s + 1][(q + 1) % NQ]; v(a); v(c); v(b); v(b); v(c); v(d); } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      for (let j = 0; j < NN; j++) { const s = 0.02 + j / NN * 0.93, f = frameAt(s), k = K * mix(0.75, 1.15, smooth(s / 0.25)) * mix(1, 0.3, smooth((s - 0.4) / 0.55)); q4.setFromRotationMatrix(m4.makeBasis(f.X, f.Y, f.F)); sp.setMatrixAt(j, new THREE.Matrix4().compose(f.p.clone().addScaledVector(f.Y, f.r * 0.98), q4, V(k, k, k))); } sp.instanceMatrix.needsUpdate = true;
      { const f = frameAt(1); tip.position.copy(f.p); tip.quaternion.setFromRotationMatrix(m4.makeBasis(f.X, f.Y, f.F)); tip.scale.setScalar(K * 1.15); }
      { const f = frames[0]; H.matrix.copy(mat(f)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...headR, 'YXZ'))).scale(V(K, K, K)); hd.set({ glow, ...face }); }
      const bd = bend ?? 0; wj.forEach(({ a, b, w: W, s }) => { const f = frameAt(0.26), [o, fl] = wingR && s < 0 ? wingR : [w, flap]; a.matrix.copy(mat(f, f.r * 0.55)).scale(V(K, K, K)); b.position.set(s * 1.5, 0, 0); b.rotation.set(0, 0, s * fl); W.set(o, bd); });
      legs.forEach((l, j) => { const f = frameAt(l.s0); l.a.matrix.copy(mat(f)).scale(V(K, K, K)); const o = legR?.[j] ?? null, ph = Math.sin(t * 2 + j) * 0.05; l.h.rotation.set(o ? o[0] : mix(l.big ? 1.15 : 0.95, -0.35, lg) + ph, 0, l.s * mix(0.12, 0.28, lg)); l.kn.rotation.x = o ? o[1] : mix(l.big ? 0.5 : -1.5, l.big ? 0.75 : 0.35, lg); l.ft.rotation.x = o ? (o[2] ?? 0) : mix(0.9, l.big ? -0.4 : 0, lg); });
      root.updateMatrixWorld(true);
    },
  };
  return api;
}

// ---------- spines ----------
export const trail = (curve, dist, L = 40, { n = 13, wave = 0, t = 0, up = V(0, 1, 0), f = 2.6 } = {}) => { const T = curve.getLength(); return Array.from({ length: n }, (_, i) => { const s = i / (n - 1), d = dist - s * L, k = d / T, p = k >= 0 && k <= 1 ? curve.getPointAt(k) : (() => { const e = k < 0 ? 0 : 1, q = curve.getPointAt(e), g = curve.getTangentAt(e); return q.addScaledVector(g, d - e * T); })(); return p.addScaledVector(up, wave * Math.sin(s * 7 - t * f) * s * (1.4 - s)); }); };
// a ring on the ground around `c`: starts with the head resting near angle a0 and winds inwards or outwards
export const coil = (c, { r0 = 11, r1 = 8, a0 = 0, turns = 1.15, y = 2.0, headY = 1.4, n = 15, dir = 1, lift = 0 } = {}) => Array.from({ length: n }, (_, i) => { const s = i / (n - 1), a = a0 + dir * s * turns * 2 * PI, r = mix(r0, r1, smooth(s)); return V(c.x + Math.cos(a) * r, c.y + mix(headY, y, smooth(s / 0.22)) * mix(1, 0.25, smooth((s - 0.5) / 0.5)) + lift * smooth(1 - s / 0.2), c.z + Math.sin(a) * r); });
