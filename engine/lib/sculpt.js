// SCULPT — shared modelling tools for the channel's characters and set props (three.js).
// Everything here makes plain BufferGeometry with position, normal, uv and a painted `color` attribute:
//   loft()     a stack of rounded-rectangle rings (sleeves, legs, torso) with cloth folds pushed into it
//   shell()    the same, but open at the front (a jacket)
//   sweep()    a profile pulled along a path (hood roll, straps, strings)
//   lock()     one thick pointed lock of hair with grooves
//   patch()    any curved panel with thickness (hood drape, pocket flap, petals)
//   rbox()     rounded box; beads(), stitches() small repeated details
// and the "painted" shading that makes shapes read clearly even in flat light:
//   shade()    lighter on raised edges, darker in creases;  occlude()  darker where body parts sit close together
// Deterministic: no Math.random, no clock.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const PI = Math.PI;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export function rng(seed = 1) { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// ---------------------------------------------------------------- grid -> geometry
// P: rows of points, P[j][k] = [x, y, z].  wrap: the last column repeats the first (closed tube).
// Faces point outward when columns run left-to-right and rows run bottom-to-top as seen from outside; flip turns them round.
export function grid(P, { wrap = false, flip = false, uv = null, color = null } = {}) {
  const nj = P.length, nk = P[0].length, n = nj * nk, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uvs = new Float32Array(n * 2), idx = [], s = flip ? -1 : 1;
  for (let j = 0; j < nj; j++) for (let k = 0; k < nk; k++) { const i = j * nk + k, p = P[j][k]; pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; const q = uv ? uv(j, k) : [k / (nk - 1), j / (nj - 1)]; uvs[i * 2] = q[0]; uvs[i * 2 + 1] = q[1]; }
  for (let j = 0; j < nj; j++) for (let k = 0; k < nk; k++) {
    const k0 = k > 0 ? k - 1 : wrap ? nk - 2 : 0, k1 = k < nk - 1 ? k + 1 : wrap ? 1 : nk - 1, j0 = Math.max(0, j - 1), j1 = Math.min(nj - 1, j + 1);
    const a = P[j][k1], b = P[j][k0], c = P[j1][k], d = P[j0][k], ax = a[0] - b[0], ay = a[1] - b[1], az = a[2] - b[2], bx = c[0] - d[0], by = c[1] - d[1], bz = c[2] - d[2];
    let nx = (ay * bz - az * by) * s, ny = (az * bx - ax * bz) * s, nz = (ax * by - ay * bx) * s; const l = Math.hypot(nx, ny, nz), i = (j * nk + k) * 3;
    if (l < 1e-10) { const q = j > 0 ? i - nk * 3 : i; nx = nor[q]; ny = nor[q + 1]; nz = nor[q + 2]; if (!nx && !ny && !nz) ny = 1; nor[i] = nx; nor[i + 1] = ny; nor[i + 2] = nz; } else { nor[i] = nx / l; nor[i + 1] = ny / l; nor[i + 2] = nz / l; }
  }
  for (let j = 0; j < nj - 1; j++) for (let k = 0; k < nk - 1; k++) { const a = j * nk + k, b = a + 1, c = a + nk + 1, d = a + nk; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setIndex(idx);
  return paint(g, color ?? 0xffffff);
}

// ---------------------------------------------------------------- colour helpers
const _c = new THREE.Color();
export function paint(g, color = 0xffffff) { _c.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
// fn(x, y, z, nx, ny, nz, i) -> brightness multiplier, or [r, g, b] multipliers
export function tone(g, fn) { const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array; for (let i = 0; i < c.length; i += 3) { const k = fn(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], i / 3); if (typeof k === 'number') { c[i] *= k; c[i + 1] *= k; c[i + 2] *= k; } else { c[i] *= k[0]; c[i + 1] *= k[1]; c[i + 2] *= k[2]; } } return g; }
// blend towards another colour: fn(...) -> 0..1
export function wash(g, color, fn) { _c.set(color); const { r, g: gg, b } = _c, p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array; for (let i = 0; i < c.length; i += 3) { const k = clamp01(fn(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], i / 3)); c[i] = mix(c[i], r, k); c[i + 1] = mix(c[i + 1], gg, k); c[i + 2] = mix(c[i + 2], b, k); } return g; }

// ---------------------------------------------------------------- moving, mirroring, merging
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _s = V();
export function put(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { _s.set(...(Array.isArray(s) ? s : [s, s, s])); g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s)); return g; }
// the same part for the other side of the body (x -> -x)
export function mirror(src) { const g = src.clone(), p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array; for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; } for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } return g; }
export function merge(list) { const l = list.flat(9).filter(Boolean); for (const g of l) { if (!g.index) throw new Error('merge: every part needs an index'); g.clearGroups(); } return l.length === 1 ? l[0] : mergeGeometries(l, false); }

