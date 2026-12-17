// S09 14.83-16.40 "ถึงตาผม..." : low angle from behind Ohm as he climbs the pedestal steps toward the tall crystal.
import * as W from './common.js';
const { A } = W;
const Z0 = -93.6, Z1 = -97.8;

export default {
  duration: 1.57, mood: 'mystery', bloom: 0.55,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'golden', shadowCenter: [0, 0, -98], shadowSize: 22, plazaFocus: [0, -96], plazaLights: 2, lampLights: 1 });
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const side = [W.createNPC(W.NPC_PRESETS.blaze), W.createNPC(W.NPC_PRESETS.skye), W.createNPC(W.NPC_PRESETS.volt)];
    [[-5.2, -98.6, 1.1], [5.0, -99.4, -1.2], [-2.6, -90.4, 2.6]].forEach(([x, z, r], i) => { side[i].root.position.set(x, W.stepY(W.plazaR(x, z)), z); side[i].root.rotation.y = r; scene.add(side[i].root); });
    const people = W.plazaCrowd(scene, { n: 12, seed: 200 });
    return { city, ohm, side, people };
  },
  update(t, ctx, { city, ohm, side, people }) {
    const T = t + 14.83; city.tick(T);
    const k = t / 1.57, z = A.lerp(Z0, Z1, k), r = W.plazaR(0.3, z);
    ohm.root.position.set(0.3, W.stepY(r), z);
    ohm.setPose(A.addPose(A.walk(T, { speed: 0.75 }), { torso: [0.08, 0, 0] })); ohm.setExpression('determined', A.isBlinking(T));
    W.cam(ctx, t, [2.6, A.lerp(1.0, 1.8, k), z + A.lerp(14.5, 13.0, k)], [0, A.lerp(7.5, 8.5, k), -104], 46);
    side.forEach((n, i) => { n.setPose(A.addPose(A.POSES.relaxed, A.idle(T + i))); n.setExpression(['smirk', 'neutral', 'smirk'][i], A.isBlinking(T, i)); });
    W.idleCrowd(people, T, { poses: ['relaxed', 'stand', 'armsCrossed'], faces: ['neutral', 'surprised', 'neutral', 'smirk'] });
  },
};
