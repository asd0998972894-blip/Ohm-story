// Huss part 2 — scene 14: "แล้วก็... ฮัส!" — close on Ohm breathing in, then the biggest Huss of the story:
// huge air rings fly up into the monster's face, HUSS!, shake, white flash, the colour comes back.
import * as THREE from 'three';
import { T, town, hudFor, createCaptions, capsOf, createMonster, monsterIdle, hussFx, hussPose, hussWords, pulse, shake, MZ, MENACE, darken, ROAD } from './common.js';
const OZ = 14 - 3.6 * 2.6, HUSS = 0.1 + 0.94;
export default {
  duration: 2.0, mood: 'day', bloom: 0.35,
  setup(ctx) {
    town(ctx, { crowd: false });
    const m = createMonster(); m.root.position.set(0, ROAD, MZ); ctx.scene.add(m.root);
    const ohm = ctx.createOhm(); ohm.root.position.set(0, ROAD, OZ); ohm.root.rotation.y = Math.PI; ctx.scene.add(ohm.root);
    const fx = hussFx(ctx.scene, { rings: 5, sparks: 120, scale: 4 });
    const hud = hudFor(ctx);
    const shots = [{ t0: HUSS, from: new THREE.Vector3(0, 4.9, OZ - 0.9), to: new THREE.Vector3(0, 28, MZ + 3), dur: 0.45 }];
    return { m, ohm, fx, shots, words: hussWords(hud, [HUSS], { size: 260 }), caps: createCaptions(hud, capsOf('shot14'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    const inhale = A.progress(t, 0.3, 0.95) * (1 - A.progress(t, HUSS - 0.05, HUSS));
    const k = pulse(t, HUSS, 0.08, 0.35, 0.3);
    S.ohm.setPose(A.addPose(A.addPose(hussPose(k), { torso: [-0.22 * inhale, 0, 0], head: [-0.25 * inhale, 0, 0], shoulderL: [0.2 * inhale, 0, 0.3 * inhale], shoulderR: [0.2 * inhale, 0, -0.3 * inhale] }), A.idle(t)));
    S.ohm.setExpression(k > 0.3 ? 'surprised' : 'determined', A.isBlinking(t));
    const hit = A.progress(t, HUSS + 0.45, HUSS + 0.6);
    S.m.setPose(A.blendPose({ ...monsterIdle(t), head: [0.35, 0, 0], torso: [0.12, 0, 0] }, { ...monsterIdle(t), head: [-0.5, 0, 0], torso: [-0.25, 0, 0], shoulderL: [-0.8, 0, 0.9], shoulderR: [-0.8, 0, -0.9] }, hit));
    S.m.setExpression(hit > 0.5 ? 'surprised' : 'angry');
    S.fx.update(t, S.shots);
    lib.cameraAt(camera, [
      [0, { pos: [1.0, 4.3, OZ - 6.5], look: [0, 4.6, OZ], fov: 40 }], [0.98, { pos: [0.8, 4.2, OZ - 5.5], look: [0, 4.7, OZ], fov: 40 }],
      [1.14, { pos: [5, 2.6, OZ + 12], look: [0, 14, -30], fov: 46 }, A.ease.out], [2.0, { pos: [4.5, 2.4, OZ + 10], look: [0, 22, MZ], fov: 46 }],
    ], t);
    shake(camera, t, [HUSS, HUSS + 0.5], 0.4);
    lib.gradeAt(stage, [[0, MENACE], [HUSS, MENACE], [HUSS + 0.3, 'normal']], t, { flash: [[HUSS + 0.45, 0.3]] });
    darken(stage, 0.18 * (1 - A.progress(t, HUSS, HUSS + 0.3)));
    S.words(t); S.caps(t);
  },
};