// ---------------------------------------------------------------- shading painted into the geometry
const key = (x, y, z) => Math.round(x * 2000) + 32768 + (Math.round(y * 2000) + 32768) * 65536 + (Math.round(z * 2000) + 32768) * 4294967296;   // same place -> same number
// edge: how much raised edges are lightened, crease: how much hollows are darkened, L: size (units) of the details that count
export function shade(g, { edge = 0.25, crease = 0.45, L = 0.1, blur = 1 } = {}) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array, N = p.length / 3, id = new Int32Array(N), map = new Map(); let m = 0;
  for (let i = 0; i < N; i++) { const h = key(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); let q = map.get(h); if (q === undefined) map.set(h, q = m++); id[i] = q; }
  let sum = new Float32Array(m); const cnt = new Float32Array(m), E = [];
  for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { const a = ix[t + e], b = ix[t + (e + 1) % 3], dx = p[b * 3] - p[a * 3], dy = p[b * 3 + 1] - p[a * 3 + 1], dz = p[b * 3 + 2] - p[a * 3 + 2], l2 = dx * dx + dy * dy + dz * dz; if (l2 < 1e-9) continue; const c = ((n[b * 3] - n[a * 3]) * dx + (n[b * 3 + 1] - n[a * 3 + 1]) * dy + (n[b * 3 + 2] - n[a * 3 + 2]) * dz) / Math.max(l2, L * L * 0.02), A = id[a], B = id[b]; sum[A] += c; cnt[A]++; sum[B] += c; cnt[B]++; E.push(A, B); }
  for (let i = 0; i < m; i++) if (cnt[i]) sum[i] = Math.max(-1.6, Math.min(1.6, (sum[i] / cnt[i]) * L));
  for (let r = 0; r < blur; r++) { const nx = sum.slice(), c2 = new Float32Array(m).fill(1); for (let e = 0; e < E.length; e += 2) { nx[E[e]] += sum[E[e + 1]]; c2[E[e]]++; nx[E[e + 1]] += sum[E[e]]; c2[E[e + 1]]++; } for (let i = 0; i < m; i++) nx[i] /= c2[i]; sum = nx; }
  const c = g.attributes.color.array; for (let i = 0; i < N; i++) { const k = sum[id[i]], f = k > 0 ? 1 + edge * Math.min(1, k) : 1 / (1 + crease * 1.6 * Math.min(1.2, -k)); c[i * 3] *= f; c[i * 3 + 1] *= f; c[i * 3 + 2] *= f; } return g;
}
// Darken a part where other parts sit close. boxes: [[cx, cy, cz, hx, hy, hz, round], ...] in the same space as the part (+ offset).
export function occlude(g, boxes, { at = [0, 0, 0], reach = 0.55, k = 0.9, min = 0.35, steps = 4, ground = null } = {}) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] + at[0], y = p[i + 1] + at[1], z = p[i + 2] + at[2]; let o = 0, w = 1;
    for (let s = 1; s <= steps; s++) {
      const h = reach * (s / steps) ** 1.4, X = x + n[i] * h, Y = y + n[i + 1] * h, Z = z + n[i + 2] * h; let d = ground === null ? 9 : Y - ground;
      for (const b of boxes) { const r = b[6] ?? 0.1, qx = Math.abs(X - b[0]) - b[3] + r, qy = Math.abs(Y - b[1]) - b[4] + r, qz = Math.abs(Z - b[2]) - b[5] + r, e = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; if (e < d) d = e; }
      o += w * Math.max(0, h - Math.max(0, d)) / h; w *= 0.72;
    }
    const f = Math.max(min, 1 - k * o / steps * 1.35); c[i] *= f; c[i + 1] *= f; c[i + 2] *= f;
  } return g;
}

