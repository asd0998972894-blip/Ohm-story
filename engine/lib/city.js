// City: a realistic-looking (non-blocky) 3D town built from code: old-town street, shop fronts,
// facades with lit windows, street lamps, string lights, plaza, the power crystal, skyline and a dusk sky.
// Ohm stays blocky (lib/ohm.js); only the world around him uses this file (same idea as nature.js).
//
// Scale: Ohm is about 5.6 tall. Ground floor = 9, upper floors = 7.5, one window bay = 5.
// Layout convention: the street runs along z (centre x = 0); building fronts face the street.
//
// Every lamp, window and sign is registered in a "power grid" so a story can switch lights:
//   setCityPower(0.1)            // the whole city dims
//   setCityPower(0, 'plaza')     // only the plaza zone goes dark (e.g. lights flicker when Ohm touches the crystal)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './stage.js';

export const BAY = 5, FLOOR = 7.5, GROUND = 9;
const COLS = 8, ROWS = 8, CELL = 128;          // facade atlas: 8 bays x 8 floors, 128 px per cell

// ---------- power grid ----------
const grid = { items: [], practical: 1 };
function onGrid(zone, apply) { grid.items.push({ zone, apply }); apply(1); }
function gridMat(mat, zone = 'city') {
  const base = mat.emissiveIntensity * grid.practical;
  onGrid(zone, (k) => { mat.emissiveIntensity = base * k; });
  return mat;
}
function gridLight(light, zone = 'city') {
  const base = light.intensity;
  onGrid(zone, (k) => { light.intensity = base * k; });
  return light;
}
function gridColor(mat, zone = 'city') {          // for MeshBasic / Sprite materials: scale the colour
  const base = mat.color.clone().multiplyScalar(grid.practical);
  onGrid(zone, (k) => { mat.color.copy(base).multiplyScalar(k); });
  return mat;
}
/** Scale city lights. k = 0..1 (or more). zone: 'city' | 'plaza' | 'street' | 'crystal' | undefined (= all). */
export function setCityPower(k, zone) { for (const it of grid.items) if (!zone || it.zone === zone) it.apply(k); }

// ---------- canvas texture helpers ----------
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c, { srgb = true, repeat = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function grain(g, w, h, amt, seed) {
  const img = g.getImageData(0, 0, w, h), d = img.data, r = rng(seed);
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
function radialTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 128) {
  const [c, g] = canvas(size, size), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.45)')); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return toTex(c, { repeat: false });
}

