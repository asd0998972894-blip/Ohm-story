// Fire Kingdom kit (Four Kingdoms EP.3) - reusable for later episodes.
// Realistic environment (smooth, textured, glowing lava) around blocky characters.
// volcano, lavaMat / lavaRiver / lavaTube, fireCitadel (capital on a mesa), grandGate (doors open), throneHall,
// sacredBrazier (black fire <-> golden fire), createFireGuard, torchHorde (thousands of torches + red eyes),
// bellTower, emberField. Everything animated exposes update(t, ...) and depends only on t.
import * as THREE from 'three';
import * as N from './nature.js';
import * as W from './world.js';
import { rng } from './stage.js';

const { at, box, mat, glowMat } = W;
const shade = (c, d) => new THREE.Color(c).offsetHSL(0, 0, d).getHex();

// ---------- lava ----------
let lavaCanvas = null;
function lavaCanvasMake() {
  if (lavaCanvas) return lavaCanvas;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d'), img = c.createImageData(S, S), r = N.rand(77), P = [];
  for (let i = 0; i < 46; i++) P.push([r() * S, r() * S]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 1e9, d2 = 1e9;
    for (const [px, py] of P) {
      let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy);
      const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    const e = Math.sqrt(d2) - Math.sqrt(d1);
    const n = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(y * 0.07) * 2) * Math.sin(y * 0.09 + Math.sin(x * 0.05) * 2);
    const v = Math.min(1, Math.exp(-e / 7.5) * 1.15 + n * 0.22 + 0.08);
    const i = (y * S + x) * 4;
    img.data[i] = 255 * Math.min(1, 0.16 + v * 1.0); img.data[i + 1] = 255 * Math.min(1, 0.03 + v * v * 0.72); img.data[i + 2] = 255 * v * v * v * 0.32; img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0); return (lavaCanvas = cv);
}
// lava material with its own scrolling texture. update(t) flows it.
export function lavaMat({ repeat = [1, 1], ei = 2.4, speed = 0.04 } = {}) {
  const tex = new THREE.CanvasTexture(lavaCanvasMake()); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.repeat.set(...repeat);
  const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: ei, roughness: 0.55, metalness: 0 });
  m.userData.update = (t) => { tex.offset.set(Math.sin(t * 0.3) * 0.01, -t * speed); };
  return m;
}
// ribbon of lava along points [[x,z],...] (y = height above ground)
export function lavaRiver(scene, pts, { width = 8, y = 0.08, glow = true, seed = 3 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)));
  const n = Math.max(40, Math.round(curve.getLength() / 2)), pos = [], uv = [], idx = [];
  let len = 0, prev = curve.getPoint(0);
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n), tg = curve.getTangent(i / n), side = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
    len += p.distanceTo(prev); prev = p;
    const w = width * (0.85 + 0.15 * Math.sin(i * 0.37 + seed));
    pos.push(p.x + side.x * w / 2, y, p.z + side.z * w / 2, p.x - side.x * w / 2, y, p.z - side.z * w / 2);
    uv.push(0, len / width, 1, len / width);
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = lavaMat({ repeat: [1, 0.5] }); m.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = false; scene.add(mesh);
  // dark crust banks either side
  const halos = [];
  if (glow) for (let i = 0; i <= 8; i++) { const p = curve.getPoint(i / 8); const h = W.haloSprite(0xff5a14, width * 3.2); h.position.set(p.x, y + width * 0.3, p.z); h.material.opacity = 0.32; scene.add(h); halos.push(h); }
  return { mesh, curve, update(t) { m.userData.update(t); halos.forEach((h, i) => { h.material.opacity = 0.28 + 0.06 * Math.sin(t * 1.7 + i * 1.3); }); } };
}
// glowing lava stream tube (down a volcano side)
export function lavaTube(scene, points, { r = 1, seed = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const m = lavaMat({ repeat: [1, 6], ei: 3.0, speed: 0.08 });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 8, false), m); scene.add(mesh);
  return { mesh, update(t) { m.userData.update(t); } };
}

