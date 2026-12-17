// Shared timing + sets for "Four Kingdoms EP.3: King of Flames". Frame counts come from the cut list in
// shots.json (30 fps), so shots butt together exactly on the narration timeline.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import * as F from '../../lib/fireland.js';
export { setCam, L3 } from '../four_kingdoms_ep1/common.js';
export { palmMark } from '../four_kingdoms_ep2/common.js';
export const FPS = 30;
export const CUTS = [0, 4.48, 9.52, 14.76, 22.70, 26.60, 33.30, 39.88, 41.72, 46.60, 49.86, 54.78, 58.42, 61.24, 66.10, 69.94, 71.72, 74.82, 78.30, 84.10, 87.56, 93.50];
export const FRAMES = CUTS.slice(1).map((c, i) => Math.round(c * FPS) - Math.round(CUTS[i] * FPS));
export const dur = (n) => FRAMES[n - 1] / FPS;
export const T0 = (n) => Math.round(CUTS[n - 1] * FPS) / FPS;   // absolute start time of shot n (narration clock)

// Sky / light presets for the valley
export const LOOK = {
  golden: { bg: 0xf09a5a, fog: 0xe0905e, near: 200, far: 950, key: 0xffb070, keyI: 2.6, keyPos: [-220, 70, -60], hemi: 0.7, hemiSky: 0xffc090, hemiGnd: 0x3a2018, exposure: 1.05 },
  dusk:   { bg: 0x6a2a3a, fog: 0x8a3a30, near: 180, far: 850, key: 0xff8a50, keyI: 1.6, keyPos: [-220, 50, -100], hemi: 0.5, hemiSky: 0xff9070, hemiGnd: 0x200c0a, exposure: 1.1 },
  dawn:   { bg: 0xffb488, fog: 0xffd0a8, near: 60, far: 520, key: 0xffd0a0, keyI: 2.4, keyPos: [-80, 30, -60], hemi: 0.9, hemiSky: 0xffe0c0, hemiGnd: 0x6a5a6a, exposure: 1.0 },
  night:  { bg: 0x0c0a1c, fog: 0x2a1018, near: 120, far: 620, key: 0x8a9cff, keyI: 1.0, keyPos: [60, 80, 40], hemi: 0.55, hemiSky: 0x6a6aaa, hemiGnd: 0x3a1408, exposure: 1.6 },
};
export function applyLook(stage, scene, lights, name) {
  const L = LOOK[name];
  scene.background.set(L.bg); scene.fog.color.set(L.fog); scene.fog.near = L.near; scene.fog.far = L.far;
  lights.key.color.set(L.key); lights.key.intensity = L.keyI; lights.key.position.set(...L.keyPos);
  lights.hemi.intensity = L.hemi; lights.hemi.color.set(L.hemiSky); lights.hemi.groundColor.set(L.hemiGnd);
  lights.rim.intensity = 0.6; lights.fill.intensity = 0.25;
  stage.renderer.toneMappingExposure = L.exposure;
  // night: hide the stage's gradient sky dome (its horizon is lifted toward white and reads grey at night exposure);
  // the dark background + stars + moon carry the sky instead. (The dome is clipped by the far plane on a shot's first
  // frame only, which is why stills looked dark and videos grey.)
  if (stage.sky) stage.sky.visible = name !== 'night';
}