// ---------- facade atlas (map + emissive + roughness), one per style ----------
const STYLES = {
  brick:   { wall: '#9c5b45', joint: '#6e4033', frame: '#efe7d8', trim: '#ddd0ba', win: [0.46, 0.58], lit: 0.5 },
  stone:   { wall: '#d6c6a8', joint: '#b09f82', frame: '#40444c', trim: '#e9dec8', win: [0.40, 0.60], lit: 0.45, arch: true },
  plaster: { wall: '#f1ebdf', joint: '#ddd3c2', frame: '#fbf8f2', trim: '#fbf8f2', win: [0.36, 0.56], lit: 0.5, shutter: '#4d7a70' },
  modern:  { wall: '#3c4654', joint: '#2b333e', frame: '#5c6572', trim: '#5c6572', win: [0.92, 0.80], lit: 0.55, glass: true },
};
export const FACADE_STYLES = Object.keys(STYLES);
const atlasCache = {};
function facadeAtlas(style) {
  if (atlasCache[style]) return atlasCache[style];
  const s = STYLES[style], W = CELL * COLS, H = CELL * ROWS, r = rng(style.length * 977 + 13);
  const [cm, m] = canvas(W, H), [ce, e] = canvas(W, H), [cr, ro] = canvas(W, H);
  m.fillStyle = s.wall; m.fillRect(0, 0, W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  ro.fillStyle = '#e4e4e4'; ro.fillRect(0, 0, W, H);

  // wall pattern
  if (style === 'brick') {
    const bh = 10, bw = 28;
    for (let y = 0, row = 0; y < H; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < W; x += bw) {
      const l = 34 + r() * 10; m.fillStyle = hsl(14 + r() * 8, 38 + r() * 12, l); m.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
    m.globalAlpha = 0.35; m.fillStyle = s.joint;
    for (let y = 0; y < H; y += bh) m.fillRect(0, y, W, 1);
    m.globalAlpha = 1;
  } else if (style === 'stone') {
    const bh = 32, bw = 64;
    for (let y = 0, row = 0; y < H; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < W; x += bw) {
      m.fillStyle = hsl(38 + r() * 6, 22 + r() * 8, 70 + r() * 8); m.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  } else if (style === 'plaster') {
    for (let i = 0; i < 400; i++) { m.fillStyle = `rgba(120,100,80,${r() * 0.04})`; const rr = 10 + r() * 60; m.beginPath(); m.arc(r() * W, r() * H, rr, 0, 7); m.fill(); }
  } else if (style === 'modern') {
    m.fillStyle = '#2d3540'; m.fillRect(0, 0, W, H);
  }

  // cells: one window per bay per floor
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
    const x0 = col * CELL, y0 = row * CELL;
    const ww = s.win[0] * CELL, wh = s.win[1] * CELL;
    const wx = x0 + (CELL - ww) / 2, wy = s.glass ? y0 + CELL * 0.06 : y0 + CELL - CELL * 0.2 - wh;
    const lit = r() < s.lit;
    const path = (g, inset = 0) => {
      g.beginPath();
      if (s.arch) {
        const rad = ww / 2 - inset;
        g.moveTo(wx + inset, wy + wh - inset); g.lineTo(wx + inset, wy + rad + inset);
        g.arc(wx + ww / 2, wy + rad + inset, rad, Math.PI, 0); g.lineTo(wx + ww - inset, wy + wh - inset); g.closePath();
      } else g.rect(wx + inset, wy + inset, ww - inset * 2, wh - inset * 2);
    };
    // floor band / string course at the bottom of the cell
    if (!s.glass) {
      m.fillStyle = s.trim; m.globalAlpha = style === 'plaster' ? 0.5 : 0.9; m.fillRect(x0, y0 + CELL - 6, CELL, 5); m.globalAlpha = 1;
      m.fillStyle = 'rgba(0,0,0,0.18)'; m.fillRect(x0, y0 + CELL - 1, CELL, 2);
    } else {
      m.fillStyle = '#1f252e'; m.fillRect(x0, y0 + CELL * 0.88, CELL, CELL * 0.12);       // spandrel
    }
    // shutters
    if (s.shutter) {
      m.fillStyle = s.shutter; const sw = ww * 0.48;
      for (const sx of [wx - sw - 3, wx + ww + 3]) {
        m.fillRect(sx, wy, sw, wh);
        m.fillStyle = 'rgba(0,0,0,0.25)'; for (let yy = wy + 4; yy < wy + wh; yy += 6) m.fillRect(sx + 2, yy, sw - 4, 1.5);
        m.fillStyle = s.shutter;
      }
    }
    // lintel / sill
    if (!s.glass) {
      m.fillStyle = s.trim;
      if (style === 'brick') m.fillRect(wx - 5, wy - 9, ww + 10, 9);
      m.fillRect(wx - 6, wy + wh, ww + 12, 6);
      m.fillStyle = 'rgba(0,0,0,0.22)'; m.fillRect(wx - 6, wy + wh + 6, ww + 12, 3);
      // rain stain under the sill
      const st = m.createLinearGradient(0, wy + wh + 6, 0, wy + wh + 40);
      st.addColorStop(0, 'rgba(60,45,35,0.16)'); st.addColorStop(1, 'rgba(60,45,35,0)');
      m.fillStyle = st; m.fillRect(wx, wy + wh + 6, ww, 34);
    }
    // glass (map): dark with a sky reflection gradient
    const gg = m.createLinearGradient(0, wy, 0, wy + wh);
    gg.addColorStop(0, '#5a6a82'); gg.addColorStop(0.45, '#26303e'); gg.addColorStop(1, '#141a22');
    m.fillStyle = gg; path(m); m.fill();
    ro.fillStyle = '#262626'; path(ro); ro.fill();
    // interior light (emissive)
    if (lit) {
      const warm = r();
      const [c1, c2] = warm < 0.6 ? ['#ffc47a', '#e0803a'] : warm < 0.88 ? ['#fff0d0', '#d8b07a'] : ['#bcd6ff', '#5a7ab8'];
      const eg = e.createLinearGradient(0, wy, 0, wy + wh); eg.addColorStop(0, c1); eg.addColorStop(1, c2);
      e.fillStyle = eg; path(e); e.fill();
      m.fillStyle = 'rgba(255,220,170,0.35)'; path(m); m.fill();
      const deco = r();
      if (deco < 0.45) {                                   // curtains at the sides
        e.fillStyle = 'rgba(0,0,0,0.55)'; e.fillRect(wx, wy, ww * 0.22, wh); e.fillRect(wx + ww * 0.78, wy, ww * 0.22, wh);
        m.fillStyle = 'rgba(240,225,200,0.5)'; m.fillRect(wx, wy, ww * 0.22, wh); m.fillRect(wx + ww * 0.78, wy, ww * 0.22, wh);
      } else if (deco < 0.7) {                             // half-closed blinds
        e.fillStyle = 'rgba(0,0,0,0.5)'; for (let yy = wy; yy < wy + wh * 0.45; yy += 5) e.fillRect(wx, yy, ww, 3);
      } else if (deco < 0.85) {                            // a plant silhouette on the sill
        e.fillStyle = 'rgba(0,0,0,0.85)'; e.beginPath(); e.arc(wx + ww * 0.3, wy + wh - 10, 9, 0, 7); e.fill(); e.fillRect(wx + ww * 0.3 - 5, wy + wh - 8, 10, 8);
      }
    }
    // reveal shadow (depth of the opening)
    for (const g of [m, e]) { g.save(); path(g); g.clip(); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(wx, wy, ww, 7); g.fillRect(wx, wy, 5, wh); g.restore(); }
    // frame + mullions on all three maps
    const lw = s.glass ? 3 : 5;
    for (const [g, col] of [[m, s.frame], [e, '#000'], [ro, '#8a8a8a']]) {
      g.strokeStyle = col; g.lineWidth = lw; path(g, lw / 2); g.stroke();
      g.fillStyle = col;
      g.fillRect(wx + ww / 2 - 1.5, wy + (s.arch ? ww / 2 : 0), 3, wh - (s.arch ? ww / 2 : 0));
      g.fillRect(wx, wy + wh * (s.glass ? 0.5 : 0.36), ww, 3);
    }
  }
  grain(m, W, H, style === 'plaster' ? 10 : 14, 7);
  const out = { map: toTex(cm), emissiveMap: toTex(ce), roughnessMap: toTex(cr, { srgb: false }) };
  return (atlasCache[style] = out);
}
const facadeMats = {};
function facadeMat(style, tint = 0xffffff, zone = 'city') {
  const k = `${style}-${tint}-${zone}`;
  if (facadeMats[k]) return facadeMats[k];
  const a = facadeAtlas(style);
  const mat = new THREE.MeshStandardMaterial({ map: a.map, emissiveMap: a.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.25,
    roughnessMap: a.roughnessMap, roughness: 1, metalness: 0.0, color: tint, envMapIntensity: 0.8 });
  return (facadeMats[k] = gridMat(mat, zone));
}

// generic small-texture materials
const matCache = {};
function noiseMat(key, color, { rough = 0.85, metal = 0, amt = 18, size = 128, emissive, emissiveIntensity = 1 } = {}) {
  if (matCache[key]) return matCache[key];
  const [c, g] = canvas(size, size); g.fillStyle = '#ffffff'; g.fillRect(0, 0, size, size); grain(g, size, size, amt, key.length * 31);
  const mat = new THREE.MeshStandardMaterial({ color, map: toTex(c), roughness: rough, metalness: metal });
  if (emissive !== undefined) { mat.emissive.set(emissive); mat.emissiveIntensity = emissiveIntensity; }
  return (matCache[key] = mat);
}

// ---------- batching: merge static geometry per material (few draw calls = faster CPU rendering) ----------
class Batch {
  constructor() { this.byMat = new Map(); }
  add(geo, mat, matrix) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups(); g.applyMatrix4(matrix);
    if (!this.byMat.has(mat)) this.byMat.set(mat, []);
    this.byMat.get(mat).push(g);
  }
  flush(scene, { castShadow = true, receiveShadow = true } = {}) {
    const group = new THREE.Group();
    for (const [mat, list] of this.byMat) {
      const mesh = new THREE.Mesh(mergeGeometries(list), mat);
      mesh.castShadow = castShadow; mesh.receiveShadow = receiveShadow; group.add(mesh);
    }
    this.byMat.clear(); scene.add(group);
    return group;
  }
}
export function createBatch() { return new Batch(); }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
function mat4(x, y, z, ry = 0, base = null, rx = 0, rz = 0, sc = 1) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _s.setScalar(sc);
  const m = new THREE.Matrix4().compose(_p, _q, _s);
  return base ? base.clone().multiply(m) : m;
}

