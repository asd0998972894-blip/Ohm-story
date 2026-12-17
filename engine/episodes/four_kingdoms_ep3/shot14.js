// HERO: white light bursts from Ohm's hand - the black fire is driven out and the sacred fire roars up golden,
// a pillar to the ceiling. Camera cranes up and back with it (61.64-66.10).
import { dur, setCam, L3, BRAZIER_Z, OHM_AT_BRAZIER, hallSet, hallTick, seatKing, SEAT } from './common.js';
import { REACH } from './shot13.js';
export default {
  duration: dur(14), mood: 'sunset', bloom: 0.85, aperture: 0.0003,
  setup({ stage, scene, createOhm, lights }) {
    const S = hallSet(scene, lights, stage); seatKing(S.king);
    const ohm = createOhm(); ohm.root.position.copy(OHM_AT_BRAZIER); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...S, ohm };
  },
  update(t, { camera, actions: A, lib: W }, S) {
    const { ohm, king } = S;
    const bk = A.progress(t, 0, 1.2, A.ease.out), heal = A.progress(t, 1.9, 4.1, A.ease.inOut);
    hallTick(S, A, t + 3, { heal, bk });
    king.setPose(A.addPose(SEAT, { torso: [-0.1 * heal, 0, 0], head: [-0.15 * heal, 0, 0] }));
    const back = A.progress(t, 1.2, 2.1, A.ease.out);
    ohm.root.position.z = OHM_AT_BRAZIER.z + back * 0.9;
    ohm.setPose(A.addPose(A.blendPose(REACH, A.addPose(A.POSES.lookUp, { shoulderL: [-0.3, 0, 0.2] }), back), A.idle(t, back)));
    ohm.setExpression(heal > 0.4 ? 'surprised' : 'determined', A.isBlinking(t));
    const k = A.progress(t, 0, dur(14), A.ease.inOut), sh = Math.max(0, 1 - t * 1.6) * 0.25;
    const pos = L3(A, [-5.6, 6.0, 9.5], [-4.0, 21, 30], k);
    setCam(camera, [pos[0] + Math.sin(t * 47) * sh, pos[1] + Math.cos(t * 41) * sh, pos[2]], L3(A, [0, 6.5, -1.0], [0, 14, -4], k), A.lerp(42, 48, k), t);
  },
  focusOn(t, ctx, { ohm }) { return ohm.joints.head.getWorldPosition(ohm.root.position.clone()); },
};
