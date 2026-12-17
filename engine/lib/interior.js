// Interior: realistic-looking (non-blocky) indoor sets built from code, to go with blocky Ohm.
// Same idea as lib/nature.js: the world looks real, only Ohm is blocky.
//   livingRoom(scene, opts)  -> a warm living room with a window, sofa, desk, shelf, rug, lamps
//   prop(name)               -> small props that can float: notebook, plate, shirt, phone, glass, book, mug, pillow
//   floatProp(obj, t, opts)  -> gentle hovering bob + spin for a floating prop
//   sparkles(scene)          -> a burst of glitter used when a floating prop disappears
// Techniques from the skills threejs-materials / threejs-textures / threejs-lighting.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './stage.js';

// ---------- procedural canvas textures ----------
function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const hex = (c) => '#' + new THREE.Color(c).getHexString();
function shade(c, k) { const col = new THREE.Color(c); col.offsetHSL(0, 0, k); return hex(col); }

// wooden floor planks with grain
export function woodTexture({ base = 0x9a6a42, seed = 4, planks = 8, repeat = [3, 3] } = {}) {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(seed), ph = h / planks;
    for (let i = 0; i < planks; i++) {
      let x = -r() * w;
      while (x < w) {
        const len = w * (0.35 + r() * 0.5), tone = (r() - 0.5) * 0.12;
        g.fillStyle = shade(base, tone); g.fillRect(x, i * ph, len, ph);
        // grain lines
        g.globalAlpha = 0.13;
        for (let k = 0; k < 14; k++) {
          g.strokeStyle = shade(base, -0.12 - r() * 0.08); g.lineWidth = 1 + r() * 2;
          g.beginPath(); const y0 = i * ph + r() * ph;
          g.moveTo(x, y0);
          for (let s = 0; s <= 8; s++) g.lineTo(x + (len * s) / 8, y0 + Math.sin(s * 0.9 + r() * 2) * 3);
          g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(30,18,10,0.55)'; g.fillRect(x, i * ph, 3, ph);   // butt joint
        x += len;
      }
      g.fillStyle = 'rgba(25,15,8,0.6)'; g.fillRect(0, i * ph, w, 3);          // plank seam
    }
  }, { repeat });
}

// soft plaster wall
function plasterTexture(base, seed = 2, repeat = [2, 1]) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = hex(base); g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.018)';
      const s = 2 + r() * 14; g.beginPath(); g.arc(r() * w, r() * h, s, 0, 6.3); g.fill();
    }
  }, { repeat });
}