// a facade wall plane facing +z with atlas UVs (len = width along the wall)
function facadePlane(len, h, uOff, vOff) {
  const g = new THREE.PlaneGeometry(len, h), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + len / 2) / BAY / COLS + uOff, (p.getY(i) + h / 2) / FLOOR / ROWS + vOff);
  return g;
}

// ---------- shop fronts ----------
const SIGNS = ['CAFÉ', 'BAKERY', 'BOOKS', 'RAMEN', 'FLOWERS', 'TEA HOUSE', 'POTIONS', 'HERO GYM', 'TOYS', 'NOODLES', 'ARCADE', 'GELATO', 'BOUTIQUE', 'RECORDS', 'CANDY', 'MAPS'];
const SIGN_STYLES = [
  { bg: '#1d2a26', fg: '#f3d48a', glow: '#f3d48a' }, { bg: '#2a1c1c', fg: '#ffe6c0', glow: '#ffb070' },
  { bg: '#16202e', fg: '#9fe8ff', glow: '#6fd8ff' }, { bg: '#f2ead8', fg: '#7a2e22', glow: null },
  { bg: '#24182c', fg: '#ff8fd0', glow: '#ff6fc0' }, { bg: '#e8dcc0', fg: '#1f3b34', glow: null },
];
function signMat(text, st) {
  const [c, g] = canvas(512, 96);
  g.fillStyle = st.bg; g.fillRect(0, 0, 512, 96);
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 4; g.strokeRect(6, 6, 500, 84);
  g.font = 'bold 58px "DejaVu Serif", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (st.glow) { g.shadowColor = st.glow; g.shadowBlur = 18; }
  g.fillStyle = st.fg; g.fillText(text, 256, 52);
  const map = toTex(c, { repeat: false });
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
  if (st.glow) {
    const [c2, g2] = canvas(512, 96); g2.fillStyle = '#000'; g2.fillRect(0, 0, 512, 96);
    g2.font = g.font; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.shadowColor = st.glow; g2.shadowBlur = 14;
    g2.fillStyle = st.fg; g2.fillText(text, 256, 52);
    mat.emissiveMap = toTex(c2, { repeat: false }); mat.emissive.set(0xffffff); mat.emissiveIntensity = 1.6;
  }
  return mat;
}
const shopMats = [];
function shopInteriorMat(i) {
  if (shopMats[i]) return shopMats[i];
  const r = rng(101 + i * 17), [c, g] = canvas(256, 256), [ce, e] = canvas(256, 256);
  const hue = [32, 20, 44, 200, 340, 28][i % 6];
  const bg = g.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, hsl(hue, 45, 70)); bg.addColorStop(1, hsl(hue, 35, 38));
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  const eg = e.createLinearGradient(0, 0, 0, 256); eg.addColorStop(0, hsl(hue, 70, 62)); eg.addColorStop(1, hsl(hue, 60, 22));
  e.fillStyle = eg; e.fillRect(0, 0, 256, 256);
  for (const ctx of [g, e]) {                      // shelves + goods silhouettes + hanging lamps
    for (let y = 70; y < 230; y += 46) {
      ctx.fillStyle = 'rgba(30,20,15,0.65)'; ctx.fillRect(10, y, 236, 5);
      for (let x = 14; x < 240; x += 10 + r() * 14) { ctx.fillStyle = `hsla(${r() * 360},50%,${30 + r() * 30}%,0.8)`; const hh = 10 + r() * 22; ctx.fillRect(x, y - hh, 6 + r() * 6, hh); }
    }
    ctx.fillStyle = 'rgba(20,14,10,0.85)'; ctx.fillRect(92, 120, 72, 136);                     // door
  }
  for (const lx of [50, 128, 206]) { const lg = e.createRadialGradient(lx, 30, 0, lx, 30, 34); lg.addColorStop(0, 'rgba(255,240,200,1)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); e.fillStyle = lg; e.fillRect(lx - 34, 0, 68, 68); }
  // window frame bars
  for (const ctx of [g, e]) { ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 256, 4); ctx.fillRect(0, 0, 4, 256); ctx.fillRect(252, 0, 4, 256); ctx.fillRect(88, 116, 4, 140); ctx.fillRect(164, 116, 4, 140); ctx.fillRect(0, 112, 256, 4); }
  const mat = new THREE.MeshStandardMaterial({ map: toTex(c, { repeat: false }), emissiveMap: toTex(ce, { repeat: false }), emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.1 });
  return (shopMats[i] = gridMat(mat, 'city'));
}
const awningMats = [];
function awningMat(i) {
  if (awningMats[i]) return awningMats[i];
  const cols = [['#8a2a2a', '#f1e6d2'], ['#245a4c', '#efe6d0'], ['#2b3e6b', '#f0e8d8'], ['#6a3a1e', '#f3d9a8'], ['#3b3b3b', '#d9cdb5']][i % 5];
  const [c, g] = canvas(128, 64);
  for (let x = 0; x < 128; x += 16) { g.fillStyle = cols[(x / 16) % 2]; g.fillRect(x, 0, 16, 64); }
  grain(g, 128, 64, 12, i + 3);
  return (awningMats[i] = new THREE.MeshStandardMaterial({ map: toTex(c), roughness: 0.9, side: THREE.DoubleSide }));
}

// ---------- building ----------
/**
 * One townhouse/building. Front faces the street.
 * face: '+x' (front looks toward +x), '-x', '+z', '-z', or rotY (radians) for any angle.  x, z = centre of the FRONT wall's base.
 * bays = width in window bays (BAY units), depth in units, floors above the shop floor.
 */
