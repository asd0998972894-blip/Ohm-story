// TOON CARS: toy-like cars in metres (place them inside a WORLD-scaled set, or pass scale: WORLD on their own).
// Bodies are cut from a side outline with real wheel arches and rounded edges; windows, lights, doors and rims are separate
// crisp pieces. Everything uses plain-colour materials, one mesh per material, so sets may swap or merge them freely.
// type: 'sedan' | 'hatch' | 'pickup' | 'van' | 'taxi' | 'police'. Returns { group, wheels, length, update(t, { speed }) } -
// update spins the wheels; move car.group yourself (it faces +z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './stage.js';
import { mat } from './toonworld.js';

const PI = Math.PI, W = 1.85, RW = 0.38, mix = (a, b, t) => a + (b - a) * t;
const CAR_COLORS = [0xd83a3a, 0x3a6ad8, 0xf2c23a, 0x3ab86a, 0xe0e3e8, 0x2a2a34, 0xff8a3a, 0x8a5ad8];
// side outline, front = +z. hood/deck: heights of the bonnet and the boot; cab: [foot of the rear window, roof back, roof front, foot of the windscreen, roof height]; post: middle pillar
const KINDS = {
  sedan: { L: 4.4, nose: 0.86, hood: 1.08, deck: 1.06, cab: [-1.62, -1.02, 0.16, 0.98, 1.74], post: -0.36 },
  hatch: { L: 3.7, nose: 0.88, hood: 1.10, deck: 1.10, cab: [-1.76, -1.42, 0.16, 0.90, 1.80], post: -0.42 },
  van: { L: 4.8, nose: 0.98, hood: 1.20, deck: 1.22, cab: [-2.33, -2.22, 1.02, 1.72, 2.24], post: 0.02 },
  pickup: { L: 5.0, nose: 0.92, hood: 1.14, deck: 1.14, cab: [-0.52, -0.34, 0.54, 1.22, 1.80], post: null },
};
// a closed outline with rounded corners: points [x, y, radius]
function outline(pts) {
  const s = new THREE.Shape(), n = pts.length; pts.forEach(([x, y, r = 0], i) => {
    const [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n], la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y), ka = Math.min(0.48, r / la), kb = Math.min(0.48, r / lb), p = [mix(x, ax, ka), mix(y, ay, ka)], q = [mix(x, bx, kb), mix(y, by, kb)];
    i ? s.lineTo(...p) : s.moveTo(...p); if (r) s.quadraticCurveTo(x, y, ...q);
  }); s.closePath(); return s;
}
// the outline (z, y) pushed out across the car, centred on x, with rounded edges
function across(shape, width, b, shapeIt = null) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 5 }); g.rotateY(-PI / 2).translate(width / 2 - b, 0, 0); if (shapeIt) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, shapeIt(p.getX(i), p.getY(i), p.getZ(i))); }
  return toCreasedNormals(g, 0.75);
}
const clean = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); o.clearGroups(); return o; };
let WHEEL = null;
function wheelParts() {
  if (WHEEL) return WHEEL; const turn = (prof, seg) => new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, x)), seg), lay = (g) => g.rotateZ(-PI / 2);
  const tyre = lay(turn([[0.22, -0.11], [0.30, -0.125], [0.350, -0.115], [0.374, -0.085], [RW, -0.04], [RW, 0.04], [0.374, 0.085], [0.350, 0.115], [0.30, 0.125], [0.22, 0.11]], 28)), rim = [], back = [];
  for (const s of [1, -1]) { const side = (g) => (s < 0 ? g.rotateY(PI) : g); back.push(side(lay(new THREE.CylinderGeometry(0.235, 0.235, 0.02, 20)).translate(0.066, 0, 0))); rim.push(side(toCreasedNormals(lay(turn([[0.215, 0.080], [0.232, 0.122], [0.262, 0.126], [0.268, 0.108]], 28)), 0.6)), side(lay(new THREE.CylinderGeometry(0.052, 0.066, 0.05, 12)).translate(0.100, 0, 0))); for (let i = 0; i < 5; i++) rim.push(side(new RoundedBoxGeometry(0.035, 0.18, 0.062, 1, 0.012).translate(0.094, 0.135, 0).rotateX(i / 5 * PI * 2))); }
  return (WHEEL = { tyre: clean(tyre), rim: mergeGeometries(rim.map(clean)), back: mergeGeometries(back.map(clean)) });
}
const SHAPES = {};
function shapes(kind) {
  if (SHAPES[kind]) return SHAPES[kind]; const K = KINDS[kind], { L, nose, hood, deck, cab: [c0, c1, c2, c3, top], post } = K, F = L / 2, wz = L * 0.32, out = {}, put = (k, ...g) => (out[k] = out[k] || []).push(...g.map(clean));
  const RB = (w, h, d, x, y, z, r = 0.03, { rx = 0, ry = 0, rz = 0 } = {}) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.05, h / 2.05, d / 2.05)).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), both = (f) => [f(1), f(-1)], arch = (cz) => { const q = [], a = 0.10; for (let i = 0; i <= 12; i++) { const t = mix(PI + a, -a, i / 12); q.push([cz + Math.cos(t) * 0.47, RW + 0.01 + Math.sin(t) * 0.47]); } return q; };
  // body: bumper, bonnet, waist, boot; the wheel arches are part of the outline
  const base = 0.32, waist = Math.max(hood, deck) + 0.03, body = outline([[-F + 0.07, base, 0.06], ...arch(-wz), ...arch(wz), [F - 0.06, base, 0.06], [F, 0.52, 0.10], [F, nose - 0.04, 0.12], [F - 0.16, nose + 0.06, 0.16], [c3 + 0.06, hood, 0.30], [c0 - 0.02, deck, 0.18], [-F + 0.05, deck - 0.03, 0.12], [-F, 0.62, 0.16]]);
  const side = (y) => W / 2 * (1 - 0.05 * Math.max(0, (y - 0.72) / 0.4) ** 2); put('paint', across(body, W, 0.085, (x, y) => x * side(y) / (W / 2)));
  put('dark', new THREE.BoxGeometry(W - 0.52, 0.48, L - 0.35).translate(0, 0.52, 0), RB(W + 0.03, 0.13, 2 * wz - 1.02, 0, 0.375, 0, 0.05), RB(W - 0.06, 0.16, 0.16, 0, 0.42, F - 0.035, 0.05), RB(W - 0.06, 0.16, 0.16, 0, 0.42, -F + 0.035, 0.05));
  // cabin: leans in towards the roof
  const foot = Math.min(hood, deck) - 0.06, gw = W - 0.13, lean = (y) => 1 - 0.15 * Math.max(0, (y - foot) / (top - foot)), half = (y) => gw / 2 * lean(y), edge = (a, b, y) => mix(a, b, (y - foot) / (top - foot)), glassy = (pts, lift) => { const g = new THREE.ShapeGeometry(outline(pts), 4), p = g.attributes.position, q = g.attributes.normal, two = []; for (const s of [1, -1]) { const o = g.clone(), op = o.attributes.position; for (let i = 0; i < p.count; i++) op.setXYZ(i, s * (half(p.getY(i)) + lift), p.getY(i), p.getX(i)); if (s > 0) { const ix = o.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } o.computeVertexNormals(); two.push(o); } return two; };
  put('paint', across(outline([[c0, foot, 0.02], [c3, foot, 0.02], [c2, top, 0.17], [c1, top, 0.17]]), gw, 0.07, (x, y) => x * lean(y)));
  const y0 = waist + 0.035, y1 = top - 0.125, zb = (y, m) => edge(c0, c1, y) + m, zf = (y, m) => edge(c3, c2, y) - m, panes = post == null ? [[null, null]] : [[null, post - 0.045], [post + 0.045, null]];
  for (const [a, b] of panes) for (const [k, e, lift] of [['trim', 0.028, 0.006], ['glass', 0, 0.012]]) { const L0 = (y) => (a ?? zb(y, 0.15)) - e, R0 = (y) => (b ?? zf(y, 0.17)) + e, lo = y0 - e, hi = y1 + e; put(k, ...glassy([[L0(lo), lo, 0.06], [R0(lo), lo, 0.06], [R0(hi), hi, 0.07], [L0(hi), hi, 0.07]], lift)); if (k === 'glass') { const m = mix(L0((lo + hi) / 2), R0((lo + hi) / 2), 0.58), h = hi - lo; for (const [o, w] of [[0, 0.085], [0.13, 0.035]]) put('shine', ...glassy([[m + o - 0.10, lo + 0.03], [m + o - 0.10 + w, lo + 0.03], [m + o + 0.10 + w, lo + h - 0.03], [m + o + 0.10, lo + h - 0.03]], 0.016)); } }
  // windscreen and rear window lie on the sloped ends of the cabin
  const screen = (za, zt, dir) => { const len = Math.hypot(zt - za, top - foot), uy = (top - foot) / len, uz = (zt - za) / len, n = [0, -uz * dir, uy * dir], P = (u, v, l) => { const y = foot + uy * v; return [u * lean(y) , y + n[1] * l, za + uz * v + n[2] * l]; }, sheet = (pts, l) => { const g = new THREE.ShapeGeometry(outline(pts), 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...P(p.getX(i), p.getY(i), l)); if (dir < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } g.computeVertexNormals(); return g; }, v0 = (waist - foot) / uy + 0.03, v1 = len - 0.115, w = gw / 2 - 0.12;
    for (const [k, e, l] of [['trim', 0.028, 0.006], ['glass', 0, 0.012]]) put(k, sheet([[-w - e, v0 - e, 0.07], [w + e, v0 - e, 0.07], [w + e, v1 + e, 0.07], [-w - e, v1 + e, 0.07]], l)); for (const [o, q] of [[0, 0.13], [0.20, 0.05]]) put('shine', sheet([[-w * 0.55 + o, v0 + 0.03], [-w * 0.55 + o + q, v0 + 0.03], [-w * 0.30 + o + q, v1 - 0.03], [-w * 0.30 + o, v1 - 0.03]], 0.016)); };
  screen(c3, c2, 1); if (kind !== 'van') screen(c0, c1, -1); else put('glass', RB(0.52, 0.42, 0.02, 0.36, 1.72, c0 + 0.035, 0.008), RB(0.52, 0.42, 0.02, -0.36, 1.72, c0 + 0.035, 0.008));
  // door gaps, handles, mirrors, front and rear details
  const X = W / 2 + 0.001, gaps = post == null ? [c3 - 0.30, c0 + 0.14] : kind === 'van' ? [c3 - 0.42, post, post - 1.35] : [c3 - 0.30, post, c0 + 0.42]; for (const z of gaps) put('trim', ...both((s) => { const h = waist - 0.55, g = new THREE.BoxGeometry(0.014, h, 0.020, 1, 6, 1).translate(0, 0.475 + h / 2, z), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, s * side(p.getY(i)) + p.getX(i)); return g; })); put('trim', ...both((s) => new THREE.BoxGeometry(0.010, 0.020, gaps[0] - gaps[gaps.length - 1]).translate(s * X, 0.475, (gaps[0] + gaps[gaps.length - 1]) / 2)));
  for (const z of gaps.slice(1)) put('chrome', ...both((s) => RB(0.040, 0.045, 0.19, s * (X + 0.004), waist - 0.15, z + 0.17, 0.016)));
  put('paint', ...both((s) => RB(0.13, 0.16, 0.13, s * (W / 2 + 0.045), waist + 0.10, c3 - 0.24, 0.05))); put('dark', ...both((s) => RB(0.10, 0.05, 0.06, s * (W / 2 - 0.05), waist + 0.05, c3 - 0.24, 0.02)));
  const ly = nose - 0.12; put('dark', RB(0.86, 0.23, 0.08, 0, ly - 0.03, F - 0.012, 0.04), ...both((s) => RB(0.47, 0.27, 0.08, s * 0.62, ly, F - 0.030, 0.06)), ...both((s) => RB(0.40, 0.27, 0.08, s * 0.66, 0.84, -F + 0.028, 0.06))); for (const d of [-0.055, 0.0, 0.055]) put('chrome', RB(0.76, 0.024, 0.05, 0, ly - 0.03 + d, F + 0.012, 0.01));
  put('chrome', RB(0.46, 0.14, 0.03, 0, 0.44, F + 0.052, 0.012), RB(0.46, 0.14, 0.03, 0, 0.66, -F - 0.004, 0.012)); put('head', ...both((s) => RB(0.38, 0.19, 0.09, s * 0.62, ly, F - 0.008, 0.05))); put('tail', ...both((s) => RB(0.31, 0.19, 0.08, s * 0.66, 0.84, -F + 0.010, 0.05)));
  if (kind === 'pickup') { put('dark', RB(W - 0.34, 0.06, F + c0 - 0.22, 0, deck + 0.012, (-F + c0) / 2 - 0.02, 0.025)); put('paint', ...both((s) => RB(0.10, 0.09, F + c0 - 0.12, s * (W / 2 - 0.13), deck + 0.03, (-F + c0) / 2 - 0.01, 0.04))); for (const z of [0.30, 0.55, 0.80]) put('trim', RB(W - 0.40, 0.012, 0.018, 0, deck + 0.045, -F + z * 2.0, 0.004)); }
  if (kind === 'van') put('chrome', ...both((s) => RB(0.030, 0.030, 2.5, s * (W / 2 + 0.002), waist - 0.02, -0.72, 0.01)));
  for (const k in out) out[k] = mergeGeometries(out[k].map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
  return (SHAPES[kind] = { ...K, waist, wz, parts: out });
}