// woven fabric (sofa, cushions)
function fabricTexture(base, seed = 3, repeat = [4, 4]) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = hex(base); g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; g.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.04})`; g.fillRect(x, 0, 1, h); }
  }, { repeat });
}

// patterned rug with a border
function rugTexture({ field = 0xa8705a, border = 0x34405a, accent = 0xe8d8b8, seed = 6 } = {}) {
  return canvasTex(1024, 768, (g, w, h) => {
    g.fillStyle = hex(border); g.fillRect(0, 0, w, h);
    g.fillStyle = hex(accent); g.fillRect(40, 40, w - 80, h - 80);
    g.fillStyle = hex(field); g.fillRect(60, 60, w - 120, h - 120);
    g.strokeStyle = hex(accent); g.lineWidth = 6;
    for (let i = 0; i < 5; i++) {   // diamond medallions
      const cx = w / 2, cy = h / 2, s = 70 + i * 55;
      g.beginPath(); g.moveTo(cx, cy - s * 0.75); g.lineTo(cx + s, cy); g.lineTo(cx, cy + s * 0.75); g.lineTo(cx - s, cy); g.closePath(); g.stroke();
    }
    g.fillStyle = hex(border);
    for (let x = 120; x < w - 100; x += 90) for (const y of [100, h - 100]) { g.beginPath(); g.arc(x, y, 12, 0, 6.3); g.fill(); }
    const r = rng(seed); // wool fuzz
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}

// a simple painting for wall frames
function paintingTexture({ seed = 8, palette = [0x2b4a6b, 0xe0a458, 0xc8553d, 0xf2e8cf, 0x588b8b] } = {}) {
  return canvasTex(512, 640, (g, w, h) => {
    const r = rng(seed);
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, hex(palette[0])); sky.addColorStop(0.6, hex(palette[1])); sky.addColorStop(1, hex(palette[2]));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = hex(palette[3]); g.beginPath(); g.arc(w * 0.65, h * 0.4, w * 0.13, 0, 6.3); g.fill();
    for (let k = 0; k < 3; k++) {   // layered hills
      g.fillStyle = shade(palette[4], -0.12 * k); g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.62 + k * 0.1) + Math.sin(x * 0.012 + k * 2 + r()) * 30);
      g.lineTo(w, h); g.fill();
    }
  });
}

// ---------- material + mesh helpers ----------
const std = (o) => new THREE.MeshStandardMaterial(o);
function rbox(w, h, d, mat, r = 0.1, seg = 3) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function bx(w, h, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; m.receiveShadow = true; return m; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
function cyl(rt, rb, h, mat, seg = 24) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = true; m.receiveShadow = true; return m; }

// soft "pillow" shape: a rounded box puffed in the middle
function pillowGeo(w, h, d, puff = 0.35) {
  const g = new RoundedBoxGeometry(w, h, d, 6, Math.min(w, h, d) * 0.45);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2);
    const k = 1 + puff * (1 - x * x) * (1 - y * y);
    p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals(); return g;
}

// ---------- furniture ----------
// Sofa facing +z. Seat top height ~0.85 so Ohm (POSES.sitSofa) sits with feet on the floor.
// seats: list of world positions to put ohm.root on (with POSES.sitSofa).
export function sofa(scene, { x = 0, z = 0, width = 8.4, color = 0x8f9c82, pillow = [0xc0683f, 0xe3c58f], legs = 0x3a2616 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const fab = std({ color: 0xffffff, map: fabricTexture(color, 3, [3, 3]), roughness: 0.95 });
  const fabDark = std({ color: 0xffffff, map: fabricTexture(new THREE.Color(color).offsetHSL(0, 0, -0.05).getHex(), 4, [3, 3]), roughness: 0.95 });
  const wood = std({ color: legs, roughness: 0.5 });
  const D = 3.4, armW = 0.75, inner = width - armW * 2;
  g.add(at(rbox(width, 0.5, D, fabDark, 0.12), 0, 0.5, 0));                                    // base
  const nSeat = 3, sw = inner / nSeat;
  for (let i = 0; i < nSeat; i++) g.add(at(rbox(sw - 0.04, 0.42, D - 0.9, fab, 0.16), -inner / 2 + sw * (i + 0.5), 0.94, 0.42)); // seat cushions
  g.add(at(rbox(width, 2.1, 0.55, fabDark, 0.2), 0, 1.6, -D / 2 + 0.28));                       // backrest frame
  for (let i = 0; i < nSeat; i++) {                                                             // back cushions (puffy)
    const m = new THREE.Mesh(pillowGeo(sw - 0.08, 1.45, 0.45, 0.5), fab); m.castShadow = m.receiveShadow = true;
    g.add(at(m, -inner / 2 + sw * (i + 0.5), 1.78, -D / 2 + 0.78, -0.12));
  }
  for (const s of [-1, 1]) g.add(at(rbox(armW, 1.55, D, fab, 0.28), s * (width / 2 - armW / 2), 1.0, 0)); // arms
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(cyl(0.09, 0.06, 0.28, wood, 10), sx * (width / 2 - 0.35), 0.14, sz * (D / 2 - 0.35)));
  // throw pillows at both ends
  pillow.forEach((pc, i) => {
    const pm = std({ color: 0xffffff, map: fabricTexture(pc, 7 + i, [2, 2]), roughness: 0.9 });
    const m = new THREE.Mesh(pillowGeo(1.25, 1.25, 0.32, 0.8), pm); m.castShadow = m.receiveShadow = true;
    const s = i === 0 ? -1 : 1;
    g.add(at(m, s * (inner / 2 - 0.6), 1.65, -0.55, -0.35, s * 0.25, s * 0.18));
  });
  scene.add(g);
  const seats = [-1, 0, 1].map((k) => [x + k * sw * 0.9, 0, z + 0.25]);
  return { group: g, seats, seatHeight: 1.15, depth: D };
}

export function coffeeTable(scene, { x = 0, z = 0, w = 4.6, d = 2.4, wood = 0x7a4e2d } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const top = std({ color: 0xffffff, map: woodTexture({ base: wood, planks: 3, repeat: [1, 1], seed: 9 }), roughness: 0.45 });
  const dark = std({ color: new THREE.Color(wood).offsetHSL(0, 0, -0.1), roughness: 0.55 });
  g.add(at(rbox(w, 0.16, d, top, 0.05), 0, 1.0, 0));
  g.add(at(rbox(w - 0.4, 0.08, d - 0.4, dark, 0.03), 0, 0.35, 0));                              // lower shelf
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(rbox(0.14, 0.95, 0.14, dark, 0.04), sx * (w / 2 - 0.25), 0.48, sz * (d / 2 - 0.25)));
  scene.add(g); return { group: g, topY: 1.08 };
}

export function desk(scene, { x = 0, z = 0, rotY = 0, wood = 0xb08458 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const top = std({ color: 0xffffff, map: woodTexture({ base: wood, planks: 2, repeat: [1, 1], seed: 12 }), roughness: 0.5 });
  const white = std({ color: 0xe9e4da, roughness: 0.6 });
  g.add(at(rbox(4.8, 0.16, 2.2, top, 0.04), 0, 2.55, 0));
  g.add(at(rbox(1.5, 2.45, 2.0, white, 0.05), 1.55, 1.24, 0));                                   // drawers
  for (let i = 0; i < 3; i++) g.add(at(rbox(0.5, 0.06, 0.06, std({ color: 0x8a8a8a, metalness: 0.8, roughness: 0.3 }), 0.02), 1.55, 0.5 + i * 0.75, 1.03));
  for (const sz of [-1, 1]) g.add(at(rbox(0.12, 2.45, 0.12, white, 0.04), -2.25, 1.24, sz * 0.9));
  // chair
  // low round stool (seat top ~0.9) so Ohm can sit at the desk with POSES.sitSofa
  const chair = new THREE.Group(); chair.position.set(-0.6, 0, 1.7);
  const seatMat = std({ color: 0x3d4a5c, roughness: 0.8 }), chrome = std({ color: 0x222222, metalness: 0.6, roughness: 0.4 });
  chair.add(at(cyl(0.75, 0.75, 0.2, seatMat, 24), 0, 0.8, 0));
  chair.add(at(cyl(0.07, 0.07, 0.7, chrome, 10), 0, 0.4, 0));
  chair.add(at(cyl(0.6, 0.6, 0.06, chrome, 24), 0, 0.05, 0));
  g.add(chair);
  // desk lamp (warm, emissive shade + point light)
  const lamp = new THREE.Group(); lamp.position.set(1.7, 2.63, -0.5);
  const metal = std({ color: 0x2c2c2c, metalness: 0.6, roughness: 0.4 });
  lamp.add(at(cyl(0.32, 0.36, 0.08, metal), 0, 0.04, 0));
  lamp.add(at(cyl(0.04, 0.04, 1.3, metal, 8), 0, 0.65, 0, 0, 0, 0.25));
  const shadeMesh = cyl(0.12, 0.42, 0.45, std({ color: 0xe0c48a, emissive: 0xffc070, emissiveIntensity: 0.6, side: THREE.DoubleSide, roughness: 0.8 }), 20);
  shadeMesh.geometry = new THREE.CylinderGeometry(0.12, 0.42, 0.45, 20, 1, true);
  lamp.add(at(shadeMesh, -0.3, 1.3, 0.2, 0.35, 0, 0.2));
  const bulb = new THREE.PointLight(0xffc27a, 5, 9, 1.8); bulb.position.set(-0.3, 1.1, 0.3); lamp.add(bulb);
  g.add(lamp);
  scene.add(g);
  // world position of the desk top centre (for placing the homework notebook)
  const Y = new THREE.Vector3(0, 1, 0);
  const topWorld = new THREE.Vector3(-0.6, 2.63, 0.2).applyAxisAngle(Y, rotY).add(g.position);
  const seatWorld = new THREE.Vector3(-0.6, 0, 1.7).applyAxisAngle(Y, rotY).add(g.position);
  // seat: where to put ohm.root (sitSofa pose); seatRotY: Ohm facing the desk
  return { group: g, top: topWorld, seat: seatWorld, seatRotY: rotY + Math.PI, lamp: bulb };
}

export function bookshelf(scene, { x = 0, z = 0, rotY = 0, w = 4.2, h = 7.2, d = 1.2, wood = 0x5a3b24, seed = 5 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const m = std({ color: 0xffffff, map: woodTexture({ base: wood, planks: 2, repeat: [1, 1], seed: 21 }), roughness: 0.6 });
  g.add(at(bx(w, h, 0.1, m), 0, h / 2, -d / 2 + 0.05));
  for (const s of [-1, 1]) g.add(at(bx(0.14, h, d, m), s * (w / 2 - 0.07), h / 2, 0));
  const shelves = 5;
  for (let i = 0; i <= shelves; i++) g.add(at(bx(w, 0.12, d, m), 0, 0.06 + (i * (h - 0.12)) / shelves, 0));
  const r = rng(seed), colors = [0x8c2f39, 0x2f4858, 0xd8a25e, 0x3e6259, 0xe8e0cf, 0x5b3a6e, 0xb85c38, 0x1f2a44];
  const bookGeo = new THREE.BoxGeometry(1, 1, 1);
  const total = 140, inst = new THREE.InstancedMesh(bookGeo, std({ color: 0xffffff, roughness: 0.75 }), total);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let n = 0;
  for (let s = 0; s < shelves; s++) {
    let bxp = -w / 2 + 0.2; const y0 = 0.12 + (s * (h - 0.12)) / shelves;
    while (bxp < w / 2 - 0.4 && n < total) {
      if (r() < 0.08) { bxp += 0.4 + r() * 0.5; continue; }                     // gaps
      const bw = 0.12 + r() * 0.14, bh = 0.85 + r() * 0.35, bd = 0.7 + r() * 0.25;
      const lean = r() < 0.1 ? 0.18 : 0;
      q.setFromEuler(new THREE.Euler(0, 0, lean));
      m4.compose(new THREE.Vector3(bxp + bw / 2, y0 + bh / 2, 0.05), q, new THREE.Vector3(bw, bh, bd));
      inst.setMatrixAt(n, m4); inst.setColorAt(n, c.set(colors[Math.floor(r() * colors.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.1)); n++;
      bxp += bw + 0.015;
    }
  }
  inst.count = n; inst.castShadow = inst.receiveShadow = true; g.add(inst);
  // a small plant and a box on top shelf
  g.add(at(cyl(0.3, 0.24, 0.5, std({ color: 0xd9d2c3, roughness: 0.6 })), w / 2 - 0.6, h + 0.25, 0));
  scene.add(g); return { group: g };
}

export function plant(scene, { x = 0, z = 0, s = 1, pot = 0xc4703f, leaf = 0x3f7a3a, seed = 7 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  g.add(at(cyl(0.75, 0.55, 1.3, std({ color: pot, roughness: 0.85 })), 0, 0.65, 0));
  g.add(at(cyl(0.68, 0.68, 0.05, std({ color: 0x3a2a1c, roughness: 1 })), 0, 1.25, 0));
  const r = rng(seed), leafGeo = new THREE.SphereGeometry(1, 12, 8); leafGeo.scale(0.28, 0.05, 0.95); leafGeo.translate(0, 0, 0.95);
  const lm = std({ color: leaf, roughness: 0.55, side: THREE.DoubleSide });
  const leaves = new THREE.Group(); leaves.position.y = 1.25; g.add(leaves);
  for (let i = 0; i < 22; i++) {
    const stem = new THREE.Group(); const a = r() * Math.PI * 2, tilt = 0.3 + r() * 0.9;
    const l = new THREE.Mesh(leafGeo, lm); l.castShadow = true; l.material = lm;
    l.scale.setScalar(0.7 + r() * 0.6);
    stem.add(l); stem.position.y = 0.3 + r() * 2.2; stem.rotation.set(-tilt, a, 0);
    leaves.add(stem);
  }
  scene.add(g); return { group: g, leaves };
}

export function floorLamp(scene, { x = 0, z = 0, h = 6.2, color = 0xffc98a, intensity = 9 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const metal = std({ color: 0x2a2620, metalness: 0.7, roughness: 0.35 });
  g.add(at(cyl(0.55, 0.6, 0.1, metal), 0, 0.05, 0));
  g.add(at(cyl(0.05, 0.05, h, metal, 8), 0, h / 2, 0));
  const shadeMat = std({ color: 0xf0e2c4, emissive: color, emissiveIntensity: 0.9, side: THREE.DoubleSide, roughness: 0.9, transparent: true, opacity: 0.96 });
  const shadeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 1.1, 28, 1, true), shadeMat);
  g.add(at(shadeMesh, 0, h, 0));
  const pl = new THREE.PointLight(color, intensity, 16, 1.6); pl.position.y = h - 0.2; pl.castShadow = false; g.add(pl);
  scene.add(g); return { group: g, light: pl, shade: shadeMat };
}

export function frame(scene, { x = 0, y = 5, z = 0, rotY = 0, w = 2.2, h = 2.8, seed = 8, palette } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
  g.add(rbox(w + 0.3, h + 0.3, 0.12, std({ color: 0x2b2018, roughness: 0.5 }), 0.03));
  g.add(at(bx(w, h, 0.02, std({ map: paintingTexture({ seed, palette }), roughness: 0.8 })), 0, 0, 0.07));
  scene.add(g); return g;
}

// gently swaying curtain (cloth with folds)
function curtain(w, h, color, seed) {
  const geo = new THREE.PlaneGeometry(w, h, 28, 12), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7 + seed) * 0.12);
  geo.computeVertexNormals();
  const mat = std({ color: 0xffffff, map: fabricTexture(color, seed, [2, 4]), roughness: 0.9, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = curtainTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hang = clamp((${(h / 2).toFixed(2)} - position.y) / ${h.toFixed(2)}, 0.0, 1.0);
      transformed.z += sin(uTime * 1.1 + position.x * 3.0 + ${seed.toFixed(1)}) * 0.08 * hang;
      transformed.x += sin(uTime * 0.7 + ${seed.toFixed(1)}) * 0.04 * hang;`);
  };
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
const curtainTime = { value: 0 };

