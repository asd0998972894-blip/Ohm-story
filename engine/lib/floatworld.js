// Float world: a town where gravity goes wrong, in the channel's Toon World style (lib/toonworld.js).
// Everything is in world units (Ohm = 5.7 tall) and a pure function of time, so any frame can be drawn in any order.
//   gravitySky    swirling day sky that can turn stormy, with a sun that can be switched off
//   tornHouse     a house that lifts out of the ground with its lump of earth, and the hole it leaves
//   floatTown     many small houses seen from far away, each with its own height
//   giantTree     an old tree with a hollow under its roots (a nest, or a glowing shaft into the earth)
//   heartStone    the beating stone;  kite, rope, sleepingCat, coffee, clutter, puffClouds, goldWave, tufts, floatPose
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './toonworld.js';
import { rng } from './stage.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const rbox = (w, h, d, r = 0.1, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

// ---------- small geometry helpers ----------
const _c = new THREE.Color();
// one coloured part of a merged, vertex-coloured mesh
export function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.clearGroups();
  g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)));
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const paints = {};
export const paint = (flat = true, rough = 0.85, side = THREE.FrontSide) => paints[`${flat}|${rough}|${side}`] || (paints[`${flat}|${rough}|${side}`] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, flatShading: flat, side }));
export function mesh(list, { flat = true, rough = 0.85, cast = true, receive = true, side } = {}) { const m = new THREE.Mesh(mergeGeometries(list, false), paint(flat, rough, side)); m.castShadow = cast; m.receiveShadow = receive; return m; }
// tube that gets thinner along its way (roots, branches)
export function taperTube(pts, r0, r1, seg = 14, rad = 8, { bump = 0, seed = 1 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))), f = c.computeFrenetFrames(seg, false), pos = [], idx = [], p = V();
  for (let i = 0; i <= seg; i++) { const u = i / seg, r = r0 + (r1 - r0) * u; c.getPointAt(u, p); for (let j = 0; j < rad; j++) { const a = j / rad * PI * 2, k = r * (1 + bump * (hash(i * 3.1 + seed, j * 1.7) - 0.5)), n = f.normals[i], b = f.binormals[i]; pos.push(p.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * k, p.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * k, p.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * k); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad; idx.push(a, a + rad, b, b, a + rad, b + rad); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// merge every mesh of a group that shares a material, so a car or a house costs a few draw calls instead of thirty
export function squash(group) {
  { const D = []; group.traverse((o) => { if (o.settle) D.push(o); }); for (const o of D) o.settle(); } group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), by = new Map(), old = [];
  group.traverse((o) => { if (!o.isMesh || Array.isArray(o.material)) return; old.push(o); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); const vc = o.material.vertexColors, n = g.attributes.position.count; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(vc && k === 'color')) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (vc && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.clearGroups(); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); });
  group.clear(); for (const [m, l] of by) { const o = new THREE.Mesh(mergeGeometries(l, false), m); o.castShadow = o.receiveShadow = true; group.add(o); } return group;
}

