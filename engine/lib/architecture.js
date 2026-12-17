// Architecture & props: houses, rooms, furniture, streets, built from code in a realistic (non-blocky) style
// that matches lib/nature.js. Ohm stays blocky (lib/ohm.js); the world around him uses this file.
//
// UNITS: every size and position you pass here is in METRES. The engine world unit is smaller:
//   M = 3.2 world units per metre, so Ohm (5.7 units tall) is about 1.78 m.
// Every builder returns a THREE.Group that is already added to `parent` and already scaled to world units.
// Place Ohm next to it with toWorld(): ohm.root.position.set(toWorld(x), 0, toWorld(z)).
//
// Textures are painted on a canvas (wood planks, bricks, plaster, floor tiles, roof tiles, asphalt, fabric),
// so nothing is downloaded and every frame is deterministic (lib.rng, never Math.random).
import * as THREE from 'three';
import { rng } from './stage.js';

export const M = 3.2;
export const toWorld = (m) => m * M;

// ---------------------------------------------------------------- placement
// Builders take (parent, opts). opts.x / opts.z / opts.y / opts.rotY are metres / radians.
// If parent is a metric group (one made by this file) the child is not scaled again.
function attach(parent, g, { x = 0, y = 0, z = 0, rotY = 0 } = {}) {
  g.userData.metric = true;
  g.rotation.y = rotY;
  if (parent.userData && parent.userData.metric) g.position.set(x, y, z);
  else { g.scale.setScalar(M); g.position.set(x * M, y * M, z * M); }
  parent.add(g);
  return g;
}

// ---------------------------------------------------------------- procedural textures
const texCache = {};
const css = (c, dl = 0, ds = 0) => { const k = new THREE.Color(c); const h = {}; k.getHSL(h); k.setHSL(h.h, Math.min(1, Math.max(0, h.s + ds)), Math.min(1, Math.max(0, h.l + dl))); return '#' + k.getHexString(); };

function paint(key, size, draw) {
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  draw(ctx, size, rng(key.length * 7919 + size));
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return (texCache[key] = tex);
}
function speckle(ctx, s, r, n, color, alpha, size = 2) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) { ctx.globalAlpha = alpha * r(); ctx.fillRect(r() * s, r() * s, size * (0.5 + r()), size * (0.5 + r())); }
  ctx.globalAlpha = 1;
}
const PAINTERS = {
  planks: (c) => (ctx, s, r) => {
    const rows = 6, bh = s / rows;
    for (let i = 0; i < rows; i++) {
      for (let seg = 0; seg < 2; seg++) {
        const off = (i % 2) * s * 0.5 + seg * s;
        ctx.fillStyle = css(c, (r() - 0.5) * 0.08, (r() - 0.5) * 0.05);
        ctx.fillRect(off - s, i * bh, s, bh); ctx.fillRect(off, i * bh, s, bh);
      }
      ctx.strokeStyle = css(c, -0.12); ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
      for (let g = 0; g < 7; g++) {               // wood grain
        const y0 = i * bh + r() * bh, a = 1 + r() * 3, f = 0.01 + r() * 0.02;
        ctx.beginPath(); for (let x = 0; x <= s; x += 8) ctx.lineTo(x, y0 + Math.sin(x * f + g) * a); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = css(c, -0.28); ctx.fillRect(0, i * bh, s, 2);                     // gap between boards
      const j = ((i % 2) * 0.5 + 0.25) * s; ctx.fillRect(j, i * bh, 2, bh);               // butt joint
    }
    speckle(ctx, s, r, 900, css(c, -0.2), 0.25);
  },
  bricks: (c, mortar = 0xcfc6b8) => (ctx, s, r) => {
    ctx.fillStyle = css(mortar); ctx.fillRect(0, 0, s, s);
    const rows = 8, bh = s / rows, bw = s / 4, gap = 5;
    for (let i = 0; i < rows; i++) for (let k = -1; k < 5; k++) {
      const x = k * bw + (i % 2) * bw * 0.5;
      ctx.fillStyle = css(c, (r() - 0.5) * 0.12, (r() - 0.5) * 0.1);
      ctx.fillRect(x + gap / 2, i * bh + gap / 2, bw - gap, bh - gap);
      ctx.fillStyle = css(c, 0.08); ctx.globalAlpha = 0.25; ctx.fillRect(x + gap / 2, i * bh + gap / 2, bw - gap, 3); ctx.globalAlpha = 1;
    }
    speckle(ctx, s, r, 2500, '#000', 0.18, 2);
  },
  plaster: (c) => (ctx, s, r) => {
    ctx.fillStyle = css(c); ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) {             // soft blotches (aging, uneven paint)
      const cx = r() * s, cy = r() * s, rad = 40 + r() * 120;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, css(c, (r() - 0.5) * 0.1)); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.25; ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    }
    ctx.globalAlpha = 1;
    speckle(ctx, s, r, 6000, css(c, -0.15), 0.18, 1.5);
    speckle(ctx, s, r, 3000, css(c, 0.1), 0.18, 1.5);
  },
  tiles: (c, grout = 0x9a948a) => (ctx, s, r) => {
    ctx.fillStyle = css(grout); ctx.fillRect(0, 0, s, s);
    const n = 4, t = s / n, gap = 4;
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
      ctx.fillStyle = css(c, (r() - 0.5) * 0.06);
      ctx.fillRect(i * t + gap / 2, k * t + gap / 2, t - gap, t - gap);
      const g = ctx.createLinearGradient(i * t, k * t, i * t + t, k * t + t);
      g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = g; ctx.fillRect(i * t + gap / 2, k * t + gap / 2, t - gap, t - gap);
    }
    speckle(ctx, s, r, 1200, css(c, -0.2), 0.12);
  },
  roof: (c) => (ctx, s, r) => {
    ctx.fillStyle = css(c, -0.2); ctx.fillRect(0, 0, s, s);
    const rows = 8, rh = s / rows, cols = 8, cw = s / cols;
    for (let i = 0; i < rows; i++) for (let k = -1; k <= cols; k++) {
      const x = k * cw + (i % 2) * cw * 0.5, y = i * rh;
      const g = ctx.createLinearGradient(0, y, 0, y + rh);
      const base = css(c, (r() - 0.5) * 0.1);
      g.addColorStop(0, css(base, -0.1)); g.addColorStop(0.7, base); g.addColorStop(1, css(base, -0.25));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x + 1, y); ctx.lineTo(x + cw - 1, y); ctx.lineTo(x + cw - 1, y + rh * 0.7);
      ctx.quadraticCurveTo(x + cw / 2, y + rh * 1.12, x + 1, y + rh * 0.7); ctx.closePath(); ctx.fill();
    }
    speckle(ctx, s, r, 1500, '#000', 0.15);
  },
  asphalt: (c) => (ctx, s, r) => {
    ctx.fillStyle = css(c); ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, r, 14000, '#000', 0.25, 1.5);
    speckle(ctx, s, r, 6000, '#fff', 0.1, 1.5);
    for (let i = 0; i < 6; i++) {             // cracks / patches
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath();
      let x = r() * s, y = r() * s; ctx.moveTo(x, y);
      for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  },
  concrete: (c) => (ctx, s, r) => {
    PAINTERS.plaster(c)(ctx, s, r);
    ctx.fillStyle = css(c, -0.18); ctx.fillRect(0, 0, s, 3); ctx.fillRect(0, 0, 3, s);   // slab joints
  },
  fabric: (c) => (ctx, s, r) => {
    ctx.fillStyle = css(c); ctx.fillRect(0, 0, s, s);
    ctx.globalAlpha = 0.12;
    for (let i = 0; i < s; i += 3) { ctx.fillStyle = i % 6 ? '#000' : '#fff'; ctx.fillRect(i, 0, 1, s); ctx.fillRect(0, i, s, 1); }
    ctx.globalAlpha = 1;
    speckle(ctx, s, r, 2000, css(c, -0.1), 0.2, 1);
  },
};
// tile = how many metres one copy of the texture covers
const TILE = { planks: 1.4, bricks: 1.1, plaster: 2.5, tiles: 1.2, roof: 1.6, asphalt: 4, concrete: 2, fabric: 0.6 };
const ROUGH = { planks: 0.75, bricks: 0.9, plaster: 0.92, tiles: 0.35, roof: 0.7, asphalt: 0.95, concrete: 0.9, fabric: 0.98 };

