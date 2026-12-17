// S19 38.70-42.75 "คนที่มีพลังทุกคนพยายามหยุดมัน แต่ยิ่งใช้พลัง" : lateral dolly behind the heroes.
// Volt fires lightning, Skye (hovering) blasts wind, Blaze throws a fire jet: every hit makes the fire flare higher.
import * as W from './common.js';
const { THREE, F, A } = W;
const HITS = [[0.3, 1.4], [1.45, 2.5], [2.6, 3.8]];

export default {
  duration: 4.05, mood: 'mystery', bloom: 0.45,
  setup(ctx) {
    const { scene } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -14], shadowSize: 26, lampFocus: [0, -6], lampLights: 2 });
    W.C.setCityPower(0.4, 'street');
    const volt = W.createNPC(W.NPC_PRESETS.volt), skye = W.createNPC(W.NPC_PRESETS.skye), blaze = W.createNPC(W.NPC_PRESETS.blaze);
    volt.root.position.set(-5, 0, -7); volt.root.rotation.y = Math.PI + 0.15;
    skye.root.position.set(0.6, 3.0, -8.5); skye.root.rotation.y = Math.PI;
    blaze.root.position.set(5.2, 0, -7); blaze.root.rotation.y = Math.PI - 0.15;
    [volt, skye, blaze].forEach((n) => scene.add(n.root));
    const fx = {
      street: F.streetFire(scene, { center: [0, 0, -25], size: [11, 8], height: 7, seed: 51 }),
      bolt: F.lightning(scene, { color: W.COL.volt, width: 0.1, branches: 2 }),
      wind: F.stream(scene, { color: 0x9fd8ff, hot: 0xbfe6ff, size: 0.7, opacity: 0.1, spread: 2.6, rate: 1.4, count: 600, seed: 3 }),
      jet: F.stream(scene, { color: 0xff6a10, hot: 0xffb050, size: 0.9, opacity: 0.28, spread: 1.6, rate: 1.8, count: 600, seed: 4 }),
      jetL: F.fire(scene, { size: 0.7, height: 1.1, light: true, opacity: 0.35, seed: 5 }),
      lev: F.levitateFx(scene, { color: 0x9fe6ff }),
      ash: F.embers(scene, { center: [0, 0, -18], area: [12, 0, 12], height: 16, count: 300 }),
    };
    return { city, volt, skye, blaze, fx };
  },
  update(t, ctx, { city, volt, skye, blaze, fx }) {
    const T = t + 38.7; city.tick(T);
    const k = A.progress(t, 0, 4.05, A.ease.inOut);
    W.cam(ctx, t, [A.lerp(10, -7, k), A.lerp(4.6, 5.4, k), A.lerp(9, 7.5, k)], [A.lerp(3, -2, k), 5.0, -16], 46, 0.05);
    const on = HITS.map(([a, b]) => (t > a && t < b ? A.progress(t, a, a + 0.15) * (1 - A.progress(t, b - 0.15, b)) : 0));
    const flare = 0.85 + HITS.reduce((s, [a], i) => s + 0.2 * A.progress(t, a + 0.2, a + 0.7) + 0.12 * on[i] * Math.abs(Math.sin(T * 9 + i)), 0);
    fx.street.update(T, { intensity: flare });
    // heroes
    volt.setPose(A.addPose(A.blendPose(A.POSES.fightReady, W.POSE.blastR, A.progress(t, 0.15, 0.35)), A.idle(T))); volt.setExpression('angry', false);
    const hv = A.hover(T, { amp: 0.2 }); skye.root.position.y = 3.0 + hv.y; skye.root.rotation.z = hv.sway;
    skye.setPose(A.addPose(A.blendPose(A.POSES.levitate, W.POSE.pushBoth, A.progress(t, 1.3, 1.5)), A.idle(T))); skye.setExpression('determined', false);
    blaze.setPose(A.addPose(A.blendPose(A.POSES.fightReady, A.POSES.castFire, A.progress(t, 2.4, 2.6)), A.idle(T))); blaze.setExpression('angry', false);
    [volt, skye, blaze].forEach((n) => n.root.updateMatrixWorld(true));
    const vh = volt.handWorld('R');
    fx.bolt.update(T, ctx.camera, [[vh, new THREE.Vector3(-2.5, 2.5, -22)], [vh, new THREE.Vector3(-4.5, 1.5, -20)]], { intensity: on[0] });
    const sh = skye.handWorld('L').lerp(skye.handWorld('R'), 0.5);
    fx.wind.update({ a: sh, b: new THREE.Vector3(0, 2.5, -21), intensity: on[1] });
    const bh = blaze.handWorld('L').lerp(blaze.handWorld('R'), 0.5);
    fx.jet.update({ a: bh, b: new THREE.Vector3(2.5, 2, -22), intensity: on[2] });
    fx.jetL.update({ origin: bh, intensity: 0.6 + on[2], visible: t > 2.3 });
    fx.lev.update(T, skye.root.position, 0.5);
    fx.ash.update({ intensity: 1 });
  },
};
