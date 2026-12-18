// Huss part 2 — scene 10: "คนน้ำฉีดน้ำใส่... มันอาบน้ำสบายใจ" — the water girl sprays a water jet; the monster
// closes its eyes and scrubs itself like it's taking a shower.
import * as THREE from 'three';
import { T, town, castee, hudFor, createCaptions, capsOf, createMonster, monsterIdle, MZ, MENACE, darken, ROAD } from './common.js';
import { handOf, createParticles } from '../../lib/forms.js';
const WATER = [7, -12], ON = 0.45, BATH = 0.15 + 1.88;
const RY = Math.atan2(0 - WATER[0], MZ - WATER[1]);
export default {
  duration: 3.6, mood: 'day', bloom: 0.35,
  setup(ctx) {
    town(ctx, { crowd: false });
    const m = createMonster(); m.root.position.set(0, ROAD, MZ); ctx.scene.add(m.root);
    const p = castee(ctx.scene, 'water'); p.holder.position.set(WATER[0], ROAD, WATER[1]); p.holder.rotation.y = RY;
    p.setPose({ shoulderL: [-1.9, 0, 0.1], shoulderR: [-1.9, 0, -0.1] }); p.root.updateMatrixWorld(true);
    const from = new THREE.Vector3(); handOf(p, 'R').localToWorld(from.set(0, -0.3, 0)); from.x -= 0.3;
    const top = new THREE.Vector3(0.5, 27, MZ + 2);
    const beam = T.energyBeam(ctx.scene, { from: from.toArray(), to: top.toArray(), color: 0x3fb8ff, width: 1.0 });
    const drops = createParticles(ctx.scene, 260);
    return { m, p, beam, drops, top, c: new THREE.Color(), caps: createCaptions(hudFor(ctx), capsOf('shot10'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    const k = A.progress(t, ON - 0.15, ON, A.ease.out);
    const spray = { shoulderL: [-1.9, 0, 0.1], shoulderR: [-1.9, 0, -0.1], torso: [-0.1, 0, 0], head: [-0.25, 0, 0], hipL: [-0.25, 0, 0.1], kneeL: [0.25, 0, 0] };
    const conf = A.progress(t, BATH + 0.4, BATH + 0.7);
    S.p.setPose(A.addPose(A.blendPose(A.blendPose({}, spray, A.progress(t, 0.1, ON)), { shoulderR: [-0.3, 0, -0.9], elbowR: [-1.8, 0, 0], head: [0.1, 0.3, 0.25] }, conf), A.idle(t)));
    S.p.setExpression(conf > 0.5 ? 'surprised' : 'determined', false);
    S.beam.update(t, { grow: Math.min(1, A.progress(t, ON - 0.1, ON + 0.35)), width: k * (1 - A.progress(t, 3.2, 3.5)) });
    // monster: surprised -> eyes shut, happy shower scrub
    const bath = A.progress(t, BATH - 0.2, BATH + 0.15);
    const s = Math.sin(t * 10);
    const scrub = { shoulderL: [-1.3, -0.3, -0.5 + s * 0.25], elbowL: [-1.7, 0, 0], shoulderR: [-1.3, 0.3, 0.5 + s * 0.25], elbowR: [-1.7, 0, 0], head: [-0.35, Math.sin(t * 3) * 0.25, 0.1], torso: [-0.08, Math.sin(t * 5) * 0.12, 0], tail1: [0, Math.sin(t * 8) * 0.5, 0], tail2: [0, Math.sin(t * 8 + 1) * 0.4, 0] };
    S.m.setPose(A.blendPose(A.blendPose(monsterIdle(t), { ...monsterIdle(t), head: [-0.1, 0, 0] }, A.progress(t, ON, ON + 0.2)), scrub, bath));
    S.m.setExpression(bath > 0.5 ? 'relaxed' : t > ON + 0.2 ? 'surprised' : 'angry');
    // water splashing off the monster
    const on = k * (1 - A.progress(t, 3.2, 3.5));
    for (let i = 0; i < S.drops.count; i++) {
      const ph = (i * 0.618) % 1, life = 0.8, a = ((t * 1.3 + ph) % life) / life;
      if (on < 0.05 || t < ON + 0.2) { S.drops.hide(i); continue; }
      const ang = i * 2.4, sp = 6 + (i % 7);
      const x = S.top.x + Math.cos(ang) * sp * a, z = S.top.z + Math.sin(ang) * sp * a * 0.6 + 2, y = S.top.y + 3 * a - 22 * a * a;
      S.c.set(i % 3 ? 0x9fdcff : 0xffffff); S.drops.set(i, x, y, z, 0.5, 0.85 * on * (1 - a * 0.5), S.c);
    }
    S.drops.commit();
    lib.cameraAt(camera, [[0, { pos: [14.5, 3.2, 8], look: [3, 14, -45], fov: 46 }], [3.6, { pos: [14, 3.8, 5], look: [2, 18, -45], fov: 46 }]], t);
    lib.gradeAt(stage, [[0, MENACE]], t); darken(stage, 0.15);
    S.caps(t);
  },
};