export function car(scene, { x = 0, z = 0, ry = 0, type = 'sedan', color, mode = 'day', scale = 1, seed = 1 } = {}) {
  const r = rng(seed); color = color ?? (type === 'taxi' ? 0xf2c23a : type === 'police' ? 0xe2e5ea : CAR_COLORS[Math.floor(r() * CAR_COLORS.length)]);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(scale);
  const night = mode === 'night', dark = mat(0x1d1d24, { rough: 0.72 }), M = {
    paint: new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.12 }), glass: new THREE.MeshStandardMaterial({ color: 0x24384f, roughness: 0.12, metalness: 0.25 }), shine: new THREE.MeshStandardMaterial({ color: 0x5f86ac, roughness: 0.3 }),
    dark, trim: mat(0x101014, { rough: 0.6 }), chrome: mat(0xc8ccd4, { rough: 0.25 }), head: mat(0xfff6dc, { emissive: 0xfff2c8, ei: night ? 3 : 0.35 }), tail: mat(0x9c1414, { emissive: 0xff2020, ei: night ? 2.5 : 0.35 }) };
  const S = shapes(KINDS[type] ? type : 'sedan'), add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, RB = (w, h, d, px, py, pz, q = 0.04) => new RoundedBoxGeometry(w, h, d, 2, q).translate(px, py, pz);
  for (const k in S.parts) add(S.parts[k], M[k]);
  const top = S.cab[4], mid = (S.cab[1] + S.cab[2]) / 2;
  if (type === 'taxi') { add(RB(0.66, 0.05, 0.30, 0, top + 0.02, mid, 0.02), dark); add(RB(0.58, 0.20, 0.24, 0, top + 0.13, mid, 0.06), mat(0xffee88, { emissive: 0xffd040, ei: night ? 2 : 0.5 })); }
  if (type === 'police') { add(RB(1.24, 0.05, 0.30, 0, top + 0.02, mid, 0.02), dark); add(RB(0.52, 0.16, 0.26, -0.32, top + 0.11, mid, 0.06), mat(0x200000, { emissive: 0xff2020, ei: 2.5 })); add(RB(0.52, 0.16, 0.26, 0.32, top + 0.11, mid, 0.06), mat(0x000020, { emissive: 0x2060ff, ei: 2.5 }));
    for (const s of [1, -1]) add(RB(0.012, S.waist - 0.60, S.cab[3] - S.cab[0] - 0.75, s * (W / 2 - 0.0015), (S.waist + 0.46) / 2 - 0.01, (S.cab[3] + S.cab[0]) / 2 + 0.06, 0.005), mat(0x1a1a2a, { rough: 0.4 })); }
  const wheels = [], T = wheelParts(); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new THREE.Group(); w.position.set(sx * (W / 2 - 0.105), RW, sz * S.wz); for (const [k, m] of [['tyre', dark], ['back', M.trim], ['rim', M.chrome]]) { const o = new THREE.Mesh(T[k], m); o.castShadow = k === 'tyre'; o.receiveShadow = true; w.add(o); } g.add(w); wheels.push(w); }
  scene.add(g);
  return { group: g, wheels, length: S.L, update(t, { speed = 0 } = {}) { for (const w of wheels) w.rotation.x = (t * speed) / RW; } };
}
