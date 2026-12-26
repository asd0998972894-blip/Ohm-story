// Dragons in the Toon World style (used first in the episode "dragon_fire").
//   createDragon()          a young dragon that sits, flies, curls up, listens and cries (sitting height about 8.5, Ohm = 5.7)
//   createMountainDragon()  a dragon as big as a mountain: asleep it IS the mountain (rock, snow, ridge), wake = 1 lifts the head and opens the wings
//   dragonHead()            the head both share, so that everybody can see they are family (also for a hill that turns out to have an eye)
//   snowify(root, u)        lays snow on every upward face of any object (u.snow 0..1)
// Everything is a pure function of the values that are passed in, so any frame can be drawn in any order.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part } from './floatworld.js';
import { rng } from './stage.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const ico = (r, d = 2) => new THREE.IcosahedronGeometry(r, d), cone = (r, h, n = 6) => { const g = new THREE.ConeGeometry(r, h, n); g.translate(0, h / 2, 0); return g; };

export const BABY = { skin: 0x1fa79a, skin2: 0x168579, belly: 0xffe2a6, horn: 0xfff0cc, spike: 0xff8a3a, web: 0xff7a3c, eye: 0xffb21e, mouth: 0x8a2436 };
export const ROCK = { skin: 0x55788a, skin2: 0x426276, belly: 0x9aa6a8, horn: 0xb9b6c4, spike: 0x3f5068, web: 0x64568a, eye: 0xffb020, mouth: 0x6a2030 };
export const GRASS = { skin: 0x5fb44a, skin2: 0x4a9a3e, belly: 0x8fce5c, horn: 0xcabf9a, spike: 0x3f8a3a, web: 0x5fb44a, eye: 0xffb020, mouth: 0x6a2030 };

// ---------- snow and heart glow, added to any standard material ----------
export function snowU({ snow = 1, heart = 0, at = [0, 0, 0], radius = 60, color = 0xeaf3ff, lo = 0.42, hi = 0.62, crack = 0.09 } = {}) {
  return { snow: { value: snow }, heart: { value: heart }, heartP: { value: V(...at) }, heartR: { value: radius }, snowC: { value: new THREE.Color(color) }, snowE: { value: new THREE.Vector2(lo, hi) }, crackS: { value: crack } };
}
export function snowMat(base, u) {
  const m = base.clone();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSnow: u.snow, uHeart: u.heart, uHeartP: u.heartP, uHeartR: u.heartR, uSnowC: u.snowC, uSnowE: u.snowE, uCrack: u.crackS });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 swp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nswp = instanceMatrix * swp;\n#endif\nvSW = (modelMatrix * swp).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSW; uniform float uSnow, uHeart, uHeartR, uCrack; uniform vec3 uHeartP, uSnowC; uniform vec2 uSnowE;
      float sh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float sn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(sh(i), sh(i + vec3(1,0,0)), f.x), mix(sh(i + vec3(0,1,0)), sh(i + vec3(1,1,0)), f.x), f.y), mix(mix(sh(i + vec3(0,0,1)), sh(i + vec3(1,0,1)), f.x), mix(sh(i + vec3(0,1,1)), sh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 sgn = normalize(cross(dFdx(vSW), dFdy(vSW))); float sno = smoothstep(uSnowE.x, uSnowE.y, sgn.y + (1.0 - uSnow) * -0.6) * smoothstep(0.0, 0.08, uSnow); diffuseColor.rgb = mix(diffuseColor.rgb, uSnowC, sno);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (uHeart > 0.001) { float hd = length((vSW - uHeartP) * vec3(1.0, 1.0, 0.7)) / uHeartR; float cr = 1.0 - abs(sn(vSW * uCrack) * 2.0 - 1.0); cr = max(cr, 1.0 - abs(sn(vSW * uCrack * 2.1 + 7.0) * 2.0 - 1.0) - 0.06); float hf = exp(-hd * hd * 1.6); totalEmissiveRadiance += vec3(2.6, 0.42, 0.10) * uHeart * hf * (smoothstep(0.88, 0.99, cr) * 1.1 + 0.05); }');
  };
  m.customProgramCacheKey = () => 'snow' + (base.customProgramCacheKey?.() || '') + base.type; return m;
}
export function snowify(root, u, skip = () => false) {
  const done = new Map();
  root.traverse((o) => { if (!o.isMesh || !o.material?.isMeshStandardMaterial || skip(o)) return; if (!done.has(o.material)) done.set(o.material, snowMat(o.material, u)); o.material = done.get(o.material); });
}

