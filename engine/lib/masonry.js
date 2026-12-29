// Masonry and carpentry for the Toon World: stones, paving, tiled roofs, beams, lamps - built from real bevelled pieces, so edges stay
// sharp at any distance. The light is painted into the vertices (tops and edges light, feet and gaps dark), one mesh per set.
//
//   const S = new Painter(); S.at(matrix).box(...).slab(...); S.build(parent);
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './stage.js';

const PI = Math.PI, mix = (a, b, k) => a + (b - a) * k, colors = new Map();
export const rgb = (hex) => { let c = colors.get(hex); if (!c) { const q = new THREE.Color(hex); colors.set(hex, (c = [q.r, q.g, q.b])); } return c; };
let shared = null;
export const paintedMaterial = () => shared || (shared = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }));

export class Painter {
  constructor(cap = 4096) { this.P = new Float32Array(cap * 9); this.N = new Float32Array(cap * 9); this.C = new Float32Array(cap * 9); this.k = 0; this.m = new THREE.Matrix4(); }
  at(m) { this.m.copy(m); return this; }
  // one triangle in local space; colours are [r, g, b] (linear) times a light factor per corner
  tri(a, b, c, col, ka = 1, kb = ka, kc = ka) {
    if ((this.k + 1) * 9 > this.P.length) for (const q of ['P', 'N', 'C']) { const n = new Float32Array(this[q].length * 2); n.set(this[q]); this[q] = n; }
    const e = this.m.elements, o = this.k * 9, P = this.P, X = (p, i) => { const [x, y, z] = p; P[o + i] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
    X(a, 0); X(b, 3); X(c, 6);
    const ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2], vx = P[o + 6] - P[o], vy = P[o + 7] - P[o + 1], vz = P[o + 8] - P[o + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let i = 0; i < 9; i += 3) { this.N[o + i] = nx; this.N[o + i + 1] = ny; this.N[o + i + 2] = nz; const k = i === 0 ? ka : i === 3 ? kb : kc; this.C[o + i] = col[0] * k; this.C[o + i + 1] = col[1] * k; this.C[o + i + 2] = col[2] * k; }
    this.k++; return this;
  }
  quad(a, b, c, d, col, ka = 1, kb = ka, kc = ka, kd = ka) { return this.tri(a, b, c, col, ka, kb, kc).tri(a, c, d, col, ka, kc, kd); }
  // a box centred at (x, y, z); b = bevel (light edges). top/foot = painted light at the upper and lower edge
  box(w, h, d, hex, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, b = 0, top = 1.06, foot = 0.80, v = 1 } = {}) {
    const col = rgb(hex), keep = this.m; let M = null; if (rx || ry || rz) { M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z); this.m = keep.clone().multiply(M); x = y = z = 0; }
    const X = w / 2, Y = h / 2, Z = d / 2, t = top * v, f = foot * v, p = (i, j, k, q) => [x + i * (X - (q === 0 ? 0 : b)), y + j * (Y - (q === 1 ? 0 : b)), z + k * (Z - (q === 2 ? 0 : b))], K = (j) => (j > 0 ? t : f);
    for (const s of [-1, 1]) { const o = (a, b2, c, d2, ...k) => (s > 0 ? this.quad(a, b2, c, d2, col, ...k) : this.quad(d2, c, b2, a, col, k[3], k[2], k[1], k[0]));
      o(p(s, -1, 1, 0), p(s, -1, -1, 0), p(s, 1, -1, 0), p(s, 1, 1, 0), f, f, t, t); o(p(-1, -1, s, 2), p(1, -1, s, 2), p(1, 1, s, 2), p(-1, 1, s, 2), f, f, t, t); const q = s > 0 ? t * 1.12 : f * 0.7; o(p(-1, s, 1, 1), p(1, s, 1, 1), p(1, s, -1, 1), p(-1, s, -1, 1), q, q, q, q); }
    if (b) { const E = 1.26; for (const s of [-1, 1]) for (const u of [-1, 1]) { const Q = (a, b2, c, d2, ...k) => (s * u > 0 ? this.quad(a, b2, c, d2, col, ...k) : this.quad(d2, c, b2, a, col, k[3], k[2], k[1], k[0]));
      Q(p(s, -1, u, 2), p(s, -1, u, 0), p(s, 1, u, 0), p(s, 1, u, 2), f * E, f * E, t * E, t * E); const e = s > 0 ? t * E * 1.08 : f * 0.86; Q(p(-1, s, u, 2), p(1, s, u, 2), p(1, s, u, 1), p(-1, s, u, 1), e, e, e, e); Q(p(s, u, -1, 1), p(s, u, 1, 1), p(s, u, 1, 0), p(s, u, -1, 0), ...Array(4).fill(u > 0 ? t * E * 1.08 : f * 0.86));
      for (const q of [-1, 1]) { const a = p(s, u, q, 0), b2 = p(s, u, q, 1), c = p(s, u, q, 2), k = K(u) * E; s * u * q > 0 ? this.tri(a, b2, c, col, k) : this.tri(c, b2, a, col, k); } } }
    this.m = keep; return this;
  }
  // a board lying on a wall (local z = out of the wall): light bevelled edges, four sides, no back
  board(w, h, t, hex, x = 0, y = 0, z = 0, { rz = 0, b = 0.025, v = 1, top = 1.05, foot = 0.88 } = {}) {
    const col = rgb(hex), c = Math.cos(rz), s = Math.sin(rz), X = w / 2, Y = h / 2, T = top * v, F = foot * v, p = (a, q, d) => [x + a * c - q * s, y + a * s + q * c, z + d], R = (i, d) => [p(-X + i, -Y + i, d), p(X - i, -Y + i, d), p(X - i, Y - i, d), p(-X + i, Y - i, d)], o = R(0, t - b), i = R(b, t), k = R(0, 0), E = [[0.70, 0.70], [1.12, 1.24], [1.34, 1.34], [1.24, 1.12]], D = [0.45, 0.72, 0.98, 0.72];
    this.quad(i[0], i[1], i[2], i[3], col, F, F, T, T); for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; if (b) this.quad(o[j], o[n], i[n], i[j], col, v * E[j][0], v * E[j][1], v * E[j][1], v * E[j][0]); this.quad(k[j], k[n], o[n], o[j], col, v * D[j] * 0.8, v * D[j] * 0.8, v * D[j], v * D[j]); }
    return this;
  }
  // smooth plaster: a flat wall that gets darker at the foot and under the eaves
  panel(w, h, hex, { x = 0, y = 0, z = 0, foot = 0.62, eaves = 0.72, v = 1, r = null } = {}) {
    const col = rgb(hex), a = Math.min(0.4, w * 0.2), X = [0, a, w / 2, w - a, w], q = Math.min(0.55, h * 0.25), Y = [0, q, h * 0.55, h - q, h], L = [foot, 0.95, 1.02, 1, eaves], K = Y.map((_, j) => X.map((_, i) => L[j] * v * (i === 0 || i === 4 ? 0.93 : 1) * (r ? 0.96 + r() * 0.07 : 1))), p = (i, j) => [x - w / 2 + X[i], y + Y[j], z];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) this.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), col, K[j][i], K[j][i + 1], K[j + 1][i + 1], K[j + 1][i]); return this;
  }
  // a block standing out of a wall by d, with sloped sides that end in a dark joint. at(u, v, d) = a point on the wall
  raise(at, u0, u1, v0, v1, d, b, hex, k = 1) {
    const col = rgb(hex), o = [at(u0, v0, 0), at(u1, v0, 0), at(u1, v1, 0), at(u0, v1, 0)], i = [at(u0 + b, v0 + b, d), at(u1 - b, v0 + b, d), at(u1 - b, v1 - b, d), at(u0 + b, v1 - b, d)], E = [[0.36, 0.66], [0.42, 0.98], [0.52, 1.30], [0.42, 1.10]];
    this.quad(i[0], i[1], i[2], i[3], col, k * 0.92, k * 0.92, k * 1.06, k * 1.06); for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; this.quad(o[j], o[n], i[n], i[j], col, k * E[j][0], k * E[j][0], k * E[j][1], k * E[j][1]); } return this;
  }
  // a flat stone with any outline (points [[x, z], ...] in either direction): bevelled top at y1, sides down to y0
  slab(pts, y0, y1, bevel, hex, { v = 1, side = 0.62, dy = null } = {}) {
    const n = pts.length; { let a = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } if (a < 0) pts = [...pts].reverse(); }
    const col = rgb(hex), cx = pts.reduce((s, p) => s + p[0], 0) / n, cz = pts.reduce((s, p) => s + p[1], 0) / n, H = (x, z) => y1 + (dy ? dy[0] * (x - cx) + dy[1] * (z - cz) : 0), top = pts.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1, k = 1 - Math.min(0.45, bevel * 1.35 / l); const X = cx + (x - cx) * k, Z = cz + (z - cz) * k; return [X, H(X, Z), Z]; }), rim = pts.map(([x, z]) => [x, H(x, z) - bevel * 0.75, z]), low = pts.map(([x, z]) => [x, y0, z]);
    for (let i = 1; i < n - 1; i++) this.tri(top[0], top[i + 1], top[i], col, v, v * 1.03, v * 0.98);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(rim[i], top[i], top[j], rim[j], col, v * 0.70, v * 1.20, v * 1.20, v * 0.70); if (y1 - y0 > bevel) this.quad(low[i], rim[i], rim[j], low[j], col, v * side * 0.72, v * side * 1.15, v * side * 1.15, v * side * 0.72); }
    return this;
  }
  // turned shapes: profile [[radius, y], ...] from the bottom up, seg flat sides
  lathe(prof, seg, hex, x = 0, y = 0, z = 0, { v = 1, a0 = 0, light = null } = {}) {
    const col = rgb(hex), at = (r, q, i) => { const a = a0 + i / seg * PI * 2; return [x + Math.sin(a) * r, y + q, z + Math.cos(a) * r]; }, L = light || ((t) => mix(0.82, 1.08, t)), y0 = prof[0][1], y1 = prof[prof.length - 1][1];
    for (let j = 0; j < prof.length - 1; j++) { const [r0, q0] = prof[j], [r1, q1] = prof[j + 1], flat = Math.abs(q1 - q0) < Math.abs(r1 - r0) * 0.9, k0 = L((q0 - y0) / (y1 - y0 || 1)) * v * (flat ? (r1 < r0 ? 1.18 : 0.66) : 1), k1 = L((q1 - y0) / (y1 - y0 || 1)) * v * (flat ? (r1 < r0 ? 1.18 : 0.66) : 1); for (let i = 0; i < seg; i++) { const a = at(r0, q0, i), b = at(r0, q0, i + 1), c = at(r1, q1, i + 1), d = at(r1, q1, i); if (r0 > 1e-4) this.tri(a, b, c, col, k0, k0, k1); if (r1 > 1e-4) this.tri(a, c, d, col, k0, k1, k1); } }
    return this;
  }
  geometry() { const g = new THREE.BufferGeometry(), n = this.k * 9; for (const [k, a] of [['position', this.P], ['normal', this.N], ['color', this.C]]) g.setAttribute(k, new THREE.BufferAttribute(a.slice(0, n), 3)); return g; }
  build(parent, { castShadow = true, receiveShadow = true, material = paintedMaterial() } = {}) {
    if (!this.k) return null; const m = new THREE.Mesh(this.geometry(), material); m.castShadow = castShadow; m.receiveShadow = receiveShadow; parent.add(m); return m;
  }
}
export const M4 = (x = 0, y = 0, z = 0, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));

