// CORNERED: Ohm backs away until he hits the altar — nowhere left to run. Camera tracks back with him.
import { dur, temple, palmMark, setCam, L3 } from './common.js';
export default {
  duration: dur(11), mood: 'mystery', bloom: 0.5,
  setup({ scene, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    set.doorLight.intensity = 14;
    const ohm = createOhm(); scene.add(ohm.root);
    palmMark(ohm).set(0.8);
    return { ...set, ohm };
  },
  update(t, { camera, actions: A }, { dust, ohm }) {
    const back = A.progress(t, 0, 2.1, A.ease.out), bump = A.progress(t, 2.0, 2.25, A.ease.out) * (1 - A.progress(t, 2.25, 2.7));
    ohm.root.position.set(0, 0, A.lerp(-1.5, -3.7, back));
    let pose = A.blendPose(A.walk(t * 0.8, { speed: 0.8 }), A.POSES.alert, A.progress(t, 1.6, 2.1));
    pose = A.addPose(pose, { shoulderL: [-0.5, 0, 0.2], shoulderR: [-0.5, 0, -0.2], torso: [-0.1 - bump * 0.15, 0, 0], head: [-0.05 - bump * 0.1, 0, 0] });
    ohm.setPose(A.addPose(pose, A.idle(t))); ohm.setExpression('scared', false);
    dust.update(t, { drift: 0.3 });
    const k = A.progress(t, 0, dur(11), A.ease.out);
    setCam(camera, L3(A, [5.0, 5.2, 6.0], [4.0, 5.0, 2.6], k), L3(A, [0, 4.0, -1.5], [0, 4.2, -3.8], k), 42, t);
  },
};
