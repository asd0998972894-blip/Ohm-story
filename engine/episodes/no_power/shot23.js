// S23 49.06-50.65 "ตอนนั้นผมถึงเข้าใจ" : close-up, slow push-in. Ohm stops in the dead fire path, embers falling,
// cool violet rim light. Surprise -> understanding.
import * as W from './common.js';
const { THREE, F, A } = W;
const OHM = [0.2, 0, -15];

export default {
  duration: 1.59, mood: 'mystery', bloom: 0.5,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -15], shadowSize: 12, lampFocus: [0, -5], lampLights: 2 });
    W.C.setCityPower(0.4, 'street');
    const ohm = createOhm(); ohm.root.position.set(...OHM); scene.add(ohm.root);
    const rimA = new THREE.PointLight(W.COL.nul, 70, 14, 1.5); rimA.position.set(-2.2, 7.5, -18.5); scene.add(rimA);
    const rimB = new THREE.PointLight(0x9fb4ff, 40, 14, 1.5); rimB.position.set(2.6, 6.5, -18); scene.add(rimB);
    const fx = {
      far: F.streetFire(scene, { center: [0, 0, -30], size: [11, 5], height: 6, seed: 81 }),
      fall: F.embers(scene, { center: [0, 0, -12], area: [6, 0, 6], height: 9, count: 220, fall: true, size: 0.12 }),
      ring: F.groundRing(scene, { color: W.COL.nul, radius: 3.4, width: 0.25 }),
    };
    return { city, ohm, fx };
  },
  update(t, ctx, { city, ohm, fx }) {
    const T = t + 49.06; city.tick(T);
    const up = A.progress(t, 0.2, 1.0, A.ease.inOut);
    ohm.setPose(A.addPose(A.POSES.stand, A.addPose({ head: [A.lerp(0.25, -0.02, up), 0, 0] }, A.idle(T, 0.5)))); ohm.setExpression(t < 0.8 ? 'surprised' : 'determined', A.isBlinking(T));
    const k = A.progress(t, 0, 1.59, A.ease.out);
    W.cam(ctx, t, [A.lerp(0.6, 0.35, k), A.lerp(5.4, 5.1, k), OHM[2] + A.lerp(9.5, 7.5, k)], [0.2, 4.9, OHM[2]], 32);
    fx.far.update(T, { intensity: 0.8, killA: [0.2, 0, -4], killB: [0.2, 0, -22], killRadius: 5 });
    fx.fall.update({ intensity: 1 });
    fx.ring.update({ center: OHM, radius: 3.4, intensity: 0.5 });
  },
};