// ---------- the room ----------
// Floor y = 0. Back wall at z = -8 (window on the left side of it), side walls at x = ±11, front wall z = 14.
// time: 'evening' (default, warm low sun through the window) | 'day' | 'night'
export function livingRoom(scene, { time = 'evening', lights = null, stage = null, wall = 0xefe4d0, accentWall = 0x86a3a6, deskAt = { x: -9.2, z: 2.5, rotY: Math.PI / 2 } } = {}) {
  const W = 22, ZB = -8, ZF = 14, CH = 10;
  const group = new THREE.Group(); scene.add(group);
  const wallMat = std({ color: 0xffffff, map: plasterTexture(wall, 2, [3, 1.5]), roughness: 0.92 });
  const accentMat = std({ color: 0xffffff, map: plasterTexture(accentWall, 5, [3, 1.5]), roughness: 0.9 });
  const trim = std({ color: 0xf4efe6, roughness: 0.6 });

  // floor + ceiling
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, ZF - ZB), std({ color: 0xffffff, map: woodTexture({ repeat: [2.2, 2.2] }), roughness: 0.55, metalness: 0.0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (ZB + ZF) / 2); floor.receiveShadow = true; group.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, ZF - ZB), std({ color: 0xf2ece2, roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, CH, (ZB + ZF) / 2); group.add(ceil);

  // back wall with a window opening (x from WX0 to WX1, y from WY0 to WY1)
  const WX0 = -8.6, WX1 = -2.2, WY0 = 2.4, WY1 = 8.2, T = 0.4;
  const wallPiece = (w, h, x, y, mat = accentMat) => { const m = bx(w, h, T, mat); m.position.set(x, y, ZB - T / 2); group.add(m); return m; };
  wallPiece(WX0 + W / 2, CH, (-W / 2 + WX0) / 2, CH / 2);
  wallPiece(W / 2 - WX1, CH, (WX1 + W / 2) / 2, CH / 2);
  wallPiece(WX1 - WX0, WY0, (WX0 + WX1) / 2, WY0 / 2);
  wallPiece(WX1 - WX0, CH - WY1, (WX0 + WX1) / 2, (WY1 + CH) / 2);
  // side + front walls
  for (const s of [-1, 1]) { const m = bx(T, CH, ZF - ZB, wallMat); m.position.set(s * (W / 2 + T / 2), CH / 2, (ZB + ZF) / 2); group.add(m); }
  { const m = bx(W, CH, T, wallMat); m.position.set(0, CH / 2, ZF + T / 2); group.add(m); }
  // baseboards
  group.add(at(bx(W, 0.4, 0.08, trim), 0, 0.2, ZB + 0.04));
  for (const s of [-1, 1]) group.add(at(bx(0.08, 0.4, ZF - ZB, trim), s * (W / 2 - 0.04), 0.2, (ZB + ZF) / 2));
  // door on the right wall
  group.add(at(rbox(0.12, 7.4, 3.6, std({ color: 0xf1ebe0, roughness: 0.6 }), 0.03), W / 2 - 0.06, 3.7, 6));
  group.add(at(cyl(0.12, 0.12, 0.3, std({ color: 0xc9a75a, metalness: 0.9, roughness: 0.3 }), 12), W / 2 - 0.25, 3.6, 4.6, 0, 0, Math.PI / 2));

  // window: frame, mullions, sill, glass, curtains
  const wf = std({ color: 0xf6f2ea, roughness: 0.5 });
  const cx = (WX0 + WX1) / 2, cy = (WY0 + WY1) / 2, ww = WX1 - WX0, wh = WY1 - WY0;
  group.add(at(bx(ww + 0.4, 0.22, 0.6, wf), cx, WY0 - 0.05, ZB + 0.15));                  // sill
  group.add(at(bx(ww, 0.14, 0.18, wf), cx, WY1, ZB - 0.1));
  for (const s of [-1, 1]) group.add(at(bx(0.14, wh, 0.18, wf), cx + s * ww / 2, cy, ZB - 0.1));
  const mullV = bx(0.1, wh, 0.12, wf); mullV.position.set(cx, cy, ZB - 0.12); group.add(mullV);
  const mullH = bx(ww, 0.1, 0.12, wf); mullH.position.set(cx, WY0 + wh * 0.62, ZB - 0.12); group.add(mullH);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0, depthWrite: false }));
  glass.position.set(cx, cy, ZB - 0.15); group.add(glass);
  const rod = cyl(0.05, 0.05, ww + 3, std({ color: 0x3a3028, metalness: 0.6, roughness: 0.4 }), 8); rod.rotation.z = Math.PI / 2; rod.position.set(cx, WY1 + 0.7, ZB + 0.35); group.add(rod);
  for (const s of [-1, 1]) { const c = curtain(1.8, WY1 + 0.6, 0xe6d6b8, s > 0 ? 3 : 7); c.position.set(cx + s * (ww / 2 + 0.6), (WY1 + 0.6) / 2 + 0.1, ZB + 0.35); group.add(c); }

  // outside view: sky + distant city silhouette + one tree
  const SKY = {
    evening: { top: 0x3a4f8a, mid: 0xf2a36b, low: 0xffd29a, key: 0xffb070, keyI: 5.0, hemi: [0xffe2c2, 0x5a4232, 1.1], fill: [0x6a5a70, 0.6], exp: 1.2 },
    day:     { top: 0x6aa6e8, mid: 0xbfe0ff, low: 0xeaf4ff, key: 0xfff2dc, keyI: 3.6, hemi: [0xdfeaff, 0x5a4a38, 0.9], fill: [0x8899aa, 0.45], exp: 1.0 },
    night:   { top: 0x070b1c, mid: 0x1a2550, low: 0x2a3466, key: 0x8fa8ff, keyI: 0.8, hemi: [0x4a5a9a, 0x0a0a12, 0.25], fill: [0x1a1a2a, 0.25], exp: 1.1 },
  }[time] || null;
  const skyMat = new THREE.ShaderMaterial({
    fog: false, uniforms: { top: { value: new THREE.Color(SKY.top) }, mid: { value: new THREE.Color(SKY.mid) }, low: { value: new THREE.Color(SKY.low) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, mid, low; varying vec2 vUv;
      void main(){ vec3 c = vUv.y > 0.35 ? mix(mid, top, smoothstep(0.35, 1.0, vUv.y)) : mix(low, mid, smoothstep(0.0, 0.35, vUv.y)); gl_FragColor = vec4(c * 1.15, 1.0); }`,
  });
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(140, 70), skyMat); skyPlane.position.set(-6, 14, -60); group.add(skyPlane);
  const r = rng(31), city = new THREE.Group(); group.add(city);
  const silMat = std({ color: time === 'night' ? 0x0c1020 : 0x9a8090, roughness: 1, emissive: time === 'night' ? 0x000000 : 0x6a5060, emissiveIntensity: 0.6 });
  const winMat = std({ color: 0x000000, emissive: 0xffc878, emissiveIntensity: time === 'night' ? 2.2 : 0.6 });
  for (let i = 0; i < 26; i++) {
    const bw = 2 + r() * 4, bh = 4 + r() * 16, bxp = -40 + i * 3.2 + r() * 2, bz = -38 - r() * 12;
    city.add(at(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 2), silMat), bxp, bh / 2 - 2, bz));
    for (let k = 0; k < 6; k++) if (r() < 0.5) city.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), winMat), bxp + (r() - 0.5) * (bw - 0.8), 1 + r() * (bh - 4), bz + 1.01));
  }
  const treeMat = std({ color: time === 'night' ? 0x0d1a12 : 0x3c5a34, roughness: 0.9 });
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2 + r(), 1), treeMat); b.position.set(-16 + i * 2.2, 2 + r() * 1.5, -18 - r() * 2); group.add(b); }

  // ---- lighting: sun through the window (casts the window patch on the floor), warm practicals
  if (lights) {
    lights.key.color.set(SKY.key); lights.key.intensity = SKY.keyI;
    lights.key.position.set(-14, 11, -30); lights.key.target.position.set(-1, 0, 2); scene.add(lights.key.target);
    Object.assign(lights.key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
    lights.key.shadow.camera.updateProjectionMatrix(); lights.key.shadow.mapSize.set(2048, 2048);
    lights.hemi.color.set(SKY.hemi[0]); lights.hemi.groundColor.set(SKY.hemi[1]); lights.hemi.intensity = SKY.hemi[2];
    lights.rim.color.set(0xffe0b8); lights.rim.intensity = 1.4; lights.rim.position.set(4, 8, 12);   // soft front fill from the room
    lights.fill.color.set(SKY.fill[0]); lights.fill.intensity = SKY.fill[1];
  }
  if (stage) { stage.renderer.toneMappingExposure = SKY.exp; stage.grade.uniforms.tint.value.set(1.04, 1.0, 0.95); }
  scene.fog = new THREE.Fog(0x2a2018, 40, 140);
  scene.background = new THREE.Color(SKY.top);

  // window "god rays" across the room
  const rays = new THREE.Group(); group.add(rays);
  const rayMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { color: { value: new THREE.Color(SKY.key) }, opacity: { value: time === 'night' ? 0.03 : 0.12 }, uTime: curtainTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 color; uniform float opacity, uTime; varying vec2 vUv;
      void main(){ float e = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
        float f = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.3, vUv.y);
        gl_FragColor = vec4(color, e * f * opacity * (0.85 + 0.15 * sin(uTime * 0.6 + vUv.y * 4.0))); }`,
  });
  const dir = new THREE.Vector3(13, -11, 32).normalize();
  for (let i = 0; i < 5; i++) {
    const g = new THREE.PlaneGeometry(1.2 + (i % 2) * 0.8, 18); g.translate(0, 9, 0);
    const m = new THREE.Mesh(g, rayMat);
    m.position.set(WX0 + 0.8 + i * (ww - 1.6) / 4, WY0 + 1.5 + (i % 3) * 1.4, ZB);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.rotateY(0.6 + i * 0.4);
    rays.add(m);
  }

  // ---- furniture layout
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), std({ map: rugTexture(), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(1.5, 0.02, -1.5); rug.receiveShadow = true; group.add(rug);
  const sofaR = sofa(scene, { x: 1.5, z: -5.4 });
  const table = coffeeTable(scene, { x: 1.5, z: -0.6 });
  const deskR = desk(scene, deskAt);
  const shelf = bookshelf(scene, { x: 8.3, z: -7.3 });
  const plantR = plant(scene, { x: -1.2, z: -6.6, s: 1.1 });
  const lampR = floorLamp(scene, { x: 6.6, z: -6.2 });
  frame(scene, { x: 1.5, y: 6.4, z: ZB + 0.08, w: 2.6, h: 1.9, seed: 3 });
  frame(scene, { x: 4.4, y: 6.6, z: ZB + 0.08, w: 1.4, h: 1.9, seed: 9, palette: [0x1d3557, 0x457b9d, 0xa8dadc, 0xf1faee, 0x2a6f5f] });
  frame(scene, { x: -W / 2 + 0.08, y: 6.2, z: 2.5, rotY: Math.PI / 2, w: 3.2, h: 2.2, seed: 14 });
  // ceiling pendant
  const pend = new THREE.Group(); pend.position.set(1.5, CH, -1); group.add(pend);
  pend.add(at(cyl(0.02, 0.02, 0.8, std({ color: 0x222222 }), 6), 0, -0.4, 0));
  pend.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.65, 24, 16), std({ color: 0xfff4e0, emissive: 0xffd9a0, emissiveIntensity: time === 'night' ? 1.6 : 0.4, roughness: 0.4 })), 0, -1.3, 0));
  const pendLight = new THREE.PointLight(0xffd9a0, time === 'night' ? 14 : 6, 24, 1.4); pendLight.position.set(0, -1.9, 0); pend.add(pendLight);

  // things on the coffee table
  const mug = prop('mug'); mug.position.set(2.8, table.topY, -0.2); scene.add(mug);
  const book = prop('book', { color: 0x2f4858 }); book.scale.setScalar(0.7); book.position.set(0.0, table.topY, -1.0); book.rotation.y = 0.4; scene.add(book);
  const remote = bx(0.25, 0.08, 0.8, std({ color: 0x1a1a1a, roughness: 0.5 })); remote.position.set(1.4, table.topY + 0.04, 0.2); remote.rotation.y = -0.5; scene.add(remote);

  return {
    group, sofa: sofaR, table, desk: deskR, shelf, plant: plantR, lamp: lampR, pendant: pendLight,
    window: { x: cx, y: cy, z: ZB, w: ww, h: wh }, rays: rayMat,
    bounds: { x: [-W / 2, W / 2], z: [ZB, ZF], ceiling: CH },
    // per-frame: curtains sway, rays flicker, plant breathes
    tick(t) { curtainTime.value = t; plantR.leaves.rotation.y = Math.sin(t * 0.3) * 0.03; },
  };
}

