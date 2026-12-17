// HOOK: a black fire roars on a tower top, the camera pulls back fast to show the whole capital of the Fire
// Kingdom at dusk: half its tower fires burn black (narration 0-4.48 "the hottest kingdom... swallowed by black fire").
import { dur, setCam, L3, applyLook, fireValley } from './common.js';
export default {
  duration: dur(1), mood: 'sunset', bloom: 0.6, dof: false,
  setup({ stage, scene, lib, lights }) {
    applyLook(stage, scene, lights, 'dusk');
    const V = fireValley(scene, lib, {});
    return { V };
  },
  update(t, { camera, actions: A }, { V }) {
    V.update(t + 3);
    const k = A.progress(t, 0, dur(1), (x) => 1 - Math.pow(1 - x, 2.2));
    const pos = L3(A, [47, 51, -117], [120, 100, 10], k), look = L3(A, [38.8, 51, -127.7], [-4, 36, -175], A.progress(t, 0, dur(1) * 0.8, A.ease.inOut));
    setCam(camera, pos, look, A.lerp(46, 42, k), t);
  },
};