// ---------- volcano ----------
export function volcano(scene, x, z, { h = 120, w = 170, color = 0x3a302c, seed = 2, streams = 5, plume = true } = {}) {
  const prof = [[1, 0], [0.82, 0.07], [0.6, 0.24], [0.42, 0.5], [0.27, 0.78], [0.19, 0.95], [0.17, 1.0], [0.14, 0.985], [0.1, 0.93], [0.0, 0.9]];
  const pts = prof.map(([r, y]) => new THREE.Vector2(r * w / 2, y * h));
  let g = new THREE.LatheGeometry(pts, 120); g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = N.displaceRadial ? g : g;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), rr = Math.hypot(X, Z);
    if (rr < 0.01) continue;
    const a = Math.atan2(Z, X), n = N.fbm3(Math.cos(a) * 2.2, Y / h * 3, Math.sin(a) * 2.2, seed, 5);
    const ridge = 0.5 - Math.abs(N.fbm3(Math.cos(a) * 5, Y / h * 2, Math.sin(a) * 5, seed + 3, 3));
    const k = 1 + n * 0.12 + ridge * 0.1 * (1 - Y / h);
    p.setX(i, X * k); p.setZ(i, Z * k); p.setY(i, Y + n * h * 0.02);
  }
  g.computeVertexNormals();
  const cols = new Float32Array(p.count * 3), base = new THREE.Color(color), hot = new THREE.Color(0x6a2a14), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const yk = p.getY(i) / h; c.copy(base).offsetHSL(0, 0, N.fbm3(p.getX(i) * 0.05, p.getY(i) * 0.08, p.getZ(i) * 0.05, seed + 7) * 0.08 - yk * 0.06);
    if (yk > 0.86) c.lerp(hot, Math.min(1, (yk - 0.86) / 0.1) * 0.6);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = N.mesh(g, N.envMat('rock', 0xffffff, { vertexColors: true, scale: Math.max(6, w / 12) })); m.position.set(x, -0.5, z); scene.add(m);
  const prY = (r) => { // profile height at radius fraction r (outer slope)
    for (let i = 0; i < 6; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if (r <= r0 && r >= r1) return (y0 + (y1 - y0) * (r0 - r) / (r0 - r1)) * h; }
    return h;
  };
  // crater glow + lava light
  const crater = W.haloSprite(0xff6a1a, w * 0.5); crater.position.set(x, h * 1.02, z); crater.material.opacity = 0.8; scene.add(crater);
  const craterCore = W.haloSprite(0xffc060, w * 0.18); craterCore.position.set(x, h * 0.97, z); scene.add(craterCore);
  const pl = new THREE.PointLight(0xff5a20, 0, w * 2, 1.2); pl.position.set(x, h * 1.05, z); scene.add(pl);
  // lava streams down the slope
  const r = rng(seed * 13 + 1), tubes = [];
  for (let s = 0; s < streams; s++) {
    const a0 = Math.PI * (0.2 + 0.6 * (s + 0.5) / streams) + (r() - 0.5) * 0.2, pts2 = [];
    for (let k = 0; k <= 10; k++) {
      const rf = 0.17 + k * (0.55 + r() * 0.2) / 10, a = a0 + Math.sin(k * 0.9 + s) * 0.06;
      const rad = rf * w / 2 * 1.02;
      pts2.push([x + Math.cos(a) * rad, prY(rf) - 0.5 + h * 0.01, z + Math.sin(a) * rad]);
    }
    tubes.push(lavaTube(scene, pts2.slice(0, 7 + (s % 3) * 2), { r: w * 0.005 + r() * w * 0.003, seed: s }));
  }
  // smoke plume
  const sm = plume ? W.smoke(scene, { x, y: h * 0.98, z, n: 30, size: w * 0.26, h: h * 1.5, color: 0x6a4a42, opacity: 0.7, seed: seed + 4, speed: 0.035, spread: w * 0.08 }) : null;
  return {
    mesh: m, top: new THREE.Vector3(x, h, z), crater, light: pl,
    update(t) { tubes.forEach((tb) => tb.update(t)); crater.material.opacity = 0.7 + 0.12 * Math.sin(t * 1.3); craterCore.material.opacity = 0.8 + 0.2 * Math.sin(t * 2.7); pl.intensity = 0; if (sm) sm.update(t); },
  };
}

