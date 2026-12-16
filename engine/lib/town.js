// Town: a realistic-looking (non-blocky) old European town built from code, plus interiors
// (restaurant, hotel room) and story props (working clocks, a swinging bell, a notice board with Thai text).
// Same idea as nature.js: Ohm and the NPCs stay blocky; the world around them looks real.
// Static parts are merged per material (Batcher) so the CPU renderer stays fast.
//
//   const T = await import('../../lib/town.js');  await T.loadFonts();
//   const town = T.buildTown(scene, { ... });   town.setClocks(h, m, s); town.bell.swing(angle);
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './stage.js';

// ---------- fonts (Thai): Kanit for UI/subtitles, Chonburi for old signs. Both SIL OFL (free for commercial use)
let fontsReady = null;
export function loadFonts() {
  if (fontsReady) return fontsReady;
  const list = [['Chonburi', '/assets/fonts/Chonburi-Regular.ttf', '400'], ['Kanit', '/assets/fonts/Kanit-SemiBold.ttf', '600'], ['Kanit', '/assets/fonts/Kanit-Bold.ttf', '700']];
  fontsReady = Promise.all(list.map(async ([fam, url, weight]) => { const f = new FontFace(fam, `url(${url})`, { weight }); await f.load(); document.fonts.add(f); }));
  return fontsReady;
}

// ---------- canvas textures (deterministic) ----------
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { srgb = true, repeat = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4; return t;
}
const hex = (c) => '#' + new THREE.Color(c).getHexString();
function shade(c, k) { const col = new THREE.Color(c); col.multiplyScalar(k); return hex(col.getHex()); }
function noise(g, w, h, strength, r) {
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * strength; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
const texCache = {};
function cached(key, fn) { return texCache[key] || (texCache[key] = fn()); }

export function cobbleTextures(seed = 3) {
  return cached('cobble' + seed, () => {
    const S = 1024, [c, g] = canvas(S), [cb, gb] = canvas(S), r = rng(seed);
    g.fillStyle = '#2e2a26'; g.fillRect(0, 0, S, S); gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);
    const rows = 16, rh = S / rows;
    for (let y = 0; y < rows; y++) {
      let x = (y % 2) * rh * 0.5 - rh;
      while (x < S) {
        const w = rh * (0.8 + r() * 0.5), pad = 3 + r() * 3;
        const base = new THREE.Color().setHSL(0.07 + r() * 0.04, 0.08 + r() * 0.08, 0.32 + r() * 0.16);
        for (const [gg, col] of [[g, hex(base.getHex())], [gb, '#aaa']]) {
          gg.fillStyle = col; gg.beginPath();
          gg.roundRect(x + pad, y * rh + pad, w - pad * 2, rh - pad * 2, rh * 0.3); gg.fill();
          // wrap horizontally so the texture tiles
          if (x + w > S) { gg.beginPath(); gg.roundRect(x - S + pad, y * rh + pad, w - pad * 2, rh - pad * 2, rh * 0.3); gg.fill(); }
        }
        // top highlight on each stone (worn, rounded look)
        const gr = g.createLinearGradient(0, y * rh, 0, (y + 1) * rh);
        gr.addColorStop(0, 'rgba(255,240,220,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)');
        g.fillStyle = gr; g.beginPath(); g.roundRect(x + pad, y * rh + pad, w - pad * 2, rh - pad * 2, rh * 0.3); g.fill();
        x += w;
      }
    }
    noise(g, S, S, 22, r); gb.filter = 'blur(3px)'; gb.drawImage(cb, 0, 0);
    return { map: tex(c), bump: tex(cb, { srgb: false }) };
  });
}