// ---------- props (can sit on furniture or float) ----------
// All props have their base at y = 0 so they can be placed on a surface directly.
export function prop(name, { color } = {}) {
  const g = new THREE.Group(); g.name = name;
  if (name === 'notebook') {   // homework notebook, slightly open
    const cover = std({ color: color ?? 0x2f6fb0, roughness: 0.6 });
    const paper = std({ map: canvasTex(256, 320, (c, w, h) => {
      c.fillStyle = '#f7f3ea'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(70,110,190,0.45)'; c.lineWidth = 2; for (let y = 40; y < h; y += 22) { c.beginPath(); c.moveTo(10, y); c.lineTo(w - 10, y); c.stroke(); }
      c.strokeStyle = 'rgba(210,60,60,0.6)'; c.beginPath(); c.moveTo(36, 0); c.lineTo(36, h); c.stroke();
      c.fillStyle = 'rgba(40,40,60,0.55)'; for (let y = 52; y < h * 0.6; y += 22) c.fillRect(44, y - 8, 60 + ((y * 37) % 120), 4);
    }), roughness: 0.9 });
    g.add(at(rbox(1.5, 0.08, 1.9, cover, 0.03), 0.76, 0.04, 0, 0, 0, -0.06));
    g.add(at(rbox(1.5, 0.08, 1.9, cover, 0.03), -0.76, 0.04, 0, 0, 0, 0.06));
    g.add(at(bx(1.42, 0.02, 1.82, paper), 0.74, 0.1, 0, 0, 0, -0.06));
    g.add(at(bx(1.42, 0.02, 1.82, paper), -0.74, 0.1, 0, 0, 0, 0.06));
    g.add(at(cyl(0.03, 0.03, 1.6, std({ color: 0xffcc33, roughness: 0.5 }), 6), 0.4, 0.16, 0.3, Math.PI / 2, 0, 0.6)); // pencil
  } else if (name === 'plate') {
    const pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector2(k * 0.9, k < 0.6 ? 0.02 : 0.02 + (k - 0.6) * 0.35)); }
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), std({ color: 0xf7f7f2, roughness: 0.25, side: THREE.DoubleSide })); m.castShadow = true;
    g.add(m);
    g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.015, 6, 40), std({ color: 0x3a6ea5, roughness: 0.3 })), 0, 0.15, 0, Math.PI / 2));
  } else if (name === 'shirt') {   // folded t-shirt
    const m = std({ color: 0xffffff, map: fabricTexture(color ?? 0xd9534f, 11, [2, 2]), roughness: 0.95 });
    g.add(at(rbox(1.6, 0.28, 1.3, m, 0.12), 0, 0.14, 0));
    g.add(at(rbox(1.5, 0.12, 0.5, m, 0.06), 0, 0.33, -0.35));
    g.add(at(rbox(0.5, 0.05, 0.3, std({ color: 0xffffff, map: fabricTexture(new THREE.Color(color ?? 0xd9534f).offsetHSL(0, 0, -0.1).getHex(), 12) }), 0.02), 0, 0.29, 0.45));
  } else if (name === 'phone') {
    g.add(at(rbox(0.7, 0.08, 1.4, std({ color: 0x1c1c22, metalness: 0.5, roughness: 0.3 }), 0.05), 0, 0.04, 0));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.3), std({ color: 0x000000, emissive: 0xffffff, emissiveMap: canvasTex(128, 256, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a7bd5'); gr.addColorStop(1, '#00d2ff'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(14, 40 + i * 46, i % 2 ? 70 : 96, 30, 10); c.fill(); }
      c.fillStyle = '#ff3b30'; c.beginPath(); c.arc(w - 18, 18, 10, 0, 6.3); c.fill();   // unread badge
    }), emissiveIntensity: 1.2, roughness: 0.2 }));
    screen.rotation.x = -Math.PI / 2; screen.position.y = 0.085; g.add(screen);
  } else if (name === 'glass') {   // glass of water
    const gm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.95, 28, 1, true), gm), 0, 0.48, 0));
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.25, 0.6, 28), std({ color: 0x9fd6ff, transparent: true, opacity: 0.55, roughness: 0.05 })), 0, 0.32, 0));
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 28), gm), 0, 0.02, 0));
  } else if (name === 'book') {
    g.add(at(rbox(1.4, 0.3, 1.9, std({ color: color ?? 0x8c2f39, roughness: 0.7 }), 0.03), 0, 0.15, 0));
    g.add(at(bx(1.32, 0.24, 1.84, std({ color: 0xf1ead8, roughness: 0.9 })), 0.05, 0.15, 0));
  } else if (name === 'mug') {
    g.add(at(cyl(0.3, 0.27, 0.62, std({ color: color ?? 0xe8e3d8, roughness: 0.35 }), 24), 0, 0.31, 0));
    g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 16), std({ color: color ?? 0xe8e3d8, roughness: 0.35 })), 0.32, 0.33, 0, 0, 0, 0));
    g.add(at(cyl(0.26, 0.26, 0.02, std({ color: 0x3b2314, roughness: 0.2 }), 24), 0, 0.55, 0));
  } else if (name === 'pillow') {
    const m = new THREE.Mesh(pillowGeo(1.2, 1.2, 0.3, 0.8), std({ color: 0xffffff, map: fabricTexture(color ?? 0xc0683f, 9, [2, 2]), roughness: 0.9 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.25; g.add(m);
  } else if (name === 'umbrella') {   // open umbrella, shaft along +y
    const can = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 8, 1, true), std({ color: color ?? 0x2a6fb0, roughness: 0.7, side: THREE.DoubleSide }));
    can.position.y = 2.0; g.add(can);
    g.add(at(cyl(0.035, 0.035, 2.4, std({ color: 0x333333, metalness: 0.6, roughness: 0.4 }), 6), 0, 1.15, 0));
    g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12, Math.PI), std({ color: 0x5a3a22, roughness: 0.6 })), 0.16, 0, 0, 0, 0, Math.PI));
  } else if (name === 'letter') {   // envelope with a red stamp
    g.add(at(bx(1.3, 0.04, 0.85, std({ color: 0xf3ead6, roughness: 0.9 })), 0, 0.02, 0));
    const flap = new THREE.Mesh(new THREE.CircleGeometry(0.75, 3), std({ color: 0xe9dcc2, roughness: 0.9 }));
    flap.rotation.x = -Math.PI / 2; flap.rotation.z = -Math.PI / 2; flap.scale.set(0.6, 1.0, 1); flap.position.set(0, 0.045, -0.1); g.add(flap);
    g.add(at(bx(0.22, 0.01, 0.26, std({ color: 0xc23b3b, roughness: 0.7 })), 0.48, 0.05, -0.24));
  } else throw new Error('unknown prop: ' + name);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Hovering motion for a floating prop: call every frame with the prop's base position.
