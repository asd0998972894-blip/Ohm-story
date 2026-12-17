// DUNGEON: realistic rocky cave environments for OHM STORY (not blocky).
// kinds:
//   'entrance' : night forest clearing with a rocky cliff and a torch-lit cave mouth; the tunnel goes in along -z
//   'tunnel'   : cave corridor along z (from z = +25 to z = -85), floor y = 0, ~13 wide, ~10 high, torches + crystals
//   'chamber'  : huge dark boss hall centred at the origin (radius ~32), rock pillars, glowing lava cracks
// createDungeon(scene, { kind, torchLights }) -> { update(t, opts), torches, kind, floorY: 0 }
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as N from './nature.js';
import { rng } from './stage.js';
import { createParticles, glowSprite } from './forms.js';

const ROCK = [0x4a4440, 0x5d5650, 0x3a3532, 0x6a6258];

function rockTexture(S = 512, seed = 3, base = [88, 82, 76]) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 400; i++) { const v = (r() - 0.5) * 50; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`; g.beginPath(); g.ellipse(r() * S, r() * S, 6 + r() * 40, 4 + r() * 22, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(20,16,14,0.5)';
  for (let i = 0; i < 40; i++) { let x = r() * S, y = r() * S; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  const img = g.getImageData(0, 0, S, S); for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 30; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; } g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function lavaTexture(S = 1024, seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    let x = r() * S, y = r() * S, a = r() * 6.28;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 28; y += Math.sin(a) * 28; g.lineTo(x, y); }
    g.strokeStyle = 'rgba(255,90,20,0.55)'; g.lineWidth = 14; g.shadowColor = '#ff5010'; g.shadowBlur = 24; g.stroke();
    g.strokeStyle = 'rgba(255,200,90,1)'; g.lineWidth = 4; g.shadowBlur = 0; g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// rocky displaced blob (cliffs, boulders, pillars)
function rockBlob(sx, sy, sz, seed, { detail = 3, rough = 0.35 } = {}) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const n = N.createNoise2D(seed), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const d = v.clone().normalize();
    const k = 1 + rough * (n(d.x * 1.3 + d.y * 0.7, d.z * 1.3 - d.y) * 0.65 + n(d.x * 4 + 3, d.z * 4 + d.y * 3) * 0.35);
    p.setXYZ(i, v.x * k * sx, v.y * k * sy, v.z * k * sz);
  }
  return colorize(g.toNonIndexed(), seed);
}
function colorize(g, seed, { moss = 0 } = {}) {
  const p = g.attributes.position, col = new Float32Array(p.count * 3), n = N.createNoise2D(seed + 3), c = new THREE.Color(), cs = ROCK.map((x) => new THREE.Color(x));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = n(x * 0.15 + z * 0.1, y * 0.2) * 0.5 + 0.5;
    c.copy(cs[0]).lerp(cs[1], k).lerp(cs[2], Math.max(0, n(x * 0.5, z * 0.5 + y) * 0.8)).lerp(cs[3], Math.max(0, n(y * 0.4, x * 0.3) - 0.3));
    if (moss && y > 0 && n(x * 0.3 + 9, z * 0.3) > 0.1) c.lerp(new THREE.Color(0x3d5a2a), moss);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
const rockMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });

// tube along z, rocky inside (BackSide); floor is separate
function caveTube({ length = 110, radius = 7.5, zc = -30, seed = 4, squash = 0.75 }) {
  let g = new THREE.CylinderGeometry(radius, radius, length, 40, 70, true); g.rotateX(Math.PI / 2);
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const n = N.createNoise2D(seed), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i); const z = p.getZ(i), a = Math.atan2(y, x);
    const k = 1 + 0.22 * n(a * 1.6, z * 0.05) + 0.1 * n(a * 5, z * 0.2) + 0.05 * n(a * 12, z * 0.6);
    x *= k * 1.05; y = y * k * squash;
    y += radius * squash * 0.55;
    p.setXYZ(i, x + Math.sin(z * 0.03) * 2.0, y, z + zc);
  }
  const m = new THREE.Mesh(colorize(g.toNonIndexed(), seed), rockMat()); m.material.side = THREE.BackSide; m.receiveShadow = true; return m;
}

function torch(scene, x, y, z, { wall = 1, light = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2624, metalness: 0.6, roughness: 0.5 });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.12), iron); arm.position.x = -wall * 0.3; g.add(arm);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 1.2, 8), new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.9 })); stick.position.set(0, 0.4, 0); stick.rotation.z = wall * 0.25; g.add(stick);
  const glow = glowSprite(0xff9a40, 3.2); glow.position.y = 1.15; glow.material.opacity = 0.7; g.add(glow);
  let pl = null; if (light) { pl = new THREE.PointLight(0xff8a3a, 0, 18, 1.6); pl.position.set(-wall * 0.6, 1.2, 0); g.add(pl); }
  scene.add(g); return { g, glow, light: pl, fx: x, fy: y + 1.0, fz: z };
}

function crystalCluster(scene, x, y, z, { color = 0x5ad8ff, n = 5, s = 1, seed = 1, rot = [0, 0, 0] } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(...rot);
  const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.3, roughness: 0.2, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.9 });
  for (let i = 0; i < n; i++) { const h = (0.8 + r() * 1.8) * s; const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.35 * s, 0), m); c.scale.set(1, h / (0.7 * s), 1); c.position.set((r() - 0.5) * s, h * 0.35, (r() - 0.5) * s); c.rotation.set((r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8); g.add(c); }
  const gl = glowSprite(color, 3.5 * s); gl.position.y = 0.8 * s; gl.material.opacity = 0.45; g.add(gl);
  scene.add(g); return g;
}

export function createDungeon(scene, { kind = 'tunnel', torchLights = 4, seed = 4 } = {}) {
  const r = rng(seed * 17);
  const torches = [], extras = {};
  const floorTex = rockTexture(512, seed, [70, 64, 58]); floorTex.repeat.set(14, 14);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95 });

  if (kind === 'entrance') {
    N.sky(scene, { top: 0x060a1e, horizon: 0x1c2a4a, ground: 0x0a0c12, sunDir: [0.3, 0.5, -1], sunColor: 0xdfe8ff, sunSize: 0.9993, glow: 0.25 });
    scene.fog = new THREE.FogExp2(0x101a30, 0.016);
    const land = N.terrain(scene, { size: 240, seg: 160, height: 6, seed: 9, pathWidth: 3, grass: [0x22351f, 0x2c4224, 0x1a2a18], dirt: 0x3a3026 });
    extras.land = land;
    // cliff around a cave mouth at z = -12 (opening ~8 wide x 8 high)
    const mat = rockMat();
    const blobs = [[-12, 6, -16, 9, 12, 8], [12, 6, -16, 9, 12, 8], [0, 15, -17, 14, 6, 8], [-26, 8, -22, 14, 16, 10], [26, 8, -22, 14, 16, 10], [0, 22, -26, 30, 10, 12], [-6.5, 2, -12.5, 3, 4, 3], [6.5, 2, -12.5, 3, 4, 3]];
    blobs.forEach(([x, y, z, sx, sy, sz], i) => { const m = new THREE.Mesh(rockBlob(sx, sy, sz, seed + i * 7, { rough: 0.3 }), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); });
    const tube = caveTube({ length: 70, radius: 6.2, zc: -48, seed: seed + 2 }); scene.add(tube);
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(60, 70), floorMat); inner.rotation.x = -Math.PI / 2; inner.position.set(0, 0.02, -48); inner.receiveShadow = true; scene.add(inner);
    torches.push(torch(scene, -4.6, 3.2, -9.6, { wall: -1, light: torchLights > 0 }), torch(scene, 4.6, 3.2, -9.6, { wall: 1, light: torchLights > 1 }));
    for (let i = 0; i < 3; i++) torches.push(torch(scene, (i % 2 ? 4.5 : -4.5), 3.0, -22 - i * 9, { wall: i % 2 ? 1 : -1, light: i + 2 < torchLights }));
    const far = []; for (let i = 0; i < 300; i++) { const px = (r() - 0.5) * 200, pz = r() * 120 - 20; if (Math.abs(px) < 14 && pz < 30) continue; if (pz < -18 && Math.abs(px) < 40) continue; far.push([px, pz]); }
    N.forest(scene, { positions: far, heightAt: land.heightAt, seed: 8, kind: 'pine', leaf: 0x1a2e1e, leafVary: 0x24402a, variants: 3, scale: [1.0, 1.8] });
    N.rocks(scene, { positions: [[-8, 2], [9, 4], [-11, -6], [10, -7], [-15, 6], [16, 1]], heightAt: land.heightAt, seed: 5, color: 0x55524c });
    N.grassField(scene, { count: 9000, area: [-20, 20, -10, 20], heightAt: land.heightAt, avoid: (x, z) => land.isPath(x, z, 0.5), seed: 2, });
  } else if (kind === 'tunnel') {
    scene.background = new THREE.Color(0x050608);
    scene.fog = new THREE.FogExp2(0x07080c, 0.022);
    scene.add(caveTube({ length: 120, radius: 7.5, zc: -30, seed }));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 120), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -30); floor.receiveShadow = true; scene.add(floor);
    let li = 0;
    for (let z = 14; z > -80; z -= 11) for (const s of [-1, 1]) {
      if ((Math.round(z) + (s > 0 ? 5 : 0)) % 2) continue;
      torches.push(torch(scene, s * 6.6 + Math.sin(z * 0.03) * 2, 3.4, z, { wall: s, light: li++ < torchLights && z > -40 }));
    }
    const cr = [[-6, 0, -4, 0x5ad8ff], [6.5, 0, -14, 0xb070ff], [-6.2, 0, -26, 0x5ad8ff], [6, 0, -36, 0x5ad8ff], [-6.5, 0, 8, 0xb070ff]];
    cr.forEach(([x, y, z, c], i) => crystalCluster(scene, x + Math.sin(z * 0.03) * 2, y, z, { color: c, seed: i + 3, s: 1.1 }));
    const bm = rockMat();
    for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(rockBlob(0.6 + r() * 1.2, 0.4 + r() * 0.8, 0.6 + r(), seed + 50 + i), bm); b.position.set((r() < 0.5 ? -1 : 1) * (4.5 + r() * 1.5), 0.2, 15 - r() * 90); b.castShadow = b.receiveShadow = true; scene.add(b); }
    const st = new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 40; i++) { const h = 0.8 + r() * 2.5; const c = new THREE.Mesh(new THREE.ConeGeometry(0.25 + r() * 0.3, h, 6), st); c.rotation.x = Math.PI; c.position.set((r() - 0.5) * 9, 9.5 - h / 2 + r() * 0.5, 15 - r() * 95); scene.add(c); }
  } else {  // chamber
    scene.background = new THREE.Color(0x040203);
    scene.fog = new THREE.FogExp2(0x0c0404, 0.018);
    let g = new THREE.SphereGeometry(36, 64, 40); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const n = N.createNoise2D(seed + 5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x); const k = 1 + 0.12 * n(a * 3, y * 0.08) + 0.06 * n(a * 9, y * 0.3); p.setXYZ(i, x * k, Math.max(-2, y * 0.62 * k), z * k); }
    const dome = new THREE.Mesh(colorize(g.toNonIndexed(), seed + 5), rockMat()); dome.material.side = THREE.BackSide; dome.receiveShadow = true; scene.add(dome);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const lava = new THREE.Mesh(new THREE.CircleGeometry(34, 64), new THREE.MeshBasicMaterial({ map: lavaTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    lava.rotation.x = -Math.PI / 2; lava.position.y = 0.03; scene.add(lava); extras.lava = lava;
    const pm = rockMat();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, d = 24 + r() * 5; const h = 22; if (Math.sin(a) > 0.6) continue; const m = new THREE.Mesh(rockBlob(2.2, h / 2, 2.2, seed + 70 + i, { rough: 0.25 }), pm); m.position.set(Math.cos(a) * d, h / 2 - 1, Math.sin(a) * d); m.castShadow = m.receiveShadow = true; scene.add(m);
      torches.push(torch(scene, Math.cos(a) * (d - 2.5), 5, Math.sin(a) * (d - 2.5), { wall: 1, light: i % 3 === 0 && torches.length < torchLights * 3 })); }
    for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = 8 + r() * 18; const b = new THREE.Mesh(rockBlob(0.8 + r() * 1.5, 0.5 + r(), 0.8 + r() * 1.2, seed + 90 + i), pm); if (Math.sin(a) * d > 6 && Math.abs(Math.cos(a) * d) < 12) { b.geometry.dispose(); continue; } b.position.set(Math.cos(a) * d, 0.2, Math.sin(a) * d); b.castShadow = b.receiveShadow = true; scene.add(b); }
    crystalCluster(scene, -14, 0, -16, { color: 0xff3a2a, seed: 3, s: 1.6 }); crystalCluster(scene, 15, 0, -14, { color: 0xff3a2a, seed: 4, s: 1.4 });
    const st = new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 40; i++) { const h = 2 + r() * 5; const c = new THREE.Mesh(new THREE.ConeGeometry(0.5 + r() * 0.6, h, 6), st); c.rotation.x = Math.PI; const a = r() * 6.28, d = r() * 26; c.position.set(Math.cos(a) * d, 21 - h / 2, Math.sin(a) * d); scene.add(c); }
  }

  // shared: torch flames + dust
  const flames = createParticles(scene, torches.length * 26);
  const fph = Array.from({ length: torches.length * 26 }, () => [r(), r(), r()]);
  const dust = createParticles(scene, 260, { soft: false });
  const dph = Array.from({ length: 260 }, () => [r() * 30 - 15, r() * 9, r() * 60 - 40, r()]);
  const c = new THREE.Color(), cY = new THREE.Color(0xfff0a0), cR = new THREE.Color(0xff4a10), cD = new THREE.Color(0xffd0a0);

  function update(t, { torchK = 1, lavaK = 1, dustFall = 0.15 } = {}) {
    N.tick(t);
    let i = 0;
    for (const tc of torches) {
      const flick = 1 + Math.sin(t * 13 + tc.fz) * 0.12 + Math.sin(t * 7.1 + tc.fx) * 0.08;
      if (tc.light) tc.light.intensity = 9 * torchK * flick;
      tc.glow.material.opacity = 0.65 * torchK * flick;
      for (let j = 0; j < 26; j++, i++) {
        const [p0, p1, p2] = fph[i], age = ((t / (0.5 + p1 * 0.4) + p0) % 1);
        c.copy(cY).lerp(cR, age);
        flames.set(i, tc.fx + (p1 - 0.5) * 0.35 * (1 - age), tc.fy + age * 1.1, tc.fz + (p2 - 0.5) * 0.35 * (1 - age), (0.55 * (1 - age) + 0.12), (1 - age) * 0.9 * torchK, c);
      }
    }
    flames.commit();
    dph.forEach(([x, y, z, p], k) => { const yy = ((y - t * dustFall * (0.5 + p)) % 9 + 9) % 9; dust.set(k, x + Math.sin(t * 0.4 + p * 9) * 0.6, yy + 0.3, z, 0.05, 0.35 * Math.sin(Math.PI * yy / 9), cD); });
    dust.commit();
    if (extras.lava) extras.lava.material.opacity = lavaK * (0.75 + 0.25 * Math.sin(t * 2.2));
  }
  update(0);
  return { update, torches, kind, extras };
}