// ---------- fire citadel (the capital, on a rock mesa) ----------
// A tiered keep with gold roofs, towers crowned by braziers, walls, houses, banners.
// darkTowers: indices whose brazier burns black. update(t, heal) where heal 0..1 turns black fires gold.
export function fireCitadel(scene, x, z, { s = 1, seed = 5, darkTowers = [1, 3, 4, 6, 9], mesaH = 18, mesaR = 70 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  const stone = N.envMat('brick', 0x6a3a2c), stoneD = N.envMat('brick', 0x4a2620), roofM = N.envMat('roof', 0xa8231a), gold = mat(0xd8a23a, { metal: 0.85, rough: 0.3 });
  const M = (geo, m) => N.mesh(geo, m);
  // mesa: displaced cylinder of dark rock
  let mg = new THREE.CylinderGeometry(mesaR, mesaR * 1.25, mesaH, 96, 6, false); mg.deleteAttribute('uv');
  const mp = mg.attributes.position;
  for (let i = 0; i < mp.count; i++) {
    const X = mp.getX(i), Y = mp.getY(i), Z = mp.getZ(i), a = Math.atan2(Z, X), rr = Math.hypot(X, Z);
    if (rr < 1) continue;
    const k = 1 + N.fbm3(Math.cos(a) * 3, Y / mesaH, Math.sin(a) * 3, seed, 4) * 0.08 + (Y < mesaH / 2 - 0.1 ? (0.5 - Math.abs(N.fbm3(a * 6, Y * 0.2, 0, seed + 2, 3))) * 0.06 : 0);
    mp.setX(i, X * k); mp.setZ(i, Z * k);
  }
  mg.computeVertexNormals();
  g.add(at(M(mg, N.envMat('rock', 0x3e3430, { scale: 8 })), 0, mesaH / 2 - 0.5, 0));
  const top = mesaH - 0.5;
  // outer wall ring with towers
  const ringR = mesaR * 0.82, nT = 10, fires = [];
  for (let i = 0; i < nT; i++) {
    const a = (i / nT) * Math.PI * 2 + 0.2, a2 = ((i + 1) / nT) * Math.PI * 2 + 0.2;
    const x1 = Math.cos(a) * ringR, z1 = Math.sin(a) * ringR, x2 = Math.cos(a2) * ringR, z2 = Math.sin(a2) * ringR;
    const len = Math.hypot(x2 - x1, z2 - z1);
    g.add(at(M(new THREE.BoxGeometry(len, 9, 2.6), stone), (x1 + x2) / 2, top + 4.5, (z1 + z2) / 2, 0, -Math.atan2(z2 - z1, x2 - x1), 0));
    // tower
    const th = 22 + (i % 3) * 5;
    g.add(at(M(new THREE.CylinderGeometry(3.4, 4, th, 24), stoneD), x1, top + th / 2, z1));
    g.add(at(M(new THREE.CylinderGeometry(4.6, 3.6, 1.6, 24), stone), x1, top + th + 0.5, z1));
    g.add(at(M(new THREE.CylinderGeometry(2.6, 1.6, 2.2, 20, 1, true), gold), x1, top + th + 2.4, z1));   // brazier bowl
    for (let k = 0; k < 3; k++) g.add(at(M(new THREE.BoxGeometry(0.5, 1.2, 0.2), glowMat(0xffa040, 1.8)), x1 + Math.cos(a + 1.6 + k * 1.9) * 3.45, top + th * (0.35 + k * 0.17), z1 + Math.sin(a + 1.6 + k * 1.9) * 3.45, 0, -(a + 1.6 + k * 1.9) + Math.PI / 2, 0));
    const holder = new THREE.Group(); holder.position.set(x1, top + th + 3.2, z1); g.add(holder);
    const dark = darkTowers.includes(i);
    const fG = W.fire(holder, { n: 14, size: 3.2, h: 8, spread: 2.4, light: 0, seed: 20 + i, speed: 0.9 });
    const fD = dark ? W.fire(holder, { n: 14, size: 3.4, h: 9, spread: 2.4, light: 0, seed: 40 + i, speed: 0.9, dark: true }) : null;
    const halo = W.haloSprite(dark ? 0x8a3aff : 0xff8a2a, 16); halo.position.y = 3; holder.add(halo);
    fires.push({ fG, fD, halo, dark });
  }
  // inner tiers of the keep (pagoda-like palace) with gold roofs
  const tiers = [[34, 12, 30], [26, 10, 23], [19, 9, 17], [12, 8, 11]];
  let y = top;
  tiers.forEach(([w, hgt, d], i) => {
    g.add(at(M(new THREE.BoxGeometry(w, hgt, d), i % 2 ? stoneD : stone), 0, y + hgt / 2, 0));
    g.add(at(M(new THREE.BoxGeometry(w + 1.2, 0.8, d + 1.2), gold), 0, y + hgt + 0.2, 0));
    // windows glowing
    for (let k = -2; k <= 2; k++) g.add(at(M(new THREE.BoxGeometry(1.2, hgt * 0.4, 0.2), glowMat(0xffb050, 2)), k * w / 6, y + hgt * 0.5, d / 2 + 0.11));
    // sloped roof skirt
    const rf = M(new THREE.CylinderGeometry(Math.hypot(w, d) * 0.32, Math.hypot(w, d) * 0.58, 4.5, 4, 1), roofM); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
    g.add(at(rf, 0, y + hgt + 2.6, 0)); rf.rotation.y = Math.PI / 4;
    y += hgt + 4.5;
  });
  const spire = M(new THREE.ConeGeometry(4.5, 16, 4), roofM); spire.rotation.y = Math.PI / 4; g.add(at(spire, 0, y + 8, 0)); spire.rotation.y = Math.PI / 4;
  g.add(at(M(new THREE.SphereGeometry(1.4, 16, 12), gold), 0, y + 16.5, 0));
  const crown = new THREE.Group(); crown.position.set(0, y + 18.5, 0); g.add(crown);
  const crownFire = W.fire(crown, { n: 16, size: 3.0, h: 9, spread: 1.6, light: 0, seed: 77, speed: 0.8 });
  const crownHalo = W.haloSprite(0xffa040, 22); crownHalo.position.y = 3; crown.add(crownHalo);
  // corner pavilions of the palace
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const px = sx * 24, pz = sz * 21;
    g.add(at(M(new THREE.CylinderGeometry(2.6, 3, 26, 20), stone), px, top + 13, pz));
    const c = M(new THREE.ConeGeometry(4, 9, 8), roofM); g.add(at(c, px, top + 30.5, pz));
    g.add(at(M(new THREE.SphereGeometry(0.7, 12, 10), gold), px, top + 35.4, pz));
  }
  // houses on the mesa between wall and palace
  const r = rng(seed * 3 + 1);
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, rr = 34 + r() * (ringR - 40);
    const hx = Math.cos(a) * rr, hz = Math.sin(a) * rr, hs = 2.2 + r() * 1.6, hh = 3 + r() * 4;
    const hb = M(new THREE.BoxGeometry(hs * 2, hh, hs * 1.6), N.envMat('plaster', r() < 0.5 ? 0x9a6a4a : 0x7a4a36)); g.add(at(hb, hx, top + hh / 2, hz, 0, -a, 0));
    const roof = N.gableRoof(hs * 2, hs * 1.6, hs * 0.9, roofM, N.envMat('plaster', 0x7a4a36)); g.add(at(roof, hx, top + hh, hz)); roof.rotation.y = -a;
    if (r() < 0.6) g.add(at(M(new THREE.BoxGeometry(0.5, 0.8, 0.12), glowMat(0xffb050, 1.6)), hx + Math.cos(a) * hs * 0.81, top + hh * 0.45, hz + Math.sin(a) * hs * 0.81, 0, -a + Math.PI / 2, 0));
  }
  // banners hanging on the keep
  const banners = [];
  for (const sx of [-1, 1]) {
    const bg = new THREE.PlaneGeometry(4, 12, 4, 12); bg.translate(0, -6, 0);
    const b = new THREE.Mesh(bg, N.envMat('fabric', 0xc0281a, { emissive: 0x5a0a04, ei: 0.4, side: THREE.DoubleSide, local: true }));
    b.position.set(sx * 9, top + 31, 15.3); g.add(b); banners.push({ b, base: bg.attributes.position.array.slice() });
    const em = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), mat(0xf0b030, { metal: 0.8, rough: 0.3, emissive: 0x7a4a00, ei: 0.5 })); em.position.set(0, -3.5, 0.05); b.add(em);
  }
  return {
    group: g, top, fires,
    update(t, heal = 0) {
      fires.forEach(({ fG, fD, halo, dark }, i) => {
        const kD = dark ? 1 - heal : 0; fG.update(t + i * 0.37, 1 - kD); if (fD) fD.update(t + i * 0.37, kD);
        halo.material.color.set(kD > 0.5 ? 0x8a3aff : 0xff8a2a); halo.material.opacity = (kD > 0.5 ? 0.35 : 0.5) + 0.08 * Math.sin(t * 3 + i);
      });
      crownFire.update(t, 1); crownHalo.material.opacity = 0.55 + 0.1 * Math.sin(t * 2.3);
      banners.forEach(({ b, base }, j) => { const pa = b.geometry.attributes.position.array; for (let i = 0; i < pa.length; i += 3) { const yy = -base[i + 1]; pa[i + 2] = Math.sin(yy * 0.5 - t * 2.2 + j) * 0.25 * (yy / 12); } b.geometry.attributes.position.needsUpdate = true; });
    },
  };
}