export function cityBuilding(batch, scene, { x = 0, z = 0, face = '+x', bays = 3, depth = 14, floors = 4, style = 'plaster', tint = 0xffffff,
  seed = 1, shop = true, sign, zone = 'city', roofProps = true, balconies = 0.25, rotY } = {}) {
  const r = rng(seed * 7919 + 1);
  const ry = rotY ?? { '+z': 0, '+x': Math.PI / 2, '-z': Math.PI, '-x': -Math.PI / 2 }[face];
  const base = mat4(x, 0, z, ry);                           // local: front wall at z = 0, building extends to -depth
  const L = (lx, ly, lz, lry = 0, rx = 0, rz = 0) => mat4(lx, ly, lz, lry, base, rx, rz);
  const w = bays * BAY, H = GROUND + floors * FLOOR, upH = floors * FLOOR;
  const uOff = Math.floor(r() * COLS) / COLS, vOff = Math.floor(r() * ROWS) / ROWS;
  const fm = facadeMat(style, tint, zone);
  const trimCol = new THREE.Color(STYLES[style].trim).multiply(new THREE.Color(tint)).getHex();
  const trim = noiseMat(`trim-${trimCol}`, trimCol, { rough: 0.8 });
  const dark = noiseMat('darkstone', 0x3a3a3e, { rough: 0.7 });
  const roofM = noiseMat('roof', 0x3a3532, { rough: 0.95, amt: 40 });

  // upper facade (front, back, sides)
  batch.add(facadePlane(w, upH, uOff, vOff), fm, L(0, GROUND + upH / 2, 0));
  batch.add(facadePlane(w, upH, uOff + 0.25, vOff), fm, L(0, GROUND + upH / 2, -depth, Math.PI));
  batch.add(facadePlane(depth, upH, uOff + 0.5, vOff), fm, L(w / 2, GROUND + upH / 2, -depth / 2, Math.PI / 2));
  batch.add(facadePlane(depth, upH, uOff + 0.75, vOff), fm, L(-w / 2, GROUND + upH / 2, -depth / 2, -Math.PI / 2));
  // roof slab, parapet + cornice
  batch.add(new THREE.PlaneGeometry(w, depth), roofM, L(0, H, -depth / 2, 0, -Math.PI / 2));
  batch.add(new THREE.BoxGeometry(w + 1.0, 0.7, 1.0), trim, L(0, H - 0.2, 0.1));
  batch.add(new THREE.BoxGeometry(w + 0.6, 0.5, 0.7), trim, L(0, H - 0.8, 0.0));
  batch.add(new THREE.BoxGeometry(w + 1.0, 1.2, 0.5), trim, L(0, H + 0.6, -0.05));          // parapet front
  batch.add(new THREE.BoxGeometry(0.5, 1.2, depth), trim, L(w / 2 - 0.25, H + 0.6, -depth / 2));
  batch.add(new THREE.BoxGeometry(0.5, 1.2, depth), trim, L(-w / 2 + 0.25, H + 0.6, -depth / 2));
  // belt course between shop floor and upper floors
  batch.add(new THREE.BoxGeometry(w + 0.5, 0.6, 0.6), trim, L(0, GROUND + 0.1, 0.05));
  // vertical corner pilasters
  for (const sx of [-1, 1]) batch.add(new THREE.BoxGeometry(0.7, upH, 0.4), trim, L(sx * (w / 2 - 0.3), GROUND + upH / 2, 0.15));

  // ground floor
  const gfMat = style === 'modern' ? dark : noiseMat(`gf-${style}-${tint}`, new THREE.Color(style === 'brick' ? 0x4a3a34 : 0x5a5248).multiply(new THREE.Color(tint)).getHex(), { rough: 0.75 });
  batch.add(new THREE.BoxGeometry(w, GROUND, depth), gfMat, L(0, GROUND / 2, -depth / 2));
  if (shop) {
    const sw = w - 2.2, sh = GROUND - 3.2;
    const glass = shopInteriorMat(Math.floor(r() * 6));
    const gp = new THREE.PlaneGeometry(sw, sh);
    batch.add(gp, glass, L(0, 0.4 + sh / 2, 0.06));
    for (const sx of [-1, 1]) batch.add(new THREE.BoxGeometry(1.0, GROUND, 0.7), dark, L(sx * (w / 2 - 0.5), GROUND / 2, 0.2));
    batch.add(new THREE.BoxGeometry(w, 0.45, 0.6), dark, L(0, 0.22, 0.2));                         // stall riser
    batch.add(new THREE.BoxGeometry(w - 0.4, 2.2, 0.5), dark, L(0, GROUND - 1.35, 0.2));          // sign band
    const text = sign || SIGNS[Math.floor(r() * SIGNS.length)];
    const sm = gridMat(signMat(text, SIGN_STYLES[Math.floor(r() * SIGN_STYLES.length)]), zone);
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(sw, 13), 1.8), sm);
    signMesh.applyMatrix4(L(0, GROUND - 1.35, 0.47)); scene.add(signMesh);
    if (r() < 0.75) {                                                                            // awning
      const aw = awningMat(Math.floor(r() * 5)), depthA = 2.6;
      const pg = new THREE.PlaneGeometry(sw + 0.4, depthA * 1.08);
      batch.add(pg, aw, L(0, GROUND - 3.0, depthA / 2, 0, -Math.PI / 2 + 0.42));
      batch.add(new THREE.PlaneGeometry(sw + 0.4, 0.55), aw, L(0, GROUND - 3.0 - depthA * Math.sin(0.42) * 1.0 - 0.15, depthA * 0.98));
    }
  }
  // balconies on upper floors
  const rail = noiseMat('iron', 0x22252a, { rough: 0.5, metal: 0.6 });
  for (let f = 0; f < floors - 1; f++) for (let b = 0; b < bays; b++) {
    if (r() > balconies || style === 'modern') continue;
    const bx = -w / 2 + BAY * (b + 0.5), by = GROUND + f * FLOOR + FLOOR * 0.2 - 0.15;
    batch.add(new THREE.BoxGeometry(BAY * 0.72, 0.28, 1.4), trim, L(bx, by, 0.7));
    batch.add(new THREE.BoxGeometry(BAY * 0.72, 0.1, 0.1), rail, L(bx, by + 1.3, 1.35));
    for (let k = 0; k <= 8; k++) batch.add(new THREE.BoxGeometry(0.07, 1.25, 0.07), rail, L(bx - BAY * 0.36 + k * BAY * 0.09, by + 0.7, 1.35));
  }
  // rooftop props
  if (roofProps) {
    const metal = noiseMat('metal', 0x8a8f96, { rough: 0.45, metal: 0.7 });
    for (let i = 0; i < 2; i++) if (r() < 0.6) batch.add(new THREE.BoxGeometry(1.6, 1.1, 1.2), metal, L(-w / 2 + 2 + r() * (w - 4), H + 0.55, -2 - r() * (depth - 4)));
    if (r() < 0.35) {
      const wood = noiseMat('tankwood', 0x6a4a32, { rough: 0.9, amt: 30 });
      const tx = -w / 2 + 3 + r() * (w - 6), tz = -depth / 2;
      batch.add(new THREE.CylinderGeometry(1.5, 1.5, 3.2, 14), wood, L(tx, H + 2.8, tz));
      batch.add(new THREE.ConeGeometry(1.7, 1.2, 14), roofM, L(tx, H + 5.0, tz));
      for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) batch.add(new THREE.BoxGeometry(0.15, 1.2, 0.15), rail, L(tx + lx, H + 0.6, tz + lz));
    }
    if (r() < 0.3) batch.add(new THREE.BoxGeometry(1.4, 2.6, 1.4), trim, L(w / 2 - 1.5, H + 1.3, -depth + 1.5));            // chimney
  }
  return { width: w, height: H };
}