// ---------------------------------------------------------------- rounded-rectangle rings
// Column template round a rounded rectangle. Angle a: direction (sin a, cos a) in (x, z), so 0 = front (+z), 90 deg = +x.
const TMPL = new Map();
function ringTemplate(cs, ss, open) {
  const id = cs + '_' + ss + '_' + open; if (TMPL.has(id)) return TMPL.get(id); const out = [], h = Math.max(1, Math.round(ss / 2)), H = PI / 2;
  const C = [[-1, -1, -PI], [-1, 1, -H], [1, 1, 0], [1, -1, H]], arc = (c) => { for (let i = 0; i <= cs; i++) out.push({ c, a: C[c][2] + H * i / cs }); }, side = (c, d, f0, f1, n, inc) => { for (let i = inc ? 0 : 1; i < n + (inc === 2 ? 1 : 0); i++) out.push({ c, d, a: C[c][2] + H, f: mix(f0, f1, i / n) }); };
  if (open) { out.push({ gap: 1, f: 0 }); for (let i = 1; i < h; i++) out.push({ gap: 1, f: i / h }); arc(2); side(2, 3, 0, 1, ss); arc(3); side(3, 0, 0, 1, ss); arc(0); side(0, 1, 0, 1, ss); arc(1); for (let i = h - 1; i >= 0; i--) out.push({ gap: -1, f: i / h }); }
  else { side(3, 0, 0.5, 1, h, 1); arc(0); side(0, 1, 0, 1, ss); arc(1); side(1, 2, 0, 1, ss); arc(2); side(2, 3, 0, 1, ss); arc(3); for (let i = 1; i <= h; i++) out.push({ c: 3, d: 0, a: PI, f: 0.5 * i / h }); }
  const r = { list: out, C }; TMPL.set(id, r); return r;
}
// one column of a ring -> [x, z, nx, nz]
function ringPoint(T, t, w, d, r, gap = 0) {
  r = Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4);
  if (t.gap) return [t.gap * mix(gap, w / 2 - r, t.f), d / 2, 0, 1];
  const C = T.C[t.c], nx = Math.sin(t.a), nz = Math.cos(t.a), x = C[0] * (w / 2 - r) + r * nx, z = C[1] * (d / 2 - r) + r * nz; if (t.d === undefined) return [x, z, nx, nz];
  const D = T.C[t.d], X = D[0] * (w / 2 - r) + r * nx, Z = D[1] * (d / 2 - r) + r * nz; return [mix(x, X, t.f), mix(z, Z, t.f), nx, nz];
}
// Smoothly resample a few key rings into `rows` rings (Catmull-Rom on every number they carry).
export function splineRings(keys, rows = 16) {
  const names = [...new Set(keys.flatMap((k) => Object.keys(k)))], full = keys.map((k) => ({ w: 1, d: 1, r: 0.12, x: 0, z: 0, rx: 0, rz: 0, ...k })), out = [], n = keys.length - 1, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.max(1e-6, Math.abs(full[i].y - full[i - 1].y))); const tot = L[n];
  for (let j = 0; j < rows; j++) { const s = tot * j / (rows - 1); let i = 0; while (i < n - 1 && s > L[i + 1]) i++; const t = clamp01((s - L[i]) / (L[i + 1] - L[i])), a = full[Math.max(0, i - 1)], b = full[i], c = full[i + 1], d = full[Math.min(n, i + 2)], R = {}; for (const q of new Set([...names, 'w', 'd', 'r', 'x', 'z', 'rx', 'rz'])) { if (q === 'y') { R.y = mix(b.y, c.y, t); continue; } const m1 = (c[q] - a[q]) * 0.5, m2 = (d[q] - b[q]) * 0.5, t2 = t * t, t3 = t2 * t, v = (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[q] + (t3 - t2) * m2, lo = Math.min(b[q], c[q]), hi = Math.max(b[q], c[q]), pad = (hi - lo) * 0.15; R[q] = Math.max(lo - pad, Math.min(hi + pad, v)); } out.push(R); } return out;
}
// Round off the two ends of a ring stack: b = bevel size.  Rings may run upward or downward.
export function bevel(rings, { start = 0.08, end = 0.08, n = 3 } = {}) {
  const out = [...rings], cap = (R, sgn, b) => { const l = []; for (let i = 0; i < n; i++) { const a = (i / n) * PI / 2, q = 1 - Math.sin(a), u = 1 - Math.cos(a); l.push({ ...R, y: R.y + sgn * b * (1 - u), w: R.w - 2 * b * q, d: R.d - 2 * b * q, r: Math.max(0.02, (R.r ?? 0.12) - b * q * 0.6) }); } return l; }, up = Math.sign(rings[rings.length - 1].y - rings[0].y) || 1;
  if (start) out.unshift(...cap(rings[0], -up, start)); if (end) out.push(...cap(rings[rings.length - 1], up, end).reverse()); return out;
}

// ---------------------------------------------------------------- cloth folds
// list: [{ a: [u, y], b: [u, y], w, h }]  u = place round the part (0 front, 0.25 = +x side, 0.5 back, -0.25 = -x side), y = height.
// Each fold is a soft roll of cloth above the line a-b with a sharp tuck under it.
export function folds(list) {
  return ({ u, y, per }) => {
    let s = 0;
    for (const f of list) {
      const w = f.w ?? 0.09, h = f.h ?? 0.04, ax = (f.b[0] - f.a[0]) * per, ay = f.b[1] - f.a[1], len = Math.hypot(ax, ay);
      let du = u - f.a[0]; du -= Math.round(du - (f.b[0] - f.a[0]) / 2);                                   // the short way round the part
      const px = du * per, py = y - f.a[1], t = (px * ax + py * ay) / (len * len); if (t < -0.35 || t > 1.35) continue;
      const d = ((ax * py - ay * px) / len) * (ax < 0 ? -1 : 1) + (f.bow ?? 0.05) * Math.sin(PI * clamp01(t)); if (Math.abs(d) > w * 4) continue;   // + = above the line
      s += h * smooth(-0.3, 0.22, t) * (1 - smooth(0.78, 1.3, t)) * (Math.exp(-(((d - w * 0.62) / (w * 0.78)) ** 2)) - 0.85 * Math.exp(-(((d + w * 0.3) / (w * 0.42)) ** 2)));
    } return s;
  };
}
// slow uneven waviness so big cloth panels are never perfectly flat
export const lumps = (amp = 0.015, f = 1, seed = 0) => ({ u, y }) => amp * (Math.sin(u * 25.1 * f + seed + y * 2.1) * Math.sin(y * 5.3 * f + seed * 1.7 + 0.6) + 0.5 * Math.sin(u * 12.57 * f - y * 7.1 * f + seed * 2.3));
export const both = (...fs) => (q) => fs.reduce((s, f) => s + f(q), 0);

