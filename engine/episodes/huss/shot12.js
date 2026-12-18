// Huss part 2 — scene 12: "ไม่มีใครสู้ได้เลย / ทุกคนหันมามองผม" — wide: the monster looms over the beaten heroes,
// Ohm stands small on the road. Then the camera comes round to Ohm's face and everybody turns to look at him.
import { T, town, castee, hudFor, createCaptions, capsOf, createCrowd, createMonster, monsterRoar, monsterIdle, lieDown, MZ, MENACE, darken, ROAD, SW } from './common.js';
const OHM = [0, 14], TURN = 2.25;
const SPOTS = [[-7, 17], [6.5, 18.5], [-11, 22], [10.5, 21], [-4, 24], [3.5, 25.5], [-14.5, 19], [14.5, 17.5]];
export default {
  duration: 3.8, mood: 'day', bloom: 0.3,
  setup(ctx) {
    town(ctx, { crowd: false });
    const m = createMonster(); m.root.position.set(0, ROAD, MZ); ctx.scene.add(m.root);
    const fire = castee(ctx.scene, 'fire'), water = castee(ctx.scene, 'water');
    const ohm = ctx.createOhm(); ohm.root.position.set(OHM[0], ROAD, OHM[1]); ohm.root.rotation.y = Math.PI; ctx.scene.add(ohm.root);
    const folk = createCrowd(ctx.scene, ctx.lib.rng(77), { standers: SPOTS.map(([x, z]) => ({ x, z, y: Math.abs(x) > 10.8 ? SW : ROAD, ry: Math.PI, kind: 'idle' })) });
    return { m, fire, water, ohm, folk, caps: createCaptions(hudFor(ctx), capsOf('shot12'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    // monster gloats
    S.m.setPose(A.blendPose(monsterIdle(t), monsterRoar(t), 0.45 + 0.1 * Math.sin(t * 3)));
    S.m.setExpression(t < 1.6 ? 'roar' : 'angry');
    // the beaten heroes lie on the road, dizzy
    lieDown(S.fire, 1, t * 0.2, { x: -6, y: ROAD, z: -14, ry: 0.4 }); S.fire.setPose({ shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [-0.2, 0, 0.3], hipR: [0, 0, -0.2] }); S.fire.setExpression('sad', false);
    lieDown(S.water, 1, t * 0.2 + 2, { x: 6, y: ROAD, z: -17, ry: -0.5 }); S.water.setPose({ shoulderL: [-0.5, 0, 0.8], shoulderR: [-2.4, 0, -0.3], kneeL: [0.6, 0, 0] }); S.water.setExpression('sad', false);
    // townsfolk stare at the monster, then turn to Ohm
    S.folk.update(t);
    S.folk.people.forEach((q, i) => {
      const k = A.progress(t, TURN + i * 0.06, TURN + 0.35 + i * 0.06, A.ease.inOut);
      const toOhm = Math.atan2(OHM[0] - q.x, OHM[1] - q.z0);
      q.p.root.rotation.y = Math.PI + (toOhm - Math.PI) * k;
      q.p.setExpression(k > 0.5 ? 'determined' : 'surprised', false);
    });
    // Ohm looks up at the monster, then around at everyone, then decides
    const around = A.progress(t, TURN + 0.1, TURN + 0.5), decide = A.progress(t, 3.15, 3.4);
    S.ohm.setPose(A.addPose(A.blendPose({ ...A.POSES.relaxed, head: [-0.35, 0, 0] }, { ...A.POSES.relaxed, head: [0, Math.sin(t * 3) * 0.5 * (1 - decide), 0] }, around), A.idle(t)));
    S.ohm.setExpression(decide > 0.5 ? 'determined' : around > 0.3 ? 'surprised' : 'sad', A.isBlinking(t));
    lib.cameraAt(camera, [
      [0, { pos: [5, 13, 42], look: [0, 10, -25], fov: 46 }], [1.95, { pos: [4, 12.5, 39], look: [0, 11, -25], fov: 46 }],
      [2.4, { pos: [1.8, 5.0, 6], look: [0, 4.6, 16], fov: 42 }], [3.8, { pos: [1.3, 4.9, 7.2], look: [0, 4.7, 16], fov: 42 }],
    ], t);
    lib.gradeAt(stage, [[0, MENACE]], t); darken(stage, 0.15);
    S.caps(t);
  },
};
