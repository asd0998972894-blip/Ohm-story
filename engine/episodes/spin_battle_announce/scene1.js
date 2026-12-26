// Scene 1: the hook. Ohm in front of the spinning wheel, fast push-in, "10 people a week".
import { createWheel } from '../../lib/wheel.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import { softBurst, base, big, pop, shake, ARENA_TOP } from './common.js';
import { SCENES, B } from './vo_cues.js';
export default {
  duration: SCENES[1] - SCENES[0], mood: 'sunset', bloom: 0.3,
  setup(ctx) {
    const S = base(ctx, 0), { scene, createOhm } = ctx;
    const wheel = createWheel({ radius: 3.5, standHeight: 5.6, weighted: true, faces: WHEELS_V2 }); wheel.root.position.set(0, ARENA_TOP, -3.6); scene.add(wheel.root);
    const ohm = createOhm(); ohm.root.position.set(0, ARENA_TOP, 1.2); scene.add(ohm.root);
    const h = S.hud;
    return { ...S, wheel, ohm, burst: softBurst(scene, { seed: 3 }),
      a: big(h, 'SPIN BATTLE', { size: 150, stroke: '#4a0c8a', strokeWidth: 24 }, { y: 1690 }), b: big(h, 'รูปแบบใหม่!', { size: 120, color: '#ffffff', stroke: '#b3202a', strokeWidth: 20 }, { y: 1520 }),
      c: big(h, '10 คน / สัปดาห์', { size: 128, bg: '#b3202a', border: '#ffc94a', pad: 30, radius: 34, color: '#fff' }, { y: 640 }) };
  },
  update(tt, { camera, actions: A, lib }, S) {
    const t = tt + S.T0; S.arena.update(t);
    const angle = -t * 5.2 - Math.sin(t * 2) * 0.3; S.wheel.update(t, { angle, speed: 5, face: 0 });
    S.ohm.setPose(A.addPose(A.poseAt([[0, 'fightReady'], [0.25, 'fightReady'], [0.6, 'victory'], [1.6, 'victory'], [B.ten1 - 0.2, 'alert'], [B.ten1 + 0.05, 'pointFwd']], t, A.ease.out), A.idle(t, 1.6)));
    S.ohm.root.position.y = ARENA_TOP + Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - 0.35) / 0.5)) * Math.PI)) * 1.1;
    S.ohm.setExpression(t < 1.7 ? 'happy' : 'determined', A.isBlinking(t, 1));
    lib.cameraAt(camera, [[0, { pos: [5, 10, 27], look: [0, 5, -2], fov: 40 }], [0.7, { pos: [-1.2, 4.6, 17.5], look: [0, 5.2, -1], fov: 40 }, A.ease.out], [B.ten1, { pos: [0.6, 4.2, 15.8], look: [0, 5, -1], fov: 40 }, A.ease.linear], [B.ten1 + 0.3, { pos: [0.3, 4.6, 14.8], look: [0, 5.2, 0], fov: 40 }, A.ease.out], [3.4, { pos: [0, 4.5, 14.2], look: [0, 5.2, 0], fov: 40 }]], t);
    shake(camera, t, B.ten1, 0.16);
    S.burst.update(t, t < B.ten1 ? 0.4 : B.ten1, S.ohm.root.position, 0xffc83a);
    pop(S.a, t, 0.12); pop(S.b, t, 0.95, null, -0.04); pop(S.c, t, B.ten1, null, 0.03);
    S.subs(t, { hide: t > B.ten1 - 0.35 });
  },
};