// a stone colour with its own warmth and lightness: pick(r) -> [hex, light]
const TINTS = new Map();
export function stoneTint(hex, r, spread = 0.10) { const k = Math.floor(r() * 7), id = hex * 8 + k; if (!TINTS.has(id)) { const c = new THREE.Color(hex).offsetHSL((k - 4) * 0.0045, (k % 3 - 1) * 0.03, 0); TINTS.set(id, c.getHex()); } return [TINTS.get(id), 1 + (r() - 0.5) * 2 * spread]; }

// ---------- walls ----------
// A wall of real stone blocks over a flat or round surface. at(u, v, d) = a point on it: u along (0..len), v up (0..h), d out of the wall.
// loop: u runs all the way round (towers). half(v): for gables, how much of the wall is left at height v (0..1, from the middle).
export function blocks(S, { len, h, at = null, block = 1.1, row = 0.6, hex, r, out = 0.055, bevel = 0.055, spread = 0.09, loop = false, y0 = 0, foot = 0.66, half = null }) {
  const rows = Math.max(1, Math.round(h / row)), t = h / rows, P = at || ((u, v, d) => [u - len / 2, v, d]);
  for (let k = 0; k < rows; k++) {
    const a = k * t, b = a + t, L = len * (half ? half((a + b) / 2) : 1), s0 = (len - L) / 2, n = Math.max(loop ? 5 : 1, Math.round(L / block)), odd = k % 2, J = [], q = mix(foot, 1, Math.min(1, (y0 + a + t / 2) / 3)); if (L < bevel * 3) continue;
    if (loop) for (let i = 0; i <= n; i++) J.push(i === n ? J[0] + L : (i + odd * 0.5 + (r() - 0.5) * 0.24) * L / n); else { J.push(0); for (let i = 1; i < n + odd; i++) { const u = (i - odd * 0.5 + (r() - 0.5) * 0.24) * L / n; if (u - J[J.length - 1] > block * 0.25 && L - u > block * 0.25) J.push(u); } J.push(L); }
    for (let i = 0; i < J.length - 1; i++) { const [c, v] = stoneTint(hex, r, spread); S.raise(P, s0 + J[i], s0 + J[i + 1], a, b, out * (0.6 + r() * 0.7), bevel, c, v * q); }
  }
}

