// S18 36.60-38.70 "ไฟลุกไปทั้งถนน" : wide, crane up and back. The fire spreads along the street, shop awnings catch,
// smoke rises, people run toward camera, the street lights flicker and drop to 40% (37.2).
import * as W from './common.js';
const { C, F, A } = W;

export default {
  duration: 2.1, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -16], shadowSize: 30, lampFocus: [0, -6], lampLights: 3 });
    const fires = [
      F.streetFire(scene, { center: [0, 0, -22], size: [6, 5], height: 6, lights: 1, seed: 11 }),
      F.streetFire(scene, { center: [-4, 0, -33], size: [8, 7], height: 7, lights: 1, seed: 21 }),
      F.streetFire(scene, { center: [4, 0, -13], size: [6, 5], height: 5, lights: 1, seed: 31 }),
    ];
    const awn = [F.fire(scene, { origin: [11.6, 4.2, -18], size: 2.2, height: 3, radius: 1.6, count: 300, opacity: 0.35, seed: 41 }),
      F.fire(scene, { origin: [-11.6, 4.2, -27], size: 2.2, height: 3, radius: 1.6, count: 300, opacity: 0.35, seed: 42 })];
    const runners = W.crowd(scene, 4, 320, (i) => ({ pos: [[-6.5, 0, -12], [6.2, 0, -13], [-4.2, 0, -16.5], [4.6, 0, -17.5]][i], rotY: 0 }));
    const pip = W.createNPC(W.NPC_PRESETS.pip); pip.root.position.set(-2.2, 0, -14); scene.add(pip.root); runners.push(pip); pip.base = { pos: [-2.2, 0, -14.5], rotY: 0 };
    return { city, fires, awn, runners };
  },
  update(t, ctx, { city, fires, awn, runners }) {
    const T = t + 36.6; city.tick(T);
    C.setCityPower(W.flick(t, 0.55, 1, 0.4, 0.5, 3), 'street');
    const k = A.progress(t, 0, 2.1, A.ease.inOut);
    W.cam(ctx, t, [A.lerp(0.5, 2.5, k), A.lerp(5, 13, k), A.lerp(5, 17, k)], [0, A.lerp(4.5, 3.0, k), -22], 46, 0.05);
    fires[0].update(T, { intensity: A.lerp(0.6, 1.25, A.progress(t, 0, 0.9)) });
    fires[1].update(T, { intensity: A.progress(t, 0.25, 1.3) * 1.1 });
    fires[2].update(T, { intensity: A.progress(t, 0.6, 1.8) });
    awn[0].update({ intensity: A.progress(t, 0.4, 1.2), visible: t > 0.4 });
    awn[1].update({ intensity: A.progress(t, 0.9, 1.7), visible: t > 0.9 });
    runners.forEach((n, i) => {
      n.root.position.z = n.base.pos[2] + t * (4.2 + (i % 3) * 0.6);
      n.root.position.x = n.base.pos[0] + Math.sign(n.base.pos[0]) * t * 0.5;
      n.setPose(A.addPose(A.walk(T + i * 0.3, { speed: 1.6, run: true }), i % 2 ? W.POSE.shield : {})); n.setExpression('scared', false);
    });
  },
};
