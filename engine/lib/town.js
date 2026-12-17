// TOWN: a fantasy medieval town (realistic textured buildings, NOT blocky) for OHM STORY.
// Layout (y up, units ~ Ohm is 5.7 tall):
//   - plaza: cobbled circle of radius 16 at the origin, with the class-awakening dais at the centre (rune ring)
//   - main street: along z, x in [-6, 6], from z = -90 (far) to z = +45 (near the camera side)
//   - half-timbered houses line the street and ring the plaza; market stalls, barrels, lanterns, banners
//   - distant hills, pines and a castle on the skyline
// createTown(scene, opts) -> { update(t), rune, dais, houses, lanterns, land }
import * as THREE from 'three';
import * as N from './nature.js';
import { rng } from './stage.js';
import { glowSprite } from './forms.js';

const texCache = {};
function canvasTex(key, size, draw, { repeat = [1, 1], srgb = true } = {}) {
  if (!texCache[key]) {
    const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    texCache[key] = t;
  }
  const t = texCache[key].clone(); t.needsUpdate = true; t.repeat.set(...repeat); return t;
}
function noiseOver(g, size, amt, seed) {
  const img = g.getImageData(0, 0, size, size), r = rng(seed);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * amt; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
}

// ---------- textures ----------
function drawCobble(g, S) {
  const r = rng(11); g.fillStyle = '#4a4440'; g.fillRect(0, 0, S, S);
  const rows = 22, h = S / rows;
  for (let y = 0; y < rows; y++) {
    let x = -r() * 40;
    while (x < S) {
      const w = h * (0.8 + r() * 0.7), v = 105 + r() * 45, tint = (r() - 0.5) * 18;
      g.fillStyle = `rgb(${v + tint},${v - 4},${v - 10 - tint})`;
      g.beginPath(); g.ellipse(x + w / 2, y * h + h / 2, w / 2 - 2.5, h / 2 - 2.5, (r() - 0.5) * 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(x + w / 2 - 3, y * h + h / 2 - 3, w / 3, h / 4, 0, 0, Math.PI * 2); g.fill();
      x += w;
    }
  }
  noiseOver(g, S, 22, 5);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(40,50,25,${0.05 + r() * 0.1})`; g.beginPath(); g.arc(r() * S, r() * S, 4 + r() * 18, 0, 7); g.fill(); }
}
function drawPlaster(g, S, base = '#d9ccb0') {
  g.fillStyle = base; g.fillRect(0, 0, S, S); noiseOver(g, S, 16, 9);
  const r = rng(4);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,70,40,${r() * 0.06})`; g.beginPath(); g.arc(r() * S, r() * S, 10 + r() * 60, 0, 7); g.fill(); }
  // timber frame: posts, beams, diagonal braces
  const beam = '#3e2a1c', bw = S * 0.045; g.fillStyle = beam;
  g.fillRect(0, 0, S, bw); g.fillRect(0, S - bw, S, bw);
  for (const x of [0, 0.5, 1]) g.fillRect(x * S - bw / 2, 0, bw, S);
  g.fillRect(0, S * 0.5 - bw / 2, S, bw);
  g.lineWidth = bw; g.strokeStyle = beam;
  g.beginPath(); g.moveTo(0, S * 0.5); g.lineTo(S * 0.5, S); g.moveTo(S, S * 0.5); g.lineTo(S * 0.5, S); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3;
  for (const x of [0.25, 0.75]) { g.beginPath(); g.moveTo(x * S, bw); g.lineTo(x * S, S * 0.5); g.stroke(); }
}
function drawStoneWall(g, S) {
  g.fillStyle = '#5c5650'; g.fillRect(0, 0, S, S); const r = rng(21), rows = 10, h = S / rows;
  for (let y = 0; y < rows; y++) { let x = (y % 2) * -h * 0.6; while (x < S) { const w = h * (1.1 + r() * 1.0), v = 110 + r() * 40; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x + 2, y * h + 2, w - 4, h - 4); x += w; } }
  noiseOver(g, S, 26, 3);
}
function drawRoof(g, S, base = [150, 70, 48]) {
  g.fillStyle = '#3a1e14'; g.fillRect(0, 0, S, S); const r = rng(31), rows = 16, h = S / rows;
  for (let y = 0; y < rows; y++) { let x = (y % 2) * -h * 0.5; while (x < S) { const w = h * 0.95, v = 0.8 + r() * 0.35;
    const gr = g.createLinearGradient(0, y * h, 0, y * h + h); gr.addColorStop(0, `rgb(${base[0] * v * 0.75},${base[1] * v * 0.75},${base[2] * v * 0.75})`); gr.addColorStop(1, `rgb(${base[0] * v},${base[1] * v},${base[2] * v})`);
    g.fillStyle = gr; g.beginPath(); g.roundRect(x + 1.5, y * h + 1, w - 3, h - 1, [0, 0, w * 0.4, w * 0.4]); g.fill(); x += w; } }
  noiseOver(g, S, 18, 8);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(50,70,30,${r() * 0.12})`; g.beginPath(); g.arc(r() * S, r() * S, 6 + r() * 24, 0, 7); g.fill(); }
}
function drawRunes(g, S) {
  g.clearRect(0, 0, S, S); const c = S / 2;
  g.strokeStyle = 'rgba(160,230,255,1)'; g.shadowColor = '#6ad8ff'; g.shadowBlur = 18;
  for (const [rr, lw] of [[0.47, 10], [0.4, 5], [0.24, 6], [0.15, 3]]) { g.lineWidth = lw; g.beginPath(); g.arc(c, c, rr * S, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 5; g.beginPath();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const b = a + Math.PI * 2 / 3; g.moveTo(c + Math.cos(a) * S * 0.4, c + Math.sin(a) * S * 0.4); g.lineTo(c + Math.cos(b) * S * 0.4, c + Math.sin(b) * S * 0.4); }
  g.stroke();
  g.fillStyle = 'rgba(190,240,255,1)'; g.font = `bold ${S * 0.04}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.save(); g.translate(c + Math.cos(a) * S * 0.435, c + Math.sin(a) * S * 0.435); g.rotate(a + Math.PI / 2); g.fillText(glyphs[i], 0, 0); g.restore(); }
}

