// Spin Battle EP2 (@ก้าว vs เรด): things every shot of this episode shares, so the look stays the same from shot to shot.
// Results come from episodes/2026-12-17_spin_battle_ep2/roll.json (copied here because shots cannot read JSON files).
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { ARENA_TOP } from '../../lib/arena.js';
import { POSES } from '../../lib/actions.js';
import { WHEELS_V2, isRare } from '../../lib/gacha.js';
import * as F from '../../lib/forms.js';

export const KAO_COLOR = VIEWER_ACCENTS.cyan, RED_COLOR = 0xe8343c;
// same layout as EP1: Kao at +z facing -z (toward Red), Red at -z facing +z. The fight starts from here too.
export const KAO_AT = new THREE.Vector3(0, ARENA_TOP, 9), RED_AT = new THREE.Vector3(0, ARENA_TOP, -9);
export const GOBLIN_SCALE = 0.88;

// wheel results: index = slot in WHEELS_V2[w].slots (Red's last wheel is the rare-only "guarantee" face)
export const PITY_SLOTS = WHEELS_V2[4].slots.filter(isRare);
export const PICKS = {
  kao: [1, 6, 6, 8, 3].map((index, w) => ({ w, index, slot: WHEELS_V2[w].slots[index] })),
  red: [2, 3, 0, 0].map((index, w) => ({ w, index, slot: WHEELS_V2[w].slots[index] }))
    .concat([{ w: 4, pity: true, index: PITY_SLOTS.findIndex((s) => s.label === 'เรียกอุกกาบาต'), slot: WHEELS_V2[4].slots[8] }]),
};
export const MAX_HP = { kao: 145, red: 196 };

// ---- lighting for the dusk arena: warm key from the front-left (faces), cool rim from the sunset behind
export function arenaLights(lights, stage) {
  // (same as EP1)
  lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-9, 15, -12);
  Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
  lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 1.9; lights.rim.position.set(10, 11, 14);
  lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.0;
  lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.55;
  stage.renderer.toneMappingExposure = 1.1;
}

// ---- the two fighters with every part already built (all hidden: each shot decides when parts appear)
export function buildCast(scene, { phoenixHome = null, phoenixScale = 1.6, chickenAt = [-1.5, 0, 2.6] } = {}) {
  const kao = createViewer({ name: '@ก้าว', accent: KAO_COLOR }); kao.root.position.copy(KAO_AT); kao.root.rotation.y = Math.PI; scene.add(kao.root);
  const red = createRival(); red.root.position.copy(RED_AT); scene.add(red.root);
  const kit = {
    kao: {
      race: F.goblinKit(kao), weapon: F.spearKit(kao, 'R', { glow: KAO_COLOR }), pet: F.phoenixKit(scene, kao, { side: 1, home: phoenixHome, scale: phoenixScale }),
      aura: F.createAura(scene, kao, { seed: 4 }), burst: F.createBurst(scene, { seed: 3 }), shout: F.createShout(scene, { color: KAO_COLOR }),
    },
    red: {
      race: F.slimeKit(scene, red), weapon: F.bananaKit(red, 'R'), pet: F.chickenKit(red, { pos: chickenAt }), rocks: F.rockOrbitKit(red),
      aura: F.createAura(scene, red, { seed: 8 }), burst: F.createBurst(scene, { seed: 5 }),
    },
  };
  return { kao, red, kit };
}