// ---------------------------------------------------------------- loft and shell
const perimeter = (R) => { const r = Math.min(R.r ?? 0.12, R.w / 2, R.d / 2); return 2 * (R.w + R.d) - 8 * r + 2 * PI * r; };
function ringRows(rings, T, disp, gapOf) {
  const cols = T.list.length, rows = [];
  for (let j = 0; j < rings.length; j++) {
    const R = rings[j], per = perimeter(R), row = []; let acc = 0, last = null; const flat = T.list.map((t) => ringPoint(T, t, R.w, R.d, R.r ?? 0.12, gapOf ? gapOf(R) : 0)), len = flat.map((q) => { if (last) acc += Math.hypot(q[0] - last[0], q[1] - last[1]); last = q; return acc; });
    for (let k = 0; k < cols; k++) { const q = flat[k], u = gapOf ? (len[k] / acc) : len[k] / acc - 0.5; let x = q[0], z = q[1], y = R.y; if (disp) { const s = disp({ u: gapOf ? (u > 0.5 ? u - 1 : u) : u, y, x, z, nx: q[2], nz: q[3], per, j, k, cols, v: j / (rings.length - 1), R }); if (typeof s === 'number') { x += q[2] * s; z += q[3] * s; } else { x += q[2] * s[0]; z += q[3] * s[0]; y += s[1]; } } y += (R.rx || 0) * -z + (R.rz || 0) * x; row.push([x + (R.x || 0), y, z + (R.z || 0), len[k]]); } rows.push(row);
  } return rows;
}
// rings: [{ y, w, d, r, x, z, rx, rz }] from one end to the other.  cs/ss = segments per corner / per side.
export function loft(rings, { cs = 4, ss = 6, disp = null, caps = [true, true], capN = 2, color = 0xffffff, capColor = null, tex = 1.6 } = {}) {
  const T = ringTemplate(cs, ss, false), P = ringRows(rings, T, disp), up = rings[rings.length - 1].y > rings[0].y, g = grid(P, { wrap: true, flip: !up, color, uv: (j, k) => [P[j][k][3] / tex, P[j][k][1] / tex] }), parts = [g];
  const cap = (row, dir) => { const c = [0, 0, 0]; for (let k = 0; k < row.length - 1; k++) for (let i = 0; i < 3; i++) c[i] += row[k][i] / (row.length - 1); const R2 = [row.map(() => c), ...(capN > 1 ? [row.map((p) => [mix(c[0], p[0], 0.6), mix(c[1], p[1], 0.6), mix(c[2], p[2], 0.6)])] : []), row]; const q = grid(R2, { wrap: true, flip: dir > 0, color: capColor ?? color, uv: (j, k) => [R2[j][k][0] / tex, R2[j][k][2] / tex] }), n = q.attributes.normal.array; for (let i = 0; i < n.length; i += 3) { n[i] = 0; n[i + 1] = dir; n[i + 2] = 0; } return q; };
  if (caps[0]) parts.push(cap(P[0], up ? -1 : 1)); if (caps[1]) parts.push(cap(P[P.length - 1], up ? 1 : -1)); const out = parts.length > 1 ? merge(parts) : g; out.userData.rows = P; return out;
}
// Open at the front, with thickness: gap(R) = half width of the opening.  The two front edges and the hem fold inward.
export function shell(rings, { cs = 4, ss = 8, disp = null, gap = () => 0.35, t = 0.07, lip = 0.14, color = 0xffffff, tex = 1.6 } = {}) {
  const T = ringTemplate(cs, ss, true), O = ringRows(rings, T, disp, gap), I = ringRows(rings.map((R) => ({ ...R, w: R.w - 2 * t, d: R.d - 2 * t, r: Math.max(0.03, (R.r ?? 0.12) - t) })), T, disp, gap), n = O[0].length - 1;
  const rows = O.map((o, j) => { const q = I[j], m = (a, b, s) => { const e = [0, 1, 2].map((i) => (a[i] + b[i]) / 2); e[0] -= s * t * 0.5; return e; }, tuck = (p, s) => [p[0] + s * lip, p[1], p[2] - 0.01]; return [tuck(q[0], 1), q[0], m(o[0], q[0], 1), ...o, m(o[n], q[n], -1), q[n], tuck(q[n], -1)]; });
  const lo = rows[0].map((p, k) => { const o = O[0][Math.max(0, Math.min(n, k - 3))], q = I[0][Math.max(0, Math.min(n, k - 3))]; return [[q[0], q[1] + 0.12, q[2]], [q[0], q[1] - 0.005, q[2]], [(o[0] + q[0]) / 2, o[1] - t * 0.45, (o[2] + q[2]) / 2]]; }), hem = [0, 1, 2].map((i) => lo.map((c) => c[i])); const P = [...hem, ...rows];
  const g = grid(P, { color, uv: (j, k) => [k / 14, P[j][k][1] / tex] }); g.userData.rows = O; g.userData.open = true; return g;
}