const matCache = {};
// surface(kind, color): textured MeshStandardMaterial. kind: planks bricks plaster tiles roof asphalt concrete fabric
export function surface(kind, color, extra = {}) {
  const key = `${kind}-${color}-${extra.mortar ?? ''}`;
  if (matCache[key]) return matCache[key];
  const tex = paint(`${kind}-${color}-${extra.mortar ?? ''}`, 512, PAINTERS[kind](color, extra.mortar));
  const m = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.015, roughness: ROUGH[kind] ?? 0.85, color: 0xffffff });
  m.userData.tile = TILE[kind] ?? 1;
  return (matCache[key] = m);
}
// plain(color): untextured material for small parts (frames, metal, ceramics)
export function plain(color, { rough = 0.6, metal = 0, emissive = 0, emissiveIntensity = 1, transparent = false, opacity = 1 } = {}) {
  const key = `p-${color}-${rough}-${metal}-${emissive}-${emissiveIntensity}-${opacity}`;
  return matCache[key] || (matCache[key] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity, transparent, opacity }));
}
const GLASS = () => plain(0x8fa8b8, { rough: 0.08, metal: 0.6, transparent: true, opacity: 0.45 });

// ---------------------------------------------------------------- primitives (metres)
// box with UVs scaled to its real size so textures never stretch
export function box(w, h, d, mat, { shadow = true } = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  const tile = mat.userData?.tile;
  if (tile) {
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
  }
  const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
}
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
function cyl(rt, rb, h, mat, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = true; m.receiveShadow = true; return m; }

// A wall along local x (centred), from y=0 up to `h`, thickness along z. openings: [{x, w, y, h}] (x = centre).
// Returns a Group of solid pieces around the holes.
export function wallPanel(len, h, thick, mat, openings = []) {
  const g = new THREE.Group();
  const ops = [...openings].sort((a, b) => a.x - b.x);
  let cur = -len / 2;
  const piece = (x0, x1, y0, y1) => { if (x1 - x0 > 0.001 && y1 - y0 > 0.001) g.add(at(box(x1 - x0, y1 - y0, thick, mat), (x0 + x1) / 2, (y0 + y1) / 2, 0)); };
  for (const o of ops) {
    const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2;
    piece(cur, x0, 0, h);
    piece(x0, x1, 0, o.y);
    piece(x0, x1, o.y + o.h, h);
    cur = x1;
  }
  piece(cur, len / 2, 0, h);
  return g;
}

