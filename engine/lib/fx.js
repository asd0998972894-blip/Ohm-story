// Shared effects: glow sprites, floating power numbers, the purple domain, shatter bursts.
// Everything is driven by time (deterministic).
import * as THREE from 'three';
import { rng } from './stage.js';

export const PURPLE = { main: 0x8b5cf6, deep: 0x4c1d95, light: 0xc4b5fd, white: 0xf5f3ff, cyan: 0x7dd3fc, hot: 0xe879f9 };

let _glow = null;
export function glowTexture() {
  if (_glow) return _glow;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.22, 'rgba(255,255,255,0.8)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.22)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  _glow = new THREE.CanvasTexture(c); _glow.colorSpace = THREE.SRGBColorSpace; return _glow;
}

export function glowSprite(parent, scale = 1, color = 0xffffff, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, blending: THREE.AdditiveBlending, transparent: true, opacity, depthWrite: false, fog: false }));
  s.scale.set(scale, scale, 1); parent.add(s); return s;
}

// ---------- floating power number above a head ----------
// label.set('9,999', '#ffd36b') redraws only when changed.  label.sprite is the object to position.
export function numberLabel(parent, { text = '0', color = '#c4b5fd', height = 0.9 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  sprite.scale.set(height * (512 / 192), height, 1); sprite.renderOrder = 10; parent.add(sprite);
  let cur = null;
  function set(txt, col = color, glitch = 0) {
    const key = txt + col + glitch.toFixed(2);
    if (key === cur) return; cur = key;
    const g = c.getContext('2d'); g.clearRect(0, 0, 512, 192);
    g.font = 'bold 120px Loma, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = col; g.shadowBlur = 28;
    if (glitch > 0) {                                     // RGB split for glitchy numbers
      const o = 6 + glitch * 14;
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,40,120,0.85)'; g.fillText(txt, 256 - o, 100);
      g.fillStyle = 'rgba(60,220,255,0.85)'; g.fillText(txt, 256 + o, 100);
      g.globalCompositeOperation = 'source-over';
    }
    g.fillStyle = col; g.fillText(txt, 256, 100);
    g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText(txt, 256, 100);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.globalAlpha = 0.55; g.fillRect(0, 0, 512, 192);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    tex.needsUpdate = true;
  }
  set(text, color);
  return { sprite, set, setOpacity(o) { sprite.material.opacity = o; sprite.visible = o > 0.001; } };
}
export const fmt = (n) => Math.round(n).toLocaleString('en-US');