function plasterTexture(color, seed = 1) {
  return cached('plaster' + color + seed, () => {
    const S = 256, [c, g] = canvas(S), r = rng(seed);
    g.fillStyle = hex(color); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) { // soft stains
      const x = r() * S, y = r() * S, rad = 10 + r() * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const a = 0.04 + r() * 0.06; gr.addColorStop(0, `rgba(60,40,20,${a})`); gr.addColorStop(1, 'rgba(60,40,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
    noise(g, S, S, 14, r); return tex(c);
  });
}

function roofTexture(color, seed = 2) {
  return cached('roof' + color + seed, () => {
    const S = 256, [c, g] = canvas(S), r = rng(seed), rows = 8, cols = 6;
    g.fillStyle = shade(color, 0.45); g.fillRect(0, 0, S, S);
    for (let y = 0; y < rows; y++) for (let x = -1; x < cols + 1; x++) {
      const tw = S / cols, th = S / rows, ox = (y % 2) * tw * 0.5;
      const col = new THREE.Color(color).multiplyScalar(0.75 + r() * 0.4);
      const gr = g.createLinearGradient(0, y * th, 0, (y + 1) * th);
      gr.addColorStop(0, hex(col.clone().multiplyScalar(0.7).getHex())); gr.addColorStop(1, hex(col.getHex()));
      g.fillStyle = gr; g.beginPath(); g.roundRect(x * tw + ox + 1.5, y * th, tw - 3, th - 2, [0, 0, tw * 0.4, tw * 0.4]); g.fill();
    }
    noise(g, S, S, 16, r); return tex(c);
  });
}

function stoneBlockTexture(color = 0x8a8278, seed = 4) {
  return cached('stone' + color + seed, () => {
    const S = 256, [c, g] = canvas(S), r = rng(seed), rows = 6;
    g.fillStyle = shade(color, 0.55); g.fillRect(0, 0, S, S);
    for (let y = 0; y < rows; y++) {
      let x = -(y % 2) * 30;
      while (x < S) {
        const w = 50 + r() * 40, th = S / rows;
        g.fillStyle = hex(new THREE.Color(color).multiplyScalar(0.8 + r() * 0.35).getHex());
        g.fillRect(x + 2, y * th + 2, w - 4, th - 4); x += w;
      }
    }
    noise(g, S, S, 24, r); return tex(c);
  });
}

function woodTexture(color = 0x6a4a2e, seed = 5, planks = 6) {
  return cached('wood' + color + seed + planks, () => {
    const S = 256, [c, g] = canvas(S), r = rng(seed), pw = S / planks;
    for (let i = 0; i < planks; i++) {
      g.fillStyle = hex(new THREE.Color(color).multiplyScalar(0.8 + r() * 0.35).getHex()); g.fillRect(i * pw, 0, pw, S);
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
      for (let k = 0; k < 6; k++) { g.beginPath(); const x0 = i * pw + r() * pw; g.moveTo(x0, 0); g.bezierCurveTo(x0 + 6, S * 0.3, x0 - 6, S * 0.6, x0 + 3, S); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(i * pw, 0, 2, S);
    }
    noise(g, S, S, 10, r); return tex(c);
  });
}

// ---------- materials ----------
const matCache = {};
export function material(key, make) { return matCache[key] || (matCache[key] = make()); }
const std = (o) => new THREE.MeshStandardMaterial(o);
export const MATS = {
  cobble: () => material('cobble', () => { const t = cobbleTextures(); return std({ map: t.map, bumpMap: t.bump, bumpScale: 2.5, roughness: 0.9 }); }),
  plaster: (c) => material('plaster' + c, () => std({ map: plasterTexture(c), roughness: 0.95 })),
  roof: (c) => material('roof' + c, () => std({ map: roofTexture(c), roughness: 0.8 })),
  stone: (c = 0x8a8278) => material('stone' + c, () => std({ map: stoneBlockTexture(c), roughness: 0.92 })),
  wood: (c = 0x4a3020) => material('wood' + c, () => std({ map: woodTexture(c), roughness: 0.75 })),
  iron: () => material('iron', () => std({ color: 0x1c1c20, roughness: 0.45, metalness: 0.8 })),
  brass: () => material('brass', () => std({ color: 0xb08a3e, roughness: 0.35, metalness: 0.9 })),
  glassDark: () => material('glassDark', () => std({ color: 0x15181e, roughness: 0.15, metalness: 0.6 })),
  // lit windows share one material so a whole town's lights can be dimmed/brightened at once
  glassLit: () => material('glassLit', () => std({ color: 0x2a1a08, emissive: 0xffb45a, emissiveIntensity: 1.4, roughness: 0.3 })),
  lampGlow: () => material('lampGlow', () => std({ color: 0x3a2a10, emissive: 0xffc070, emissiveIntensity: 3, roughness: 0.3 })),
  dark: () => material('dark', () => std({ color: 0x0b0a09, roughness: 1 })),
};

// box with world-scale UVs (texture size stays constant whatever the box size)
export function boxGeo(w, h, d, uvScale = 4) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / uvScale, uv.getY(k) * dims[f][1] / uvScale); }
  return g;
}

// ---------- batcher: collect static meshes, merge them per material ----------
export class Batcher {
  constructor() { this.groups = new Map(); this.m = new THREE.Matrix4(); }
  add(geo, mat, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], parent = null } = {}) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    const obj = new THREE.Object3D(); obj.position.set(...pos); obj.rotation.set(...rot); obj.scale.set(...scale); obj.updateMatrix();
    let m = obj.matrix; if (parent) m = parent.clone().multiply(m);
    g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!this.groups.has(mat)) this.groups.set(mat, []);
    this.groups.get(mat).push(g);
  }
  flush(scene, { castShadow = true, receiveShadow = true } = {}) {
    const out = [];
    for (const [mat, geos] of this.groups) {
      const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
      mesh.castShadow = castShadow; mesh.receiveShadow = receiveShadow; scene.add(mesh); out.push(mesh);
      geos.forEach((g) => g.dispose());
    }
    this.groups.clear(); return out;
  }
}
const M4 = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));

