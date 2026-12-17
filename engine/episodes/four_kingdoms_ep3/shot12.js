// BLACKFIRE: low orbit around the sacred brazier - the fire that burned golden for a thousand years now black (54.78-58.42).
import * as THREE from 'three';
import { dur, setCam, BRAZIER_Z, hallSet, hallTick, seatKing, SEAT } from './common.js';
export default {
  duration: dur(12), mood: 'sunset', bloom: 0.8, aperture: 0.0006,
  setup({ stage, scene, lights }) {
    const S = hallSet(scene, lights, stage); seatKing(S.king);
    return S;
  },
  update(t, { camera, actions: A }, S) {
    hallTick(S, A, t); S.king.setPose(SEAT);
    const k = A.progress(t, 0, dur(12), A.ease.inOut), a = A.lerp(0.35, -0.3, k), r = A.lerp(14, 12, k);
    setCam(camera, [Math.sin(a) * r, A.lerp(6.2, 7.6, k), BRAZIER_Z + Math.cos(a) * r], [0, A.lerp(9.5, 10.5, k), BRAZIER_Z], 42, t);
  },
  focusOn() { return new THREE.Vector3(0, 8, BRAZIER_Z); },
};