// ---------------------------------------------------------------- sweep along a path
export const circle = (n = 8, a = 1, b = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * PI * 2; return [Math.sin(t) * a, Math.cos(t) * b]; });
// rounded flat bar: a = half width, b = half thickness
export const bar = (a = 1, b = 0.3, r = 0.1, n = 2) => { const o = [], c = [[a - r, b - r, 0], [a - r, -b + r, PI / 2], [-a + r, -b + r, PI], [-a + r, b - r, PI * 1.5]]; for (const [x, y, s] of c) for (let i = 0; i <= n; i++) { const t = s + i / n * PI / 2; o.push([x + Math.sin(t) * r, y + Math.cos(t) * r]); } o.push(o[0].slice()); return o; };
// path: Vector3[]; normal: Vector3[] (one per path point) or a Vector3 or fn(p, s); size: fn(s) -> [across, along normal]; sec = closed profile
export function sweep(path, { n = 20, sec = circle(8, 0.05, 0.05), normal = V(0, 0, 1), size = null, closed = false, caps = true, color = 0xffffff, tension = 0.5, tex = 1.6 } = {}) {
  const cv = new THREE.CatmullRomCurve3(path, closed, 'catmullrom', tension), nc = Array.isArray(normal) ? new THREE.CatmullRomCurve3(normal, closed, 'catmullrom', tension) : null, P = [], T = V(), N = V(), B = V(), p = V(); let len = 0; const L = [], prev = V();
  for (let j = 0; j <= n; j++) { const s = j / n; cv.getPoint(s, p); cv.getTangent(s, T); if (nc) nc.getPoint(s, N); else if (typeof normal === 'function') N.copy(normal(p, s)); else N.copy(normal); B.crossVectors(T, N).normalize(); N.crossVectors(B, T).normalize(); if (j) len += p.distanceTo(prev); prev.copy(p); L.push(len); const [a, b] = size ? size(s) : [1, 1]; P.push(sec.map(([u, v]) => [p.x + B.x * u * a + N.x * v * b, p.y + B.y * u * a + N.y * v * b, p.z + B.z * u * a + N.z * v * b])); }
  if (closed) P[n] = P[0].map((q) => q.slice()); const g = grid(P, { wrap: true, flip: false, color, uv: (j, k) => [k / sec.length * 0.6, L[j] / tex] }); if (!caps || closed) return orient(g);
  const cap = (row, end) => { const c = [0, 1, 2].map((i) => row.reduce((s, q, k) => s + (k < row.length - 1 ? q[i] : 0), 0) / (row.length - 1)); return grid([row.map(() => c), row], { wrap: true, flip: end, color, uv: () => [0, 0] }); };
  return orient(merge([g, cap(P[0], false), cap(P[n], true)]));
}
// Turn the whole geometry inside-out if its signed volume is negative (closed shapes only).
export function orient(g) { const p = g.attributes.position.array, ix = g.index.array, n = g.attributes.normal.array; let v = 0; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } if (v < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < n.length; i++) n[i] = -n[i]; } return g; }

// ---------------------------------------------------------------- curved panel with thickness
// fn(u, v) -> [x, y, z] for the outside face (u left-to-right 0..1, v bottom-to-top 0..1); it is thickened inward by t (number or fn(u, v)).
export function patch(fn, { nu = 12, nv = 12, t = 0.06, color = 0xffffff, round = 2 } = {}) {
  const O = []; for (let j = 0; j <= nv; j++) { const r = []; for (let i = 0; i <= nu; i++) r.push(fn(i / nu, j / nv)); O.push(r); } const g0 = grid(O), n = g0.attributes.normal.array, th = (i, j) => (typeof t === 'function' ? t(i / nu, j / nv) : t), at = (i, j, k) => { const q = (j * (nu + 1) + i) * 3, d = th(i, j) * k, p = O[j][i]; return [p[0] - n[q] * d, p[1] - n[q + 1] * d, p[2] - n[q + 2] * d]; };
  // wrap a closed tube of profiles: outer face, rounded edge, inner face; then close the top and bottom edges the same way
  const P = [], ring = (j, k0, k1) => { const r = []; for (let i = 0; i <= nu; i++) r.push(at(i, j, k0)); for (let q = 1; q < round; q++) { const a = at(nu, j, mix(k0, k1, q / round)), e = Math.sin(PI * q / round) * th(nu, j) * 0.4, m = O[j][nu], l = O[j][nu - 1], dl = Math.hypot(m[0] - l[0], m[1] - l[1], m[2] - l[2]) || 1; r.push(a.map((c, z) => c + (m[z] - l[z]) / dl * e)); } for (let i = nu; i >= 0; i--) r.push(at(i, j, k1)); for (let q = 1; q < round; q++) { const a = at(0, j, mix(k1, k0, q / round)), e = Math.sin(PI * q / round) * th(0, j) * 0.4, m = O[j][0], l = O[j][1], dl = Math.hypot(m[0] - l[0], m[1] - l[1], m[2] - l[2]) || 1; r.push(a.map((c, z) => c + (m[z] - l[z]) / dl * e)); } r.push(r[0].slice()); return r; };
  P.push(ring(0, 0.5, 0.5)); for (let j = 0; j <= nv; j++) P.push(ring(j, 0, 1)); P.push(ring(nv, 0.5, 0.5)); return orient(grid(P, { wrap: true, color }));
}

