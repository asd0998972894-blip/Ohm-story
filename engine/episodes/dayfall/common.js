// Shared set for the Dayfall episode: the town street (gate -> notice board -> clock tower),
// time-of-day lighting, and helpers used by every shot.
import * as THREE from 'three';
import * as T from '../../lib/town.js';
import * as N from '../../lib/nature.js';
import { createNPC } from '../../lib/npc.js';

export const GATE_Z = 60, BOARD_Z = -20, TOWER_Z = -150, STREET_HALF = 16;
export const RULES = [
  ['ห้ามพูดคำว่า "พรุ่งนี้"', 'ไม่ว่าจะพูดกับใครก็ตาม'],
  ['ห้ามถามเวลา', 'หลังพระอาทิตย์ตก'],
  ['หากนาฬิกาทุกเรือนหยุดพร้อมกัน', 'ให้รีบกลับเข้าบ้าน', 'และปิดประตูทันที'],
  ['หากมีใครถามว่า', '"วันนี้วันอะไร" ห้ามตอบเด็ดขาด'],
];

// time-of-day looks. sunDir points from the scene toward the sun/moon.
export const TOD = {
  sunset:  { top: 0x2c3c7a, horizon: 0xff9a5a, ground: 0x3a2a24, sunDir: [0.12, 0.07, -1], sunColor: 0xffd0a0, glow: 0.9, fog: [0xc98a68, 0.0045],
             key: [0xffb070, 3.2], hemi: [0x9aa8e0, 0x4a3020, 0.9], fill: [0x6a4a6a, 0.5], rim: [0xffc8a0, 0.9, [10, 12, 40]], exposure: 1.05, tint: [1.05, 0.98, 0.93], lit: 0.35, lampK: 0.4 },
  dusk:    { top: 0x141c48, horizon: 0xb8665a, ground: 0x221a1c, sunDir: [0.1, 0.01, -1], sunColor: 0xff8a60, glow: 0.6, fog: [0x5a4458, 0.006],
             key: [0xff8a60, 1.4], hemi: [0x6a7ac0, 0x2a1a18, 0.7], fill: [0x3a3060, 0.5], rim: [0x8a9aff, 0.6, [10, 12, 40]], exposure: 1.1, tint: [1.0, 0.97, 1.02], lit: 0.6, lampK: 1 },
  night:   { top: 0x03060f, horizon: 0x16223c, ground: 0x0a0a10, sunDir: [-0.25, 0.32, -1], sunColor: 0xcfdcff, glow: 0.35, sunSize: 0.9992, fog: [0x101a2c, 0.0075],
             key: [0x9ab4ff, 0.9], hemi: [0x5a6a9a, 0x0a0a12, 0.45], fill: [0x2a3050, 0.4], rim: [0x6a8aff, 0.7, [10, 12, 40]], exposure: 1.25, tint: [0.96, 0.99, 1.07], lit: 0.55, lampK: 1 },
  frozen:  { top: 0x04070f, horizon: 0x1a2436, ground: 0x0a0a10, sunDir: [-0.25, 0.32, -1], sunColor: 0xdfe8ff, glow: 0.3, sunSize: 0.9992, fog: [0x1a2232, 0.011],
             key: [0xb0c4ff, 1.0], hemi: [0x6a7890, 0x0a0a12, 0.5], fill: [0x303848, 0.45], rim: [0x8aa0ff, 0.9, [10, 12, 40]], exposure: 1.2, tint: [0.9, 0.98, 1.12], lit: 0.08, lampK: 0.75 },
  dawn:    { top: 0x4a6ab0, horizon: 0xffc890, ground: 0x4a3a30, sunDir: [-0.1, 0.06, 1], sunColor: 0xfff0d0, glow: 0.9, fog: [0xe8c0a0, 0.004],
             key: [0xffd0a0, 2.8], hemi: [0xb0c8ff, 0x5a4a3a, 1.0], fill: [0x8a7a8a, 0.5], rim: [0xffe0c0, 0.8, [10, 12, -40]], exposure: 1.05, tint: [1.04, 1.0, 0.96], lit: 0.1, lampK: 0 },
  morning: { top: 0x4a86d8, horizon: 0xcfe4ff, ground: 0x5a5040, sunDir: [-0.35, 0.35, 0.8], sunColor: 0xfff4e0, glow: 0.7, fog: [0xc8d8ea, 0.003],
             key: [0xfff0d8, 3.0], hemi: [0xbfdcff, 0x6a5a40, 1.1], fill: [0x9aaac0, 0.5], rim: [0xffffff, 0.6, [10, 12, -40]], exposure: 1.0, tint: [1.02, 1.0, 0.98], lit: 0.05, lampK: 0 },
};