// ---------- the purple domain (stars, beams, floor sigil, shockwaves) ----------
export function createDomain(scene, { center = [0, 0, 0], seed = 42, pal = PURPLE, facing = 1 } = {}) {
  // facing: +1 = caster faces +z (beams behind at -z), -1 = caster faces -z
  const BK = -facing;
  const r = rng(seed);
  const root = new THREE.Group(); root.position.set(...center); scene.add(root);
  const glowTex = glowTexture();

  // stars: galaxy disk + far shell
  const NS = 2800, sPos = new Float32Array(NS * 3), sCol = new Float32Array(NS * 3), base = [];
  const cols = [new THREE.Color(pal.main), new THREE.Color(pal.white), new THREE.Color(pal.cyan), new THREE.Color(pal.hot)];
  for (let i = 0; i < NS; i++) {
    const shell = i > NS * 0.6;
    const rad = shell ? 28 + r() * 22 : 2.5 + Math.pow(r(), 0.7) * 24;
    const arm = Math.floor(r() * 3);
    base.push({ shell, rad, a: shell ? r() * 6.283 : arm * 2.094 + rad * 0.22 + (r() - 0.5) * 0.7, y: shell ? (r() - 0.2) * 44 : (r() - 0.5) * (1.2 + rad * 0.12) + 3, sp: shell ? 0.03 : 0.5 / Math.sqrt(rad) });
    const pick = r(); const c = cols[pick < 0.5 ? 0 : pick < 0.8 ? 1 : pick < 0.92 ? 2 : 3].clone().multiplyScalar(0.6 + r() * 0.8);
    sCol.set([c.r, c.g, c.b], i * 3);
  }
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const stars = new THREE.Points(sGeo, new THREE.PointsMaterial({ size: 0.24, map: glowTex, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  root.add(stars);

  // beams (billboarded behind the caster)
  const beams = new THREE.Group(); beams.position.set(0, 4.4, 2.5 * BK); root.add(beams);
  const beamMats = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.MeshBasicMaterial({ color: i % 3 ? pal.main : pal.white, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const w = 0.06 + r() * 0.22, len = 30 + r() * 25;
    const g = new THREE.PlaneGeometry(w, len); g.translate(0, len / 2, 0);
    const b = new THREE.Mesh(g, m); b.rotation.z = (i / 24) * Math.PI * 2 + r() * 0.2; beams.add(b); beamMats.push([m, 0.25 + r() * 0.6]);
  }

  // floor sigil
  const fc = document.createElement('canvas'); fc.width = fc.height = 1024;
  const fp = fc.getContext('2d'); fp.translate(512, 512); fp.strokeStyle = '#a78bfa';
  for (let k = 1; k <= 9; k++) { fp.lineWidth = k % 3 === 0 ? 5 : 2; fp.beginPath(); fp.arc(0, 0, k * 55, 0, Math.PI * 2); fp.stroke(); }
  for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; fp.lineWidth = k % 3 ? 1.5 : 4; fp.beginPath(); fp.moveTo(Math.cos(a) * 55, Math.sin(a) * 55); fp.lineTo(Math.cos(a) * 500, Math.sin(a) * 500); fp.stroke(); }
  const fTex = new THREE.CanvasTexture(fc); fTex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: fTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.04; root.add(floor);

  // void sphere: darkens the world behind the domain (inside-out sphere)
  const voidMat = new THREE.MeshBasicMaterial({ color: 0x0a0618, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const voidS = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), voidMat); root.add(voidS);

  // shockwaves
  const rm = () => new THREE.MeshBasicMaterial({ color: pal.light, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96), rm()); floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.05; root.add(floorRing);
  const airRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 96), rm()); scene.add(airRing);
  const flare = glowSprite(root, 0.1, 0xffffff); flare.position.set(0, 4.6, 1.5 * BK);
  const light = new THREE.PointLight(pal.light, 0, 50, 1.4); light.position.set(0, 5, 2 * BK); root.add(light);

  return {
    root, stars,
    // open: 0..1 (domain presence)   sinceBoom: seconds since the burst (negative = not yet)   origin: world pos for the air ring
    update(t, { open = 0, sinceBoom = -1, camera, origin = null, spin = 1 } = {}) {
      const flash = sinceBoom >= 0 ? Math.exp(-sinceBoom * 5) : 0;
      voidMat.opacity = Math.min(0.92, open * 0.95);
      beams.quaternion.copy(camera.quaternion); beams.rotateZ(t * 0.12);
      beams.children.forEach((b) => { b.scale.y = 0.2 + open * 0.8; });
      beamMats.forEach(([m, b], i) => { m.opacity = open * b * (0.65 + 0.35 * Math.sin(t * 2 + i * 1.7)) * 0.55 + flash * 0.4; });
      floor.material.opacity = open * (0.32 + 0.08 * Math.sin(t * 3)); floor.rotation.z = t * 0.15; floor.scale.setScalar(0.3 + open * 0.7);
      stars.material.opacity = open;
      for (let i = 0; i < NS; i++) {
        const s = base[i]; const grow = s.shell ? 1 : 0.15 + 0.85 * open;
        const a = s.a + Math.max(0, sinceBoom) * s.sp * spin;
        sPos[i * 3] = Math.cos(a) * s.rad * grow; sPos[i * 3 + 1] = s.shell ? s.y : 3 + (s.y - 3) * grow; sPos[i * 3 + 2] = Math.sin(a) * s.rad * grow - (s.shell ? 10 : 0);
      }
      sGeo.attributes.position.needsUpdate = true;
      flare.scale.setScalar(0.1 + flash * 40 + open * 1.0); flare.material.opacity = Math.min(1, flash * 1.5 + open * 0.3);
      light.intensity = flash * 400 + open * 25;
      const w = sinceBoom >= 0 ? Math.min(1, 1 - Math.pow(1 - Math.min(1, sinceBoom / 1.4), 3)) : 0;
      floorRing.scale.setScalar(0.1 + w * 45); floorRing.material.opacity = sinceBoom >= 0 ? 1 - w : 0;
      const w2 = sinceBoom >= 0 ? Math.min(1, 1 - Math.pow(1 - Math.min(1, sinceBoom / 0.9), 3)) : 0;
      if (origin) airRing.position.copy(origin); airRing.quaternion.copy(camera.quaternion);
      airRing.scale.setScalar(0.1 + w2 * 18); airRing.material.opacity = sinceBoom >= 0 ? (1 - w2) * 0.9 : 0;
      return flash;
    },
  };
}

// ---------- energy particles pulled into a point (charging) ----------
export function createGather(scene, { count = 260, color = PURPLE.light, seed = 42 } = {}) {
  const r = rng(seed); const pos = new Float32Array(count * 3), base = [];
  for (let i = 0; i < count; i++) base.push([r() * 6.283, 4 + r() * 7, (r() - 0.5) * 8, r()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.16, map: glowTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  scene.add(pts);
  return {
    points: pts,
    update(t, target, opacity, speed = 1) {
      pts.material.opacity = opacity;
      for (let i = 0; i < count; i++) {
        const [a, d0, h0, ph] = base[i];
        const k = (t * (0.55 + ph * 0.6) * speed + ph) % 1;
        const dd = d0 * (1 - k) ** 1.6, aa = a + k * 2.5;
        pos.set([target.x + Math.cos(aa) * dd, target.y + h0 * 0.25 * (1 - k) + Math.sin(aa) * dd * 0.6, target.z + Math.sin(aa) * dd * 0.5], i * 3);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------- shatter: a body breaking into glowing shards ----------
export function createShatter(scene, { count = 900, color = PURPLE.light, seed = 7, box = [3, 9, 2] } = {}) {
  const r = rng(seed); const pos = new Float32Array(count * 3), base = [];
  for (let i = 0; i < count; i++) base.push([(r() - 0.5) * box[0], r() * box[1], (r() - 0.5) * box[2], (r() - 0.5) * 2, r() * 1.5 + 0.3, (r() - 0.5) * 2, r()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.28, map: glowTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  scene.add(pts);
  return {
    points: pts,
    update(since, origin) {
      if (since < 0) { pts.material.opacity = 0; return; }
      pts.material.opacity = Math.max(0, 1 - since / 2.6);
      for (let i = 0; i < count; i++) {
        const [x, y, z, vx, vy, vz, ph] = base[i]; const s = since * (1 + ph);
        pos.set([origin.x + x + vx * s * 2.2, origin.y + y + vy * s * 1.4 + s * s * 0.3, origin.z + z + vz * s * 2.2], i * 3);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