const PAINT = {}; const paint = (rough = 0.62, side = THREE.FrontSide) => PAINT[rough + '|' + side] || (PAINT[rough + '|' + side] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, flatShading: true, side }));
const mesh = (list, side) => { const m = new THREE.Mesh(mergeGeometries(list, false), paint(0.62, side)); m.castShadow = m.receiveShadow = true; return m; };
const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ---------- head ----------
// Looks along +z. Origin = where the neck comes in. set({ lid 0 open..1 shut, sad 0..1, jaw 0..1, look [x, y], ear 0..1 drooping, glow })
export function dragonHead(C = BABY, { baby = true, eyeGlow = 0, spikes = true } = {}) {
  const g = new THREE.Group(), r = rng(7), L = [];
  L.push(part(ico(1, 2), C.skin, 0, 0.75, 0.55, 0, 0, 0, [1.62, 1.38, 1.5]));                                     // skull
  L.push(part(ico(1, 2), C.skin, 0, 0.28, 1.75, 0.08, 0, 0, [1.08, 0.72, 1.12]));                                  // snout
  L.push(part(ico(1, 1), C.skin2, 0, 0.8, 2.15, 0, 0, 0, [0.62, 0.28, 0.5]));                                      // nose bridge
  for (const s of [-1, 1]) {
    L.push(part(ico(0.2, 1), C.skin2, s * 0.46, 0.66, 2.62, 0, 0, 0, [1, 0.8, 1])); L.push(part(ico(0.1, 1), 0x23121c, s * 0.47, 0.68, 2.78));
    L.push(part(ico(1, 1), C.skin, s * 1.12, 0.08, 1.05, 0, 0, 0, [0.6, 0.55, 0.7]));                              // cheeks
    L.push(part(cone(0.32, baby ? 1.35 : 2.7, 6), C.horn, s * 0.78, 1.75, -0.1, -0.75, 0, -s * 0.32));             // horns
    L.push(part(cone(0.16, 0.5, 5), C.horn, s * 0.78, 0.02, 2.35, PI, 0, 0));                                      // fangs
  }
  for (let i = 0; i < 4 && spikes; i++) L.push(part(cone(0.24 - i * 0.02, 0.62 + (i === 1 ? 0.2 : 0), 4), C.spike, 0, 2.02 - i * i * 0.13, 0.75 - i * 0.62, -0.25 - i * 0.28, PI / 4, 0));
  const skull = mesh(L); g.add(skull);
  const jaw = joint(g, 0, -0.1, 0.55); jaw.add(mesh([part(ico(1, 2), C.skin2, 0, -0.18, 0.95, 0, 0, 0, [0.92, 0.36, 1.2]), part(ico(1, 1), C.belly, 0, -0.34, 0.75, 0, 0, 0, [0.82, 0.32, 1.05]), part(ico(1, 1), C.mouth, 0, 0.02, 0.95, 0, 0, 0, [0.76, 0.26, 1.02])]));
  const eyes = [], ears = [], shine = [];
  for (const s of [-1, 1]) {
    const e = joint(g, s * 0.93, 1.02, 1.38); e.rotation.y = s * 0.42; const R = baby ? 0.66 : 0.5;
    const w = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshStandardMaterial({ color: baby ? 0xffffff : 0xffd98a, roughness: 0.18, emissive: baby ? 0xffffff : 0xffa030, emissiveIntensity: baby ? 0.12 : eyeGlow })); w.scale.z = 0.8; e.add(w);
    const ball = joint(e); const iris = new THREE.Mesh(new THREE.SphereGeometry(R * 0.68, 20, 14), new THREE.MeshStandardMaterial({ color: C.eye, roughness: 0.25, emissive: C.eye, emissiveIntensity: baby ? 0.25 : eyeGlow })); iris.position.z = R * 0.36; iris.scale.set(1, 1.08, 0.75); ball.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(R * 0.4, 18, 12), new THREE.MeshStandardMaterial({ color: 0x140a14, roughness: 0.1 })); pupil.position.z = R * 0.66; pupil.scale.set(baby ? 1 : 0.5, 1.2, 0.6); ball.add(pupil);
    for (const [x, y, q] of [[-0.13, 0.05, 0.13], [0.15, -0.16, 0.07]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(R * q, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.95, 1.0), toneMapped: false })); h.position.set(x * R * 2, y * R * 2, R * 0.9); e.add(h); shine.push(h); }
    const lid = joint(e); { const q = new THREE.SphereGeometry(R * 1.13, 16, 8, 0, PI * 2, 0, PI / 2), m = mesh([part(q, C.skin2)]); m.material = paint(0.62, THREE.DoubleSide); m.scale.z = 0.86; lid.add(m); }
    const low = joint(e); { const q = new THREE.SphereGeometry(R * 1.09, 16, 6, 0, PI * 2, 0, PI / 2), m = mesh([part(q, C.skin2)]); m.material = paint(0.62, THREE.DoubleSide); m.scale.z = 0.86; low.add(m); low.rotation.x = PI + 0.5; }
    eyes.push({ e, w, ball, iris, lid, low, s });
    const ear = joint(g, s * 1.42, 1.05, 0.05); const sh = new THREE.Shape(); sh.moveTo(0, -0.3); sh.lineTo(1.1, -0.22); sh.lineTo(1.75, 0.5); sh.lineTo(1.0, 0.42); sh.lineTo(0.85, 0.85); sh.lineTo(0, 0.42); const q = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); q.translate(0, 0, -0.06); ear.add(mesh([part(q, C.web, 0, 0, 0, 0, s < 0 ? PI : 0, 0), part(ico(0.3, 1), C.skin2)])); ears.push({ ear, s });
  }
  return {
    group: g, jaw, eyes, ears, skull,
    set({ lid = 0.12, sad = 0, jaw: j = 0, look = [0, 0], ear = 0.2, glow = null, low = 0 } = {}) {
      jaw.rotation.x = 0.08 + j * 0.62; for (const h of shine) h.visible = lid < 0.6; for (const q of eyes) q.w.scale.set(1, 1, 0.8).multiplyScalar(lid > 0.9 ? 0.9 : 1);
      for (const q of eyes) { q.lid.rotation.set(mix(-0.55, 1.45, lid), 0, 0); q.lid.rotation.z = q.s * -sad * 0.45; q.low.rotation.x = PI + mix(0.55, -0.35, Math.max(low, lid > 0.85 ? (lid - 0.85) / 0.15 : 0)); q.ball.rotation.set(-look[1], look[0], 0); if (glow !== null) { q.w.material.emissiveIntensity = glow; q.iris.material.emissiveIntensity = glow; } }
      for (const q of ears) { q.ear.rotation.set(0, q.s * 0.5, q.s * mix(0.45, -0.75, ear)); }
    },
  };
}

