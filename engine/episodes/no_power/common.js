// Shared world for episode "เด็กไร้พลัง" (no_power): one city layout used by all 26 shots, so every
// shot shows the same street, plaza and crystal. Shots import this file and only add their own action.
//
// World map (units ~ metres, Ohm is 5.7 tall):
//   street along z from +60 to -78 (x = 0 centre, sidewalks |x| 11.4..15, buildings from |x| = 15)
//   plaza centre PLAZA = [0, -104], radius 26, stepped pedestal (3 steps) + the power crystal
//   the queue for the crystal runs along x = 0 on the street side (+z) of the pedestal
import * as THREE from 'three';
import * as C from '../../lib/city.js';
import * as F from '../../lib/fx.js';
import * as N from '../../lib/nature.js';
import * as A from '../../lib/actions.js';
import { createNPC, randomNPC, NPC_PRESETS } from '../../lib/npc.js';
export { THREE, C, F, N, A, createNPC, randomNPC, NPC_PRESETS };

export const PLAZA = [0, -104];
export const CRYSTAL_H = 15;
export const GOLDEN_SUN = [0.55, 0.16, 0.85];          // warm low sun from behind the street, lights faces in the plaza
export const COL = { cyan: 0x6fd8ff, fire: 0xff8a3a, sky: 0xdff6ff, volt: 0xb46cff, nul: 0x8a7cff };
// queue spots (z) in front of the pedestal, first = next to touch
export const TOUCH = [0, -100.4];                       // where a teen stands to touch the crystal (on the pedestal top)
export const QUEUE_Z = [-93.2, -90.8, -88.4, -86.0, -83.6];

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Height of the pedestal steps at distance r from the plaza centre (smooth, so walking up looks like stepping). */
export function stepY(r) {
  return 0.7 * ss(9.15, 8.85, r) + 0.7 * ss(7.55, 7.25, r) + 0.7 * ss(5.95, 5.65, r) + 0.6 * ss(4.95, 4.65, r);
}
export const plazaR = (x, z) => Math.hypot(x - PLAZA[0], z - PLAZA[1]);

/**
 * Build the city. preset: dusk | golden | night. Returns { atmo, crystal, pz, rows, tick(t) }.
 * lampFocus / plazaFocus: which lamps get real light (the nearest ones), the rest only glow.
 */
export function buildCity(ctx, { preset = 'dusk', sunDir, shadowCenter = [0, 0, -10], shadowSize = 40, lampFocus = [0, 0], lampLights = 4,
  plazaLights = 3, plazaFocus = [0, -90], plaza = true, strings = true, skyline = true, crystalColor = COL.cyan } = {}) {
  const { scene, stage, lights, lib } = ctx;
  if (preset === 'golden' && !sunDir) sunDir = GOLDEN_SUN;
  const atmo = C.cityAtmosphere(stage, lights, { preset, sunDir, shadowCenter, shadowSize });
  const batch = C.createBatch();
  C.cobbleStreet(scene, { zFrom: 62, zTo: -78 });
  const rows = {
    R: C.cityRow(batch, scene, { side: 1, x: 15, zFrom: 58, zTo: -76, seed: 3, gapAt: [[-20, -28]] }),
    L: C.cityRow(batch, scene, { side: -1, x: 15, zFrom: 58, zTo: -76, seed: 9, gapAt: [[12, 4]] }),
  };
  let crystal = null, pz = null;
  if (plaza) {
    pz = C.plaza(batch, scene, { center: PLAZA, radius: 26 });
    const r = lib.rng(5);
    for (let a = 0.62; a < Math.PI * 2 - 0.6; a += 0.43) {
      const R = 37, fx = Math.sin(a), fz = Math.cos(a), grand = Math.abs(a - Math.PI) < 0.25;
      C.cityBuilding(batch, scene, {
        x: PLAZA[0] + fx * R, z: PLAZA[1] + fz * R, rotY: Math.atan2(-fx, -fz),
        bays: grand ? 4 : 3, floors: grand ? 7 : 4 + Math.floor(r() * 3), depth: 16,
        style: grand ? 'stone' : ['plaster', 'brick', 'stone'][Math.floor(r() * 3)],
        tint: [0xffffff, 0xf3d9c0, 0xd9e8e2, 0xf2cfc4, 0xe6dcc0][Math.floor(r() * 5)],
        seed: 400 + Math.floor(a * 100), zone: 'plaza', sign: grand ? 'ACADEMY' : undefined,
      });
    }
    crystal = C.powerCrystal(scene, { position: [PLAZA[0], pz.top, PLAZA[1]], height: CRYSTAL_H, color: crystalColor });
    const pl = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; pl.push([PLAZA[0] + Math.sin(a) * 19, PLAZA[1] + Math.cos(a) * 19]); }
    C.streetLamps(batch, scene, { positions: pl, lights: plazaLights, focus: plazaFocus, zone: 'plaza' });
    const treePos = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.52; if (Math.cos(a) > 0.8) continue; treePos.push([PLAZA[0] + Math.sin(a) * 15, PLAZA[1] + Math.cos(a) * 15]); }
    N.forest(scene, { positions: treePos, seed: 11, kind: 'broadleaf', leaf: 0x3f6a2c, leafVary: 0x7a9a3a, variants: 3, scale: [0.9, 1.1] });
  }
  const lampPos = []; for (let z = 52; z > -76; z -= 17) { lampPos.push([12.3, z]); lampPos.push([-12.3, z - 8.5]); }
  C.streetLamps(batch, scene, { positions: lampPos, lights: lampLights, focus: lampFocus });
  if (strings) { const spans = []; for (let z = 46; z > -72; z -= 13) spans.push([[-14.6, 16.5, z], [14.6, 16.5, z - 6.5]]); C.stringLights(scene, { spans, bulbs: 20, sag: 1.8 }); }
  if (skyline) C.skyline(scene, { center: [0, -60], radius: [95, 190], count: 90 });
  batch.flush(scene);
  return { atmo, crystal, pz, rows, tick(t) { atmo.update(t); crystal?.update(t); N.tick(t); } };
}

