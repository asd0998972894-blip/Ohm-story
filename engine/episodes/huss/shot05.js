// Huss — scene 5: "แต่ผม... ได้ ฮัส" — the picture turns grey, music stops; Ohm looks at his empty hands,
// then tries his power: a tiny, weak "Huss" puff. (Grey = got the 'worst' power, from the reference video.)
import * as THREE from 'three';
import { T, town, hudFor, createCaptions, capsOf, hussFx, hussPose, pulse, popScale, SW } from './common.js';
import { rarityBadge } from '../../lib/hud.js';
const HUSS = 0.15 + 2.07;
const OHM = [17.6, 6];
export default {
  duration: 3.3, mood: 'day', bloom: 0.3,
  setup(ctx) {
    const crowd = town(ctx, { duration: 3.3 });
    const dof = T.cinematicDOF(ctx.stage, { focus: 8, aperture: 0.006, maxblur: 0.012 });
    const ohm = ctx.createOhm(); ohm.root.position.set(OHM[0], SW, OHM[1]); ohm.root.rotation.y = 0.15; ctx.scene.add(ohm.root);
    const fx = hussFx(ctx.scene, { rings: 3, sparks: 30 });
    const hud = hudFor(ctx);
    const badge = hud.add(rarityBadge('default', { size: 80 }), { x: 540, y: 1690, z: 4, opacity: 0 });   // the 'worst' power tier
    return { crowd, dof, ohm, fx, badge, v: new THREE.Vector3(), w: new THREE.Vector3(), caps: createCaptions(hud, capsOf('shot05'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t); S.crowd.update(t);
    const hands = { shoulderL: [-0.9, -0.35, 0.1], elbowL: [-1.0, 0, 0], shoulderR: [-0.9, 0.35, -0.1], elbowR: [-1.0, 0, 0], head: [0.4, 0, 0], torso: [0.08, 0, 0] };
    const k = pulse(t, HUSS, 0.12, 0.3, 0.35);
    S.ohm.setPose(A.addPose(A.blendPose(A.blendPose(A.POSES.relaxed, hands, A.progress(t, 0.2, 0.7)), hussPose(0.7), k), A.idle(t)));
    S.ohm.setExpression(k > 0.3 ? 'surprised' : t < 1.4 ? 'sad' : 'neutral', A.isBlinking(t));
    S.ohm.root.updateMatrixWorld(true);
    S.ohm.joints.head.localToWorld(S.v.set(0, 0.6, 1.0)); S.w.copy(S.v).add(new THREE.Vector3(-0.8, -0.2, 3.2));
    S.fx.update(t, [{ t0: HUSS, from: S.v.clone(), to: S.w.clone(), dur: 0.35 }]);
    lib.gradeAt(stage, [[0, 'normal'], [0.15, 'normal'], [0.45, 'bw']], t);
    lib.cameraAt(camera, [[0, { pos: [OHM[0] - 1.2, 5.0, OHM[1] + 12], look: [OHM[0], 4.4, OHM[1]], fov: 36 }], [3.3, { pos: [OHM[0] - 0.6, 5.2, OHM[1] + 8], look: [OHM[0], 4.8, OHM[1]], fov: 34 }]], t);
    S.dof.focus = camera.position.distanceTo(S.ohm.root.position);
    S.badge.set({ scale: popScale(t, HUSS + 0.2, { dur: 0.15 }), opacity: t >= HUSS + 0.2 ? 1 : 0 });
    S.caps(t);
  },
};
