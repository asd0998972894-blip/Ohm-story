// Test: Ohm's short sword (forms.swordKit) + analyze eyes, in alert -> fightReady, side and front.
import { swordKit, analyzeEyes } from '../lib/forms.js';
export default {
  duration: 4, mood: 'studio',
  setup({ scene, createOhm, lib }) {
    lib.ground(scene);
    const ohm = createOhm(); scene.add(ohm.root);
    const sword = swordKit(ohm, 'R'); const eyes = analyzeEyes(ohm);
    return { ohm, sword, eyes };
  },
  update(t, { camera, actions: A }, { ohm, sword, eyes }) {
    const k = A.progress(t, 0.5, 1.5);
    ohm.setPose(A.blendPose(A.POSES.alert, A.POSES.fightReady, k));
    ohm.setExpression('determined');
    sword.set(1, t, k); eyes.set(k, t);
    const a = t < 2 ? 0.5 : -1.4;
    camera.position.set(Math.sin(a) * 14, 4, Math.cos(a) * 14); camera.fov = 35; camera.updateProjectionMatrix(); camera.lookAt(0, 3.5, 0);
  },
};
