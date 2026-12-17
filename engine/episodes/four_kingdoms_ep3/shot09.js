// HALL: Ohm walks down the endless throne hall - columns, braziers, the black sacred fire midway, the Fire King on
// his throne beyond. Camera starts low behind Ohm, cranes up and wide (41.72-46.60).
import { dur, setCam, L3, hallSet, hallTick, seatKing, SEAT } from './common.js';
export default {
  duration: dur(9), mood: 'sunset', bloom: 0.75, aperture: 0.0003,
  setup({ stage, scene, createOhm, lights }) {
    const S = hallSet(scene, lights, stage); seatKing(S.king);
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...S, ohm };
  },
  update(t, { camera, actions: A }, S) {
    const { ohm, king } = S; hallTick(S, A, t);
    const z = 27 - 2.4 * Math.min(t, 4.4); ohm.root.position.set(0, 0, z);
    ohm.setPose(A.addPose(A.walk(t, { speed: 0.9 }), A.idle(t))); ohm.setExpression('serious', A.isBlinking(t));
    king.setPose(A.addPose(SEAT, A.idle(t, 0.4))); king.setExpression('serious', A.isBlinking(t + 1));
    const k = A.progress(t, 0, dur(9), A.ease.inOut);
    setCam(camera, L3(A, [2.4, 5.6, z + 9.5], [8.5, 15, z + 15], k), L3(A, [0, 6.5, -30], [0, 7.5, -34], k), A.lerp(44, 40, k), t);
  },
  focusOn(t, ctx, { ohm, king }) { return (t < 2.5 ? ohm : king).joints.head.getWorldPosition(ohm.root.position.clone()); },
};