// rise: 0..1 how far it has lifted off (animate this), base: [x,y,z] where it floats.
export function floatProp(obj, t, { base = [0, 4, 0], from = null, rise = 1, amp = 0.18, speed = 1, spin = 0.25, seed = 0, tilt = 0 } = {}) {
  const k = rise;
  const f = from || base;
  const bob = Math.sin(t * 1.6 * speed + seed * 1.7) * amp * k;
  obj.position.set(f[0] + (base[0] - f[0]) * k, f[1] + (base[1] - f[1]) * k + bob, f[2] + (base[2] - f[2]) * k);
  obj.rotation.set((Math.sin(t * 0.9 + seed) * 0.12 + tilt) * k, (t * spin + seed) * k, Math.cos(t * 0.8 + seed) * 0.1 * k);
}

// Glitter burst when a prop disappears. sp.update(t, t0, [x,y,z]) shows a burst that starts at t0.
export function sparkles(scene, { count = 120, color = 0xffe9a8, size = 0.12, seed = 3 } = {}) {
  const r = rng(seed), dirs = [];
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, u = r() * 2 - 1, s = Math.sqrt(1 - u * u), v = 0.8 + r() * 1.8;
    dirs.push([Math.cos(a) * s * v, u * v + 0.6, Math.sin(a) * s * v]);
  }
  const pos = new Float32Array(count * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  return {
    points: pts,
    update(t, t0, at3, dur = 1.2) {
      const k = (t - t0) / dur;
      if (k < 0 || k > 1) { mat.opacity = 0; return; }
      const e = 1 - Math.pow(1 - k, 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = at3[0] + dirs[i][0] * e; pos[i * 3 + 1] = at3[1] + dirs[i][1] * e - k * k * 0.6; pos[i * 3 + 2] = at3[2] + dirs[i][2] * e;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = Math.sin(k * Math.PI) * 0.95; mat.size = size * (1 + (1 - k));
    },
  };
}