/** A row of buildings along one side of a street. side: +1 (x > 0, faces -x) or -1 (x < 0, faces +x). */
export function cityRow(batch, scene, { side = 1, x = 15, zFrom = 40, zTo = -70, seed = 1, styles = ['plaster', 'brick', 'stone', 'plaster'],
  tints = [0xffffff, 0xf3d9c0, 0xd9e8e2, 0xf2cfc4, 0xe6dcc0, 0xcfd9ee, 0xf7e7b6], floors = [3, 6], gapAt = [], zone = 'city' } = {}) {
  const r = rng(seed * 131 + 7); let z = zFrom; const out = [];
  while (z > zTo) {
    const bays = 2 + Math.floor(r() * 3), w = bays * BAY;
    if (gapAt.some(([a, b]) => z - w / 2 < a && z - w / 2 > b)) { z -= 8; continue; }     // leave an alley
    const style = styles[Math.floor(r() * styles.length)];
    const tint = style === 'plaster' ? tints[Math.floor(r() * tints.length)] : style === 'brick' ? [0xffffff, 0xf0d8d0, 0xe0d0c8][Math.floor(r() * 3)] : 0xffffff;
    const fl = floors[0] + Math.floor(r() * (floors[1] - floors[0] + 1));
    const res = cityBuilding(batch, scene, { x: side * x, z: z - w / 2, face: side > 0 ? '-x' : '+x', bays, floors: fl, style, tint, seed: Math.floor(r() * 1e6), zone });
    out.push({ z: z - w / 2, w, h: res.height, depth: 14, x: side * x }); z -= w;
  }
  return out;
}

// ---------- street ----------
function cobbleTextures() {
  if (matCache.cobbleTex) return matCache.cobbleTex;
  const S = 512, r = rng(77), [c, g] = canvas(S, S), [cr, ro] = canvas(S, S), [cb, b] = canvas(S, S);
  g.fillStyle = '#2c2a28'; g.fillRect(0, 0, S, S); ro.fillStyle = '#f0f0f0'; ro.fillRect(0, 0, S, S); b.fillStyle = '#000'; b.fillRect(0, 0, S, S);
  const rowH = 32;
  for (let y = 0, row = 0; y < S; y += rowH, row++) for (let x = -(row % 2) * 24; x < S; x += 40 + r() * 10) {
    const w = 36 + r() * 8, h = rowH - 4, l = 30 + r() * 18;
    const round = (ctx) => { ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w, h, 9); ctx.fill(); };
    g.fillStyle = hsl(28 + r() * 20, 6 + r() * 8, l); round(g);
    ro.fillStyle = `rgb(${90 + r() * 70 | 0},${90 + r() * 70 | 0},${90 + r() * 70 | 0})`; round(ro);
    const bg = b.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 0.6); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#333');
    b.fillStyle = bg; round(b);
  }
  // wrap seam: copy left/right edge stones so the tile repeats cleanly
  grain(g, S, S, 16, 5);
  // puddles: shiny dark patches in the roughness map
  for (let i = 0; i < 6; i++) { const pg = ro.createRadialGradient(0, 0, 0, 0, 0, 60); pg.addColorStop(0, 'rgba(20,20,20,0.9)'); pg.addColorStop(1, 'rgba(20,20,20,0)'); ro.save(); ro.translate(r() * S, r() * S); ro.scale(1.8, 0.8); ro.fillStyle = pg; ro.fillRect(-60, -60, 120, 120); ro.restore(); }
  return (matCache.cobbleTex = { map: toTex(c), roughnessMap: toTex(cr, { srgb: false }), bumpMap: toTex(cb, { srgb: false }) });
}
function slabTextures() {
  if (matCache.slabTex) return matCache.slabTex;
  const S = 256, r = rng(55), [c, g] = canvas(S, S);
  g.fillStyle = '#7d7870'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { g.fillStyle = hsl(35, 6, 44 + r() * 10); g.fillRect(x + 2, y + 2, 60, 60); }
  grain(g, S, S, 14, 9);
  return (matCache.slabTex = toTex(c));
}
function scaledPlane(w, l, tile) {
  const g = new THREE.PlaneGeometry(w, l), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * l / tile);
  g.rotateX(-Math.PI / 2); return g;
}
/** Pedestrian old-town street along z: cobbles in the middle, raised slab sidewalks, stone curbs. */
export function cobbleStreet(scene, { zFrom = 50, zTo = -80, halfWidth = 15, sidewalk = 3.6, wet = true } = {}) {
  const len = zFrom - zTo, zc = (zFrom + zTo) / 2, cw = (halfWidth - sidewalk) * 2;
  const ct = cobbleTextures();
  const cobble = new THREE.MeshStandardMaterial({ map: ct.map, roughnessMap: ct.roughnessMap, roughness: wet ? 0.75 : 1, bumpMap: ct.bumpMap, bumpScale: 1.2, envMapIntensity: wet ? 1.3 : 0.6 });
  const road = new THREE.Mesh(scaledPlane(cw, len, 5), cobble); road.position.set(0, 0, zc); road.receiveShadow = true; scene.add(road);
  const slab = new THREE.MeshStandardMaterial({ map: slabTextures(), roughness: 0.8, envMapIntensity: 0.6 });
  const curb = noiseMat('curb', 0xa49d92, { rough: 0.7 });
  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(scaledPlane(sidewalk, len, 4), slab); sw.position.set(s * (halfWidth - sidewalk / 2), 0.35, zc); sw.receiveShadow = true; scene.add(sw);
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, len), curb); cb.position.set(s * (halfWidth - sidewalk + 0.25), 0.18, zc); cb.receiveShadow = true; cb.castShadow = true; scene.add(cb);
  }
  const under = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), noiseMat('under', 0x2a2826, { rough: 1 })); under.rotation.x = -Math.PI / 2; under.position.y = -0.05; under.receiveShadow = true; scene.add(under);
  return { halfWidth, sidewalk, curbX: halfWidth - sidewalk };
}