// ---------- house: front faces local +z; placed with origin at front-centre, ground level ----------
const WALLS = [0xe8dcc4, 0xd9c7a4, 0xc9b89a, 0xe2d2b8, 0xbfa88a, 0xd8c2a0, 0xa8b0a0, 0xc8a890];
const ROOFS = [0x7a3a26, 0x5a2e22, 0x3a3c44, 0x6a4030, 0x4a4a52];
export function house(B, { x = 0, z = 0, ry = 0, w = 16, d = 14, floors = 2, storey = 10, seed = 1, lit = 0.5, gableFront = null, wall = null, roof = null, shop = false, door = true } = {}) {
  const r = rng(seed * 7919 + 13);
  const P = M4(x, 0, z, ry);
  const wallC = wall ?? WALLS[Math.floor(r() * WALLS.length)], roofC = roof ?? ROOFS[Math.floor(r() * ROOFS.length)];
  const h = floors * storey + 1.5, gf = gableFront ?? r() < 0.5;
  const wallM = MATS.plaster(wallC), stoneM = MATS.stone(0x7a7268), woodM = MATS.wood(0x3a2618);
  const add = (geo, mat, pos, rot = [0, 0, 0]) => B.add(geo, mat, { pos, rot, parent: P });
  add(boxGeo(w, h, d, 6), wallM, [0, h / 2, -d / 2]);                                 // walls
  add(boxGeo(w + 0.3, 1.6, d + 0.3, 3), stoneM, [0, 0.8, -d / 2]);                   // stone plinth
  for (let f = 1; f < floors; f++) add(boxGeo(w + 0.25, 0.45, 0.35, 3), woodM, [0, f * storey + 1.2, 0.05]); // floor beams
  // timber framing on the upper floors of some houses
  if (r() < 0.55) for (let f = 1; f < floors; f++) {
    const y0 = f * storey + 1.4, y1 = y0 + storey - 0.4;
    for (const px of [-w / 2 + 0.3, w / 2 - 0.3]) add(boxGeo(0.5, y1 - y0, 0.25, 3), woodM, [px, (y0 + y1) / 2, 0.06]);
    const diag = Math.hypot(w / 4, y1 - y0);
    for (const sx of [-1, 1]) add(boxGeo(0.35, diag, 0.2, 3), woodM, [sx * w * 0.38, (y0 + y1) / 2, 0.07], [0, 0, sx * Math.atan2(w / 4, y1 - y0)]);
  }
  // windows
  const nWin = Math.max(1, Math.floor((w - 2) / 5.5));
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < nWin; i++) {
      const wx = -w / 2 + (w / nWin) * (i + 0.5);
      if (f === 0 && door && i === Math.floor(nWin / 2)) continue;   // door goes here
      const ww = f === 0 && shop ? 4.6 : 2.8, wh = f === 0 && shop ? 5 : 4.4, wy = f * storey + (f === 0 ? 4.6 : 5.2);
      add(boxGeo(ww + 0.6, wh + 0.6, 0.3, 2), woodM, [wx, wy, 0.05]);                 // frame
      add(new THREE.PlaneGeometry(ww, wh), r() < lit ? MATS.glassLit() : MATS.glassDark(), [wx, wy, 0.22]);
      add(boxGeo(0.12, wh, 0.12, 2), woodM, [wx, wy, 0.27]);                            // mullions
      add(boxGeo(ww, 0.12, 0.12, 2), woodM, [wx, wy + wh * 0.1, 0.27]);
      add(boxGeo(ww + 1.0, 0.3, 0.7, 2), stoneM, [wx, wy - wh / 2 - 0.35, 0.3]);       // sill
      if (f > 0 && r() < 0.5) for (const s of [-1, 1]) add(boxGeo(ww * 0.55, wh + 0.2, 0.15, 2), MATS.wood(r() < 0.5 ? 0x2e4a3a : 0x5a2a22), [wx + s * (ww * 0.55 / 2 + ww / 2 + 0.3), wy, 0.15]); // shutters
    }
  }
  if (door) {
    const dx = -w / 2 + (w / nWin) * (Math.floor(nWin / 2) + 0.5);
    add(boxGeo(4.4, 8.0, 0.5, 2), stoneM, [dx, 4.0, 0.0]);
    add(boxGeo(3.4, 7.2, 0.2, 2), MATS.wood(r() < 0.5 ? 0x4a2a18 : 0x2a3a4a), [dx, 3.6 + 0.1, 0.2]);
    add(boxGeo(5, 0.4, 1.6, 2), stoneM, [dx, 0.2, 0.6]);                                // step
    add(new THREE.SphereGeometry(0.18, 8, 6), MATS.brass(), [dx + 1.1, 3.6, 0.38]);
  }
  // roof
  const oh = 1.0, roofM = MATS.roof(roofC);
  if (!gf) { // ridge parallel to the street: the sloped roof faces the camera
    const rh = d * 0.42, half = d / 2 + oh, L = Math.hypot(half, rh), a = Math.atan2(rh, half);
    for (const s of [1, -1]) add(boxGeo(w + oh * 2, 0.5, L, 5), roofM, [0, h + rh / 2, -d / 2 + s * half / 2], [s * a, 0, 0]);
    const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rh)]);
    for (const s of [1, -1]) add(new THREE.ShapeGeometry(tri), wallM, [s * (w / 2 - 0.02), h, -d / 2], [0, s * Math.PI / 2, 0]);
  } else {   // gable faces the street
    const rh = w * 0.55, half = w / 2 + oh, L = Math.hypot(half, rh), a = Math.atan2(rh, half);
    for (const s of [1, -1]) add(boxGeo(L, 0.5, d + oh * 2, 5), roofM, [s * half / 2, h + rh / 2, -d / 2], [0, 0, -s * a]);
    const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)]);
    add(new THREE.ShapeGeometry(tri), wallM, [0, h, 0.01]);
    add(new THREE.ShapeGeometry(tri), wallM, [0, h, -d - 0.01], [0, Math.PI, 0]);
    add(boxGeo(2.0, 2.6, 0.3, 2), woodM, [0, h + rh * 0.4, 0.1]);                       // attic window
    add(new THREE.PlaneGeometry(1.5, 2.1), r() < lit * 0.6 ? MATS.glassLit() : MATS.glassDark(), [0, h + rh * 0.4, 0.27]);
  }
  if (r() < 0.7) add(boxGeo(1.6, 5, 1.6, 3), MATS.stone(0x6a5a50), [w * (r() - 0.5) * 0.6, h + 3.5, -d * 0.6]); // chimney
  return { h, w, d, wallC };
}