export function applyTOD(ctx, name) {
  const L = TOD[name], { scene, stage, lights } = ctx;
  N.sky(scene, { top: L.top, horizon: L.horizon, ground: L.ground, sunDir: L.sunDir, sunColor: L.sunColor, glow: L.glow, sunSize: L.sunSize ?? 0.9965 });
  scene.fog = new THREE.FogExp2(L.fog[0], L.fog[1]);
  const sd = new THREE.Vector3(...L.sunDir).normalize();
  lights.key.color.set(L.key[0]); lights.key.intensity = L.key[1];
  lights.key.position.copy(sd.clone().multiplyScalar(120)).add(new THREE.Vector3(0, 20, 0));
  Object.assign(lights.key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 });
  lights.key.shadow.mapSize.set(2048, 2048); lights.key.shadow.bias = -0.0006;
  lights.key.shadow.camera.updateProjectionMatrix();
  lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2];
  lights.fill.color.set(L.fill[0]); lights.fill.intensity = L.fill[1];
  lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1]; lights.rim.position.set(...L.rim[2]);
  stage.renderer.toneMappingExposure = L.exposure;
  stage.grade.uniforms.tint.value.set(...L.tint);
  T.MATS.glassLit().emissiveIntensity = 1.6 * (L.lit > 0.2 ? 1 : 0.4);
  T.MATS.lampGlow().emissiveIntensity = 3 * L.lampK;
  return L;
}
// move the shadow camera to follow the action (shadows only cover a 120-unit box)
export function shadowFocus(lights, x, z, L) {
  const sd = new THREE.Vector3(...L.sunDir).normalize();
  lights.key.position.set(x, 20, z).add(sd.multiplyScalar(120));
  lights.key.target.position.set(x, 0, z); lights.key.target.updateMatrixWorld();
}

// the town street. lampLights: z values of lamps that get a real PointLight (keep it to ~4 for speed)
export async function buildTown(ctx, { tod = 'sunset', lampLights = [], skipLeft = [], skipRight = [], board = true, gate = true, tower = true, lampColor = 0xffb860, lampIntensity = 60 } = {}) {
  await T.loadFonts();
  const L = applyTOD(ctx, tod);
  const { scene } = ctx, B = new T.Batcher();
  T.street(scene, B, { length: 320, z: -60 });
  T.streetRow(B, { side: -1, z0: -132, z1: 52, seed: 3, lit: L.lit, skip: skipLeft });
  T.streetRow(B, { side: 1, z0: -132, z1: 52, seed: 8, lit: L.lit, skip: skipRight });
  // back row of taller roofs for a skyline beyond the street
  T.streetRow(B, { side: -1, z0: -150, z1: 40, streetHalf: 40, seed: 21, lit: L.lit * 0.5 });
  T.streetRow(B, { side: 1, z0: -150, z1: 40, streetHalf: 40, seed: 34, lit: L.lit * 0.5 });
  const out = { B, L };
  if (tower) {
    // a small square at the end of the street with the clock tower in it
    out.tower = T.clockTower(scene, B, { x: 0, z: TOWER_Z, w: 14, h: 64 });
    T.house(B, { x: -24, z: TOWER_Z - 6, w: 20, d: 16, floors: 3, seed: 51, lit: L.lit });
    T.house(B, { x: 24, z: TOWER_Z - 6, w: 20, d: 16, floors: 3, seed: 52, lit: L.lit });
  }
  if (board) out.board = T.noticeBoard(scene, B, { x: 0, z: BOARD_Z, title: 'ประกาศ', subtitle: 'กฎของเมืองเดย์ฟอลล์', rules: RULES });
  if (gate) out.gate = T.townGate(scene, B, { z: GATE_Z });
  out.lamps = [];
  for (let z = -120; z <= 50; z += 34) for (const s of [-1, 1]) {
    const zz = z + (s > 0 ? 17 : 0);
    out.lamps.push(T.lampPost(scene, B, s * 11.5, zz, { light: lampLights.some((lz) => Math.abs(lz - zz) < 9) && L.lampK > 0, color: lampColor, intensity: lampIntensity * L.lampK }));
  }
  B.flush(scene);
  return out;
}

// townspeople. spec: [preset, x, z, ry, seed?]
export function people(scene, spec) {
  return spec.map(([preset, x, z, ry = 0, seed = 1, extra = {}]) => {
    const p = createNPC({ preset, seed, ...extra }); p.root.position.set(x, 0, z); p.root.rotation.y = ry; scene.add(p.root);
    p.setPose({}); return p;
  });
}

