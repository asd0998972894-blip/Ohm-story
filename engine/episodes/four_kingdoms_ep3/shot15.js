// RISE: silence. Low angle on the Fire King, lit gold by the healed fire; he slowly rises from the throne
// (local 3.0-3.8 = "rise" 69.28) (66.10-69.94).
import * as THREE from 'three';
import { dur, setCam, L3, hallSet, hallTick, seatKing, SEAT } from './common.js';
export default {
  duration: dur(15), mood: 'sunset', bloom: 0.85, aperture: 0.001,
  setup({ stage, scene, lights }) {
    const S = hallSet(scene, lights, stage); seatKing(S.king);
    return { ...S, hp: new THREE.Vector3() };
  },
  update(t, { camera, actions: A }, S) {
    const { king, hp } = S; hallTick(S, A, t + 7, { heal: 1 });
    const up = A.progress(t, 2.9, 3.75, A.ease.inOut);
    king.root.position.set(0, A.lerp(5.58, 3.0, up), -35.2 + up * 1.4);
    king.setPose(A.addPose(A.blendPose(SEAT, A.POSES.stand, up), { torso: [0.3 * Math.sin(up * Math.PI) - 0.05, 0, 0], head: [-0.12, 0, 0] }));
    king.setExpression(t < 1.5 ? 'surprised' : 'serious', A.isBlinking(t));
    king.joints.head.getWorldPosition(hp);
    const k = A.progress(t, 0, dur(15), A.ease.inOut);
    setCam(camera, L3(A, [0.9, 5.0, -17.5], [0.6, 5.6, -20.0], k), [hp.x * 0.5, A.lerp(10.0, hp.y - 1.4, k), -35], 38, t);
  },
  focusOn(t, ctx, { king }) { return king.joints.head.getWorldPosition(new THREE.Vector3()); },
};