// a row of houses along a street that runs along z. side = -1 (left, x<0, facing +x) or +1 (right, facing -x)
export function streetRow(B, { side = -1, z0 = -100, z1 = 20, streetHalf = 16, seed = 1, lit = 0.5, skip = [] } = {}) {
  const r = rng(seed * 101 + 7); let z = z0; const out = [];
  while (z < z1) {
    const w = 13 + Math.floor(r() * 4) * 2.5;
    const cz = z + w / 2;
    if (!skip.some(([a, b]) => cz > a && cz < b)) {
      const floors = r() < 0.35 ? 3 : 2;
      house(B, { x: side * streetHalf, z: cz, ry: side < 0 ? Math.PI / 2 : -Math.PI / 2, w, d: 14 + r() * 4, floors, seed: Math.floor(r() * 1e6), lit, shop: r() < 0.3 });
      out.push(cz);
    }
    z += w + 0.05;
  }
  return out;
}

// ---------- street with sidewalks, along z, centred on x = 0 ----------
export function street(scene, B, { length = 260, z = -60, width = 20, walk = 6, groundColor = 0x3a3428 } = {}) {
  const road = new THREE.PlaneGeometry(width, length); road.rotateX(-Math.PI / 2);
  const uv = road.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / 9, uv.getY(i) * length / 9);
  const rm = new THREE.Mesh(road, MATS.cobble()); rm.position.set(0, 0, z); rm.receiveShadow = true; scene.add(rm);
  for (const s of [-1, 1]) {
    B.add(boxGeo(walk, 0.35, length, 3), MATS.stone(0x8a847a), { pos: [s * (width / 2 + walk / 2), 0.17, z] });
    B.add(boxGeo(0.5, 0.42, length, 2), MATS.stone(0x6a665e), { pos: [s * (width / 2 + 0.25), 0.2, z] });  // kerb
  }
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), std({ color: groundColor, roughness: 1 }));
  gnd.rotation.x = -Math.PI / 2; gnd.position.y = -0.05; gnd.receiveShadow = true; scene.add(gnd);
  return { halfWidth: width / 2 + walk };
}

// ---------- clock face with moving hands ----------
function clockFaceTexture(style = 'tower') {
  return cached('clock' + style, () => {
    const S = 512, [c, g] = canvas(S), R = S / 2;
    g.fillStyle = style === 'tower' ? '#efe6cf' : '#f4ecd8'; g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.fill();
    const gr = g.createRadialGradient(R, R, R * 0.2, R, R, R); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(90,60,20,0.35)');
    g.fillStyle = gr; g.fill();
    g.strokeStyle = '#1e1a14'; g.lineWidth = 14; g.beginPath(); g.arc(R, R, R - 10, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.arc(R, R, R * 0.7, 0, Math.PI * 2); g.stroke();
    const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    g.fillStyle = '#1e1a14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 58px serif';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.save(); g.translate(R + Math.sin(a) * R * 0.83, R - Math.cos(a) * R * 0.83); g.rotate(a); g.fillText(roman[i], 0, 0); g.restore();
    }
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, l = i % 5 ? 10 : 22; g.lineWidth = i % 5 ? 3 : 6; g.beginPath(); g.moveTo(R + Math.sin(a) * (R * 0.7), R - Math.cos(a) * (R * 0.7)); g.lineTo(R + Math.sin(a) * (R * 0.7 - l), R - Math.cos(a) * (R * 0.7 - l)); g.stroke(); }
    return tex(c, { repeat: false });
  });
}
export function clockFace({ radius = 2, style = 'tower', seconds = true, rim = 0x2a241c } = {}) {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), std({ map: clockFaceTexture(style), roughness: 0.6, emissive: 0xffffff, emissiveMap: clockFaceTexture(style), emissiveIntensity: 0 }));
  g.add(face);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.07, 8, 48), std({ color: rim, roughness: 0.4, metalness: 0.7 }));
  g.add(ring);
  const handM = std({ color: 0x14110e, roughness: 0.4, metalness: 0.5 });
  const mk = (len, wid, z) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wid, len, 0.04 * radius), handM); m.position.y = len * 0.4; m.castShadow = true; p.add(m); p.position.z = z; g.add(p); return p; };
  const hourH = mk(radius * 0.55, radius * 0.07, 0.04 * radius), minH = mk(radius * 0.8, radius * 0.045, 0.08 * radius);
  const secH = seconds ? (() => { const p = mk(radius * 0.85, radius * 0.018, 0.11 * radius); p.children[0].material = std({ color: 0x8a1a12, roughness: 0.4 }); return p; })() : null;
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.06, radius * 0.06, radius * 0.1, 12).rotateX(Math.PI / 2), handM).translateZ(radius * 0.1));
  return {
    group: g, face,
    // time in hours (float). Hands move continuously; pass a stepped value for a ticking second hand.
    setTime(h, m = null, s = null) {
      const H = m === null ? h : h + m / 60 + (s || 0) / 3600;
      hourH.rotation.z = -((H % 12) / 12) * Math.PI * 2;
      minH.rotation.z = -((H * 60) % 60 / 60) * Math.PI * 2;
      if (secH) secH.rotation.z = -((H * 3600) % 60 / 60) * Math.PI * 2;
    },
    setGlow(k) { face.material.emissiveIntensity = k; },
  };
}
// ticking time: the second hand jumps once per second (with a tiny overshoot), stops at tStop
export function tickTime(t, start = 6.5, tStop = Infinity) {
  const tt = Math.min(t, tStop), sec = Math.floor(tt), f = tt - sec;
  const jump = f < 0.12 ? Math.sin((f / 0.12) * Math.PI) * 0.15 + f / 0.12 : 1;
  return start + (sec + Math.min(1, jump)) / 3600;
}