// ---------------------------------------------------------------- hair
// One lock: pts = centre line from root to tip; out(p) = outward direction; w = widest half width, h = thickness.
// grooves = number of strand grooves carved along it; the root is dark, the crown of the bend catches light.
export function lock(pts, { w = 0.2, h = 0.12, out, n = 9, m = 8, grooves = 3, color = 0x2a1d19, hi = 0x4a3830, root = 0.45, full = 0.35, tip = 1.7, curl = 0, seed = 1, start = 0.55 } = {}) {
  const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), P = [], T = V(), N = V(), B = V(), p = V(), q = V(), W = (s) => w * (s < full ? mix(start, 1, Math.sin(clamp01(s / full) * PI / 2)) : Math.pow(Math.max(0, 1 - ((s - full) / (1 - full)) ** tip), 0.85));
  for (let j = 0; j <= n; j++) { const s = j / n, u = Math.pow(s, 0.92); cv.getPoint(u, p); cv.getTangent(u, T); N.copy(out(p, u)); B.crossVectors(T, N).normalize(); N.crossVectors(B, T).normalize(); if (curl) { const a = curl * (u - 0.2); q.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); B.crossVectors(T, q).normalize(); N.copy(q); } const a = Math.max(1e-4, W(u)), b = h * Math.min(0.35 + 0.65 * a / w, 2.6 * a / w) * (1 - 0.35 * u), r = []; const deep = smooth(0, 0.18, u) * (1 - smooth(0.72, 1, u));
    for (let i = 0; i <= m; i++) { const x = (i / m) * 2 - 1, prof = Math.pow(Math.max(0, 1 - x * x), 0.62), gr = deep * 0.24 * (Math.cos((x + 0.13 * Math.sin(seed)) * PI * grooves) - 0.6) * (1 - x * x * 0.7); const e = b * (prof * (1 + gr)); r.push([p.x - B.x * x * a + N.x * e, p.y - B.y * x * a + N.y * e, p.z - B.z * x * a + N.z * e]); }
    const iy = -b * 0.35; r.push([p.x + B.x * -a * 0.55 + N.x * iy, p.y + B.y * -a * 0.55 + N.y * iy, p.z + B.z * -a * 0.55 + N.z * iy], [p.x + B.x * a * 0.55 + N.x * iy, p.y + B.y * a * 0.55 + N.y * iy, p.z + B.z * a * 0.55 + N.z * iy], r[0].slice()); P.push(r); }
  const g = orient(grid(P, { wrap: true, color, uv: (j, k) => [k / m * 0.5 + seed * 0.13, j / n * 0.9] })), c = g.attributes.color.array, nk = P[0].length, C = new THREE.Color(color), H = new THREE.Color(hi);
  for (let j = 0; j <= n; j++) for (let k = 0; k < nk; k++) { const s = j / n, x = k <= m ? (k / m) * 2 - 1 : 0, inner = k > m && k < nk - 1, gro = k <= m ? 0.5 + 0.5 * Math.cos((x + 0.13 * Math.sin(seed)) * PI * grooves) : 0, band = Math.exp(-(((s - 0.42) / 0.2) ** 2)) * 0.55 + smooth(0.62, 1, s) * 0.55, l = inner ? 0.45 : mix(root, 1, smooth(0, 0.35, s)) * (0.72 + 0.4 * gro) * (1 - 0.32 * Math.abs(x) ** 3), k2 = inner ? 0 : band * (0.35 + 0.65 * gro), i = (j * nk + k) * 3; c[i] = mix(C.r, H.r, k2) * l; c[i + 1] = mix(C.g, H.g, k2) * l; c[i + 2] = mix(C.b, H.b, k2) * l; } return g;
}

