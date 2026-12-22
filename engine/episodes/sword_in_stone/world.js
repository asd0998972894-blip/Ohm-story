// World of "ดาบที่ไม่มีใครดึงออก": the castle town, the rocky hill that hides the dragon, the sword, crown, sign, clouds,
// and one mood control (day / storm / night / sunset) that can blend at any time.
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { rng } from '../../lib/stage.js';
import { clamp01, lerp, ease } from '../../lib/actions.js';
import { facet } from '../../lib/dragon.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, emissive: o.em ?? 0, emissiveIntensity: o.ei ?? 1, flatShading: o.flat ?? false, side: o.side ?? THREE.FrontSide });
const vcol = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// ------------------------------------------------------------------ hill shape
export const HILL = { rx: 17.5, rz: 15.5, h: 9.4, cz: -0.5 };
const hn = T.createNoise2D(7);
const rhoOf = (x, z) => { const a = Math.atan2(z - HILL.cz, x); return Math.hypot(x / HILL.rx, (z - HILL.cz) / HILL.rz) / (1 + 0.07 * hn(Math.cos(a) * 1.3, Math.sin(a) * 1.3)); };
export function hillY(x, z) { const p = rhoOf(x, z); if (p >= 1) return 0; return HILL.h * (1 - p ** 3.2) ** 0.6 + hn(x * 0.22, z * 0.22) * 0.55 * clamp01((p - 0.42) / 0.2); }
// the sword: where it enters the hill and how it leans (25 degrees to the right)
export const SWORD = { base: V(0, 9.4, 0), axis: V(Math.sin(0.44), Math.cos(0.44), 0), grip: 3.35, deep: 2.25 };

// break a triangle soup into n chunks with thickness; every chunk is its own mesh, centred on itself
function shatter(geo, n, { seed = 1, inward, first = [], sideColor = 0x8a6a48 }) {
  const p = geo.attributes.position, c = geo.attributes.color, N = p.count / 3, r = rng(seed), cen = [], v = (i) => V().fromBufferAttribute(p, i);
  for (let t = 0; t < N; t++) cen.push(v(t * 3).add(v(t * 3 + 1)).add(v(t * 3 + 2)).multiplyScalar(1 / 3));
  const seeds = first.map((f) => f.clone()); if (!seeds.length) seeds.push(cen[Math.floor(r() * N)].clone());
  const dist = cen.map((q) => Math.min(...seeds.map((s) => s.distanceTo(q))));
  while (seeds.length < n) { let b = 0; for (let t = 1; t < N; t++) if (dist[t] * (0.75 + 0.25 * r()) > dist[b]) b = t; seeds.push(cen[b].clone()); cen.forEach((q, t) => { dist[t] = Math.min(dist[t], q.distanceTo(cen[b])); }); }
  const groups = seeds.map(() => []); cen.forEach((q, t) => { let b = 0, bd = 1e9; seeds.forEach((s, i) => { const d = s.distanceTo(q); if (d < bd) { bd = d; b = i; } }); groups[b].push(t); });
  const key = (q) => `${Math.round(q.x * 40)},${Math.round(q.y * 40)},${Math.round(q.z * 40)}`, sc = new THREE.Color(sideColor), out = [];
  groups.forEach((tris) => {
    if (!tris.length) return;
    const pos = [], col = [], edges = new Map(), mid = V();
    const push = (q, k) => { pos.push(q.x, q.y, q.z); col.push(...k); };
    for (const t of tris) {
      const q = [v(t * 3), v(t * 3 + 1), v(t * 3 + 2)], k = [c.getX(t * 3), c.getY(t * 3), c.getZ(t * 3)]; q.forEach((x) => { push(x, k); mid.add(x); });
      const inn = q.map((x) => inward(x)); [inn[0], inn[2], inn[1]].forEach((x) => push(x, [sc.r * 0.7, sc.g * 0.7, sc.b * 0.7]));
      for (let i = 0; i < 3; i++) { const a = q[i], b = q[(i + 1) % 3], ka = key(a), kb = key(b), kk = ka < kb ? ka + '|' + kb : kb + '|' + ka; edges.has(kk) ? edges.set(kk, null) : edges.set(kk, [a, b]); }
    }
    mid.multiplyScalar(1 / (tris.length * 3));
    for (const e of edges.values()) if (e) { const [a, b] = e, ia = inward(a), ib = inward(b), k = [sc.r, sc.g, sc.b]; [a, ia, b, b, ia, ib].forEach((x) => push(x, k)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.translate(-mid.x, -mid.y, -mid.z); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, vcol); m.castShadow = m.receiveShadow = true; m.position.copy(mid);
    out.push({ mesh: m, home: mid.clone(), q0: new THREE.Quaternion(), r: g.boundingSphere.radius });
  });
  return out;
}
const ROCK = [0xaaa49a, 0x918b81, 0xbdb6a9, 0x9d978c], GRASS = [0x6fc24a, 0x86d25a, 0x5fb244], MOSS = [0x7db84a, 0x62a040];
const pick = (list, a, b, c) => list[Math.abs(Math.floor(Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 4375.5)) % list.length];
const rockPick = (grass = 0.8) => (x, y, z, nx, ny) => (ny > grass ? pick(GRASS, x, y, z) : ny > grass - 0.22 && Math.sin(x * 1.7 + z * 2.1) > 0.1 ? pick(MOSS, x, y, z) : pick(ROCK, x, y, z));
export function boulderGeo(seed, sx, sy, sz, det = 2, rough = 0.16) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, n = T.createNoise2D(seed + 11);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + rough * (n(x * 1.6 + seed, y * 1.6 + z) + 0.5 * n(z * 3.1, x * 3.1 + y * 2)); p.setXYZ(i, x * k * sx, y * k * sy, z * k * sz); }
  return facet(g, rockPick(0.72), { seed, jitter: 0.05, rock: false });
}

