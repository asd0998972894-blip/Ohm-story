// KNEEL: the Fire King, now before Ohm, sinks to one knee - side view, golden fire behind (69.94-71.72).
// Cut on action from the rise hides the walk down the hall.
import { dur, setCam, L3, hallSet, hallTick, seatKing, KNEEL } from './common.js';
export const KING_Z = 1.6, OHM_Z2 = 6.6;
export default {
  duration: dur(16), mood: 'sunset', bloom: 0.85, aperture: 0.0008,
  setup({ stage, scene, createOhm, lights }) {
    const S = hallSet(scene, lights, stage); S.king.root.position.set(0, 0, KING_Z); S.king.root.rotation.y = 0;
    // the side-on camera looks across the +x brazier row: hide the one stand that would sit in front of the king
    S.H.group.children.forEach((c) => { if (c.position.x > 6.9 && c.position.x < 7.1 && Math.abs(c.position.z - 3) < 0.1) c.visible = false; });
    const ohm = createOhm(); ohm.root.position.set(0, 0, OHM_Z2); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...S, ohm };
  },
  update(t, { camera, actions: A }, S) {
    const { ohm, king } = S; hallTick(S, A, t + 11, { heal: 1 });
    const kn = A.progress(t, 0.15, 0.85, A.ease.inOut);
    king.setPose(A.blendPose(A.POSES.stand, KNEEL, kn)); king.setExpression('serious', false);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.relaxed, A.POSES.lookDown, kn * 0.6), A.idle(t))); ohm.setExpression(kn > 0.5 ? 'surprised' : 'serious', A.isBlinking(t));
    const k = A.progress(t, 0, dur(16), A.ease.out);
    setCam(camera, L3(A, [14.0, 6.2, 4.7], [13.0, 5.6, 4.5], k), [0, A.lerp(4.4, 3.8, k), 3.7], 46, t);
  },
  focusOn(t, ctx, { king }) { return king.joints.head.getWorldPosition(king.root.position.clone()); },
};