// ---------------------------------------------------------------- small parts
export function invert(g) { const ix = g.index.array, n = g.attributes.normal.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < n.length; i++) n[i] = -n[i]; return g; }
// Rounded wheel lying along x: goes inside an elbow or knee so a bent joint shows cloth, not a gap.
export function joint(r = 0.47, len = 0.92, { b = 0.12, n = 18, color = 0xffffff } = {}) { const X = [[-len / 2, 0.001], [-len / 2, r - b * 1.4], [-len / 2, r - b], [-len / 2 + b * 0.3, r - b * 0.3], [-len / 2 + b, r], [0, r], [len / 2 - b, r], [len / 2 - b * 0.3, r - b * 0.3], [len / 2, r - b], [len / 2, r - b * 1.4], [len / 2, 0.001]]; return orient(grid(X.map(([x, q]) => Array.from({ length: n + 1 }, (_, k) => { const a = k / n * PI * 2; return [x, Math.sin(a) * q, Math.cos(a) * q]; })), { wrap: true, color })); }
export function rbox(w, h, d, r = 0.05, { seg = 2, color = 0xffffff, tex = 1.6 } = {}) { const g0 = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); g0.deleteAttribute('uv'); const g = mergeVertices(g0); g.clearGroups(); const p = g.attributes.position.array, n = g.attributes.normal.array, uv = new Float32Array(p.length / 3 * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); for (let i = 0; i < uv.length / 2; i++) { const a = Math.abs(n[i * 3]), b = Math.abs(n[i * 3 + 1]), c = Math.abs(n[i * 3 + 2]); if (a > b && a > c) { uv[i * 2] = p[i * 3 + 2] / tex; uv[i * 2 + 1] = p[i * 3 + 1] / tex; } else if (b > c) { uv[i * 2] = p[i * 3] / tex; uv[i * 2 + 1] = p[i * 3 + 2] / tex; } else { uv[i * 2] = p[i * 3] / tex; uv[i * 2 + 1] = p[i * 3 + 1] / tex; } } return paint(g, color); }
export function chip(w, h, d, { color = 0xffffff } = {}) { return paint(new THREE.BoxGeometry(w, h, d), color); }                       // tiny parts: 12 triangles
export function ball(r = 0.1, { color = 0xffffff, n = 10, s = 1 } = {}) { const g = new THREE.SphereGeometry(r, n, Math.max(4, Math.round(n * 0.7))); if (s !== 1) g.scale(...s); return paint(g, color); }
export function tube(r0, r1, h, { color = 0xffffff, n = 10 } = {}) { return paint(new THREE.CylinderGeometry(r0, r1, h, n), color); }
export function ringGeo(R, r, { color = 0xffffff, n = 24, m = 8, arc = PI * 2 } = {}) { return paint(new THREE.TorusGeometry(R, r, m, n, arc), color); }
const _x = V(), _y = V(), _z = V();
// place a part so that its y axis runs along `dir` and its z axis faces `nor`
export function aim(g, at, dir, nor) { _y.copy(dir).normalize(); _x.crossVectors(_y, nor).normalize(); _z.crossVectors(_x, _y).normalize(); g.applyMatrix4(_m.makeBasis(_x, _y, _z).setPosition(at)); return g; }
// sewn dashes along a line: pts Vector3[], nor Vector3[] or fn(p)
export function stitches(pts, nor, { dash = 0.055, gap = 0.045, w = 0.018, h = 0.012, color = 0xe8e8ee, lift = 0.004, closed = false } = {}) {
  const cv = new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.3), nc = Array.isArray(nor) ? new THREE.CatmullRomCurve3(nor, closed, 'catmullrom', 0.3) : null, L = cv.getLength(), n = Math.max(1, Math.round(L / (dash + gap))), l = []; for (let i = 0; i < n; i++) { const s = (i + 0.5) / n, p = cv.getPointAt(s), t = cv.getTangentAt(s), q = nc ? nc.getPoint(cv.getUtoTmapping(s)).normalize() : nor(p); l.push(aim(chip(w, dash, h, { color }), p.clone().addScaledVector(q, lift), t, q)); } return merge(l);
}
export function beads(pts, { r = 0.02, step = 0.05, color = 0xffffff, closed = false, n = 6 } = {}) { const cv = new THREE.CatmullRomCurve3(pts, closed), L = cv.getLength(), c = Math.max(1, Math.round(L / step)), l = []; for (let i = 0; i <= c; i++) { const p = cv.getPointAt(i / c); l.push(put(ball(r, { color, n }), p.x, p.y, p.z)); } return merge(l); }
// a point on a loft's / shell's surface: u = place round it (0 front, 0.25 = +x, ±0.5 back), y = height -> { p, n }
export function onSurface(g, u, y, lift = 0) {
  const R = g.userData.rows, up = R[R.length - 1][0][1] > R[0][0][1]; let j = 0; while (j < R.length - 2 && (up ? R[j + 1][0][1] < y : R[j + 1][0][1] > y)) j++; const a = R[j], b = R[j + 1], f = clamp01((y - a[0][1]) / ((b[0][1] - a[0][1]) || 1)), T = (row, w) => { const L = row[row.length - 1][3], want = (((g.userData.open ? w : w + 0.5) % 1) + 1) % 1 * L; let k = 0; while (k < row.length - 2 && row[k + 1][3] < want) k++; const q = clamp01((want - row[k][3]) / ((row[k + 1][3] - row[k][3]) || 1)); return [0, 1, 2].map((i) => mix(row[k][i], row[k + 1][i], q)); }, S = (w) => { const p = T(a, w), q = T(b, w); return p.map((c, i) => mix(c, q[i], f)); };
  const p = S(u), l = S(u - 0.012), r = S(u + 0.012), A = T(a, u), B = T(b, u), s = up ? 1 : -1, t1 = V(r[0] - l[0], r[1] - l[1], r[2] - l[2]), t2 = V((B[0] - A[0]) * s, (B[1] - A[1]) * s, (B[2] - A[2]) * s), n = t1.cross(t2).normalize(); return { p: V(...p).addScaledVector(n, lift), n };
}
// stitches that follow a surface: way = [[u, y], ...]
export function seam(g, way, o = {}) { const S = []; for (let i = 0; i < way.length - 1; i++) { const m = Math.max(2, Math.round(Math.hypot((way[i + 1][0] - way[i][0]) * 4, way[i + 1][1] - way[i][1]) / 0.08)); for (let k = i ? 1 : 0; k <= m; k++) S.push(onSurface(g, mix(way[i][0], way[i + 1][0], k / m), mix(way[i][1], way[i + 1][1], k / m))); } return stitches(S.map((s) => s.p), S.map((s) => s.n), o); }
// a raised cord (piping) that follows a surface
export function piping(g, way, { r = 0.018, color = 0x3a3a44, n = 4, lift = 0 } = {}) { const S = []; for (let i = 0; i < way.length - 1; i++) { const m = Math.max(2, Math.round(Math.hypot((way[i + 1][0] - way[i][0]) * 4, way[i + 1][1] - way[i][1]) / 0.07)); for (let k = i ? 1 : 0; k <= m; k++) S.push(onSurface(g, mix(way[i][0], way[i + 1][0], k / m), mix(way[i][1], way[i + 1][1], k / m), lift)); } return sweep(S.map((s) => s.p), { n: S.length * 2, sec: circle(n, r, r), normal: S.map((s) => s.n), color }); }

