// WORLD MAP: one big continent; the four kingdoms sit far apart, one in each direction (fire N, water W, wind S, earth E),
// linked by roads across forests, rivers and villages. Labels pop in over each kingdom (infographic). High aerial drift.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, setCam, billboard, fitWidth } from './common.js';
const FOCUS = new THREE.Vector3(0, 5, -10);
const K = [
  { name: 'ไฟ', col: '#ff6a2a', x: 0, z: -140, biome: 'volcano', color: 0x4a1e16, r: 62, vz: -32, castle: { wall: 0x5a2a22, roof: 0xc02010, flag: 0xff6020, windowGlow: 0xffa040 } },
  { name: 'น้ำ', col: '#4ac8ff', x: -66, z: -10, biome: 'coast', sx: -50, color: 0xc8d8c8, r: 55, castle: { wall: 0xdde4ee, roof: 0x2a6ad8, flag: 0x4ad8ff } },
  { name: 'ลม', col: '#9affc0', x: 0, z: 118, biome: 'highland', color: 0x8ad078, r: 60, castle: { wall: 0xe8f0e0, roof: 0x3a9a6a, flag: 0x9affc0 } },
  { name: 'ดิน', col: '#ffc060', x: 68, z: -30, biome: 'mountains', color: 0x9a7a4a, r: 58, castle: { wall: 0x8a6a4a, roof: 0x5a4030, flag: 0xffb040 } },
];
export default {
  duration: dur(2), mood: 'day', bloom: 0.4, aperture: 0.00025,
  focusOn(t) { return FOCUS; },
  setup({ scene, lib, lights }) {
    const sc = lights.key.shadow.camera; Object.assign(sc, { left: -230, right: 230, top: 230, bottom: -230, near: 10, far: 800 }); sc.updateProjectionMatrix();
    lights.key.position.set(140, 260, 120); lights.key.shadow.bias = -0.0015; lights.key.shadow.mapSize.set(4096, 4096);
    lights.hemi.intensity = 1.1;
    scene.fog.near = 300; scene.fog.far = 900; scene.background.set(0x9ccaf0);
    const C = W.continent(scene, { kingdoms: K, size: 470, seg: 160 });
    const H = C.height, r = lib.rng(11);
    // castles on stone platforms
    const castles = K.map((k, i) => {
      const y = H(k.x, k.z);
      const base = W.box(30, 10, 26, W.mat(0x8a8478), 0.6); base.position.set(k.x, y - 4, k.z); scene.add(base);
      const c = W.castle(scene, k.x, k.z, { ...k.castle, s: 2.6, seed: i }); c.group.position.y = y + 0.9; return c;
    });
    // roads from the treaty stone to every kingdom + river to the western sea
    const segs = [];
    K.forEach((k) => { const L = Math.hypot(k.x, k.z); for (let d = 12; d < L - 18; d += 3.2) { const f = d / L, x = k.x * f + Math.sin(d * 0.05) * 5, z = k.z * f + Math.cos(d * 0.04) * 4; segs.push([x, H(x, z) + 0.25, z, Math.atan2(k.x, k.z), 0]); } });
    for (let d = 0; d < 150; d += 2.8) { const x = -20 - d * 0.95, z = 30 - d * 0.25 + Math.sin(d * 0.07) * 9; const y = H(x, z); if (y > 0.4) segs.push([x, Math.max(y, 0.5) + 0.2, z, 1.2, 1]); }
    const road = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.6, 3.6), W.mat(0xcdb88a), segs.length);
    const river = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 0.5, 3.4), W.mat(0x2a7ad0, { rough: 0.3 }), segs.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    let nr = 0, nv = 0;
    segs.forEach(([x, y, z, a, isRiver]) => { m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, a), one); if (isRiver) river.setMatrixAt(nv++, m4); else road.setMatrixAt(nr++, m4); });
    road.count = nr; river.count = nv; road.receiveShadow = river.receiveShadow = true; scene.add(road, river);
    // forests and villages filling the land
    const near = (x, z, d) => K.some((k) => Math.hypot(x - k.x, z - k.z) < d) || Math.hypot(x, z) < 22;
    const green = [], dark = [], dead = [];
    for (let i = 0; i < 1600; i++) {
      const x = (r() - 0.5) * 410, z = (r() - 0.5) * 410, y = H(x, z);
      if (y < 1.5 || y > 24 || near(x, z, 24) || vnoiseCluster(x, z) < -0.1) continue;
      const w = C.weights(x, z), s = 0.8 + r() * 0.6;
      if (w[0] > 0.35) { if (r() < 0.25) dead.push([x, y, z, s * 0.8]); continue; }
      if (w[3] > 0.55 && r() < 0.6) continue;
      (vnoiseCluster(x, z) > 0 ? dark : green).push([x, y, z, s]);
    }
    W.instancedTrees(scene, green, { color: 0x3a8a3e }); W.instancedTrees(scene, dark, { color: 0x24602e }); W.instancedTrees(scene, dead, { color: 0x3a2a22, trunk: 0x2a1a14 });
    [[-40, 40], [35, 45], [-30, -60], [40, -70], [-60, 70], [60, 60], [20, -30], [-55, -45]].forEach(([vx, vz], j) => {
      for (let h = 0; h < 4; h++) { const x = vx + (h % 2) * 9 - 4, z = vz + Math.floor(h / 2) * 9 - 4; const hs = W.house(scene, x, z, { s: 1.4, ry: j + h, wall: [0xd8c8a0, 0xc8b48a][h % 2], roof: [0x8a3a2a, 0x5a4a3a][j % 2] }); hs.position.y = H(x, z) - 0.2; }
    });
    // treaty stone at the centre
    const ts = W.box(10, 4, 10, W.mat(0xdcd8cc), 0.8); ts.position.set(0, H(0, 0) + 1, 0); scene.add(ts);
    const gem = W.box(3, 3, 3, W.glowMat(0xffffff, 1.6), 0.4); gem.position.set(0, H(0, 0) + 6, 0); scene.add(gem);
    // kingdom effects
    const vy = H(0, -172);
    const fx = [W.fire(scene, { x: 0, y: vy - 4, z: -172, n: 26, size: 5, h: 22, spread: 6, light: 0, seed: 3 })];
    for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 70, z = -110 - r() * 50; const p = W.box(6 + r() * 8, 0.3, 4 + r() * 6, W.glowMat(0xff5a10, 1.8), 0.1); p.position.set(x, H(x, z) + 0.2, z); scene.add(p); }
    for (let i = 0; i < 4; i++) fx.push(W.fire(scene, { x: -22 + i * 15, y: H(-22 + i * 15, -118), z: -118, n: 12, size: 2, h: 8, spread: 2, light: 0, seed: i + 9 }));
    const swirl = W.windSwirl(scene, { x: 0, y: H(0, 112), z: 112, r: 30, h: 26, n: 140, color: 0xaaf0b0 }); swirl.group.scale.setScalar(1);
    const isl = [[-34, 34, 128, 16], [32, 40, 122, 13], [-8, 48, 150, 11]].map(([x, y, z, w], i) => W.floatingIsland(scene, x, y, z, { w, seed: i + 2 }));
    const clouds = [];
    for (let i = 0; i < 0; i++) { const c = W.box(30 + r() * 30, 6, 18 + r() * 18, W.mat(0xffffff, { opacity: 0.8 }), 3); c.position.set((r() - 0.5) * 380, 95 + r() * 25, (r() - 0.5) * 380); scene.add(c); clouds.push(c); }
    const labels = K.map((k) => { const l = fitWidth(W.textPlane(k.name, { font: 'bold 170px Loma, sans-serif', color: '#ffffff', stroke: k.col, strokeW: 22, glow: k.col }), 48); l.userData.s0 = l.scale.x; l.userData.y0 = H(k.x, k.z) + 70; l.position.set(k.x - (k.x > 0 ? 14 : k.x < 0 ? -8 : 0), l.userData.y0, k.z); scene.add(l); return l; });
    return { C, castles, fx, swirl, isl, clouds, labels, gem };
  },
  update(t, { camera, actions: A }, s) {
    const k = A.progress(t, 0, dur(2), A.ease.inOut);
    const ang = A.lerp(-0.12, 0.12, k);
    const rad = A.lerp(175, 140, k), y = A.lerp(370, 300, k);
    setCam(camera, [Math.sin(ang) * rad, y, Math.cos(ang) * rad - 5], [0, 0, -14], 60, t);
    s.labels.forEach((l, i) => { const p = A.progress(t, 2.6 + i * 0.5, 3.0 + i * 0.5, A.ease.back); l.scale.setScalar(Math.max(0.001, p * l.userData.s0)); billboard(l, camera); l.position.y = l.userData.y0 + Math.sin(t * 2 + i) * 1.5; });
    s.C.update(t); s.fx.forEach((f) => f.update(t)); s.swirl.update(t); s.castles.forEach((c) => c.update(t));
    s.isl.forEach((g, i) => { g.position.y += Math.sin(t * 0.8 + i) * 0.02; });
    s.clouds.forEach((c) => { c.position.x = ((c.userData.x0 ??= c.position.x) + t * 6 + 200) % 400 - 200; });
    s.gem.rotation.y = t;
  },
};
function vnoiseCluster(x, z) { return Math.sin(x * 0.05) * Math.cos(z * 0.06) + Math.sin((x + z) * 0.031); }