// The Fire Kingdom valley: volcano behind, the capital on a mesa, rivers of lava, a bridge, dark hills.
// Citadel centre at (0, 0, -170); volcano at (40, 0, -330); bridge from the mesa toward +z.
export const CITY = new THREE.Vector3(0, 0, -170);
export function fireValley(scene, lib, { darkTowers = [1, 3, 4, 6, 9], streams = 5, near = true, night = false } = {}) {
  W.nature.ground(scene, { size: 1000, color: 0x3a2a24, kind: 'dirt', hills: 30, flatR: 330, tufts: false, seed: 8 });
  const vol = F.volcano(scene, 40, -340, { h: 160, w: 280, streams: 4, seed: 3 });
  const city = F.fireCitadel(scene, CITY.x, CITY.z, { darkTowers });
  // lava moat around the mesa + river winding toward the viewer
  const rivers = [];
  const moat = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; moat.push([CITY.x + Math.cos(a) * 104, CITY.z + Math.sin(a) * 98]); }
  rivers.push(F.lavaRiver(scene, moat, { width: 16, seed: 1 }));
  rivers.push(F.lavaRiver(scene, [[60, -260], [110, -190], [120, -120], [80, -60], [100, 0], [140, 60]], { width: 12, seed: 2 }));
  rivers.push(F.lavaRiver(scene, [[-60, -250], [-130, -200], [-150, -120], [-110, -60], [-150, 10], [-200, 60]], { width: 10, seed: 3 }));
  // bridge: a ramp from the mesa top down to the valley floor toward the viewer
  const bridge = new THREE.Group(); scene.add(bridge);
  const bM = W.nature.envMat('brick', 0x5a3428), ang = Math.atan2(17, 80), L = Math.hypot(80, 17);
  const deck = W.nature.mesh(new THREE.BoxGeometry(12, 2.4, L), W.nature.envMat('tiles', 0x6a5a50)); deck.position.set(0, 8.3, CITY.z + 110); deck.rotation.x = ang; bridge.add(deck);
  for (let k = 0; k < 4; k++) { const zz = CITY.z + 80 + k * 18, yy = 17 - (zz - (CITY.z + 70)) * 17 / 80; bridge.add(W.at(W.nature.mesh(new THREE.BoxGeometry(12, Math.max(1, yy), 3.5), bM), 0, yy / 2 - 1, zz)); }
  const bfires = [];
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const zz = CITY.z + 76 + k * 13, yy = 17 - (zz - (CITY.z + 70)) * 17 / 80 + 2.2; const h = new THREE.Group(); h.position.set(s * 6.5, yy, zz); scene.add(h); bfires.push(W.fire(h, { n: 6, size: 1.2, h: 2.4, spread: 0.6, light: 0, seed: 200 + k * 2 + s })); const hl = W.haloSprite(0xff8a2a, 6); hl.position.copy(h.position); hl.position.y += 1.2; hl.material.opacity = 0.6; scene.add(hl); }
  // flanking dark mountains to frame the valley
  for (let i = 0; i < 7; i++) W.mountain(scene, -380 + i * 125, -470 - (i % 2) * 60, { h: 90 + (i % 3) * 30, w: 150, color: 0x4a3430, seed: 30 + i });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) W.mountain(scene, s * (230 + i * 70), -260 + i * 110, { h: 60 + i * 12, w: 120, color: 0x4a322c, seed: 50 + i + (s > 0 ? 5 : 0) });
  // lower town on the valley floor around the moat: many lit houses = a living capital
  const rt = W.nature.rand(17), roofM = W.nature.envMat('roof', 0x9a2a1a), wallA = W.nature.envMat('plaster', 0x8a5a40), wallB = W.nature.envMat('plaster', 0x6a4030), win = W.glowMat(0xffb050, 2.2);
  for (let i = 0; i < 150; i++) {
    const a = rt() * Math.PI * 2, rr = 118 + rt() * 70, hx = CITY.x + Math.cos(a) * rr, hz = CITY.z + Math.sin(a) * rr * 0.95;
    if (Math.abs(hx) < 10 && hz > CITY.z) continue;
    if (Math.hypot(hx - 40, hz + 340) < 150) continue;
    const hs = 2.4 + rt() * 2, hh = 3 + rt() * 4, ry = -a + (rt() - 0.5) * 0.4;
    scene.add(W.at(W.nature.mesh(new THREE.BoxGeometry(hs * 2, hh, hs * 1.6), rt() < 0.5 ? wallA : wallB), hx, hh / 2, hz, 0, ry, 0));
    const rf = W.nature.gableRoof(hs * 2, hs * 1.6, hs * 0.9, roofM, wallB); rf.position.set(hx, hh, hz); rf.rotation.y = ry; scene.add(rf);
    if (rt() < 0.75) scene.add(W.at(W.nature.mesh(new THREE.BoxGeometry(0.7, 1.1, 0.15), win), hx + Math.cos(ry + Math.PI / 2) * 0.01, hh * 0.45, hz, 0, ry, 0));
  }
  // sun glow + warm clouds
  const sun = W.haloSprite(0xffd090, 260); sun.position.set(-330, 90, -240); sun.material.opacity = night ? 0 : 0.55; scene.add(sun);
  if (night) nightSky(scene);
  for (let i = 0; i < 9; i++) { const c = W.nature.cloud(scene, { x: -360 + i * 90 + (i > 3 ? 60 : 0), y: 215 + (i % 3) * 30, z: -400 + (i % 2) * 40, s: 26 + (i % 3) * 8, seed: i + 2, opacity: 0.85 }); c.material = c.material.clone(); c.material.emissive.set(night ? 0x5a2a3a : 0xff9a6a); c.material.emissiveIntensity = night ? 0.35 : 0.45; }
  const embers = F.emberField(scene, { count: 600, area: 260, height: 90, x: 0, z: -120, size: 0.6, seed: 21 });
  return {
    vol, city, rivers, embers,
    update(t, heal = 0) { vol.update(t); city.update(t, heal); rivers.forEach((r) => r.update(t)); bfires.forEach((f, i) => f.update(t + i * 0.3, 1)); embers.update(t); },
  };
}