// ---------- clock tower with a swinging bell ----------
export function clockTower(scene, B, { x = 0, z = -120, w = 14, h = 64, clockY = null, roofColor = 0x2e3036 } = {}) {
  const stone = MATS.stone(0x8a8070), dark = MATS.stone(0x5a544a);
  B.add(boxGeo(w, h, w, 6), stone, { pos: [x, h / 2, z] });
  B.add(boxGeo(w + 1.5, 3, w + 1.5, 4), dark, { pos: [x, 1.5, z] });
  for (const y of [h * 0.35, h * 0.62, h]) B.add(boxGeo(w + 1.2, 1.0, w + 1.2, 3), dark, { pos: [x, y, z] });
  // arched door + narrow windows
  B.add(boxGeo(5.5, 10, 0.6, 2), dark, { pos: [x, 5, z + w / 2] });
  B.add(boxGeo(4.4, 9, 0.3, 2), MATS.wood(0x3a2414), { pos: [x, 4.5, z + w / 2 + 0.25] });
  for (const y of [h * 0.25, h * 0.48]) B.add(new THREE.PlaneGeometry(1.4, 4.5), MATS.glassDark(), { pos: [x, y, z + w / 2 + 0.02] });
  // belfry: four corner pillars, open arches, the bell inside
  const by = h + 0.5, bh = 14;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(boxGeo(2.6, bh, 2.6, 4), stone, { pos: [x + sx * (w / 2 - 1.3), by + bh / 2, z + sz * (w / 2 - 1.3)] });
  B.add(boxGeo(w + 1.6, 1.6, w + 1.6, 4), dark, { pos: [x, by + bh + 0.8, z] });
  const roof = new THREE.ConeGeometry((w + 2) * 0.72, 18, 4, 1); roof.rotateY(Math.PI / 4);
  B.add(roof, MATS.roof(roofColor), { pos: [x, by + bh + 1.6 + 9, z] });
  B.add(new THREE.CylinderGeometry(0.15, 0.15, 5, 6), MATS.iron(), { pos: [x, by + bh + 1.6 + 20, z] });
  const bellPivot = new THREE.Group(); bellPivot.position.set(x, by + bh - 1.5, z); scene.add(bellPivot);
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(1.2 + Math.pow(t, 2.2) * 2.6 - (t > 0.92 ? (t - 0.92) * 4 : 0), -t * 6)); }
  const bellMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), MATS.brass()); bellMesh.castShadow = true;
  bellMesh.position.y = -0.6; bellPivot.add(bellMesh);
  bellPivot.add(new THREE.Mesh(new THREE.BoxGeometry(w - 3, 0.8, 0.8), MATS.wood(0x2a1a10)));
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), MATS.iron()); clapper.position.y = -6; bellPivot.add(clapper);
  // four clock faces
  const cy = clockY ?? h * 0.82, clocks = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2, c = clockFace({ radius: w * 0.36 });
    c.group.position.set(x + Math.sin(a) * (w / 2 + 0.32), cy, z + Math.cos(a) * (w / 2 + 0.32)); c.group.rotation.y = a;
    scene.add(c.group); clocks.push(c);
    B.add(boxGeo(w * 0.86, w * 0.86, 0.5, 4), dark, { pos: [x + Math.sin(a) * (w / 2), cy, z + Math.cos(a) * (w / 2)], rot: [0, a, 0] });
  }
  return {
    clocks, bellPivot, clockPos: [x, cy, z + w / 2 + 0.32], bellPos: [x, by + bh - 4, z], top: by + bh,
    setTime(H) { clocks.forEach((c) => c.setTime(H)); },
    swing(angle) { bellPivot.rotation.x = angle; clapper.position.z = Math.sin(angle * 1.3) * -0.8; },
  };
}

// ---------- street lamp (iron post + lantern); light=false skips the PointLight (cheaper) ----------
export function lampPost(scene, B, x, z, { h = 13, light = true, color = 0xffb860, intensity = 40, distance = 30 } = {}) {
  const iron = MATS.iron();
  B.add(new THREE.CylinderGeometry(0.22, 0.32, h, 10), iron, { pos: [x, h / 2, z] });
  B.add(new THREE.CylinderGeometry(0.55, 0.65, 1.2, 10), iron, { pos: [x, 0.6, z] });
  B.add(new THREE.CylinderGeometry(0.8, 0.5, 0.35, 6), iron, { pos: [x, h + 2.6, z] });
  B.add(new THREE.ConeGeometry(0.95, 0.9, 6), iron, { pos: [x, h + 3.2, z] });
  B.add(new THREE.CylinderGeometry(0.6, 0.42, 2.2, 6), MATS.lampGlow(), { pos: [x, h + 1.3, z] });
  let pl = null;
  if (light) { pl = new THREE.PointLight(color, intensity, distance, 1.5); pl.position.set(x, h + 1.0, z); scene.add(pl); }
  return pl;
}

