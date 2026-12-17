// Street: a realistic-looking (non-blocky) city street built from code, to go with blocky Ohm.
//   cityStreet(scene, opts) -> Thai-style shophouse street: road, sidewalks, shopfronts with signs,
//                              awnings, balconies, AC units, power poles with cables, trees, lamps, bench
//   roundSign(text, opts)   -> a round street sign with Thai text (optionally crossed out)
// Layout: the street runs along x. Near sidewalk z in [-7, 0] with shop facades at z = -7 (facing +z),
// road z in [0, 13], far sidewalk z in [13, 19] with facades at z = 19 (facing -z). Ground y = 0.
// Ohm is 5.7 tall, so one storey is ~11 units and a door ~7.5.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './stage.js';
import * as N from './nature.js';

const THAI_FONT = '"Loma", "Noto Sans Thai", sans-serif';
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const std = (o) => new THREE.MeshStandardMaterial(o);
function tex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function bx(w, h, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; m.receiveShadow = true; return m; }
function rbox(w, h, d, mat, r = 0.1) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), mat); m.castShadow = true; m.receiveShadow = true; return m; }
function cyl(rt, rb, h, mat, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = true; m.receiveShadow = true; return m; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }

// ---------- textures ----------
function asphalt(seed = 3) {
  return tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#4a4b4f'; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 60000; i++) { const v = 50 + r() * 50; g.fillStyle = `rgba(${v},${v},${v + 3},${0.25 + r() * 0.35})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 20; i++) {   // patches and cracks
      g.fillStyle = `rgba(30,30,34,${0.08 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 120, 20 + r() * 60, r() * 3, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(25,25,28,0.5)'; g.lineWidth = 1.5; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y);
      for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke();
    }
  }, { repeat: [10, 1.4] });
}
function paving(seed = 5) {
  return tex(512, 512, (g, w, h) => {
    const r = rng(seed), n = 8, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = 168 + r() * 26; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(i * s + r() * s, j * s + r() * s, 3, 3); }
    }
    g.strokeStyle = 'rgba(70,62,52,0.6)'; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  }, { repeat: [40, 2] });
}
function plaster(base, seed) {
  return tex(256, 256, (g, w, h) => {
    g.fillStyle = hex(base); g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)'; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 8, 0, 6.3); g.fill(); }
    // rain streaks under windows, a city touch
    for (let i = 0; i < 6; i++) { const x = r() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0.07)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + r() * 8, h); }
  }, { repeat: [2, 3] });
}
function signTex(text, { bg = 0x1f4e5f, fg = 0xfff4dc, w = 1024, h = 256 } = {}) {
  return tex(w, h, (g) => {
    g.fillStyle = hex(bg); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = hex(fg); g.font = `bold ${Math.round(h * 0.5)}px ${THAI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h * 0.54);
  });
}
function shopWindowTex(seed, warm = true) {
  return tex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, warm ? '#6b5a48' : '#3d4a56'); gr.addColorStop(1, warm ? '#2b2219' : '#1b2128');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let s = 0; s < 3; s++) {   // shelves with goods
      const y = 120 + s * 130; g.fillStyle = 'rgba(30,20,12,0.9)'; g.fillRect(20, y, w - 40, 10);
      for (let x = 30; x < w - 40; x += 18 + r() * 22) { g.fillStyle = `hsl(${r() * 360},${40 + r() * 30}%,${40 + r() * 25}%)`; const bh = 30 + r() * 50; g.fillRect(x, y - bh, 12 + r() * 14, bh); }
    }
    const lg = g.createLinearGradient(0, 0, w, h); lg.addColorStop(0, 'rgba(255,255,255,0.18)'); lg.addColorStop(0.4, 'rgba(255,255,255,0.02)'); lg.addColorStop(0.55, 'rgba(255,255,255,0.12)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg; g.fillRect(0, 0, w, h);   // reflection streaks
  });
}
function awningTex(c1, c2) {
  return tex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = hex(i % 2 ? c1 : c2); g.fillRect((i * w) / 8, 0, w / 8, h); } }, { repeat: [1, 1] });
}

