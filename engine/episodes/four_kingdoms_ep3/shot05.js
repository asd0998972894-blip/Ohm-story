// BLACK FIRE: travelling along the city's tower tops in the golden light: gold fires... then black ones
// ("but the fire on half the towers... has turned black", 22.70-26.60). Ends pushing into a black flame.
import { dur, setCam, L3, applyLook, fireValley } from './common.js';
export default {
  duration: dur(5), mood: 'sunset', bloom: 0.6, dof: false,
  setup({ stage, scene, lib, lights }) {
    applyLook(stage, scene, lights, 'golden');
    const V = fireValley(scene, lib, {});
    return { V };
  },
  update(t, { camera, actions: A }, { V }) {
    V.update(t + 22.7);
    const k = A.progress(t, 0, 2.3, A.ease.inOut), k2 = A.progress(t, 2.2, dur(5), A.ease.out);
    let pos = L3(A, [78, 70, -74], [-2, 70, -60], k), look = L3(A, [44, 48, -150], [-20, 47, -132], k);
    pos = L3(A, pos, [-14, 49, -104], k2); look = L3(A, look, [-28, 45.5, -120], k2);
    setCam(camera, pos, look, 44, t);
  },
};
