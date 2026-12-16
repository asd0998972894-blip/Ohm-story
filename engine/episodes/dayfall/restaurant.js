// Restaurant set (night): warm room, diners, wall clocks. Ohm sits at the table on the right.
import * as THREE from 'three';
import * as T from '../../lib/town.js';
import { createNPC } from '../../lib/npc.js';
import { SIT } from './common.js';

export const OHM_SEAT = [7.6, 4.0], OHM_TABLE = [4.0, 4.0];
export async function buildRestaurant(ctx, { lamps = 3 } = {}) {
  await T.loadFonts();
  const { scene, lights, stage } = ctx, B = new T.Batcher();
  scene.background = new THREE.Color(0x0e0a07); scene.fog = new THREE.FogExp2(0x1a120a, 0.006);
  lights.hemi.color.set(0xffd8a8); lights.hemi.groundColor.set(0x2a1a0e); lights.hemi.intensity = 0.85;
  lights.key.color.set(0xffc080); lights.key.intensity = 1.2; lights.key.position.set(10, 30, 20);
  Object.assign(lights.key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
  lights.rim.color.set(0x6a8aff); lights.rim.intensity = 0.5; lights.rim.position.set(-20, 10, -20);
  lights.fill.color.set(0x4a3020); lights.fill.intensity = 0.5;
  stage.renderer.toneMappingExposure = 1.3; stage.grade.uniforms.tint.value.set(1.03, 0.99, 0.95);
  T.room(scene, B, { w: 44, d: 34, h: 17, wall: 0xc8b49a, wainscot: 0x3a2414, floor: 0x5a3a22 });
  // back-wall details: shelves with bottles, a painting, curtains on a dark window (left wall)
  B.add(T.boxGeo(14, 0.5, 1.5, 3), T.MATS.wood(0x3a2414), { pos: [-12, 9, -16.2] });
  const r = ctx.lib.rng(5);
  for (let i = 0; i < 12; i++) B.add(new THREE.CylinderGeometry(0.25, 0.3, 1.4 + r() * 0.6, 8), new THREE.MeshStandardMaterial({ color: [0x2a4a2a, 0x5a1a1a, 0x8a6a2a][i % 3], roughness: 0.2, metalness: 0.3 }), { pos: [-18 + i * 1.1, 10, -16] });
  B.add(T.boxGeo(7, 5, 0.3, 3), T.MATS.wood(0x6a4a1a), { pos: [16, 10.5, -16.7] });
  B.add(new THREE.PlaneGeometry(6, 4), T.MATS.plaster(0x3a4a5a), { pos: [16, 10.5, -16.5] });
  B.add(new THREE.PlaneGeometry(7, 8).translate(0, 8, 0), T.MATS.glassDark(), { pos: [-21.9, 0, 2], rot: [0, Math.PI / 2, 0] });
  T.curtains(B, { x: -21.6, y: 8, z: 2, ry: Math.PI / 2, w: 7, h: 9, color: 0x6a1e1e });
  // counter on the left back
  B.add(T.boxGeo(12, 4, 3, 4), T.MATS.wood(0x4a2a16), { pos: [-14, 2, -12] });
  // tables + chairs + food
  const tables = [[OHM_TABLE[0], OHM_TABLE[1]], [-10, -4], [-12, 8], [13, -7], [15, 10], [-1, -9]];
  for (const [x, z] of tables) {
    const tb = T.table(B, x, z, { w: 6, d: 5, h: 2.5 });
    T.plate(B, x - 1.3, tb.top, z + 0.6); T.plate(B, x + 1.3, tb.top, z - 0.6, { food: 0x6a7a2a }); T.mug(B, x + 0.4, tb.top, z + 1.2);
    T.chair(B, x + 3.6, z, { ry: -Math.PI / 2, h: 1.3 }); T.chair(B, x - 3.6, z, { ry: Math.PI / 2, h: 1.3 });
  }
  B.add(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0xf2e8c8, emissive: 0xffaa55, emissiveIntensity: 0.3 }), { pos: [OHM_TABLE[0], 3.2, OHM_TABLE[1] - 1.2] });
  // wall clocks on the back wall (the stars of shot s15)
  const clocks = [
    T.wallClock(scene, { x: -2, y: 12.5, z: -16.6, type: 'pendulum', radius: 1.3, seed: 1 }),
    T.wallClock(scene, { x: 6, y: 11, z: -16.6, type: 'round', radius: 1.5, seed: 2 }),
    T.wallClock(scene, { x: 11, y: 12.8, z: -16.6, type: 'round', radius: 1.0, seed: 3 }),
    T.wallClock(scene, { x: 21.6, y: 11, z: -4, ry: -Math.PI / 2, type: 'pendulum', radius: 1.1, seed: 4 }),
  ];
  const lampLights = [];
  [[OHM_TABLE[0], 17, OHM_TABLE[1]], [-10, 17, -4], [-12, 17, 8], [13, 17, -7], [15, 17, 10]].forEach(([x, y, z], i) => lampLights.push(T.hangingLamp(scene, B, x, y, z, { light: i < lamps, intensity: 30, distance: 30, drop: 5.5 })));
  B.flush(scene);
  // people
  const mk = (preset, x, z, ry, seed, extra = {}) => { const p = createNPC({ preset, seed, ...extra }); p.root.position.set(x, 0, z); p.root.rotation.y = ry; scene.add(p.root); return p; };
  const diners = [
    mk('townMan', -10 + 3.6, -4, -Math.PI / 2, 1), mk('lady', -10 - 3.6, -4, Math.PI / 2, 2),
    mk('farmer', -12 + 3.6, 8, -Math.PI / 2, 3), mk('townWoman', 13 - 3.6, -7, Math.PI / 2, 4),
    mk('townMan', 15 + 3.6, 10, -Math.PI / 2, 5, { top: 0x5a6a8a, cap: 0x2a2a30 }), mk('child', -1 - 3.6, -9, Math.PI / 2, 6),
    mk('oldMan', 15 - 3.6, 10, Math.PI / 2, 7, { cane: false, glasses: false, beard: 0x8a8a8a, hair: 0x8a8a8a, coat: 0x3a4a3a }),
  ];
  const waiter = mk('waiter', -6, -12, 0.6, 9);
  const ohm = ctx.createOhm(); ohm.root.position.set(OHM_SEAT[0], 0, OHM_SEAT[1]); ohm.root.rotation.y = -Math.PI / 2; scene.add(ohm.root);
  return { clocks, diners, waiter, ohm, lampLights, SIT };
}
// diners eating / chatting (seekable). frozen = 0..1 blends everybody into a stiff stop
export function animateDiners(A, diners, t, { frozen = 0, turnTo = null, turnK = 0 } = {}) {
  diners.forEach((p, i) => {
    const ph = t * (1.6 + i * 0.13) + i * 1.7;
    let pose = A.addPose(SIT, {
      elbowR: [-0.5 - Math.max(0, Math.sin(ph)) * 0.9 * (1 - frozen), 0, 0],
      head: [Math.sin(ph * 0.5) * 0.08 * (1 - frozen), Math.sin(ph * 0.31) * 0.3 * (1 - frozen), 0],
      torso: [Math.sin(ph * 0.7) * 0.04 * (1 - frozen), 0, 0],
    });
    if (turnTo) {   // turn heads toward a point (all at once)
      const w = p.root.position, ang = Math.atan2(turnTo[0] - w.x, turnTo[1] - w.z) - p.root.rotation.y;
      const a = Math.atan2(Math.sin(ang), Math.cos(ang));
      pose = A.addPose(pose, { head: [0, Math.max(-1.2, Math.min(1.2, a * 0.75)) * turnK, 0], torso: [0, Math.max(-0.5, Math.min(0.5, a * 0.3)) * turnK, 0] });
    }
    p.setPose(pose);
    p.setExpression(frozen > 0.5 ? 'blank' : (i % 3 === 0 ? 'happy' : 'neutral'), frozen < 0.5 && A.isBlinking(t, i));
  });
}

