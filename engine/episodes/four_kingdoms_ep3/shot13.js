// APPROACH: Ohm climbs the brazier step and plunges his hand into the black fire (58.42-61.64).
import { dur, setCam, L3, BRAZIER_Z, OHM_AT_BRAZIER, hallSet, hallTick, seatKing, SEAT } from './common.js';
export const REACH = { shoulderL: [-2.25, 0, 0.12], elbowL: [-0.1, 0, 0], torso: [0.08, 0.15, 0], head: [-0.25, 0, 0] };
export default {
  duration: dur(13), mood: 'sunset', bloom: 0.8, aperture: 0.0008,
  setup({ stage, scene, createOhm, lights }) {
    const S = hallSet(scene, lights, stage); seatKing(S.king);
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...S, ohm };
  },
  update(t, { camera, actions: A }, S) {
    const { ohm, king } = S; hallTick(S, A, t); king.setPose(SEAT);
    const w = A.progress(t, 0, 1.25, A.ease.out), reach = A.progress(t, 1.35, 2.0, A.ease.inOut);
    ohm.root.position.set(0, OHM_AT_BRAZIER.y * A.progress(t, 0.8, 1.1), A.lerp(6.5, OHM_AT_BRAZIER.z, w));
    ohm.setPose(A.addPose(A.blendPose(A.blendPose(A.POSES.relaxed, A.walk(t, { speed: 0.9 }), 1 - A.progress(t, 1.0, 1.3)), REACH, reach), A.idle(t, 1 - reach)));
    ohm.setExpression(reach > 0.3 ? 'determined' : 'serious', A.isBlinking(t));
    const k = A.progress(t, 0, dur(13), A.ease.inOut);
    setCam(camera, L3(A, [-6.8, 5.6, 12.0], [-6.0, 7.0, 7.5], k), L3(A, [0, 5.6, 1.5], [0, 6.6, -2.0], k), 40, t);
  },
  focusOn(t, ctx, { ohm }) { return ohm.joints.head.getWorldPosition(ohm.root.position.clone()); },
};
