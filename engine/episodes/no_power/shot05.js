// S05 6.80-9.60 "วันเกิดสิบห้าปี ทุกคนต้องไปแตะคริสตัลกลางเมือง" : golden hour plaza, wide establishing,
// slow arc round the crystal. Teens queue up to the pedestal, townspeople round the edge.
import * as W from './common.js';
const { A } = W;

export default {
  duration: 2.8, mood: 'mystery', bloom: 0.55,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'golden', shadowCenter: [0, 0, -96], shadowSize: 34, plazaFocus: [0, -88], plazaLights: 2, lampFocus: [0, -60], lampLights: 2 });
    const q = W.queue(scene, createOhm, ['blaze', 'skye', 'ohm', 'volt', 'q501', 'q502']);
    const people = W.plazaCrowd(scene, { n: 12, seed: 200 });
    return { city, q, people };
  },
  update(t, ctx, { city, q, people }) {
    const T = t + 6.8; city.tick(T);
    const k = A.progress(t, 0, 2.8, A.ease.inOut);
    const a = A.lerp(-0.13, 0.11, k), R = A.lerp(47, 44, k);
    W.cam(ctx, t, [Math.sin(a) * R, A.lerp(20, 17, k), W.PLAZA[1] + Math.cos(a) * R], [0, 6.5, W.PLAZA[1] + 3], 50);
    Object.entries(q).forEach(([name, c], i) => {
      if (name === 'ohm') { c.setPose(A.addPose(A.POSES.stand, A.idle(T))); c.setExpression('neutral', A.isBlinking(T)); return; }
      c.setPose(A.addPose(i % 2 ? A.POSES.relaxed : A.POSES.stand, A.addPose({ head: [-0.1, (i % 3 - 1) * 0.3, 0] }, A.idle(T + i))));
      c.setExpression(i % 2 ? 'smile' : 'happy', A.isBlinking(T, i));
    });
    W.idleCrowd(people, T, { poses: ['relaxed', 'stand', 'cheer', 'relaxed', 'stand'], faces: ['smile', 'neutral', 'happy', 'smile', 'surprised'] });
  },
};