// ---------- wing ----------
// side +1 = its left. set(open 0..1): the fingers fan out from folded to spread; turn the group to flap.
export function dragonWing(side, C = BABY, { bones = 0.13 } = {}) {
  const g = new THREE.Group(), NF = 4, LEN = [5.2, 4.7, 4.0, 3.2], pos = new Float32Array((NF * 2 + 4) * 9 * 2), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const col = new Float32Array(pos.length), c1 = new THREE.Color(C.web), c2 = c1.clone().multiplyScalar(0.78); for (let i = 0; i < col.length / 9; i++) { const c = i % 2 ? c1 : c2; for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], i * 9 + k * 3); } geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const web = new THREE.Mesh(geo, paint(0.7, THREE.DoubleSide)); web.castShadow = web.receiveShadow = true; web.frustumCulled = false; g.add(web);
  const bone = (r0, r1) => { const q = new THREE.CylinderGeometry(r1, r0, 1, 6); q.translate(0, 0.5, 0); const m = mesh([part(q, C.skin2)]); g.add(m); return m; }, arm = bone(bones * 2.2, bones * 1.6), fing = LEN.map(() => bone(bones * 1.2, bones * 0.35)), claw = mesh([part(cone(bones * 1.6, 0.8, 5), C.horn)]); g.add(claw); const UP = V(0, 1, 0), d = V();
  const put = (m, a, b) => { d.subVectors(b, a); m.position.copy(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
  return {
    group: g, web,
    set(open = 0, bend = 0) {
      const k = clamp(open), S = V(), W = V(side * mix(1.0, 2.7, k), mix(1.5, 1.7, k), 0), A0 = [-1.25, -1.4, -1.52, -1.64], A1 = [0.42, -0.12, -0.66, -1.2], T = LEN.map((l, i) => { const a = mix(A0[i], A1[i], k), L = l * mix(0.78, 1, k); return V(W.x + side * Math.cos(a) * L, W.y + Math.sin(a) * L, -bend * (1.0 - i * 0.2) + 0.12 * i * (1 - k)); }), B = V(side * 0.05, mix(-2.2, -2.4, k), 0), tri = [];
      const scal = (a, b) => a.clone().add(b).multiplyScalar(0.5).lerp(W, mix(0.06, 0.17, k));
      for (let i = 0; i < NF - 1; i++) { const m = scal(T[i], T[i + 1]); tri.push([W, T[i], m], [W, m, T[i + 1]]); } const m = scal(T[NF - 1], B); tri.push([W, T[NF - 1], m], [W, m, B], [W, B, S]);
      pos.fill(0); let i = 0; for (const t of tri) for (const p of t) { pos[i++] = p.x; pos[i++] = p.y; pos[i++] = p.z; } geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, tri.length * 3); geo.computeVertexNormals();
      put(arm, S, W); fing.forEach((f, j) => put(f, W, T[j])); claw.position.copy(W); claw.rotation.z = -side * mix(0.2, 0.9, k);
      return { W, T };
    },
  };
}

