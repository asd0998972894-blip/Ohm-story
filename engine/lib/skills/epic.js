// Epic pieces for Spin Battle: skills on the scale of an RPG ultimate (monsters and explosions many times bigger than the fighters).
// Used together with createFx (fx.js) and the camera director (director.js). Everything is a pure function of its arguments.
//   createGiantDragon(scene, { kind: 'fire' | 'ice' | 'gold', scale })   a dragon 80+ units long (a fighter is 5.7 tall)
//   createBlades(scene, n)       sharp blades of light: begin() -> burst / fire / trail / put -> end()
//   createColumn, createWetFloor, createImpact   pillar of light, mirror floor, manga impact frame
//   createBreath(scene)          a wide burning cone from a to b
//   createMeteor(scene, r)       a rock as big as a house with glowing cracks
//   createDim(scene, r)          darkens everything behind the arena, from every camera angle
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createNightDragon, NIGHT } from '../nightdragon.js';
import { rng } from '../stage.js';
const PI = Math.PI, TAU = PI * 2, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const rnd = rng(911), R = Array.from({ length: 4099 }, () => rnd()), h = (i, k = 0) => R[(i * 11 + k * 577 + 5) % 4099];
const NOISE = `float hs(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float ns(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

export const DRAGONS = {
  fire: { ...NIGHT, skin: 0xc4281a, skin2: 0x8a1410, plate: 0xffc04a, horn: 0xffe7b4, spike: 0xffa81e, web: 0xff6a1e, web2: 0xa01c12, eye: 0xffe23a, mouth: 0x5a0c10, rim: 0xff9a4a },
  ice: { ...NIGHT, skin: 0x2f8fd8, skin2: 0x1c5aa8, plate: 0xbfeaff, horn: 0xf2fbff, spike: 0xc8f0ff, web: 0x7ad0ff, web2: 0x2a6ac0, eye: 0xeaffff, mouth: 0x18406a, rim: 0xa8e4ff },
  gold: { ...NIGHT, skin: 0xe8a21e, skin2: 0xb06c10, plate: 0xfff0b0, horn: 0xffffff, spike: 0xff5a1e, web: 0xffc83a, web2: 0xb0541a, eye: 0xff3a1a, mouth: 0x5a1a10, rim: 0xffe08a },
};
export function createGiantDragon(scene, { kind = 'fire', scale = 2.2 } = {}) {
  const d = createNightDragon({ colors: DRAGONS[kind], scale }); scene.add(d.root); return d;
}

// ---------- energy: every flame, burst and trail is made of long sharp blades of light (one colour family per skill) ----------
export const PAL = { fire: [0xfff4c0, 0xffb42a, 0xff6a10, 0xe02a08], violet: [0xffeaff, 0xf07aff, 0xa03aff, 0x5a1ae0], white: [0xffffff, 0xfff0d0, 0xffd8a0, 0xc0a0ff], ice: [0xffffff, 0x9af0ff, 0x2aa8ff, 0x1a50e0] };
export function createBlades(scene, max = 1600) {
  const geo = new THREE.BufferGeometry(), P = [], ring = [[1, 0], [0, 1], [-1, 0], [0, -1]]; for (let i = 0; i < 4; i++) { const [x, z] = ring[i], [x2, z2] = ring[(i + 1) % 4]; P.push(x, 0.22, z, 0, 1, 0, x2, 0.22, z2, x, 0.22, z, x2, 0.22, z2, 0, 0, 0); } geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, toneMapped: false, fog: false });   // covers what is behind it, so a thousand blades keep their colour instead of burning out to white
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBY = position.y;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBY;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat bk = clamp(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb * 1.15, diffuseColor.rgb * 0.75, vBY); diffuseColor.a = bk * 0.62;'); };
  const o = new THREE.InstancedMesh(geo, m, max), c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), p = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); o.setColorAt(0, c.set(0xffffff)); o.frustumCulled = false; o.renderOrder = 6; scene.add(o); let n = 0;
  const F = {
    front: Infinity,   // long blades never reach past this z (keeps a close camera clear)
    begin() { n = 0; }, end() { o.count = n; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }, get used() { return n; },
    // one blade: starts at (x,y,z), points along dir
    put(x, y, z, dx, dy, dz, len, wid, col, k = 1) { if (n >= max || len < 0.02 || wid < 0.004 || k < 0.02) return; d.set(dx, dy, dz).normalize(); if (len > 2 && z + Math.max(0, d.z * len) > F.front) return; Q.setFromUnitVectors(up, d); o.setMatrixAt(n, M.compose(p.set(x, y, z), Q, s.set(wid, len, wid))); o.setColorAt(n++, c.set(col).multiplyScalar(k)); },
    // blades shoot out of a point. R = how far they get; up: only the upper half; dir + cone: only around a direction
    burst(age, x, y, z, R, { pal = PAL.fire, n: m = 120, dur = 0.9, half = false, wid = 0.03, seed = 0, k = 0.8, dir = null, cone = 0.6, sy = 1 } = {}) {   // sy < 1: flat, along the floor
      if (age < 0 || age > dur) return;
      for (let i = 0; i < m; i++) {
        const life = dur * (0.45 + 0.55 * h(i, 1 + seed)), u = age / life; if (u > 1) continue; const a = h(i, 2 + seed) * TAU, v = half ? h(i, 3 + seed) ** 0.8 : h(i, 3 + seed) * 2 - 1, w = Math.sqrt(Math.max(0, 1 - v * v)); let X = Math.cos(a) * w, Y = v * sy, Z = Math.sin(a) * w; if (dir) { X = dir[0] + X * cone; Y = dir[1] + Y * cone; Z = dir[2] + Z * cone; }
        const far = R * (0.45 + 0.75 * h(i, 4 + seed)), head = far * (1 - (1 - u) ** 4), tail = far * Math.max(0, u * 1.25 - 0.12) * 0.95, L = Math.max(0, head - tail), q = Math.hypot(X, Y, Z) || 1;
        F.put(x + X / q * tail, y + Y / q * tail, z + Z / q * tail, X, Y, Z, L, R * wid * (0.4 + 1.1 * h(i, 5 + seed)) * (1 - u * 0.75), pal[Math.min(pal.length - 1, Math.floor(h(i, 6 + seed) * pal.length))], k * (1 - u * u));
      }
    },
    // a sheet of standing flames in a circle (r0..r1), blades leaning outwards
    fire(f, x, y, z, r0, r1, H, { pal = PAL.fire, n: m = 120, life = 0.35, seed = 0, k = 0.7, lean = 0.35, back = false } = {}) {
      if (k < 0.02) return; for (let i = 0; i < m; i++) { const ph = f / life + h(i, 7 + seed), u = ph % 1, j = i + Math.floor(ph) * 13, a = h(j, 8 + seed) * TAU * (back ? 0.5 : 1) + (back ? PI : 0), r = mix(r0, r1, Math.sqrt(h(j, 9 + seed))), hh = H * (0.35 + 0.9 * h(j, 10 + seed)); F.put(x + Math.cos(a) * r, y + hh * 0.25 * u, z + Math.sin(a) * r, Math.cos(a) * lean, 1, Math.sin(a) * lean, hh * Math.sin(PI * Math.min(1, u * 1.1 + 0.08)), hh * 0.075, pal[1 + (j % (pal.length - 1))], k * (1 - u * 0.6)); }
    },
    // blades streaming off a moving thing, dir = where they trail to
    trail(f, x, y, z, r, dir, len, { pal = PAL.fire, n: m = 90, life = 0.4, seed = 0, k = 0.75, spread = 0.12 } = {}) {
      for (let i = 0; i < m; i++) { const ph = f / life + h(i, 11 + seed), u = ph % 1, j = i + Math.floor(ph) * 17, a = h(j, 12 + seed) * TAU, b = h(j, 13 + seed) * TAU, q = r * (0.55 + 0.5 * h(j, 14 + seed)), ox = Math.cos(a), oy = Math.sin(a) * Math.cos(b), oz = Math.sin(a) * Math.sin(b), t = u * len * 0.55; F.put(x + ox * q + dir[0] * t, y + oy * q + dir[1] * t, z + oz * q + dir[2] * t, dir[0] + ox * spread, dir[1] + oy * spread, dir[2] + oz * spread, len * (0.25 + 0.45 * h(j, 15 + seed)) * Math.sin(PI * Math.min(1, u + 0.12)), r * 0.12 * (1 - u * 0.6), pal[Math.min(pal.length - 1, Math.floor((u * 0.7 + h(j, 16) * 0.45) * pal.length))], k * (1 - u * 0.7)); }
    },
  }; return F;
}

// ---------- pillar of light: vertical streaks racing upwards ----------
export function createColumn(scene) {
  const u = { uT: { value: 0 }, uK: { value: 1 }, uC: { value: new THREE.Color() } }, g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying vec2 v; varying float vF; void main(){ v = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: `${NOISE} varying vec2 v; varying float vF; uniform float uT, uK; uniform vec3 uC; void main(){ float a = v.x * 6.2831853, s = ns(vec3(cos(a) * 9.0, sin(a) * 9.0, v.y * 1.6 - uT * 6.0)), q = ns(vec3(cos(a) * 26.0, sin(a) * 26.0, v.y * 1.0 - uT * 9.0)); float k = (0.08 + 0.7 * smoothstep(0.45, 0.9, s) + 0.7 * smoothstep(0.55, 0.95, q)) * smoothstep(0.0, 0.5, vF) * pow(1.0 - v.y, 0.7); gl_FragColor = vec4((uC + vec3(0.5) * smoothstep(0.6, 1.0, s)) * k * uK, 1.0); }` })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  return { set(k, t, x = 0, y = 0, z = 0, r = 4, H = 60, col = 0xffa030) { m.visible = k > 0.01; m.position.set(x, y, z); m.scale.set(r, H, r); u.uT.value = t; u.uK.value = k; u.uC.value.set(col); } };
}

// ---------- wet floor: a dim mirror over the ring, so every effect is seen twice ----------
export function createWetFloor(scene, { r = 14, y = 0.325, k = 0.5 } = {}) {
  const m = new Reflector(new THREE.CircleGeometry(r, 64), { textureWidth: 432, textureHeight: 768, clipBias: 0.003, multisample: 0, shader: { name: 'Wet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uK: { value: k }, uT: { value: 0 } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 v; void main(){ v = position.xy; vUv = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${NOISE} uniform sampler2D tDiffuse; uniform float uK, uT; varying vec4 vUv; varying vec2 v; void main(){ vec2 q = vUv.xy / vUv.w; float n = ns(vec3(v * 1.6, uT * 0.8)) - 0.5, p = smoothstep(0.3, 0.62, ns(vec3(v * 0.35, 3.0))); vec3 c = vec3(0.0); for (int i = -2; i <= 2; i++) c += texture2D(tDiffuse, q + vec2(n * 0.012, float(i) * 0.006 + n * 0.02)).rgb; c *= 0.2; gl_FragColor = vec4(c * uK * (0.45 + 0.75 * p) * smoothstep(${r.toFixed(1)}, ${(r - 1).toFixed(1)}, length(v)), 1.0); }` } });
  Object.assign(m.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = 1; scene.add(m); return { mesh: m, set(on, t) { m.visible = on; m.material.uniforms.uT.value = t; } };
}