// ---------------------------------------------------------------- materials
// MeshStandardMaterial + a soft light on grazing edges, so black clothes stay readable against a dark set.
export class SculptMaterial extends THREE.MeshStandardMaterial {
  constructor(p = {}) { const { rim = 0.3, ...rest } = p; super(rest); this.rim = rim; this.onBeforeCompile = (s) => { s.uniforms.uRim = { value: this.rim }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRim;').replace('#include <opaque_fragment>', 'outgoingLight += irradiance * RECIPROCAL_PI * uRim * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);\n#include <opaque_fragment>'); }; this.customProgramCacheKey = () => 'sculpt'; }
  copy(s) { super.copy(s); this.rim = s.rim; return this; }
}
let _cloth = null, _env = null;
// soft hand-painted cloudiness plus a fine weave; multiplies the painted colours
export function clothMap() {
  if (_cloth) return _cloth; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), r = rng(77), lat = (n) => { const a = Array.from({ length: n * n }, () => r()); return (x, y) => { const X = x / N * n, Y = y / N * n, i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, s = f * f * (3 - 2 * f), t = h * h * (3 - 2 * h), q = (u, v) => a[(v % n) * n + (u % n)]; return mix(mix(q(i, j), q(i + 1, j), s), mix(q(i, j + 1), q(i + 1, j + 1), s), t); }; }, A = lat(4), B = lat(9), C = lat(21);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cl = A(x, y) * 0.5 + B(x, y) * 0.32 + C(x, y) * 0.18 - 0.5, wv = ((x + y) % 4 < 2 ? 1 : -1) * 2.2 + (r() - 0.5) * 9, v = 238 + cl * 44 + wv, i = (y * N + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.max(0, Math.min(255, v)); im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
  _cloth = new THREE.CanvasTexture(c); _cloth.wrapS = _cloth.wrapT = THREE.RepeatWrapping; _cloth.colorSpace = THREE.SRGBColorSpace; _cloth.anisotropy = 2; return _cloth;
}
// little studio for metal to reflect (metal is black without one)
export function metalEnv() {
  if (_env) return _env; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); [[0, '#dfe9ff'], [0.38, '#8d9cc0'], [0.5, '#ffe2b8'], [0.56, '#5a5460'], [1, '#17171f']].forEach(([s, k]) => gr.addColorStop(s, k)); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); g.fillStyle = '#ffffff'; for (const [x, y, w, h] of [[24, 18, 40, 22], [150, 12, 56, 18], [96, 34, 14, 26]]) g.fillRect(x, y, w, h); g.fillStyle = 'rgba(12,12,20,0.8)'; for (const [x, y, w, h] of [[70, 40, 18, 34], [214, 36, 22, 40]]) g.fillRect(x, y, w, h);
  _env = new THREE.CanvasTexture(c); _env.mapping = THREE.EquirectangularReflectionMapping; _env.colorSpace = THREE.SRGBColorSpace; return _env;
}
const MATS = {};
// kinds: cloth (cotton), nylon (jacket, straps: a little shine), skin, hair, rubber, metal
export function material(kind = 'cloth') {
  if (MATS[kind]) return MATS[kind]; const o = { cloth: { roughness: 0.9, map: clothMap(), rim: 0.35 }, nylon: { roughness: 0.56, map: clothMap(), rim: 0.6 }, skin: { roughness: 0.62, rim: 0.35 }, hair: { roughness: 0.5, map: clothMap(), rim: 0.5 }, rubber: { roughness: 0.5, map: clothMap(), rim: 0.3 }, metal: { roughness: 0.28, metalness: 1, envMap: metalEnv(), envMapIntensity: 1.25, rim: 0.2 } }[kind];
  const m = new SculptMaterial({ color: 0xffffff, vertexColors: true, ...o }); m.name = 'sculpt-' + kind; return (MATS[kind] = m);
}

// ---------------------------------------------------------------- a character part = { material kind: geometry }
export class Part {
  constructor() { this.b = {}; }
  add(kind, ...geos) { (this.b[kind] ||= []).push(...geos.flat(9).filter(Boolean)); return this; }
  // finish: run a painter over every piece (e.g. occlusion), then merge per material
  done(fn = null) { const o = {}; for (const [k, l] of Object.entries(this.b)) { const g = merge(l); if (fn) fn(g, k); o[k] = g; } return o; }
}
export const mirrored = (part) => Object.fromEntries(Object.entries(part).map(([k, g]) => [k, mirror(g)]));
export function meshes(part, parent, { cast = true, mats = null } = {}) { const l = []; for (const [k, g] of Object.entries(part)) { const m = new THREE.Mesh(g, mats?.[k] ?? material(k)); m.castShadow = cast; m.receiveShadow = true; m.name = k; m.userData.body = true; parent.add(m); l.push(m); } return l; }   // userData.body: a part of the character himself, see fit() in lib/forms.js