// ---------- notice board with the town rules (Thai), focus(i, k) highlights one rule ----------
export function noticeBoard(scene, B, { x = 0, z = 0, ry = 0, title = 'ประกาศ', subtitle = '', rules = [], w = 10, h = 12.5, postH = 6 } = {}) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = ry; scene.add(group);
  const P = M4(x, 0, z, ry);
  const wood = MATS.wood(0x3a2616);
  for (const s of [-1, 1]) B.add(boxGeo(0.8, postH + h + 1.2, 0.8, 3), wood, { pos: [s * (w / 2 + 0.2), (postH + h + 1.2) / 2, -0.2], parent: P });
  B.add(boxGeo(w + 1.4, h + 1.0, 0.5, 3), wood, { pos: [0, postH + h / 2, -0.35], parent: P });
  B.add(boxGeo(w + 3.0, 0.4, 2.4, 3), MATS.roof(0x4a2e22), { pos: [0, postH + h + 1.6, 0.0], rot: [0.25, 0, 0], parent: P });
  const S = 1024, [c, g] = canvas(S, Math.round(S * h / w));
  const t = tex(c, { repeat: false });
  const mat = std({ map: t, roughness: 0.85, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.0 });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); plane.position.set(0, postH + h / 2, -0.05); plane.receiveShadow = true;
  group.add(plane);
  const r0 = rng(77); const stains = []; for (let i = 0; i < 30; i++) stains.push([r0(), r0(), 20 + r0() * 90, 0.03 + r0() * 0.07]);
  let last = '';
  function draw(focus = -1, k = 0) {
    const key = focus + ':' + k.toFixed(2); if (key === last) return; last = key;
    const W = c.width, H = c.height;
    g.fillStyle = '#e6d6b0'; g.fillRect(0, 0, W, H);                                   // parchment
    for (const [sx, sy, rad, a] of stains) { const gr = g.createRadialGradient(sx * W, sy * H, 0, sx * W, sy * H, rad); gr.addColorStop(0, `rgba(110,70,30,${a})`); gr.addColorStop(1, 'rgba(110,70,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    const edge = g.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.85); edge.addColorStop(0, 'rgba(60,30,10,0)'); edge.addColorStop(1, 'rgba(60,30,10,0.55)');
    g.fillStyle = edge; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#3a1a0e';
    g.font = '400 92px Chonburi'; g.fillText(title, W / 2, 150);
    if (subtitle) { g.font = '400 60px Chonburi'; g.fillText(subtitle, W / 2, 235); }
    g.strokeStyle = '#3a1a0e'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.15, 275); g.lineTo(W * 0.85, 275); g.stroke();
    let y = 360; const lineH = 64;
    rules.forEach((lines, i) => {
      const blockH = lines.length * lineH + 40, on = i === focus ? k : 0, dim = focus >= 0 && i !== focus ? k * 0.55 : 0;
      if (on > 0) { g.fillStyle = `rgba(150,20,10,${0.16 * on})`; g.fillRect(40, y - 62, W - 80, blockH); g.strokeStyle = `rgba(150,20,10,${0.85 * on})`; g.lineWidth = 6; g.strokeRect(40, y - 62, W - 80, blockH); }
      g.textAlign = 'left';
      g.fillStyle = on > 0.01 ? `rgb(${58 + 80 * on},${26 - 10 * on},${14})` : `rgba(58,26,14,${1 - dim})`;
      g.font = '400 64px Chonburi'; g.fillText(`${i + 1}.`, 70, y);
      g.font = '400 50px Chonburi';
      lines.forEach((ln, j) => g.fillText(ln, 150, y + j * lineH));
      y += blockH + 20;
    });
    t.needsUpdate = true;
  }
  draw();
  return { group, plane, material: mat, center: [x, postH + h / 2, z], focus: draw, w, h, postH };
}

// ---------- town gate arch with a hanging name sign ----------
export function townGate(scene, B, { z = 40, span = 26, h = 26, name = 'DAYFALL', thai = 'เดย์ฟอลล์' } = {}) {
  const stone = MATS.stone(0x8a8274);
  for (const s of [-1, 1]) B.add(boxGeo(5, h, 5, 5), stone, { pos: [s * (span / 2 + 2.5), h / 2, z] });
  B.add(boxGeo(span + 10, 5, 5.4, 5), stone, { pos: [0, h + 2.5, z] });
  for (const s of [-1, 1]) B.add(new THREE.ConeGeometry(3.6, 7, 4).rotateY(Math.PI / 4), MATS.roof(0x3a3c44), { pos: [s * (span / 2 + 2.5), h + 8.5, z] });
  const S = 1024, [c, g] = canvas(S, 300);
  g.fillStyle = '#3a2414'; g.fillRect(0, 0, S, 300); g.strokeStyle = '#b08a3e'; g.lineWidth = 10; g.strokeRect(14, 14, S - 28, 272);
  g.fillStyle = '#e8c878'; g.textAlign = 'center'; g.font = '400 120px Chonburi'; g.fillText(thai, S / 2, 150);
  g.font = 'bold 64px serif'; g.fillText(name.split('').join(' '), S / 2, 245);
  const t = tex(c, { repeat: false });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(17, 5, 0.4), [MATS.wood(0x3a2414), MATS.wood(0x3a2414), MATS.wood(0x3a2414), MATS.wood(0x3a2414), std({ map: t, roughness: 0.7, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.08 }), std({ map: t, roughness: 0.7 })]);
  sign.position.set(0, h - 3.6, z); sign.castShadow = true; scene.add(sign);
  for (const s of [-1, 1]) B.add(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 4), MATS.iron(), { pos: [s * 7, h - 0.5, z] });
  return { sign, z, h };
}