// ---------- the young dragon ----------
export function createDragon({ colors = BABY, scale = 0.95 } = {}) {
  const C = colors, root = new THREE.Group(), body = joint(root), J = {}; root.scale.setScalar(scale);
  J.body = joint(body, 0, 2.5, 0);
  const L = [part(ico(1, 2), C.skin, 0, 0, 0, 0, 0, 0, [1.85, 2.15, 1.75]), part(ico(1, 2), C.skin, 0, 1.35, 0.1, 0, 0, 0, [1.25, 1.3, 1.2])];
  for (let i = 0; i < 5; i++) L.push(part(new THREE.CylinderGeometry(1, 1.06, 0.6, 10), C.belly, 0, -1.35 + i * 0.62, 0.72 - Math.abs(i - 1.6) * 0.09, -0.1 + i * 0.06, 0, 0, [1.12 - Math.abs(i - 1.4) * 0.12, 0.92, 1.12 - Math.abs(i - 1.6) * 0.06]));
  for (let i = 0; i < 5; i++) L.push(part(cone(0.3, 0.8, 4), C.spike, 0, 2.15 - i * 0.85, -1.0 - Math.sin(i / 4 * PI) * 0.68, -1.0 - i * 0.22, PI / 4, 0));
  J.body.add(mesh(L));
  J.neck = joint(J.body, 0, 2.05, 0.25); J.neck.add(mesh([part(new THREE.CylinderGeometry(0.72, 1.0, 1.5, 8), C.skin, 0, 0.6, 0), part(new THREE.CylinderGeometry(0.55, 0.72, 1.3, 8), C.belly, 0, 0.5, 0.3), part(cone(0.24, 0.6, 4), C.spike, 0, 0.55, -0.7, -1.2, PI / 4, 0)]));
  J.head = joint(J.neck, 0, 1.15, 0.1); const head = dragonHead(C); head.group.scale.setScalar(1.12); J.head.add(head.group);
  const limb = (s, x, y, z, list) => { const j = joint(J.body, s * x, y, z); j.add(mesh(list)); return j; };
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    J['arm' + n] = limb(s, 1.15, 1.05, 0.75, [part(new THREE.CylinderGeometry(0.36, 0.42, 1.35, 7), C.skin, 0, -0.6, 0), part(ico(0.46, 1), C.skin, 0, 0, 0), part(ico(0.4, 1), C.skin2, 0, -1.35, 0.1), ...[-1, 0, 1].map((k) => part(cone(0.1, 0.34, 5), C.horn, k * 0.2, -1.5, 0.36, 1.9, 0, 0))]);
    J['leg' + n] = limb(s, 1.45, -1.05, 0.25, [part(ico(1, 1), C.skin, 0, 0, 0, 0, 0, 0, [0.85, 1.15, 1.15]), part(ico(1, 1), C.skin2, 0, -1.12, 0.75, 0, 0, 0, [0.62, 0.36, 1.0]), ...[-1, 0, 1].map((k) => part(cone(0.13, 0.42, 5), C.horn, k * 0.32, -1.24, 1.55, 1.7, 0, 0))]);
    J['wing' + n] = joint(J.body, s * 0.75, 1.35, -0.85);
  }
  const wL = dragonWing(1, C), wR = dragonWing(-1, C); J.wingL.add(wL.group); J.wingR.add(wR.group);
  J.tail = []; let p = J.body, at = [0, -1.45, -1.1]; for (let i = 0; i < 6; i++) { const j = joint(p, ...at), r0 = 0.95 - i * 0.14, q = new THREE.CylinderGeometry(r0 - 0.14, r0, 1.25, 8); q.rotateX(-PI / 2); q.translate(0, 0, -0.55); const l = [part(q, i % 2 ? C.skin2 : C.skin), part(ico(r0 * 0.99, 1), i % 2 ? C.skin2 : C.skin), part(cone(0.22, 0.55 - i * 0.03, 4), C.spike, 0, r0 * 0.8, -0.5, -0.4, PI / 4, 0)]; if (i === 5) { const q2 = cone(0.75, 1.5, 4); q2.scale(1, 1, 0.3); l.push(part(q2, C.spike, 0, 0, -1.0, -PI / 2, 0, 0)); } j.add(mesh(l)); J.tail.push(j); p = j; at = [0, 0, -1.12]; }
  // tears: one drop that grows under each eye and runs down the cheek, again and again
  const tm = new THREE.MeshStandardMaterial({ color: 0x9fe4ff, roughness: 0.05, emissive: 0x3aa0f0, emissiveIntensity: 0.4 }), drop = (() => { const q = new THREE.SphereGeometry(0.17, 12, 10), P = q.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * (1 - P.getY(i) * 3.2)); P.setZ(i, P.getZ(i) * (1 - P.getY(i) * 3.2)); P.setY(i, P.getY(i) * 2.1); } q.computeVertexNormals(); return q; })(), tears = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(drop, tm); head.group.add(m); tears.push({ m, s, i }); }
  const pool = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8), tm); m.scale.set(0.8, 0.2, 0.42); m.position.set(s * 1.08, 0.5, 1.92); m.rotation.y = s * 0.42; head.group.add(m); return m; });
  return {
    root, J, head, body, scale,
    // where a part is in the world: at('head', 0, 0.3, 2.6)
    at(n, x = 0, y = 0, z = 0) { root.updateMatrixWorld(true); return V(x, y, z).applyMatrix4((J[n] || J.head).matrixWorld); },
    pose(t, { bodyR = [0, 0, 0], y = 0, neck = [0, 0, 0], headR = [0, 0, 0], armL = [-0.5, 0, 0.15], armR = [-0.5, 0, -0.15], legL = [0, 0.35, 0], legR = [0, -0.35, 0], wing = 0, flap = 0, sweep = 0.9, lift = 0, tail = [0, 0.32], wag = 0.12, breath = 1, cry = 0, ...face } = {}) {
      const b = Math.sin(t * 2.1) * breath; body.position.y = y; J.body.rotation.set(...bodyR); J.body.scale.set(1 + 0.012 * b, 1 + 0.018 * b, 1 + 0.02 * b);
      const sob = cry * (Math.max(0, Math.sin(t * 7.3)) * 0.05 + Math.sin(t * 23) * 0.008);
      J.neck.rotation.set(neck[0] + 0.02 * b - sob, neck[1], neck[2]); J.head.rotation.set(headR[0] + sob * 1.4, headR[1] + 0.02 * Math.sin(t * 0.9), headR[2]);
      J.armL.rotation.set(...armL); J.armR.rotation.set(...armR); J.legL.rotation.set(...legL); J.legR.rotation.set(...legR);
      wL.set(wing, 0.4 * wing); wR.set(wing, 0.4 * wing); J.wingL.rotation.set(lift, sweep * (1 - wing) + 0.25 * wing, flap); J.wingR.rotation.set(lift, -(sweep * (1 - wing) + 0.25 * wing), -flap);
      J.tail.forEach((j, i) => j.rotation.set((i === 0 ? tail[0] : tail[0] * 0.4) + 0.02 * Math.sin(t * 1.7 - i * 0.6), tail[1] * (i ? 1 : 0.6) + wag * Math.sin(t * 2.0 - i * 0.7), 0));
      head.set(face);
      for (const { m, s, i } of tears) { const u = ((t * 0.62 + i / 3 + (s > 0 ? 0.17 : 0)) % 1), on = cry > 0.02; m.visible = on; if (!on) continue; const g = smooth(u / 0.18), f = clamp((u - 0.18) / 0.82), k = f * f; m.position.set(s * (1.22 + 0.42 * Math.min(1, k * 2)), 0.42 - k * 2.4, 1.92 - 0.35 * k); m.scale.setScalar(Math.max(0.01, g * cry * (1.25 - 0.3 * f))); }
      for (const q of pool) q.visible = cry > 0.1;
    },
  };
}