// the frozen crowd standing in the street at night (same positions in every night shot)
export const FROZEN_CROWD = [
  ['townMan', -4, -30, 0.3, 1], ['townWoman', 3, -34, -0.4, 2], ['farmer', -7, -44, 0.1, 3], ['lady', 6, -46, -0.2, 4],
  ['baker', 0, -52, 0.0, 5], ['child', -2.5, -40, 0.5, 6], ['townMan', 8, -58, -0.6, 7, { top: 0x5a6a8a, cap: 0x2a2a30 }],
  ['townWoman', -6, -62, 0.4, 8, { dress: 0x3a4a3a, top: 0x9a8a6a }], ['farmer', 2, -70, 0.2, 9, { top: 0x6a7a5a }], ['lady', -3, -78, 0, 10, { dress: 0x5a2a2a }],
  ['townMan', 5, -86, -0.3, 11, { top: 0x8a6a5a }], ['child', 7.5, -38, -0.8, 12, { top: 0x8a3a3a }], ['townMan', -9, -24, 0.9, 13, { top: 0x4a5a3a }],
];
// a pose that looks like "standing stiff, looking up at the tower"
export const STIFF = { head: [-0.28, 0, 0], shoulderL: [0, 0, 0.05], shoulderR: [0, 0, -0.05] };

// ---------- shared helpers for shots ----------
// blend two time-of-day looks on an existing sky (k = 0..1); call every frame for sunsets / time-lapses
export function blendTOD(ctx, sky, a, b, k) {
  const A = TOD[a], Bt = TOD[b], { scene, stage, lights } = ctx, u = sky.material.uniforms;
  const c = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), k);
  u.top.value.copy(c(A.top, Bt.top)); u.horizon.value.copy(c(A.horizon, Bt.horizon)); u.ground.value.copy(c(A.ground, Bt.ground));
  u.sunColor.value.copy(c(A.sunColor, Bt.sunColor)); u.glow.value = A.glow + (Bt.glow - A.glow) * k;
  u.sunDir.value.set(...A.sunDir).normalize().lerp(new THREE.Vector3(...Bt.sunDir).normalize(), k).normalize();
  scene.fog.color.copy(c(A.fog[0], Bt.fog[0])); scene.fog.density = A.fog[1] + (Bt.fog[1] - A.fog[1]) * k;
  lights.key.color.copy(c(A.key[0], Bt.key[0])); lights.key.intensity = A.key[1] + (Bt.key[1] - A.key[1]) * k;
  lights.hemi.color.copy(c(A.hemi[0], Bt.hemi[0])); lights.hemi.groundColor.copy(c(A.hemi[1], Bt.hemi[1])); lights.hemi.intensity = A.hemi[2] + (Bt.hemi[2] - A.hemi[2]) * k;
  lights.fill.color.copy(c(A.fill[0], Bt.fill[0])); lights.fill.intensity = A.fill[1] + (Bt.fill[1] - A.fill[1]) * k;
  stage.renderer.toneMappingExposure = A.exposure + (Bt.exposure - A.exposure) * k;
  stage.grade.uniforms.tint.value.set(...A.tint.map((v, i) => v + (Bt.tint[i] - v) * k));
  T.MATS.lampGlow().emissiveIntensity = 3 * (A.lampK + (Bt.lampK - A.lampK) * k);
}
export function findSky(scene) { return scene.children.find((o) => o.isMesh && o.material?.uniforms?.sunDir); }

// camera from keyframes [[t, pos, look, fov]] with easing + a little handheld life
export function camTrack(camera, A, keys, t, shake = 1) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, p0, l0, f0 = 35] = keys[i], [t1, p1, l1, f1 = 35] = keys[Math.min(i + 1, keys.length - 1)];
  const k = t1 > t0 ? A.progress(t, t0, t1, A.ease.inOut) : 0;
  const L = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  const p = L(p0, p1), l = L(l0, l1);
  p[0] += Math.sin(t * 0.9) * 0.05 * shake; p[1] += Math.sin(t * 1.3 + 1) * 0.04 * shake;
  camera.position.set(...p); camera.fov = f0 + (f1 - f0) * k; camera.updateProjectionMatrix(); camera.lookAt(...l);
  camera.rotation.z += Math.sin(t * 1.1) * 0.003 * shake;
}

// poses used in this episode
export const SIT = { hipL: [-1.55, 0, 0.05], hipR: [-1.55, 0, -0.05], kneeL: [1.55, 0, 0], kneeR: [1.55, 0, 0], hipsY: -0.85,
  shoulderL: [-0.75, 0, 0.1], shoulderR: [-0.75, 0, -0.1], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0] };
export const SHRUG = { shoulderL: [-0.3, 0, 0.7], shoulderR: [-0.3, 0, -0.7], elbowL: [-1.4, 0.4, 0], elbowR: [-1.4, -0.4, 0], head: [0, 0, 0.12], torso: [0, 0, 0] };
export const LEAN_WHISPER = { torso: [0.24, 0, 0], head: [0.1, 0, 0], shoulderL: [0.1, 0, 0.05], shoulderR: [-0.9, 0, -0.2], elbowR: [-1.6, 0, 0] };
// soft warm fill on a face (motivated by a nearby lamp / window); move it near the camera each frame
export function faceLight(scene, { color = 0xffc890, intensity = 18, distance = 14 } = {}) {
  const l = new THREE.PointLight(color, intensity, distance, 1.6); scene.add(l); return l;
}
