// S04 5.68-6.80 "ไม่มี" : close-up. Ohm lifts his right hand palm up and looks at it. Nothing happens. (music cuts)
import * as W from './common.js';
const { A } = W;
const OHM = [0, 0, -8];

export default {
  duration: 1.12, mood: 'mystery', bloom: 0.5,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'dusk', shadowCenter: [0, 0, -8], shadowSize: 16, lampFocus: [0, -8], lampLights: 4 });
    const ohm = createOhm(); ohm.root.position.set(...OHM); scene.add(ohm.root);
    return { city, ohm };
  },
  update(t, ctx, { city, ohm }) {
    city.tick(t + 5.68);
    const lift = A.progress(t, 0.0, 0.5, A.ease.out);
    const pose = A.blendPose(A.addPose(A.POSES.stand, { head: [0.1, 0, 0] }), { head: [0.5, -0.5, 0.08], torso: [0.05, -0.08, 0], shoulderR: [-1.25, 0.35, -0.05], elbowR: [-1.55, 0, 0], shoulderL: [0.05, 0, 0.08] }, lift);
    ohm.setPose(A.addPose(pose, A.idle(t + 5.68, 0.4))); ohm.setExpression('serious', false);
    const k = A.progress(t, 0, 1.12, A.ease.inOut);
    // rack from hand to face
    W.cam(ctx, t, [A.lerp(2.6, 1.9, k), A.lerp(7.6, 7.0, k), -8 + A.lerp(11.5, 9.5, k)], [A.lerp(-0.6, -0.3, k), A.lerp(4.0, 4.6, k), -7.6], 34);
  },
};
