// "GIVE ME THE CRYSTAL": the commander's hand bursts into black flame and points at Ohm; rack up to his red eyes.
import * as W from '../../lib/world.js';
import { dur, temple, commanderWithFlame, setCam, L3 } from './common.js';
export default {
  duration: dur(10), mood: 'mystery', bloom: 0.6,
  focusOn(t, ctx, s) { return t < 1.5 ? s.handPos : s.headPos; },
  setup({ scene, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    set.doorLight.intensity = 14;
    const { c, flame } = commanderWithFlame(scene, { z: 8.5 });
    return { ...set, c, flame, handPos: new W.THREE.Vector3(), headPos: new W.THREE.Vector3() };
  },
  update(t, { camera, actions: A }, { dust, c, flame, handPos, headPos }) {
    const lift = A.progress(t, 0, 0.6, A.ease.out), point = A.progress(t, 1.3, 1.9, A.ease.inOut);
    let pose = A.blendPose(A.POSES.stand, { shoulderR: [-1.3, 0.2, -0.2], elbowR: [-1.2, 0, 0], head: [0.1, 0, 0] }, lift);
    pose = A.blendPose(pose, { shoulderR: [-1.55, 0, -0.05], elbowR: [-0.1, 0, 0], head: [-0.05, 0, 0], torso: [0, 0.15, 0] }, point);
    c.setPose(A.addPose(pose, { ...A.idle(t), capeSway: Math.sin(t * 2) * 0.05 })); c.setExpression('angry');
    flame.update(t, A.progress(t, 0.1, 0.7, A.ease.out));
    c.hands.R.getWorldPosition(handPos); c.joints.head.getWorldPosition(headPos); headPos.y += 1;
    dust.update(t, { drift: 0.3 });
    const k = A.progress(t, 0, dur(10), A.ease.inOut);
    setCam(camera, L3(A, [-0.6, 4.4, 0.5], [-1.4, 5.6, 1.6], k), L3(A, [1.8, 5.4, 7.0], [0, 7.0, 8.5], k), A.lerp(44, 36, k), t);
  },
};
