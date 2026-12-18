// Huss part 2 — scene 8: "จนวันหนึ่ง... มีมอนสเตอร์ยักษ์บุกเมือง!" — fade in from black (time skip), the ground
// shakes, people run toward camera, a giant monster stomps down the street and roars on 'มอนสเตอร์ยักษ์'.
import { T, town, hudFor, createCaptions, capsOf, shake, panic, createMonster, monsterWalk, monsterRoar, monsterIdle, MZ, MENACE, darken, ROAD } from './common.js';
const STOP = 1.15, ROAR = 0.15 + 1.11;
export default {
  duration: 3.4, mood: 'day', bloom: 0.3,
  setup(ctx) {
    town(ctx, { crowd: false });
    const run = panic(ctx, { n: 12, zFrom: [-38, 0] });
    const m = createMonster(); m.root.position.set(0, ROAD, MZ); ctx.scene.add(m.root);
    return { run, m, caps: createCaptions(hudFor(ctx), capsOf('shot08'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t); S.run.update(t);
    const walkK = 1 - A.progress(t, STOP - 0.15, STOP + 0.1);
    S.m.root.position.z = MZ - 30 * (1 - A.progress(t, 0, STOP, A.ease.out));
    const rk = A.progress(t, ROAR - 0.1, ROAR + 0.15, A.ease.out) * (1 - A.progress(t, 2.6, 3.1));
    S.m.setPose(A.addPose(A.blendPose(A.blendPose(monsterIdle(t), monsterWalk(t, { speed: 1.1 }), walkK), monsterRoar(t), rk), {}));
    S.m.setExpression(rk > 0.3 ? 'roar' : 'angry');
    lib.cameraAt(camera, [
      [0, { pos: [5, 2.4, 24], look: [0, 7, -30], fov: 44 }],
      [1.1, { pos: [4.5, 2.0, 22], look: [0, 16, -45], fov: 44 }],
      [3.4, { pos: [3.5, 1.6, 18], look: [0, 19, -48], fov: 46 }],
    ], t);
    shake(camera, t, [0.25, 0.7, 1.15], 0.35);
    if (rk > 0.2) camera.rotation.z += Math.sin(t * 61) * 0.012 * rk;
    lib.gradeAt(stage, [[0, MENACE]], t);
    darken(stage, Math.max(0.15, 1 - A.progress(t, 0, 0.45)));
    S.caps(t);
  },
};
