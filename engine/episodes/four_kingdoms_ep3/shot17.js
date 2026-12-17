// PLEDGE: "The Fire Kingdom... will stand beside you." Low over the kneeling king's shoulder onto Ohm;
// down the hall the guards kneel one after another (71.72-74.82).
import { dur, setCam, L3, hallSet, hallTick, KNEEL } from './common.js';
import { KING_Z, OHM_Z2 } from './shot16.js';
export default {
  duration: dur(17), mood: 'sunset', bloom: 0.85, aperture: 0.0009,
  setup({ stage, scene, createOhm, lights }) {
    const S = hallSet(scene, lights, stage); S.king.root.position.set(0, 0, KING_Z); S.king.root.rotation.y = 0;
    const ohm = createOhm(); ohm.root.position.set(0, 0, OHM_Z2); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...S, ohm };
  },
  update(t, { camera, actions: A }, S) {
    const { ohm, king } = S;
    hallTick(S, A, t + 13, { heal: 1, kneel: (i, zz) => A.progress(t, 0.3 + (zz - 10) * 0.05, 1.0 + (zz - 10) * 0.05, A.ease.inOut) * (zz > 0 ? 1 : 0) });
    king.setPose(A.addPose(KNEEL, { head: [-0.25 * A.progress(t, 0.2, 1.0, A.ease.inOut), 0, 0] })); king.setExpression('serious', A.isBlinking(t + 0.4));
    ohm.setPose(A.addPose(A.addPose(A.POSES.relaxed, { head: [0.3, 0, 0] }), A.idle(t))); ohm.setExpression(t < 1.5 ? 'surprised' : 'determined', A.isBlinking(t));
    const k = A.progress(t, 0, dur(17), A.ease.inOut);
    setCam(camera, L3(A, [-4.3, 3.9, -0.9], [-3.9, 4.0, -0.1], k), L3(A, [0.3, 5.3, OHM_Z2], [0.3, 5.5, OHM_Z2], k), A.lerp(38, 33, k), t);
  },
  focusOn(t, ctx, { ohm }) { return ohm.joints.head.getWorldPosition(ohm.root.position.clone()); },
};