// ---------- fire guard ----------
export function createFireGuard(i = 0) {
  const g = W.createNPC({ shirt: 0x8a1a10, pants: 0x3a1610, shoes: 0x1a0a06, skin: 0xd8a07a, helmet: 0xc8902a, sash: 0xe8b030, cape: i % 2 ? 0x7a140c : 0x9a1f12, trim: 0xe8b030, seed: i });
  const spH = new THREE.Group(); spH.position.set(0, -0.3, 0); g.hands.R.add(spH);
  const sp = W.spear(8); sp.scale.set(2.6, 1, 2.6); sp.rotation.x = -Math.PI / 2; sp.position.y = 0; spH.add(sp); g.spear = spH;   // spH.rotation.z leans the spear (cross)
  const tip = N.mesh(new THREE.ConeGeometry(0.16, 1.2, 4), mat(0xe8c060, { metal: 0.9, rough: 0.25 })); tip.position.y = 4.9; sp.add(tip);
  return g;
}

// ---------- grand gate (city entrance) ----------
// Wall with a huge two-leaf door at z = 0 facing +z, bridge over lava toward +z. open(k) 0..1.
export function grandGate(scene, { doorH = 22, doorW = 14 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const stone = N.envMat('brick', 0xa0664a), stoneD = N.envMat('brick', 0x7a4634), gold = mat(0xe0aa3a, { metal: 0.85, rough: 0.3 }), wood = N.envMat('wood', 0x7a3a22, { local: true });
  const M = (geo, m) => N.mesh(geo, m);
  const WH = 44;
  // wall pieces either side + lintel
  for (const s of [-1, 1]) g.add(at(M(new THREE.BoxGeometry(60, WH, 8), stone), s * (doorW / 2 + 30), WH / 2, -4));
  g.add(at(M(new THREE.BoxGeometry(doorW + 2, WH - doorH, 8), stone), 0, doorH + (WH - doorH) / 2, -4));
  // pointed arch frame in gold
  g.add(at(M(new THREE.BoxGeometry(doorW + 3, 1.4, 1.2), gold), 0, doorH + 0.7, 0.6));
  for (const s of [-1, 1]) g.add(at(M(new THREE.BoxGeometry(1.4, doorH, 1.2), gold), s * (doorW / 2 + 0.8), doorH / 2, 0.6));
  // emblem (flame sun) above the door
  const emb = new THREE.Group(); emb.position.set(0, doorH + 9, 0.4); g.add(emb);
  emb.add(M(new THREE.CylinderGeometry(4, 4, 0.8, 40), gold)); emb.children[0].rotation.x = Math.PI / 2;
  for (let k = 0; k < 12; k++) { const ray = M(new THREE.ConeGeometry(0.9, 3.2, 4), gold); ray.position.set(Math.cos(k / 12 * 6.283) * 5.6, Math.sin(k / 12 * 6.283) * 5.6, 0); ray.rotation.z = k / 12 * 6.283 - Math.PI / 2; emb.add(ray); }
  const embGem = M(new THREE.SphereGeometry(1.8, 20, 14), glowMat(0xff5a1a, 2.5)); embGem.position.z = 0.6; emb.add(embGem);
  // merlons
  for (let xx = -70; xx <= 70; xx += 4) g.add(at(M(new THREE.BoxGeometry(2.4, 3, 8.4), stoneD), xx, WH + 1.5, -4));
  // flanking towers with braziers
  const fires = [];
  for (const s of [-1, 1]) {
    const tx = s * (doorW / 2 + 9);
    g.add(at(M(new THREE.CylinderGeometry(6.5, 7.5, WH + 14, 32), stoneD), tx, (WH + 14) / 2, 1));
    g.add(at(M(new THREE.CylinderGeometry(8, 7, 2, 32), stone), tx, WH + 14.8, 1));
    g.add(at(M(new THREE.CylinderGeometry(4.6, 2.8, 3.4, 24, 1, true), gold), tx, WH + 17.4, 1));
    const h = new THREE.Group(); h.position.set(tx, WH + 18, 1); g.add(h);
    fires.push(W.fire(h, { n: 18, size: 4.8, h: 12, spread: 3.6, light: 0, seed: 11 + s, speed: 0.8 }));
    const hl = W.haloSprite(0xff8a2a, 26); hl.position.set(tx, WH + 22, 1); hl.material.opacity = 0.55; g.add(hl);
    // wall torches near the door
    const tch = new THREE.Group(); tch.position.set(s * (doorW / 2 + 2.6), 10, 1.2); g.add(tch);
    tch.add(M(new THREE.CylinderGeometry(0.35, 0.2, 2.2, 10), gold));
    fires.push(W.fire(tch, { y: 1.2, n: 10, size: 1.3, h: 2.6, spread: 0.6, light: 5, seed: 31 + s }));
    // hanging banners
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(5, 18), N.envMat('fabric', 0xb8241a, { emissive: 0x4a0804, ei: 0.4, side: THREE.DoubleSide, local: true }));
    bn.position.set(s * (doorW / 2 + 18), WH - 12, 0.2); g.add(bn);
  }
  // doors: pivot at the outer edges, swing inward (-z)
  const doors = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * doorW / 2, 0, -0.5); g.add(piv);
    const leaf = M(new THREE.BoxGeometry(doorW / 2, doorH, 1.2), wood); leaf.position.set(-s * doorW / 4, doorH / 2, 0); piv.add(leaf);
    for (let k = 1; k <= 4; k++) piv.add(at(M(new THREE.BoxGeometry(doorW / 2, 0.5, 1.4), gold), -s * doorW / 4, k * doorH / 5, 0));
    for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) piv.add(at(M(new THREE.SphereGeometry(0.22, 8, 6), gold), -s * (1 + j * 2.2), 2 + k * 3.6, 0.7));
    piv.add(at(M(new THREE.TorusGeometry(0.8, 0.16, 8, 20), gold), -s * (doorW / 2 - 1.2), doorH * 0.45, 0.8));
    doors.push({ piv, s });
  }
  // golden light behind the door (seen when open)
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(doorW, doorH), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })); inner.position.set(0, doorH / 2, -9); g.add(inner);
  const innerLight = new THREE.PointLight(0xffb060, 0, 80, 1.2); innerLight.position.set(0, doorH * 0.5, -6); g.add(innerLight);
  const rays = new THREE.Group(); rays.position.set(0, doorH * 0.5, -2); g.add(rays);
  const rayMats = [];
  const rr = rng(4);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffc880, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + rr() * 2.5, 60), m); pl.geometry.translate(0, 0, 0); pl.geometry.rotateX(Math.PI / 2); pl.geometry.translate(0, 0, 30);
    pl.rotation.set((rr() - 0.5) * 0.5, (rr() - 0.5) * 0.6, rr() * 3); rays.add(pl); rayMats.push(m);
  }
  // stone bridge toward +z with lava under it
  const bridgeL = 90;
  g.add(at(M(new THREE.BoxGeometry(doorW + 6, 2, bridgeL), N.envMat('tiles', 0x6a5a50)), 0, -1, bridgeL / 2 + 2));
  for (const s of [-1, 1]) {
    g.add(at(M(new THREE.BoxGeometry(1.2, 2.2, bridgeL), stone), s * (doorW / 2 + 2.4), 1.1, bridgeL / 2 + 2));
    for (let zz = 8; zz < bridgeL; zz += 14) {
      g.add(at(M(new THREE.BoxGeometry(1.8, 4.5, 1.8), stoneD), s * (doorW / 2 + 2.4), 2.2, zz));
      const ft = new THREE.Group(); ft.position.set(s * (doorW / 2 + 2.4), 4.8, zz); g.add(ft);
      fires.push(W.fire(ft, { n: 8, size: 0.9, h: 2, spread: 0.5, light: 0, seed: 50 + zz + s }));
      const hh = W.haloSprite(0xff8a2a, 5); hh.position.set(s * (doorW / 2 + 2.4), 5.5, zz); hh.material.opacity = 0.5; g.add(hh);
    }
    // arches under the bridge
    for (let zz = 10; zz < bridgeL; zz += 20) g.add(at(M(new THREE.BoxGeometry(doorW + 6, 18, 4), stoneD), 0, -11, zz));
  }
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), lavaMat({ repeat: [24, 16], ei: 2.0, speed: 0.01 })); lava.rotation.x = -Math.PI / 2; lava.position.set(0, -16, 150); g.add(lava);
  const lavaGlow = new THREE.PointLight(0xff5a1a, 14, 120, 1.3); lavaGlow.position.set(0, -8, 30); g.add(lavaGlow);
  return {
    group: g, doorH, doorW, fires, emblemGem: embGem,
    update(t, open = 0) {
      fires.forEach((f, i) => f.update(t + i * 0.21, 1));
      doors.forEach(({ piv, s }) => { piv.rotation.y = s * open * 1.45; });
      innerLight.intensity = open * 120; rayMats.forEach((m, i) => { m.opacity = open * (0.08 + 0.04 * Math.sin(t * 2 + i)); });
      lava.material.userData.update(t);
    },
  };
}

