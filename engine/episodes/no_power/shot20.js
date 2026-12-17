// S20 42.75-44.53 "ไฟก็ยิ่งแรงขึ้น" : the fire explodes up into a pillar, a blast wave knocks the heroes back. Push-in + hard shake.
import * as W from './common.js';
const { F, A } = W;

export default {
  duration: 1.78, mood: 'mystery', bloom: 0.45,
  setup(ctx) {
    const { scene } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -12], shadowSize: 26, lampFocus: [0, -6], lampLights: 2 });
    W.C.setCityPower(0.4, 'street');
    const volt = W.createNPC(W.NPC_PRESETS.volt), skye = W.createNPC(W.NPC_PRESETS.skye), blaze = W.createNPC(W.NPC_PRESETS.blaze);
    const heroes = [[volt, -5, 0, -7, Math.PI + 0.15], [skye, 0.6, 3.0, -8.5, Math.PI], [blaze, 5.2, 0, -7, Math.PI - 0.15]];
    heroes.forEach(([n, x, y, z, r]) => { n.root.position.set(x, y, z); n.root.rotation.y = r; n.base = [x, y, z, r]; scene.add(n.root); });
    const fx = {
      street: F.streetFire(scene, { center: [0, 0, -25], size: [11, 8], height: 7, seed: 51 }),
      pillar: F.fire(scene, { origin: [-2.5, 0, -24], radius: 3.0, height: 24, size: 4.5, count: 500, opacity: 0.22, seed: 61 }),
      wave: F.shockSphere(scene, { color: 0xff8a3a }),
      ring: F.groundRing(scene, { color: 0xff7a2a, radius: 2, width: 0.8, fill: 0.0, runes: false, size: 60 }),
      burst: F.embers(scene, { center: [0, 0, -22], area: [10, 0, 10], height: 22, count: 500, size: 0.2 }),
    };
    return { city, heroes, fx };
  },
  update(t, ctx, { city, heroes, fx }) {
    const T = t + 42.75; city.tick(T);
    const boom = A.progress(t, 0.18, 0.4, A.ease.out), fade = A.progress(t, 0.5, 1.78);
    const k = A.progress(t, 0, 0.6, A.ease.out);
    W.cam(ctx, t, [0.5, A.lerp(4.8, 5.6, k), A.lerp(14, 9, k)], [0, A.lerp(5.0, 7.5, boom), -18], 50, 0.08 + 0.8 * boom * Math.exp(-Math.max(0, t - 0.3) * 2.2));
    fx.street.update(T, { intensity: 1.45 + 0.5 * boom * (1 - fade * 0.4) });
    fx.pillar.update({ intensity: boom * (1.1 - fade * 0.5), visible: t > 0.15 });
    const w = A.progress(t, 0.2, 1.0, A.ease.out);
    fx.wave.update({ center: [0, 3, -24], radius: 2 + w * 30, intensity: t > 0.2 ? (1 - w) * 0.9 : 0 });
    fx.ring.update({ center: [0, 0.05, -24], radius: 2 + w * 26, intensity: t > 0.2 ? (1 - w) * 1.4 : 0 });
    fx.burst.update({ intensity: 0.4 + 0.6 * boom });
    // heroes blown back (wave reaches them ~0.45 s)
    heroes.forEach(([n], i) => {
      const [x, y, z, r] = n.base, hit = A.progress(t, 0.42 + i * 0.03, 0.85 + i * 0.03, A.ease.out);
      n.root.position.set(x + Math.sign(x) * hit * 1.2, i === 1 ? A.lerp(y, 0.4, A.progress(t, 0.45, 1.0, A.ease.in)) : y, z + hit * 4.0);
      n.root.rotation.set(-0.35 * hit, r, 0);
      n.setPose(A.blendPose(i === 0 ? W.POSE.blastR : i === 1 ? W.POSE.pushBoth : A.POSES.castFire, A.POSES.knockedBack, hit));
      n.setExpression(hit > 0.1 ? 'scared' : 'angry', false);
    });
  },
};