// ---------- lamps + string lights ----------
let glowTex = null;
function glow() { return glowTex || (glowTex = radialTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)')); }
/** Old-town street lamps. positions: [[x, z], ...]. lights: how many real point lights (nearest to focus). */
export function streetLamps(batch, scene, { positions, height = 11, color = 0xffc98a, lights = 4, focus = [0, 0], intensity = 90, zone = 'street' } = {}) {
  const iron = noiseMat('lampiron', 0x1c2422, { rough: 0.45, metal: 0.7 });
  const glassMat = gridMat(new THREE.MeshStandardMaterial({ color: 0x332211, emissive: color, emissiveIntensity: 3.2, roughness: 0.2 }), zone);
  positions.forEach(([x, z]) => {
    const b = mat4(x, 0, z);
    const P = (geo, m, y) => batch.add(geo, m, mat4(0, y, 0, 0, b));
    P(new THREE.CylinderGeometry(0.55, 0.7, 1.4, 12), iron, 0.7);
    P(new THREE.CylinderGeometry(0.17, 0.26, height, 10), iron, height / 2);
    P(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12), iron, 1.6);
    P(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 12), iron, height - 0.2);
    P(new THREE.CylinderGeometry(0.75, 0.45, 1.6, 6, 1, true), glassMat, height + 0.8);
    P(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 6), glassMat, height + 0.7);
    P(new THREE.ConeGeometry(1.0, 0.9, 6), iron, height + 2.05);
    P(new THREE.SphereGeometry(0.2, 8, 6), iron, height + 2.6);
    P(new THREE.CylinderGeometry(0.85, 0.85, 0.15, 6), iron, height + 1.6);
    const sp = new THREE.Sprite(gridColor(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), zone));
    sp.position.set(x, height + 0.8, z); sp.scale.setScalar(6); scene.add(sp);
  });
  const near = [...positions].sort((a, b) => Math.hypot(a[0] - focus[0], a[1] - focus[1]) - Math.hypot(b[0] - focus[0], b[1] - focus[1])).slice(0, lights);
  return near.map(([x, z]) => {
    const pl = gridLight(new THREE.PointLight(color, intensity, 34, 1.5), zone); pl.position.set(x, height + 0.4, z); scene.add(pl); return pl;
  });
}
/** Festoon lights strung across the street. spans: [[[x1,y1,z1],[x2,y2,z2]], ...] */
export function stringLights(scene, { spans, bulbs = 18, sag = 1.6, colors = [0xffd9a0, 0xffc070, 0xfff0d0, 0xffb060], zone = 'street', seed = 4 } = {}) {
  const r = rng(seed), total = spans.length * bulbs;
  const mat = gridColor(new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 1.8) }), zone);
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), mat, total);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x111111 });
  const m = new THREE.Matrix4(), c = new THREE.Color(); let n = 0;
  for (const [a, b] of spans) {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * sag, a[2] + (b[2] - a[2]) * k)); }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    for (let i = 0; i < bulbs; i++) {
      const k = (i + 0.5) / bulbs;
      m.makeTranslation(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * sag - 0.3, a[2] + (b[2] - a[2]) * k);
      im.setMatrixAt(n, m); im.setColorAt(n, c.set(colors[Math.floor(r() * colors.length)])); n++;
    }
  }
  scene.add(im); return im;
}

// ---------- plaza + power crystal ----------
function plazaTexture() {
  const S = 1024, r = rng(19), [c, g] = canvas(S, S), cx = S / 2;
  g.fillStyle = '#4a4640'; g.fillRect(0, 0, S, S);
  for (let ring = 0; ring < 16; ring++) {
    const r0 = ring * 32, r1 = r0 + 30, segs = Math.max(8, Math.floor((2 * Math.PI * (r0 + 15)) / 46));
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2 + ring * 0.13, a1 = ((s + 1) / segs) * Math.PI * 2 + ring * 0.13 - 0.012;
      const accent = ring % 5 === 2;
      g.fillStyle = accent ? hsl(30, 25, 30 + r() * 8) : hsl(36 + r() * 8, 10 + r() * 6, 54 + r() * 12);
      g.beginPath(); g.arc(cx, cx, r1, a0, a1); g.arc(cx, cx, r0 + 2, a1, a0, true); g.closePath(); g.fill();
    }
  }
  grain(g, S, S, 14, 3);
  return toTex(c, { repeat: false });
}
/** Round paved plaza with a stepped pedestal in the middle. Returns the pedestal top height. */
export function plaza(batch, scene, { center = [0, -100], radius = 26 } = {}) {
  const [x, z] = center;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 96), new THREE.MeshStandardMaterial({ map: plazaTexture(), roughness: 0.55, envMapIntensity: 1.1 }));
  disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.02, z); disc.receiveShadow = true; scene.add(disc);
  const step = noiseMat('plazastep', 0xb8ae9c, { rough: 0.6 }), dark = noiseMat('plazadark', 0x5a544c, { rough: 0.5 });
  const tiers = [[9, 0.7], [7.4, 0.7], [5.8, 0.7]]; let y = 0;
  for (const [rad, h] of tiers) { batch.add(new THREE.CylinderGeometry(rad, rad + 0.15, h, 48), step, mat4(x, y + h / 2, z)); y += h; }
  batch.add(new THREE.CylinderGeometry(4.6, 5.0, 0.6, 8), dark, mat4(x, y + 0.3, z)); y += 0.6;
  // rune ring that glows with the crystal
  const runeMat = gridMat(new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x6fd8ff, emissiveIntensity: 2.0 }), 'crystal');
  const ring = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.12, 6, 96), runeMat); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.72, z); scene.add(ring);
  return { top: y, runeMat, ring };
}