// ---------- round sign with Thai text, optionally crossed out ----------
export function roundSign(text, { crossed = true, size = 2.2, pole = 7.5 } = {}) {
  const g = new THREE.Group();
  const face = tex(512, 512, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 4, 0, 6.3); c.fill();
    c.strokeStyle = '#d62828'; c.lineWidth = 52; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 30, 0, 6.3); c.stroke();
    c.fillStyle = '#1a1a1a'; c.font = `bold 128px ${THAI_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 6);
    if (crossed) { c.strokeStyle = '#d62828'; c.lineWidth = 46; c.beginPath(); c.moveTo(w * 0.2, h * 0.2); c.lineTo(w * 0.8, h * 0.8); c.stroke(); }
  });
  const metal = std({ color: 0x9aa0a6, metalness: 0.8, roughness: 0.35 });
  g.add(at(cyl(0.1, 0.1, pole, metal, 10), 0, pole / 2, 0));
  const cy = pole - size / 2 + 0.2;
  const disc = cyl(size / 2, size / 2, 0.08, std({ color: 0x9a9ea2, metalness: 0.7, roughness: 0.4 }), 48);
  disc.rotation.x = Math.PI / 2; disc.position.set(0, cy, 0.1); g.add(disc);
  const front = new THREE.Mesh(new THREE.CircleGeometry(size / 2 - 0.01, 48), std({ map: face, color: 0xbdbdbd, roughness: 0.7 }));
  front.position.set(0, cy, 0.145); g.add(front);
  return g;
}

// ---------- one shophouse unit (facing +z, origin at its front-bottom centre) ----------
const WALLS = [0xe9d8b8, 0xd9c7a2, 0xc9d6cf, 0xe6c3a8, 0xd8d2c6, 0xb9c8d8, 0xe8e0cc];
const SHOPS = [['ร้านกาแฟ', 0x3b2a20, 0xf5e1c0], ['ร้านขนม', 0xb5455b, 0xfff1e6], ['ร้านดอกไม้', 0x2f6b4f, 0xf3f7e8], ['ร้านหนังสือ', 0x1f3b5f, 0xfff4dc],
  ['ซักรีด', 0x2b7a9e, 0xffffff], ['ร้านข้าว', 0xc0582b, 0xfff3d6], ['ร้านต้นไม้', 0x4f7a2e, 0xf8f4e0], ['ร้านนาฬิกา', 0x50406a, 0xf2ecff]];
function shophouse(r, idx, { w = 14, floors = 3, floorH = 11 } = {}) {
  const g = new THREE.Group();
  const H = floors * floorH + 2, wallC = WALLS[Math.floor(r() * WALLS.length)];
  const wall = std({ map: plaster(wallC, idx * 7 + 1), roughness: 0.92 });
  const trim = std({ color: new THREE.Color(wallC).offsetHSL(0, 0, -0.18), roughness: 0.8 });
  const dark = std({ color: 0x2a2c30, roughness: 0.6, metalness: 0.3 });
  g.add(at(bx(w, H, 1, wall), 0, H / 2, -0.5));
  g.add(at(bx(0.5, H, 1.3, trim), -w / 2 + 0.25, H / 2, -0.35));                  // party wall pilasters
  g.add(at(bx(w + 0.6, 1, 1.8, trim), 0, H + 0.5, -0.3));                        // parapet cornice
  // ground floor shopfront
  const shop = SHOPS[idx % SHOPS.length];
  const gf = floorH - 1.2;
  if (r() < 0.12) {   // closed roll-up shutter
    const sh = tex(128, 256, (c, ww, hh) => { for (let y = 0; y < hh; y += 8) { c.fillStyle = y % 16 ? '#8d9196' : '#a7abb0'; c.fillRect(0, y, ww, 8); } });
    g.add(at(bx(w - 1.4, gf, 0.2, std({ map: sh, metalness: 0.6, roughness: 0.45 })), 0, gf / 2, 0.05));
  } else {
    g.add(at(bx(w - 1.4, gf, 0.1, std({ map: shopWindowTex(idx * 3 + 2, r() < 0.7), roughness: 0.15, metalness: 0.2, emissive: 0x221608, emissiveIntensity: 0.15 })), 0, gf / 2, 0.02));
    for (const xx of [-(w - 1.4) / 2, -1.6, 1.6, (w - 1.4) / 2]) g.add(at(bx(0.22, gf, 0.3, dark), xx, gf / 2, 0.1));   // mullions
    g.add(at(bx(3, 7.4, 0.14, std({ color: 0x1d2a30, roughness: 0.2, metalness: 0.4, transparent: true, opacity: 0.85 })), 0, 3.7, 0.1)); // glass door
  }
  // sign board + striped awning
  g.add(at(bx(w - 2, 2.2, 0.35, std({ color: shop[1], roughness: 0.6 })), 0, gf + 1.3, 0.35));
  g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(w - 2.1, 2.1), std({ map: signTex(shop[0], { bg: shop[1], fg: shop[2] }), roughness: 0.6 })), 0, gf + 1.3, 0.53));
  if (r() < 0.75) {
    const aw = std({ map: awningTex(shop[1], 0xf4efe4), roughness: 0.9, side: THREE.DoubleSide });
    const awn = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.5, 4.2), aw); awn.castShadow = true; awn.receiveShadow = true;
    awn.position.set(0, gf - 0.4, 2.0); awn.rotation.x = -1.05; g.add(awn);
    g.add(at(bx(w - 1.5, 0.5, 0.06, aw), 0, gf - 2.25, 3.9));
  }
  // upper floors: windows, balconies, AC units, plants
  for (let f = 1; f < floors; f++) {
    const y0 = f * floorH + 1;
    g.add(at(bx(w, 0.5, 1.4, trim), 0, y0 - 0.3, 0.2));                          // floor band
    const wins = 2;
    for (let k = 0; k < wins; k++) {
      const wx = (k - (wins - 1) / 2) * (w / wins), ww = w / wins - 2.4, wh = 6.2;
      const lit = r() < 0.3;
      g.add(at(bx(ww + 0.5, wh + 0.5, 0.3, trim), wx, y0 + 4, 0.05));
      g.add(at(bx(ww, wh, 0.1, std({ color: lit ? 0x8a7a5a : 0x3a4654, roughness: 0.08, metalness: 0.6, emissive: lit ? 0xffd9a0 : 0x000000, emissiveIntensity: lit ? 0.35 : 0 })), wx, y0 + 4, 0.12));
      g.add(at(bx(0.15, wh, 0.2, trim), wx, y0 + 4, 0.18)); g.add(at(bx(ww, 0.15, 0.2, trim), wx, y0 + 5.2, 0.18));
      if (r() < 0.55) {   // balcony rail
        g.add(at(bx(ww + 1.2, 0.25, 1.8, trim), wx, y0 + 0.9, 1.0));
        for (let b = 0; b <= 10; b++) g.add(at(cyl(0.05, 0.05, 2.2, dark, 6), wx - (ww + 1) / 2 + (b * (ww + 1)) / 10, y0 + 2.1, 1.8));
        g.add(at(bx(ww + 1.2, 0.15, 0.15, dark), wx, y0 + 3.2, 1.8));
        if (r() < 0.6) g.add(at(N_plantPot(r), wx + (r() - 0.5) * ww * 0.6, y0 + 1.0, 1.2));
      }
      if (r() < 0.5) {   // AC unit
        const ac = new THREE.Group();
        ac.add(rbox(2.2, 1.6, 0.9, std({ color: 0xe8e8e4, roughness: 0.5 }), 0.08));
        ac.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), std({ color: 0x3a3a3a, roughness: 0.7 })), -0.3, 0, 0.46));
        g.add(at(ac, wx + ww / 2 + 0.4, y0 + 1.8, 0.7));
      }
    }
  }
  return g;
}
function N_plantPot(r) {
  const g = new THREE.Group();
  g.add(at(cyl(0.45, 0.35, 0.8, std({ color: 0xb8653a, roughness: 0.9 }), 12), 0, 0.4, 0));
  const leaf = std({ color: new THREE.Color(0x3f7a3a).offsetHSL(0, 0, (r() - 0.5) * 0.1), roughness: 0.7 });
  for (let i = 0; i < 4; i++) g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + r() * 0.2, 1), leaf), (r() - 0.5) * 0.6, 1.1 + r() * 0.5, (r() - 0.5) * 0.6));
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- street furniture ----------
function streetLamp(scene, x, z, facing = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const m = std({ color: 0x3a3f44, metalness: 0.6, roughness: 0.45 });
  g.add(at(cyl(0.18, 0.25, 16, m, 10), 0, 8, 0));
  g.add(at(cyl(0.1, 0.1, 4, m, 8), 0, 15.6, facing * 1.8, Math.PI / 2 * facing * 0.92, 0, 0));
  g.add(at(rbox(0.9, 0.35, 1.8, m, 0.1), 0, 15.9, facing * 3.6));
  g.add(at(bx(0.7, 0.06, 1.5, std({ color: 0xfff2d0, emissive: 0xffe6b0, emissiveIntensity: 0.4 })), 0, 15.7, facing * 3.6));
  scene.add(g); return g;
}
function powerPole(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const conc = std({ color: 0x9a9890, roughness: 0.9 });
  g.add(at(cyl(0.35, 0.5, 30, conc, 10), 0, 15, 0));
  for (const y of [26, 28.5]) g.add(at(bx(0.4, 0.4, 5, conc), 0, y, 0));
  g.add(at(cyl(0.7, 0.7, 1.6, std({ color: 0x5a5e62, metalness: 0.5, roughness: 0.5 }), 12), 0.7, 23, 0));   // transformer can
  scene.add(g); return g;
}
// sagging cables between consecutive pole tops
function cables(scene, poles, z, heights = [26, 26.4, 28.5, 28.9]) {
  const mat = new THREE.LineBasicMaterial({ color: 0x1a1a1a });
  for (let i = 0; i < poles.length - 1; i++) for (const [k, h] of heights.entries()) {
    const off = (k % 2 ? 1 : -1) * (1 + k * 0.4);
    const a = new THREE.Vector3(poles[i], h, z + off), b = new THREE.Vector3(poles[i + 1], h, z + off);
    const mid = a.clone().lerp(b, 0.5); mid.y -= 1.6 + k * 0.2;
    const pts = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(24);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.04, 4), std({ color: 0x1b1b1b, roughness: 0.6 }));
    scene.add(tube);
  }
  return mat;
}
function bench(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const wood = std({ color: 0x8a5a34, roughness: 0.6 }), m = std({ color: 0x2c2f33, metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 3; i++) g.add(at(rbox(6, 0.18, 0.5, wood, 0.05), 0, 1.6, -0.55 + i * 0.55));
  for (let i = 0; i < 2; i++) g.add(at(rbox(6, 0.5, 0.15, wood, 0.05), 0, 2.4 + i * 0.6, -0.9, -0.15));
  for (const s of [-1, 1]) { g.add(at(bx(0.15, 1.6, 1.6, m), s * 2.6, 0.8, -0.1)); g.add(at(bx(0.15, 1.4, 0.15, m), s * 2.6, 2.6, -0.95)); }
  scene.add(g); return g;
}

// ---------- the whole street ----------
// time: 'morning' (default) | 'noon' | 'evening'
export function cityStreet(scene, { lights = null, stage = null, time = 'morning', x0 = -70, x1 = 70, seed = 7, signAt = [6, -1.2], treeClear = null } = {}) {
  const r = rng(seed), group = new THREE.Group(); scene.add(group);
  // ground: road + sidewalks + curbs
  const road = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 60, 13), std({ map: asphalt(), roughness: 0.9 }));
  road.rotation.x = -Math.PI / 2; road.position.set((x0 + x1) / 2, 0, 6.5); road.receiveShadow = true; group.add(road);
  const pave = paving();
  for (const [zc, d] of [[-3.5, 7], [16, 6]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 60, 0.45, d), [0, 0, 1, 0, 0, 0].map((k) => (k ? std({ map: pave, roughness: 0.85 }) : std({ color: 0xa8a49a, roughness: 0.9 }))));
    s.position.set((x0 + x1) / 2, 0.225, zc); s.receiveShadow = true; group.add(s);
    const curb = bx(x1 - x0 + 60, 0.5, 0.35, std({ color: 0xc8c4ba, roughness: 0.8 })); curb.position.set((x0 + x1) / 2, 0.25, zc < 0 ? 0 : 13); group.add(curb);
  }
  // lane markings + zebra crossing
  const paint = std({ color: 0xf2efe6, roughness: 0.7 }), yellow = std({ color: 0xe8b830, roughness: 0.7 });
  for (let x = x0; x < x1; x += 8) group.add(at(bx(4, 0.02, 0.25, paint), x, 0.01, 6.5));
  group.add(at(bx(x1 - x0 + 60, 0.02, 0.18, yellow), (x0 + x1) / 2, 0.01, 0.6));
  for (let i = 0; i < 7; i++) group.add(at(bx(1.6, 0.02, 11, paint), -22 + i * 2.6, 0.012, 6.5));
  const SW = 0.45; // sidewalk top height
  // facades both sides
  for (const side of [-1, 1]) {
    let x = x0; let idx = side > 0 ? 0 : 4;
    while (x < x1) {
      const w = 13 + Math.floor(r() * 3) * 1.5, floors = 3 + (r() < 0.35 ? 1 : 0);
      const h = shophouse(r, idx++, { w, floors });
      h.position.set(x + w / 2, SW, side < 0 ? -7 : 19); if (side > 0) h.rotation.y = Math.PI;
      group.add(h); x += w;
    }
  }
  // poles + cables on the near side, lamps on the far side, trees on both
  const poleX = []; for (let x = x0 + 6; x < x1; x += 26) { powerPole(scene, x, -0.9); poleX.push(x); }
  cables(scene, poleX, -0.9);
  for (let x = x0 + 18; x < x1; x += 26) streetLamp(scene, x, 13.6, -1);
  const treeSpots = [];
  for (let x = x0 + 14; x < x1; x += 18 + r() * 6) { if (!treeClear || x < treeClear[0] || x > treeClear[1]) treeSpots.push([x, -1.6]); treeSpots.push([x + 9, 14.4]); }
  for (const [tx, tz] of treeSpots) group.add(at(bx(2.4, 0.1, 2.4, std({ color: 0x3a3630, metalness: 0.4, roughness: 0.6 })), tx, SW + 0.02, tz));
  N.forest(scene, { positions: treeSpots, heightAt: () => SW, seed: 4, kind: 'broadleaf', leaf: 0x4a7a2e, leafVary: 0x8aa840, variants: 4, scale: [1.6, 2.1] });
  bench(scene, -8, -4.8);
  // the special sign: "เดี๋ยว" crossed out
  const sign = roundSign('เดี๋ยว', { crossed: true, size: 2.6, pole: 8.5 });
  sign.position.set(signAt[0], SW, signAt[1]); group.add(sign);
  // a few parked bicycles / planters for life
  for (let i = 0; i < 6; i++) { const p = N_plantPot(r); p.scale.setScalar(1.6); p.position.set(x0 + 20 + i * 21 + r() * 4, SW, -6.1); group.add(p); }

  // sky + light
  const T = {
    morning: { top: 0x5a8fd6, horizon: 0xffe0b8, sun: [-0.45, 0.72, 0.55], key: 0xffe6c0, keyI: 3.8, hemi: [0xd8e8ff, 0x9a8a70, 1.3], fog: 0xd8dde6, exp: 1.05 },
    noon:    { top: 0x4a86d8, horizon: 0xcfe6ff, sun: [-0.3, 0.8, 0.3], key: 0xfff6e8, keyI: 3.8, hemi: [0xdfeeff, 0x8a7a60, 1.1], fog: 0xd8e4f0, exp: 1.0 },
    evening: { top: 0x3a4f8a, horizon: 0xffb070, sun: [0.6, 0.12, 0.4], key: 0xffa860, keyI: 3.2, hemi: [0xffc8a0, 0x3a2a30, 0.7], fog: 0xd9a080, exp: 1.1 },
  }[time];
  N.sky(scene, { top: T.top, horizon: T.horizon, ground: 0x6a6460, sunDir: T.sun, glow: 0.7 });
  scene.fog = new THREE.FogExp2(T.fog, 0.006);
  if (lights) {
    const d = new THREE.Vector3(...T.sun).normalize();
    lights.key.color.set(T.key); lights.key.intensity = T.keyI;
    lights.key.position.set(d.x * 60, d.y * 60 + 10, d.z * 60); lights.key.target.position.set(0, 0, 3); scene.add(lights.key.target);
    Object.assign(lights.key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 });
    lights.key.shadow.camera.updateProjectionMatrix(); lights.key.shadow.mapSize.set(2048, 2048); lights.key.shadow.bias = -0.0006;
    lights.hemi.color.set(T.hemi[0]); lights.hemi.groundColor.set(T.hemi[1]); lights.hemi.intensity = T.hemi[2];
    lights.rim.color.set(0xbcd4ff); lights.rim.intensity = 1.0; lights.rim.position.set(8, 10, 20);
    lights.fill.color.set(0x8a98a8); lights.fill.intensity = 0.7;
  }
  if (stage) { stage.renderer.toneMappingExposure = T.exp; stage.grade.uniforms.tint.value.set(1.02, 1.0, 0.98); }
  return { group, sign, sidewalkY: SW, walkZ: -3.2, tick: (t) => N.tick(t) };
}