// Merges parts that need their own material (glowing windows, lamps, flags): one mesh per material.
export class Batch {
  constructor() { this.groups = new Map(); }
  add(geo, material, matrix) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(matrix); if (!this.groups.has(material)) this.groups.set(material, []); this.groups.get(material).push(g);
  }
  build(parent, { castShadow = true, receiveShadow = true } = {}) {
    const meshes = []; for (const [material, list] of this.groups) { const m = new THREE.Mesh(mergeGeometries(list, false), material); m.castShadow = castShadow && !material.transparent; m.receiveShadow = receiveShadow; parent.add(m); meshes.push(m); }
    return meshes;
  }
}

// ---------- paving ----------
// Real paving stones around a centre: rings of wedges from r0 to r1. size = stone size, y = top. band(k) -> colour for ring number k (or null).
export function paveRing(S, { x = 0, z = 0, r0 = 0, r1 = 10, size = 0.8, y = 0.06, h = 0.12, gap = 0.035, bevel = 0.035, color = 0xcccccc, seed = 1, band = null, spread = 0.10, wobble = 0.012 } = {}) {
  const r = rng(seed * 131 + 7), n = Math.max(1, Math.round((r1 - r0) / size)), t = (r1 - r0) / n;
  for (let k = 0; k < n; k++) {
    const a = r0 + k * t, b = a + t, hex = band?.(k, n) ?? color; if (a < size * 0.45) { const m = 16, pts = Array.from({ length: m }, (_, i) => { const q = -i / m * PI * 2; return [x + Math.cos(q) * (b - gap), z + Math.sin(q) * (b - gap)]; }); S.slab(pts, y - h, y, bevel, hex, { v: 1.02 }); continue; }
    const mid = (a + b) / 2, off = r() * 6.28; let cuts = [], q = 0; const want = size * (band?.(k, n) ? 1.35 : 1.15); while (q < PI * 2 - want / mid * 0.55) { cuts.push(q); q += want / mid * (0.72 + r() * 0.6); } const kF = cuts.length;
    for (let i = 0; i < kF; i++) { const s0 = off + cuts[i], s1 = off + (i + 1 < kF ? cuts[i + 1] : PI * 2), ga = gap / mid, arc = Math.max(1, Math.ceil((s1 - s0 - 2 * ga) / (2 * Math.acos(1 - 0.016 / b)))), O = [], I = []; for (let j = 0; j <= arc; j++) { const w = mix(s0 + ga, s1 - ga, j / arc); O.push([x + Math.cos(w) * (b - gap), z + Math.sin(w) * (b - gap)]); I.push([x + Math.cos(w) * (a + gap), z + Math.sin(w) * (a + gap)]); } const [c, v] = stoneTint(hex, r, spread); S.slab([...O, ...I.reverse()], y - h, y + (r() - 0.5) * wobble * 2, bevel, c, { v, dy: [(r() - 0.5) * 0.02, (r() - 0.5) * 0.02] }); }
  }
}
// A piece of a ring road: stones between two radii and two angles (measured from +x towards +z). long = length of a stone along the road.
export function paveArc(S, { x = 0, z = 0, r0, r1, a0, a1, size = 0.8, long = size * 1.2, y = 0.06, h = 0.12, gap = 0.02, bevel = 0.03, color = 0xcccccc, seed = 1, spread = 0.10, wobble = 0.008 } = {}) {
  const r = rng(Math.round(seed * 61) + 9), n = Math.max(1, Math.round((r1 - r0) / size)), t = (r1 - r0) / n;
  for (let k = 0; k < n; k++) { const a = r0 + k * t + gap, b = r0 + (k + 1) * t - gap, mid = (a + b) / 2, m = Math.max(1, Math.round((a1 - a0) * mid / long)), cut = Array.from({ length: m + 1 }, (_, i) => mix(a0, a1, i === 0 ? 0 : i === m ? 1 : (i + (k % 2 ? 0.25 : -0.25) + (r() - 0.5) * 0.3) / m));
    for (let i = 0; i < m; i++) { const s0 = cut[i] + gap / mid, s1 = cut[i + 1] - gap / mid, e = (q, w) => [x + Math.cos(w) * q, z + Math.sin(w) * q], sm = (s0 + s1) / 2, wide = (s1 - s0) * mid > 1.5, pts = wide ? [e(b, s0), e(b, sm), e(b, s1), e(a, s1), e(a, sm), e(a, s0)] : [e(b, s0), e(b, s1), e(a, s1), e(a, s0)], [c, v] = stoneTint(color, r, spread); S.slab(pts, y - h, y + (r() - 0.5) * wobble * 2, bevel, c, { v, dy: [(r() - 0.5) * 0.016, (r() - 0.5) * 0.016] }); } }
}
// Real paving stones in a rectangle (centre x, z; w across, l along its own z; ry turns it), laid in rows with staggered joints.
export function paveRect(S, { x = 0, z = 0, w = 3, l = 10, ry = 0, size = 0.8, y = 0.06, h = 0.12, gap = 0.03, bevel = 0.035, color = 0xcccccc, seed = 1, spread = 0.10, wobble = 0.010, skip = null } = {}) {
  const r = rng(seed * 97 + 3), rows = Math.max(1, Math.round(l / size)), t = l / rows, c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  for (let k = 0; k < rows; k++) { const b0 = -l / 2 + k * t + gap, b1 = -l / 2 + (k + 1) * t - gap; let a = -w / 2; const n = Math.max(1, Math.round(w / (size * 1.25))), cut = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? -w / 2 : i === n ? w / 2 : -w / 2 + (i + (k % 2 ? 0.28 : -0.28) * (n > 1 ? 1 : 0) + (r() - 0.5) * 0.3) * w / n)); for (let i = 0; i < n; i++) { a = cut[i]; const p = [at(a + gap, b0), at(a + gap, b1), at(cut[i + 1] - gap, b1), at(cut[i + 1] - gap, b0)]; const [hex, v] = stoneTint(color, r, spread), dy = [(r() - 0.5) * 0.016, (r() - 0.5) * 0.016], up = (r() - 0.5) * wobble * 2; if (skip?.(...at((a + cut[i + 1]) / 2, (b0 + b1) / 2))) continue; S.slab(p, y - h, y + up, bevel, hex, { v, dy }); } }
}
// A kerb of long blocks along a ring.
export function kerbRing(S, { x = 0, z = 0, r = 10, w = 0.5, y0 = 0, y1 = 0.3, block = 1.3, bevel = 0.06, color = 0x888888, seed = 1, gap = 0.03 } = {}) {
  const q = rng(seed * 53 + 1), n = Math.max(6, Math.round(PI * 2 * r / block)); for (let i = 0; i < n; i++) { const a0 = i / n * PI * 2 + gap / r, a1 = (i + 1) / n * PI * 2 - gap / r, am = (a0 + a1) / 2, O = [a0, am, a1].map((a) => [x + Math.cos(a) * (r + w / 2), z + Math.sin(a) * (r + w / 2)]), I = [a1, am, a0].map((a) => [x + Math.cos(a) * (r - w / 2), z + Math.sin(a) * (r - w / 2)]), [c, v] = stoneTint(color, q); S.slab([...O, ...I], y0, y1 + (q() - 0.5) * 0.03, bevel, c, { v, side: 0.8 }); }
}

