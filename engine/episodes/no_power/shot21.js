// S21 44.53-47.05 "ผมเดินเข้าไป... และทุกที่ที่ผมเดินผ่าน" : low from behind. Ohm's dark silhouette walks
// steadily toward the wall of fire; the crowd steps aside to let him through.
import * as W from './common.js';
const { THREE, F, A } = W;

export default {
  duration: 2.52, mood: 'mystery', bloom: 0.45,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -6], shadowSize: 26, lampFocus: [0, 8], lampLights: 2 });
    W.C.setCityPower(0.4, 'street');
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const crowd = W.crowd(scene, 6, 330, (i) => { const side = i % 2 ? 1 : -1; return { pos: [side * (1.8 + (i >> 1) * 1.0), 0, 4.5 - (i >> 1) * 2.4], rotY: Math.PI + side * 0.4 }; });
    const fx = {
      street: F.streetFire(scene, { center: [0, 0, -12], size: [11, 7], height: 9, seed: 71 }),
      ash: F.embers(scene, { center: [0, 0, -4], area: [12, 0, 12], height: 14, count: 260 }),
    };
    return { city, ohm, crowd, fx };
  },
  update(t, ctx, { city, ohm, crowd, fx }) {
    const T = t + 44.53; city.tick(T);
    const z = 11 - t * 2.9;
    ohm.root.position.set(0.2, 0, z);
    ohm.setPose(A.addPose(A.walk(T, { speed: 0.85 }), A.idle(T, 0.2))); ohm.setExpression('determined', A.isBlinking(T));
    W.cam(ctx, t, [1.8, A.lerp(10.5, 11.5, t / 2.52), z + 18.5], [0, 2.4, -8], 46, 0.03);
    fx.street.update(T, { intensity: 1.45 });
    fx.ash.update({ intensity: 1 });
    crowd.forEach((n, i) => {
      const side = Math.sign(n.base.pos[0]), part = A.progress(z - n.base.pos[2], 7, 3.5, A.ease.out);
      n.root.position.x = n.base.pos[0] + side * part * 2.6;
      n.root.rotation.y = n.base.rotY - side * part * 1.2;
      n.setPose(A.addPose(A.blendPose(A.POSES.relaxed, A.POSES.stepBack, part), A.idle(T + i))); n.setExpression(part > 0.2 ? 'scared' : 'surprised', A.isBlinking(T, i));
    });
  },
};
