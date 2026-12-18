// Huss part 2 — scene 16: "เพราะ... ไม่มีใครโกรธได้ ตอนที่กำลังขำ" — warm close shot: Ohm holds the tiny monster,
// who is still giggling in his hands; the townsfolk come back and gather behind him.
import * as THREE from 'three';
import { T, town, hudFor, createCaptions, capsOf, createMonster, monsterLaugh, WARM, ROAD } from './common.js';
import { handOf } from '../../lib/forms.js';
const OZ = -40;
const hold = { shoulderL: [-0.55, 0, 0.3], shoulderR: [-0.55, 0, -0.3], elbowL: [-1.0, 0, 0], elbowR: [-1.0, 0, 0], head: [0.32, 0, 0] };
export default {
  duration: 3.9, mood: 'day', bloom: 0.35,
  setup(ctx) {
    const crowd = town(ctx, { duration: 3.9, extraStanders: [
      { x: -5, z: OZ - 7, y: ROAD, ry: 0.3, kind: 'idle' }, { x: 5.5, z: OZ - 8, y: ROAD, ry: -0.3, kind: 'talk' },
      { x: -9, z: OZ - 11, y: ROAD, ry: 0.5, kind: 'idle' }, { x: 8.5, z: OZ - 12, y: ROAD, ry: -0.4, kind: 'idle' }, { x: 1.5, z: OZ - 13, y: ROAD, ry: 0, kind: 'talk' },
    ] });
    const ohm = ctx.createOhm(); ohm.root.position.set(0, ROAD, OZ); ctx.scene.add(ohm.root);
    const m = createMonster({ size: 0.17 }); ctx.scene.add(m.root);
    return { crowd, ohm, m, a: new THREE.Vector3(), b: new THREE.Vector3(), caps: createCaptions(hudFor(ctx), capsOf('shot16'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t); S.crowd.update(t);
    S.crowd.people.forEach((q) => { if (q.type !== 'walk' && q.type !== 'path') q.p.setExpression('happy', false); });
    const look = A.progress(t, 1.0, 1.4) * (1 - A.progress(t, 2.6, 3.0));
    S.ohm.setPose(A.addPose({ ...hold, head: [0.32 - 0.4 * look, 0, 0] }, A.idle(t)));
    S.ohm.setExpression(t > 2.6 ? 'happy' : 'smile', A.isBlinking(t));
    S.ohm.root.updateMatrixWorld(true);
    handOf(S.ohm, 'L').getWorldPosition(S.a); handOf(S.ohm, 'R').getWorldPosition(S.b);
    S.m.root.position.addVectors(S.a, S.b).multiplyScalar(0.5); S.m.root.position.y += 0.05; S.m.root.position.z += 0.15;
    S.m.setPose({ ...monsterLaugh(t, 0.8), hipL: [-1.5, 0, 0.2], hipR: [-1.5, 0, -0.2], kneeL: [1.4, 0, 0], kneeR: [1.4, 0, 0] });
    S.m.setExpression(t > 2.7 ? 'happy' : 'laugh');
    lib.cameraAt(camera, [[0, { pos: [1.0, 6.2, OZ + 10], look: [0, 3.7, OZ], fov: 40 }], [3.9, { pos: [0.6, 6.0, OZ + 7.8], look: [0, 3.6, OZ], fov: 40 }]], t);
    lib.gradeAt(stage, [[0, WARM]], t);
    S.caps(t);
  },
};
