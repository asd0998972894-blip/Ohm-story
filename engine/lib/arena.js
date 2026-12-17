// Battle arena: a stone fighting ring in a dusk valley (realistic world, blocky fighters).
// Reused by every shot of the "spin battle" series so the place stays the same.
// Fighters stand on the ring at y = ARENA_TOP. Call arena.update(t) every frame (wind, brazier fire).
import * as THREE from 'three';
import * as N from './nature.js';
import { rng } from './stage.js';
import { createParticles } from './forms.js';

export const ARENA_TOP = 0.3;

function stoneTexture(size = 1024, seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const r = rng(seed), cx = size / 2;
  g.fillStyle = '#6d665c'; g.fillRect(0, 0, size, size);
  // flagstones in rings
  const rings = [0.1, 0.22, 0.34, 0.46, 0.5];
  for (let ri = 0; ri < rings.length - 1; ri++) {
    const r0 = rings[ri] * size, r1 = rings[ri + 1] * size, n = 6 + ri * 8;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, v = 90 + r() * 40;
      g.beginPath(); g.arc(cx, cx, r1 - 3, a0 + 0.01, a1 - 0.01); g.arc(cx, cx, r0 + 3, a1 - 0.01, a0 + 0.01, true); g.closePath();
      g.fillStyle = `rgb(${v + 12},${v + 6},${v - 4})`; g.fill();
    }
  }
  g.beginPath(); g.arc(cx, cx, rings[0] * size - 3, 0, Math.PI * 2); g.fillStyle = '#857a6a'; g.fill();
  // carved emblem lines
  g.strokeStyle = 'rgba(40,32,26,0.55)'; g.lineWidth = 6;
  for (const rr of [0.1, 0.34, 0.47]) { g.beginPath(); g.arc(cx, cx, rr * size, 0, Math.PI * 2); g.stroke(); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * size * 0.11, cx + Math.sin(a) * size * 0.11); g.lineTo(cx + Math.cos(a) * size * 0.2, cx + Math.sin(a) * size * 0.2); g.stroke(); }
  // grime / noise
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 26; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(30,40,20,${0.05 + r() * 0.08})`; g.beginPath(); g.arc(r() * size, r() * size, 5 + r() * 30, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function pillar(h, seed) {
  const geo = new THREE.CylinderGeometry(0.75, 0.95, h, 10, 8);
  const noise = N.createNoise2D(seed), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + noise(a * 2, y * 0.6) * 0.12;
    p.setX(i, x * k); p.setZ(i, z * k);
    const v = 0.75 + noise(a * 5, y * 2) * 0.15; c.setRGB(0.46 * v, 0.43 * v, 0.39 * v); if (y > h * 0.2 && noise(a * 3 + 9, y) > 0.3) c.lerp(new THREE.Color(0x4d6a34), 0.5);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
}

export function createArena(scene, { radius = 14, pillars = 10, seed = 6 } = {}) {
  N.sky(scene, { top: 0x232a63, horizon: 0xff8f5e, ground: 0x3a2c2c, sunDir: [-0.55, 0.06, -0.85], sunColor: 0xffc890, glow: 0.9 });
  scene.fog = new THREE.FogExp2(0x8a5a6a, 0.0085);
  const land = N.terrain(scene, { size: 260, seg: 200, height: 12, seed, pathWidth: 17, grass: [0x3f5a2a, 0x58703a, 0x2f4a24], dirt: 0x6f5a44 });
  // the ring
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.4, ARENA_TOP, 72), [
    new THREE.MeshStandardMaterial({ color: 0x5e574e, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x3a3630 }),
  ]);
  ring.position.y = ARENA_TOP / 2; ring.receiveShadow = true; ring.castShadow = false; scene.add(ring);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(radius + 1.2, radius + 1.6, 0.14, 72), new THREE.MeshStandardMaterial({ color: 0x4f4a42, roughness: 0.95 }));
  step.position.y = 0.07; step.receiveShadow = true; scene.add(step);
  // pillars with fire braziers around the ring
  const r = rng(seed * 7), braziers = [];
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, metalness: 0.6, roughness: 0.5 });
  const pMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  for (let i = 0; i < pillars; i++) {
    const a = (i / pillars) * Math.PI * 2 + Math.PI / pillars, pr = radius + 3.2;
    const x = Math.cos(a) * pr, z = Math.sin(a) * pr, h = 5.5 + r() * 1.5;
    const m = new THREE.Mesh(pillar(h, seed + i), pMat); m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.55, 0.55, 14), bowlMat); bowl.position.set(x, h + 0.25, z); scene.add(bowl);
    const light = new THREE.PointLight(0xff8a3a, 7, 16, 1.7); light.position.set(x, h + 1.4, z); scene.add(light);
    braziers.push({ x, y: h + 0.5, z, light });
  }
  const fire = createParticles(scene, braziers.length * 40);
  const fph = Array.from({ length: braziers.length * 40 }, () => [r(), r(), r()]);
  // scenery: rocks, pines on the slopes, some grass at the ring's edge
  const H = land.heightAt, rockPos = [], far = [];
  for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = radius + 6 + r() * 16; rockPos.push([Math.cos(a) * d, Math.sin(a) * d]); }
  N.rocks(scene, { positions: rockPos, heightAt: H, seed: 4, size: [0.6, 2.4] });
  for (let x = -110; x <= 110; x += 5) for (let z = -110; z <= 110; z += 5) {
    const px = x + (r() - 0.5) * 4, pz = z + (r() - 0.5) * 4;
    if (Math.hypot(px, pz) < radius + 22 || land.isPath(px, pz, 4) || r() < 0.35) continue;
    far.push([px, pz]);
  }
  N.forest(scene, { positions: far, heightAt: H, seed: 8, kind: 'pine', leaf: 0x24452a, leafVary: 0x3c5a30, variants: 3, scale: [1.0, 1.8] });
  N.grassField(scene, { count: 14000, area: [-30, 30, -30, 30], heightAt: H, avoid: (x, z) => Math.hypot(x, z) < radius + 2, seed: 2 });
  const embers = (function () { const p = createParticles(scene, 220); const ph = Array.from({ length: 220 }, () => [r() * 50 - 25, r() * 50 - 25, r(), r()]); return { p, ph }; })();
  const c = new THREE.Color(), cY = new THREE.Color(0xfff0a0), cR = new THREE.Color(0xff4a10);
  function update(t) {
    N.tick(t);
    let i = 0;
    for (const b of braziers) {
      for (let j = 0; j < 40; j++, i++) {
        const [p0, p1, p2] = fph[i], age = ((t / (0.6 + p1 * 0.4) + p0) % 1);
        c.copy(cY).lerp(cR, age);
        fire.set(i, b.x + (p1 - 0.5) * 0.9 * (1 - age), b.y + age * 1.8, b.z + (p2 - 0.5) * 0.9 * (1 - age), 0.9 * (1 - age) + 0.2, (1 - age) * 0.9, c);
      }
      b.light.intensity = 6 + Math.sin(t * 13 + b.x) * 1.2 + Math.sin(t * 7.3 + b.z) * 0.8;
    }
    fire.commit();
    embers.ph.forEach(([x, z, p0, p1], k) => { const y = ((t * (0.4 + p1 * 0.5) + p0 * 9) % 9); c.set(0xffa040); embers.p.set(k, x + Math.sin(t * 0.7 + p0 * 9) * 0.8, y, z, 0.09, Math.sin(Math.PI * y / 9) * 0.9, c); });
    embers.p.commit();
  }
  update(0);
  return { update, land, radius, top: ARENA_TOP, braziers };
}