// the near ridge Ohm walks on (rocky mound + scattered rocks) centred at (x, z)
export function nearRidge(scene, { x = 0, z = 0, w = 70, d = 40, h = 3, color = 0x4a3a30 } = {}) {
  W.nature.mound(scene, { x, z, w, d, h, kind: 'rock', color, seed: 7 });
  const r = W.nature.rand(5);
  for (let i = 0; i < 18; i++) { const rk = W.nature.rockMesh(0x5a4a40, i + 3); const s = 0.8 + r() * 2.2; rk.scale.setScalar(s); rk.position.set(x + (r() - 0.5) * w * 0.9, h * 0.6, z + (r() - 0.5) * d * 0.8); if (Math.abs(rk.position.x - x) < 6) rk.position.x += 12; scene.add(rk); }
}

// tall rock cliff overlooking the valley; top at y = h, centred at (x, z)
export function overlook(scene, { x = 0, z = 60, h = 40, r = 26, seed = 4 } = {}) {
  const m = W.nature.rockPlatform(scene, { x, z, r, h, color: 0x5a463a, seed });
  W.nature.mound(scene, { x, z: z - 2, w: r * 1.6, d: r * 1.5, h: 1.2, y: h - 0.3, kind: 'rock', color: 0x5a4a3e, seed: seed + 2 });
  const rr = W.nature.rand(seed + 9);
  for (let i = 0; i < 10; i++) { const rk = W.nature.rockMesh(0x6a5648, i + 11); rk.scale.setScalar(0.8 + rr() * 1.8); const a = rr() * 6.28, d = r * (0.45 + rr() * 0.4); rk.position.set(x + Math.cos(a) * d, h + 0.4, z + Math.sin(a) * d); if (Math.abs(rk.position.x - x) < 7 && rk.position.z < z) continue; scene.add(rk); }
  return m;
}

// ---------- throne hall set (shots 9-17) ----------
export const BRAZIER_Z = -4, OHM_AT_BRAZIER = new THREE.Vector3(0, 0.49, -4 + 3.95);
export function hallSet(scene, lights, stage, { guards = true } = {}) {
  scene.background.set(0x1a0c08); scene.fog.color.set(0x2a140c); scene.fog.near = 40; scene.fog.far = 160;
  lights.key.color.set(0xffb070); lights.key.intensity = 0.9; lights.key.position.set(20, 40, 20);
  lights.hemi.intensity = 0.55; lights.hemi.color.set(0xffb080); lights.hemi.groundColor.set(0x2a0c06); lights.rim.intensity = 0.4; lights.fill.intensity = 0.3;
  stage.renderer.toneMappingExposure = 1.15;
  const H = F.throneHall(scene, {});
  const B = F.sacredBrazier(scene, { x: 0, z: BRAZIER_Z, s: 0.7 });
  const king = W.createKing('fire'); king.root.scale.setScalar(1.15); scene.add(king.root);
  const gs = [];
  if (guards) for (const zz of [-22, -14, 12, 20, 28]) for (const s of [-1, 1]) {
    const g = F.createFireGuard(gs.length); g.root.position.set(s * 4.6, 0, zz); g.root.rotation.y = -s * Math.PI / 2; scene.add(g.root); gs.push({ g, s, zz });
  }
  const embers = F.emberField(scene, { count: 400, area: 40, height: 28, z: 0, size: 0.16, seed: 31 });
  return { H, B, king, guards: gs, embers };
}
// king seated on the throne (pose + position)
export const SEAT = { hipL: [-1.5, 0, 0.12], hipR: [-1.5, 0, -0.12], kneeL: [1.45, 0, 0], kneeR: [1.45, 0, 0], shoulderL: [-0.35, 0, 0.18], shoulderR: [-0.35, 0, -0.18], elbowL: [-0.7, 0, 0], elbowR: [-0.7, 0, 0] };
export function seatKing(king) { king.root.position.set(0, 5.58, -35.2); king.root.rotation.y = 0; }
export const GUARD_IDLE = { shoulderR: [-0.35, 0, 0], elbowR: [-1.1, 0, 0], shoulderL: [0.1, 0, 0.08] };
// one-knee kneel (right knee down), hips dropped
export const KNEEL = { torso: [0.18, 0, 0], head: [0.3, 0, 0], hipL: [-1.45, 0, 0.06], kneeL: [1.5, 0, 0], hipR: [0.15, 0, -0.06], kneeR: [1.55, 0, 0], footR: [0.6, 0, 0], shoulderL: [-0.2, 0, 0.12], shoulderR: [-0.9, 0, -0.1], elbowR: [-0.9, 0, 0], hipsY: -1.25 };
// per-frame update of the hall set: braziers, sacred fire, embers, guard idle (kneel 0..1 per guard via kneelAt)
export function hallTick(S, A, t, { heal = 0, bk = 0, kneel = null } = {}) {
  S.H.update(t); S.B.update(t, heal, bk); S.embers.update(t, 1);
  S.guards.forEach(({ g, s, zz }, i) => {
    const kn = kneel ? kneel(i, zz, s) : 0;
    g.setPose(A.addPose(A.blendPose(GUARD_IDLE, KNEEL, kn), A.idle(t + i * 0.7, 0.5 * (1 - kn))));
    if (g.setExpression) g.setExpression('stern', false);
  });
}