// ---------- pieces ----------
function gableGeo(w, d, h) {   // triangular prism roof, ridge along x
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  // remap UVs of the slopes to world size so the tile texture keeps its scale
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3, (p.getY(i) + Math.abs(p.getZ(i))) / 3);
  g.computeVertexNormals(); return g;
}

const M = {};
function mats() {
  if (M.ready) return M;
  M.cobble = new THREE.MeshStandardMaterial({ map: canvasTex('cobble', 1024, drawCobble, { repeat: [10, 10] }), roughness: 0.92 });
  M.plaster = [ '#d9ccb0', '#cfc0a0', '#e0d6c0', '#c9b69a' ].map((b, i) => new THREE.MeshStandardMaterial({ map: canvasTex('pl' + i, 512, (g, S) => drawPlaster(g, S, b)), roughness: 0.95 }));
  M.stone = new THREE.MeshStandardMaterial({ map: canvasTex('stonewall', 512, drawStoneWall, { repeat: [2, 1] }), roughness: 0.95 });
  M.roof = [[150, 70, 48], [120, 60, 50], [90, 90, 100], [140, 90, 50]].map((b, i) => new THREE.MeshStandardMaterial({ map: canvasTex('roof' + i, 512, (g, S) => drawRoof(g, S, b)), roughness: 0.85 }));
  M.wood = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.85 });
  M.woodL = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.85 });
  M.window = new THREE.MeshStandardMaterial({ color: 0x1a1a22, emissive: 0xffc070, emissiveIntensity: 0.0, roughness: 0.3, metalness: 0.3 });
  M.windowLit = new THREE.MeshStandardMaterial({ color: 0x2a2010, emissive: 0xffb060, emissiveIntensity: 1.4, roughness: 0.4 });
  M.iron = new THREE.MeshStandardMaterial({ color: 0x222226, metalness: 0.7, roughness: 0.45 });
  M.cloth = [0xb8342a, 0x2a5aa8, 0xd8b040, 0x3a8a4a, 0xe8e0d0].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }));
  M.ready = true; return M;
}
function mesh(geo, m, cast = true) { const x = new THREE.Mesh(geo, m); x.castShadow = cast; x.receiveShadow = true; return x; }

