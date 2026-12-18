// Huss part 2 — scene 15: "มอนสเตอร์ขำจนตัวหด... เหลือนิดเดียว!" — the monster bursts out laughing and shrinks,
// smaller and smaller in a puff of sparkles, until a tiny monster rolls on the road laughing.
import * as THREE from 'three';
import { T, town, hudFor, createCaptions, capsOf, createMonster, monsterLaugh, MZ, ROAD } from './common.js';
import { createParticles } from '../../lib/forms.js';
const S0 = 5, S1 = 0.32, A0 = 0.9, A1 = 0.15 + 2.44;
export default {
  duration: 3.8, mood: 'day', bloom: 0.35,
  setup(ctx) {
    town(ctx, { crowd: false });
    const m = createMonster(); m.root.position.set(0, ROAD, MZ); ctx.scene.add(m.root);
    const sp = createParticles(ctx.scene, 220);
    return { m, sp, c: new THREE.Color(), caps: createCaptions(hudFor(ctx), capsOf('shot15'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    const sh = A.progress(t, A0, A1, A.ease.inOut), size = S0 + (S1 - S0) * sh;
    S.m.setSize(size);
    const roll = A.progress(t, A1, A1 + 0.3);
    S.m.root.rotation.set(-Math.PI / 2 * roll, 0, roll * Math.sin(t * 10) * 0.35);
    S.m.root.position.set(0, ROAD + 1.3 * size * roll, MZ);
    S.m.setPose(A.blendPose(monsterLaugh(t), { ...monsterLaugh(t), hipL: [-0.9 - Math.sin(t * 13) * 0.5, 0, 0.2], hipR: [-0.9 + Math.sin(t * 13) * 0.5, 0, -0.2] }, roll));
    S.m.setExpression('laugh');
    // sparkle puff while shrinking
    const H = 6.2 * size;
    for (let i = 0; i < S.sp.count; i++) {
      const ph = (i * 0.618) % 1, a = ((t - A0) * 1.6 + ph) % 1;
      if (t < A0 || t > A1 + 0.4) { S.sp.hide(i); continue; }
      const ang = i * 2.4, r = (0.4 + a * 0.9) * Math.max(H * 0.5, 2.5);
      S.c.set(i % 3 ? 0xffffff : 0xffe07a);
      S.sp.set(i, Math.cos(ang) * r, ROAD + H * (0.2 + (i % 7) / 8) + a * 2, MZ + Math.sin(ang) * r * 0.6, 0.35 + Math.sqrt(size) * 0.3, 0.9 * (1 - a), S.c);
    }
    S.sp.commit();
    lib.cameraAt(camera, [
      [0, { pos: [7, 7, 14], look: [0, 19, MZ], fov: 46 }], [A0, { pos: [6.5, 7, 12], look: [0, 19, MZ], fov: 46 }],
      [A1, { pos: [2.6, 2.2, MZ + 9], look: [0, 1.2, MZ], fov: 42 }], [3.8, { pos: [2.0, 1.7, MZ + 6.8], look: [0, 0.8, MZ], fov: 42 }],
    ], t);
    lib.gradeAt(stage, [[0, 'normal']], t);
    S.caps(t);
  },
};