// Window that fits an opening: frame, cross bars, glass, outside sill. lit: 0..1 warm glow from inside.
export function windowUnit({ w = 1.2, h = 1.3, depth = 0.2, frame = 0xf2efe6, lit = 0, glow = 0xffc77a, backing = true } = {}) {
  const g = new THREE.Group(), f = plain(frame, { rough: 0.5 }), t = 0.07;
  g.add(at(box(w, t, depth, f), 0, h / 2 - t / 2, 0), at(box(w, t, depth, f), 0, -h / 2 + t / 2, 0));
  g.add(at(box(t, h, depth, f), w / 2 - t / 2, 0, 0), at(box(t, h, depth, f), -w / 2 + t / 2, 0, 0));
  g.add(at(box(0.04, h, 0.05, f), 0, 0, 0), at(box(w, 0.04, 0.05, f), 0, h * 0.1, 0));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - t, h - t), lit > 0
    ? plain(0x221a10, { rough: 0.2, emissive: glow, emissiveIntensity: 0.4 + lit * 1.6 })
    : GLASS());
  g.add(glass);
  if (lit <= 0 && backing) {                                // dim interior behind clear glass (off for room windows)
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w - t, h - t), plain(0x15171c, { rough: 1 }));
    back.position.z = -depth * 0.6; g.add(back);
  }
  g.add(at(box(w + 0.15, 0.06, depth + 0.12, f), 0, -h / 2 - 0.03, depth * 0.3));
  return g;
}

// Door leaf on a hinge. Call door.userData.setOpen(k) with k 0..1 (0 = closed) to animate it.
export function doorUnit({ w = 0.95, h = 2.1, color = 0x6b4226, frame = 0xf2efe6, swing = 1 } = {}) {
  const g = new THREE.Group(), f = plain(frame, { rough: 0.5 });
  g.add(at(box(0.08, h + 0.08, 0.22, f), -w / 2 - 0.04, h / 2, 0), at(box(0.08, h + 0.08, 0.22, f), w / 2 + 0.04, h / 2, 0), at(box(w + 0.16, 0.08, 0.22, f), 0, h + 0.04, 0));
  const hinge = new THREE.Group(); hinge.position.set(-w / 2 * swing, 0, 0); g.add(hinge);
  const leaf = new THREE.Group(); leaf.position.x = w / 2 * swing; hinge.add(leaf);
  const wood = surface('planks', color);
  leaf.add(at(box(w - 0.02, h - 0.02, 0.05, wood), 0, h / 2, 0));
  for (const [py, ph] of [[h * 0.72, h * 0.34], [h * 0.27, h * 0.38]]) {        // raised panels
    leaf.add(at(box(w * 0.7, ph, 0.03, wood), 0, py, 0.035), at(box(w * 0.7, ph, 0.03, wood), 0, py, -0.035));
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), plain(0xc9a44a, { rough: 0.3, metal: 0.9 }));
  leaf.add(at(knob, w * 0.38 * swing, h * 0.47, 0.06));
  g.userData.setOpen = (k) => { hinge.rotation.y = -k * 1.6 * swing; };
  g.userData.leaf = leaf;
  return g;
}

