// S07 11.40-12.90 "อีกคนลอยได้" : Skye touches the crystal, white flash, she floats up off the pedestal. Camera tilts up with her.
import * as W from './common.js';
const { THREE, F, A } = W;
const TY = W.stepY(W.plazaR(...W.TOUCH));

export default {
  duration: 1.5, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'golden', shadowCenter: [0, 0, -98], shadowSize: 22, plazaFocus: [0, -92], plazaLights: 2, lampLights: 1, crystalColor: W.COL.fire });
    const skye = W.createNPC(W.NPC_PRESETS.skye); skye.root.position.set(W.TOUCH[0], TY, W.TOUCH[1]); scene.add(skye.root);
    const blaze = W.createNPC(W.NPC_PRESETS.blaze); blaze.root.position.set(-4.6, W.stepY(5.4), -101.8); blaze.root.rotation.y = 0.9; scene.add(blaze.root);
    const q = W.queue(scene, createOhm, ['ohm', 'volt', 'q501', 'q502']);
    const people = W.plazaCrowd(scene, { n: 12, seed: 200 });
    const fx = { lev: F.levitateFx(scene, { color: 0x9fe6ff }), wind: F.groundRing(scene, { color: 0x9fe6ff, radius: 1, width: 0.3, fill: 0.0, runes: false, size: 30 }),
      bl: F.fire(scene, { size: 0.7, height: 1.2, light: false, seed: 6, daylight: true }) };
    return { city, skye, blaze, q, people, fx };
  },
  update(t, ctx, { city, skye, blaze, q, people, fx }) {
    const T = t + 11.4; city.tick(T);
    const c = city.crystal, flash = A.progress(t, 0.32, 0.48, A.ease.out);
    c.setColor(new THREE.Color(W.COL.fire).lerp(new THREE.Color(0x7fd0ff), A.progress(t, 0, 0.45)).getHex());
    c.setIntensity(0.75 + flash * 0.3 * Math.exp(-Math.max(0, t - 0.48) * 2.5));

    const rise = A.progress(t, 0.45, 1.5, A.ease.inOut), hv = A.hover(T, { amp: 0.12, speed: 2 });
    skye.root.position.y = TY + rise * 3.4 + hv.y * rise;
    skye.root.rotation.y = Math.PI + A.progress(t, 0.5, 1.3) * Math.PI * 0.85; skye.root.rotation.z = hv.sway * rise;
    skye.setPose(A.addPose(A.blendPose(A.blendPose(A.POSES.stand, A.POSES.touch, A.progress(t, 0, 0.3)), A.POSES.levitate, A.progress(t, 0.45, 0.9)), A.idle(T)));
    skye.setExpression(t < 0.5 ? 'determined' : 'happy', false);
    const y = A.lerp(6.0, 9.6, A.progress(t, 0.4, 1.5));
    W.cam(ctx, t, [A.lerp(7.6, 7.0, t / 1.5), A.lerp(3.4, 4.8, rise), -87.4], [0, y, W.TOUCH[1] - 0.5], 44);

    blaze.setPose(A.addPose(A.POSES.palmUp, A.addPose({ head: [-0.35, 0, 0] }, A.idle(T)))); blaze.setExpression('smile', false);
    blaze.root.updateMatrixWorld(true); fx.bl.update({ origin: blaze.handWorld('R') });
    fx.lev.update(T, skye.root.position, A.progress(t, 0.4, 0.7), TY);
    const wk = A.progress(t, 0.35, 1.2, A.ease.out);
    fx.wind.update({ center: [W.TOUCH[0], TY + 0.05, W.TOUCH[1]], radius: 1 + wk * 9, intensity: (t > 0.35 ? 1 - wk : 0) * 1.2 });
    Object.entries(q).forEach(([name, ch], i) => { ch.setPose(A.addPose(A.POSES.lookUp, A.idle(T + i))); ch.setExpression(name === 'ohm' ? 'surprised' : 'happy', A.isBlinking(T, i)); });
    W.idleCrowd(people, T, { poses: ['lookUp', 'cheer', 'lookUp', 'shocked'], faces: ['surprised', 'happy', 'surprised', 'smile'] });
  },
};
