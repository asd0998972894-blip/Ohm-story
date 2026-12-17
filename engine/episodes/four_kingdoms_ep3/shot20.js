// MASTER: on the ridge, in front of the torches, the leader stands looking down at the city - backlit, from behind.
// He pushes back his hood (hood 86.4 = local 2.3); silver hair, face unseen (84.10-87.56).
import * as THREE from 'three';
import * as F from '../../lib/fireland.js';
import * as W from '../../lib/world.js';
import { dur, setCam, L3, applyLook, fireValley, armyRidge, RIDGE, createMaster } from './common.js';
export default {
  duration: dur(20), mood: 'night', bloom: 0.75, aperture: 0.0012,
  setup({ stage, scene, lib, lights }) {
    applyLook(stage, scene, lights, 'night');
    const V = fireValley(scene, lib, { night: true, darkTowers: [] }); armyRidge(scene);
    const z0 = RIDGE.z - 14, side = [];
    for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 5; i++) p.push([s * (4.5 + i * 16), RIDGE.h, z0 + 2 + i * 1.2]); side.push(F.torchHorde(scene, p, { n: 500, rows: 3, rowDz: 2.5, t0: -5, dur: 0.1, seed: 30 + s, size: 2.2, eyeSize: 0.5 })); const tl = new THREE.PointLight(0xff8a3a, 60, 26, 1.5); tl.position.set(s * 6, RIDGE.h + 4, z0 + 3); scene.add(tl); }
    const M = createMaster(); M.root.position.set(0, RIDGE.h, z0); M.root.rotation.y = Math.PI; M.root.scale.setScalar(1.08); scene.add(M.root);
    for (const s of [-1, 1]) { const rim = new THREE.PointLight(0xff6a2a, 90, 24, 1.5); rim.position.set(s * 3.5, RIDGE.h + 7, z0 - 4); scene.add(rim); }
    const back = new THREE.PointLight(0xb8c4ff, 70, 16, 1.4); back.position.set(2.5, RIDGE.h + 8.5, z0 + 5); scene.add(back);
    const glow = W.haloSprite(0xff7a30, 26); glow.position.set(0, RIDGE.h + 2, z0 - 26); glow.material.opacity = 0.55; scene.add(glow);
    return { V, side, M, z0 };
  },
  update(t, { camera, actions: A }, { V, side, M, z0 }) {
    V.update(t + 29, 1); side.forEach((h) => h.update(t, 1));
    const hand = A.progress(t, 1.7, 2.3, A.ease.inOut), off = A.progress(t, 2.25, 3.0, A.ease.inOut), drop = 1 - A.progress(t, 2.8, 3.3, A.ease.out);
    const up = hand * drop;
    M.setPose(A.addPose(A.addPose(A.POSES.stand, { shoulderL: [-2.6 * up, 0, 0.3 * up], elbowL: [-1.3 * up, 0, 0], shoulderR: [-2.6 * up, 0, -0.3 * up], elbowR: [-1.3 * up, 0, 0], head: [-0.05 + 0.12 * off, 0, 0] }), A.idle(t, 0.5)));
    M.hood.rotation.x = -1.95 * off; M.hood.position.y = 1.4 - 0.6 * off;
    const k = A.progress(t, 0, dur(20), A.ease.inOut);
    setCam(camera, L3(A, [3.4, RIDGE.h + 3.2, z0 + 15], [3.0, RIDGE.h + 4.0, z0 + 13.0], k), L3(A, [-1.2, RIDGE.h + 3.6, z0 - 26], [-1.0, RIDGE.h + 4.8, z0 - 20], k), A.lerp(44, 40, k), t);
  },
  focusOn(t, ctx, { M }) { return M.joints.head.getWorldPosition(new THREE.Vector3()); },
};