// ---------------------------------------------------------------- house (exterior)
// house(parent, { x, z, rotY, w, d, floors, floorH, roof: 'gable' | 'flat' | 'thai', wall: 'plaster' | 'bricks' | 'planks', ... })
// Front faces +z (toward a camera placed in front). Returns the group with userData:
//   door (call door.userData.setOpen(k)), doorWorld: [x, z] in world units in front of the door, windows[], size {w, d, h}
export function house(parent, {
  x = 0, z = 0, rotY = 0, w = 8, d = 7, floors = 1, floorH = 2.9, roof = 'gable', pitch = 0.55, overhang = 0.5,
  wall = 'plaster', wallColor = 0xe9dcc4, trimColor = 0xf4f1ea, roofColor = 0x8a3b2a, doorColor = 0x6b4226,
  base = 0x8f8a80, stilts = 0, lit = 0, seed = 1, porch = true, chimney = false,
} = {}) {
  const g = new THREE.Group();
  const r = rng(seed * 101 + 7), th = 0.22, H = floors * floorH;
  const y0 = stilts > 0 ? stilts : 0.35;                     // floor level (plinth or stilts)
  const wm = surface(wall, wallColor), trim = plain(trimColor, { rough: 0.55 });
  const body = new THREE.Group(); body.position.y = y0; g.add(body);
  const windows = [];

  // foundation / stilts
  if (stilts > 0) {
    const post = surface('planks', 0x5a3e28);
    for (let px = -w / 2 + 0.2; px <= w / 2 - 0.2 + 1e-6; px += (w - 0.4) / Math.max(1, Math.round(w / 2.2)))
      for (const pz of [-d / 2 + 0.2, 0, d / 2 - 0.2]) g.add(at(box(0.25, stilts, 0.25, post), px, stilts / 2, pz));
    g.add(at(box(w + 0.1, 0.18, d + 0.1, post), 0, stilts - 0.09, 0));
  } else g.add(at(box(w + 0.3, y0, d + 0.3, surface('concrete', base)), 0, y0 / 2, 0));

  // walls with openings, floor by floor
  const doorW = 1.0, doorH = 2.15, winW = 1.15, winH = 1.3, sill = 0.9;
  const along = (len, n) => [...Array(n)].map((_, i) => -len / 2 + (len / n) * (i + 0.5));
  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    const sides = [
      { len: w, pos: [0, fy, d / 2 - th / 2], rot: 0, front: true },
      { len: w, pos: [0, fy, -d / 2 + th / 2], rot: Math.PI },
      { len: d - th * 2, pos: [w / 2 - th / 2, fy, 0], rot: Math.PI / 2 },
      { len: d - th * 2, pos: [-w / 2 + th / 2, fy, 0], rot: -Math.PI / 2 },
    ];
    for (const s of sides) {
      const n = Math.max(1, Math.floor(s.len / 2.6));
      const ops = [];
      for (const ox of along(s.len, n)) {
        if (s.front && f === 0 && Math.abs(ox) < 1.2) continue;   // leave room for the door
        ops.push({ x: ox, w: winW, y: sill, h: winH });
      }
      if (s.front && f === 0) ops.push({ x: 0, w: doorW, y: 0, h: doorH });
      const panel = wallPanel(s.len, floorH, th, wm, ops);
      panel.position.set(...s.pos); panel.rotation.y = s.rot; body.add(panel);
      for (const o of ops) {
        if (o.h === doorH) continue;
        const win = windowUnit({ w: o.w, h: o.h, depth: th + 0.04, frame: trimColor, lit: r() < lit ? 0.6 + r() * 0.4 : 0 });
        win.position.set(o.x, o.y + o.h / 2, 0); panel.add(win); windows.push(win);
        // shutters on plaster/plank houses
        if (wall !== 'bricks') for (const sx of [-1, 1]) panel.add(at(box(0.42, o.h, 0.04, surface('planks', doorColor)), o.x + sx * (o.w / 2 + 0.24), o.y + o.h / 2, th / 2 + 0.03));
      }
    }
    if (f > 0) body.add(at(box(w + 0.12, 0.18, d + 0.12, trim), 0, fy, 0));     // floor band
  }
  // corner trims
  for (const cx of [-1, 1]) for (const cz of [-1, 1]) body.add(at(box(0.16, H, 0.16, trim), cx * (w / 2 - 0.02), H / 2, cz * (d / 2 - 0.02)));
  body.add(at(box(w, 0.05, d, plain(0x2a2622)), 0, 0.02, 0));                        // floor so we never see through

  // door
  const door = doorUnit({ w: doorW - 0.08, h: doorH - 0.06, color: doorColor, frame: trimColor });
  door.position.set(0, 0, d / 2 - th / 2); body.add(door);
  // porch / steps / canopy
  if (porch) {
    if (stilts > 0) {
      const wood = surface('planks', 0x6a4a30), steps = Math.ceil(stilts / 0.18);
      for (let i = 0; i < steps; i++) g.add(at(box(1.3, 0.06, 0.32, wood), 0, stilts - (i + 1) * (stilts / steps), d / 2 + 0.2 + i * 0.28));
      for (const sx of [-0.7, 0.7]) { const rail = box(0.06, 0.06, steps * 0.3 + 0.4, wood); rail.position.set(sx, stilts * 0.5 + 0.8, d / 2 + steps * 0.14); rail.rotation.x = Math.atan2(stilts, steps * 0.28); g.add(rail); }
    } else {
      g.add(at(box(2.2, y0 * 0.5, 0.5, surface('concrete', base)), 0, y0 * 0.25, d / 2 + 0.4));
      body.add(at(box(2.0, 0.08, 1.1, trim), 0, doorH + 0.35, d / 2 + 0.45));
      for (const sx of [-0.85, 0.85]) body.add(at(cyl(0.05, 0.05, doorH + 0.35, trim, 10), sx, (doorH + 0.35) / 2, d / 2 + 0.9));
    }
    const lampG = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.12), plain(0x222222, { emissive: 0xffc77a, emissiveIntensity: lit > 0 ? 2.2 : 0.1 }));
    body.add(at(lampG, 0.8, doorH + 0.05, d / 2 + 0.06));
    if (lit > 0) { const pl = new THREE.PointLight(0xffc27a, 5, toWorld(6), 1.6); pl.position.set(0.8, doorH, d / 2 + 0.5); body.add(pl); }
  }

  // roof
  const rm = surface('roof', roofColor);
  const roofG = new THREE.Group(); roofG.position.y = H; body.add(roofG);
  if (roof === 'flat') {
    roofG.add(at(box(w + 0.3, 0.25, d + 0.3, trim), 0, 0.12, 0));
    for (const [rw, rd, px, pz] of [[w + 0.3, 0.2, 0, d / 2 + 0.05], [w + 0.3, 0.2, 0, -d / 2 - 0.05], [0.2, d + 0.3, w / 2 + 0.05, 0], [0.2, d + 0.3, -w / 2 - 0.05, 0]])
      roofG.add(at(box(rw, 0.5, rd, wm), px, 0.45, pz));
  } else {
    const p = roof === 'thai' ? Math.max(pitch, 1.1) : pitch, ov = roof === 'thai' ? overhang + 0.4 : overhang;
    const half = d / 2 + ov, rise = (d / 2) * p, L = Math.hypot(half, half * p), a = Math.atan(p);
    for (const s of [1, -1]) {
      const panel = box(w + ov * 2, 0.12, L, rm);
      panel.rotation.x = s * a; panel.position.set(0, rise - (half * p) / 2, (s * half) / 2);
      roofG.add(panel);
      const fascia = box(w + ov * 2, 0.18, 0.06, trim);
      fascia.position.set(0, rise - half * p - 0.02, s * half); roofG.add(fascia);
    }
    roofG.add(at(box(w + ov * 2 + 0.05, 0.14, 0.24, plain(new THREE.Color(roofColor).offsetHSL(0, 0, -0.1).getHex())), 0, rise + 0.07, 0));   // ridge cap
    const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
    for (const s of [1, -1]) {
      const gg = new THREE.ExtrudeGeometry(tri, { depth: th, bevelEnabled: false });
      const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / wm.userData.tile, uv.getY(i) / wm.userData.tile);
      const gm = new THREE.Mesh(gg, wm); gm.castShadow = gm.receiveShadow = true;
      gm.rotation.y = Math.PI / 2; gm.position.set(s > 0 ? w / 2 - th : -w / 2, 0, 0); roofG.add(gm);
    }
    if (roof === 'thai') {                                    // carved gable ends (naga-like finials, simplified)
      for (const s of [1, -1]) {
        const fin = box(0.08, 0.9, 0.08, plain(0xc9a44a, { rough: 0.35, metal: 0.6 }));
        fin.position.set(s * (w / 2 + ov), rise + 0.3, 0); fin.rotation.z = -s * 0.35; roofG.add(fin);
      }
    }
  }
  if (chimney) body.add(at(box(0.6, 1.6, 0.6, surface('bricks', 0x8a4a38)), w * 0.28, H + d * pitch * 0.35 + 0.6, -d * 0.18));

  attach(parent, g, { x, z, rotY });
  // world-space spot just outside the front door (useful for placing Ohm)
  const fwd = toWorld(d / 2 + (stilts > 0 ? 0.3 + Math.ceil(stilts / 0.18) * 0.28 : 1.0));
  g.userData.doorWorld = [toWorld(x) + Math.sin(rotY) * fwd, toWorld(z) + Math.cos(rotY) * fwd];
  g.userData.floorWorld = toWorld(y0);
  Object.assign(g.userData, { door, windows, size: { w, d, h: H + y0 } });
  return g;
}