function house(scene, { x, z, ry = 0, w = 7, d = 6, floors = 2, seed = 1, lit = 0.3 }) {
  const r = rng(seed * 101), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const H1 = 3.6, H2 = 3.4, over = 0.35;
  const base = mesh(new THREE.BoxGeometry(w, H1, d), M.stone); base.position.y = H1 / 2; g.add(base);
  const pl = M.plaster[Math.floor(r() * M.plaster.length)];
  let top = H1;
  for (let f = 1; f < floors; f++) {
    const up = mesh(new THREE.BoxGeometry(w + over * 2, H2, d + over * 2), pl); up.position.y = top + H2 / 2; g.add(up);
    const jet = mesh(new THREE.BoxGeometry(w + over * 2 + 0.1, 0.3, d + over * 2 + 0.1), M.wood); jet.position.y = top + 0.15; g.add(jet);
    top += H2;
  }
  const rh = 2.6 + r() * 1.6, roof = mesh(gableGeo(w + over * 2 + 0.8, d + over * 2 + 1.0, rh), M.roof[Math.floor(r() * M.roof.length)]);
  roof.position.y = top; g.add(roof);
  if (r() < 0.7) { const ch = mesh(new THREE.BoxGeometry(0.8, 2.4, 0.8), M.stone); ch.position.set(w * (r() - 0.5) * 0.6, top + rh * 0.7, -d * 0.15); g.add(ch); }
  // front (+z local) door and windows
  const fz = d / 2 + 0.03;
  const door = mesh(new THREE.BoxGeometry(1.4, 2.5, 0.12), M.wood); door.position.set((r() - 0.5) * (w - 3), 1.25, fz); g.add(door);
  const knob = mesh(new THREE.SphereGeometry(0.08, 8, 6), M.iron, false); knob.position.set(door.position.x + 0.45, 1.2, fz + 0.1); g.add(knob);
  const winRow = (y, zz, n, mz) => { for (let i = 0; i < n; i++) {
    const wx = -w / 2 + (i + 0.5) * (w / n); if (y < 3 && Math.abs(wx - door.position.x) < 1.3) continue;
    const isLit = r() < lit, frame = mesh(new THREE.BoxGeometry(1.15, 1.35, 0.1), M.wood); frame.position.set(wx, y, zz); g.add(frame);
    const pane = mesh(new THREE.PlaneGeometry(0.9, 1.1), isLit ? M.windowLit : M.window, false); pane.position.set(wx, y, zz + 0.06 * mz); if (mz < 0) pane.rotation.y = Math.PI; g.add(pane);
    const bar = mesh(new THREE.BoxGeometry(0.08, 1.1, 0.04), M.wood, false); bar.position.set(wx, y, zz + 0.08 * mz); g.add(bar);
    if (r() < 0.35 && y > 3) { const box = mesh(new THREE.BoxGeometry(1.2, 0.35, 0.4), M.woodL); box.position.set(wx, y - 0.8, zz + 0.25 * mz); g.add(box);
      const fl = mesh(new THREE.BoxGeometry(1.05, 0.25, 0.3), M.cloth[Math.floor(r() * 3)], false); fl.position.set(wx, y - 0.55, zz + 0.25 * mz); g.add(fl); }
  } };
  winRow(2.0, fz, Math.max(2, Math.round(w / 2.4)), 1);
  for (let f = 1; f < floors; f++) winRow(H1 + (f - 0.5) * H2, d / 2 + over + 0.03, Math.max(2, Math.round(w / 2.2)), 1);
  scene.add(g); return g;
}

function lantern(scene, x, z, { h = 4.6, light = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const post = mesh(new THREE.CylinderGeometry(0.1, 0.14, h, 8), M.iron); post.position.y = h / 2; g.add(post);
  const arm = mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), M.iron); arm.position.set(0.4, h - 0.1, 0); g.add(arm);
  const cage = mesh(new THREE.BoxGeometry(0.45, 0.6, 0.45), M.iron); cage.position.set(0.8, h - 0.55, 0); g.add(cage);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.36), new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffb050, emissiveIntensity: 2.2 }));
  glass.position.copy(cage.position); g.add(glass);
  const glow = glowSprite(0xffa040, 1.6); glow.position.copy(cage.position); glow.material.opacity = 0.6; g.add(glow);
  let pl = null; if (light) { pl = new THREE.PointLight(0xffa850, 0, 11, 1.7); pl.position.copy(cage.position); g.add(pl); }
  scene.add(g); return { g, glass, glow, light: pl };
}