// ---------- roofs ----------
// One slope of a tiled roof. Local space: the ridge runs along z at (0, top), the slope goes down towards +x by `run` while dropping `drop`.
export function tileSlope(S, base, { run, drop, len, rows = 7, cols = 9, hex, r, side = 1, thick = 0.10, spread = 0.16 }) {
  const keep = S.m.clone(); S.at(base); const L = Math.hypot(run, drop), ux = run / L, uy = -drop / L, nx = drop / L, ny = run / L, pt = (s, h, z) => [side * (ux * s + nx * h), uy * s + ny * h, z], T = L / rows;
  const q = (a, b, c, d, col, ...k) => (side < 0 ? S.quad(a, b, c, d, col, ...k) : S.quad(d, c, b, a, col, k[3], k[2], k[1], k[0]));
  for (let i = 0; i < rows; i++) { const s0 = i * T - (i ? T * 0.12 : 0), s1 = (i + 1) * T + 0.03, off = i % 2 ? 0.5 : 0; for (let j = 0; j < cols + (off ? 1 : 0); j++) { const z0 = -len / 2 + Math.max(0, j - off) * len / cols, z1 = -len / 2 + Math.min(cols, j + 1 - off) * len / cols, [c, v] = stoneTint(hex, r, spread), col = rgb(c), h1 = thick * (0.9 + r() * 0.35), g = 0.012, dz = (z1 - z0), cut = Math.min(0.18, dz * 0.22), sag = T * 0.13;
    // a tile: thin at the top, thick lip at the bottom, rounded lower corners
    const A = pt(s0, 0.01, z0 + g), B = pt(s0, 0.01, z1 - g), C1 = pt(s1 - sag, h1, z1 - g), C2 = pt(s1, h1, z1 - g - cut), D2 = pt(s1, h1, z0 + g + cut), D1 = pt(s1 - sag, h1, z0 + g), kt = v * 0.72, kb = v * 1.12; q(A, D1, C1, B, col, kt, kb, kb, kt); q(D1, D2, C2, C1, col, kb, kb * 1.08, kb * 1.08, kb);
    const lo = (p) => pt(p === 0 ? s1 - sag : s1, -0.02, 0)[0], y = (p) => pt(p === 0 ? s1 - sag : s1, -0.02, 0)[1], D1b = [lo(0), y(0), z0 + g], D2b = [lo(1), y(1), z0 + g + cut], C2b = [lo(1), y(1), z1 - g - cut], C1b = [lo(0), y(0), z1 - g], e = v * 0.55; q(D2, D2b, C2b, C2, col, v * 1.0, e, e, v * 1.0); q(D1, D1b, D2b, D2, col, v * 0.9, e, e, v * 0.9); q(C2, C2b, C1b, C1, col, v * 0.9, e, e, v * 0.9); } }
  S.at(keep); return S;
}
// A cone roof of tile rows with a ball on top (towers). y = eaves height.
export function coneRoof(S, { x = 0, y = 0, z = 0, radius: R, h, hex, seg = 20, rows = 9, r, flare = 0.10 }) {
  const rad = (t) => R * (Math.pow(1 - t, 1.0) + flare * Math.pow(1 - t, 6)), T = 1 / rows;
  for (let i = 0; i < rows; i++) { const t0 = i * T, t1 = Math.min(0.985, (i + 1.10) * T), n = Math.max(8, Math.round(seg * mix(1, 0.5, t0))), a0 = (i % 2) * PI / n; for (let j = 0; j < n; j++) { const b0 = a0 + j / n * PI * 2 + 0.008, b1 = a0 + (j + 1) / n * PI * 2 - 0.008, bm = (b0 + b1) / 2, [c, v] = stoneTint(hex, r, 0.15), col = rgb(c), k = 1.045, p = (a, t, q = 1) => [x + Math.sin(a) * rad(t) * q, y + t * h, z + Math.cos(a) * rad(t) * q], t2 = t0 - T * 0.10, A = p(b0, t0 + T * 0.06, k), M = p(bm, t2 + T * 0.02, k * 1.01), B = p(b1, t0 + T * 0.06, k), D = p(b1, t1), E = p(b0, t1); S.tri(E, A, M, col, v * 0.70, v * 1.08, v * 1.14); S.tri(E, M, D, col, v * 0.70, v * 1.14, v * 0.70); S.tri(M, B, D, col, v * 1.14, v * 1.08, v * 0.70); const A2 = p(b0, t0 + T * 0.04, 0.97), M2 = p(bm, t2, 0.97), B2 = p(b1, t0 + T * 0.04, 0.97); S.quad(A, A2, M2, M, col, v * 0.8, v * 0.42, v * 0.42, v * 0.8); S.quad(M, M2, B2, B, col, v * 0.8, v * 0.42, v * 0.42, v * 0.8); if (i === 0) S.tri(A2, E, M2, col, v * 0.36).tri(M2, E, D, col, v * 0.36).tri(M2, D, B2, col, v * 0.36); } }
  S.lathe([[R * 0.02, -0.1], [R * 1.05, 0.0], [R * 1.0, 0.06], [R * 0.5, h * 0.47], [0.01, h * 0.96]], seg, hex, x, y, z, { v: 0.34, light: () => 1 });   // dark core, so no sky shows between the tiles
  S.lathe([[0.02, 0], [0.13, 0.05], [0.17, 0.17], [0.12, 0.29], [0, 0.34]], 8, 0xd8b040, x, y + h * 0.985, z); return S;
}

