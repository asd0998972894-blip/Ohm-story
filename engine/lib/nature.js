// Nature kit: realistic (smooth, textured) 3D surroundings for OHM STORY.
// The characters stay blocky avatars; the world around them is smooth 3D with real-looking surfaces:
// procedural textures (grass, rock, stone blocks, plaster, wood, roof tiles, sand ...) applied with
// triplanar mapping (works on any shape without UVs) plus fine bump detail, noise-sculpted rocks,
// mountains and trees, grass tufts, soft sprite flames and dust.
// Everything is deterministic (seeded) so renders are repeatable.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- deterministic helpers ----------
export function rand(seed = 1) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
function hash3(i, j, k, s) {
  let h = Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791) ^ Math.imul(s + 17, 2654435761 | 0);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const sm = (t) => t * t * (3 - 2 * t);
export function noise3(x, y, z, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, seed);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), xf), L(c(0, 1, 0), c(1, 1, 0), xf), yf),
    L(L(c(0, 0, 1), c(1, 0, 1), xf), L(c(0, 1, 1), c(1, 1, 1), xf), yf), zf) * 2 - 1;
}
export function fbm3(x, y, z, seed = 0, oct = 4) {
  let a = 0.5, f = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += noise3(x * f, y * f, z * f, seed + i * 31) * a; n += a; a *= 0.5; f *= 2.03; }
  return s / n;
}

// ---------- procedural textures (tileable, 512px, mostly neutral so the material colour sets the hue) ----------
const SZ = 512;
function periodicFbm(r, periods = [4, 8, 16, 32, 64], gains = [1, 0.5, 0.3, 0.18, 0.1], stretch = [1, 1]) {
  const out = new Float32Array(SZ * SZ);
  periods.forEach((P, o) => {
    const px = Math.max(1, Math.round(P * stretch[0])), py = Math.max(1, Math.round(P * stretch[1]));
    const g = new Float32Array(px * py); for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < SZ; y++) {
      const fy = (y / SZ) * py, y0 = Math.floor(fy), ty = sm(fy - y0), y1 = (y0 + 1) % py;
      for (let x = 0; x < SZ; x++) {
        const fx = (x / SZ) * px, x0 = Math.floor(fx), tx = sm(fx - x0), x1 = (x0 + 1) % px;
        const a = g[y0 * px + x0] + (g[y0 * px + x1] - g[y0 * px + x0]) * tx;
        const b = g[y1 * px + x0] + (g[y1 * px + x1] - g[y1 * px + x0]) * tx;
        out[y * SZ + x] += (a + (b - a) * ty) * gains[o];
      }
    }
  });
  let mn = 1e9, mx = -1e9; for (const v of out) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - mn) / (mx - mn);
  return out;
}
function canvasFrom(field, lo, hi, tint = [1, 1, 1]) {
  const cv = document.createElement('canvas'); cv.width = cv.height = SZ;
  const c = cv.getContext('2d'), img = c.createImageData(SZ, SZ);
  for (let i = 0; i < SZ * SZ; i++) {
    const v = lo + (hi - lo) * field[i];
    img.data[i * 4] = Math.min(255, v * tint[0] * 255); img.data[i * 4 + 1] = Math.min(255, v * tint[1] * 255);
    img.data[i * 4 + 2] = Math.min(255, v * tint[2] * 255); img.data[i * 4 + 3] = 255;
  }
  c.putImageData(img, 0, 0); return { cv, c };
}
// draw something so that it wraps around the tile edges
function wrapDraw(fn, x, y, m = 80) {
  for (const dx of [0, -SZ, SZ]) for (const dy of [0, -SZ, SZ]) {
    if (x + dx < -m || x + dx > SZ + m || y + dy < -m || y + dy > SZ + m) continue; fn(x + dx, y + dy);
  }
}
const g8 = (v, a = 1) => `rgba(${Math.round(v[0] * 255)},${Math.round(v[1] * 255)},${Math.round(v[2] * 255)},${a})`;