// ---------- throne hall ----------
// Long hall along -z: entrance at z = +40, throne dais at z = -34. Aisle on x = 0. Sacred brazier at z = 0.
export function throneHall(scene, { len = 84, width = 34, height = 30 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const M = (geo, m) => N.mesh(geo, m);
  const floor = M(new THREE.PlaneGeometry(width + 20, len + 20), N.envMat('marble', 0x5a2a24, { scale: 8 })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  // gold inlay lines + carpet
  const carpet = M(new THREE.PlaneGeometry(6, len), N.envMat('fabric', 0x9a1410)); carpet.rotation.x = -Math.PI / 2; carpet.position.y = 0.02; g.add(carpet);
  for (const s of [-1, 1]) { const ln = M(new THREE.PlaneGeometry(0.4, len), mat(0xd8a23a, { metal: 0.9, rough: 0.25 })); ln.rotation.x = -Math.PI / 2; ln.position.set(s * 3.3, 0.03, 0); g.add(ln); }
  // walls
  const wallM = N.envMat('brick', 0x5a2c22);
  for (const s of [-1, 1]) g.add(at(M(new THREE.BoxGeometry(2, height, len + 10), wallM), s * (width / 2 + 1), height / 2, 0));
  g.add(at(M(new THREE.BoxGeometry(width + 4, height, 2), wallM), 0, height / 2, -len / 2 - 2));
  // ceiling beams + dark ceiling
  const ceil = M(new THREE.PlaneGeometry(width + 4, len + 10), mat(0x1a0c08)); ceil.rotation.x = Math.PI / 2; ceil.position.y = height; g.add(ceil);
  for (let zz = -len / 2; zz <= len / 2; zz += 8) g.add(at(M(new THREE.BoxGeometry(width + 2, 1.4, 1.4), N.envMat('wood', 0x3a1a10)), 0, height - 0.8, zz));
  // columns with gold rings
  const cols = [];
  for (let zz = -len / 2 + 10; zz <= len / 2 - 4; zz += 10) for (const s of [-1, 1]) {
    const c = N.column(height - 2, 1.3, { color: 0x6a3428, kind: 'marble' }); c.position.set(s * 10, 0, zz); g.add(c); cols.push(c);
    for (const yy of [4, height - 6]) g.add(at(M(new THREE.CylinderGeometry(1.45, 1.45, 0.5, 24), mat(0xd8a23a, { metal: 0.9, rough: 0.25 })), s * 10, yy, zz));
  }
  // braziers on tall stands between columns (few real lights; halos do the rest)
  const fires = [], halos = [];
  let li = 0;
  for (let zz = -len / 2 + 15; zz <= len / 2 - 8; zz += 10) for (const s of [-1, 1]) {
    const st = new THREE.Group(); st.position.set(s * 7, 0, zz); g.add(st);
    st.add(at(M(new THREE.CylinderGeometry(0.25, 0.45, 4.5, 10), mat(0xb08030, { metal: 0.8, rough: 0.35 })), 0, 2.25, 0));
    st.add(at(M(new THREE.CylinderGeometry(1.2, 0.5, 0.9, 16, 1, true), mat(0xd8a23a, { metal: 0.85, rough: 0.3, side: THREE.DoubleSide })), 0, 4.8, 0));
    const useLight = (li++ % 3 === 0);
    fires.push(W.fire(st, { y: 4.9, n: 10, size: 1.0, h: 2.4, spread: 0.7, light: useLight ? 26 : 0, seed: 60 + li }));
    const h = W.haloSprite(0xff9a3a, 6); h.position.set(s * 7, 6.2, zz); h.material.opacity = 0.45; g.add(h); halos.push(h);
  }
  // banners on walls
  for (let zz = -len / 2 + 10; zz <= len / 2 - 4; zz += 20) for (const s of [-1, 1]) {
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(5, 16), N.envMat('fabric', 0xb8241a, { emissive: 0x3a0804, ei: 0.35, side: THREE.DoubleSide, local: true }));
    bn.position.set(s * (width / 2 - 0.05), height - 12, zz); bn.rotation.y = -s * Math.PI / 2; g.add(bn);
    const em = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), mat(0xf0b030, { metal: 0.8, rough: 0.3, emissive: 0x6a3a00, ei: 0.6 })); em.position.set(0, 2.5, 0.04); bn.add(em);
  }
  // high windows with shafts of light
  const shaftMats = [];
  for (let zz = -len / 2 + 15; zz <= len / 2 - 8; zz += 20) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 7), new THREE.MeshBasicMaterial({ color: 0xffd6a0, toneMapped: false })); win.position.set(width / 2 - 0.05, height - 6, zz); win.rotation.y = -Math.PI / 2; g.add(win);
    const m = new THREE.MeshBasicMaterial({ color: 0xffc890, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 36), m); shaft.position.set(width / 2 - 9, height / 2 - 2, zz); shaft.rotation.set(0, -Math.PI / 2, -0.62); g.add(shaft); shaftMats.push(m);
  }
  // dais with stairs + throne
  const daisZ = -len / 2 + 8;
  for (let k = 0; k < 5; k++) g.add(at(M(new THREE.BoxGeometry(20 - k * 2, 0.6, 12 - k * 1.4), N.envMat('marble', k % 2 ? 0x4a2420 : 0x6a3428)), 0, 0.3 + k * 0.6, daisZ - k * 0.4));
  const thr = W.throne(g, { x: 0, z: daisZ - 1.5, color: 0x8a140c, gold: 0xe0aa3a }); thr.position.y = 3.0; thr.scale.setScalar(1.5);
  // back wall emblem
  const emb = new THREE.Group(); emb.position.set(0, height - 9, -len / 2 - 0.9); g.add(emb);
  const disc = M(new THREE.CylinderGeometry(5, 5, 0.6, 48), mat(0xd8a23a, { metal: 0.9, rough: 0.25 })); disc.rotation.x = Math.PI / 2; emb.add(disc);
  for (let k = 0; k < 16; k++) { const ray = M(new THREE.ConeGeometry(0.8, 4, 4), mat(0xd8a23a, { metal: 0.9, rough: 0.25 })); ray.position.set(Math.cos(k / 16 * 6.283) * 7, Math.sin(k / 16 * 6.283) * 7, 0); ray.rotation.z = k / 16 * 6.283 - Math.PI / 2; emb.add(ray); }
  const gem = M(new THREE.SphereGeometry(2.2, 24, 16), glowMat(0xff5a1a, 2.5)); gem.position.z = 0.5; emb.add(gem);
  // big flame braziers either side of the throne
  for (const s of [-1, 1]) {
    const st = new THREE.Group(); st.position.set(s * 9, 3, daisZ); g.add(st);
    st.add(at(M(new THREE.CylinderGeometry(2, 1, 2, 20, 1, true), mat(0xd8a23a, { metal: 0.85, rough: 0.3, side: THREE.DoubleSide })), 0, 1, 0));
    fires.push(W.fire(st, { y: 1.6, n: 16, size: 2.4, h: 6, spread: 1.6, light: 40, seed: 90 + s }));
    const h = W.haloSprite(0xff8a2a, 14); h.position.set(s * 9, 8, daisZ); h.material.opacity = 0.5; g.add(h); halos.push(h);
  }
  const embers = W.nature ? null : null;
  return {
    group: g, daisZ, throneSeat: new THREE.Vector3(0, 3.0 + 2.4 * 1.5, daisZ - 1.5), fires, halos,
    update(t) { fires.forEach((f, i) => f.update(t + i * 0.13, 1)); halos.forEach((h, i) => { h.material.opacity = 0.4 + 0.08 * Math.sin(t * 3.1 + i); }); shaftMats.forEach((m, i) => { m.opacity = 0.08 + 0.025 * Math.sin(t * 0.6 + i); }); },
  };
}