// ---------- impact frame: for a few frames only flat silhouettes on burning rays (as in manga) ----------
//   const I = createImpact(stage.scene, actors);  views: [I.view, main, hud];  I.set(on, { x, y, pal, seed })  x, y = centre 0..1
export function createImpact(scene, actors) {
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), u = { c: { value: new THREE.Vector2(0.5, 0.5) }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, d: { value: new THREE.Color() }, s: { value: 0 } };
  sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 v; uniform vec2 c; uniform vec3 a, b, d; uniform float s; float q(float x){ return fract(sin(x * 91.17 + s * 7.3) * 43758.5453); } void main(){ vec2 p = (v - c) * vec2(0.5625, 1.0); float r = length(p), t = atan(p.y, p.x) / 6.2831853 + 0.5; vec3 o = d; for (int i = 0; i < 3; i++) { float N = i == 0 ? 46.0 : i == 1 ? 71.0 : 97.0, e = floor(t * N), f = abs(fract(t * N) - 0.5) * 2.0, w = q(e + float(i) * 57.0); if (w > 0.42 && f < w * (0.55 + r * 0.5) && r > q(e + 3.0) * 0.12 * float(i)) o = i == 0 ? a : i == 1 ? b : vec3(1.0, 0.95, 0.85); } o = mix(vec3(1.0), o, smoothstep(0.03, 0.09, r - 0.05 * q(floor(t * 60.0)))); gl_FragColor = vec4(o, 1.0); }' })));
  const flat = new THREE.MeshBasicMaterial({ color: 0x1a0308, side: THREE.DoubleSide, fog: false }), view = { scene: sc, camera: cam, visible: false }; let on = false, hidden = [], swapped = [];
  return { view, set(k, { x = 0.5, y = 0.5, a = 0xff9a10, b = 0xffe24a, d = 0x7a0806, body = 0x240406, seed = 0 } = {}) {
    if (on) { hidden.forEach((o) => { o.visible = true; }); swapped.forEach(([o, m, cs]) => { o.material = m; }); hidden = []; swapped = []; on = false; } view.visible = !!k; if (!k) return; on = true; u.c.value.set(x, y); u.a.value.set(a); u.b.value.set(b); u.d.value.set(d); u.s.value = seed; flat.color.set(body);
    const set = new Set(actors); scene.children.forEach((o) => { if (set.has(o)) o.traverse((q) => { if (q.isMesh) { swapped.push([q, q.material]); q.material = flat; } }); else if (o.visible && !o.isLight) { o.visible = false; hidden.push(o); } }); } };
}