function buildHill(scene) {
  const g = new THREE.Group(); scene.add(g);
  const pieces = [], r = rng(21);
  // dome
  const rhos = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.79, 0.87, 0.93, 0.97, 1.0], AN = 42, grid = [];
  rhos.forEach((q, i) => { grid.push(Array.from({ length: AN }, (_, j) => { const jit = i && i < rhos.length - 1 ? 0.6 : 0, a = ((j + (i % 2) * 0.5 + (r() - 0.5) * jit) / AN) * Math.PI * 2, k = q + (r() - 0.5) * 0.045 * (jit ? 1 : 0), n = 1 + 0.07 * hn(Math.cos(a) * 1.3, Math.sin(a) * 1.3), x = Math.cos(a) * HILL.rx * k * n, z = HILL.cz + Math.sin(a) * HILL.rz * k * n; return V(x, i === rhos.length - 1 ? -0.5 : hillY(x, z), z); })); });
  const soup = []; const tri = (a, b, c) => soup.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < rhos.length - 1; i++) for (let j = 0; j < AN; j++) { const k = (j + 1) % AN, a = grid[i][j], b = grid[i][k], c = grid[i + 1][j], d = grid[i + 1][k]; if (i === 0) { tri(V(0, HILL.h, HILL.cz), d, c); } else if (i % 2) { tri(a, b, c); tri(b, d, c); } else { tri(a, d, c); tri(a, b, d); } }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(soup, 3));
  const dome = facet(dg, (x, y, z, nx, ny) => (Math.hypot(x, z) < 2.2 + Math.sin(x * 3) * 0.5 ? pick([0xb98f5c, 0xa87f50, 0xc49b68], x, y, z) : rockPick(0.84)(x, y, z, nx, ny)), { seed: 3, jitter: 0.05, rock: false });
  const inDome = (q) => { const nx = q.x / HILL.rx ** 2, ny = (q.y + 1.5) / HILL.h ** 2, nz = (q.z - HILL.cz) / HILL.rz ** 2, L = Math.hypot(nx, ny, nz) || 1; return V(q.x - (nx / L) * 1.15, q.y - (ny / L) * 1.15, q.z - (nz / L) * 1.15); };
  pieces.push(...shatter(dome, 54, { seed: 5, inward: inDome, first: [V(0, 9.4, 0)] }).map((p) => ({ ...p, kind: 'dome' })));
  // boulder over the sleeping head (one chunk sits right over its eye)
  const HG = new THREE.Group(); HG.position.set(15.5, 0.9, 13.5); HG.rotation.y = 0.35; HG.updateMatrix();
  const hb = boulderGeo(4, 4.25, 3.9, 7.0, 4, 0.13); hb.translate(0, 0.7, 3.9); hb.applyMatrix4(HG.matrix);
  { const p = hb.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.4) p.setY(i, -0.4); }
  const hc = V(0, 0.6, 3.6).applyMatrix4(HG.matrix), eyeP = V(-2.6, 2.6, 4.6).applyMatrix4(HG.matrix);
  pieces.push(...shatter(hb, 17, { seed: 9, inward: (q) => q.clone().lerp(hc, 0.13), first: [eyeP] }).map((p, i) => ({ ...p, kind: i === 0 ? 'eye' : 'head' })));
  // rocks along the neck and the tail
  const loose = (x, y, z, s, seed, kind) => { const geo = boulderGeo(seed, s * (0.9 + r() * 0.4), s * (0.75 + r() * 0.3), s * (0.9 + r() * 0.4), 1, 0.2), m = new THREE.Mesh(geo, vcol); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.rotation.y = r() * 6; pieces.push({ mesh: m, home: m.position.clone(), q0: m.quaternion.clone(), r: s, kind }); };
  [[7.5, 2.6, 12.2, 3.6], [10.4, 2.2, 12.6, 3.3], [12.6, 1.8, 11.4, 3.2], [14.2, 1.6, 12.4, 3.0], [5.0, 2.2, 13.4, 2.8]].forEach((a, i) => loose(...a, 30 + i, 'neck'));
  [[-4, 2.4, -15.2, 3.4], [-8, 2.0, -15.6, 3.2], [-12, 1.7, -13.2, 3.0], [-15.2, 1.4, -9.4, 2.8], [-17.2, 1.2, -5.2, 2.5], [-18.4, 1.0, -1.0, 2.2], [-18.8, 0.8, 2.6, 1.9], [-18.6, 0.6, 5.6, 1.6]].forEach((a, i) => loose(...a, 50 + i, 'tail'));
  pieces.forEach((p) => g.add(p.mesh));
  // steps, grass and flowers ride on the nearest chunk
  const onPiece = (o, x, y, z) => { const q = V(x, y, z); let b = pieces[0], bd = 1e9; for (const p of pieces) { const d = p.home.distanceTo(q); if (d < bd) { bd = d; b = p; } } o.position.copy(q).sub(b.home); b.mesh.add(o); };
  for (let i = 0; i < 6; i++) { const k = i / 5, x = lerp(-8.4, -4.6, k), z = lerp(14.6, 6.4, k), s = new THREE.Mesh(boulderGeo(70 + i, 2.0, 0.6, 1.25, 1, 0.12), vcol); s.castShadow = s.receiveShadow = true; s.rotation.y = -0.35 + r() * 0.3; onPiece(s, x, hillY(x, z) + 0.15, z); }
  const blade = new THREE.ConeGeometry(0.13, 0.95, 3); blade.translate(0, 0.45, 0); const gm = std(0x6cc24c, { flat: true });
  const petal = std(0xfff4ec, { flat: true }), petal2 = std(0xff8fb0, { flat: true }), yolk = std(0xffc928);
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.28, q = Math.sqrt(r()) * 0.92, x = Math.cos(a) * HILL.rx * q, z = HILL.cz + Math.sin(a) * HILL.rz * q; if (Math.hypot(x, z) < 3 || (q > 0.5 && r() < 0.35)) continue;
    const tuft = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(blade, gm); b.rotation.set((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7); b.position.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4); b.scale.setScalar(0.7 + r() * 0.7); tuft.add(b); }
    if (i % 4 === 0) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), i % 8 ? petal : petal2); f.position.y = 0.95; f.scale.y = 0.6; const y = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), yolk); y.position.y = 1.08; tuft.add(f, y); }
    onPiece(tuft, x, hillY(x, z) - 0.05, z);
  }
  // sword slot in the ground
  const slot = new THREE.Mesh(new THREE.CircleGeometry(0.62, 12), new THREE.MeshBasicMaterial({ color: 0x1c120c })); slot.rotation.x = -Math.PI / 2; slot.scale.y = 0.5; onPiece(slot, 0.02, HILL.h + 0.03, 0);
  // ballistics: each chunk waits for its turn, jumps out and lands around the hill (never on Ohm's spot in front)
  const G = 27;
  for (const p of pieces) {
    const out = V(p.home.x, 0, p.home.z - HILL.cz); if (out.lengthSq() < 0.5) out.set(r() - 0.5, 0, r() - 0.5); out.normalize();
    p.delay = p.kind === 'eye' ? -1.4 : p.kind === 'head' ? 0.0 + r() * 0.35 : p.kind === 'neck' ? 0.1 + r() * 0.3 : p.kind === 'tail' ? 0.5 + r() * 0.5 : 0.15 + r() * 0.55 + (1 - Math.min(1, p.home.y / 9)) * 0.25;
    const sp = p.kind === 'eye' ? 1.5 : 7 + r() * 9; p.v = out.multiplyScalar(sp); p.v.y = p.kind === 'eye' ? 0.5 : 7 + r() * 8 + p.home.y * 0.35;
    p.rest = Math.max(0.15, p.r * 0.3); const disc = p.v.y ** 2 + 2 * G * Math.max(0, p.home.y - p.rest); p.land = (p.v.y + Math.sqrt(disc)) / G;
    p.lx = p.home.x + p.v.x * p.land; p.lz = p.home.z + p.v.z * p.land;
    if (p.lz > 12 && Math.abs(p.lx) < 13) { const want = (p.lx >= 0 ? 1 : -1) * (13 + r() * 9); p.v.x += (want - p.lx) / p.land; p.lx = want; }
    p.ax = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); p.spin = (2 + r() * 5) * (r() < 0.5 ? -1 : 1); p.fade = p.kind === 'eye' || (p.r < 2.6 ? r() < 0.75 : r() < 0.45); p.ph = r() * 10;
  }
  const q = new THREE.Quaternion();
  // tw = seconds since the hill starts to break (negative: whole), shake = trembling before it breaks, breathe = snoring
  function update(tw, { shake = 0, breathe = 0, t = 0, eye = null } = {}) {
    g.visible = true;
    for (const p of pieces) {
      const u = p.kind === 'eye' && eye !== null ? eye : tw - p.delay, m = p.mesh; m.visible = true; m.scale.setScalar(1);
      if (u <= 0) {
        const j = shake * 0.09, b = breathe * 0.018 * (p.kind === 'dome' ? 1 : 0.4);
        m.position.set(p.home.x * (1 + b) + Math.sin(t * 47 + p.ph) * j, p.home.y * (1 + b * 1.6) + Math.sin(t * 53 + p.ph * 2) * j, p.home.z * (1 + b) + Math.cos(t * 43 + p.ph) * j);
        m.quaternion.copy(p.q0); m.scale.set(1 + b, 1 + b * 1.6, 1 + b);
      } else {
        const k = Math.min(u, p.land); m.position.set(p.home.x + p.v.x * k, p.home.y + p.v.y * k - 0.5 * G * k * k, p.home.z + p.v.z * k);
        m.quaternion.copy(p.q0).premultiply(q.setFromAxisAngle(p.ax, p.spin * k));
        const after = u - p.land; if (p.fade && after > 0) { const s = 1 - clamp01(after / 0.7); m.scale.setScalar(Math.max(0.001, s)); m.visible = s > 0.01; }
      }
    }
  }
  update(-9);
  return { group: g, pieces, update, hide: () => { g.visible = false; } };
}