// ---------- ruins and props ----------
// A pillar of stacked blocks (square): base, blocks with slightly different sizes, a cap. Returns its height.
export function stonePillar(S, { x = 0, y = 0, z = 0, h = 6, w = 1.5, ry = 0, color = 0xb4aca0, dark = 0x7a746c, seed = 1, cap = true, broken = false } = {}) {
  const r = rng(seed * 71 + 5), keep = S.m.clone(); S.at(keep.clone().multiply(M4(x, y, z, ry))); S.box(w * 1.55, 0.42, w * 1.55, stoneTint(dark, r)[0], 0, 0.21, 0, { b: 0.07 }).box(w * 1.28, 0.34, w * 1.28, stoneTint(color, r)[0], 0, 0.59, 0, { b: 0.06 });
  let q = 0.76; const n = Math.max(2, Math.round((h - 1.5) / (w * 0.82))), t = (h - 1.5) / n; const core = h - 1.5 - (broken ? t : 0.03); if (core > 0) S.box(w * 0.86, core, w * 0.86, dark, 0, q + core / 2, 0, { v: 0.42 }); for (let i = 0; i < n; i++) { const [c, v] = stoneTint(color, r), k = 0.96 + r() * 0.07; S.box(w * k, t - 0.05, w * k, c, (r() - 0.5) * 0.05, q + t / 2, (r() - 0.5) * 0.05, { b: 0.075, ry: (r() - 0.5) * 0.05 + (broken && i === n - 1 ? 0.3 : 0), v, rz: broken && i === n - 1 ? 0.1 : 0 }); q += t; }
  if (cap) S.box(w * 1.22, 0.30, w * 1.22, stoneTint(color, r)[0], 0, q + 0.13, 0, { b: 0.06 }).box(w * 1.46, 0.40, w * 1.46, stoneTint(dark, r)[0], 0, q + 0.47, 0, { b: 0.07 }); S.at(keep); return y + q + (cap ? 0.67 : 0);
}
// A round arch of wedge stones on two pillars. Opening `span` wide, springing at height h.
export function stoneArch(S, { x = 0, y = 0, z = 0, ry = 0, span = 6, h = 6, w = 1.5, color = 0xb4aca0, dark = 0x7a746c, seed = 1, ring = 1.25 } = {}) {
  const r = rng(seed * 91 + 2), keep = S.m.clone(), base = keep.clone().multiply(M4(x, y, z, ry)); S.at(base); const c = (span + w) / 2, top = stonePillar(S, { x: -c, h, w, color, dark, seed }); stonePillar(S, { x: c, h, w, color, dark, seed: seed + 1 });
  const n = 13, R = c - w * 0.32; { const m = 26, col = rgb(dark), r0 = R + 0.10, r1 = R + ring - 0.12, d = w * 0.42, e = (q, i, z) => [Math.cos(PI * i / m) * q, top - 0.04 + Math.sin(PI * i / m) * q, z]; for (let i = 0; i < m; i++) { S.quad(e(r0, i, d), e(r1, i, d), e(r1, i + 1, d), e(r0, i + 1, d), col, 0.40).quad(e(r0, i + 1, -d), e(r1, i + 1, -d), e(r1, i, -d), e(r0, i, -d), col, 0.36).quad(e(r0, i, -d), e(r0, i, d), e(r0, i + 1, d), e(r0, i + 1, -d), col, 0.30).quad(e(r1, i, d), e(r1, i, -d), e(r1, i + 1, -d), e(r1, i + 1, d), col, 0.50); } }   // mortar
   for (let i = 0; i < n; i++) { const a = PI * (i + 0.5) / n, key = i === (n - 1) / 2, [hex, v] = stoneTint(key ? dark : color, r), q = ring * (key ? 1.28 : i % 2 ? 1.06 : 1), rr = R + q / 2; const m = new THREE.Matrix4().makeRotationZ(a - PI / 2).setPosition(Math.cos(a) * rr, top + Math.sin(a) * rr, 0); S.at(base.clone().multiply(m)); const wi = PI * R / n * 0.94, wo = PI * (R + q) / n * 0.94, d = w * (key ? 1.12 : 0.98), b = 0.07; wedge(S, wi, wo, q, d, b, hex, v); }
  S.at(keep); return top + R + ring;
}
function wedge(S, wi, wo, h, d, b, hex, v) {   // a voussoir: narrow below, wide above
  const col = rgb(hex), P = (s, t, k, q = 0) => { const w = mix(wi, wo, (t + 1) / 2) / 2; return [s * (w - (q === 0 ? 0 : b)), t * (h / 2 - (q === 1 ? 0 : b)), k * (d / 2 - (q === 2 ? 0 : b))]; }, t = v * 1.05, f = v * 0.84, E = 1.24;
  for (const s of [-1, 1]) { const o = (a, c, e, g, ...k) => (s > 0 ? S.quad(a, c, e, g, col, ...k) : S.quad(g, e, c, a, col, k[3], k[2], k[1], k[0])); o(P(s, -1, 1, 0), P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), f, f, t, t); o(P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2), f, f, t, t); o(P(-1, s, 1, 1), P(1, s, 1, 1), P(1, s, -1, 1), P(-1, s, -1, 1), ...Array(4).fill(s > 0 ? t * 1.1 : f * 0.7)); for (const u of [-1, 1]) { const Q = (a, c, e, g, ...k) => (s * u > 0 ? S.quad(a, c, e, g, col, ...k) : S.quad(g, e, c, a, col, k[3], k[2], k[1], k[0])); Q(P(s, -1, u, 2), P(s, -1, u, 0), P(s, 1, u, 0), P(s, 1, u, 2), f * E, f * E, t * E, t * E); Q(P(-1, s, u, 2), P(1, s, u, 2), P(1, s, u, 1), P(-1, s, u, 1), ...Array(4).fill((s > 0 ? t * E : f * 0.9))); Q(P(s, u, -1, 1), P(s, u, 1, 1), P(s, u, 1, 0), P(s, u, -1, 0), ...Array(4).fill(u > 0 ? t * E : f * 0.9)); for (const q of [-1, 1]) { const a = P(s, u, q, 0), c = P(s, u, q, 1), e = P(s, u, q, 2), k = (u > 0 ? t : f) * E; s * u * q > 0 ? S.tri(a, c, e, col, k) : S.tri(e, c, a, col, k); } } }
}