// ---------------------------------------------------------------- room (interior)
// room(parent, { w, d, h, floor, wall, open: 'front' }) builds a room whose front (+z) wall is left out so the camera can look in.
// windows: [{ side: 'back'|'left'|'right', x, w, h, sill }]   door: { side, x }   outside: colour seen through windows
// Returns group with userData.inner = {minX, maxX, minZ, maxZ} (metres, local) and userData.door.
export function room(parent, {
  x = 0, z = 0, rotY = 0, w = 6, d = 5, h = 2.9, floor = 'planks', floorColor = 0x9a6a42, wall = 'plaster', wallColor = 0xe6dccb,
  ceiling = true, ceilingColor = 0xf2eee6, open = 'front', windows = [{ side: 'back', x: -1.2, w: 1.4, h: 1.4, sill: 0.9 }],
  door = { side: 'right', x: 0.8 }, outside = 0xbfd8f0, outsideGlow = 0.9, trim = 0xf4f1ea, baseboard = true,
} = {}) {
  const g = new THREE.Group(), th = 0.15;
  const fm = surface(floor, floorColor), wm = surface(wall, wallColor), tm = plain(trim, { rough: 0.5 });
  g.add(at(box(w + th * 2, 0.1, d + th * 2, fm), 0, -0.05, 0));
  if (ceiling) { const c = box(w + th * 2, 0.1, d + th * 2, plain(ceilingColor, { rough: 0.95 }), { shadow: false }); c.castShadow = false; g.add(at(c, 0, h + 0.05, 0)); }
  const sides = {
    back:  { len: w, pos: [0, 0, -d / 2 - th / 2], rot: 0 },
    front: { len: w, pos: [0, 0, d / 2 + th / 2], rot: Math.PI },
    left:  { len: d, pos: [-w / 2 - th / 2, 0, 0], rot: Math.PI / 2 },
    right: { len: d, pos: [w / 2 + th / 2, 0, 0], rot: -Math.PI / 2 },
  };
  let doorObj = null;
  for (const [name, s] of Object.entries(sides)) {
    if (name === open) continue;
    const ops = windows.filter((o) => o.side === name).map((o) => ({ x: o.x, w: o.w, y: o.sill ?? 0.9, h: o.h }));
    if (door && door.side === name) ops.push({ x: door.x, w: 1.0, y: 0, h: 2.15 });
    const panel = wallPanel(s.len, h, th, wm, ops);
    panel.position.set(...s.pos); panel.rotation.y = s.rot; g.add(panel);
    for (const o of ops) {
      if (o.h === 2.15 && o.y === 0) {
        doorObj = doorUnit({ w: 0.92, h: 2.1, frame: trim }); doorObj.position.set(o.x, 0, 0); panel.add(doorObj);
        continue;
      }
      panel.add(at(windowUnit({ w: o.w, h: o.h, depth: th + 0.04, frame: trim, backing: false }), o.x, o.y + o.h / 2, 0));
      // backdrop seen through the window (daylight / night colour), lights the frame from behind
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(o.w + 2, o.h + 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(outside).multiplyScalar(outsideGlow + 0.6), fog: false }));
      bd.position.set(o.x, o.y + o.h / 2, -1.2); panel.add(bd);
    }
    if (baseboard) {
      const bb = box(s.len, 0.1, 0.025, tm); bb.position.set(0, 0.05, th / 2 + 0.012); panel.add(bb);
    }
  }
  attach(parent, g, { x, z, rotY });
  g.userData.inner = { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2 };
  g.userData.door = doorObj;
  return g;
}

