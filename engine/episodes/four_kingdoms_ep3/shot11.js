// POINT: the king points down the hall at the sacred brazier - the black fire, with Ohm small beyond it.
// Over the king's shoulder from the throne (49.86-54.78).
import * as THREE from 'three';
import { dur, setCam, L3, hallSet, hallTick, seatKing, SEAT } from './common.js';
export default {
  duration: dur(11), mood: 'sunset', bloom: 0.75, aperture: 0.0004,
  setup({ stage, scene, createOhm, lights }) {
    const S = hallSet(scene, lights, stage); seatKing(S.king);
    const ohm = createOhm(); ohm.root.position.set(0, 0, 14); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...S, ohm, hp: new THREE.Vector3() };
  },
  update(t, { camera, actions: A }, S) {
    const { king, ohm, hp } = S; hallTick(S, A, t);
    const pt = A.progress(t, 0.5, 1.2, A.ease.out);
    king.setPose(A.addPose(A.blendPose(SEAT, A.addPose(SEAT, { shoulderR: [-1.25, 0.1, -0.05], elbowR: [-0.05, 0, 0], torso: [0.06, -0.1, 0] }), pt), A.idle(t, 0.4)));
    king.setExpression('serious', A.isBlinking(t));
    ohm.setPose(A.addPose(A.POSES.relaxed, A.idle(t))); ohm.setExpression('serious', A.isBlinking(t));
    const k = A.progress(t, 0, dur(11), A.ease.inOut), pan = A.progress(t, 1.15, 2.7, A.ease.inOut);
    king.joints.head.getWorldPosition(hp);
    setCam(camera, L3(A, [3.6, 8.6, -24.5], [2.4, 9.0, -22.0], k), L3(A, [hp.x, hp.y - 1.2, hp.z], [0, 9, -4], pan), A.lerp(38, 42, pan), t);
  },
  focusOn(t, ctx, { king }) { return t < 1.9 ? king.joints.head.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 9, -4); },
};
