// Flora of the Toon World: grass made of real blades, wild flowers, trees, bushes, rocks, mountains and the ground they stand on.
// Sharp, hand-painted look: every shape has clean edges, dark roots and creases, light tips and tops (the colours are painted into the vertices).
// toonworld.js re-exports everything here, so shots keep importing from '../lib/toonworld.js'.
//
// Everything is deterministic: pass seeds; the wind reads the shared time (toon.tick(t)).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE, createNoise2D, fbm, uTime } from './toonworld.js';
import { rng } from './stage.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const C = (hex) => new THREE.Color(hex);

// ---------- colours ----------
export const GRASS = {
  day: { root: 0x0a2c12, mid: 0x367e2a, tip: 0x90c03e, warm: 0xd2d45a, ground: 0x40802f, flower: 0xffffff },
  dusk: { root: 0x0c2212, mid: 0x3c8434, tip: 0x9cc850, warm: 0xe6c85a, ground: 0x3f7c36, flower: 0xfff0dc },
  night: { root: 0x06150f, mid: 0x1f5a3a, tip: 0x5cae72, warm: 0x9ad09a, ground: 0x1c4a30, flower: 0xdce6ff },
};
const ROCK = {
  day: { stone: 0xb4aca0, shade: 0x6e6a76, moss: 0x6fae3c }, dusk: { stone: 0xb09a92, shade: 0x574a62, moss: 0x7a7c36 }, night: { stone: 0x8482a4, shade: 0x34345c, moss: 0x2f6a4a },
};
const PEAK = {   // rock in the light, rock in the shade, light tips, haze at the foot, air = what the far range fades to (default: the fog)
  day: { rock: 0x4a72b8, dark: 0x1c3a7c, cap: 0xd6e6f8, haze: 0x7aa6d8, hill: 0x3f7c4c, air: 0x7ba4da },
  dusk: { rock: 0x7a5c86, dark: 0x2e2654, cap: 0xffb878, haze: 0xa86a7e, hill: 0x4a4e4a },
  night: { rock: 0x4a5290, dark: 0x22264e, cap: 0xaab8ee, haze: 0x3c4080, hill: 0x23404a },
};

// ---------- grass ----------
// Real curved blades in tufts. Only the cells the camera sees are drawn: thick near the camera, thinner and wider further away, so a whole
// valley costs about as much as one character. The field is fixed to the ground (blades never swim when the camera moves) and sways in the wind.
//   region: [centre x, centre z, size] in world units.   mask(x, z): 0 = no grass .. 1 = full.   height(x, z): ground height (optional).
//   discs: [[x, z, clear radius, shade radius], ...] trees, rocks: no grass inside, darker grass around (contact shadow).
//   boxes: [[x, z, half width, half depth, ry], ...] the same for houses (village().boxes times the set's scale).
//   press([[x, z, r], ...]): up to 8 spots where the grass lies flat, e.g. under a character's feet. Call it every frame if they walk.
const CELL = 4, TEX = 64;
const GRASS_HEAD = `
  uniform sampler2D uCells, uMask; uniform int uPer; uniform float uMax, uRef, uFar, uTall, uWind, uTime; uniform vec3 uRegion, uRoot, uMid, uTip, uWarm; uniform vec3 uPress[8];
  #ifdef HILLS
    uniform sampler2D uHill; float hillAt(vec2 q){ vec2 s = vec2(textureSize(uHill, 0)); q = clamp(q, 0.0, 1.0) * (s - 1.0); ivec2 i = ivec2(floor(q)); vec2 f = q - vec2(i); ivec2 m = ivec2(s) - 1;
      return mix(mix(texelFetch(uHill, i, 0).r, texelFetch(uHill, min(i + ivec2(1, 0), m), 0).r, f.x), mix(texelFetch(uHill, min(i + ivec2(0, 1), m), 0).r, texelFetch(uHill, min(i + 1, m), 0).r, f.x), f.y); }
  #endif
  attribute vec2 aSide; attribute vec3 aInfo; varying vec3 vTint;
  uvec3 pcg(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
  vec3 rnd(ivec3 p){ return vec3(pcg(uvec3(p + 40000)) >> 8u) / 16777215.0; }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); ivec2 k = ivec2(i); return mix(mix(rnd(ivec3(k, 7)).x, rnd(ivec3(k + ivec2(1, 0), 7)).x, f.x), mix(rnd(ivec3(k + ivec2(0, 1), 7)).x, rnd(ivec3(k + 1, 7)).x, f.x), f.y); }`;
// shared start: which cell, which plant in it, where it stands, how thick the grass is there
const GRASS_PLACE = `
  int ci = gl_InstanceID / uPer, kk = gl_InstanceID - ci * uPer; ivec2 cell = ivec2(floor(texelFetch(uCells, ivec2(ci % ${TEX}, ci / ${TEX}), 0).xy + 0.5));
  vec3 h1 = rnd(ivec3(cell, kk * 2 + SALT)), h2 = rnd(ivec3(cell, kk * 2 + 1 + SALT)); vec2 P = (vec2(cell) + h1.xy) * ${CELL}.0, uvM = (P - uRegion.xy) / uRegion.z;
  vec4 M = textureLod(uMask, uvM, 0.0); float gy = 0.0;
  #ifdef HILLS
    gy = hillAt(uvM);
  #endif
  float dist = length(vec3(P.x - cameraPosition.x, gy - cameraPosition.y, P.y - cameraPosition.z)), dens = min(1.0, pow(uRef / max(dist, 0.01), 1.32));
  float patchy = vn(P * 0.045), low = 1.0; vec2 push = vec2(0.0);
  for (int i = 0; i < 8; i++) { if (uPress[i].z <= 0.0) continue; vec2 q = P - uPress[i].xy; float l = length(q), w = 1.0 - smoothstep(uPress[i].z * 0.55, uPress[i].z, l); low = min(low, 1.0 - 0.72 * w); push += q / max(l, 0.05) * w * 0.5; }
  vec2 sway = vec2(sin(uTime * 1.5 + P.x * 0.16 + P.y * 0.11), sin(uTime * 1.2 + P.x * 0.09 - P.y * 0.17)) * 0.6 + 0.35 * vec2(sin(uTime * 3.7 + P.x * 0.9 + h2.x * 6.28), cos(uTime * 3.1 + P.y * 1.1 + h2.x * 6.28));`;