// ---------------------------------------------------------------- furniture & props (metres; front faces +z)
export function table(parent, { x = 0, z = 0, rotY = 0, w = 1.2, d = 0.75, h = 0.76, color = 0x7a5232, round = false } = {}) {
  const g = new THREE.Group(), wood = surface('planks', color);
  if (round) {
    g.add(at(cyl(w / 2, w / 2, 0.05, wood, 32), 0, h - 0.025, 0), at(cyl(0.05, 0.06, h - 0.05, wood, 12), 0, (h - 0.05) / 2, 0), at(cyl(0.3, 0.32, 0.04, wood, 24), 0, 0.02, 0));
  } else {
    g.add(at(box(w, 0.05, d, wood), 0, h - 0.025, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(box(0.06, h - 0.05, 0.06, wood), sx * (w / 2 - 0.07), (h - 0.05) / 2, sz * (d / 2 - 0.07)));
    g.add(at(box(w - 0.14, 0.08, 0.02, wood), 0, h - 0.09, d / 2 - 0.07));
  }
  return attach(parent, g, { x, z, rotY });
}
export function chair(parent, { x = 0, z = 0, rotY = 0, color = 0x7a5232, seat = 0x8a3a2a } = {}) {
  const g = new THREE.Group(), wood = surface('planks', color);
  g.add(at(box(0.45, 0.05, 0.45, wood), 0, 0.45, 0), at(box(0.42, 0.04, 0.42, surface('fabric', seat)), 0, 0.49, 0.0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(box(0.04, 0.45, 0.04, wood), sx * 0.19, 0.225, sz * 0.19));
  for (const sx of [-1, 1]) g.add(at(box(0.04, 0.5, 0.04, wood), sx * 0.19, 0.72, -0.2));
  g.add(at(box(0.42, 0.16, 0.03, wood), 0, 0.86, -0.2), at(box(0.42, 0.05, 0.03, wood), 0, 0.62, -0.2));
  return attach(parent, g, { x, z, rotY });
}
export function bed(parent, { x = 0, z = 0, rotY = 0, w = 1.6, l = 2.05, frame = 0x6b4a30, sheet = 0xeeeae2, blanket = 0x4a6a9a } = {}) {
  const g = new THREE.Group(), wood = surface('planks', frame);
  g.add(at(box(w + 0.08, 0.3, l + 0.06, wood), 0, 0.2, 0), at(box(w + 0.1, 1.0, 0.08, wood), 0, 0.5, -l / 2 - 0.02), at(box(w + 0.1, 0.55, 0.06, wood), 0, 0.3, l / 2 + 0.02));
  g.add(at(box(w, 0.2, l, surface('fabric', sheet)), 0, 0.45, 0));
  const bl = box(w + 0.06, 0.08, l * 0.62, surface('fabric', blanket)); bl.position.set(0, 0.57, l * 0.17); g.add(bl);
  for (const px of w > 1.2 ? [-w / 4, w / 4] : [0]) { const p = box(w / 2 - 0.12, 0.13, 0.42, surface('fabric', sheet)); p.position.set(px, 0.62, -l / 2 + 0.3); p.rotation.x = -0.12; g.add(p); }
  return attach(parent, g, { x, z, rotY });
}
export function sofa(parent, { x = 0, z = 0, rotY = 0, w = 2.0, color = 0x5a6a7a } = {}) {
  const g = new THREE.Group(), f = surface('fabric', color);
  g.add(at(box(w, 0.4, 0.9, f), 0, 0.25, 0), at(box(w, 0.5, 0.22, f), 0, 0.7, -0.34));
  for (const sx of [-1, 1]) g.add(at(box(0.2, 0.6, 0.9, f), sx * (w / 2 - 0.1), 0.35, 0));
  const n = Math.max(2, Math.round(w / 0.9));
  for (let i = 0; i < n; i++) g.add(at(box((w - 0.4) / n - 0.03, 0.14, 0.7, f), -w / 2 + 0.2 + ((w - 0.4) / n) * (i + 0.5), 0.52, 0.05));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(cyl(0.025, 0.02, 0.06, plain(0x2a2018), 8), sx * (w / 2 - 0.1), 0.03, sz * 0.38));
  return attach(parent, g, { x, z, rotY });
}
export function shelf(parent, { x = 0, z = 0, rotY = 0, w = 1.0, h = 1.9, d = 0.32, color = 0x6b4a30, books = true, seed = 3 } = {}) {
  const g = new THREE.Group(), wood = surface('planks', color), r = rng(seed * 53);
  g.add(at(box(0.03, h, d, wood), -w / 2, h / 2, 0), at(box(0.03, h, d, wood), w / 2, h / 2, 0), at(box(w, h, 0.02, wood), 0, h / 2, -d / 2));
  const levels = Math.round(h / 0.38);
  for (let i = 0; i <= levels; i++) {
    const y = (h / levels) * i; g.add(at(box(w, 0.025, d, wood), 0, Math.min(y, h - 0.012) + 0.012, 0));
    if (!books || i === levels) continue;
    let bx = -w / 2 + 0.03;
    while (bx < w / 2 - 0.08) {
      if (r() < 0.12) { bx += 0.1; continue; }
      const bw = 0.025 + r() * 0.04, bh = 0.2 + r() * 0.1;
      const col = new THREE.Color().setHSL(r(), 0.35 + r() * 0.3, 0.25 + r() * 0.3).getHex();
      g.add(at(box(bw, bh, d * 0.75, plain(col, { rough: 0.8 })), bx + bw / 2, y + 0.025 + bh / 2, 0.01));
      bx += bw + 0.004;
    }
  }
  return attach(parent, g, { x, z, rotY });
}
export function rug(parent, { x = 0, z = 0, rotY = 0, w = 2.2, d = 1.5, color = 0x8a3a3a, border = 0xd9c49a } = {}) {
  const g = new THREE.Group();
  g.add(at(box(w, 0.012, d, surface('fabric', border), { shadow: false }), 0, 0.006, 0), at(box(w - 0.2, 0.014, d - 0.2, surface('fabric', color), { shadow: false }), 0, 0.008, 0));
  return attach(parent, g, { x, z, rotY });
}
// ceiling lamp with a real light. Pass h = ceiling height of the room.
export function ceilingLamp(parent, { x = 0, z = 0, h = 2.9, color = 0xffd49a, intensity = 8, range = 8, on = true } = {}) {
  const g = new THREE.Group();
  g.add(at(cyl(0.006, 0.006, 0.5, plain(0x222222), 6), 0, h - 0.25, 0));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 24, 1, true), plain(0xe8e0d0, { rough: 0.7, emissive: color, emissiveIntensity: on ? 0.35 : 0 }));
  shade.material.side = THREE.DoubleSide; g.add(at(shade, 0, h - 0.6, 0));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), plain(0xffffff, { emissive: color, emissiveIntensity: on ? 4 : 0 }));
  g.add(at(bulb, 0, h - 0.68, 0));
  if (on) { const pl = new THREE.PointLight(color, intensity, toWorld(range), 1.4); pl.position.set(0, h - 0.75, 0); pl.castShadow = false; g.add(pl); g.userData.light = pl; }
  return attach(parent, g, { x, z });
}
export function tableLamp(parent, { x = 0, z = 0, y = 0.76, color = 0xffc77a, intensity = 3, on = true } = {}) {
  const g = new THREE.Group();
  g.add(at(cyl(0.08, 0.1, 0.03, plain(0x3a3028, { metal: 0.4 }), 16), 0, 0.015, 0), at(cyl(0.012, 0.012, 0.3, plain(0x3a3028, { metal: 0.4 }), 8), 0, 0.17, 0));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.18, 20, 1, true), plain(0xf0e6d0, { rough: 0.8, emissive: color, emissiveIntensity: on ? 0.8 : 0 }));
  shade.material.side = THREE.DoubleSide; g.add(at(shade, 0, 0.36, 0));
  if (on) { const pl = new THREE.PointLight(color, intensity, toWorld(4), 1.6); pl.position.set(0, 0.34, 0); g.add(pl); }
  return attach(parent, g, { x, y, z });
}
export function plant(parent, { x = 0, z = 0, h = 1.0, pot = 0xb86a42, leaf = 0x3d7a34, seed = 2 } = {}) {
  const g = new THREE.Group(), r = rng(seed * 17);
  g.add(at(cyl(0.18, 0.13, 0.3, plain(pot, { rough: 0.8 }), 18), 0, 0.15, 0));
  const lm = plain(leaf, { rough: 0.7 });
  for (let i = 0; i < 14; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 6), lm); l.scale.set(0.5, 0.18, 1.4);
    const a = r() * Math.PI * 2, rr = 0.05 + r() * 0.18;
    l.position.set(Math.cos(a) * rr, 0.35 + r() * (h - 0.4), Math.sin(a) * rr); l.rotation.set(r() - 0.5, a, 0.6 + r() * 0.5); l.castShadow = true; g.add(l);
  }
  return attach(parent, g, { x, z });
}
export function tv(parent, { x = 0, z = 0, y = 0, rotY = 0, w = 1.2, on = false, screen = 0x4a7aff } = {}) {
  const g = new THREE.Group(), h = w * 0.58;
  g.add(at(box(w, h, 0.05, plain(0x111114, { rough: 0.3, metal: 0.3 })), 0, h / 2 + 0.08, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), plain(0x050608, { rough: 0.15, emissive: screen, emissiveIntensity: on ? 1.4 : 0 }));
  g.add(at(scr, 0, h / 2 + 0.08, 0.026), at(box(0.3, 0.02, 0.18, plain(0x111114)), 0, 0.01, 0), at(box(0.05, 0.08, 0.04, plain(0x111114)), 0, 0.05, 0));
  g.userData.screen = scr;
  return attach(parent, g, { x, y, z, rotY });
}