// ---------- interiors ----------
export function room(scene, B, { x = 0, z = 0, w = 40, d = 30, h = 16, wall = 0xc8b08a, wainscot = 0x4a2e1a, floor = 0x5a3a22, beams = true, windowWall = null } = {}) {
  const fl = new THREE.PlaneGeometry(w, d); fl.rotateX(-Math.PI / 2);
  const uv = fl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 8, uv.getY(i) * d / 8);
  B.add(fl, std({ map: woodTexture(floor, 9, 8), roughness: 0.7 }), { pos: [x, 0.01, z] });
  const wallM = MATS.plaster(wall), wM = MATS.wood(wainscot);
  const walls = [[0, -d / 2, w, 0], [-w / 2, 0, d, Math.PI / 2], [w / 2, 0, d, -Math.PI / 2], [0, d / 2, w, Math.PI]];
  walls.forEach(([wx, wz, len, ry], i) => {
    if (i === windowWall) return;
    const m = M4(x + wx, 0, z + wz, ry);
    B.add(new THREE.PlaneGeometry(len, h).translate(0, h / 2, 0), wallM, { parent: m });
    B.add(boxGeo(len, 4.5, 0.3, 4), wM, { pos: [0, 2.25, 0.15], parent: m });
    B.add(boxGeo(len, 0.4, 0.5, 4), wM, { pos: [0, 4.6, 0.2], parent: m });
  });
  const ceil = new THREE.PlaneGeometry(w, d); ceil.rotateX(Math.PI / 2);
  B.add(ceil, MATS.plaster(0x8a7a62), { pos: [x, h, z] });
  if (beams) for (let bx = -w / 2 + 4; bx < w / 2; bx += 7) B.add(boxGeo(1.0, 1.2, d, 4), MATS.wood(0x2e1e12), { pos: [x + bx, h - 0.6, z] });
  return { w, d, h };
}
export function table(B, x, z, { w = 7, d = 5, h = 3.3, cloth = 0xe8e0cc, ry = 0 } = {}) {
  const P = M4(x, 0, z, ry), wood = MATS.wood(0x4a2e1a);
  B.add(boxGeo(w, 0.35, d, 4), wood, { pos: [0, h, 0], parent: P });
  if (cloth) B.add(boxGeo(w + 0.4, 0.05, d * 0.5, 4), MATS.plaster(cloth), { pos: [0, h + 0.2, 0], parent: P });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(boxGeo(0.4, h, 0.4, 2), wood, { pos: [sx * (w / 2 - 0.5), h / 2, sz * (d / 2 - 0.5)], parent: P });
  return { top: h + 0.2 };
}
export function chair(B, x, z, { ry = 0, h = 2.0 } = {}) {
  const P = M4(x, 0, z, ry), wood = MATS.wood(0x3a2414);
  B.add(boxGeo(2.4, 0.3, 2.4, 3), wood, { pos: [0, h, 0], parent: P });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(boxGeo(0.25, h, 0.25, 2), wood, { pos: [sx * 1.0, h / 2, sz * 1.0], parent: P });
  B.add(boxGeo(2.4, 3.2, 0.25, 3), wood, { pos: [0, h + 1.6, -1.1], parent: P });
}
export function plate(B, x, y, z, { food = 0x9a5a2a } = {}) {
  B.add(new THREE.CylinderGeometry(0.75, 0.6, 0.1, 20), std({ color: 0xf2efe6, roughness: 0.3 }), { pos: [x, y + 0.05, z] });
  B.add(new THREE.SphereGeometry(0.45, 10, 6).scale(1, 0.45, 1), MATS.plaster(food), { pos: [x, y + 0.15, z] });
}
export function mug(B, x, y, z) {
  B.add(new THREE.CylinderGeometry(0.3, 0.27, 0.7, 12), std({ color: 0x8a5a3a, roughness: 0.5 }), { pos: [x, y + 0.35, z] });
}
// wall clock: 'round' or 'pendulum' (a tall case clock). returns setTime + setPendulum(angle)
export function wallClock(scene, { x = 0, y = 9, z = 0, ry = 0, type = 'round', radius = 1.3, seed = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  const r = rng(seed);
  const caseM = MATS.wood([0x4a2a14, 0x3a2010, 0x5a3418][Math.floor(r() * 3)]);
  let pend = null;
  if (type === 'pendulum') {
    const body = new THREE.Mesh(boxGeo(radius * 2.6, radius * 6, 1.0, 3), caseM); body.position.set(0, -radius * 2.2, -0.5); body.castShadow = true; g.add(body);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.8, radius * 3.2), std({ color: 0x0c0a08, roughness: 0.2, metalness: 0.4 })); glass.position.set(0, -radius * 3.2, 0.02); g.add(glass);
    pend = new THREE.Group(); pend.position.set(0, -radius * 1.4, 0.1); g.add(pend);
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, radius * 2.6, 0.05), MATS.brass()); rod.position.y = -radius * 1.3; pend.add(rod);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.4, radius * 0.4, 0.1, 20).rotateX(Math.PI / 2), MATS.brass()); bob.position.y = -radius * 2.6; pend.add(bob);
  } else {
    const back = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, 0.5, 32).rotateX(Math.PI / 2), caseM); back.position.z = -0.25; back.castShadow = true; g.add(back);
  }
  const face = clockFace({ radius, style: 'wall', rim: 0x6a4a1a }); face.group.position.z = 0.05; g.add(face.group);
  return { group: g, setTime: face.setTime, setGlow: face.setGlow, setPendulum: (a) => { if (pend) pend.rotation.z = a; } };
}
export function hangingLamp(scene, B, x, y, z, { light = true, intensity = 25, distance = 26, color = 0xffb060, drop = 3 } = {}) {
  B.add(new THREE.CylinderGeometry(0.05, 0.05, drop, 4), MATS.iron(), { pos: [x, y - drop / 2, z] });
  B.add(new THREE.ConeGeometry(1.3, 1.0, 12, 1, true), MATS.iron(), { pos: [x, y - drop - 0.2, z] });
  B.add(new THREE.SphereGeometry(0.45, 12, 8), MATS.lampGlow(), { pos: [x, y - drop - 0.6, z] });
  let pl = null;
  if (light) { pl = new THREE.PointLight(color, intensity, distance, 1.4); pl.position.set(x, y - drop - 1.0, z); scene.add(pl); }
  return pl;
}
export function bed(B, x, z, { ry = 0 } = {}) {
  const P = M4(x, 0, z, ry), wood = MATS.wood(0x4a2e1a);
  B.add(boxGeo(7, 1.6, 11, 4), wood, { pos: [0, 1.0, 0], parent: P });
  B.add(boxGeo(6.6, 1.0, 10.6, 4), MATS.plaster(0xe8e4da), { pos: [0, 2.2, 0], parent: P });
  B.add(boxGeo(6.8, 0.6, 6.5, 4), MATS.plaster(0x6a3a3a), { pos: [0, 2.8, 1.8], parent: P });
  B.add(boxGeo(4, 0.8, 2, 3), MATS.plaster(0xf2f0ea), { pos: [0, 3.0, -4], parent: P });
  B.add(boxGeo(7.4, 5, 0.6, 4), wood, { pos: [0, 2.5, -5.6], parent: P });
}
// window opening in a wall plane: frame + optional glass (night reflections) — the outside world shows through
export function windowFrame(B, { x = 0, y = 7, z = 0, ry = 0, w = 7, h = 9, wall = 0xc8b08a, wallW = 30, wallH = 16, glass = false } = {}) {
  const P = M4(x, 0, z, ry), wallM = MATS.plaster(wall), wood = MATS.wood(0x3a2414);
  const side = (wallW - w) / 2;
  B.add(new THREE.PlaneGeometry(side, wallH).translate(-(w / 2 + side / 2), wallH / 2, 0), wallM, { parent: P });
  B.add(new THREE.PlaneGeometry(side, wallH).translate(w / 2 + side / 2, wallH / 2, 0), wallM, { parent: P });
  B.add(new THREE.PlaneGeometry(w, y - h / 2).translate(0, (y - h / 2) / 2, 0), wallM, { parent: P });
  B.add(new THREE.PlaneGeometry(w, wallH - (y + h / 2)).translate(0, (wallH + y + h / 2) / 2, 0), wallM, { parent: P });
  B.add(boxGeo(w + 1, 0.6, 1.2, 3), wood, { pos: [0, y - h / 2, 0.3], parent: P });
  B.add(boxGeo(w + 1, 0.6, 0.8, 3), wood, { pos: [0, y + h / 2, 0.2], parent: P });
  for (const s of [-1, 0, 1]) B.add(boxGeo(s ? 0.6 : 0.25, h, s ? 0.8 : 0.25, 3), wood, { pos: [s * w / 2, y, 0.2], parent: P });
  B.add(boxGeo(w, 0.25, 0.25, 3), wood, { pos: [0, y + h * 0.15, 0.2], parent: P });
  if (glass) B.add(new THREE.PlaneGeometry(w, h).translate(0, y, 0.05), new THREE.MeshStandardMaterial({ color: 0x8090a0, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.9 }), { parent: P });
}
// curtains (two cloth panels with folds)
export function curtains(B, { x = 0, y = 7, z = 0, ry = 0, w = 7, h = 10, color = 0x6a2a2a } = {}) {
  const P = M4(x, 0, z, ry);
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(2.2, h, 12, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6) * 0.25);
    g.computeVertexNormals();
    B.add(g, new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }), { pos: [s * (w / 2 + 0.9), y + 0.5, 0.6], parent: P });
  }
}