function stall(scene, x, z, ry, seed) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const table = mesh(new THREE.BoxGeometry(3.2, 0.2, 1.6), M.woodL); table.position.y = 1.6; g.add(table);
  for (const sx of [-1.5, 1.5]) for (const sz of [-0.7, 0.7]) { const leg = mesh(new THREE.BoxGeometry(0.15, sz < 0 ? 3.6 : 1.6, 0.15), M.wood); leg.position.set(sx, sz < 0 ? 1.8 : 0.8, sz); g.add(leg); }
  const cloth = mesh(new THREE.PlaneGeometry(3.6, 2.2), M.cloth[Math.floor(r() * M.cloth.length)]); cloth.rotation.x = -Math.PI / 2 + 0.45; cloth.position.set(0, 3.3, 0); g.add(cloth);
  const goods = [0xd84a2a, 0xe8c040, 0x6aa83a, 0xa86a3a];
  for (let i = 0; i < 9; i++) { const b = mesh(new THREE.SphereGeometry(0.16 + r() * 0.08, 8, 6), new THREE.MeshStandardMaterial({ color: goods[Math.floor(r() * 4)], roughness: 0.6 })); b.position.set(-1.3 + (i % 5) * 0.62, 1.85, -0.3 + Math.floor(i / 5) * 0.5); g.add(b); }
  scene.add(g); return g;
}
function barrel(scene, x, z, s = 1) {
  const b = mesh(new THREE.CylinderGeometry(0.55 * s, 0.5 * s, 1.3 * s, 14), M.woodL); b.position.set(x, 0.65 * s, z); scene.add(b);
  for (const y of [0.25, 1.05]) { const ring = mesh(new THREE.TorusGeometry(0.56 * s, 0.04, 6, 20), M.iron, false); ring.rotation.x = Math.PI / 2; ring.position.set(x, y * s, z); scene.add(ring); }
}
function banner(scene, x, z, h, color) {
  const pole = mesh(new THREE.CylinderGeometry(0.07, 0.09, h, 8), M.wood); pole.position.set(x, h / 2, z); scene.add(pole);
  const geo = new THREE.PlaneGeometry(1.3, 2.4, 6, 8); geo.translate(0.7, -1.2, 0);
  const flag = mesh(geo, M.cloth[color % M.cloth.length]); flag.position.set(x + 0.05, h - 0.2, z); scene.add(flag);
  return { flag, base: geo.attributes.position.array.slice() };
}

function castle(scene, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  const stone = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.95 }), roof = new THREE.MeshStandardMaterial({ color: 0x3a4a7a, roughness: 0.7 });
  const keep = mesh(new THREE.BoxGeometry(14, 16, 12), stone); keep.position.y = 8; g.add(keep);
  for (const [tx, tz, th] of [[-9, 0, 24], [9, 0, 22], [0, -7, 28], [-5, 7, 18], [6, 7, 19]]) {
    const t = mesh(new THREE.CylinderGeometry(2.4, 2.6, th, 14), stone); t.position.set(tx, th / 2, tz); g.add(t);
    const c = mesh(new THREE.ConeGeometry(3.1, 6, 14), roof); c.position.set(tx, th + 3, tz); g.add(c);
  }
  const wall = mesh(new THREE.BoxGeometry(34, 8, 2), stone); wall.position.set(0, 4, 9); g.add(wall);
  scene.add(g); return g;
}