// warm -> cold light shift when the room freezes (k = 0..1)
const WARM = { hemi: 0xffd8a8, key: 0xffc080, tint: [1.03, 0.99, 0.95], exp: 1.3 }, COLD = { hemi: 0x8aa0d0, key: 0x9ab0ff, tint: [0.9, 0.98, 1.12], exp: 1.15 };
export function coldShift(ctx, set, k) {
  const { lights, stage } = ctx, c = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k);
  lights.hemi.color.copy(c(WARM.hemi, COLD.hemi)); lights.key.color.copy(c(WARM.key, COLD.key));
  stage.grade.uniforms.tint.value.set(...WARM.tint.map((v, i) => v + (COLD.tint[i] - v) * k));
  stage.renderer.toneMappingExposure = WARM.exp + (COLD.exp - WARM.exp) * k;
  set.lampLights.forEach((l) => { if (l) { l.intensity = 30 * (1 - 0.55 * k); l.color.copy(c(0xffb060, 0xc8d0ff)); } });
  T.MATS.lampGlow().emissiveIntensity = 3 * (1 - 0.5 * k);
}
export const pendulum = (t, stopAt = Infinity) => 0.22 * Math.sin(Math.min(t, stopAt) * Math.PI);
export const WAITER_SPOT = [4.2, 8.6], WAITER_FACE = 2.5;