const PAINT = {
  grass(r) {
    const { cv, c } = canvasFrom(periodicFbm(r), 0.55, 0.95, [0.98, 1.02, 0.94]);
    for (let i = 0; i < 9000; i++) {
      const x = r() * SZ, y = r() * SZ, l = 4 + r() * 10, a = r() * Math.PI * 2, v = 0.55 + r() * 0.5;
      c.strokeStyle = g8([v * (0.95 + r() * 0.1), v, v * (0.8 + r() * 0.15)], 0.55); c.lineWidth = 1 + r() * 1.4;
      wrapDraw((X, Y) => { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); }, x, y, 20);
    }
    return cv;
  },
  dirt(r) {
    const { cv, c } = canvasFrom(periodicFbm(r, [4, 8, 16, 32, 64, 128], [1, 0.6, 0.35, 0.25, 0.18, 0.12]), 0.6, 0.95);
    for (let i = 0; i < 1400; i++) {
      const x = r() * SZ, y = r() * SZ, s = 1 + r() * 4, v = r() < 0.5 ? 0.45 + r() * 0.2 : 0.9 + r() * 0.1;
      c.fillStyle = g8([v, v, v], 0.7);
      wrapDraw((X, Y) => { c.beginPath(); c.ellipse(X, Y, s, s * (0.6 + r() * 0.4), r() * 3, 0, 6.3); c.fill(); }, x, y, 10);
    }
    return cv;
  },
  sand(r) {
    const { cv, c } = canvasFrom(periodicFbm(r, [4, 16, 64, 128, 256], [1, 0.4, 0.3, 0.3, 0.3]), 0.78, 0.98);
    for (let i = 0; i < 3000; i++) { const v = 0.7 + r() * 0.3; c.fillStyle = g8([v, v, v], 0.6); c.fillRect(r() * SZ, r() * SZ, 1.5, 1.5); }
    return cv;
  },
  rock(r) {
    const f = periodicFbm(r, [3, 6, 12, 24, 48, 96, 192], [1, 0.7, 0.45, 0.3, 0.2, 0.14, 0.1]);
    const { cv, c } = canvasFrom(f, 0.5, 0.98);
    for (let i = 0; i < 26; i++) {           // cracks
      let x = r() * SZ, y = r() * SZ, a = r() * 6.28; c.strokeStyle = g8([0.28, 0.28, 0.28], 0.55); c.lineWidth = 0.8 + r() * 1.6;
      const pts = []; for (let k = 0; k < 10; k++) { pts.push([x, y]); a += (r() - 0.5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; }
      wrapDraw((X, Y) => { c.beginPath(); pts.forEach(([px, py], k) => (k ? c.lineTo(px - pts[0][0] + X, py - pts[0][1] + Y) : c.moveTo(X, Y))); c.stroke(); }, pts[0][0], pts[0][1], 120);
    }
    return cv;
  },
  brick(r) { // irregular cut-stone blocks with mortar
    const { cv, c } = canvasFrom(periodicFbm(r, [8, 32, 64, 128], [1, 0.5, 0.3, 0.2]), 0.42, 0.5);
    const rows = 8, rh = SZ / rows, f = periodicFbm(r, [16, 64, 128], [1, 0.5, 0.4]);
    for (let j = 0; j < rows; j++) {
      let x = (j % 2) * 40 + r() * 20; const x0 = x;
      while (x < x0 + SZ - 30) {
        let w = 70 + r() * 60; if (x + w > x0 + SZ - 30) w = x0 + SZ - x;
        const v = 0.72 + r() * 0.26, warm = 0.97 + r() * 0.06;
        const draw = (X) => {
          c.fillStyle = g8([v * warm, v, v / warm]); c.beginPath();
          c.roundRect(X + 3, j * rh + 3, w - 6, rh - 6, 6); c.fill();
        };
        draw(x); draw(x - SZ); x += w;
      }
    }
    const img = c.getImageData(0, 0, SZ, SZ); // grain inside the stones
    for (let i = 0; i < SZ * SZ; i++) { const k = 0.82 + f[i] * 0.3; for (let ch = 0; ch < 3; ch++) img.data[i * 4 + ch] = Math.min(255, img.data[i * 4 + ch] * k); }
    c.putImageData(img, 0, 0); return cv;
  },
  tiles(r) { // big floor flagstones
    const { cv, c } = canvasFrom(periodicFbm(r), 0.45, 0.5);
    const n = 4, s = SZ / n, f = periodicFbm(r, [8, 32, 128], [1, 0.4, 0.3]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 0.75 + r() * 0.22; c.fillStyle = g8([v, v, v * 0.98]); c.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); }
    const img = c.getImageData(0, 0, SZ, SZ);
    for (let i = 0; i < SZ * SZ; i++) { const k = 0.8 + f[i] * 0.32; for (let ch = 0; ch < 3; ch++) img.data[i * 4 + ch] = Math.min(255, img.data[i * 4 + ch] * k); }
    c.putImageData(img, 0, 0); return cv;
  },
  plaster(r) {
    const { cv, c } = canvasFrom(periodicFbm(r, [4, 8, 16, 64, 128], [1, 0.6, 0.3, 0.2, 0.15]), 0.8, 0.98);
    for (let i = 0; i < 40; i++) { const v = 0.7 + r() * 0.15; c.fillStyle = g8([v, v * 0.98, v * 0.95], 0.12); const x = r() * SZ, y = r() * SZ, s = 10 + r() * 40; wrapDraw((X, Y) => { c.beginPath(); c.ellipse(X, Y, s, s * 0.6, r() * 3, 0, 6.3); c.fill(); }, x, y, 60); }
    return cv;
  },
  wood(r) { // vertical grain + plank seams
    const f = periodicFbm(r, [4, 8, 16, 32], [1, 0.5, 0.3, 0.2], [0.25, 4]);
    const cv = document.createElement('canvas'); cv.width = cv.height = SZ; const c = cv.getContext('2d'), img = c.createImageData(SZ, SZ);
    for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) {
      const i = y * SZ + x, ring = 0.5 + 0.5 * Math.sin(x * 0.18 + f[i] * 14);
      let v = 0.62 + ring * 0.22 + f[i] * 0.14; if (x % 128 < 3) v *= 0.55;
      img.data[i * 4] = v * 255; img.data[i * 4 + 1] = v * 0.97 * 255; img.data[i * 4 + 2] = v * 0.92 * 255; img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0); return cv;
  },
  bark(r) {
    const f = periodicFbm(r, [4, 8, 16, 32, 64], [1, 0.6, 0.4, 0.3, 0.2], [0.5, 3]);
    const { cv, c } = canvasFrom(f, 0.45, 0.95);
    for (let i = 0; i < 120; i++) { const x = r() * SZ, y = r() * SZ, l = 20 + r() * 60; c.strokeStyle = g8([0.25, 0.25, 0.25], 0.5); c.lineWidth = 1 + r() * 2; wrapDraw((X, Y) => { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (r() - 0.5) * 6, Y + l); c.stroke(); }, x, y, 80); }
    return cv;
  },
  leaves(r) {
    const { cv, c } = canvasFrom(periodicFbm(r, [8, 16, 32, 64, 128], [0.6, 0.6, 0.5, 0.4, 0.3]), 0.45, 0.85);
    for (let i = 0; i < 2600; i++) {
      const x = r() * SZ, y = r() * SZ, s = 3 + r() * 6, v = 0.55 + r() * 0.45, a = r() * 6.28;
      c.fillStyle = g8([v * (0.9 + r() * 0.2), v, v * 0.8], 0.85);
      wrapDraw((X, Y) => { c.beginPath(); c.ellipse(X, Y, s, s * 0.45, a, 0, 6.3); c.fill(); }, x, y, 12);
    }
    return cv;
  },
  roof(r) { // overlapping clay / slate tiles in rows
    const { cv, c } = canvasFrom(periodicFbm(r), 0.35, 0.45);
    const rows = 10, rh = SZ / rows, tw = SZ / 8;
    for (let j = 0; j < rows; j++) for (let i = -1; i <= 8; i++) {
      const x = i * tw + (j % 2) * tw / 2, v = 0.68 + r() * 0.3;
      const gr = c.createLinearGradient(0, j * rh, 0, j * rh + rh); gr.addColorStop(0, g8([v * 0.7, v * 0.7, v * 0.7])); gr.addColorStop(1, g8([v, v, v]));
      c.fillStyle = gr; c.beginPath(); c.roundRect(x + 2, j * rh, tw - 4, rh - 2, [0, 0, 14, 14]); c.fill();
    }
    return cv;
  },
  fabric(r) {
    const { cv, c } = canvasFrom(periodicFbm(r, [4, 16, 64], [1, 0.5, 0.3]), 0.72, 0.92);
    c.globalAlpha = 0.18; c.fillStyle = '#000';
    for (let i = 0; i < SZ; i += 4) { c.fillRect(i, 0, 1, SZ); c.fillRect(0, i + 2, SZ, 1); }
    c.globalAlpha = 1; return cv;
  },
  marble(r) {
    const f = periodicFbm(r, [2, 4, 8, 16, 32, 64], [1, 0.7, 0.5, 0.3, 0.2, 0.1]);
    const cv = document.createElement('canvas'); cv.width = cv.height = SZ; const c = cv.getContext('2d'), img = c.createImageData(SZ, SZ);
    for (let i = 0; i < SZ * SZ; i++) { const x = i % SZ; const vein = Math.abs(Math.sin((x / SZ) * 6.283 * 2 + f[i] * 10)); const v = 0.95 - Math.pow(1 - vein, 12) * 0.35 - f[i] * 0.08; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v * 255; img.data[i * 4 + 3] = 255; }
    c.putImageData(img, 0, 0); return cv;
  },
};
const texCache = {};
export function texture(kind) {
  if (texCache[kind]) return texCache[kind];
  const seed = [...kind].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 99991;
  const t = new THREE.CanvasTexture(PAINT[kind](rand(seed)));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (texCache[kind] = t);
}