// ---------- dragon breath: a burning cone, three layers of scrolling flame ----------
export function createBreath(scene, { inner = 0xfff0a0, mid = 0xff9a20, outer = 0xff3a08 } = {}) {
  const g = new THREE.Group(), geo = new THREE.CylinderGeometry(1, 1, 1, 40, 24, true).translate(0, 0.5, 0), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); scene.add(g);
  const L = [[1, outer, 0.75, 0], [0.72, mid, 0.95, 3], [0.4, inner, 1.3, 7]].map(([w, col, k, sd]) => {
    const u = { uT: { value: 0 }, uK: { value: 1 }, uC: { value: new THREE.Color(col).multiplyScalar(k) }, uR: { value: new THREE.Vector2(1, 1) }, uL: { value: 1 }, uS: { value: sd }, uU: { value: 1 } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: `${NOISE} uniform vec2 uR; uniform float uT, uL, uS; varying vec3 vP; varying float vY, vF; void main(){ float y = position.y, a = atan(position.z, position.x), r = mix(uR.x, uR.y, pow(y, 0.8)); r *= 0.85 + 0.35 * ns(vec3(cos(a) * 1.6, sin(a) * 1.6, y * uL * 0.22 - uT * 9.0) + uS);
        vec3 p = vec3(position.x * r, y * uL, position.z * r); vP = vec3(cos(a) * 1.8, sin(a) * 1.8, y * uL * 0.24 - uT * 11.0) + uS; vY = y; vec4 m = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * vec3(position.x, 0.0, position.z)); vF = abs(dot(n, normalize(-m.xyz))); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `${NOISE} varying vec3 vP; varying float vY, vF; uniform vec3 uC; uniform float uK, uU; void main(){ if (vY > uU) discard; float q = ns(vP) * 0.65 + ns(vP * 2.3) * 0.35, a = smoothstep(0.22, 0.75, q + 0.12) * smoothstep(0.02, 0.6, vF) * smoothstep(uU, uU - 0.12, vY); gl_FragColor = vec4(uC * a * uK, 1.0); }` }));
    m.frustumCulled = false; m.renderOrder = 4; g.add(m); return { m, u, w };
  });
  return { group: g, set(k, t, a, b, r0 = 1, r1 = 4, reach = 1) {   // reach 0..1 = how far the flame has got
    g.visible = k > 0.01 && reach > 0.01; if (!g.visible) return; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length(); g.position.set(...a); g.quaternion.setFromUnitVectors(up, d.normalize());
    for (const { u, w } of L) { u.uT.value = t; u.uK.value = k; u.uL.value = len; u.uU.value = reach; u.uR.value.set(r0 * w, r1 * w); } } };
}

// ---------- meteor ----------
export function createMeteor(scene, r = 9, { hot = [3.0, 0.75, 0.08], hot2 = [1.6, 0.3, 0.03], col = 0x5a3a34 } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, 4), p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.13 * Math.sin(v.x * 4.1 + 1) * Math.sin(v.y * 3.7) + 0.1 * Math.sin(v.z * 6.3 + v.x * 3) - 0.05 * Math.sin(v.y * 11 + v.z * 9); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } geo.computeVertexNormals();
  const u = { uT: { value: 0 }, uHot: { value: 1 } }, m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, flatShading: true }));
  m.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uT, uHot; ${NOISE}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat cr = 1.0 - abs(ns(vO * 3.2) * 2.0 - 1.0); float cr2 = 1.0 - abs(ns(vO * 7.0 + 9.0) * 2.0 - 1.0); totalEmissiveRadiance += (vec3(${hot.map((x) => x.toFixed(2))}) * smoothstep(0.86, 0.98, cr) + vec3(${hot2.map((x) => x.toFixed(2))}) * smoothstep(0.9, 1.0, cr2)) * uHot * (0.8 + 0.2 * sin(uT * 9.0));`); };
  scene.add(m); m.frustumCulled = false;
  return { mesh: m, r, set(k, t, x = 0, y = 0, z = 0) { m.visible = k > 0.01; m.position.set(x, y, z); m.scale.setScalar(r * Math.max(0.01, k)); m.rotation.set(t * 0.5, t * 0.35, 0); u.uT.value = t; } };
}