/** Aim the camera, add shake, then tick the effects (must run before effect updates each frame). */
export function cam(ctx, t, pos, look, fov = 40, shake = 0, roll = 0) {
  const { camera } = ctx;
  camera.position.set(...pos); camera.fov = fov; camera.updateProjectionMatrix();
  camera.lookAt(...look);
  if (roll) camera.rotation.z += roll;
  if (shake) F.shake(camera, t, shake);
  camera.updateMatrixWorld();
  F.fxTick(t, camera);
}
/** Lerp two [x,y,z] arrays. */
export const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** World position of Ohm's hand (Ohm has no handWorld helper). */
export function ohmHand(ohm, side = 'R', v = new THREE.Vector3()) {
  ohm.root.updateMatrixWorld(true);
  return ohm.joints['elbow' + side].localToWorld(v.set(0, -1.15, 0));
}

/** Superman flight: body horizontal, head pointing along dir. center = middle of the body. */
export function placeFlyer(npc, center, dir, { bank = 0 } = {}) {
  const d = new THREE.Vector3(...(dir.isVector3 ? dir.toArray() : dir)); d.y = 0; d.normalize();
  npc.root.rotation.set(Math.PI / 2 - 0.12, 0, bank);
  npc.root.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.atan2(d.x, d.z));
  const c = center.isVector3 ? center : new THREE.Vector3(...center);
  npc.root.position.copy(c).addScaledVector(d, -npc.height * 0.5);
  npc.setPose(A.POSES.fly);
}

/** A few random townspeople. place(i) -> { pos:[x,y,z], rotY } */
export function crowd(scene, n, seed, place, extra = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const npc = createNPC(randomNPC(seed + i, extra)); const p = place(i);
    npc.root.position.set(...p.pos); npc.root.rotation.y = p.rotY ?? 0; scene.add(npc.root);
    npc.base = { pos: [...p.pos], rotY: p.rotY ?? 0 }; out.push(npc);
  }
  return out;
}
/** Turn toward a point (yaw only). */
export const yawTo = (from, to) => Math.atan2(to[0] - from[0], to[2] - from[2]);

/** Lights flicker: from -> to around t0 (deterministic on/off stutter for dur seconds). */
export function flick(t, t0, from, to, dur = 0.35, seed = 1) {
  if (t < t0) return from;
  if (t > t0 + dur) return to;
  return hash(Math.floor((t - t0) * 24) + seed * 13) > 0.45 ? to : from;
}
export const hash01 = hash;

