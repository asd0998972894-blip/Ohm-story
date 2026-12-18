// Huss — scene 6: "เวลาผม ฮัส ใส่ใคร คนนั้นจะขำไม่หยุด" — Ohm Huss-es the fire guy; he bursts out laughing,
// falls over and rolls on the road laughing. Big yellow HUSS! + camera shake on the hit.
import * as THREE from 'three';
import { T, town, castee, hudFor, createCaptions, capsOf, hussFx, hussPose, hussWords, laughPose, floorLaughPose, lieDown, pulse, shake, ROAD } from './common.js';
const HUSS = 0.1 + 0.86, HIT = HUSS + 0.3, FALL = 2.35;
const OHM = [2.7, -2], FIRE = [-2.7, -2];
export default {
  duration: 4.0, mood: 'day', bloom: 0.3,
  setup(ctx) {
    const crowd = town(ctx, { duration: 4.0 });
    const dof = T.cinematicDOF(ctx.stage, { focus: 12, aperture: 0.004, maxblur: 0.01 });
    const ohm = ctx.createOhm(); ohm.root.position.set(OHM[0], ROAD, OHM[1]); ohm.root.rotation.y = -Math.PI / 2 + 0.45; ctx.scene.add(ohm.root);
    const p = castee(ctx.scene, 'fire');
    const fx = hussFx(ctx.scene);
    const hud = hudFor(ctx);
    return { crowd, dof, ohm, p, fx, v: new THREE.Vector3(), words: hussWords(hud, [HUSS]), caps: createCaptions(hud, capsOf('shot06'), { y: 520 }) };
  },
  update(t, { camera, actions: A, lib }, S) {
    T.tick(t); S.crowd.update(t);
    const k = pulse(t, HUSS, 0.15, 0.35, 0.4);
    const inhale = pulse(t, HUSS - 0.35, 0.3, 0.05, 0.1) * 0.6;
    S.ohm.setPose(A.addPose(A.addPose(hussPose(k), { torso: [-0.2 * inhale, 0, 0], head: [-0.2 * inhale, 0, 0] }), A.idle(t)));
    S.ohm.setExpression(k > 0.3 ? 'surprised' : t > HIT + 0.3 ? 'happy' : 'determined', A.isBlinking(t));
    // fire guy: standing (surprised) -> laughing -> falls on his back and rolls laughing
    const lk = A.progress(t, HIT, HIT + 0.15), down = A.progress(t, FALL, FALL + 0.4, A.ease.in);
    if (down < 0.02) {
      lieDown(S.p, 0, t, { x: FIRE[0], y: ROAD, z: FIRE[1], ry: Math.PI / 2 - 0.55 });
      S.p.setPose(A.addPose(A.blendPose({}, laughPose(t), lk), A.idle(t)));
    } else {
      lieDown(S.p, down, t, { x: FIRE[0], y: ROAD, z: FIRE[1], ry: Math.PI / 2 - 0.55 * (1 - down) });
      S.p.setPose(A.blendPose(laughPose(t), floorLaughPose(t), down));
    }
    S.p.setExpression(t > HIT ? 'laugh' : 'surprised', false);
    S.ohm.root.updateMatrixWorld(true); S.ohm.joints.head.localToWorld(S.v.set(0, 0.6, 1.0));
    S.fx.update(t, [{ t0: HUSS, from: S.v.clone(), to: new THREE.Vector3(FIRE[0], 4.8, FIRE[1]), dur: 0.3 }]);
    lib.cameraAt(camera, [
      [0, { pos: [0.4, 7.5, 27], look: [0, 3.4, -2], fov: 42 }],
      [1.6, { pos: [0.1, 7.2, 24], look: [-0.2, 3.3, -2], fov: 42 }],
      [4.0, { pos: [-5.0, 8.5, 10], look: [-5.4, 0.8, -2], fov: 42 }],
    ], t);
    shake(camera, t, [HIT]);
    S.dof.focus = camera.position.distanceTo(S.p.holder.position);
    S.words(t); S.caps(t);
  },
};