// ---------------------------------------------------------------- outdoor / street
export function fence(parent, { x = 0, z = 0, rotY = 0, length = 8, h = 1.0, color = 0xf2efe6, gap = 0.16 } = {}) {
  const g = new THREE.Group(), m = surface('planks', color);
  for (let px = -length / 2; px <= length / 2; px += 0.1 + gap) { const p = box(0.1, h, 0.03, m); p.position.set(px, h / 2, 0); g.add(p); }
  for (const ry of [h * 0.25, h * 0.75]) g.add(at(box(length + 0.1, 0.08, 0.04, m), 0, ry, -0.035));
  return attach(parent, g, { x, z, rotY });
}
export function streetLamp(parent, { x = 0, z = 0, rotY = 0, h = 4.2, color = 0xffc98a, intensity = 14, on = true } = {}) {
  const g = new THREE.Group(), metal = plain(0x2a2d33, { rough: 0.45, metal: 0.7 });
  g.add(at(cyl(0.09, 0.12, 0.5, metal, 12), 0, 0.25, 0), at(cyl(0.05, 0.07, h, metal, 12), 0, h / 2, 0));
  const arm = cyl(0.03, 0.03, 0.8, metal, 8); arm.rotation.z = Math.PI / 2; g.add(at(arm, 0.38, h - 0.05, 0));
  g.add(at(box(0.42, 0.12, 0.24, metal), 0.75, h - 0.1, 0));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), plain(0xffffff, { emissive: color, emissiveIntensity: on ? 5 : 0 }));
  glow.rotation.x = Math.PI / 2; g.add(at(glow, 0.75, h - 0.165, 0));
  if (on) {
    const sl = new THREE.SpotLight(color, intensity * 4, toWorld(14), 0.9, 0.6, 1.3);
    sl.position.set(0.75, h - 0.2, 0); const tgt = new THREE.Object3D(); tgt.position.set(0.75, 0, 0); g.add(tgt); sl.target = tgt; g.add(sl);
  }
  return attach(parent, g, { x, z, rotY });
}
// road along z, centred on x. Includes kerbs and sidewalks.
export function road(parent, { x = 0, z = 0, rotY = 0, length = 60, width = 6, sidewalk = 2, line = true } = {}) {
  const g = new THREE.Group();
  g.add(at(box(width, 0.04, length, surface('asphalt', 0x3a3b3e), { shadow: false }), 0, 0.02, 0));
  if (line) for (let lz = -length / 2 + 1; lz < length / 2; lz += 3) g.add(at(box(0.12, 0.005, 1.5, plain(0xe8e2c8, { rough: 0.6 }), { shadow: false }), 0, 0.043, lz));
  for (const s of [1, -1]) {
    g.add(at(box(0.18, 0.15, length, surface('concrete', 0xa8a49a)), s * (width / 2 + 0.09), 0.075, 0));
    g.add(at(box(sidewalk, 0.14, length, surface('tiles', 0xb8b2a6)), s * (width / 2 + 0.18 + sidewalk / 2), 0.07, 0));
  }
  return attach(parent, g, { x, z, rotY });
}
// A whole street: road + houses on both sides + lamps. Houses face the road.
export function street(parent, { x = 0, z = 0, length = 60, width = 6, seed = 4, lit = 0, houseEvery = 11, lamps = true } = {}) {
  const r = rng(seed * 29);
  const g = new THREE.Group(); attach(parent, g, { x, z });
  road(g, { length, width });
  const palette = [[0xe9dcc4, 0x8a3b2a], [0xd8e0e6, 0x3a4a5a], [0xf0e2b8, 0x6a4a30], [0xc8d6c0, 0x4a3a32], [0xe6c8b8, 0x5a5a5a]];
  for (const side of [1, -1]) {
    for (let hz = -length / 2 + houseEvery / 2; hz < length / 2; hz += houseEvery) {
      const [wc, rc] = palette[Math.floor(r() * palette.length)];
      const wDim = 7 + r() * 2.5, dDim = 6 + r() * 2;
      house(g, { x: side * (width / 2 + 2.4 + 2 + dDim / 2), z: hz + (r() - 0.5) * 2, rotY: side > 0 ? -Math.PI / 2 : Math.PI / 2,
        w: wDim, d: dDim, floors: r() < 0.4 ? 2 : 1, wall: r() < 0.3 ? 'bricks' : 'plaster', wallColor: wc, roofColor: rc,
        roof: r() < 0.2 ? 'flat' : 'gable', lit, seed: Math.floor(r() * 1000) });
      if (lamps) streetLamp(g, { x: side * (width / 2 + 0.6), z: hz + houseEvery / 2, rotY: side > 0 ? Math.PI : 0, on: lit > 0 });
    }
  }
  return g;
}

// Simple outdoor lawn (flat, so houses sit level). For hills use nature.terrain and keep the house on the flat path area.
export function lawn(parent, { size = 120, color = 0x5a7a34 } = {}) {
  const g = new THREE.Group();
  const tex = paint(`lawn-${color}`, 512, (ctx, s, r) => {
    ctx.fillStyle = css(color); ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) { const cx = r() * s, cy = r() * s; const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30 + r() * 90); gr.addColorStop(0, css(color, (r() - 0.5) * 0.12, 0.05)); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.4; ctx.fillStyle = gr; ctx.fillRect(0, 0, s, s); }
    ctx.globalAlpha = 1; speckle(ctx, s, r, 12000, css(color, -0.15), 0.35, 1.5); speckle(ctx, s, r, 8000, css(color, 0.12), 0.3, 1.5);
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
  const geo = new THREE.PlaneGeometry(size, size); geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size / 3, uv.getY(i) * size / 3);
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; g.add(mesh);
  return attach(parent, g, {});
}