// ---- poses used across the episode (partial: joints left out stay at 0, or come from the base pose they are merged into)
export const P = {
  ...POSES,
  // wheel swipes (EP1): Kao's wheel is on his left, Red's on his right
  reachL: { torso: [0, 0.45, 0], head: [0, 0.35, 0], shoulderL: [-1.5, 0, 0.75], elbowL: [-0.25, 0, 0] },
  swipeL: { torso: [0.05, -0.15, 0], head: [0, 0.3, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-0.1, 0, 0] },
  reachR: { torso: [0, -0.45, 0], head: [0, -0.35, 0], shoulderR: [-1.5, 0, -0.75], elbowR: [-0.25, 0, 0] },
  swipeR: { torso: [0.05, 0.15, 0], head: [0, -0.3, 0], shoulderR: [0.35, 0, -0.35], elbowR: [-0.1, 0, 0] },
  handsOut: { shoulderL: [-1.35, 0, 0.35], elbowL: [-0.5, 0, 0], shoulderR: [-1.35, 0, -0.35], elbowR: [-0.5, 0, 0], head: [0.15, 0, 0], torso: [0.05, 0, 0] },
  spearUp: { shoulderR: [-0.9, 0, -0.35], elbowR: [-1.9, 0, 0] },                               // spear held upright
  spearHigh: { shoulderR: [-2.9, 0, -0.25], elbowR: [-0.1, 0, 0], head: [-0.25, 0, 0] },        // spear raised to the sky
  shout: { torso: [0.25, 0, 0], head: [-0.25, 0, 0], shoulderL: [0.35, 0, 0.75], elbowL: [-0.3, 0, 0], shoulderR: [0.35, 0, -0.75], elbowR: [-0.3, 0, 0], hipL: [-0.4, 0, 0.15], kneeL: [0.4, 0, 0], hipR: [0.25, 0, -0.15], hipsY: -0.25 },
  bananaLook: { shoulderR: [-1.3, 0.2, -0.15], elbowR: [-0.9, 0, 0], head: [0.15, -0.25, 0.1] },  // holds the banana up and stares at it
  bananaRest: { shoulderR: [-0.55, 0, -0.2], elbowR: [-1.2, 0, 0] },
  flex: { shoulderL: [-0.2, 0, 1.45], elbowL: [-1.9, 0, 0], shoulderR: [-0.2, 0, -1.45], elbowR: [-1.9, 0, 0], head: [-0.1, 0, 0], torso: [-0.05, 0, 0] },
  hop: { hipL: [-0.5, 0, 0.1], kneeL: [0.9, 0, 0], hipR: [-0.5, 0, -0.1], kneeR: [0.9, 0, 0], shoulderL: [-0.4, 0, 0.7], shoulderR: [-0.4, 0, -0.7], hipsY: -0.3 },
};
export const merge = (...ps) => Object.assign({}, ...ps.map((p) => (typeof p === 'string' ? P[p] : p)));
// pose track helper: entries [t, pose] -> sorted, duplicates dropped, names resolved
export function track(entries) {
  const tr = entries.map(([t, p]) => [t, typeof p === 'string' ? P[p] : p]).sort((a, b) => a[0] - b[0]);
  return tr.filter((e, i) => i === 0 || e[0] > tr[i - 1][0] + 1e-3);
}

// ---- keyframes: keys = [[t, [..values]], ...], eased between
export function kf(t, keys, e = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1];
    if (t <= t1) { const k = e((t - t0) / Math.max(1e-6, t1 - t0)); return a.map((v, j) => v + (b[j] - v) * k); }
  }
  return keys[keys.length - 1][1];
}
// most recent key at or before t (for expressions): keys = [[t, value], ...]
export function stepAt(t, keys) { let v = keys[0][1]; for (const [tk, val] of keys) if (t >= tk) v = val; return v; }

// ---- a spotlight from above: soft cone + floor disc + a point light on the face. set(pos, k) with k = 0..1
export function spotBeam(scene, color) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 3.2, 22, 32, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(m); const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; scene.add(disc);
  const light = new THREE.PointLight(color, 0, 14, 1.4); scene.add(light);
  return { set(pos, k) { m.position.set(pos.x, 11 + ARENA_TOP, pos.z); m.material.opacity = 0.1 * k; disc.position.set(pos.x, ARENA_TOP + 0.03, pos.z); disc.material.opacity = 0.22 * k; light.position.set(pos.x, 9, pos.z + (pos.z > 0 ? -1.5 : 1.5)); light.intensity = 5 * k; }, beam: m, disc, light };
}