// ------------------------------------------------------------------ sword, crown, cushion, sign
export function buildSword(scene, { gem = 0x2ab8ff } = {}) {
  const g = new THREE.Group(); scene.add(g);                       // origin = middle of the grip, +y = towards the tip
  const steel = std(0xeaf2fb, { rough: 0.22, metal: 0.15, em: 0x9cc8ff, ei: 0.16, flat: true }), gold = std(0xf6c23c, { rough: 0.3, metal: 0.25, em: 0x7a4a00, ei: 0.25 }), wrap = std(0x7a2f2a, { rough: 0.8 }), gemM = std(gem, { rough: 0.1, em: gem, ei: 1.4 }), rune = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7fe6ff).multiplyScalar(1.5) });
  const W = 0.44, D = 0.13, rows = [[0.8, 1], [4.6, 0.92], [5.05, 0.72], [5.6, 0]], P = [];
  const ring = ([y, k]) => [V(W * k, y, 0), V(0, y, D * k), V(-W * k, y, 0), V(0, y, -D * k)];
  for (let i = 0; i < rows.length - 1; i++) { const a = ring(rows[i]), b = ring(rows[i + 1]); for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; for (const q of [a[j], b[k], b[j], a[j], a[k], b[k]]) P.push(q.x, q.y, q.z); } }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.computeVertexNormals();
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, par = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const bladeMesh = add(bg, new THREE.MeshStandardMaterial({ ...{}, color: 0xeaf2fb, roughness: 0.22, metalness: 0.15, emissive: 0x9cc8ff, emissiveIntensity: 0.16, flatShading: true, side: THREE.DoubleSide }));
  const runes = []; for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const m = add(i % 2 ? new THREE.BoxGeometry(0.16, 0.05, 0.02) : new THREE.OctahedronGeometry(0.075), rune, 0, 1.45 + i * 0.62, s * (D * 0.96)); m.castShadow = false; runes.push(m); }
  add(new THREE.BoxGeometry(1.7, 0.26, 0.42), gold, 0, 0.72, 0); for (const s of [1, -1]) { add(new THREE.CylinderGeometry(0.12, 0.2, 0.55, 6), gold, s * 0.95, 0.9, 0, 0, 0, -s * 0.55); add(new THREE.IcosahedronGeometry(0.17, 0), gold, s * 1.12, 1.15, 0); }
  add(new THREE.OctahedronGeometry(0.27), gemM, 0, 0.74, 0.16, 0, 0, 0).scale.set(1, 1, 0.7); add(new THREE.OctahedronGeometry(0.27), gemM, 0, 0.74, -0.16).scale.set(1, 1, 0.7);
  add(new THREE.CylinderGeometry(0.17, 0.19, 1.2, 8), wrap, 0, 0, 0); for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.19, 0.035, 5, 10), gold, 0, -0.42 + i * 0.28, 0, Math.PI / 2 + 0.25);
  add(new THREE.IcosahedronGeometry(0.3, 1), gold, 0, -0.78, 0); add(new THREE.OctahedronGeometry(0.17), gemM, 0, -0.78, 0.24);
  const up = V(0, 1, 0), dir = V();
  return {
    group: g, blade: bladeMesh, runes, gemM,
    // stuck in the hill, pulled out by s units along its own axis
    inHill(s = 0, wob = 0) { g.visible = true; dir.copy(SWORD.axis); if (wob) dir.applyAxisAngle(V(0, 0, 1), wob); g.position.copy(SWORD.base).addScaledVector(dir, SWORD.grip + s); g.quaternion.setFromUnitVectors(up, dir.clone().negate()); g.scale.setScalar(1); },
    // held in a hand group: blade points along the hand's +z (forward), or up when tilt = PI/2
    inHand(hand, tilt = 0, roll = 0) { g.visible = true; hand.updateWorldMatrix(true, false); const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2 - tilt, 0, roll, 'XYZ')); m.setPosition(0, -0.24, 0); m.premultiply(hand.matrixWorld); m.decompose(g.position, g.quaternion, g.scale); g.scale.setScalar(1); },
    at(p, q, s = 1) { g.visible = true; g.position.copy(p); g.quaternion.copy(q); g.scale.setScalar(s); },
    hide() { g.visible = false; },
  };
}
export function buildCrown(scene) {
  const g = new THREE.Group(); scene.add(g);
  const gold = std(0xffc93a, { rough: 0.28, metal: 0.3, em: 0x8a5200, ei: 0.3, side: THREE.DoubleSide });
  const s = new THREE.Shape(), n = 7, R = 0.78; // zig-zag band wrapped into a ring
  const pts = []; for (let i = 0; i < n; i++) { pts.push([i / n, 0.42], [(i + 0.5) / n, 0.98]); } pts.push([1, 0.42]);
  const P = [], ring = (u, y) => V(Math.sin(u * 6.2832) * R * (1 + y * 0.12), y, Math.cos(u * 6.2832) * R * (1 + y * 0.12));
  for (let i = 0; i < pts.length - 1; i++) { const [u0, h0] = pts[i], [u1, h1] = pts[i + 1]; for (const [a, b, c] of [[ring(u0, 0), ring(u1, 0), ring(u1, h1)], [ring(u0, 0), ring(u1, h1), ring(u0, h0)]]) P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.computeVertexNormals(); g.add(new THREE.Mesh(bg, gold));
  const t1 = new THREE.Mesh(new THREE.TorusGeometry(R, 0.075, 6, 28), gold); t1.rotation.x = Math.PI / 2; t1.position.y = 0.03; g.add(t1); const t2 = t1.clone(); t2.position.y = 0.36; t2.scale.setScalar(1.03); g.add(t2);
  for (let i = 0; i < n; i++) { const p = ring((i + 0.5) / n, 0.98), b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), gold); b.position.copy(p); g.add(b); const q = ring((i + 0.5) / n, 0.2), col = [0xff3a5a, 0x2ab8ff, 0x4ae07a][i % 3], gm = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), std(col, { rough: 0.1, em: col, ei: 0.7 })); gm.position.copy(q).multiplyScalar(1.03); gm.position.y = q.y; g.add(gm); }
  void s; shadow(g);
  const cushion = new THREE.Group(); scene.add(cushion); const red = std(0xb3203a, { rough: 0.85 });
  const cg = new THREE.SphereGeometry(1, 14, 8); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const f = (v) => Math.sign(v) * Math.abs(v) ** 0.45; p.setXYZ(i, f(p.getX(i)) * 1.25, p.getY(i) * 0.36, f(p.getZ(i)) * 1.05); } cg.computeVertexNormals(); } cushion.add(new THREE.Mesh(cg, red));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), gold); b.position.set(x * 1.2, 0, z * 1.0); cushion.add(b); } shadow(cushion);
  return { group: g, cushion };
}
function buildSign(scene) {
  const g = new THREE.Group(); scene.add(g); const wood = std(0x9a6a3e, { rough: 0.9, flat: true }), dark = std(0x6a4426, { rough: 0.9, flat: true });
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const x = c.getContext('2d'); x.fillStyle = '#d9b07a'; x.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#d2a76e' : '#dfb884'; x.fillRect(0, i * 128, 1024, 124); x.fillStyle = 'rgba(90,50,20,0.55)'; x.fillRect(0, i * 128 + 124, 1024, 4); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#4a2410'; x.font = 'bold 168px "Loma"'; x.fillText('ใครดึงออก', 512, 170); x.fillStyle = '#b3202a'; x.font = 'bold 176px "Loma"'; x.fillText('ได้เป็นราชา!', 512, 420);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.1, 0.35), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), wood]); board.position.y = 4.9; board.rotation.z = -0.03; g.add(board);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 7.2, 6), dark); p.position.set(s * 2.5, 3.3, -0.35); g.add(p); }
  return shadow(g);
}

