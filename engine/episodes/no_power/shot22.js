// S22 47.05-49.06 "ไฟก็ดับลง" : front tracking, Ohm walks toward us through the fire. Every flame near his path
// dies in a spreading ring; a cool violet circle glows on the ground round his feet. Bass drop at 47.5.
import * as W from './common.js';
const { F, A } = W;

export default {
  duration: 2.01, mood: 'mystery', bloom: 0.5,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -14], shadowSize: 20, lampFocus: [0, -14], lampLights: 2 });
    W.C.setCityPower(0.4, 'street');
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const fx = {
      street: F.streetFire(scene, { center: [0, 0, -21], size: [11, 9], height: 7, seed: 71 }),
      ring: F.groundRing(scene, { color: W.COL.nul, radius: 3.4, width: 0.25 }),
      pulse: F.groundRing(scene, { color: W.COL.nul, radius: 2, width: 0.5, fill: 0, runes: false, size: 40 }),
      ash: F.embers(scene, { center: [0, 0, -14], area: [12, 0, 12], height: 14, count: 260 }),
    };
    return { city, ohm, fx };
  },
  update(t, ctx, { city, ohm, fx }) {
    const T = t + 47.05; city.tick(T);
    const z = -9.5 - t * 2.6;
    ohm.root.position.set(0.2, 0, z);
    ohm.setPose(A.addPose(A.walk(T, { speed: 0.85 }), A.idle(T, 0.2))); ohm.setExpression('determined', A.isBlinking(T));
    W.cam(ctx, t, [1.4, 9.5, z - 13], [0.2, 3.2, z + 1], 46, 0.02);
    const r = 2.9 + 0.8 * A.progress(t, 0.4, 0.9);
    fx.street.update(T, { intensity: 1.15, killA: [0.2, 0, -4], killB: [0.2, 0, z - 2.5], killRadius: r });
    fx.ring.update({ center: ohm.root.position, radius: 2.6 + Math.sin(T * 3) * 0.15, intensity: A.progress(t, 0, 0.3) });
    const p = A.progress(t, 0.45, 1.3, A.ease.out);
    fx.pulse.update({ center: ohm.root.position, radius: 2 + p * 12, intensity: t > 0.45 ? (1 - p) * 1.4 : 0 });
    fx.ash.update({ intensity: 1 });
  },
};
