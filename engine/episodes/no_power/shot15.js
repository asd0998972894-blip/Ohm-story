// S15 28.84-30.32 "ผมเลยเลิกหวัง..." : night. Ohm sits on the kerb under a street lamp, head down. Slow push-in.
import * as W from './common.js';
const { F, A } = W;
const OHM = [11.85, 0, -14.4];

export default {
  duration: 1.48, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [10, 0, -15], shadowSize: 18, lampFocus: [12, -16], lampLights: 4 });
    const ohm = createOhm(); ohm.root.position.set(...OHM); ohm.root.rotation.y = -Math.PI / 2; scene.add(ohm.root);
    const dust = F.particles(scene, { count: 70, origin: [12.3, 8.6, -16], area: [1.8, 0.1, 1.8], height: 3, size: 0.07, rate: 0.12, spread: 1.0, converge: 0,
      hot: new W.THREE.Color(0xffe8c0).multiplyScalar(3), mid: new W.THREE.Color(0xffd090).multiplyScalar(2), cool: new W.THREE.Color(0xffb060).multiplyScalar(0.8), soft: 1.4, seed: 9 });
    return { city, ohm, dust };
  },
  update(t, ctx, { city, ohm }) {
    const T = t + 28.84; city.tick(T);
    ohm.setPose(A.addPose(W.POSE.sitCurb, { torso: [Math.sin(T * 1.6) * 0.015, 0, 0] })); ohm.setExpression('sad', A.isBlinking(T));
    const k = A.progress(t, 0, 1.48, A.ease.inOut);
    W.cam(ctx, t, [A.lerp(-3.5, -1.5, k), A.lerp(5.6, 5.0, k), A.lerp(-6.0, -7.4, k)], [11.4, A.lerp(5.4, 4.6, k), -15.0], 40);
  },
};
