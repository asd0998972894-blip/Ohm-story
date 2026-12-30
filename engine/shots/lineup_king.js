// The demon king: t = 0 front, 1 = from the side front, 2 = side, 3 = back, 4 = close, 5 = with Ohm for size
import { createDemonKing, KING_POSE } from '../lib/awakened.js'; import { awakenedSet, dim } from './awakened_set.js';
export default { duration: 6, mood: 'studio',
  setup({ scene, createOhm, lib, lights }) { dim(lights); const set = awakenedSet(scene, lib); const k = createDemonKing(), o = createOhm(); scene.add(k.root, o.root); o.root.position.set(5.4, 0, 2.2); return { k, o, set }; },
  update(t, { camera, actions: A, lib }, { k, o, set }) { set.update(t); const i = Math.floor(t + 1e-6); k.root.rotation.y = [0, -0.75, -Math.PI / 2, Math.PI, 0.12, 0.08][i]; k.setPose(A.addPose(KING_POSE, A.idle(t))); k.setExpression('serious'); k.update(t + 3, { wind: 0.25 }); o.root.visible = i === 5; o.setPose(A.addPose(A.POSES.stand, A.idle(t))); o.setExpression('serious'); o.root.rotation.y = -0.15;
    const v = i === 4 ? { pos: [0, 5.6, 9.5], look: [0, 7.9, 0], fov: 38 } : i === 5 ? { pos: [1.4, 5.0, 24], look: [1.4, 5.3, 0], fov: 40 } : { pos: [0, 1.6, 22], look: [0, 5.6, 0], fov: 38 }; lib.cameraAt(camera, [[0, v]], t); } };