// ------------------------------------------------------------------ moods
const C = (h) => new THREE.Color(h);
const mood = (o) => ({ ...o, top: C(o.top), hor: C(o.hor), cloud: C(o.cloud), cloudD: C(o.cloudD), hs: C(o.hs), hg: C(o.hg), kc: C(o.kc), rc: C(o.rc), fc: C(o.fc), fog: C(o.fog) });
export const MOODS = {
  day: mood({ top: 0x3f92f0, hor: 0xd6edff, cloud: 0xffffff, cloudD: 0xc4dcf2, cover: 0.4, swirl: 0.15, night: 0, hs: 0xd2ecff, hg: 0x7aa050, hi: 1.2, kc: 0xfff0d4, ki: 3.3, kp: [16, 30, 14], rc: 0xffffff, ri: 0.8, rp: [-10, 8, -14], fc: 0xa0c4ff, fi: 0.42, fog: 0xcfe6ff, fd: 0.0032, ex: 1.05, tint: [1.02, 1.0, 0.98], win: 0, lamp: 0.3 }),
  morning: mood({ top: 0x5aa6f4, hor: 0xffe6c4, cloud: 0xfff6ea, cloudD: 0xf0c8b0, cover: 0.42, swirl: 0.15, night: 0, hs: 0xe4ecff, hg: 0x8aa060, hi: 1.15, kc: 0xffe0b0, ki: 3.4, kp: [22, 20, 10], rc: 0xffe8d0, ri: 1.0, rp: [-10, 8, -14], fc: 0xb0c4ff, fi: 0.42, fog: 0xffe8d0, fd: 0.0036, ex: 1.06, tint: [1.04, 1.0, 0.95], win: 0, lamp: 0.3 }),
  storm: mood({ top: 0x1a1c3a, hor: 0x8a5a62, cloud: 0x6a6484, cloudD: 0x20203a, cover: 0.78, swirl: 0.8, night: 0, hs: 0xa8aedc, hg: 0x5a4a50, hi: 1.35, kc: 0xdfe2ff, ki: 3.3, kp: [-14, 26, 18], rc: 0xff7a4a, ri: 2.4, rp: [12, 8, -16], fc: 0x7a78a8, fi: 0.6, fog: 0x5a4c62, fd: 0.0046, ex: 1.18, tint: [1.0, 0.98, 1.02], win: 1.5, lamp: 1.6 }),
  night: mood({ top: 0x0c0f30, hor: 0x3c3f86, cloud: 0x7477bc, cloudD: 0x23275a, cover: 0.5, swirl: 0.5, night: 1, hs: 0xa4a6e0, hg: 0x2e2a3a, hi: 0.85, kc: 0xdfe4ff, ki: 2.1, kp: [-14, 26, 16], rc: 0xa07cff, ri: 2.0, rp: [12, 10, -16], fc: 0x6a6a90, fi: 0.45, fog: 0x2a2c5a, fd: 0.0042, ex: 1.15, tint: [0.98, 0.97, 1.06], win: 2.4, lamp: 3.2 }),
  gold: mood({ top: 0x4f8ee0, hor: 0xffe2b0, cloud: 0xfff4e0, cloudD: 0xf2c8a4, cover: 0.42, swirl: 0.15, night: 0, hs: 0xffe8d0, hg: 0x8a9050, hi: 1.15, kc: 0xffdca0, ki: 3.5, kp: [-18, 22, 16], rc: 0xffd0a0, ri: 1.3, rp: [12, 8, -14], fc: 0xc0b4e0, fi: 0.42, fog: 0xffe6c4, fd: 0.0034, ex: 1.06, tint: [1.05, 1.0, 0.94], win: 0.2, lamp: 0.6 }),
  sunset: mood({ top: 0x3a4aa8, hor: 0xffa860, cloud: 0xffc89a, cloudD: 0xb0607a, cover: 0.46, swirl: 0.2, night: 0, hs: 0xffcaa8, hg: 0x5a4a58, hi: 1.05, kc: 0xffb068, ki: 3.6, kp: [-24, 13, 6], rc: 0xff8aa0, ri: 1.8, rp: [14, 8, -12], fc: 0x8a78c0, fi: 0.55, fog: 0xf0a888, fd: 0.0030, ex: 1.06, tint: [1.05, 0.99, 0.96], win: 1.3, lamp: 2.2 }),
};