// night sky: stars on a far upper dome + a pale moon (fog-free so they read through the haze)
export function nightSky(scene, { n = 1400, cx = 0, cz = -60, R = 400, seed = 12 } = {}) {
  const r = W.nature.rand(seed), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = r() * Math.PI * 2, el = Math.asin(0.08 + r() * 0.92) ;
    pos.set([cx + Math.cos(th) * Math.cos(el) * R, 30 + Math.sin(el) * R * 0.7, cz + Math.sin(th) * Math.cos(el) * R], i * 3);
    const b = 0.35 + Math.pow(r(), 3) * 0.9; col.set([b * 0.85, b * 0.9, b], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.3, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  scene.add(pts);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 20), new THREE.MeshBasicMaterial({ color: 0xe8e4ff, fog: false, toneMapped: false })); moon.position.set(150, 260, -300); scene.add(moon);
  const mh = W.haloSprite(0xb0b8ff, 90); mh.material.opacity = 0.35; mh.material.fog = false; mh.position.copy(moon.position); scene.add(mh);
  return { pts, moon };
}
// the long rocky ridge north of the city where the red-eyed army appears (plateau at y=h for |x| < ~0.55 w/2)
export const RIDGE = { z: 58, h: 46, w: 420 };
export function armyRidge(scene) {
  W.nature.mound(scene, { x: 0, z: RIDGE.z, w: RIDGE.w, d: 64, h: RIDGE.h, kind: 'rock', color: 0x3a2e2a, seed: 19 });
  const r = W.nature.rand(23);
  for (let i = 0; i < 26; i++) { const rk = W.nature.rockMesh(0x4a3c34, i + 40); rk.scale.setScalar(1.1 + r() * 1.8); let rx = (r() - 0.5) * 240; if (Math.abs(rx) < 14) rx += 28 * Math.sign(rx || 1); rk.position.set(rx, RIDGE.h - 1, RIDGE.z - 27 + r() * 5); scene.add(rk); }
}
// the hooded leader: the hood (last 5 head parts of createHooded) hangs on a pivot so it can be pushed back;
// silver hair underneath (seen only from behind - the face is not revealed this episode)
export function createMaster() {
  const c = W.createHooded(), head = c.joints.head, kids = head.children.slice(-5);
  head.children.forEach((o) => { if (!kids.includes(o) && o.isMesh && !Array.isArray(o.material) && o.material.color && o.material.color.getHex() === 0x0e0a12) o.material = W.nature.envMat('fabric', 0xc8c8d4); });
  const piv = new THREE.Group(); piv.position.set(0, 1.4, -0.95); head.add(piv);
  kids.forEach((k) => { head.remove(k); k.position.sub(piv.position); piv.add(k); });
  c.hood = piv; return c;
}
// palace wall-walk where Ohm stands at night (front wall, facing the ridge)
export const WALLTOP = new THREE.Vector3(0, 26.5, -115.4);