// extra poses for this episode
export const POSE = {
  // sitting on the kerb, knees up, forearms on knees, head down
  sitCurb: { torso: [0.35, 0, 0], head: [0.45, 0, 0], hipL: [-2.0, 0, 0.12], hipR: [-2.0, 0, -0.12], kneeL: [2.15, 0, 0], kneeR: [2.15, 0, 0],
    shoulderL: [-0.95, 0, 0.12], shoulderR: [-0.95, 0, -0.12], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0], hipsY: -1.5 },
  // open hand pushed forward at chest height (the nullify gesture)
  openHand: { torso: [0.04, 0.12, 0], head: [-0.03, 0, 0], shoulderR: [-1.5, 0.1, -0.05], elbowR: [-0.15, 0, 0], shoulderL: [0.1, 0, 0.12], hipL: [-0.25, 0, 0.06], kneeL: [0.2, 0, 0], hipR: [0.2, 0, -0.06], hipsY: -0.06 },
  // arm raised to the crystal, palm flat on it
  palmOn: { torso: [0.05, 0, 0], head: [-0.12, 0, 0], shoulderR: [-1.75, 0.05, -0.05], elbowR: [-0.25, 0, 0], shoulderL: [0.05, 0, 0.08] },
  // fallen / landed hard
  landed: { torso: [0.3, 0, 0], head: [-0.2, 0, 0], hipL: [-0.9, 0, 0.12], kneeL: [1.3, 0, 0], hipR: [-0.5, 0, -0.12], kneeR: [1.0, 0, 0], shoulderL: [-0.6, 0, 0.5], shoulderR: [-0.6, 0, -0.5], hipsY: -0.7 },
  // panic: arms thrown out in front, fire pouring from both hands
  panicFire: { torso: [-0.15, 0, 0], head: [-0.1, 0, 0], shoulderL: [-1.35, 0, 0.45], shoulderR: [-1.35, 0, -0.45], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], hipL: [0.25, 0, 0.12], hipR: [-0.15, 0, -0.12], kneeL: [0.25, 0, 0], hipsY: -0.08 },
  // wind push with both hands (Skye)
  pushBoth: { torso: [0.08, 0, 0], shoulderL: [-1.5, 0, 0.1], shoulderR: [-1.5, 0, -0.1], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0] },
  // lightning blast: right arm straight out
  blastR: { torso: [0.05, 0.3, 0], head: [0, -0.25, 0], shoulderR: [-1.55, 0, -0.05], elbowR: [-0.05, 0, 0], shoulderL: [-0.4, 0, 0.35], elbowL: [-1.0, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.3, 0, 0], hipR: [0.3, 0, -0.12], hipsY: -0.15 },
  // run away
  shield: { torso: [-0.1, 0, 0], head: [0.1, 0, 0], shoulderL: [-1.6, 0.5, 0.3], elbowL: [-1.5, 0, 0], shoulderR: [-0.6, 0, -0.3], elbowR: [-0.8, 0, 0] },
};

/** Townspeople standing round the plaza edge, facing the crystal (gap left open for the queue at +z). */
export function plazaCrowd(scene, { n = 12, seed = 200, rMin = 16.5, rMax = 21, skip = 0.6 } = {}) {
  return crowd(scene, n, seed, (i) => {
    const a = skip + ((i + 0.5) / n) * (Math.PI * 2 - 2 * skip);
    const r = rMin + hash(i + seed) * (rMax - rMin);
    const pos = [PLAZA[0] + Math.sin(a) * r, 0, PLAZA[1] + Math.cos(a) * r];
    return { pos, rotY: yawTo(pos, [PLAZA[0], 0, PLAZA[1]]) };
  });
}
/** Idle a crowd: each person gets a pose name + face from the lists (cycled), plus breathing/blinks. */
export function idleCrowd(list, t, { poses = ['relaxed'], faces = ['neutral'], laugh = false } = {}) {
  list.forEach((n, i) => {
    const p = A.POSES[poses[i % poses.length]] || {};
    const f = faces[i % faces.length];
    n.setPose(A.addPose(p, f === 'laugh' && laugh ? A.laughBounce(t + i) : A.idle(t + i * 0.7)));
    n.setExpression(f, A.isBlinking(t, i + 3));
  });
}
/** The four named teens + Ohm in the crystal queue. order: names front to back ('ohm' for Ohm). */
export function queue(scene, createOhm, order, { faces = {} } = {}) {
  const out = {};
  order.forEach((name, i) => {
    const c = name === 'ohm' ? createOhm() : W_NPC(name);
    const x = name === 'ohm' ? 0.35 : (i % 2 ? -0.25 : 0.2);
    c.root.position.set(x, 0, QUEUE_Z[i]); c.root.rotation.y = Math.PI; scene.add(c.root);
    out[name] = c;
  });
  return out;
}
function W_NPC(name) { return NPC_PRESETS[name] ? createNPC(NPC_PRESETS[name]) : createNPC(randomNPC(+name.replace(/\D/g, '') || 1)); }