// ---------- sacred brazier: black fire that turns golden ----------
// update(t, heal) heal 0 = black fire, 1 = towering golden fire. burst(k) white flash ring (0..1)
export function sacredBrazier(scene, { x = 0, z = 0, s = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  const gold = mat(0xd8a23a, { metal: 0.9, rough: 0.28 }), stone = N.envMat('marble', 0x3a2a26);
  // round stepped base
  for (let k = 0; k < 3; k++) g.add(at(N.mesh(new THREE.CylinderGeometry(6 - k * 1.3, 6.3 - k * 1.3, 0.7, 48), k === 1 ? gold : stone), 0, 0.35 + k * 0.7, 0));
  // pedestal + bowl (lathe)
  const prof = [[0.01, 0], [1.2, 0], [1.0, 0.6], [0.8, 2.6], [1.1, 3.2], [3.6, 4.0], [4.2, 5.2], [4.0, 5.4], [3.4, 4.6], [0.01, 4.4]].map(([r, y]) => new THREE.Vector2(r, y));
  const bowl = N.mesh(new THREE.LatheGeometry(prof, 64), gold); bowl.position.y = 2.1; g.add(bowl);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(at(N.mesh(new THREE.BoxGeometry(0.4, 1.6, 0.4), gold), Math.cos(a) * 4.1, 7.2, Math.sin(a) * 4.1, 0, -a, 0.4)); }
  const coals = N.mesh(new THREE.CircleGeometry(3.5, 32), glowMat(0xff5a14, 1.5)); coals.rotation.x = -Math.PI / 2; coals.position.y = 6.75; g.add(coals);
  const holder = new THREE.Group(); holder.position.y = 6.9; g.add(holder);
  const dark = W.fire(holder, { n: 28, size: 4.6, h: 13, spread: 4.0, light: 0, seed: 7, speed: 0.75, dark: true });
  const darkLight = new THREE.PointLight(0x8a2aff, 0, 60, 1.3); darkLight.position.y = 5; holder.add(darkLight);
  const darkHalo = W.haloSprite(0x7a2aff, 26); darkHalo.position.y = 5; holder.add(darkHalo);
  const goldF = W.fire(holder, { n: 22, size: 4.2, h: 18, spread: 4.4, light: 0, seed: 8, speed: 0.8, c1: 0xffa838, c2: 0xd84004 });
  const goldF2 = W.fire(holder, { n: 10, size: 2.6, h: 26, spread: 2.4, light: 0, seed: 9, speed: 0.6, c1: 0xffc860, c2: 0xe06010 });
  const goldLight = new THREE.PointLight(0xffa040, 0, 90, 1.2); goldLight.position.y = 6; holder.add(goldLight);
  const goldHalo = W.haloSprite(0xffa040, 30); goldHalo.position.y = 9; holder.add(goldHalo);
  // white burst: ring + flash halo + rays
  const burst = W.shieldBurst(holder, { r: 6 }); burst.group.rotation.x = -Math.PI / 2; burst.group.position.y = 1;
  const flash = W.haloSprite(0xffffff, 60); flash.position.y = 4; holder.add(flash);
  // rising sparks
  const sp = new THREE.Group(); holder.add(sp); const spk = [], r = rng(33);
  for (let i = 0; i < 70; i++) { const h = W.haloSprite(0xffd080, 0.6 + r() * 0.6); sp.add(h); spk.push({ h, a: r() * 6.28, rr: 1 + r() * 5, sp: 0.4 + r() * 0.8, ph: r() }); }
  return {
    group: g, holder,
    update(t, heal = 0, bk = 0) {
      const kd = 1 - heal;
      dark.update(t, Math.max(0.001, kd)); darkLight.intensity = 90 * kd; darkHalo.material.opacity = 0.55 * kd;
      goldF.update(t, Math.max(0.001, heal)); goldF2.update(t, Math.max(0.001, heal * heal)); goldLight.intensity = 40 * heal; goldHalo.material.opacity = 0.22 * heal;
      coals.material.emissive.set(heal > 0.5 ? 0xffa040 : 0x8a2aff);
      burst.update(t, Math.min(1, bk * 1.6), Math.max(0, (bk - 0.4) / 0.6)); burst.group.scale.setScalar(0.3 + bk * 3.2);
      flash.material.opacity = Math.max(0, Math.sin(Math.min(1, bk * 2.2) * Math.PI)) * 0.8; flash.scale.setScalar(14 + bk * 40);
      spk.forEach(({ h, a, rr, sp: v, ph }) => { const life = (t * v * 0.5 + ph) % 1; h.position.set(Math.cos(a + t * 0.3) * rr * (1 + life * 0.6), life * 30, Math.sin(a + t * 0.3) * rr * (1 + life * 0.6)); h.material.opacity = heal * (1 - life) * 0.9; });
    },
  };
}

