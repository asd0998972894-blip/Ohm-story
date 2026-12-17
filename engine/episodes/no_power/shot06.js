// S06 9.60-11.40 "เพื่อนผมได้พลังไฟ" : low angle on the pedestal. Blaze touches the crystal, it flashes orange,
// he spins round to the crowd with fire bursting from both hands, grinning.
import * as W from './common.js';
const { THREE, F, A } = W;
const TY = W.stepY(W.plazaR(...W.TOUCH));

export default {
  duration: 1.8, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'golden', shadowCenter: [0, 0, -98], shadowSize: 22, plazaFocus: [0, -92], plazaLights: 2, lampLights: 1 });
    const blaze = W.createNPC(W.NPC_PRESETS.blaze); blaze.root.position.set(W.TOUCH[0], TY, W.TOUCH[1]); scene.add(blaze.root);
    const q = W.queue(scene, createOhm, ['skye', 'ohm', 'volt', 'q501', 'q502']);
    const people = W.plazaCrowd(scene, { n: 12, seed: 200 });
    const fx = { L: F.fire(scene, { size: 1.1, height: 2.0, seed: 3, daylight: true }), R: F.fire(scene, { size: 1.1, height: 2.0, light: false, seed: 4, daylight: true }) };
    return { city, blaze, q, people, fx };
  },
  update(t, ctx, { city, blaze, q, people, fx }) {
    const T = t + 9.6; city.tick(T);
    const c = city.crystal;
    const flash = A.progress(t, 0.42, 0.6, A.ease.out);
    c.setColor(new THREE.Color(W.COL.cyan).lerp(new THREE.Color(W.COL.fire), flash).getHex());
    c.setIntensity(1 + flash * 0.5 * Math.exp(-Math.max(0, t - 0.6) * 2.5) + flash * 0.15);
    const k = A.progress(t, 0, 1.8, A.ease.out);
    W.cam(ctx, t, [A.lerp(-7.4, -6.6, k), A.lerp(2.0, 2.3, k), A.lerp(-87.6, -88.8, k)], [0, A.lerp(7.0, 6.4, k), W.TOUCH[1]], 46, flash > 0 && t < 0.9 ? 0.06 : 0);

    // touch -> turn round (via his left) -> fire hands
    const turn = A.progress(t, 0.72, 1.15, A.ease.inOut);
    blaze.root.rotation.y = Math.PI + turn * Math.PI;
    const touch = A.blendPose(A.POSES.stand, A.POSES.touch, A.progress(t, 0, 0.4));
    const show = A.addPose(A.POSES.castFire, { shoulderL: [-0.5, 0, 0.4], shoulderR: [-0.5, 0, -0.4], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [-0.15, 0, 0] });
    blaze.setPose(A.addPose(A.blendPose(touch, show, A.progress(t, 0.75, 1.1)), A.idle(T)));
    blaze.setExpression(t < 0.5 ? 'determined' : t < 1.0 ? 'surprised' : 'laugh', false);
    blaze.root.updateMatrixWorld(true);
    const fk = A.progress(t, 0.85, 1.15, A.ease.out);
    fx.L.update({ origin: blaze.handWorld('L'), intensity: fk * (1 + 0.15 * Math.sin(t * 9)), visible: fk > 0.01 });
    fx.R.update({ origin: blaze.handWorld('R'), intensity: fk, visible: fk > 0.01 });

    Object.entries(q).forEach(([name, ch], i) => {
      ch.setPose(A.addPose(name === 'ohm' ? A.POSES.lookUp : A.POSES.relaxed, A.idle(T + i)));
      ch.setExpression(name === 'ohm' ? 'surprised' : 'surprised', A.isBlinking(T, i));
    });
    W.idleCrowd(people, T, { poses: t > 1.0 ? ['cheer', 'relaxed', 'cheer', 'shocked'] : ['relaxed', 'stand'], faces: t > 1.0 ? ['happy', 'surprised', 'laugh', 'surprised'] : ['neutral', 'smile'], laugh: true });
  },
};