// ---------- the town ----------
export function createTown(scene, { seed = 7, sky = 'day', lanternLights = 4, crowdFree = [] } = {}) {
  mats();
  const skies = {
    day: { top: 0x3f78c8, horizon: 0xcfe4ff, ground: 0x6a6050, sunDir: [0.5, 0.55, 0.4], sunColor: 0xfff4d8, glow: 0.5, fog: [0xbfd6ee, 0.0042] },
    sunset: { top: 0x2b3f86, horizon: 0xffa064, ground: 0x4a3a34, sunDir: [-0.7, 0.12, -0.6], sunColor: 0xffd0a0, glow: 1.0, fog: [0xd89a7a, 0.0075] },
  }[sky];
  N.sky(scene, skies);
  scene.fog = new THREE.FogExp2(...skies.fog);
  const land = N.terrain(scene, { size: 420, seg: 160, height: 22, seed: 12, pathWidth: 70, grass: [0x4f7a2c, 0x6a8a38, 0x3d6327] });
  land.mesh.position.y = -0.35;
  const r = rng(seed);

  // cobbled ground: plaza disc + street strip (slightly above the terrain)
  const ground = mesh(new THREE.PlaneGeometry(150, 220), M.cobble, false); ground.material = M.cobble.clone(); ground.material.map = M.cobble.map.clone(); ground.material.map.repeat.set(16, 24); ground.material.map.needsUpdate = true;
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0.0, -20); scene.add(ground);

  // dais + runes at the plaza centre
  const dais = mesh(new THREE.CylinderGeometry(3.6, 3.9, 0.45, 40), M.stone); dais.position.y = 0.22; scene.add(dais);
  const daisTop = mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.06, 40), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.8 })); daisTop.position.y = 0.47; scene.add(daisTop);
  const runeTex = canvasTex('runes', 1024, drawRunes);
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  rune.material.color.setRGB(0.6, 1.0, 1.3);
  rune.rotation.x = -Math.PI / 2; rune.position.y = 0.52; scene.add(rune);

  // houses: around the plaza (skip the street openings on +z and -z) and along the street
  const houses = [];
  const ring = 21;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const dirZ = Math.cos(a); if (Math.abs(dirZ) > 0.86) continue;
    const x = Math.sin(a) * ring, z = Math.cos(a) * ring;
    houses.push(house(scene, { x, z, ry: a + Math.PI, w: 8 + r() * 2, d: 6.5, floors: 2 + (r() < 0.4 ? 1 : 0), seed: seed + i, lit: 0.25 }));
  }
  for (const side of [-1, 1]) {
    for (let z = -26, k = 0; z > -95; k++) { const w = 7 + r() * 3; houses.push(house(scene, { x: side * (7 + 3.4), z: z - w / 2, ry: -side * Math.PI / 2, w, d: 6.5, floors: 2 + (r() < 0.45 ? 1 : 0), seed: seed + 40 + k * 2 + side, lit: 0.3 })); z -= w + 0.4; }
    for (let z = 24, k = 0; z < 60; k++) { const w = 7 + r() * 3; houses.push(house(scene, { x: side * (7 + 3.4), z: z + w / 2, ry: -side * Math.PI / 2, w, d: 6.5, floors: 2 + (r() < 0.45 ? 1 : 0), seed: seed + 90 + k * 2 + side, lit: 0.3 })); z += w + 0.4; }
  }
  // props
  const lanterns = [];
  const lpos = [[-5.6, -30], [5.6, -42], [-5.6, -54], [5.6, -18], [-12, 8], [12, -8], [-5.6, 30], [5.6, 40]];
  lpos.forEach(([x, z], i) => lanterns.push(lantern(scene, x, z, { light: i < lanternLights })));
  stall(scene, -13, -6, Math.PI / 2 + 0.3, 3); stall(scene, 13, 4, -Math.PI / 2 - 0.3, 5); stall(scene, 4.2, -36, -Math.PI / 2, 7); stall(scene, -4.2, -62, Math.PI / 2, 9);
  for (const [x, z] of [[-14.5, -1], [-14, 1.2], [14.8, -1.5], [5, -30], [-5, -48], [-5.2, -47], [5, -70]]) barrel(scene, x, z, 0.9 + r() * 0.2);
  const banners = [banner(scene, -9, -14, 7, 0), banner(scene, 9, -14, 7, 1), banner(scene, -9, 14, 7, 1), banner(scene, 9, 14, 7, 0)];
  // well / statue at the plaza edge
  const well = mesh(new THREE.CylinderGeometry(1.4, 1.5, 1.2, 20, 1, true), M.stone); well.position.set(-10, 0.6, 10); scene.add(well);

  // skyline: castle, pines on the hills
  castle(scene, -40, -190, 1.6);
  const far = []; for (let i = 0; i < 520; i++) { const a = r() * Math.PI * 2, d = 75 + r() * 120; const px = Math.cos(a) * d, pz = Math.sin(a) * d - 20; far.push([px, pz]); }
  N.forest(scene, { positions: far, heightAt: land.heightAt, seed: 8, kind: 'pine', leaf: 0x2f5a2c, leafVary: 0x4f7a34, variants: 3, scale: [1.1, 2.0] });
  const birds = new THREE.Group(); scene.add(birds);

  function update(t, { runeGlow = 0.35, lanternK = 1 } = {}) {
    N.tick(t);
    rune.material.opacity = runeGlow; rune.rotation.z = t * 0.15;
    for (const l of lanterns) { const f = 1 + Math.sin(t * 9 + l.g.position.z) * 0.08; if (l.light) l.light.intensity = 7 * lanternK * f; l.glow.material.opacity = 0.55 * lanternK * f; }
    for (const b of banners) {
      const p = b.flag.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { const x0 = b.base[i * 3], y0 = b.base[i * 3 + 1]; p.setZ(i, Math.sin(t * 3 + x0 * 2.5 + y0 * 0.6) * 0.18 * x0); }
      p.needsUpdate = true; b.flag.geometry.computeVertexNormals();
    }
  }
  update(0);
  return { update, rune, dais, houses, lanterns, land, ground };
}
