// Huss part 2 — scene 13: "ผมเดินเข้าไป... ช้า ๆ" — low camera behind Ohm as he walks slowly toward the monster,
// which looms over him and looks down.
import { T, town, hudFor, createCaptions, capsOf, createMonster, monsterIdle, MZ, MENACE, darken, ROAD } from './common.js';
const Z0 = 14, V = 3.6;
export default {
  duration: 2.6, mood: 'day', bloom: 0.3,
  setup(ctx) {
    town(ctx, { crowd: false });
    const m = createMonster(); m.root.position.set(0, ROAD, MZ); ctx.scene.add(m.root);
    const ohm = ctx.createOhm(); ohm.root.rotation.y = Math.PI; ctx.scene.add(ohm.root);
    return { m, ohm, caps: createCaptions(hudFor(ctx), capsOf('shot13'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    const z = Z0 - V * t;
    S.ohm.root.position.set(0, ROAD, z);
    S.ohm.setPose(A.walkBlocky(t, { style: 'slow' }));
    S.ohm.setExpression('determined', A.isBlinking(t));
    S.m.setPose({ ...monsterIdle(t), head: [0.35, 0, 0], torso: [0.12, 0, 0] });
    S.m.setExpression('angry');
    lib.setCam(camera, { pos: [1.4, 2.0, z + 10 + t * 0.4], look: [0.2, 14 + t * 1.5, MZ], fov: 46 }, t);
    lib.gradeAt(stage, [[0, MENACE]], t); darken(stage, 0.18);
    S.caps(t);
  },
};