function shardGeo(h, rad) {
  const pts = [new THREE.Vector2(0, -h * 0.1), new THREE.Vector2(rad * 0.8, 0), new THREE.Vector2(rad, h * 0.62), new THREE.Vector2(rad * 0.55, h * 0.84), new THREE.Vector2(0, h)];
  return new THREE.LatheGeometry(pts, 6);
}
/** The power crystal. Returns { group, setColor(hex), setIntensity(k), update(t) }. */
export function powerCrystal(scene, { position = [0, 3, -100], height = 13, color = 0x6fd8ff, beam = true, zone = 'crystal' } = {}) {
  const group = new THREE.Group(); group.position.set(...position); scene.add(group);
  const uni = { uColor: { value: new THREE.Color(color) }, uIntensity: { value: 1 }, uTime: { value: 0 }, uH: { value: height } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec3 vView; varying float vY; uniform float uH;
      void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vY = wp.y; vec4 mv = viewMatrix * wp; vView = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uIntensity, uTime, uH; varying vec3 vView; varying float vY;
      void main(){
        vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
        float ndv = abs(dot(n, normalize(vView)));
        float fres = pow(1.0 - ndv, 2.0);
        float facet = fract(sin(dot(floor(n * 3.0 + 0.5), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float band = 0.85 + 0.25 * sin(vY * 1.4 - uTime * 2.2);
        vec3 c = uColor * (0.18 + 0.55 * facet + 1.3 * fres) * band;
        c += vec3(1.0) * pow(fres, 5.0) * 0.9;
        c += uColor * 0.25 * pow(ndv, 8.0);                 // bright face-on facets
        gl_FragColor = vec4(c * uIntensity + uColor * 0.02, 1.0);
      }`,
  });
  const main = new THREE.Mesh(shardGeo(height, height * 0.15), mat); group.add(main);
  const r = rng(3);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + r() * 0.5, h = height * (0.25 + r() * 0.3);
    const s = new THREE.Mesh(shardGeo(h, h * 0.18), mat);
    s.position.set(Math.cos(a) * height * 0.13, -0.2, Math.sin(a) * height * 0.13);
    s.rotation.set(Math.sin(a) * 0.45, r() * 3, -Math.cos(a) * 0.45);
    group.add(s);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = height * 0.5; halo.scale.set(height * 1.4, height * 1.9, 1); group.add(halo);
  const light = new THREE.PointLight(color, 260, 70, 1.4); light.position.y = height * 0.45; group.add(light);
  let beamMesh = null;
  if (beam) {
    const bm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: uni.uColor, uIntensity: uni.uIntensity, uTime: uni.uTime },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 uColor; uniform float uIntensity, uTime; varying vec2 vUv;
        void main(){ float edge = sin(vUv.x * 3.14159 * 2.0) * 0.5 + 0.5; float fade = pow(1.0 - vUv.y, 2.2);
          float flow = 0.75 + 0.25 * sin(vUv.y * 40.0 - uTime * 3.0);
          gl_FragColor = vec4(uColor * 1.6, edge * fade * flow * 0.22 * uIntensity); }`,
    });
    const bg = new THREE.CylinderGeometry(2.6, 1.2, 160, 24, 1, true); bg.translate(0, 80 + height * 0.9, 0);
    beamMesh = new THREE.Mesh(bg, bm); group.add(beamMesh);
  }
  // floating shards orbiting the crystal
  const motes = [], moteMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.5) });
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.35 + r() * 0.3, 0), moteMat); m.userData = { a: r() * 6.28, rad: 5 + r() * 3, y: 2 + r() * height * 0.8, sp: 0.25 + r() * 0.3 }; group.add(m); motes.push(m); }

  const api = {
    group, light, halo, material: mat,
    setColor(hex) { uni.uColor.value.set(hex); halo.material.color.set(hex); light.color.set(hex); moteMat.color.set(hex).multiplyScalar(2.5); },
    setIntensity(k) { uni.uIntensity.value = k; halo.material.opacity = 0.55 * k; light.intensity = 260 * k; moteMat.visible = k > 0.05; },
    update(t) {
      uni.uTime.value = t;
      for (const m of motes) { const d = m.userData, a = d.a + t * d.sp; m.position.set(Math.cos(a) * d.rad, d.y + Math.sin(t * 1.3 + d.a) * 0.6, Math.sin(a) * d.rad); m.rotation.set(t + d.a, t * 0.7, 0); }
    },
  };
  onGrid(zone, (k) => api.setIntensity(k));
  return api;
}

// ---------- far skyline ----------
/** Distant buildings for depth. Placed in a ring band around center, skipping the street corridor. */
export function skyline(scene, { center = [0, -40], radius = [110, 200], count = 70, seed = 8, corridor = 22 } = {}) {
  const batch = new Batch(), r = rng(seed);
  const mats = [facadeMat('modern', 0xd0d8ff), facadeMat('stone', 0xb8b0a8), facadeMat('brick', 0xc0a8a0)];
  const roofM = noiseMat('roof', 0x3a3532, { rough: 0.95, amt: 40 });
  const spire = noiseMat('spire', 0x4a5260, { rough: 0.4, metal: 0.6 });
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = radius[0] + r() * (radius[1] - radius[0]);
    const x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d;
    if (Math.abs(x) < corridor && z > center[1]) continue;            // keep the view down the street open (behind camera)
    const w = 10 + r() * 16, dd = 10 + r() * 16, h = 25 + r() * r() * 90;
    const m = mats[Math.floor(r() * mats.length)], base = mat4(x, 0, z, -a + Math.PI / 2);
    const u = Math.floor(r() * 8) / 8, v = Math.floor(r() * 8) / 8;
    batch.add(facadePlane(w, h, u, v), m, mat4(0, h / 2, dd / 2, 0, base));
    batch.add(facadePlane(w, h, u + 0.3, v), m, mat4(0, h / 2, -dd / 2, Math.PI, base));
    batch.add(facadePlane(dd, h, u + 0.6, v), m, mat4(w / 2, h / 2, 0, Math.PI / 2, base));
    batch.add(facadePlane(dd, h, u + 0.1, v), m, mat4(-w / 2, h / 2, 0, -Math.PI / 2, base));
    batch.add(new THREE.PlaneGeometry(w, dd), roofM, mat4(0, h, 0, 0, base, -Math.PI / 2));
    if (h > 70 && r() < 0.6) batch.add(new THREE.ConeGeometry(Math.min(w, dd) * 0.45, h * 0.25, 4), spire, mat4(0, h + h * 0.125, 0, Math.PI / 4, base));
  }
  return batch.flush(scene, { castShadow: false, receiveShadow: false });
}

