// GATE: Ohm on the long bridge before the giant gate of the capital; two fire guards step in and cross their
// spears (28.56); the guard speaks (30.16-33.28). Wide from behind Ohm -> swing to a low profile on the guard.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import * as F from '../../lib/fireland.js';
import { dur, setCam, L3, applyLook } from './common.js';
export const GUARD_X = 4.2, GUARD_Z = 10, OHM_Z = 16.5;
export function gateSet(scene, lights, stage) {
  applyLook(stage, scene, lights, 'golden');
  scene.fog.near = 60; scene.fog.far = 420;
  const G = F.grandGate(scene, {});
  lights.key.position.set(-50, 45, 90); lights.key.intensity = 2.8; lights.hemi.intensity = 1.0; lights.key.castShadow = true;
  Object.assign(lights.key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 200 }); lights.key.shadow.camera.updateProjectionMatrix();
  // distant volcano glow behind the wall
  const sun = W.haloSprite(0xffb070, 160); sun.position.set(80, 60, -200); sun.material.opacity = 0.4; scene.add(sun);
  const guards = [0, 1].map((i) => { const g = F.createFireGuard(i); g.root.position.set((i ? 1 : -1) * GUARD_X * 1.8, 0, GUARD_Z); scene.add(g.root); return g; });
  const embers = F.emberField(scene, { count: 300, area: 60, height: 30, z: 20, size: 0.22, seed: 4 });
  return { G, guards, embers };
}
// guard pose: k 0 = spear upright at the side, 1 = spear lowered across the path
export function guardPose(A, i, k, t) {
  const s = i ? 1 : -1;
  const up = { shoulderR: [-0.35, 0, 0], elbowR: [-1.1, 0, 0], shoulderL: [0.1, 0, 0.08] };
  const cross = { shoulderR: [-0.6, 0, 0], elbowR: [-0.9, 0, 0], torso: [0, -s * 0.25, 0], hipL: [-0.25, 0, 0], kneeL: [0.3, 0, 0], hipsY: -0.08, shoulderL: [-0.2, 0, 0.1] };
  return A.addPose(A.blendPose(up, cross, k), A.idle(t + i, 0.5));
}
export default {
  duration: dur(6), mood: 'sunset', bloom: 0.55, aperture: 0.0005,
  setup({ stage, scene, createOhm, lib, lights }) {
    const S = gateSet(scene, lights, stage);
    const ohm = createOhm(); ohm.root.position.set(0, 0, 40); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...S, ohm };
  },
  update(t, { camera, actions: A }, { G, guards, embers, ohm }) {
    G.update(t + 26.6, 0); embers.update(t);
    const walkK = 1 - A.progress(t, 1.8, 2.5, A.ease.out);
    ohm.root.position.z = 40 - A.progress(t, 0, 2.5, A.ease.out) * (40 - OHM_Z);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.relaxed, A.walk(t, { speed: 1.0 }), walkK), A.idle(t)));
    ohm.setExpression(t > 2.4 ? 'surprised' : 'serious', A.isBlinking(t));
    const step = A.progress(t, 1.1, 2.0, A.ease.out), cross = A.progress(t, 1.8, 2.5, A.ease.back);
    guards.forEach((g, i) => {
      const s = i ? 1 : -1; g.root.position.x = s * A.lerp(GUARD_X * 1.8, GUARD_X, step); g.root.rotation.y = s * 0.35 * (1 - cross * 0.4);
      g.setPose(guardPose(A, i, cross, t)); g.setExpression('stern', false); g.spear.rotation.z = -s * 0.0; g.spear.rotation.y = 0; g.spear.children[0].rotation.z = s * 0.75 * cross;
      if (i === 1 && t > 3.5) g.joints.head.rotation.x += Math.sin(t * 9) * 0.03;   // the speaking guard
    });
    const k = A.progress(t, 0, 3.3, A.ease.inOut), k2 = A.progress(t, 3.2, dur(6), A.ease.inOut);
    let pos = L3(A, [3, 3.2, 92], [4, 4.2, 40], k), look = L3(A, [0, 32, 0], [0, 12, 0], k);
    pos = L3(A, pos, [-0.4, 7.1, 27.0], k2); look = L3(A, look, [GUARD_X - 0.3, 5.3, GUARD_Z], k2);
    setCam(camera, pos, look, A.lerp(44, 36, k2), t);
  },
  focusOn(t, ctx, { guards, ohm }) { return t > 3.6 ? guards[1].joints.head.getWorldPosition(new THREE.Vector3()) : ohm.joints.head.getWorldPosition(new THREE.Vector3()); },
};
