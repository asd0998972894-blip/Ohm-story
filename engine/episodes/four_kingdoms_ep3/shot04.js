// REVEAL: Ohm walks up to the crest; the camera cranes up over his shoulder and the capital of the Fire Kingdom
// appears: a palace on a mesa, a smoking volcano behind, rivers of lava (narration 14.76-22.70).
import * as W from '../../lib/world.js';
import { dur, setCam, L3, applyLook, fireValley, overlook } from './common.js';
export default {
  duration: dur(4), mood: 'sunset', bloom: 0.55, aperture: 0.0002,
  setup({ stage, scene, createOhm, lib, lights }) {
    applyLook(stage, scene, lights, 'golden');
    const V = fireValley(scene, lib, {});
    overlook(scene, { x: 0, z: 62, h: 40 });
    const ohm = createOhm(); ohm.root.position.set(0, 41, 52); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    lights.key.castShadow = true;
    return { V, ohm };
  },
  update(t, { camera, actions: A }, { V, ohm }) {
    const walkK = 1 - A.progress(t, 1.6, 2.3, A.ease.out);
    ohm.root.position.z = 52 - A.progress(t, 0, 2.2, A.ease.out) * 5;
    ohm.setPose(A.addPose(A.blendPose(A.POSES.relaxed, A.walk(t, { speed: 0.9 }), walkK), A.idle(t)));
    ohm.setExpression(t > 2 ? 'surprised' : 'serious', A.isBlinking(t));
    V.update(t);
    const k1 = A.progress(t, 0.6, 5.2, A.ease.inOut), k2 = A.progress(t, 4.6, dur(4), A.ease.inOut);
    let pos = L3(A, [2.2, 45.5, 60], [9, 58, 72], k1), look = L3(A, [0, 44, 20], [0, 22, -170], k1);
    pos = L3(A, pos, [7, 60, 66], k2); look = L3(A, look, [16, 40, -250], k2);
    setCam(camera, pos, look, 40, t);
  },
};
