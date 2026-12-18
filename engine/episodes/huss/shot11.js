// Huss part 2 — scene 11: "คนบินพุ่งเข้าไป... โดนดีดกระเด็น!" — the flyer dashes at the monster's head like a
// superhero; the monster flicks him with one finger and he spins away into the sky with a twinkle.
import * as THREE from 'three';
import { T, town, castee, hudFor, createCaptions, capsOf, createMonster, monsterIdle, MZ, MENACE, darken, ROAD } from './common.js';
const HIT = 0.15 + 1.51;
const START = new THREE.Vector3(12, 8, 6), FACE = new THREE.Vector3(3.5, 28, MZ + 4), AWAY = new THREE.Vector3(60, 85, -150);
export default {
  duration: 2.9, mood: 'day', bloom: 0.35,
  setup(ctx) {
    town(ctx, { crowd: false });
    const m = createMonster(); m.root.position.set(0, ROAD, MZ); ctx.scene.add(m.root);
    const p = castee(ctx.scene, 'fly');
    const star = T.glowSprite(ctx.scene, { color: 0xffffff, size: 6, intensity: 3, position: AWAY.toArray() });
    return { m, p, star, v: new THREE.Vector3(), caps: createCaptions(hudFor(ctx), capsOf('shot11'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    // flyer: dash in (superman pose), get flicked, spin away
    const dash = A.progress(t, 0.15, HIT, A.ease.in), away = A.progress(t, HIT, 2.7, A.ease.out);
    const dir = new THREE.Vector3().subVectors(FACE, START);
    if (t < HIT) {
      S.v.lerpVectors(START, FACE, dash); S.p.holder.position.copy(S.v);
      S.p.holder.rotation.set(0, Math.atan2(dir.x, dir.z), 0); S.p.root.rotation.set(1.2 * A.progress(t, 0.1, 0.5), 0, 0);
      S.p.setPose({ shoulderL: [-3.0, 0, 0.1], shoulderR: [-0.2, 0, -0.2], elbowL: [0, 0, 0], hipL: [0.2, 0, 0], hipR: [0.4, 0, 0], kneeR: [0.6, 0, 0], head: [-0.6, 0, 0] });
      S.p.setExpression('determined', false);
    } else {
      S.v.lerpVectors(FACE, AWAY, away); S.p.holder.position.copy(S.v);
      S.p.root.rotation.set(t * 18, t * 7, 0);
      S.p.setPose({ shoulderL: [-2.6, 0, 0.6], shoulderR: [-2.6, 0, -0.6], hipL: [-0.4, 0, 0.4], hipR: [-0.4, 0, -0.4] });
      S.p.setExpression('surprised', false);
    }
    S.p.holder.visible = away < 0.97;
    const tw = A.progress(t, 2.55, 2.7) * (1 - A.progress(t, 2.75, 2.9));
    S.star.scale.setScalar(0.001 + 14 * tw); S.star.material.rotation = t * 4;
    // monster: notices, lifts its right hand, flicks
    const lift = A.progress(t, 0.7, 1.4), flick = A.progress(t, HIT - 0.06, HIT + 0.04);
    const ready = { shoulderR: [-1.9, 0.4, -0.5], elbowR: [-1.3, 0, 0], head: [-0.15, -0.3, 0], torso: [0, -0.2, 0] };
    const done = { shoulderR: [-2.3, -0.3, -0.9], elbowR: [-0.3, 0, 0], head: [-0.15, -0.2, 0], torso: [0, 0.15, 0] };
    S.m.setPose(A.blendPose(A.blendPose(monsterIdle(t), ready, lift), done, flick));
    S.m.setExpression(flick > 0.5 ? 'happy' : 'angry');
    lib.cameraAt(camera, [[0, { pos: [7, 5, 24], look: [8, 12, -10], fov: 46 }], [HIT, { pos: [6, 6, 22], look: [3, 24, -40], fov: 46 }], [2.9, { pos: [6, 7, 21], look: [18, 40, -80], fov: 48 }]], t);
    lib.gradeAt(stage, [[0, MENACE]], t); darken(stage, 0.15);
    S.caps(t);
  },
};
