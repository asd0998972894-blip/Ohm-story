// TITLE: low over the left lava river, the capital and the smoking volcano at dusk; slow push (4.48-9.52).
// The title itself is an overlay in the edit (subs.ass).
import { dur, setCam, L3, applyLook, fireValley } from './common.js';
export default {
  duration: dur(2), mood: 'sunset', bloom: 0.6, dof: false,
  setup({ stage, scene, lib, lights }) {
    applyLook(stage, scene, lights, 'dusk');
    const V = fireValley(scene, lib, {});
    return { V };
  },
  update(t, { camera, actions: A }, { V }) {
    V.update(t + 7.5);
    const k = A.progress(t, 0, dur(2), A.ease.inOut);
    setCam(camera, L3(A, [-150, 9, -40], [-128, 15, -70], k), L3(A, [-30, 52, -230], [-10, 56, -240], k), 42, t);
  },
};
