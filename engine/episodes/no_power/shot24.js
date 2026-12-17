// S24 50.65-54.68 "ผมไม่ได้ไม่มีพลัง... พลังของผม คือ ทำให้พลังของทุกคน หายไป" : Ohm raises his open hand and
// an invisible wave rolls out: the flyers drop out of the sky, Volt's lightning fizzles, the last flames die,
// the street lights go out (52.5) and the whole city dims (53.0). Medium -> crane up and back to wide.
import * as W from './common.js';
const { THREE, C, F, A } = W;
const OHM = [0.2, 0, -15];
const T0 = 0.75;                                       // the wave starts
const waveR = (t) => (t < T0 ? 0 : 2 + (t - T0) * 20);

export default {
  duration: 4.03, mood: 'mystery', bloom: 0.5,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -12], shadowSize: 26, lampFocus: [0, -10], lampLights: 3 });
    const ohm = createOhm(); ohm.root.position.set(...OHM); scene.add(ohm.root);
    const flyers = [W.createNPC(W.NPC_PRESETS.skye), W.createNPC(W.randomNPC(150, { hair: 'spiky', hairColor: 0xe0c890, topColor: 0x2f6a4a, top: 'hoodie' }))];
    flyers[0].base = [-5.5, 9, -7]; flyers[1].base = [6, 10.5, -9.5];
    flyers.forEach((f, i) => { f.root.rotation.y = W.yawTo(f.base, OHM) ; scene.add(f.root); });
    const volt = W.createNPC(W.NPC_PRESETS.volt); volt.root.position.set(-6.5, 0, -4); volt.root.rotation.y = W.yawTo([-6.5, 0, -4], OHM); scene.add(volt.root);
    const blaze = W.createNPC(W.NPC_PRESETS.blaze); blaze.root.position.set(6.5, 0, -3.5); blaze.root.rotation.y = W.yawTo([6.5, 0, -3.5], OHM); scene.add(blaze.root);
    const moon = new THREE.PointLight(0x9fb4ff, 140, 45, 1.2); moon.position.set(-6, 18, -24); scene.add(moon);
    const fx = {
      far: F.streetFire(scene, { center: [0, 0, -30], size: [11, 5], height: 6, seed: 81 }),
      bolt: F.lightning(scene, { color: W.COL.volt, width: 0.07, branches: 1, light: false }),
      bl: F.fire(scene, { size: 0.8, height: 1.4, seed: 7 }), br: F.fire(scene, { size: 0.8, height: 1.4, light: false, seed: 8 }),
      wave: F.shockSphere(scene, { color: W.COL.nul }),
      ring: F.groundRing(scene, { color: W.COL.nul, radius: 2, width: 0.6, fill: 0.04, runes: false, size: 60 }),
      aura: F.groundRing(scene, { color: W.COL.nul, radius: 3.4, width: 0.25 }),
      lev: [F.levitateFx(scene, { color: 0x9fe6ff }), F.levitateFx(scene, { color: 0x9fe6ff })],
    };
    return { city, ohm, flyers, volt, blaze, fx };
  },
  update(t, ctx, { city, ohm, flyers, volt, blaze, fx }) {
    const T = t + 50.65; city.tick(T);
    const R = waveR(t);
    const hit = (pos) => { const d = Math.hypot(pos[0] - OHM[0], pos[2] - OHM[2]); return t < T0 ? 0 : A.progress(R, d - 1, d + 1.5); };
    // lights: street goes out at 52.5 (t 1.85), the city dims at 53.0 (t 2.35)
    C.setCityPower(W.flick(t, 1.85, 0.4, 0, 0.3, 7), 'street');
    C.setCityPower(W.flick(t, 2.35, 1, 0.15, 0.35, 9), 'city');
    C.setCityPower(W.flick(t, 2.35, 1, 0.15, 0.35, 11), 'plaza');
    const k = A.progress(t, 1.0, 4.03, A.ease.inOut);
    W.cam(ctx, t, W.mix3([1.8, 5.0, -5.5], [6, 23, 17], k), W.mix3([0.2, 4.6, -15], [0, 2, -14], k), A.lerp(42, 50, k), t > T0 && t < 1.3 ? 0.15 : 0.02);

    const raise = A.progress(t, 0.15, 0.7, A.ease.out);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.stand, W.POSE.openHand, raise), A.idle(T, 0.3))); ohm.setExpression('determined', A.isBlinking(T));
    const w = A.clamp01((t - T0) / 2.6);
    fx.wave.update({ center: [OHM[0], 3, OHM[2]], radius: Math.max(R, 0.01), intensity: t > T0 ? (1 - w) * 0.9 : 0 });
    fx.ring.update({ center: OHM, radius: Math.max(R, 2), intensity: t > T0 ? (1 - w) * 1.4 : 0 });
    fx.aura.update({ center: OHM, radius: 3.4 + Math.sin(T * 3) * 0.2, intensity: 0.6 + raise * 0.5 });
    fx.far.update(T, { intensity: 0.8 * (1 - hit([0, 0, -30])), killA: [0.2, 0, -4], killB: [0.2, 0, -22], killRadius: 5 });

    flyers.forEach((f, i) => {
      const [x, y, z] = f.base, h = hit(f.base), tf = Math.max(0, t - (T0 + (Math.hypot(x - OHM[0], z - OHM[2]) - 2) / 20));
      const fall = h > 0 ? Math.min(y, 0.5 * 18 * tf * tf) : 0, landed = fall >= y;
      const hv = A.hover(T, { amp: 0.3, phase: i * 2 });
      f.root.position.set(x, landed ? 0 : y - fall + (h > 0 ? 0 : hv.y), z);
      f.setPose(landed ? W.POSE.landed : h > 0 ? A.POSES.shocked : A.addPose(A.POSES.levitate, A.idle(T + i)));
      f.setExpression(h > 0 ? 'scared' : 'smirk', false);
      fx.lev[i].update(T, f.root.position, h > 0 ? 0 : 0.6);
    });
    const vh = hit([-6.5, 0, -4]);
    volt.setPose(A.addPose(A.POSES.fistUp, A.idle(T))); volt.setExpression(vh > 0.3 ? 'scared' : 'angry', false);
    volt.root.updateMatrixWorld(true);
    const fizz = vh > 0 && vh < 1 ? (W.hash01(Math.floor(T * 30)) > 0.5 ? 1 - vh : 0) : 1 - vh;
    fx.bolt.update(T, ctx.camera, F.auraPairs(volt.handWorld('R'), 1.4, 5, T), { intensity: fizz });
    const bh = hit([6.5, 0, -3.5]);
    blaze.setPose(A.addPose(A.POSES.castFire, A.idle(T))); blaze.setExpression(bh > 0.3 ? 'scared' : 'angry', false);
    blaze.root.updateMatrixWorld(true);
    fx.bl.update({ origin: blaze.handWorld('L'), intensity: 1 - bh, visible: bh < 1 }); fx.br.update({ origin: blaze.handWorld('R'), intensity: 1 - bh, visible: bh < 1 });
  },
};