export function buildWorld(ctx) {
  const { scene, stage, lights } = ctx;
  T.toonLighting(stage, lights, 'day');
  const K = T.kingdom(scene, { mode: 'day', seed: 2, houses: 330, trees: 330, mist: false });
  const sky = scene.children.find((o) => o.isMesh && o.renderOrder === -1 && o.material.uniforms?.swirlDir);
  K.town.group.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.town = true; } }); K.castle.group.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.town = true; } });
  const win = T.mat(0x2a3a5c, { rough: 0.25 }), lamp = T.mat(0xfff2d0, { emissive: T.PALETTE.day.lamp, ei: 0.3 }); win.emissive.set(0xffc84a);
  const hill = buildHill(scene), sword = buildSword(scene), sword2 = buildSword(scene, { gem: 0xff4a6a }), crown = buildCrown(scene), sign = buildSign(scene);
  sword2.hide();
  // static rocks and bushes around the hill
  const deco = new THREE.Group(); scene.add(deco); const r = rng(77);
  [[-22, 9, 2.6], [23.5, 2, 2.2], [-24, -9, 3.2], [22, -11, 3.4], [9, -21, 2.8]].forEach(([x, z, s], i) => { const m = new THREE.Mesh(boulderGeo(90 + i, s * 1.2, s * 0.85, s, 2), vcol); m.position.set(x, s * 0.35, z); m.castShadow = m.receiveShadow = true; deco.add(m); });
  T.bushes(deco, { positions: [[-20, 13], [-25, 5], [25, 7], [20, -16], [-15, -21], [0, -24], [27, -4]], mode: 'day', seed: 6, scale: [1.6, 2.6] });
  // puffy clouds for the flight (near the camera, for a feeling of speed)
  const cl = new THREE.Group(); scene.add(cl); const clM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xffc8a8, emissiveIntensity: 0.25 }), puffs = [];
  for (let i = 0; i < 16; i++) { const c = new THREE.Group(); for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + r() * 4, 1), clM); m.position.set((k - 2.5) * 5 + (r() - 0.5) * 4, (r() - 0.3) * 3.5, (r() - 0.5) * 6); m.scale.y = 0.7; c.add(m); } cl.add(c); puffs.push(c); }
  cl.visible = false;
  // birds
  const birdG = new THREE.BufferGeometry(); birdG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.5, 1.6, 0.5, -0.2], 3)); birdG.computeVertexNormals();
  const birds = new THREE.Group(); scene.add(birds); const bm = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); for (let i = 0; i < 9; i++) { const b = new THREE.Group(), a = new THREE.Mesh(birdG, bm), c = new THREE.Mesh(birdG, bm); c.scale.x = -1; b.add(a, c); b.userData = { x: (r() - 0.5) * 46, y: r() * 12, z: (r() - 0.5) * 34, p: r() * 6 }; birds.add(b); } birds.visible = false;

  const U = sky.material.uniforms, tgt = lights.key.target; scene.add(tgt);
  const cA = new THREE.Color(), sun = V(), mix = (a, b, k) => cA.copy(a).lerp(b, k);
  let radius = 60, fx = 0, fz = 0;
  const world = {
    K, sky, hill, sword, sword2, crown, sign, deco, clouds: cl, puffs, birds,
    // shadow area: centre and half size; tighter = sharper shadows
    shadow(x, z, R) { fx = x; fz = z; radius = R; },
    mood(a, b = a, k = 0) {
      const A = MOODS[a], B = MOODS[b], L = (key) => lerp(A[key], B[key], k);
      U.top.value.copy(mix(A.top, B.top, k)); U.horizon.value.copy(mix(A.hor, B.hor, k)); U.cloud.value.copy(mix(A.cloud, B.cloud, k)); U.cloudDark.value.copy(mix(A.cloudD, B.cloudD, k));
      U.cover.value = L('cover'); U.swirl.value = L('swirl'); U.night.value = L('night');
      lights.hemi.color.copy(mix(A.hs, B.hs, k)); lights.hemi.groundColor.copy(mix(A.hg, B.hg, k)); lights.hemi.intensity = L('hi');
      lights.key.color.copy(mix(A.kc, B.kc, k)); lights.key.intensity = L('ki'); lights.rim.color.copy(mix(A.rc, B.rc, k)); lights.rim.intensity = L('ri'); lights.fill.color.copy(mix(A.fc, B.fc, k)); lights.fill.intensity = L('fi');
      sun.set(lerp(A.kp[0], B.kp[0], k), lerp(A.kp[1], B.kp[1], k), lerp(A.kp[2], B.kp[2], k)).normalize(); world.setSun(sun);
      lights.rim.position.set(lerp(A.rp[0], B.rp[0], k), lerp(A.rp[1], B.rp[1], k), lerp(A.rp[2], B.rp[2], k));
      scene.fog.color.copy(mix(A.fog, B.fog, k)); scene.fog.density = L('fd') / T.WORLD;
      stage.renderer.toneMappingExposure = L('ex'); stage.grade.uniforms.tint.value.set(...[0, 1, 2].map((i) => lerp(A.tint[i], B.tint[i], k)));
      win.emissiveIntensity = L('win'); lamp.emissiveIntensity = L('lamp');
    },
    setSun(dir) {
      const cam = lights.key.shadow.camera; tgt.position.set(fx, 0, fz); lights.key.position.set(fx + dir.x * 130, dir.y * 130, fz + dir.z * 130); tgt.updateMatrixWorld();
      if (cam.right !== radius) { Object.assign(cam, { left: -radius, right: radius, top: radius, bottom: -radius, near: 10, far: 300 }); cam.updateProjectionMatrix(); }
    },
    townShadows(on) { if (world._ts === on) return; world._ts = on; scene.traverse((o) => { if (o.userData.town) o.castShadow = on; }); },
  };
  world._ts = false; world.ease = ease;
  return world;
}