// ---------- the mountain ----------
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j); return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
export const ridged = (x, y) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * (1 - Math.abs(vn(x * f + 13.7 * i, y * f - 7.1 * i) * 2 - 1)); f *= 2.03; a *= 0.5; } return s; };
export function createMountainDragon({ H = 205, R = 200, colors = ROCK, u = snowU({ at: [0, 62, 88], radius: 62, crack: 0.05 }) } = {}) {
  const C = colors, root = new THREE.Group(), skin = (m) => { m.material = snowMat(m.material, u); return m; };
  // body: a real mountain with a long back
  const NA = 84, NR = 34, pt = (i, j) => { const a = (i % NA) / NA * PI * 2, q = j / NR * 1.12, ex = 1.0, ez = 0.92, c = Math.cos(a), s = Math.sin(a), rr = ridged(c * 2.2 + 5, s * 2.2 + 9), rr2 = ridged(c * q * 5 + 2, s * q * 5 + 3); const h = H * (Math.pow(Math.max(0, 1 - q), 1.22) * (0.80 + 0.36 * rr) + 0.10 * (rr2 - 0.5) * smooth(q * 4) * smooth((1.05 - q) * 4)) - (q > 1 ? (q - 1) * 160 : 0); return V(c * q * R * ex * (0.86 + 0.24 * rr), h, s * q * R * ez * (0.86 + 0.24 * rr)); };
  const tri = []; for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), d = pt(i + 1, j + 1); if (j) tri.push(a, b, c); tri.push(b, d, c); }
  const q = new THREE.BufferGeometry().setFromPoints(tri), col = new Float32Array(tri.length * 3), c0 = new THREE.Color(C.skin), c1 = new THREE.Color(C.skin2), c = new THREE.Color(); for (let i = 0; i < tri.length; i += 3) { c.copy(c0).lerp(c1, hash(i, 3)); for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3); } q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals();
  const body = skin(new THREE.Mesh(q, paint(0.85))); body.castShadow = body.receiveShadow = true; const trunk = joint(root); trunk.add(body);
  // ridge of spikes over the top, paws, tail around the foot of the mountain
  const L = [], top = (x, z) => { const a = Math.atan2(z / (R * 0.92), x / R), d = Math.min(1, Math.hypot(x / R, z / (R * 0.92))); return H * Math.pow(1 - d, 1.22) * 0.97; };
  for (let i = -5; i <= 6; i++) { const z = i * 15, k = 1 - Math.abs(i) * 0.09; L.push(part(cone(8.5 * k, 30 * k, 4), C.spike, 0, top(0, z) - 5, z, i * 0.09, PI / 4, 0)); }
  trunk.add(skin(mesh(L)));
  const paws = []; for (const s of [-1, 1]) { paws.push(part(ico(1, 2), C.skin, s * 78, 6, 150, 0, s * 0.3, 0, [26, 20, 40])); for (let k = -1; k <= 1; k++) paws.push(part(cone(5, 22, 5), C.horn, s * 78 + k * 14 + s * 10, 4, 184, 1.75, 0, 0)); } const front = skin(mesh(paws)); root.add(front);
  { const T = [], N = 26; for (let i = 0; i <= N; i++) { const k = i / N, a = -2.5 + k * 3.5, rad = 205 + 14 * Math.sin(k * 5), s = 34 * (1 - k * 0.82); T.push(part(ico(1, 1), i % 2 ? C.skin : C.skin2, Math.cos(a) * rad, s * 0.35, Math.sin(a) * rad * 0.95, 0, -a, 0, [s, s * 0.95, s * 1.1])); if (i % 2 === 0) T.push(part(cone(s * 0.28, s * 0.9, 4), C.spike, Math.cos(a) * rad, s * 1.2, Math.sin(a) * rad * 0.95, 0, PI / 4, 0)); } root.add(skin(mesh(T))); }
  // neck: rebuilt every frame from its curve
  const NS = 22, NQ = 11, ng = new THREE.BufferGeometry(), np = new Float32Array(NS * NQ * 18), nc = new Float32Array(np.length); ng.setAttribute('position', new THREE.BufferAttribute(np, 3)); ng.setAttribute('color', new THREE.BufferAttribute(nc, 3)); for (let i = 0; i < nc.length / 9; i++) { c.copy(c0).lerp(c1, hash(i, 9)); { const j = (i >> 1) % NQ; if (j >= 7 && j <= 9) c.set(C.belly).multiplyScalar(0.8 + 0.2 * ((Math.floor(i / 2 / NQ)) % 2)); } for (let k = 0; k < 3; k++) nc.set([c.r, c.g, c.b], i * 9 + k * 3); }
  const neck = skin(new THREE.Mesh(ng, paint(0.85))); neck.castShadow = neck.receiveShadow = true; neck.frustumCulled = false; root.add(neck);
  const NN = 11, nsp = skin(new THREE.Mesh(new THREE.BufferGeometry(), paint(0.85))); const spikes = Array.from({ length: NN }, () => { const m = skin(mesh([part(cone(6.5, 21, 4), C.spike, 0, 0, 0, 0, PI / 4, 0)])); root.add(m); return m; });
  const headJ = joint(root), head = dragonHead(C, { baby: false, eyeGlow: 0 }); head.group.scale.setScalar(19); headJ.add(head.group); head.group.traverse((o) => { if (o.isMesh && o.material.vertexColors) o.material = snowMat(o.material, u); });
  const wings = [1, -1].map((s) => { const j = joint(root, s * 62, 92, 6), w = dragonWing(s, C, { bones: 0.16 }); w.group.scale.setScalar(50); w.group.traverse((o) => { if (o.isMesh) o.material = snowMat(o.material, u); }); j.add(w.group); return { j, w, s }; });
  return {
    root, u, head, headJ, wings, body,
    at(x = 0, y = 0, z = 0) { root.updateMatrixWorld(true); return V(x, y, z).applyMatrix4(head.group.matrixWorld); },
    // wake 0..1 lifts head and body, wing 0..1 opens, hug 0..1 bends the wings forward, face = values of dragonHead().set
    pose(t, { wake = 0, wing = 0, flap = 0, hug = 0, heart = 0, snow = 1, breath = 1, plain = false, headR = [0, 0, 0], reach = [0, 0, 0], ...face } = {}) {
      headJ.visible = neck.visible = !plain; spikes.forEach((s) => { s.visible = !plain; }); wings.forEach(({ j }) => { j.visible = !plain; }); front.visible = !plain;          // plain = nobody can see yet that it is a dragon
      const k = wake, b = Math.sin(t * 1.1) * breath; u.heart.value = heart; u.snow.value = snow; trunk.scale.set(1 + 0.004 * b, 1 + 0.008 * b + 0.10 * k, 1 + 0.004 * b);
      const m3 = (a, c) => V(...a).lerp(V(...c), k), P = [m3([0, 70, 40], [0, 100, 20]), m3([0, 74, 86], [0, 150, 70]), m3([4, 46, 128], [0, 208, 78]), m3([12, 24, 162], [0, 238, 104])]; P[3].add(V(...reach)); P[2].addScaledVector(V(...reach), 0.5); const cv = new THREE.CatmullRomCurve3(P), ring = [];
      const UPV = V(0, 1, 0), rad = (f) => mix(mix(50, 66, k), 21, Math.pow(f, 0.62)); for (let i = 0; i <= NS; i++) { const f = i / NS, p = cv.getPoint(f), T = cv.getTangent(f), X = V().crossVectors(UPV, T); if (X.lengthSq() < 1e-3) X.set(1, 0, 0); X.normalize(); const Y = V().crossVectors(T, X), R0 = rad(f) * (1 + 0.012 * b); ring.push(Array.from({ length: NQ }, (_, j) => { const a = j / NQ * PI * 2, o = R0 * (1 + 0.10 * (hash(i * 3.3, j * 1.9) - 0.5) + 0.03 * Math.sin(j * 2.4)); return p.clone().addScaledVector(X, Math.cos(a) * o).addScaledVector(Y, Math.sin(a) * o); })); if (i % 2 === 0 && i / 2 < NN) { const s = spikes[i / 2]; s.position.copy(p).addScaledVector(Y, R0 * 0.88); s.quaternion.setFromUnitVectors(UPV, Y.clone().addScaledVector(T, -0.4).normalize()); s.scale.setScalar(1.15 - f * 0.45); } }
      let n = 0; const w = (v) => { np[n++] = v.x; np[n++] = v.y; np[n++] = v.z; }; for (let i = 0; i < NS; i++) for (let j = 0; j < NQ; j++) { const a = ring[i][j], d = ring[i][(j + 1) % NQ], e = ring[i + 1][j], f = ring[i + 1][(j + 1) % NQ]; w(a); w(d); w(e); w(d); w(f); w(e); } ng.attributes.position.needsUpdate = true; ng.computeVertexNormals();
      headJ.position.copy(P[3]); headJ.rotation.set(mix(0.06, 0.42, k) + headR[0], mix(0.12, 0, k) + headR[1], mix(0.05, 0, k) + headR[2]);
      for (const { j, w: W, s } of wings) { W.set(wing, 0.35 * wing + 1.5 * hug); j.position.set(s * mix(62, 52, k), mix(56, 138, k), mix(-10, 6, k)); j.rotation.set(mix(-0.95, 0, wing), -s * mix(0.7, 0.15, wing) - s * hug * 0.95, s * (flap + mix(0.12, 0, wing))); }
      head.set(face);
    },
  };
}