// ---------- sky ----------
// Two skies are drawn once into cube maps (day and storm) and mixed; both spin around a whirl straight above the town.
export function gravitySky(stage, scene, { size = 1280, day = {}, storm = { top: 0x2a2f7a, horizon: 0xffa468, cloud: 0xd8a8c0, cloudDark: 0x4a3a78, cover: 0.62, swirl: 1.9 }, sunDir = [0.34, 0.42, -0.84], sunColor = 0xffe0a0 } = {}) {
  const bake = (o) => {
    const tmp = new THREE.Scene(), s = T.toonSky(tmp, { mode: o.mode ?? 'day', swirl: o.swirl ?? 1.1, swirlDir: [0, 1, 0.0001], cloudCover: o.cover ?? 0.44, stars: false }), u = s.material.uniforms;
    for (const k of ['top', 'horizon', 'cloud', 'cloudDark']) if (o[k] !== undefined) u[k].value.set(o[k]); T.tick(o.time ?? 12);
    const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(0.1, 1000, rt), tm = stage.renderer.toneMapping;
    stage.renderer.toneMapping = THREE.NoToneMapping; cc.update(stage.renderer, tmp); stage.renderer.toneMapping = tm; s.geometry.dispose(); s.material.dispose(); return rt.texture;
  };
  const a = bake(day), b = storm ? bake(storm) : a;
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { a: { value: a }, b: { value: b }, k: { value: 0 }, rot: { value: 0 }, twist: { value: 0 }, sun: { value: 0 }, sunDir: { value: V(...sunDir).normalize() }, sunC: { value: new THREE.Color(sunColor) }, dark: { value: 0 }, mul: { value: new THREE.Color(1, 1, 1) }, t: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: `uniform samplerCube a, b; uniform float k, rot, twist, sun, dark, t; uniform vec3 sunDir, sunC, mul; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0), n = rot + twist * y * y, c = cos(n), s = sin(n); vec3 q = vec3(-(c * d.x - s * d.z), d.y, s * d.x + c * d.z);
        vec3 o = textureCube(a, q).rgb; if (k > 0.0) o = mix(o, textureCube(b, q).rgb, k); o *= mul;
        float m = max(dot(d, sunDir), 0.0); o += sun * sunC * (smoothstep(0.99845, 0.99905, m) * 6.0 + pow(m, 500.0) * 1.5 + pow(m, 26.0) * 0.32);
        if (dark > 0.0) { vec2 sp = vec2(atan(d.z, d.x) * 46.0, asin(clamp(d.y, -1.0, 1.0)) * 46.0), ce = floor(sp), fr = fract(sp) - 0.5; float st = step(0.972, h(ce)) * smoothstep(0.16, 0.0, length(fr - (h(ce + 7.0) - 0.5) * 0.5)) * (0.5 + 0.5 * sin(t * 2.0 + h(ce + 3.1) * 40.0));
          float dk = smoothstep(0.985, 0.9999, m) * (1.0 - smoothstep(0.99845, 0.99905, m)) * 0.05;
          o = mix(o, vec3(0.012, 0.015, 0.045) + vec3(0.05, 0.05, 0.12) * pow(1.0 - y, 6.0) + st * vec3(0.8, 0.85, 1.0) * smoothstep(0.04, 0.25, y) + dk * vec3(0.6, 0.7, 1.0), dark); }
        gl_FragColor = vec4(o, 1.0); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome); scene.background = null;
  return { dome, u: m.uniforms, sunDir: m.uniforms.sunDir.value, update(t, { storm: s = 0, spin = 0.02, twist = 0, sun = 0, dark = 0 } = {}) { const u = m.uniforms; u.t.value = t; u.rot.value = t * spin; u.twist.value = twist; u.k.value = s; u.sun.value = sun; u.dark.value = dark; } };
}

// ---------- houses torn out of the ground ----------
let holeMat = null;
const holeMaterial = () => holeMat || (holeMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 6, 64, 64, 64); q.addColorStop(0, '#120a06'); q.addColorStop(0.62, '#2a180d'); q.addColorStop(0.9, '#5a3a22'); q.addColorStop(1, '#6e4a2c'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); })());
function clodGeometry(R, depth, seed, { grass = 0x5cc04a, seg = 13, rings = 5, soil = [0x7a4e2c, 0x5a381f, 0x8a5e38] } = {}) {
  const pos = [], idx = [], P = (i, j) => { const u = i / rings, a = j / seg * PI * 2, k = Math.pow(1 - u, 0.62) * 0.98 + 0.05, w = R * k * (1 + (i ? 0.26 : 0.07) * (hash(j % seg + seed * 3.7, i * 1.9) - 0.5)); return [Math.cos(a) * w, -u * depth * (1 + 0.16 * (hash(j % seg + seed, i * 5.3) - 0.5)) * (i === rings ? 1.12 : 1), Math.sin(a) * w]; };
  for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) pos.push(...P(i, j)); const top = pos.length / 3; pos.push(0, 0, 0, 0, -depth * 1.2, 0);
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); } for (let j = 0; j < seg; j++) { idx.push(top, (j + 1) % seg, j); idx.push(top + 1, rings * seg + j, rings * seg + (j + 1) % seg); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), gr = new THREE.Color(grass);
  for (let f = 0; f < p.count; f += 3) { const y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, h = hash(f * 0.37 + seed, y); if (y > -depth * 0.045) c.copy(gr).offsetHSL(0, 0, (h - 0.5) * 0.05); else if (y > -depth * 0.12 && h > 0.35) c.copy(gr).multiplyScalar(0.72); else c.set(soil[Math.floor(h * 3) % 3]).multiplyScalar(0.85 + 0.3 * hash(f, 2)); for (let i = 0; i < 3; i++) col.set([c.r, c.g, c.b], (f + i) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
// A Toon World house on its own lump of earth. set(y) lifts it (0 = standing on the ground); the hole stays behind.
export function tornHouse(scene, { x = 0, z = 0, ry = 0, seed = 1, mode = 'day', scale = T.WORLD, depth = 3.4, hole = true, lit = 0 } = {}) {
  const g = new THREE.Group(), inner = new THREE.Group(); T.village(inner, { count: 1, inner: 0, outer: 0.01, mode, kind: 'house', lit, faceTo: () => 0, seed }); const b = new THREE.Box3().setFromObject(inner), s = b.getSize(V()); g.add(inner);
  const R = Math.hypot(s.x, s.z) * 0.5 * 0.9 + 0.35, grass = T.PALETTE[mode].grass, clod = new THREE.Mesh(clodGeometry(R, depth, seed, { grass }), paint(true, 0.95)); clod.position.y = 0.035; clod.castShadow = clod.receiveShadow = true; g.add(clod);
  const r = rng(seed * 31 + 7), L = [];                                                                      // roots, stones and a broken pipe hanging below
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, q = R * (0.25 + r() * 0.55), y = -depth * (0.45 + r() * 0.35); L.push(part(taperTube([[0, 0, 0], [(r() - 0.5) * 0.5, -0.5, (r() - 0.5) * 0.5], [(r() - 0.5) * 1.0, -1.2 - r() * 0.8, (r() - 0.5) * 1.0]], 0.09, 0.02, 6, 5), 0x4a2e18, Math.cos(a) * q, y, Math.sin(a) * q)); }
  for (let i = 0; i < 6; i++) { const a = r() * 6.28, q = R * (0.35 + r() * 0.5); L.push(part(new THREE.DodecahedronGeometry(0.22 + r() * 0.26, 0), 0x9a9088, Math.cos(a) * q, -depth * (0.25 + r() * 0.4), Math.sin(a) * q, r() * 3, r() * 3)); }
  L.push(part(new THREE.CylinderGeometry(0.13, 0.13, 1.9, 8), 0xb8c0c8, R * 0.35, -depth * 0.85, R * 0.2, 0.25, 0, 0.2)); g.add(mesh(L));
  g.scale.setScalar(scale); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); let H = null;
  if (hole) { const c = new THREE.CircleGeometry(R * scale * 0.97, 26); const p = c.attributes.position; for (let i = 1; i < p.count; i++) { const k = 1 + 0.08 * (hash(i % 26, seed) - 0.5); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); } c.rotateX(-PI / 2); H = new THREE.Mesh(c, holeMaterial()); H.position.set(x, 0.07, z); H.receiveShadow = true; scene.add(H); }
  return { group: g, hole: H, R: R * scale, height: s.y * scale, x, z, ry, set(y, rx = 0, rz = 0, dx = 0, dz = 0, yaw = 0) { g.position.set(x + dx, y, z + dz); g.rotation.set(rx, ry + yaw, rz); } };
}
// Many small houses for views from far away or above: one matrix each, five draw calls in total. spots: [[x, z, ry], ...]
export function floatTown(scene, spots, { mode = 'day', scale = T.WORLD, seed = 3, y = 0, lit = 0, earth = true } = {}) {
  const P = T.PALETTE[mode], r = rng(seed), n = spots.length, prism = new THREE.CylinderGeometry(1, 1, 6.2, 3); prism.rotateX(-PI / 2); prism.scale(6.6 / 2 / 0.866, 2.0, 1); prism.translate(0, 4.5, 0);
  const wall = mergeGeometries([new THREE.BoxGeometry(5.4, 3.7, 5).translate(0, 1.85, 0).toNonIndexed()]), F = [part(new THREE.BoxGeometry(5.7, 0.4, 5.3), 0x4a382c, 0, 0.2, 0), part(new THREE.BoxGeometry(0.8, 2.2, 0.8), 0xa87060, 1.4, 5.8, -0.9)], G = [];
  for (const s of [1, -1]) { for (const wx of [-1.6, 1.6]) { F.push(part(new THREE.BoxGeometry(1.15, 1.35, 0.12), 0xf4ecdc, wx, 2.1, s * 2.52)); G.push(part(new THREE.BoxGeometry(0.85, 1.05, 0.06), 0xffffff, wx, 2.1, s * 2.6)); } F.push(part(new THREE.BoxGeometry(1.3, 2.2, 0.12), 0x5a3420, 0, 1.1, s * 2.52)); }
  const ins = (geo, m) => { const o = new THREE.InstancedMesh(geo, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; }, tint = () => new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const W = ins(wall, tint()), Rf = ins(prism.toNonIndexed(), tint()), D = ins(mergeGeometries(F), paint(true, 0.85)), Wi = ins(mergeGeometries(G), lit ? new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc850, emissiveIntensity: lit }) : new THREE.MeshStandardMaterial({ color: 0x35507a, roughness: 0.25 })), C = earth ? ins(clodGeometry(4.3, 3.0, 5, { grass: P.grass, seg: 9, rings: 3 }), paint(true, 0.95)) : null, all = [W, Rf, D, Wi, C].filter(Boolean);
  const c = new THREE.Color(), info = spots.map(([x, z, ry = r() * 6.28], i) => { W.setColorAt(i, c.set(P.walls[Math.floor(r() * P.walls.length)])); Rf.setColorAt(i, c.set(P.roofs[Math.floor(r() * P.roofs.length)])); return { x, z, ry, s: scale * (0.85 + r() * 0.35), ph: r(), h: r() }; });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), sc = V();
  return { info, meshes: all, update(fn = () => [0]) { info.forEach((o, i) => { const [h = 0, rx = 0, rz = 0] = fn(o, i); q.setFromEuler(e.set(rx, o.ry, rz)); M.compose(p.set(o.x, y + h, o.z), q, sc.set(o.s, o.s, o.s)); for (const m of all) m.setMatrixAt(i, M); }); for (const m of all) m.instanceMatrix.needsUpdate = true; } };
}

// ---------- the old tree ----------
const BARK = [0x7a5030, 0x5e3c22, 0x8a5f3a];
export const HOLLOW = { z: 6.2, w: 2.5, h: 4.6 };                         // the opening faces +z; its middle is at (0, ~1.6, HOLLOW.z)
export function giantTree(scene, { x = 0, y = 0, z = 0, scale = 1, seed = 5, greens = [0x2f8f3e, 0x4fb84c, 0x86cf52, 0x3aa352], sunset = false } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); scene.add(g); const r = rng(seed), seg = 48, hs = [-1.2, 0, 0.7, 1.5, 2.4, 3.4, 4.6, 6.2, 8.5, 12, 16.5, 21.5, 27, 32], pos = [], idx = [];
  const rad = (a, h) => { const base = 5.0 - 2.1 * smooth(h / 19) + 1.3 * smooth((h - 21) / 11), fl = 4.4 * Math.exp(-Math.max(0, h) / 2.5), k = Math.pow(0.5 + 0.5 * Math.cos(6 * a + PI), 1.5); return base * (0.93 + 0.07 * Math.cos(6 * a + PI) + 0.05 * Math.sin(3 * a + h * 0.25)) + fl * k + 0.25 * (hash(Math.round(a * 20), h) - 0.5); };
  hs.forEach((h) => { for (let j = 0; j < seg; j++) { const a = j / seg * PI * 2, q = rad(a, h), lean = Math.pow(Math.max(0, h) / 32, 2) * 2.2; pos.push(Math.sin(a) * q + lean, h, Math.cos(a) * q); } });
  for (let i = 0; i < hs.length - 1; i++) for (let j = 0; j < seg; j++) { const am = ((j + 0.5) / seg * PI * 2 + PI) % (PI * 2) - PI, hm = (hs[i] + hs[i + 1]) / 2, o = Math.abs(am) / 0.44; if (o < 1 && hm < HOLLOW.h * Math.sqrt(1 - o * o)) continue; const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  let tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(idx); tg = tg.toNonIndexed(); tg.computeVertexNormals();
  { const p = tg.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(); for (let f = 0; f < p.count; f += 3) { const an = Math.atan2(p.getX(f) + p.getX(f + 1), p.getZ(f) + p.getZ(f + 1)), y1 = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3; c.set(BARK[Math.floor(hash(Math.round(an * 9), 3) * 3)]).multiplyScalar(0.86 + 0.24 * hash(f, 1)); if (y1 < 1.6) c.lerp(_c.set(0x4f8a3a), 0.35 * hash(f, 7) * (1.6 - y1)); for (let i = 0; i < 3; i++) col.set([c.r, c.g, c.b], (f + i) * 3); } tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const trunk = new THREE.Mesh(tg, paint(true, 0.92, THREE.DoubleSide)); trunk.castShadow = trunk.receiveShadow = true; g.add(trunk);
  // roots: two thick ones make the arch of the hollow, the others crawl away over the grass
  const R = [], rootC = (i) => BARK[i % 3];
  for (const s of [-1, 1]) { R.push(part(taperTube([[s * 0.35, 6.4, 5.1], [s * 1.9, 5.5, 6.5], [s * 2.95, 3.6, 7.3], [s * 3.2, 1.6, 8.0], [s * 3.9, 0.1, 9.6], [s * 5.4, -0.5, 11.8]], 0.95, 0.42, 16, 8, { bump: 0.18, seed: 3 + s }), rootC(s + 1))); R.push(part(taperTube([[s * 2.2, 4.4, 6.0], [s * 3.4, 2.6, 7.0], [s * 4.6, 0.7, 8.0], [s * 6.9, -0.2, 9.4], [s * 9.5, -0.6, 10.2]], 0.8, 0.28, 14, 7, { bump: 0.2, seed: 8 + s }), rootC(s + 2))); }
  for (let i = 0; i < 7; i++) { const a = PI * 0.36 + i / 6 * PI * 1.28, c = Math.cos(a), s = Math.sin(a), w = (r() - 0.5) * 0.7; R.push(part(taperTube([[s * 5.2, 3.2, c * 5.2], [s * 7.4, 1.3, c * 7.4], [Math.sin(a + w * 0.4) * 10.4, 0.25, Math.cos(a + w * 0.4) * 10.4], [Math.sin(a + w) * 14.5, -0.45, Math.cos(a + w) * 14.5]], 1.15, 0.25, 12, 7, { bump: 0.2, seed: i }), rootC(i))); }
  g.add(mesh(R, { rough: 0.92 }));
  // the space inside: a rough cave, seen through the opening
  const cg = new THREE.SphereGeometry(1, 18, 14); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.12 * (hash(Math.round(p.getX(i) * 40), Math.round(p.getY(i) * 40) + Math.round(p.getZ(i) * 40)) - 0.5); p.setXYZ(i, p.getX(i) * k * 3.3, p.getY(i) * k * 4.6 + 0.4, p.getZ(i) * k * 5.0 + 2.6); } cg.computeVertexNormals(); }
  const caveM = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 1, side: THREE.BackSide, flatShading: true, emissive: 0xffa020, emissiveIntensity: 0 }), cave = new THREE.Mesh(cg.toNonIndexed(), caveM); cave.receiveShadow = true; g.add(cave);
  const fg = new THREE.CircleGeometry(5.4, 22); fg.rotateX(-PI / 2); const floorM = new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 1 }), floor = new THREE.Mesh(fg, floorM); floor.position.set(0, 0.06, 5.2); floor.scale.set(0.82, 1, 1.15); floor.receiveShadow = true; g.add(floor);
  // nest of leaves where the stone lies, and the shaft that opens later
  const N = []; for (let i = 0; i < 34; i++) { const a = r() * 6.28, q = 0.35 + r() * 1.05; N.push(part(new THREE.IcosahedronGeometry(0.3 + r() * 0.16, 0), [0xd87a2a, 0xb8541e, 0xe8a03a, 0x8a5a2a][i % 4], Math.cos(a) * q, 0.12 + r() * 0.12 + (q < 0.7 ? 0 : 0.1), Math.sin(a) * q, (r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7, [1.1, 0.13, 0.75])); } const nest = mesh(N); nest.position.set(0, 0.05, 6.6); g.add(nest);
  const shaft = new THREE.Group(); shaft.position.set(0, 0.1, 6.4); shaft.visible = false; g.add(shaft);
  const glowC = document.createElement('canvas'); glowC.width = glowC.height = 256; { const q = glowC.getContext('2d'), e = q.createRadialGradient(128, 128, 8, 128, 128, 126); e.addColorStop(0, '#fffbe0'); e.addColorStop(0.35, '#ffd860'); e.addColorStop(0.75, '#ff9a1a'); e.addColorStop(1, '#a84a08'); q.fillStyle = e; q.fillRect(0, 0, 256, 256); }
  const gt = new THREE.CanvasTexture(glowC); gt.colorSpace = THREE.SRGBColorSpace; const mouthM = new THREE.MeshBasicMaterial({ map: gt, color: new THREE.Color(1.7, 1.55, 1.3), toneMapped: false }), mg = new THREE.CircleGeometry(1.9, 26); { const p = mg.attributes.position; for (let i = 1; i < p.count; i++) { const k = 1 + 0.16 * (hash(i % 26, 9) - 0.5); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); } mg.rotateX(-PI / 2); } shaft.add(new THREE.Mesh(mg, mouthM));
  const S = []; for (let i = 0; i < 15; i++) { const a = i / 15 * 6.28 + r() * 0.2, q = 2.0 + r() * 0.25; S.push(part(new THREE.DodecahedronGeometry(0.34 + r() * 0.2, 0), [0x8a7a68, 0x6e5a48, 0x9a8a74][i % 3], Math.cos(a) * q, 0.08, Math.sin(a) * q, r() * 3, r() * 3)); } shaft.add(mesh(S));
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k, t; varying vec2 vU; void main(){ float a = pow(1.0 - vU.y, 1.7) * (0.62 + 0.38 * sin(vU.x * 44.0 + t * 1.3) * sin(vU.x * 19.0 - t * 0.9)); gl_FragColor = vec4(vec3(1.5, 0.95, 0.28) * a * k * 0.3, 1.0); }' }), bg = new THREE.CylinderGeometry(3.1, 1.75, 9, 36, 1, true); bg.translate(0, 4.5, 0); const beam = new THREE.Mesh(bg, beamM); beam.renderOrder = 5; shaft.add(beam);
  const light = new THREE.PointLight(0xffb030, 0, 26, 1.6); light.position.set(0, 1.7, 6.2); g.add(light); const halo = T.glowSprite(g, { color: 0xffb440, size: 10, intensity: 0.8, position: [0, 1.6, 6.3] });
  // crown: big faceted leaf balls
  const L = [], can = [[0, 41, 0, 13.5], [12, 37, 3, 10], [-11.5, 37.5, 2.5, 10.5], [2, 37, 12, 10], [1, 38, -12, 10], [8.5, 45, 6.5, 8.5], [-8, 46, 4.5, 8.8], [7, 46, -7, 8.4], [-7.5, 45, -8, 8.2], [1, 51.5, 0.5, 8.8], [18.5, 33.5, 8, 6.6], [-18.5, 34, 7, 6.8], [17, 34, -8.5, 6.4], [-17, 34.5, -9, 6.6], [10.5, 32.5, 14.5, 6.0], [-9.5, 32.8, 15, 6.2], [23, 37.5, -0.5, 6.0], [-23.2, 38, 0.5, 6.2]];
  can.forEach(([a, b, c, s], i) => { let q = new THREE.IcosahedronGeometry(s, 3).toNonIndexed(); const p = q.attributes.position; for (let v = 0; v < p.count; v++) { const k = 1 + 0.17 * (hash(Math.round(p.getX(v) * 9) + i, Math.round(p.getY(v) * 9) * 1.3 + Math.round(p.getZ(v) * 9) * 0.7) - 0.5); p.setXYZ(v, p.getX(v) * k, p.getY(v) * k * 0.86, p.getZ(v) * k); } q.computeVertexNormals(); q = part(q, greens[i % greens.length], a + 2, b, c); const col = q.attributes.color, pp = q.attributes.position; for (let f = 0; f < pp.count; f += 3) { const k = 0.82 + 0.3 * hash(f * 0.7 + i, 4) + 0.12 * smooth((pp.getY(f) - 30) / 24); for (let e = 0; e < 3; e++) col.setXYZ(f + e, col.getX(f + e) * k, col.getY(f + e) * k, col.getZ(f + e) * k); } L.push(q); });
  const crown = mesh(L, { rough: 0.9 }); g.add(crown);
  const B = []; for (const [a, b, c] of [[13, 34, 5], [-13, 34.5, 4], [3, 34, 12], [2, 35, -12], [18, 33, -7], [-18, 34, -8]]) B.push(part(taperTube([[2, 23, 0], [2 + (a - 2) * 0.45, 28, c * 0.45], [a, b, c]], 1.7, 0.6, 8, 7, { bump: 0.15 }), BARK[1])); g.add(mesh(B));
  return { group: g, trunk, crown, nest, shaft, floor, cave, light, halo, mouth: V(x, y + 0.1 * scale, z + 6.4 * scale),
    // open 0..1 = the shaft into the earth is open, glow = strength of the gold light coming out of the hollow
    update(t, { glow = 0.4, open = 0, pulse = 0, sway = 1 } = {}) { const k = glow * (1 + 0.35 * pulse); shaft.visible = open > 0.01; nest.visible = open < 0.5; shaft.scale.setScalar(Math.max(0.01, open)); beamM.uniforms.k.value = k * open; beamM.uniforms.t.value = t; light.intensity = k * 46; halo.material.opacity = Math.min(1, k * 0.3); halo.scale.setScalar(8 + 2 * pulse); caveM.emissiveIntensity = 0.05 * k; const q = 0.75 + 0.35 * k; mouthM.color.setRGB(1.25 * q, 1.0 * q, 0.62 * q); crown.rotation.set(Math.sin(t * 0.7) * 0.006 * sway, 0, Math.sin(t * 0.53 + 1) * 0.008 * sway); } };
}

// ---------- ground cover ----------
// grass tufts and small flowers. spots: [[x, z, scale], ...], heightAt gives the ground height
export function tufts(scene, spots, { seed = 2, colors = [0x4fae3e, 0x8ed254], flowers = 0.12, heightAt = () => 0 } = {}) {
  const r = rng(seed), bl = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + r(), g = new THREE.ConeGeometry(0.075, 0.7 + r() * 0.45, 3); g.translate(0, 0.35, 0); g.rotateX((r() - 0.3) * 0.55); g.rotateY(a); g.translate(Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13); bl.push(g.toNonIndexed()); }
  const G = new THREE.InstancedMesh(mergeGeometries(bl), new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), spots.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), c2 = new THREE.Color(colors[1]), fl = spots.filter(() => r() < flowers);
  spots.forEach(([x, z, s = 1], i) => { M.compose(V(x, heightAt(x, z) - 0.03, z), q.setFromAxisAngle(UP, r() * 6.28), V(s, s * (0.8 + r() * 0.5), s)); G.setMatrixAt(i, M); G.setColorAt(i, c.set(colors[0]).lerp(c2, r())); }); G.receiveShadow = true; G.frustumCulled = false; scene.add(G);
  const pet = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; pet.push(part(new THREE.IcosahedronGeometry(0.13, 0), 0xffffff, Math.sin(a) * 0.15, 0.62, Math.cos(a) * 0.15, 0, 0, 0, [1, 0.5, 1])); } pet.push(part(new THREE.IcosahedronGeometry(0.1, 0), 0xffc83a, 0, 0.66, 0), part(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 4), 0x4a9a3a, 0, 0.3, 0));
  const F = new THREE.InstancedMesh(mergeGeometries(pet), paint(true, 0.8), Math.max(1, fl.length)); fl.forEach(([x, z, s = 1], i) => { M.compose(V(x + 0.3, heightAt(x, z), z + 0.2), q.setFromAxisAngle(UP, r() * 6.28), V(s, s, s)); F.setMatrixAt(i, M); F.setColorAt(i, c.set([0xffffff, 0xffd0e0, 0xfff0a0, 0xd0c0ff][i % 4])); }); F.frustumCulled = false; scene.add(F); return { grass: G, flowers: F };
}

// ---------- the beating stone ----------
export const heartbeat = (u) => { u = ((u % 1) + 1) % 1; return Math.exp(-Math.pow((u - 0.1) / 0.055, 2)) + 0.72 * Math.exp(-Math.pow((u - 0.34) / 0.07, 2)); };          // one "lub-dub" per unit
// A heart-shaped pebble: a gold core inside a cracked shell. set({ glow, push }) lights the cracks and opens them.
export function heartStone({ size = 0.7, seed = 7, shards = 15, light = true } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(size); g.add(body); const r = rng(seed), src = new THREE.IcosahedronGeometry(1, 5), sp = src.index ? src.toNonIndexed().attributes.position : src.attributes.position;
  const shape = (d, k) => { const ax = Math.abs(d.x), n = 1 + 0.05 * Math.sin(d.x * 7 + d.y * 5) * Math.sin(d.z * 6 + 1); return V(d.x * 1.0, d.y * 0.88 + 0.68 * ax * Math.sqrt(Math.max(0, 1.22 - ax)) - 0.24, d.z * 0.64).multiplyScalar(k * n); };
  const seeds = Array.from({ length: shards }, (_, i) => { const y = 1 - (i + 0.5) / shards * 2, a = i * 2.39996 + r() * 0.5, h = Math.sqrt(1 - y * y); return V(Math.cos(a) * h, y, Math.sin(a) * h).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.35)).normalize(); }), P = seeds.map(() => []);
  for (let f = 0; f < sp.count; f += 3) { const v = [0, 1, 2].map((i) => V(sp.getX(f + i), sp.getY(f + i), sp.getZ(f + i)).normalize()), m = v[0].clone().add(v[1]).add(v[2]).normalize(); let b = 0, bd = -2; seeds.forEach((s, i) => { const d = s.dot(m); if (d > bd) { bd = d; b = i; } }); P[b].push(v); }
  const pos = [], cen = [], col = [], c = new THREE.Color(), push3 = (a, b, d, ct, sh) => { for (const p of [a, b, d]) { pos.push(p.x, p.y, p.z); cen.push(ct.x, ct.y, ct.z); col.push(c.r * sh, c.g * sh, c.b * sh); } };
  P.forEach((faces, i) => { if (!faces.length) return; const m = V(); faces.forEach((v) => v.forEach((p) => m.add(p))); m.normalize(); const out = shape(m, 1).normalize(), sh = (p, k) => shape(p.clone().lerp(m, 0.075).normalize(), k), key = (p) => `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`, ed = new Map(), h = 0.98 + 0.05 * r(); c.set([0x9a6e3c, 0x7e5630, 0xb0854a, 0x8a6236][i % 4]);
    faces.forEach((v) => { push3(sh(v[0], h), sh(v[1], h), sh(v[2], h), out, 0.92 + 0.16 * r()); for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3], k1 = key(a) + '|' + key(b), k2 = key(b) + '|' + key(a); if (ed.has(k2)) ed.delete(k2); else ed.set(k1, [a, b]); } });
    for (const [a, b] of ed.values()) { const A = sh(a, h), B = sh(b, h), A2 = sh(a, 0.74), B2 = sh(b, 0.74); push3(A, A2, B, out, 0.7); push3(B, A2, B2, out, 0.7); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aC', new THREE.Float32BufferAttribute(cen, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const uP = { value: 0 }, shellM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, flatShading: true, emissive: 0xffa020, emissiveIntensity: 0.05 }); shellM.onBeforeCompile = (s) => { s.uniforms.uP = uP; s.vertexShader = 'attribute vec3 aC; uniform float uP;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + aC * uP;'); }; shellM.customProgramCacheKey = () => 'heartstone';
  const shell = new THREE.Mesh(geo, shellM); shell.castShadow = true; body.add(shell); const cg = new THREE.IcosahedronGeometry(1, 4), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const p = shape(V(cp.getX(i), cp.getY(i), cp.getZ(i)).normalize(), 0.86); cp.setXYZ(i, p.x, p.y, p.z); }
  const coreM = new THREE.MeshBasicMaterial({ color: 0xffc040, toneMapped: false }); body.add(new THREE.Mesh(cg, coreM)); const halo = T.glowSprite(g, { color: 0xffb030, size: size * 6, intensity: 0.9 }), lamp = light ? new THREE.PointLight(0xffb540, 0, 18, 1.7) : null; if (lamp) { lamp.position.set(0, size * 0.6, size * 1.1); g.add(lamp); }
  return { group: g, body, shell, halo, light: lamp, size, set({ glow = 0.5, push = 0.02, scale = 1 } = {}) { uP.value = push; coreM.color.setRGB(3.0 * glow + 0.25, 1.55 * glow + 0.1, 0.32 * glow + 0.02); shellM.emissiveIntensity = 0.03 + 0.1 * glow; halo.material.opacity = Math.min(1, 0.34 * glow); halo.scale.setScalar(size * (4.4 + 2.4 * glow)); if (lamp) lamp.intensity = 9 * glow; body.scale.setScalar(size * scale); } };
}

// ---------- kite and string ----------
export function kite({ color = 0xe8322a, color2 = 0xff6a4a, tail = 0xffd23e, w = 3.0, h = 4.0 } = {}) {
  const g = new THREE.Group(), tri = (a, b, c, col) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); q.computeVertexNormals(); return part(q, col); }, top = [0, h * 0.42, 0], bot = [0, -h * 0.58, 0], l = [-w / 2, h * 0.1, -0.12], r = [w / 2, h * 0.1, -0.12], mid = [0, h * 0.1, 0.16];
  const sail = new THREE.Mesh(mergeGeometries([tri(top, l, mid, color), tri(l, bot, mid, color2), tri(bot, r, mid, color), tri(r, top, mid, color2)]), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, emissive: 0xff2a10, emissiveIntensity: 0.14 })); sail.castShadow = true; g.add(sail);
  g.add(mesh([part(new THREE.CylinderGeometry(0.05, 0.05, h, 5), 0x7a5030, 0, -h * 0.08, 0.06), part(new THREE.CylinderGeometry(0.05, 0.05, w, 5), 0x7a5030, 0, h * 0.1, 0.02, 0, 0, PI / 2)]));
  const bow = mergeGeometries([part(new THREE.ConeGeometry(0.24, 0.5, 4), 0xffffff, -0.25, 0, 0, 0, 0, -PI / 2), part(new THREE.ConeGeometry(0.24, 0.5, 4), 0xffffff, 0.25, 0, 0, 0, 0, PI / 2)]), bows = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(bow, new THREE.MeshStandardMaterial({ color: i % 2 ? tail : 0xffffff, roughness: 0.7 })); m.castShadow = true; g.add(m); return m; }), line = rope(g, { n: 13, r: 0.035, color: tail });
  return { group: g, sail, bot: V(...bot), mid: V(...mid),                                                   // trail = direction the tail streams to, in the kite's own space
    update(t, { trail = [0, -1, 0], wave = 1, len = 5.6 } = {}) { const d = V(...trail).normalize(), s = V(-d.y, d.x, 0.2).normalize(), pts = []; for (let i = 0; i <= 13; i++) { const u = i / 13; pts.push(V(...bot).addScaledVector(d, u * len).addScaledVector(s, Math.sin(t * 7 - u * 7.5) * 0.55 * u * wave).add(V(0, 0, Math.cos(t * 5 - u * 6) * 0.35 * u * wave))); } line.set(pts); bows.forEach((b, i) => { const k = 2 + i * 2, p = pts[k], q = pts[Math.min(13, k + 1)]; b.position.copy(p); b.rotation.set(0, Math.sin(t * 3 + i) * 0.5, Math.atan2(q.y - p.y, q.x - p.x) + PI / 2); }); } };
}
// a string through a list of points (drawn as thin rods, so it catches light and shadow)
export function rope(scene, { n = 40, r = 0.05, color = 0xfff6e0, emissive = 0.25 } = {}) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1); geo.translate(0, 0.5, 0); const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.8, emissive: color, emissiveIntensity: emissive }), n); m.frustumCulled = false; m.castShadow = true; scene.add(m);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), d = V(), s = V(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  return { mesh: m, n, set(pts, rad = r) { for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1]; if (!a || !b) { m.setMatrixAt(i, zero); continue; } d.subVectors(b, a); const L = d.length(); if (L < 1e-5) { m.setMatrixAt(i, zero); continue; } q.setFromUnitVectors(UP, d.multiplyScalar(1 / L)); m.setMatrixAt(i, M.compose(a, q, s.set(rad, L * 1.02, rad))); } m.instanceMatrix.needsUpdate = true; } };
}
// points of a hanging or waving string between a and b
export function sagLine(a, b, { n = 40, sag = 0, wave = 0, t = 0, f = 3 } = {}) { const out = [], s = V(b.z - a.z, 0, a.x - b.x); if (s.lengthSq() < 1e-4) s.set(1, 0, 0); s.normalize(); for (let i = 0; i <= n; i++) { const u = i / n, k = Math.sin(u * PI); out.push(a.clone().lerp(b, u).add(V(0, -sag * 4 * u * (1 - u), 0)).addScaledVector(s, Math.sin(u * f * 6.28 - t * 6) * wave * k)); } return out; }

// ---------- the orange cat, fast asleep ----------
export function sleepingCat({ fur = 0xf79a3a, dark = 0xd66f1e, cream = 0xffeccd } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); g.add(body, head, tail);
  body.add(mesh([part(rbox(1.75, 0.92, 1.12, 0.3), fur, 0, 0.46, 0), part(rbox(0.95, 0.8, 1.2, 0.3), fur, -0.55, 0.42, 0.02), part(rbox(1.3, 0.3, 1.0, 0.12), cream, 0.05, 0.16, 0.1), ...[-0.42, -0.02, 0.36].map((x, i) => part(rbox(0.17, 0.12, 0.86 - i * 0.06, 0.05), dark, x, 0.9, -0.02)), ...[-0.42, -0.02, 0.36].map((x) => part(rbox(0.17, 0.4, 0.1, 0.04), dark, x, 0.7, -0.53)), part(rbox(0.36, 0.24, 0.5, 0.1), cream, 0.52, 0.13, 0.62), part(rbox(0.36, 0.24, 0.5, 0.1), cream, 0.98, 0.13, 0.55), part(rbox(0.5, 0.26, 0.42, 0.1), cream, -0.72, 0.13, 0.62)], { flat: false, rough: 0.8 }));
  head.position.set(0.78, 0.52, 0.34); head.rotation.set(0.1, 0.12, -0.16); const eye = (x) => { const q = new THREE.TorusGeometry(0.105, 0.026, 5, 12, PI); q.rotateZ(PI); return part(q, 0x3a2010, x, 0.07, 0.475); };
  head.add(mesh([part(rbox(1.04, 0.84, 0.86, 0.22), fur, 0, 0, 0), part(rbox(0.56, 0.32, 0.2, 0.1), cream, 0, -0.2, 0.4), ...[-0.2, 0, 0.2].map((x) => part(rbox(0.09, 0.22, 0.4, 0.03), dark, x, 0.36, 0.16)), eye(-0.26), eye(0.26), part(rbox(0.13, 0.085, 0.08, 0.03), 0xff7a86, 0, -0.1, 0.51),
    ...[-1, 1].flatMap((s) => [part(new THREE.ConeGeometry(0.24, 0.44, 4), fur, s * 0.32, 0.54, 0.02, 0, PI / 4, -s * 0.16), part(new THREE.ConeGeometry(0.13, 0.27, 4), 0xffa0a0, s * 0.32, 0.51, 0.13, 0.1, PI / 4, -s * 0.16), part(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 4), 0xffffff, s * 0.5, -0.12, 0.44, 0, 0, PI / 2 + s * 0.16), part(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 4), 0xffffff, s * 0.5, -0.22, 0.44, 0, 0, PI / 2 - s * 0.06), part(new THREE.CylinderGeometry(0.016, 0.016, 0.15, 4), 0x3a2010, s * 0.055, -0.2, 0.505, 0, 0, s * 0.85)])], { flat: false, rough: 0.8 }));
  const TL = []; [[-0.98, 0.3, 0.05], [-1.14, 0.24, 0.42], [-0.98, 0.2, 0.78], [-0.62, 0.17, 0.98], [-0.2, 0.16, 1.02]].forEach(([x, y, z], i) => TL.push(part(rbox(0.36, 0.3, 0.46, 0.13), i === 4 ? cream : i % 2 ? dark : fur, x, y, z, 0, [0, 0.5, 1.0, 1.45, 1.6][i]))); tail.add(mesh(TL, { flat: false, rough: 0.8 }));
  const bub = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0, emissive: 0x9ad8ff, emissiveIntensity: 0.35, depthWrite: false })), shine = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); bub.add(shine); shine.position.set(-0.12, 0.14, 0.22); head.add(bub);
  return { group: g, head, body, bubble: bub, update(t, { snore = 1 } = {}) { const b = Math.sin(t * 2.0) * 0.5 + 0.5; body.scale.set(1 + b * 0.012, 1 + b * 0.055, 1 + b * 0.02); head.position.y = 0.52 + b * 0.025; head.rotation.z = -0.16 + Math.sin(t * 2.0 - 0.6) * 0.02; const s = (0.3 + 0.55 * b) * snore; bub.scale.setScalar(Math.max(0.001, s)); bub.position.set(0.07 + s * 0.27, -0.12 - s * 0.12, 0.54 + s * 0.2); bub.visible = snore > 0; tail.rotation.y = Math.sin(t * 0.9) * 0.04; } };
}

// ---------- coffee that leaves its cup ----------
export function coffee() {
  const cup = new THREE.Group(), white = T.mat(0xfafafa, { rough: 0.25 }), red = T.mat(0xe0453a, { rough: 0.4 }), prof = [[0.0, 0], [0.3, 0], [0.34, 0.05], [0.44, 0.66], [0.47, 0.7], [0.42, 0.7], [0.37, 0.62], [0.27, 0.1], [0, 0.08]].map(([a, b]) => new THREE.Vector2(a, b)), body = new THREE.Mesh(new THREE.LatheGeometry(prof, 26), white); body.castShadow = true; cup.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.418, 0.385, 0.14, 26, 1, true), red); band.position.y = 0.36; cup.add(band); const ear = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.05, 8, 18, PI * 1.25), white); ear.position.set(0.44, 0.37, 0); ear.rotation.z = -PI * 0.62; ear.castShadow = true; cup.add(ear); const inside = new THREE.Mesh(new THREE.CircleGeometry(0.385, 22), new THREE.MeshStandardMaterial({ color: 0x4a2410, roughness: 0.15 })); inside.rotation.x = -PI / 2; inside.position.y = 0.6; cup.add(inside);
  const uT = { value: 0 }, uA = { value: 0.2 }, liq = new THREE.MeshPhysicalMaterial({ color: 0x6a3413, roughness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.1, emissive: 0x3a1804, emissiveIntensity: 0.35 }); liq.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.uniforms.uA = uA; s.vertexShader = 'uniform float uT, uA; vec3 wob(vec3 p){ float n = sin(p.x * 4.3 + uT * 4.0) * sin(p.y * 3.7 - uT * 3.1) + 0.6 * sin(p.z * 5.1 + uT * 5.0 + p.x * 2.0); return p * (1.0 + uA * n); }\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 nn = normalize(position), t1 = normalize(cross(nn, vec3(0.31, 0.9, 0.2))), t2 = cross(nn, t1); vec3 w0 = wob(position), w1 = wob(normalize(nn + t1 * 0.05) * length(position)), w2 = wob(normalize(nn + t2 * 0.05) * length(position)); vec3 objectNormal = normalize(cross(w1 - w0, w2 - w0)); if (dot(objectNormal, nn) < 0.0) objectNormal = -objectNormal;').replace('#include <begin_vertex>', 'vec3 transformed = wob(position);'); }; liq.customProgramCacheKey = () => 'coffee';
  const blob = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 26), liq); blob.castShadow = true; blob.scale.setScalar(0.42); const drops = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), liq); m.castShadow = true; m.userData = { a: hash(i, 2) * 6.28, q: 0.55 + hash(i, 5) * 0.45, y: hash(i, 8) * 1.1 - 0.35, s: 0.06 + hash(i, 11) * 0.09 }; return m; }), air = new THREE.Group(); air.add(blob, ...drops);
  return { cup, air, blob, inside, update(t, { wobble = 0.12, spread = 1, stretch = 1 } = {}) { uT.value = t; uA.value = wobble; blob.scale.set(0.42 / Math.sqrt(stretch), 0.42 * stretch, 0.42 / Math.sqrt(stretch)); drops.forEach((m, i) => { const d = m.userData, a = d.a + t * 0.9; m.position.set(Math.cos(a) * d.q * spread, d.y * spread + Math.sin(t * 1.7 + i) * 0.08, Math.sin(a) * d.q * spread); m.scale.setScalar(d.s * Math.min(1, spread * 1.5)); m.visible = spread > 0.05; }); } };
}

// ---------- small things in the air ----------
const CLUT = {
  box: () => [part(rbox(1.5, 1.15, 1.3, 0.05, 1), 0xc89a5e), part(new THREE.BoxGeometry(0.28, 1.17, 1.32), 0xe6c88e), part(new THREE.BoxGeometry(0.5, 0.03, 0.3), 0xffffff, 0.45, 0.58, 0.3)],
  ball: () => { const g = new THREE.IcosahedronGeometry(0.62, 3).toNonIndexed(), p = g.attributes.position, L = part(g, 0xffffff), c = L.attributes.color, cols = [0xff4a4a, 0xffffff, 0x3a8aff, 0xffffff, 0xffd23e, 0xffffff]; for (let f = 0; f < p.count; f += 3) { const a = Math.atan2(p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2), p.getX(f) + p.getX(f + 1) + p.getX(f + 2)); _c.set(cols[Math.floor((a / (2 * PI) + 0.5) * 6) % 6]); for (let i = 0; i < 3; i++) c.setXYZ(f + i, _c.r, _c.g, _c.b); } return [L]; },
  pot: () => [part(new THREE.CylinderGeometry(0.55, 0.4, 0.75, 10), 0xc8663a, 0, 0, 0), part(new THREE.CylinderGeometry(0.62, 0.62, 0.18, 10), 0xd87a4a, 0, 0.38, 0), part(new THREE.IcosahedronGeometry(0.5, 1), 0x4fb84c, 0, 0.85, 0), ...[[0.3, 1.1, 0.25, 0xff6a9a], [-0.3, 1.15, 0.1, 0xffd23e], [0.05, 1.28, -0.2, 0xff6a9a], [-0.1, 1.05, 0.42, 0xffffff]].map(([x, y, z, c]) => part(new THREE.IcosahedronGeometry(0.17, 0), c, x, y, z))],
  apple: () => [part(new THREE.IcosahedronGeometry(0.36, 2), 0xe0302a, 0, 0, 0, 0, 0, 0, [1, 0.92, 1]), part(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 4), 0x5a3420, 0, 0.4, 0), part(new THREE.BoxGeometry(0.24, 0.03, 0.12), 0x4fb84c, 0.14, 0.42, 0, 0, 0, 0.4)],
  paper: () => [part(new THREE.BoxGeometry(1.0, 0.02, 1.35), 0xfaf8f0, 0, 0, 0), ...[0, 1, 2, 3].map((i) => part(new THREE.BoxGeometry(0.72 - (i === 3 ? 0.3 : 0), 0.03, 0.07), 0xaab4c4, i === 3 ? -0.15 : 0, 0.002, -0.4 + i * 0.24))],
  umbrella: () => [part(new THREE.ConeGeometry(1.5, 0.8, 8, 1, true), 0x2f8fd0, 0, 0.9, 0), part(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 5), 0x3a3a44, 0, 0.1, 0), part(new THREE.TorusGeometry(0.2, 0.05, 5, 10, PI), 0xc87a3a, 0.2, -1.2, 0, 0, 0, PI)],
  shoe: () => [part(rbox(0.5, 0.42, 1.1, 0.14, 1), 0xf2f2f2), part(rbox(0.54, 0.12, 1.16, 0.04, 1), 0xe0453a, 0, -0.2, 0)],
  can: () => [part(new THREE.CylinderGeometry(0.75, 0.62, 1.6, 12), 0x5a8a6a), part(new THREE.CylinderGeometry(0.82, 0.82, 0.16, 12), 0x3f6a50, 0, 0.84, 0), part(new THREE.CylinderGeometry(0.77, 0.75, 0.12, 12), 0x7aaa8a, 0, 0.35, 0)],
};
// items: [{ type, x, z, y, s, ph }]; update(t, (o) => [x, y, z, rx, ry, rz])
export function clutter(scene, items) {
  const by = {}; items.forEach((o) => (by[o.type] ||= []).push(o)); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), s = V(), G = Object.entries(by).map(([k, l]) => { const m = new THREE.InstancedMesh(mergeGeometries(CLUT[k]()), paint(k !== 'ball', 0.7, k === 'umbrella' || k === 'paper' ? THREE.DoubleSide : THREE.FrontSide), l.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return [m, l]; });
  return { items, meshes: G.map((x) => x[0]), update(t, fn) { for (const [m, l] of G) { l.forEach((o, i) => { const [x, y, z, a = 0, b = 0, c = 0, k = 1] = fn(o, t); q.setFromEuler(e.set(a, b, c)); m.setMatrixAt(i, M.compose(p.set(x, y, z), q, s.setScalar((o.s ?? 1) * k))); }); m.instanceMatrix.needsUpdate = true; } } };
}

// ---------- clouds you can fly up to ----------
export function puffClouds(scene, spots, { seed = 4, color = 0xffffff, shade = 0x9dbcee, rim = 0xffffff, dir = [0.35, 0.85, 0.35], detail = 3 } = {}) {
  const r = rng(seed), kinds = [0, 1, 2].map((k) => { const L = []; const n = 30 + k * 5; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, big = i % 3 === 0, s = (1 - u * u * 0.7) * (big ? 0.42 + r() * 0.16 : 0.2 + r() * 0.16) + 0.08, a = r() * 6.28, q = big ? 0.25 : 0.62, g = new THREE.IcosahedronGeometry(s, big ? detail + 1 : detail); g.translate(u * 1.55 + (r() - 0.5) * 0.3, Math.max(-0.16, Math.cos(a) * q * (1 - u * u * 0.6) * 0.62) + (big ? 0.08 : 0.05), Math.sin(a) * q * 0.95); L.push(g.index ? g.toNonIndexed() : g); } return mergeGeometries(L); });
  const m = new THREE.ShaderMaterial({ fog: false, transparent: true, uniforms: { lit: { value: new THREE.Color(color) }, shade: { value: new THREE.Color(shade) }, rim: { value: new THREE.Color(rim) }, dir: { value: V(...dir).normalize() }, near: { value: 3 }, alpha: { value: 1 } }, vertexShader: 'varying vec3 vN, vP; void main(){ mat4 w = modelMatrix * instanceMatrix; vN = normalize(mat3(w) * normal); vec4 p = w * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'uniform vec3 lit, shade, rim, dir; uniform float near, alpha; varying vec3 vN, vP; void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float d = smoothstep(-0.75, 0.75, dot(n, dir)); vec3 c = mix(shade, lit, d); c = mix(c, rim, 0.45 * pow(1.0 - max(0.0, dot(n, v)), 2.5) * (0.4 + 0.6 * d)); gl_FragColor = vec4(c, alpha * smoothstep(near * 0.35, near, distance(cameraPosition, vP))); }' }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), sets = kinds.map((g, k) => { const l = spots.filter((_, i) => i % 3 === k); if (!l.length) return null; const o = new THREE.InstancedMesh(g, m, l.length); o.frustumCulled = false; o.receiveShadow = false; scene.add(o); return [o, l.map(([x, y, z, s, ry = r() * 6.28]) => ({ x, y, z, s, ry }))]; }).filter(Boolean);
  // place(t, fn): fn(o) may return [x, y, z, scale] to move a cloud
  return { material: m, meshes: sets.map((s) => s[0]), update(t, fn = (o) => [o.x + t * 0.6, o.y, o.z, o.s]) { for (const [o, l] of sets) { l.forEach((c, i) => { const [x, y, z, s] = fn(c, t); o.setMatrixAt(i, M.compose(V(x, y, z), q.setFromAxisAngle(UP, c.ry), V(s, s * 0.8, s))); }); o.instanceMatrix.needsUpdate = true; } } };
}

// ---------- the gold wave that brings gravity back ----------
export function goldWave(scene, { color = [2.2, 1.35, 0.32], y = 0.3 } = {}) {
  const mk = (geo, f) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new THREE.Color(...color) } }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: f })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); return m; };
  const rg = new THREE.RingGeometry(0.02, 1, 120, 1); rg.rotateX(-PI / 2); const ring = mk(rg, 'uniform float k; uniform vec3 c; varying vec3 vP; void main(){ float r = length(vP.xz), a = smoothstep(0.62, 0.97, r) * smoothstep(1.0, 0.985, r) + 0.10 * smoothstep(0.0, 0.9, r); gl_FragColor = vec4(c * a * k, 1.0); }'), cg = new THREE.CylinderGeometry(1, 1, 1, 120, 1, true); cg.translate(0, 0.5, 0); const wall = mk(cg, 'uniform float k; uniform vec3 c; varying vec2 vU; void main(){ float a = pow(1.0 - vU.y, 2.2); gl_FragColor = vec4(c * a * k * 0.7, 1.0); }');
  return { ring, wall, set(r, k, { x = 0, z = 0, h = 14, yy = y } = {}) { const on = k > 0.003 && r > 0.1; ring.visible = wall.visible = on; if (!on) return; ring.position.set(x, yy, z); wall.position.set(x, yy, z); ring.scale.set(r, 1, r); wall.scale.set(r * 0.985, h, r * 0.985); ring.material.uniforms.k.value = k; wall.material.uniforms.k.value = k; } };
}

// ---------- how people move when nothing holds them down ----------
export function floatPose(t, ph = 0, kind = 'flail') {
  const a = t * 2.0 + ph * 6.283, s = Math.sin, c = Math.cos;
  switch (kind) {
    case 'swim': { const k = s(a * 1.3), q = c(a * 1.3); return { shoulderL: [-1.5 + k * 0.5, 0, 0.55 + q * 0.5], shoulderR: [-1.5 + k * 0.5, 0, -0.55 - q * 0.5], elbowL: [-0.5 + q * 0.35, 0, 0], elbowR: [-0.5 + q * 0.35, 0, 0], hipL: [0.35 + s(a * 2.6) * 0.35, 0, 0.12], hipR: [0.35 - s(a * 2.6) * 0.35, 0, -0.12], kneeL: [0.45 + c(a * 2.6) * 0.3, 0, 0], kneeR: [0.45 - c(a * 2.6) * 0.3, 0, 0], head: [-0.45, s(a * 0.6) * 0.25, 0], torso: [0.05, 0, s(a * 0.7) * 0.1] }; }
    case 'sit': return { shoulderL: [-1.15 + s(a * 0.6) * 0.05, -0.15, 0.1], shoulderR: [-1.15 + s(a * 0.6 + 1) * 0.05, 0.15, -0.1], elbowL: [-0.85, 0, 0], elbowR: [-0.85, 0, 0], hipL: [-1.35 + s(a * 0.7) * 0.08, 0, 0.1], hipR: [-1.35 + s(a * 0.7 + 1.5) * 0.08, 0, -0.1], kneeL: [1.2 + s(a * 1.1) * 0.12, 0, 0], kneeR: [1.2 + s(a * 1.1 + 2) * 0.12, 0, 0], head: [0.1 + s(a * 0.5) * 0.06, 0, 0], torso: [0.08, 0, 0] };
    case 'super': return { shoulderL: [-2.9 + s(a) * 0.08, 0, 0.12], shoulderR: [-2.9 + s(a + 1) * 0.08, 0, -0.12], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0], hipL: [0.15 + s(a * 2) * 0.12, 0, 0.06], hipR: [0.15 - s(a * 2) * 0.12, 0, -0.06], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0], head: [-0.55, 0, 0] };
    case 'relax': return { shoulderL: [-2.7, 0, 0.75], shoulderR: [-2.7, 0, -0.75], elbowL: [-2.2, 0, 0], elbowR: [-2.2, 0, 0], hipL: [-0.35, 0, 0.08], hipR: [-0.75 + s(a * 0.6) * 0.1, 0, -0.08], kneeL: [0.4, 0, 0], kneeR: [1.25, 0, 0], head: [0.15, 0, 0] };
    case 'reach': return { shoulderL: [-2.6 + s(a * 1.4) * 0.2, 0, 0.35], shoulderR: [-2.4 + s(a * 1.6 + 1) * 0.25, 0, -0.4], elbowL: [-0.25, 0, 0], elbowR: [-0.3, 0, 0], hipL: [-0.2 + s(a * 1.5) * 0.4, 0, 0.12], hipR: [-0.2 - s(a * 1.5) * 0.4, 0, -0.12], kneeL: [0.6 + c(a * 1.5) * 0.3, 0, 0], kneeR: [0.6 - c(a * 1.5) * 0.3, 0, 0], head: [-0.35, 0, 0] };
    default: return { shoulderL: [-0.6 + s(a * 1.7) * 0.8, 0, 1.3 + s(a * 2.3) * 0.5], shoulderR: [-0.6 + s(a * 1.9 + 2) * 0.8, 0, -1.3 - s(a * 2.1 + 1) * 0.5], elbowL: [-0.6 + s(a * 2) * 0.3, 0, 0], elbowR: [-0.6 + c(a * 2.2) * 0.3, 0, 0], hipL: [-0.45 + s(a * 1.6) * 0.7, 0, 0.16], hipR: [-0.35 + s(a * 1.6 + 3.1) * 0.7, 0, -0.16], kneeL: [0.75 + s(a * 1.6 + 1) * 0.45, 0, 0], kneeR: [0.75 + s(a * 1.6 + 4) * 0.45, 0, 0], torso: [0.05, s(a * 0.8) * 0.18, s(a * 0.9) * 0.14], head: [-0.1 + s(a) * 0.14, s(a * 0.7) * 0.3, 0] };
  }
}
// put a character in the air: `at` = where the middle of the body is, turned freely around that point (h = height of the middle above the feet)
export function placeInAir(root, at, rx, ry, rz, h = 3) { root.rotation.set(rx, ry, rz, 'YXZ'); const o = V(0, h, 0).applyQuaternion(root.quaternion); root.position.set(at.x - o.x, at.y - o.y, at.z - o.z); }
