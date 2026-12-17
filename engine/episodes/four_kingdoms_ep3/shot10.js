// KING close-up: the Fire King on his throne - "the fifth element... I thought it was only a legend" (46.60-49.86).
import * as THREE from 'three';
import { dur, setCam, hallSet, hallTick, seatKing, SEAT } from './common.js';
export default {
  duration: dur(10), mood: 'sunset', bloom: 0.7, aperture: 0.0012,
  setup({ stage, scene, lights }) {
    const S = hallSet(scene, lights, stage, { guards: false }); seatKing(S.king);
    return { ...S, hp: new THREE.Vector3() };
  },
  update(t, { camera, actions: A }, S) {
    const { king, hp } = S; hallTick(S, A, t);
    const lean = A.progress(t, 0.2, 1.4, A.ease.inOut);
    king.setPose(A.addPose(A.addPose(SEAT, { torso: [0.12 * lean, 0, 0], head: [-0.08 + Math.sin(t * 8) * 0.025 * (t > 0.3 && t < 2.8 ? 1 : 0), 0.06 * lean, 0], shoulderR: [-0.25 * lean, 0, 0], elbowR: [-0.4 * lean, 0, 0] }), A.idle(t, 0.4)));
    king.setExpression(t < 1.0 ? 'surprised' : 'serious', A.isBlinking(t + 0.5));
    king.joints.head.getWorldPosition(hp);
    const k = A.progress(t, 0, dur(10), A.ease.inOut);
    setCam(camera, [A.lerp(3.4, 2.2, k), hp.y - A.lerp(1.6, 1.2, k), hp.z + A.lerp(11, 8.2, k)], [hp.x + 0.2, hp.y - 0.6, hp.z], 34, t);
  },
};
