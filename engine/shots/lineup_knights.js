// The ten knights one by one: second n = knight n (0..9)
import { createKnight, KNIGHT_IDS, KNIGHT_POSE } from '../lib/awakened.js'; import { awakenedSet, dim } from './awakened_set.js';
export default { duration: 10, mood: 'studio',
  setup({ scene, lib, lights }) { dim(lights); const set = awakenedSet(scene, lib, { moon: 0x4a2cff, fire: 0x5a2cff, fire2: 0x1c4cff }); return { ks: {}, scene, set }; },
  update(t, { camera, actions: A, lib }, S) { const i = Math.floor(t + 1e-6) % 10, id = KNIGHT_IDS[i % 10], key = i; if (!S.ks[key]) { S.ks[key] = createKnight(id); S.scene.add(S.ks[key].root); } for (const k in S.ks) S.ks[k].root.visible = +k === key; const k = S.ks[key]; S.set.update(t); k.root.rotation.y = 0.18; k.setPose(A.addPose(KNIGHT_POSE[id], A.idle(t))); k.setExpression('serious'); k.update(t + 2, { wind: 0.3 }); lib.cameraAt(camera, [[0, { pos: [0, 2.2, 16], look: [0, 3.35, 0], fov: 33 }]], t); } };