// ---------- darkness behind the arena ----------
export function createDim(scene, r = 60) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshBasicMaterial({ color: 0x0a0618, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false })); m.renderOrder = -1; scene.add(m);
  return { set(k, col = 0x0a0618) { m.visible = k > 0.01; m.material.opacity = k; m.material.color.set(col); } };
}
// a wide pillar of light / rays, burnt crater with glowing cracks
export function createCrater(scene, y = 0.32) {
  const u = { uK: { value: 0 }, uHot: { value: 1 } }, m = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${NOISE} varying vec2 v; uniform float uK, uHot; void main(){ float r = length(v), n = ns(vec3(v * 7.0, 1.0)); float e = smoothstep(1.0, 0.62, r + (n - 0.5) * 0.5); float cr = smoothstep(0.88, 0.98, 1.0 - abs(ns(vec3(v * 9.0, 4.0)) * 2.0 - 1.0)); vec3 c = mix(vec3(0.03, 0.015, 0.02), vec3(2.6, 0.6, 0.06), cr * uHot * smoothstep(1.0, 0.3, r)); gl_FragColor = vec4(c, e * uK * 0.94); }` }));
  m.rotation.x = -PI / 2; scene.add(m); return { set(k, x, z, r, hot = 1) { m.visible = k > 0.01; m.position.set(x, y, z); m.scale.setScalar(r); u.uK.value = k; u.uHot.value = hot; } };
}