// ---------- torch horde on a ridge ----------
// points along a ridge line: [[x,y,z],...]; rows behind. ignite wave from t0 over dur (left to right).
let torchTex = null;
export function torchHorde(scene, ridge, { n = 1600, rows = 7, rowDz = -4, t0 = 0, dur = 2.5, seed = 9, eyes = true, spread = 1.4, size = 2.6, eyeSize = 0.9 } = {}) {
  if (!torchTex) torchTex = N.flameTexture();
  const curve = new THREE.CatmullRomCurve3(ridge.map((p) => new THREE.Vector3(...p)));
  const r = rng(seed), P = [], E = [];
  for (let i = 0; i < n; i++) {
    const u = r(), row = Math.floor(r() * rows), p = curve.getPoint(u);
    const x = p.x + (r() - 0.5) * spread * 3, y = p.y + 2.6 + row * 0.9 + r() * 0.5, z = p.z + row * rowDz + (r() - 0.5) * spread;
    P.push({ x, y, z, u, ph: r() * 6.28 });
    if (eyes && r() < 0.8) E.push({ x: x + (r() - 0.5) * 2, y: y - 1.6, z: z + 0.5, u, ph: r() * 6.28 });
  }
  const mk = (arr, color, size, tex) => {
    const pos = new Float32Array(arr.length * 3), col = new Float32Array(arr.length * 3);
    arr.forEach((q, i) => { pos.set([q.x, q.y, q.z], i * 3); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
    const pts = new THREE.Points(geo, m); scene.add(pts); return { geo, col, pts };
  };
  const T = mk(P, 0xffffff, size, torchTex);
  const Ey = eyes ? mk(E, 0xffffff, eyeSize * 1.6, dotTexture()) : null;
  const cT = new THREE.Color(0xff9a3a), cE = new THREE.Color(0xff1a10);
  return {
    curve,
    update(t, k = 1) {
      P.forEach((q, i) => { const on = Math.min(1, Math.max(0, (t - t0 - q.u * dur) / 0.25)) * k; const fl = 0.75 + 0.25 * Math.sin(t * 13 + q.ph) * Math.sin(t * 7.1 + q.ph * 2); T.col.set([cT.r * on * fl, cT.g * on * fl, cT.b * on * fl], i * 3); });
      T.geo.attributes.color.needsUpdate = true;
      if (Ey) { E.forEach((q, i) => { const on = Math.min(1, Math.max(0, (t - t0 - 0.4 - q.u * dur) / 0.3)) * k; Ey.col.set([cE.r * on, cE.g * on * 0.6, cE.b * on], i * 3); }); Ey.geo.attributes.color.needsUpdate = true; }
    },
  };
}

// ---------- bell tower with a swinging bronze bell ----------
export function bellTower(scene, { x = 0, z = 0, h = 26 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const stone = N.envMat('brick', 0x6a3a2c), roofM = N.envMat('roof', 0xa8231a), bronze = mat(0xb07a30, { metal: 0.9, rough: 0.35 });
  g.add(at(N.mesh(new THREE.BoxGeometry(8, h, 8), stone), 0, h / 2, 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(N.mesh(new THREE.BoxGeometry(1.4, 9, 1.4), stone), sx * 3.3, h + 4.5, sz * 3.3));
  const rf = N.mesh(new THREE.ConeGeometry(6.6, 6, 4), roofM); rf.rotation.y = Math.PI / 4; g.add(at(rf, 0, h + 12, 0)); rf.rotation.y = Math.PI / 4;
  g.add(at(N.mesh(new THREE.BoxGeometry(8.4, 0.8, 8.4), stone), 0, h + 9.2, 0));
  const piv = new THREE.Group(); piv.position.set(0, h + 8.4, 0); g.add(piv);
  const bp = [[0.01, 0], [1.0, 0], [1.3, -0.6], [1.6, -2.6], [2.5, -4.2], [2.4, -4.4], [0.01, -4.3]].map(([r, y]) => new THREE.Vector2(r, y));
  const bell = N.mesh(new THREE.LatheGeometry(bp, 40), bronze); piv.add(bell);
  const clap = N.mesh(new THREE.SphereGeometry(0.45, 12, 10), mat(0x3a2a1a, { metal: 0.6 })); clap.position.y = -3.8; piv.add(clap);
  return { group: g, bell: piv, top: new THREE.Vector3(x, h + 8, z), update(t, swing = 0) { piv.rotation.x = Math.sin(t * 5.2) * 0.55 * swing; clap.position.z = Math.sin(t * 5.2 - 0.5) * 0.5 * swing; } };
}

// ---------- floating embers (warm motes) ----------
// soft round dot for point sprites (embers, eyes) - without a map, points render as hard squares
let dotT = null;
export function dotTexture() {
  if (dotT) return dotT;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); dotT = new THREE.CanvasTexture(c); return dotT;
}
export function emberField(scene, { count = 500, area = 60, height = 30, x = 0, z = 0, y = 0, color = 0xffa050, size = 0.18, seed = 12 } = {}) {
  const r = rng(seed), base = [], pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) base.push([(r() - 0.5) * area, r() * height, (r() - 0.5) * area, r() * 6.28, 0.5 + r()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: size * 1.8, map: dotTexture(), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  pts.position.set(x, y, z); scene.add(pts);
  return { points: pts, update(t, k = 1) { for (let i = 0; i < count; i++) { const [bx, by, bz, ph, sp] = base[i]; pos[i * 3] = bx + Math.sin(t * 0.6 + ph) * 1.2; pos[i * 3 + 1] = (by + t * sp * 1.6) % height; pos[i * 3 + 2] = bz + Math.cos(t * 0.5 + ph) * 1.2; } geo.attributes.position.needsUpdate = true; pts.material.opacity = 0.85 * k; } };
}