// ---------- triplanar textured material ----------
// kind: texture name; scale: world units covered by one texture tile; bump: surface relief strength.
// local:true maps in object space (for things that move, so the texture does not slide over them).
const DEF = {
  grass: { scale: 3.2, bump: 1.6, rough: 0.95 }, dirt: { scale: 4, bump: 2, rough: 0.97 }, sand: { scale: 5, bump: 1, rough: 0.95 },
  rock: { scale: 5, bump: 3, rough: 0.9 }, brick: { scale: 2.6, bump: 3, rough: 0.9 }, tiles: { scale: 5, bump: 2, rough: 0.7 },
  plaster: { scale: 3, bump: 1.2, rough: 0.95 }, wood: { scale: 2, bump: 1.5, rough: 0.75 }, bark: { scale: 1.6, bump: 3, rough: 0.95 },
  leaves: { scale: 1.6, bump: 2.5, rough: 0.85 }, roof: { scale: 2, bump: 2.5, rough: 0.8 }, fabric: { scale: 1.2, bump: 0.8, rough: 1 },
  marble: { scale: 6, bump: 0.5, rough: 0.35 },
};
const matCache = {};
export function envMat(kind, color = 0xffffff, o = {}) {
  const d = DEF[kind] || DEF.rock;
  const { scale = d.scale, bump = d.bump, rough = d.rough, metal = 0, local = false, vertexColors = false, emissive = 0x000000, ei = 1, side = THREE.FrontSide } = o;
  const key = [kind, color, scale, bump, rough, metal, local, vertexColors, emissive, ei, side].join('|');
  if (matCache[key]) return matCache[key];
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(vertexColors ? 1 : 1.2), roughness: rough, metalness: metal, vertexColors, emissive, emissiveIntensity: ei, side });
  const uniforms = { triTex: { value: texture(kind) }, triScale: { value: 1 / scale }, triBump: { value: bump } };
  if (local) m.defines = { TRI_LOCAL: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTriPos; varying vec3 vTriNrm;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 tp4 = vec4(transformed, 1.0); vec3 tn = objectNormal;
        #ifdef USE_INSTANCING
          tp4 = instanceMatrix * tp4; tn = mat3(instanceMatrix) * tn;
        #endif
        #ifdef TRI_LOCAL
          vTriPos = tp4.xyz; vTriNrm = tn;
        #else
          vTriPos = (modelMatrix * tp4).xyz; vTriNrm = mat3(modelMatrix) * tn;
        #endif
        }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D triTex; uniform float triScale; uniform float triBump; varying vec3 vTriPos; varying vec3 vTriNrm;
        vec3 triPerturb(vec3 sp, vec3 sn, vec2 dh, float fd) {
          vec3 sx = normalize(dFdx(sp)), sy = normalize(dFdy(sp)), r1 = cross(sy, sn), r2 = cross(sn, sx);
          float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2);
          return normalize(abs(det) * sn - g); }`)
      .replace('#include <map_fragment>', `
        vec3 tbw = pow(abs(normalize(vTriNrm)), vec3(4.0)); tbw /= (tbw.x + tbw.y + tbw.z + 1e-5);
        vec3 tpp = vTriPos * triScale;
        vec4 tri = texture2D(triTex, tpp.zy) * tbw.x + texture2D(triTex, tpp.xz) * tbw.y + texture2D(triTex, tpp.xy) * tbw.z;
        diffuseColor.rgb *= tri.rgb;
        float triH = dot(tri.rgb, vec3(0.3333));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float fade = 1.0 - smoothstep(30.0, 120.0, length(vViewPosition));
          normal = triPerturb(-vViewPosition, normal, vec2(dFdx(triH), dFdy(triH)) * triBump * fade, faceDirection); }`);
  };
  m.customProgramCacheKey = () => 'tri' + (local ? 'L' : 'W');
  return (matCache[key] = m);
}
export function mesh(geo, material, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = receive; return m;
}

// ---------- sculpted geometry ----------
function welded(geo) { geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); return mergeVertices(geo); }
// push vertices out along their direction from `center` by fbm noise
export function displaceRadial(geo, { amp = 0.2, freq = 1.5, seed = 1, oct = 4, center = [0, 0, 0], ridge = 0 } = {}) {
  const p = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(...center);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const d = v.clone().sub(c); const len = d.length() || 1;
    let n = fbm3(v.x * freq, v.y * freq, v.z * freq, seed, oct);
    if (ridge) n = n * (1 - ridge) + (0.5 - Math.abs(fbm3(v.x * freq * 1.7, v.y * freq * 1.7, v.z * freq * 1.7, seed + 9, 3))) * ridge;
    v.addScaledVector(d.divideScalar(len), n * amp); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
}
const geoCache = {};
const cached = (k, fn) => geoCache[k] || (geoCache[k] = fn());

export function rockGeo(seed = 1) {
  return cached('rock' + (seed % 10), () => {
    const r = rand(seed * 77 + 3);
    let g = welded(new THREE.IcosahedronGeometry(1, 4));
    g.scale(1 + r() * 0.3, 0.6 + r() * 0.25, 0.8 + r() * 0.3);
    displaceRadial(g, { amp: 0.32, freq: 1.3, seed: seed * 5, ridge: 0.35 });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.3) p.setY(i, -0.3 + (p.getY(i) + 0.3) * 0.15);
    g.translate(0, 0.25, 0); g.computeVertexNormals(); return g;
  });
}
export function rockMesh(color = 0x80807a, seed = 1, o = {}) { return mesh(rockGeo(seed), envMat('rock', color, o)); }

// flat-topped rock platform (stand characters on it): top surface at y = h
export function rockPlatform(scene, { x = 0, z = 0, r = 4, h = 1, color = 0x8a8a88, seed = 1 } = {}) {
  const g = welded(new THREE.CylinderGeometry(r, r * 1.15, h + 0.6, 48, 6));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X), rad = Math.hypot(X, Z);
    if (rad < 0.01) continue;
    const top = Y > (h + 0.6) / 2 - 0.01, n = fbm3(Math.cos(a) * 2, Y * 0.8, Math.sin(a) * 2, seed, 4);
    const k = 1 + n * 0.22 * (top ? 0.6 : 1); p.setX(i, X * k); p.setZ(i, Z * k);
    if (!top) p.setY(i, Y + n * 0.15);
  }
  g.translate(0, (h + 0.6) / 2 - 0.6, 0); g.computeVertexNormals();
  const m = mesh(g, envMat('rock', color)); m.position.set(x, 0, z); scene.add(m); return m;
}

// smooth mound / bank / beach: ellipse w x d, height h, sinks below y=0 at the edges
export function mound(scene, { x = 0, z = 0, w = 20, d = 10, h = 1, kind = 'sand', color = 0xe0d0a0, seed = 2, ry = 0, y = 0 } = {}) {
  const g = new THREE.PlaneGeometry(w, d, Math.min(160, Math.ceil(w * 1.5)), Math.min(160, Math.ceil(d * 1.5))); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Z = p.getZ(i), e = Math.hypot(X / (w / 2), Z / (d / 2)) + fbm3(X * 0.15, 0, Z * 0.15, seed) * 0.25;
    p.setY(i, h * (1 - sm(Math.min(1, Math.max(0, (e - 0.55) / 0.45)))) - 0.4 * sm(Math.min(1, Math.max(0, e - 0.7) / 0.3)) + fbm3(X * 0.6, 1, Z * 0.6, seed + 3) * 0.08);
  }
  g.computeVertexNormals();
  const m = mesh(g, envMat(kind, color), { cast: false }); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}

// ---------- trees ----------
function blob(r, seed) { const g = welded(new THREE.IcosahedronGeometry(1, 3)); displaceRadial(g, { amp: 0.28, freq: 2.2, seed }); g.scale(r, r * 0.85, r); return g; }
function trunkGeo(h, r0, r1, seed, bend = 0.03) {
  const g = new THREE.CylinderGeometry(r1, r0, h, 9, 6); g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) + Math.sin(y * 3 + seed) * bend); p.setZ(i, p.getZ(i) + Math.cos(y * 2.3 + seed) * bend * 0.7); }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}
// unit-height prototypes: { trunk, leaves } geometries (height ≈ 1)
export function treeProto(kind = 'broad', v = 0) {
  return cached('tree' + kind + v, () => {
    const r = rand(v * 131 + (kind === 'broad' ? 5 : 9));
    if (kind === 'conifer') {
      const trunk = trunkGeo(0.4, 0.045, 0.02, v, 0.005), parts = [];
      for (let i = 0; i < 5; i++) {
        const rad = 0.3 * (1 - i * 0.16), hh = 0.3 - i * 0.02;
        let c = welded(new THREE.ConeGeometry(rad, hh, 16, 4)); const p = c.attributes.position;
        for (let k = 0; k < p.count; k++) { const X = p.getX(k), Z = p.getZ(k), d = Math.hypot(X, Z); p.setY(k, p.getY(k) - d * d * 1.1); }
        displaceRadial(c, { amp: 0.03, freq: 9, seed: v * 7 + i, center: [0, -hh, 0] });
        c.rotateY(r() * 3); c.translate(0, 0.22 + i * 0.15 + hh / 2, 0); parts.push(c);
      }
      return { trunk, leaves: mergeGeometries(parts) };
    }
    const trunkParts = [trunkGeo(0.55, 0.06, 0.035, v)], parts = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.28 + r(), br = new THREE.CylinderGeometry(0.012, 0.022, 0.26, 6, 1); br.deleteAttribute('uv');
      br.translate(0, 0.13, 0); br.rotateZ(0.7 + r() * 0.3); br.rotateY(a); br.translate(0, 0.38 + r() * 0.1, 0); trunkParts.push(br);
    }
    const n = 6 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, d = i === 0 ? 0 : 0.1 + r() * 0.14, rad = i === 0 ? 0.26 : 0.15 + r() * 0.1;
      const b = blob(rad, v * 13 + i); b.translate(Math.cos(a) * d, 0.7 + (i === 0 ? 0.04 : (r() - 0.4) * 0.22), Math.sin(a) * d); parts.push(b);
    }
    return { trunk: mergeGeometries(trunkParts), leaves: mergeGeometries(parts) };
  });
}
// single tree; h ≈ total height
export function tree(scene, x, z, { h = 4, color = 0x2f7a3a, seed = 1, kind, trunk = 0x5a4030, y = 0 } = {}) {
  const r = rand(seed * 97 + 1); kind = kind || (r() < 0.35 ? 'conifer' : 'broad');
  const P = treeProto(kind, seed % 5), g = new THREE.Group();
  const col = new THREE.Color(color).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.06).getHex();
  g.add(mesh(P.trunk, envMat('bark', trunk)), mesh(P.leaves, envMat('leaves', col)));
  h *= 1.5;   // trees stand well above the characters
  g.position.set(x, y, z); g.scale.set(h * (0.9 + r() * 0.2), h, h * (0.9 + r() * 0.2)); g.rotation.y = r() * 6.28;
  scene.add(g); return g;
}
// many trees, instanced: spots = [[x, y, z, scale], ...]; height = 6 * s * scale
export function instancedTrees(scene, spots, { color = 0x2f7a3a, trunk = 0x5a3a22, s = 1, kind = 'broad' } = {}) {
  if (!spots.length) return null;
  const out = [], tmpC = new THREE.Color();
  const variants = kind === 'mixed' ? [['broad', 0], ['conifer', 1], ['broad', 2]] : [[kind, 0], [kind, 1]];
  variants.forEach(([kd, v], vi) => {
    const my = spots.filter((_, i) => i % variants.length === vi); if (!my.length) return;
    const P = treeProto(kd, v);
    const T = new THREE.InstancedMesh(P.trunk, envMat('bark', trunk), my.length), L = new THREE.InstancedMesh(P.leaves, envMat('leaves', color), my.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sc = new THREE.Vector3();
    my.forEach(([x, y, z, k = 1], i) => {
      const ss = 6 * s * k; q.setFromEuler(e.set(0, (x * 13.7 + z * 7.1) % 6.28, 0));
      m.compose(pv.set(x, y - 0.2, z), q, sc.set(ss, ss * (0.9 + ((x * 3.1 + z) % 1 + 1) % 1 * 0.25), ss)); T.setMatrixAt(i, m); L.setMatrixAt(i, m);
      L.setColorAt(i, tmpC.set(0xffffff).multiplyScalar(0.85 + (((x * 7.7 + z * 3.3) % 1 + 1) % 1) * 0.3));
    });
    T.castShadow = L.castShadow = true; T.receiveShadow = L.receiveShadow = true;
    scene.add(T, L); out.push(T, L);
  });
  return out;
}

// grass tufts scattered on flat ground (instanced). keepOut(x,z) → true to skip a spot.
function tuftGeo() {
  return cached('tuft', () => {
    const parts = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28, h = 0.35 + (i % 3) * 0.12, lean = 0.25;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-0.035, 0, 0, 0.035, 0, 0, lean * 0.4, h, 0.02], 3));
      g.computeVertexNormals(); g.rotateY(a); g.translate(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05); parts.push(g);
    }
    const m = mergeGeometries(parts); const n = m.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return m;
  });
}
export function grassTufts(scene, { area = 50, count = 2500, color = 0x5a8a3a, seed = 3, keepOut = null, height = () => 0, cx = 0, cz = 0, scale = 1 } = {}) {
  const r = rand(seed), spots = [];
  for (let i = 0; i < count * 2 && spots.length < count; i++) {
    const x = cx + (r() - 0.5) * area, z = cz + (r() - 0.5) * area;
    if (fbm3(x * 0.12, 0, z * 0.12, seed) < -0.15) continue; if (keepOut && keepOut(x, z)) continue; spots.push([x, z]);
  }
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(tuftGeo(), mat, spots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  spots.forEach(([x, z], i) => {
    const k = scale * (0.6 + r() * 0.9); m.compose(v.set(x, height(x, z), z), q.setFromEuler(e.set(0, r() * 6.28, 0)), s.set(k, k * (0.7 + r() * 0.6), k));
    im.setMatrixAt(i, m); im.setColorAt(i, c.set(0xffffff).multiplyScalar(0.7 + r() * 0.5));
  });
  im.receiveShadow = true; im.castShadow = false; scene.add(im); return im;
}

// ---------- ground ----------
// Smooth textured ground. Flat near the action (characters stand on y=0), rolling hills far away.
// dirt: [{x, z, r}] patches or {path: width} for a dirt track along z.
export function ground(scene, { size = 160, color = 0x4a7a3a, kind = 'grass', hills = 5, flatR = 70, dirt = [], path = 0, dirtColor = 0x7a6248, tufts = true, tuftArea = 60, seed = 4 } = {}) {
  const seg = 180, g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cols = new Float32Array(p.count * 3), base = new THREE.Color(color), dc = new THREE.Color(dirtColor), c = new THREE.Color();
  const dirtAmt = (x, z) => {
    let a = 0; const n = fbm3(x * 0.25, 0, z * 0.25, seed + 5) * 0.35;
    for (const d of dirt) a = Math.max(a, 1 - sm(Math.min(1, Math.max(0, (Math.hypot(x - d.x, z - d.z) / d.r + n - 0.75) / 0.35))));
    if (path) a = Math.max(a, 1 - sm(Math.min(1, Math.max(0, (Math.abs(x + Math.sin(z * 0.08) * 1.2) / (path / 2) + n - 0.7) / 0.4))));
    return a;
  };
  const height = (x, z) => { const rr = Math.hypot(x, z); return fbm3(x * 0.3, 0, z * 0.3, seed) * 0.05 + sm(Math.min(1, Math.max(0, (rr - flatR) / 60))) * (fbm3(x * 0.02, 3, z * 0.02, seed + 1) * 0.5 + 0.5) * hills; };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z));
    const v = 1 + fbm3(x * 0.05, 7, z * 0.05, seed + 2) * 0.22;
    c.setRGB(v, v * (1 + fbm3(x * 0.03, 1, z * 0.03, seed + 8) * 0.05), v);
    const da = dirtAmt(x, z);
    if (da > 0) c.lerp(new THREE.Color(dc.r / base.r, dc.g / base.g, dc.b / base.b).multiplyScalar(v), da);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, envMat(kind, color, { vertexColors: true })); m.material.color.set(color).multiplyScalar(1.2);
  m.receiveShadow = true; scene.add(m);
  if (tufts && kind === 'grass') grassTufts(scene, { area: tuftArea, count: Math.round(tuftArea * tuftArea * 0.9), color: new THREE.Color(color).offsetHSL(0.01, 0.05, 0.04).getHex(), seed, keepOut: (x, z) => dirtAmt(x, z) > 0.3, height });
  m.userData.height = height; m.userData.dirt = dirtAmt;
  return m;
}

// ---------- mountains, islands, clouds ----------
export function mountain(scene, x, z, { h = 14, w = 16, color = 0x7a6a58, snow = null, seed = 1, grass = null } = {}) {
  const g = welded(new THREE.ConeGeometry(w * 0.55, h, 72, 36, true));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), yk = (Y + h / 2) / h;
    const n = fbm3(X * 3 / w, Y * 3 / h, Z * 3 / w, seed, 5), rd = 0.5 - Math.abs(fbm3(X * 6 / w, Y * 4 / h, Z * 6 / w, seed + 4, 3));
    const k = 1 + n * 0.35 + rd * 0.25 * yk; p.setX(i, X * k); p.setZ(i, Z * k);
    p.setY(i, Y - Math.pow(Math.max(0, yk - 0.85) / 0.15, 2) * h * 0.04 + n * h * 0.06);
  }
  g.computeVertexNormals(); g.translate(0, h / 2 - 0.5, 0);
  const n = g.attributes.normal, cols = new Float32Array(p.count * 3), base = new THREE.Color(color), sn = snow ? new THREE.Color(snow) : null, gr = grass ? new THREE.Color(grass) : null, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const yk = p.getY(i) / h, ny = n.getY(i); c.copy(base).offsetHSL(0, 0, fbm3(p.getX(i) * 0.3, p.getY(i) * 0.6, p.getZ(i) * 0.3, seed + 2) * 0.06);
    if (gr && yk < 0.25 && ny > 0.4) c.lerp(gr, (1 - yk / 0.25) * 0.8);
    if (sn) c.lerp(sn, Math.min(1, Math.max(0, (yk - 0.62 + fbm3(p.getX(i) * 0.4, 0, p.getZ(i) * 0.4, seed) * 0.12) / 0.08)) * sm(Math.min(1, Math.max(0, (ny - 0.2) / 0.4))));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = mesh(g, envMat('rock', 0xffffff, { vertexColors: true, scale: Math.max(5, w / 3) })); m.position.set(x, 0, z); scene.add(m); return m;
}

export function floatingIsland(scene, x, y, z, { w = 14, grass = 0x5ab05a, rockC = 0x8a7a6a, seed = 1 } = {}) {
  const grp = new THREE.Group(); grp.position.set(x, y, z);
  const top = welded(new THREE.CylinderGeometry(w / 2, w / 2 * 0.94, 1.2, 64, 2)), tp = top.attributes.position;
  for (let i = 0; i < tp.count; i++) { const X = tp.getX(i), Z = tp.getZ(i), a = Math.atan2(Z, X), k = 1 + fbm3(Math.cos(a) * 2, 0, Math.sin(a) * 2, seed, 4) * 0.18; tp.setX(i, X * k); tp.setZ(i, Z * k * 0.8); }
  top.computeVertexNormals();
  grp.add(mesh(top, envMat('grass', grass)));
  const bot = welded(new THREE.ConeGeometry(w / 2 * 0.95, w * 0.85, 64, 24, true)); bot.rotateX(Math.PI); bot.translate(0, -0.6 - w * 0.425, 0);
  const bp = bot.attributes.position, cols = new Float32Array(bp.count * 3), rc = new THREE.Color(rockC), c = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const X = bp.getX(i), Y = bp.getY(i), Z = bp.getZ(i), a = Math.atan2(Z, X);
    const k = 1 + fbm3(Math.cos(a) * 2, Y * 0.3, Math.sin(a) * 2, seed, 5) * 0.4 + (0.5 - Math.abs(fbm3(X * 0.5, Y * 0.5, Z * 0.5, seed + 3, 3))) * 0.3;
    bp.setX(i, X * k); bp.setZ(i, Z * k * 0.8);
    c.copy(rc).offsetHSL(0, 0, Math.sin(Y * 2.2 + fbm3(X * 0.3, 0, Z * 0.3, seed) * 3) * 0.05 + (Y > -1.2 ? -0.06 : 0));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  bot.setAttribute('color', new THREE.BufferAttribute(cols, 3)); bot.computeVertexNormals();
  grp.add(mesh(bot, envMat('rock', 0xffffff, { vertexColors: true, scale: 4 })));
  scene.add(grp); return grp;
}

const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xdfe8f4, emissiveIntensity: 0.25 });
export function cloud(scene, { x = 0, y = 30, z = 0, s = 6, seed = 1, opacity = 1 } = {}) {
  const geo = cached('cloud' + (seed % 6), () => {
    const r = rand(seed * 19 + 2), parts = [];
    for (let i = 0; i < 9; i++) { const rad = 0.35 + r() * 0.4, b = blob(rad, seed * 3 + i); b.translate((r() - 0.5) * 2.2, (r() - 0.2) * 0.35 + rad * 0.3, (r() - 0.5) * 0.9); parts.push(b); }
    const m = mergeGeometries(parts); const p = m.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.3); m.computeVertexNormals(); return m;
  });
  const mat = opacity < 1 ? Object.assign(cloudMat.clone(), { transparent: true, opacity }) : cloudMat;
  const m = mesh(geo, mat, { cast: false, receive: false }); m.position.set(x, y, z); m.scale.setScalar(s); scene.add(m); return m;
}

// stone column with base and capital (temples, halls)
export function column(h = 8, r = 0.7, { color = 0x9a9488, kind = 'rock', broken = false, flutes = 16 } = {}) {
  const grp = new THREE.Group(), M = envMat(kind, color);
  const shaftH = broken ? h * 0.55 : h - 1.0;
  const sg = new THREE.CylinderGeometry(r * 0.9, r, shaftH, flutes * 2, 6), sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { const X = sp.getX(i), Z = sp.getZ(i), a = Math.atan2(Z, X), k = 1 - 0.05 * Math.pow(Math.abs(Math.cos(a * flutes / 2)), 0.5); sp.setX(i, X * k); sp.setZ(i, Z * k); }
  if (broken) for (let i = 0; i < sp.count; i++) if (sp.getY(i) > shaftH / 2 - 0.01) sp.setY(i, sp.getY(i) + Math.sin(Math.atan2(sp.getZ(i), sp.getX(i)) * 3) * 0.3);
  sg.computeVertexNormals(); grp.add(at(mesh(sg, M), 0, 0.5 + shaftH / 2, 0));
  grp.add(at(mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.35, 0.5, 32), M), 0, 0.25, 0));
  if (!broken) { grp.add(at(mesh(new THREE.CylinderGeometry(r * 1.3, r * 0.95, 0.4, 32), M), 0, h - 0.3, 0)); grp.add(at(mesh(new THREE.BoxGeometry(r * 2.8, 0.25, r * 2.8), M), 0, h - 0.05, 0)); }
  return grp;
}
function at(o, x, y, z) { o.position.set(x, y, z); return o; }

// gable roof prism (ridge along x): width w (x), depth d (z), height h; ends use endMat
export function gableRoof(w, d, h, roofMat, endMat, overhang = 0.35) {
  const s = new THREE.Shape(); s.moveTo(-d / 2 - overhang, 0); s.lineTo(d / 2 + overhang, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w + overhang * 2, bevelEnabled: false }); g.translate(0, 0, -(w + overhang * 2) / 2); g.rotateY(Math.PI / 2);
  return mesh(g, [endMat, roofMat]);
}

// ---------- soft particles ----------
let flameTex = null, puffTex = null;
export function flameTexture() {
  if (flameTex) return flameTex;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d');
  const gr = c.createRadialGradient(64, 170, 4, 64, 150, 120);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.beginPath(); c.moveTo(64, 6); c.bezierCurveTo(118, 110, 124, 240, 64, 250); c.bezierCurveTo(4, 240, 10, 110, 64, 6); c.fill();
  return (flameTex = new THREE.CanvasTexture(cv));
}
export function puffTexture() {
  if (puffTex) return puffTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), r = rand(5);
  for (let i = 0; i < 14; i++) {
    const x = 34 + r() * 60, y = 34 + r() * 60, s = 18 + r() * 26, gr = c.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  }
  return (puffTex = new THREE.CanvasTexture(cv));
}
