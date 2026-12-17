// MASTER: on the ridge the leader stands in front of his army - a dark figure against a sea of torches and red eyes.
// He pushes back his hood (hood 86.4 = local 2.3): only a silhouette, silver hair rim-lit, the face stays in shadow (84.10-87.56).
import * as THREE from 'three';
import * as F from '../../lib/fireland.js';
import { dur, setCam, L3, applyLook, fireValley, armyRidge, RIDGE, createMaster } from './common.js';
export default {
  duration: dur(20), mood: 'night', bloom: 0.8, aperture: 0.0016,
  setup({ stage, scene, lib, lights }) {
    applyLook(stage, scene, lights, 'night');
    const V = fireValley(scene, lib, { night: true, darkTowers: [] }); armyRidge(scene);
    const z0 = RIDGE.z - 14;
    const pts = []; for (let i = 0; i <= 8; i++) pts.push([112 - i * 28, RIDGE.h, RIDGE.z + 10 + Math.sin(i * 1.3) * 3]);
    const H = F.torchHorde(scene, pts, { n: 2400, rows: 7, rowDz: -2.6, t0: -9, dur: 0.1, seed: 9, size: 1.1, eyeSize: 0.35 });
    const M = createMaster(); M.root.position.set(0, RIDGE.h, z0); M.root.rotation.y = Math.PI; M.root.scale.setScalar(1.08); scene.add(M.root);
    for (const s of [-1, 1]) { const rim = new THREE.PointLight(0xff7a30, 60, 16, 1.5); rim.position.set(s * 2.6, RIDGE.h + 7.5, z0 + 3.5); scene.add(rim); }
    lights.key.intensity = 0.35; lights.hemi.intensity = 0.3;
    return { V, H, M, z0 };
  },
  update(t, { camera, actions: A }, { V, H, M, z0 }) {
    V.update(t + 29, 1); H.update(t, 1);
    const hand = A.progress(t, 1.7, 2.3, A.ease.inOut), off = A.progress(t, 2.25, 3.0, A.ease.inOut), drop = 1 - A.progress(t, 2.8, 3.3, A.ease.out);
    const up = hand * drop;
    M.setPose(A.addPose(A.addPose(A.POSES.stand, { shoulderL: [-2.6 * up, 0, 0.3 * up], elbowL: [-1.3 * up, 0, 0], shoulderR: [-2.6 * up, 0, -0.3 * up], elbowR: [-1.3 * up, 0, 0], head: [0.08 - 0.1 * off, 0, 0] }), A.idle(t, 0.5)));
    M.hood.rotation.x = -1.95 * off; M.hood.position.y = 1.4 - 0.6 * off;
    const k = A.progress(t, 0, dur(20), A.ease.inOut);
    setCam(camera, L3(A, [1.6, RIDGE.h + 2.0, z0 - 14], [1.1, RIDGE.h + 2.8, z0 - 10.5], k), L3(A, [0, RIDGE.h + 4.8, z0 + 20], [0, RIDGE.h + 6.6, z0 + 20], k), A.lerp(42, 40, k), t);
  },
  focusOn(t, ctx, { M }) { return M.joints.head.getWorldPosition(new THREE.Vector3()); },
};