// a register / guest book page with names; fade(k) fades one name out (Ohm forgotten)
export function guestBook(scene, { x = 0, y = 0, z = 0, ry = 0, names = [], fadeIndex = -1 } = {}) {
  const group = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = ry; scene.add(group);
  const S = 1024, [c, g] = canvas(S, 720), t = tex(c, { repeat: false });
  const page = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.2), std({ map: t, roughness: 0.9 })); page.rotation.x = -Math.PI / 2; page.position.y = 0.32; group.add(page);
  const cover = new THREE.Mesh(boxGeo(6.4, 0.3, 4.5, 3), MATS.wood(0x5a1a14)); cover.position.y = 0.15; cover.castShadow = true; group.add(cover);
  let last = -1;
  function fade(k) {
    const q = Math.round(k * 40) / 40; if (q === last) return; last = q;
    g.fillStyle = '#efe4c8'; g.fillRect(0, 0, S, 720);
    g.fillStyle = 'rgba(60,30,10,0.25)'; g.fillRect(S / 2 - 3, 0, 6, 720);
    g.strokeStyle = 'rgba(80,60,120,0.25)'; g.lineWidth = 2;
    for (let yy = 140; yy < 720; yy += 80) { g.beginPath(); g.moveTo(30, yy); g.lineTo(S - 30, yy); g.stroke(); }
    g.fillStyle = '#2a1a3a'; g.font = '400 54px Chonburi'; g.textAlign = 'left';
    g.fillText('สมุดผู้เข้าพัก', 50, 90);
    names.forEach((n, i) => {
      g.globalAlpha = i === fadeIndex ? 1 - q : 1;
      g.font = '600 52px Kanit'; g.fillStyle = '#1a1030'; g.fillText(n, 60 + (i % 2) * (S / 2), 200 + Math.floor(i / 2) * 80 + 0);
    });
    g.globalAlpha = 1; t.needsUpdate = true;
  }
  fade(0);
  return { group, fade };
}