function tuft(blades, rows, fold, seed) {   // rows: heights along the blade; the same seed gives the same blades at every level of detail
  const r = rng(seed), pos = [], side = [], info = [], nor = [], idx = [];
  for (let b = 0; b < blades; b++) {
    const a = r() * 6.283, q = Math.sqrt(r()) * 0.36, ox = Math.cos(a) * q, oz = Math.sin(a) * q, d = a + (r() - 0.5) * 1.8, lean = 0.10 + r() * r() * 0.85, h = 0.48 + r() * 0.74, w = 0.028 + r() * 0.020, id = r();
    const dx = Math.cos(d), dz = Math.sin(d), sx = -dz, sz = dx, up = 0.95;
    const wide = (v) => w * (v < 0.3 ? mix(0.72, 1, v / 0.3) : Math.pow(1 - (v - 0.3) / 0.7, 0.72));
    const vert = (v, s, k) => { pos.push(ox + dx * lean * v * v, h * (v - 0.22 * lean * v * v), oz + dz * lean * v * v); side.push(sx * s * wide(v), sz * s * wide(v)); info.push(v, id, k); const n = V(-dx * 0.42 + sx * k * 0.62, up, -dz * 0.42 + sz * k * 0.62).normalize(); nor.push(n.x, n.y, n.z); return pos.length / 3 - 1; };
    for (const [s0, s1, k] of fold ? [[-1, 0, -1], [0, 1, 1]] : [[-1, 1, 0]]) {
      let p = null; for (const v of rows) { if (v === 1) { const t = vert(1, 0, k); idx.push(p[0], p[1], t); break; } const c = [vert(v, s0, k), vert(v, s1, k)]; if (p) idx.push(p[0], p[1], c[0], p[1], c[1], c[0]); p = c; }
    }
  }
  return pack(pos, side, info, nor, idx);
}
function pack(pos, side, info, nor, idx) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 2)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 3)); g.instanceCount = 0; return g;
}
function flowerGeometry() {   // five pointed petals around a yellow heart, on a thin stem. aInfo.x: 0 stem, 1 petal, 2 heart; aInfo.y: 0 inside .. 1 petal tip
  const pos = [], side = [], info = [], nor = [], idx = [], v = (x, y, z, k, e, n = [0, 1, 0]) => { pos.push(x, y, z); side.push(0, 0); info.push(k, e, 0); nor.push(...n); return pos.length / 3 - 1; };
  const s = [v(-0.018, -0.75, 0, 0, 0), v(0.018, -0.75, 0, 0, 0), v(-0.014, 0, 0, 0, 1), v(0.014, 0, 0, 0, 1)]; idx.push(s[0], s[1], s[2], s[1], s[3], s[2]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, c = Math.cos(a), q = Math.sin(a), at = (r, w, y, e, n) => v(c * r - q * w, y, q * r + c * w, 1, e, n);
    for (const k of [-1, 1]) { const n = V(-q * k * 0.55 - c * 0.25, 1, c * k * 0.55 - q * 0.25).normalize().toArray(), a0 = at(0.03, 0, 0.0, 0, n), m = at(0.13, k * 0.075, 0.055, 0.45, n), r1 = at(0.13, 0, 0.03, 0.45, n), t = at(0.27, 0, 0.075, 1, n); idx.push(a0, m, r1, r1, m, t); } }
  const o = v(0, 0.075, 0, 2, 0), R = Array.from({ length: 6 }, (_, i) => v(Math.cos(i / 6 * PI * 2) * 0.05, 0.035, Math.sin(i / 6 * PI * 2) * 0.05, 2, 1)); for (let i = 0; i < 6; i++) idx.push(o, R[(i + 1) % 6], R[i]);
  return pack(pos, side, info, nor, idx);
}
export function grassField(scene, { mode = 'day', region = [0, 0, 400], mask = null, height = null, discs = [], boxes = [], res = 1024, density = 13, tall = 0.95, far = 120, flowers = 1, colors = {}, wind = 1 } = {}) {
  const G = { ...GRASS[mode], ...colors }, [cx, cz, size] = region, x0 = cx - size / 2, z0 = cz - size / 2, px = size / res, N = Math.ceil(size / CELL) + 1, i0 = Math.floor(x0 / CELL), j0 = Math.floor(z0 / CELL);
  let root = scene; while (root.parent) root = root.parent;                       // drawn in world units, whatever group the set is in
  // the map of the field: red = how much grass, green = light (dark next to walls and trunks)
  const D = new Uint8Array(res * res * 4); for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) { const k = (j * res + i) * 4, m = mask ? clamp01(mask(x0 + (i + 0.5) * px, z0 + (j + 0.5) * px)) : 1; D[k] = m * 255; D[k + 1] = 255; D[k + 3] = 255; }
  for (const [x, z, a, b = a * 1.7] of discs) { const R = Math.ceil(b / px) + 1, ci = (x - x0) / px, cj = (z - z0) / px; for (let j = Math.max(0, Math.floor(cj - R)); j <= Math.min(res - 1, cj + R); j++) for (let i = Math.max(0, Math.floor(ci - R)); i <= Math.min(res - 1, ci + R); i++) { const d = Math.hypot(i + 0.5 - ci, j + 0.5 - cj) * px, k = (j * res + i) * 4; if (d < a) D[k] = Math.min(D[k], 255 * smooth(a - px * 1.2, a, d)); if (d < b) D[k + 1] = Math.min(D[k + 1], 255 * mix(0.42, 1, smooth(a * 0.8, b, d))); } }
  for (const [x, z, a, b, ry = 0] of boxes) { const s = 2.6, R = Math.ceil((Math.hypot(a, b) + s) / px) + 1, ci = (x - x0) / px, cj = (z - z0) / px, c = Math.cos(ry), q = Math.sin(ry); for (let j = Math.max(0, Math.floor(cj - R)); j <= Math.min(res - 1, cj + R); j++) for (let i = Math.max(0, Math.floor(ci - R)); i <= Math.min(res - 1, ci + R); i++) { const dx = (i + 0.5 - ci) * px, dz = (j + 0.5 - cj) * px, d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * q) - a), Math.max(0, Math.abs(dx * q + dz * c) - b)), k = (j * res + i) * 4; if (d < 0.6 + px) D[k] = Math.min(D[k], 255 * smooth(0.2, 0.6 + px, d)); if (d < s) D[k + 1] = Math.min(D[k + 1], 255 * mix(0.40, 1, smooth(0, s, d))); } }
  const maskT = new THREE.DataTexture(D, res, res, THREE.RGBAFormat); maskT.magFilter = maskT.minFilter = THREE.LinearFilter; maskT.needsUpdate = true;
  let hillT = null, HN = 0, H = null, hMin = 0, hMax = 0; if (height) { HN = 257; H = new Float32Array(HN * HN * 4); hMin = 1e9; hMax = -1e9; for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) { const y = height(x0 + i / (HN - 1) * size, z0 + j / (HN - 1) * size); H[(j * HN + i) * 4] = y; hMin = Math.min(hMin, y); hMax = Math.max(hMax, y); } hillT = new THREE.DataTexture(H, HN, HN, THREE.RGBAFormat, THREE.FloatType); hillT.needsUpdate = true; }
  const full = new Uint8Array(N * N), cy = new Float32Array(N * N); { const step = Math.max(1, Math.floor(CELL / px / 4)); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = Math.floor(((i0 + i) * CELL - x0) / px), b = Math.floor(((j0 + j) * CELL - z0) / px), w = Math.ceil(CELL / px); let m = 0; for (let q = b; q <= b + w && !m; q += step) for (let p = a; p <= a + w; p += step) if (p >= 0 && q >= 0 && p < res && q < res && D[(q * res + p) * 4] > 8) { m = 1; break; } full[j * N + i] = m; if (height) cy[j * N + i] = height((i0 + i + 0.5) * CELL, (j0 + j + 0.5) * CELL); } }
  const press = Array.from({ length: 8 }, () => V()), nMax = Math.round(density * CELL * CELL), ref = 9, dens = (d) => Math.min(1, Math.pow(ref / d, 1.32)), group = new THREE.Group(); group.name = 'grass'; root.add(group);
  const levels = [[0, 15, tuft(6, [0, 0.38, 0.74, 1], true, 11), nMax], [15, 46, tuft(6, [0, 0.55, 1], false, 11), Math.ceil(nMax * dens(15))], [46, far * 1.2, tuft(6, [0, 1], false, 11), Math.ceil(nMax * dens(46))]];
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), box = new THREE.Box3();
  const layer = (geo, per, near, reach, vertex, define) => {
    const data = new Float32Array(TEX * TEX * 4), cells = new THREE.DataTexture(data, TEX, TEX, THREE.RGBAFormat, THREE.FloatType); cells.needsUpdate = true;
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.defines = { ...(height ? { HILLS: 1 } : {}), SALT: define === 'FLOWER' ? 50000 : 0, [define]: 1 };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uCells: { value: cells }, uMask: { value: maskT }, uHill: { value: hillT }, uPer: { value: per }, uMax: { value: nMax }, uRef: { value: ref }, uFar: { value: far }, uTall: { value: tall }, uWind: { value: wind }, uTime, uRegion: { value: V(x0, z0, size) }, uRoot: { value: C(G.root) }, uMid: { value: C(G.mid) }, uTip: { value: C(define === 'FLOWER' ? G.flower : G.tip) }, uWarm: { value: C(G.warm) }, uPress: { value: press } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${GRASS_HEAD}`).replace('#include <beginnormal_vertex>', `${GRASS_PLACE}\n${vertex}`).replace('#include <begin_vertex>', 'vec3 transformed = grassAt;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTint;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'grass' + define + !!height;
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.userData.skipDepth = true; group.add(mesh);
    mesh.onBeforeRender = (_r, _s, cam) => {                                    // pick the cells this camera can see
      fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = V().setFromMatrixPosition(cam.matrixWorld); let n = 0;
      const a0 = Math.max(0, Math.floor((c.x - reach) / CELL) - i0), a1 = Math.min(N - 1, Math.floor((c.x + reach) / CELL) - i0), b0 = Math.max(0, Math.floor((c.z - reach) / CELL) - j0), b1 = Math.min(N - 1, Math.floor((c.z + reach) / CELL) - j0);
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) {
        if (!full[j * N + i]) continue; const x = (i0 + i) * CELL, z = (j0 + j) * CELL, y = cy[j * N + i], ex = Math.max(x - c.x, 0, c.x - x - CELL), ez = Math.max(z - c.z, 0, c.z - z - CELL), e = Math.hypot(ex, ez, Math.max(0, c.y - y - 4)); if (e < near || e >= reach) continue;
        box.min.set(x - 0.5, y - 2.5, z - 0.5); box.max.set(x + CELL + 0.5, y + 4, z + CELL + 0.5); if (!fr.intersectsBox(box) || n >= TEX * TEX) continue; data[n * 4] = i0 + i; data[n * 4 + 1] = j0 + j; n++;
      }
      cells.needsUpdate = true; geo.instanceCount = n * per;
    };
    return mesh;
  };
  levels.forEach(([a, b, geo, per]) => layer(geo, per, a, b, `
    float keep = smoothstep(0.0, 0.10, dens * M.r - (float(kk) + 0.5) / uMax) * (1.0 - smoothstep(uFar * 0.72, uFar, dist + h2.y * uFar * 0.2)), v = aInfo.x, thin = 1.0 - dens;
    float a = h2.y * 6.283, ca = cos(a), sa = sin(a), tall = uTall * mix(0.62, 1.22, h2.z) * mix(0.72, 1.18, patchy) * mix(0.55, 1.0, M.r) * keep, wide = mix(1.0, 3.4, thin) * keep;
    vec3 q = position * tall; q.xz *= 1.0 + thin * 1.3; q.y *= low; q.xz += aSide * uTall * wide; q.xz = mat2(ca, sa, -sa, ca) * q.xz; q.xz += (sway * uWind * 0.11 + push * 0.9) * v * v * tall;
    vec3 grassAt = vec3(P.x + q.x, gy + q.y - 0.03, P.y + q.z), objectNormal = vec3(ca * normal.x - sa * normal.z, normal.y, sa * normal.x + ca * normal.z);
    float hue = fract(aInfo.y * 7.13 + h1.z), warm = smoothstep(0.45, 0.85, patchy) * 0.75 + 0.18 * hue; vec3 tip = mix(uTip, uWarm, warm);
    vTint = mix(uRoot, uMid, smoothstep(0.02, 0.66, v + thin * 0.35)); vTint = mix(vTint, tip, smoothstep(0.46, 1.0, v + thin * 0.15) * 0.90) * (0.74 + 0.46 * hue) * (aInfo.z < 0.0 ? 0.70 : aInfo.z > 0.0 ? 1.08 : 0.90) * M.g;`, 'BLADE'));
  if (flowers > 0) layer(flowerGeometry(), Math.max(1, Math.round(5 * flowers)), 0, 75, `
    float keep = step(h2.z, smoothstep(0.40, 0.80, vn(P * 0.11 + 31.7)) * 0.85 + 0.04) * step(0.75, M.r) * step(h1.y, 1.0 - 0.75 * smoothstep(16.0, 44.0, dist)) * (1.0 - smoothstep(48.0, 72.0, dist)), a = h1.z * 6.283, ca = cos(a), sa = sin(a), s = uTall * mix(0.85, 1.25, h2.x) * keep, tilt = (h2.y - 0.5) * 0.9;
    vec3 q = position; if (aInfo.x < 0.5) q.y *= 1.0; else { q = vec3(q.x, q.y * cos(tilt) - q.z * sin(tilt), q.y * sin(tilt) + q.z * cos(tilt)); } q *= s; q.xz = mat2(ca, sa, -sa, ca) * q.xz; q.y = (q.y + s * 0.74) * low; q.xz += sway * uWind * 0.09 * s * step(-0.4, position.y);
    vec3 grassAt = vec3(P.x + q.x, gy + q.y, P.y + q.z), objectNormal = normalize(vec3(ca * normal.x - sa * normal.z, normal.y, sa * normal.x + ca * normal.z));
    vTint = aInfo.x < 0.5 ? mix(uRoot, uMid, aInfo.y) : aInfo.x < 1.5 ? uTip * mix(0.62, 1.0, smoothstep(0.0, 0.6, aInfo.y)) : vec3(1.0, 0.62, 0.05) * mix(1.0, 0.6, aInfo.y); vTint *= M.g;`, 'FLOWER');
  return { group, mask: maskT, region: [x0, z0, size], press(list = []) { press.forEach((p, i) => { const q = list[i]; q ? p.set(q[0], q[1], q[2] ?? 0.9) : p.set(0, 0, 0); }); },
    // darken the ground next to walls and trunks too, so everything sits firmly on it
    shade(ground) { const m = ground.material; m.onBeforeCompile = (sh) => { sh.uniforms.uMask = { value: maskT }; sh.uniforms.uRegion = { value: V(x0, z0, size) }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGr;').replace('#include <project_vertex>', '#include <project_vertex>\nvGr = (modelMatrix * vec4(transformed, 1.0)).xz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGr; uniform sampler2D uMask; uniform vec3 uRegion;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 q = (vGr - uRegion.xy) / uRegion.z; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) diffuseColor.rgb *= textureLod(uMask, q, 0.0).g; }'); }; m.customProgramCacheKey = () => 'grassground'; m.needsUpdate = true; } };
}

// ---------- the ground under it ----------
const texs = {};
function grassTexture(mode) {   // short painted blades seen from above; used under the real blades and for the far fields
  if (texs[mode]) return texs[mode]; const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = rng(41);
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, R = 60 + r() * 130; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -R || x + ox > S + R || y + oy < -R || y + oy > S + R) continue; const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R), k = i % 2 ? '255,255,255' : '0,0,0'; q.addColorStop(0, `rgba(${k},0.10)`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, R * 2, R * 2); } }
  for (let i = 0; i < 7000; i++) { const x = r() * S, y = r() * S, a = -PI / 2 + (r() - 0.5) * 1.5, l = 16 + r() * 34, w = 1.6 + r() * 2.6, v = Math.floor(i < 2600 ? 112 + r() * 36 : 146 + r() * 84), b = (r() - 0.5) * 12, dx = Math.cos(a), dy = Math.sin(a); g.fillStyle = `rgb(${v},${v},${v})`;
    for (const ox of x < 40 ? [0, S] : x > S - 40 ? [0, -S] : [0]) for (const oy of y < 40 ? [0, S] : y > S - 40 ? [0, -S] : [0]) { const X = x + ox, Y = y + oy, tx = X + dx * l + b, ty = Y + dy * l; g.beginPath(); g.moveTo(X - dy * w, Y + dx * w); g.quadraticCurveTo(X + dx * l * 0.55 - dy * w, Y + dy * l * 0.55 + dx * w, tx, ty); g.quadraticCurveTo(X + dx * l * 0.55 + dy * w, Y + dy * l * 0.55 - dx * w, X + dy * w, Y - dx * w); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return (texs[mode] = t);
}
// Grass ground with gentle hills that rise only beyond `flatRadius` (so the town stays level). ground.userData.heightAt(x, z) gives the hill height.
export function toonGround(scene, { mode = 'night', size = 760, seg = 140, flatRadius = 150, hill = 30, seed = 2, tile = 12 } = {}) {
  const G = GRASS[mode] || GRASS.night, noise = createNoise2D(seed), geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-PI / 2);
  const pos = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(pos.count * 3), a = C(G.ground).multiplyScalar(1.22), b = C(G.mid).lerp(C(G.tip), 0.42).multiplyScalar(1.22), d = C(G.warm), c = C();
  const heightAt = (x, z) => { const k = clamp01((Math.hypot(x, z) - flatRadius) / 120); return k ? k * k * hill * (0.6 + fbm(noise, x * 0.008, z * 0.008, 4)) : 0; };
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), n = 0.5 + 0.5 * fbm(noise, x * 0.03 + 9, z * 0.03, 3); pos.setY(i, heightAt(x, z)); uv.setXY(i, x / tile, z / tile); c.copy(a).lerp(b, smooth(0.25, 0.75, n)).lerp(d, 0.22 * smooth(0.55, 0.9, 0.5 + 0.5 * noise(x * 0.012 + 40, z * 0.012))); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: grassTexture(mode), roughness: 0.95 })); m.receiveShadow = true; m.userData.heightAt = heightAt; scene.add(m);
  return m;
}

// ---------- building blocks: flat facets with a painted colour per corner ----------
class Facets {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, ka, kb = ka, kc = ka) { this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); for (const k of [ka, kb, kc]) this.c.push(k.r, k.g, k.b); return this; }
  quad(a, b, c, d, ka, kb = ka, kc = ka, kd = ka) { return this.tri(a, b, c, ka, kb, kc).tri(a, c, d, ka, kc, kd); }
  add(geo, colorAt) { const g = geo.index ? geo.toNonIndexed() : geo, q = g.attributes.position; const v = [V(), V(), V()], n = V(), e = V(); for (let i = 0; i < q.count; i += 3) { v.forEach((o, j) => o.fromBufferAttribute(q, i + j)); n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])).normalize(); this.tri(v[0], v[1], v[2], ...v.map((o) => colorAt(o, n).clone())); } return this; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
}
const grey = (k) => new THREE.Color(k, k, k), leafy = (k, w = 0) => new THREE.Color(k * (1 + 0.32 * w), k * (1 + 0.06 * w), k * (1 - 0.30 * w));   // painted light; w > 0 = warmer (sunny tips)

// ---------- trees & bushes ----------
function pineGeometry(seed, tiers, n) {   // skirts of drooping branches: light tips, dark underneath
  const F = new Facets(), r = rng(seed), H = 8.2, y0 = 1.25;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, R = 2.55 * Math.pow(1 - k * 0.93, 0.92), y = y0 + (H - y0) * (1 - Math.pow(1 - k, 1.12)) * 0.93, h = (H - y0) / tiers * (i === tiers - 1 ? 1.45 : 1.75), off = r() * 6, tip = [], mid = [], top = V((r() - 0.5) * 0.08, y + h, (r() - 0.5) * 0.08), m = Math.max(6, Math.round(n * (1 - k * 0.42)));
    for (let j = 0; j < m * 2; j++) { const a = off + j / (m * 2) * PI * 2, out = j % 2 === 0, q = R * (out ? 0.94 + r() * 0.16 : 0.70 + r() * 0.05); tip.push(V(Math.cos(a) * q, y - (out ? 0.16 + r() * 0.20 : -0.18), Math.sin(a) * q)); mid.push(V(Math.cos(a) * R * 0.46, y + h * 0.40 + (out ? 0.06 : -0.02), Math.sin(a) * R * 0.46)); }
    const dark = V(0, y + h * 0.16, 0);
    for (let j = 0; j < m * 2; j++) { const q = (j + 1) % (m * 2), o = j % 2 === 0, v = 0.92 + r() * 0.16; F.tri(top, mid[q], mid[j], grey(0.72 * v), leafy(0.86 * v), leafy(0.86 * v)); F.quad(mid[j], mid[q], tip[q], tip[j], leafy(0.80 * v), leafy(0.80 * v), leafy((o ? 0.78 : 1.36) * v, o ? 0 : 0.5), leafy((o ? 1.36 : 0.78) * v, o ? 0.5 : 0)); F.tri(tip[j], tip[q], dark, leafy(0.52), leafy(0.52), grey(0.24)); }
  }
  return F.build();
}
function trunkGeometry(seed, { h = 2.2, r0 = 0.42, r1 = 0.26, bend = 0.12, forks = 0 } = {}) {
  const F = new Facets(), r = rng(seed), n = 8, rows = [[0, 1.75], [0.12, 1.18], [0.4, 0.96], [0.75, 0.88], [1, 1]], at = (j, i) => { const [t, k] = rows[j], a = i / n * PI * 2, q = mix(r0, r1, t) * k * (j === 0 ? (i % 2 ? 1.18 : 0.82) : 1 + 0.10 * Math.sin(i * 2.4 + j)); return V(Math.cos(a) * q + bend * Math.sin(t * 2.2), t * h - (j === 0 ? 0.1 : 0), Math.sin(a) * q); };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i % 2 ? 0.78 : 1.12) * mix(0.72, 1, smooth(0, 0.3, rows[j][0])) * (0.94 + r() * 0.12); F.quad(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i + 1), grey(k)); }
  for (let f = 0; f < forks; f++) { const a = f / forks * PI * 2 + r(), y = h * (0.62 + r() * 0.2), g = new THREE.CylinderGeometry(0.08, 0.15, 1.5, 5); g.translate(0, 0.7, 0); g.rotateZ(-0.85); g.rotateY(a); g.translate(Math.cos(a) * 0.12, y, -Math.sin(a) * 0.12); F.add(g, () => grey(0.85)); }
  return F.build();
}
function crownGeometry(seed, blobs, { leaves = 260, size = 0.34, detail = 2, flowers = 0 } = {}) {   // leafy clumps: dark inside and below, light on top, crisp single leaves around the edge
  const F = new Facets(), r = rng(seed), lo = Math.min(...blobs.map((b) => b[1] - b[3])), hi = Math.max(...blobs.map((b) => b[1] + b[3])), lit = (p) => mix(0.44, 1.06, smooth(lo, hi, p.y));
  const inside = (p, me, k = 0.94) => blobs.some((b, i) => i !== me && Math.hypot(p.x - b[0], p.y - b[1], p.z - b[2]) < b[3] * k);
  blobs.forEach(([x, y, z, s], bi) => { const g = new THREE.IcosahedronGeometry(1, detail), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), k = s * (0.93 + 0.07 * Math.sin(X * 7.1 + bi * 2) * Math.sin(Y * 6.3 + 1) + 0.05 * Math.sin(Z * 9.7 + X * 4)); q.setXYZ(i, x + X * k, y + Y * k * 0.94, z + Z * k); }
    const v = []; for (let i = 0; i < q.count; i += 3) { const a = V().fromBufferAttribute(q, i), b = V().fromBufferAttribute(q, i + 1), c = V().fromBufferAttribute(q, i + 2), m = a.clone().add(b).add(c).divideScalar(3); if (!inside(m, bi, 0.86)) v.push([a, b, c, m]); } for (const [a, b, c, m] of v) { const w = 0.86 + r() * 0.22, up = (m.y - y) / s; F.tri(a, b, c, ...[a, b, c].map((p) => leafy(lit(p) * w * mix(0.74, 1.05, smooth(-0.8, 0.6, up))))); } });
  for (let i = 0, t = 0; i < leaves && t < leaves * 6; t++) {
    const bi = Math.floor(r() * blobs.length), [x, y, z, s] = blobs[bi], a = r() * PI * 2, u = r() * 2 - 1, d = V(Math.cos(a) * Math.sqrt(1 - u * u), u * 0.94, Math.sin(a) * Math.sqrt(1 - u * u)), p = d.clone().multiplyScalar(s * (0.96 + r() * 0.08)).add(V(x, y, z)); if (inside(p, bi) || (u < -0.55 && r() < 0.7)) continue; i++;
    const n = d.clone().add(V(r() - 0.5, r() * 0.7, r() - 0.5)).normalize(), out = V(0, -0.35, 0).addScaledVector(d, 0.7).add(V(r() - 0.5, 0, r() - 0.5)).normalize(), side = out.clone().cross(n).normalize(), l = size * (0.75 + r() * 0.6), w = l * 0.36, k = lit(p) * (0.88 + r() * 0.42), warm = r() < 0.3 ? 0.5 : 0.12;
    const A = p.clone().addScaledVector(d, 0.02), T = A.clone().addScaledVector(out, l).addScaledVector(n, l * 0.10), Mi = A.clone().addScaledVector(out, l * 0.45).addScaledVector(n, l * 0.02), L = Mi.clone().addScaledVector(side, w).addScaledVector(n, l * 0.16), R = Mi.clone().addScaledVector(side, -w).addScaledVector(n, l * 0.16), c0 = leafy(k * 0.72), c1 = leafy(k * 1.16, warm), c2 = leafy(k * 0.95, warm * 0.6); F.tri(A, L, T, c0, c1, c1); F.tri(A, T, R, c0, c2, c2); F.tri(A, T, L, c0, c1, c1); F.tri(A, R, T, c0, c2, c2);
  }
  return F.build();
}
const GEO = {}; const once = (k, f) => GEO[k] || (GEO[k] = f());
const TREE = {
  cone: (d) => pineGeometry(5, d ? 5 : 4, d ? 12 : 8), pine: (d) => pineGeometry(3, d ? 7 : 5, d ? 13 : 8),
  round: (d) => crownGeometry(7, [[0, 3.7, 0, 1.75], [1.25, 3.25, 0.35, 1.25], [-1.2, 3.2, -0.25, 1.3], [0.25, 4.75, -0.2, 1.25], [-0.35, 3.3, 1.1, 1.2], [0.3, 3.2, -1.2, 1.2]], { leaves: d ? 430 : 200, detail: d ? 2 : 1, size: d ? 0.40 : 0.52 }),
};
// Instanced trees. kind: 'cone' (short pine), 'pine' (tall), 'round' (leafy crown) or 'autumn' (the same crown in red and orange).
// More than 90 trees = a forest: the same shapes with fewer facets.
export function toonTrees(scene, { positions, kind = 'cone', mode = 'night', scale = [0.8, 1.5], seed = 8, heightAt = () => 0, colors } = {}) {
  const r = rng(seed), n = positions.length; if (!n) return null; const near = n <= 90, crown = kind === 'autumn' ? 'round' : TREE[kind] ? kind : 'round', leaf = crown === 'round';
  const pal = (colors ?? (kind === 'autumn' ? [0xe0481c, 0xf6a628] : mode === 'night' ? [0x1c5a3a, 0x36804c] : mode === 'dusk' ? [0x2c6a40, 0x6a9a48] : leaf ? [0x3f9e34, 0x86cc48] : [0x1f6e3c, 0x479c46])).map(C);
  const fM = new THREE.InstancedMesh(once(crown + near, () => TREE[crown](near)), new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true, vertexColors: true }), n), tM = new THREE.InstancedMesh(once('trunk' + leaf, () => trunkGeometry(4, leaf ? { h: 2.7, r0: 0.46, r1: 0.30, bend: 0.14, forks: 3 } : { h: 2.4 })), new THREE.MeshStandardMaterial({ color: 0x74492c, roughness: 0.9, flatShading: true, vertexColors: true }), n);
  const m4 = new THREE.Matrix4(), c = C(), q = new THREE.Quaternion(), Y = V(0, 1, 0);
  positions.forEach(([x, z], i) => { const s = mix(scale[0], scale[1], r()); m4.compose(V(x, heightAt(x, z), z), q.setFromAxisAngle(Y, r() * 6.28), V(s, s * (0.9 + r() * 0.25), s)); fM.setMatrixAt(i, m4); tM.setMatrixAt(i, m4); fM.setColorAt(i, c.copy(pal[0]).lerp(pal[1], r())); });
  for (const m of [fM, tM]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
  return { foliage: fM, trunks: tM };
}
// Small leafy bushes (instanced) to fill gaps along roads and walls.
export function bushes(scene, { positions, mode = 'night', seed = 4, scale = [0.6, 1.3], colors, heightAt = () => 0 } = {}) {
  const r = rng(seed), n = positions.length; if (!n) return null; const near = n <= 90, pal = (colors ?? (mode === 'night' ? [0x1c5034, 0x2f7446] : mode === 'dusk' ? [0x3a6a34, 0x7c9a40] : [0x3c9a34, 0x82c848])).map(C);
  const geo = once('bush' + near, () => crownGeometry(9, [[0, 0.62, 0, 0.82], [0.78, 0.42, 0.22, 0.58], [-0.74, 0.44, -0.12, 0.62], [0.1, 0.40, 0.72, 0.56], [-0.1, 0.40, -0.72, 0.56]], { leaves: near ? 190 : 90, detail: near ? 2 : 1, size: near ? 0.26 : 0.34 }));
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true, vertexColors: true }), n), m4 = new THREE.Matrix4(), c = C(), q = new THREE.Quaternion(), Y = V(0, 1, 0);
  positions.forEach(([x, z], i) => { const s = mix(scale[0], scale[1], r()); m4.compose(V(x, heightAt(x, z), z), q.setFromAxisAngle(Y, r() * 6.28), V(s, s, s)); m.setMatrixAt(i, m4); m.setColorAt(i, c.copy(pal[0]).lerp(pal[1], r())); });
  m.castShadow = m.receiveShadow = true; scene.add(m);
  return m;
}

// ---------- rocks ----------
function rockGeometry(seed, moss) {   // a boulder cut by flat planes: sharp chiselled faces, light on top, dark at the foot. Colours: stone (light) .. shade (dark), moss on top
  const r = rng(seed), g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, cut = Array.from({ length: 15 }, (_, i) => { const a = i * 2.4 + r(), u = i === 0 ? 0.96 : mix(-0.5, 0.9, r()); return [V(Math.cos(a) * Math.sqrt(1 - u * u), u, Math.sin(a) * Math.sqrt(1 - u * u)), i === 0 ? 0.58 : 0.66 + r() * 0.20]; }), v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (let k = 0; k < 2; k++) for (const [n, d] of cut) { const s = v.dot(n) - d; if (s > 0) v.addScaledVector(n, -s); } p.setXYZ(i, v.x * 1.18, v.y * 0.92 + 0.22, v.z); }
  const F = new Facets(); F.add(g, (o, n) => { const up = smooth(0.25, 0.85, n.y), k = mix(0.40, 1, smooth(-0.35, 0.65, o.y)) * mix(0.78, 1.18, up) * (0.94 + 0.12 * Math.abs(Math.sin(n.x * 13 + n.z * 7 + seed))); const m = moss * up * smooth(0.1, 0.45, Math.sin(o.x * 3.1 + seed) * Math.sin(o.z * 3.7 + 1) + 0.35); return new THREE.Color(k * mix(1, 0.62, m), k * mix(1, 0.98, m), k * mix(1.02, 0.34, m)); });
  return F.build();
}
// Boulders and pebbles (instanced, three shapes). positions: [[x, z, scale?], ...]; returns discs for grassField.
export function rocks(scene, { positions, mode = 'day', seed = 6, scale = [0.5, 1.6], color, moss = 0.8, heightAt = () => 0 } = {}) {
  const r = rng(seed), K = ROCK[mode] || ROCK.day, a = C(color ?? K.stone), b = a.clone().lerp(C(K.shade), 0.45), list = [[], [], []], discs = [], g = new THREE.Group(); scene.add(g);
  positions.forEach(([x, z, s0], i) => { const s = s0 ?? mix(scale[0], scale[1], r() * r()); list[i % 3].push([x, z, s, r() * 6.28, 0.85 + r() * 0.35, 0.8 + r() * 0.5, r()]); discs.push([x, z, s * 0.95, s * 2.0]); });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V(0, 1, 0), c = C();
  list.forEach((L, i) => { if (!L.length) return; const m = new THREE.InstancedMesh(once(`rock${i}${moss}`, () => rockGeometry(3 + i * 5, moss)), new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true, vertexColors: true }), L.length); L.forEach(([x, z, s, y, w, h, k], j) => { m4.compose(V(x, heightAt(x, z) - s * 0.06, z), q.setFromAxisAngle(Y, y), V(s * w, s * h, s)); m.setMatrixAt(j, m4); m.setColorAt(j, c.copy(a).lerp(b, k)); }); m.castShadow = m.receiveShadow = true; g.add(m); });
  g.userData.discs = discs; return g;
}

// ---------- mountains ----------
// Tall ridged peaks with crisp facets: light caps, blue shade, haze at the foot, in three layers (hills, main range, far range).
function peak(F, r, x, z, R, H, col, { cap = 0.6, foot = -8, n = 28, sharp = 1.25 } = {}) {
  const rows = [0, 0.05, 0.11, 0.18, 0.26, 0.35, 0.45, 0.56, 0.68, 0.83, 1], last = rows.length - 1, K = 5 + Math.floor(r() * 3), off = r() * 6.28, ridge = Array.from({ length: K }, (_, i) => [off + (i + (r() - 0.5) * 0.55) / K * PI * 2, 0.7 + r() * 0.5]), P = [], o2 = r() * 6.28, twist = (r() - 0.5) * 0.5;
  const crest = (a) => Math.max(...ridge.map(([b, k]) => { const d = Math.abs(((a - b + PI * 3) % (PI * 2)) - PI); return Math.pow(1 - clamp01(d / (PI / K * 1.1)), 1.2) * k; })), sx = (r() - 0.5) * R * 0.18, sz = (r() - 0.5) * R * 0.18;
  rows.forEach((t, j) => { const row = []; for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) / n * PI * 2, q = crest(a + twist * t), q2 = Math.abs(Math.sin(a * (K + 1.5) + o2 + t * 5)), w = Math.sin(PI * Math.min(1, t * 1.25)), rr = R * t * (0.66 + 0.44 * q + 0.10 * q2 * t) * (1 + (r() - 0.5) * 0.16), y = H * Math.pow(1 - t, sharp) * (1 - (0.36 * (1 - q) + 0.10 * (1 - q2)) * w) + (j && j < last ? (r() - 0.5) * H * 0.05 : 0); row.push(V(x + sx * (1 - t) + Math.cos(a) * rr, j === last ? foot : Math.max(foot, foot + y), z + sz * (1 - t) + Math.sin(a) * rr)); } P.push(row); });
  const L = V(-0.62, 0.40, 0.68).normalize(), nrm = V(), e = V(), c = C();
  const face = (a, b, d) => { nrm.subVectors(b, a).cross(e.subVectors(d, a)).normalize(); const y = ((a.y + b.y + d.y) / 3 - foot) / H, lit = nrm.dot(L), z1 = cap + 0.09 * Math.sin((a.x + d.x) / R * 7 + (a.z + b.z) / R * 5) - 0.12 * smooth(0.5, 0.95, nrm.y); c.copy(col.dark).lerp(col.rock, smooth(-0.30, 0.55, lit)); if (y > z1) c.lerp(col.cap, lit > 0 ? 0.96 : 0.42); else c.lerp(col.cap, 0.10 * smooth(0.3, 0.8, lit)); c.lerp(col.haze, 0.66 * (1 - smooth(0.02, 0.36, y))); c.multiplyScalar(0.92 + r() * 0.16); F.tri(a, b, d, c.clone()); };
  for (let i = 0; i < n; i++) face(P[0][0], P[1][(i + 1) % n], P[1][i]);
  for (let j = 1; j < last; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; if (j % 2) { face(P[j][i], P[j][q], P[j + 1][q]); face(P[j][i], P[j + 1][q], P[j + 1][i]); } else { face(P[j][i], P[j][q], P[j + 1][i]); face(P[j][q], P[j + 1][q], P[j + 1][i]); } }
}
export function mountains(scene, { mode = 'night', radius = 360, count = 18, height = [38, 85], seed = 6, layers = true } = {}) {
  const K = PEAK[mode] || PEAK.night, col = Object.fromEntries(Object.entries(K).map(([k, v]) => [k, C(v)])), r = rng(seed), F = new Facets(), fogC = C(K.air ?? PALETTE[mode]?.fog ?? 0xffffff);
  const far = { rock: col.rock.clone().lerp(fogC, 0.52), dark: col.dark.clone().lerp(fogC, 0.50), cap: col.cap.clone().lerp(fogC, 0.25), haze: col.haze.clone().lerp(fogC, 0.6) }, hill = { rock: col.hill.clone().lerp(col.haze, 0.12), dark: col.hill.clone().lerp(col.dark, 0.5), cap: col.hill, haze: col.hill.clone().lerp(col.haze, 0.35) };
  for (let i = 0; i < count; i++) {
    const a = (i / count) * PI * 2 + r() * 0.3, d = radius + r() * 40, H = mix(height[0], height[1], r()), R = H * (0.72 + r() * 0.34); peak(F, r, Math.cos(a) * d, Math.sin(a) * d, R, H + 8, col, { cap: 0.72 + r() * 0.12 });
    for (let k = 0; k < 2; k++) { const b = a + (k ? 1 : -1) * (0.55 + r() * 0.4) * R / d, h = H * (0.42 + r() * 0.30); peak(F, r, Math.cos(b) * (d - R * 0.25), Math.sin(b) * (d - R * 0.25), h * (0.85 + r() * 0.3), h + 8, col, { cap: 0.82, n: 20 }); }
    if (layers) { const b = a + 0.17 + r() * 0.1, h = H * (0.95 + r() * 0.45); peak(F, r, Math.cos(b) * (d + 105), Math.sin(b) * (d + 105), h * 0.85, h + 10, far, { cap: 0.60, n: 18 }); const e = a + 0.1 + r() * 0.2, w = H * (0.20 + r() * 0.14); peak(F, r, Math.cos(e) * (d - R * 0.95), Math.sin(e) * (d - R * 0.95), w * 2.6, w + 8, hill, { cap: 2, n: 16, sharp: 1.05 }); }
  }
  const g = new THREE.Group(), m = new THREE.Mesh(F.build(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); g.add(m); scene.add(g);
  return g;
}