// ---------- sky + atmosphere ----------
const PRESETS = {
  dusk:  { top: 0x141c44, mid: 0x4a3f7a, horizon: 0xff9a62, ground: 0x2a2228, sun: 0xffb27a, sunDir: [0.12, 0.035, -1], clouds: 0.55,
           fog: [0x6a5470, 0.0065], hemi: [0x7f8fd8, 0x3a2a26, 0.7], key: [0xffa66a, 1.9], fill: [0xa8b8ff, 0.9], ambient: [0x4a4070, 0.35], exposure: 1.05, practical: 1.0, envI: 0.55, tint: [1.02, 0.99, 1.02] },
  night: { top: 0x050a1c, mid: 0x0e1838, horizon: 0x2a3560, ground: 0x0a0a10, sun: 0xb8c8ff, sunDir: [-0.4, 0.35, -1], clouds: 0.35,
           fog: [0x141a30, 0.008], hemi: [0x5068b0, 0x14101a, 0.45], key: [0x9fb4ff, 0.9], fill: [0x6a7ab8, 0.6], ambient: [0x202850, 0.35], exposure: 1.2, practical: 1.15, envI: 0.35, tint: [0.96, 0.99, 1.06] },
  golden:{ top: 0x3d6ab8, mid: 0x8fa8d8, horizon: 0xffc07a, ground: 0x5a4a3a, sun: 0xffe0a8, sunDir: [0.15, 0.09, -1], clouds: 0.5,
           fog: [0xd8a880, 0.0045], hemi: [0xbfd0ff, 0x5a4a32, 0.9], key: [0xffc888, 3.0], fill: [0xc8d4ff, 0.6], ambient: [0x806a5a, 0.3], exposure: 1.0, practical: 0.45, envI: 0.8, tint: [1.04, 1.0, 0.96] },
  day:   { top: 0x2f6fd0, mid: 0x7fb0ee, horizon: 0xcfe2f5, ground: 0x6a6258, sun: 0xfff6e0, sunDir: [0.5, 0.6, -0.6], clouds: 0.45,
           fog: [0xbcd4ec, 0.003], hemi: [0xcfe4ff, 0x6a5a42, 1.1], key: [0xfff2dc, 3.2], fill: [0xb8d0ff, 0.5], ambient: [0x8090a0, 0.3], exposure: 1.0, practical: 0.12, envI: 1.0, tint: [1.0, 1.0, 1.0] },
};
export const CITY_PRESETS = Object.keys(PRESETS);

function skyMaterial(p) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(p.top) }, mid: { value: new THREE.Color(p.mid) }, horizon: { value: new THREE.Color(p.horizon) },
      ground: { value: new THREE.Color(p.ground) }, sunColor: { value: new THREE.Color(p.sun) },
      sunDir: { value: new THREE.Vector3(...p.sunDir).normalize() }, cloudAmt: { value: p.clouds }, uTime: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, mid, horizon, ground, sunColor, sunDir; uniform float cloudAmt, uTime; varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir); float y = d.y;
        vec3 c;
        if (y > 0.0) { c = mix(horizon, mid, smoothstep(0.0, 0.16, y)); c = mix(c, top, smoothstep(0.12, 0.65, y)); }
        else c = mix(horizon, ground, pow(min(-y * 6.0, 1.0), 0.6));
        float sd = max(dot(d, sunDir), 0.0);
        c += sunColor * (pow(sd, 6.0) * 0.45 + pow(sd, 48.0) * 0.9 + smoothstep(0.9990, 0.9994, sd) * 3.0);
        if (y > 0.0) {
          vec2 uv = d.xz / (y + 0.08);
          float n = fbm(uv * vec2(0.55, 1.4) + vec2(uTime * 0.01, 0.0));
          float cl = smoothstep(0.62 - cloudAmt * 0.3, 0.9, n) * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.55, 0.9, y));
          vec3 cc = mix(horizon * 1.05 + vec3(0.05, 0.0, 0.04), mid * 0.75 + top * 0.25, smoothstep(0.02, 0.35, y));
          cc = mix(cc, sunColor * 1.5, pow(sd, 5.0) * 0.85);
          c = mix(c, cc, cl * 0.9);
          float st = step(0.9965, hash(floor(d.xz / (y + 0.4) * 260.0))) * smoothstep(0.25, 0.6, y) * (1.0 - cl);
          c += vec3(st) * 0.5 * (1.0 - smoothstep(0.3, 1.2, length(horizon)));
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}
/**
 * Sky with clouds, fog, environment reflections and the matching light setup.
 * Call FIRST (before building the city) so window/lamp brightness follows the preset.
 * Returns { sky, sunDir, preset, update(t) }.
 */
export function cityAtmosphere(stage, lights, { preset = 'dusk', sunDir, shadowCenter = [0, 0, -10], shadowSize = 45 } = {}) {
  const p = { ...PRESETS[preset] }; if (sunDir) p.sunDir = sunDir;
  grid.practical = p.practical;
  const { scene, renderer } = stage;
  const smat = skyMaterial(p);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), smat); sky.frustumCulled = false; sky.renderOrder = -1;
  scene.add(sky); scene.background = null;
  scene.fog = new THREE.FogExp2(...p.fog);
  // reflections: render the sky (plus a warm glow band for city lights) into an environment map
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial(p)));
  if (p.practical > 0.3) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(45, 45, 6, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb070).multiplyScalar(0.6 * p.practical), side: THREE.BackSide }));
    band.position.y = 2; envScene.add(band);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = p.envI;
  pmrem.dispose();
  // lights
  const sd = new THREE.Vector3(...p.sunDir).normalize();
  lights.hemi.color.set(p.hemi[0]); lights.hemi.groundColor.set(p.hemi[1]); lights.hemi.intensity = p.hemi[2];
  lights.key.color.set(p.key[0]); lights.key.intensity = p.key[1];
  const sc = new THREE.Vector3(...shadowCenter);
  lights.key.position.copy(sc).addScaledVector(sd, 120);
  lights.key.target.position.copy(sc); scene.add(lights.key.target);
  Object.assign(lights.key.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 1, far: 300 });
  lights.key.shadow.camera.updateProjectionMatrix(); lights.key.shadow.mapSize.set(2048, 2048); lights.key.shadow.bias = -0.0006; lights.key.shadow.normalBias = 0.03;
  lights.rim.color.set(p.fill[0]); lights.rim.intensity = p.fill[1]; lights.rim.position.set(-sd.x * 20 + 6, 14, -sd.z * 20);   // soft front fill
  lights.fill.color.set(p.ambient[0]); lights.fill.intensity = p.ambient[1];
  stage.renderer.toneMappingExposure = p.exposure;
  stage.grade.uniforms.tint.value.set(...p.tint);
  return { sky, sunDir: p.sunDir, preset: p, update(t) { smat.uniforms.uTime.value = t; } };
}
