// S26 56.64-60.00 "คนทั้งเมือง ก็เริ่มกลัวผม" : close-up, slow push into Ohm's eyes, purple rim light.
// The street lights flicker back on behind him (57.8). Title goes on top in the edit (58.9-60.0).
import * as W from './common.js';
const { THREE, C, A } = W;
const OHM = [0.2, 0, -15];

export default {
  duration: 3.36, mood: 'mystery', bloom: 0.55,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -15], shadowSize: 10, lampFocus: [0, -26], lampLights: 3 });
    C.setCityPower(0.15, 'city'); C.setCityPower(0.15, 'plaza');
    const ohm = createOhm(); ohm.root.position.set(...OHM); scene.add(ohm.root);
    const rimA = new THREE.PointLight(W.COL.nul, 110, 12, 1.5); rimA.position.set(-2.4, 7.2, -17.8); scene.add(rimA);
    const rimB = new THREE.PointLight(0xb46cff, 70, 12, 1.5); rimB.position.set(2.6, 6.2, -17.6); scene.add(rimB);
    const key = new THREE.PointLight(0x8090c0, 25, 14, 1.5); key.position.set(1.5, 6, -9); scene.add(key);
    return { city, ohm };
  },
  update(t, ctx, { city, ohm }) {
    const T = t + 56.64; city.tick(T);
    C.setCityPower(W.flick(t, 1.16, 0, 1, 0.55, 4), 'street');
    const up = A.progress(t, 0.35, 1.5, A.ease.inOut);
    ohm.setPose(A.addPose(A.POSES.stand, A.addPose({ head: [A.lerp(0.32, -0.02, up), 0, 0] }, A.idle(T, 0.4)))); ohm.setExpression('serious', A.isBlinking(T + 1.3));
    const k = A.progress(t, 0, 3.36, A.ease.inOut);
    W.cam(ctx, t, [A.lerp(0.5, 0.25, k), A.lerp(5.2, 5.0, k), OHM[2] + A.lerp(9.0, 4.6, k)], [0.2, A.lerp(4.7, 4.95, k), OHM[2]], 30);
  },
};
