// S17 33.67-36.60 "จนวันหนึ่ง พลังไฟของเด็กคนหนึ่ง ควบคุมไม่ได้" : night street. Pip panics, fire pours out of
// both hands and won't stop. Handheld shake, quick push-in.
import * as W from './common.js';
const { THREE, F, A } = W;
const PIP = [0, 0, -20];

export default {
  duration: 2.93, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -20], shadowSize: 18, lampFocus: [0, -20], lampLights: 3 });
    const pip = W.createNPC(W.NPC_PRESETS.pip); pip.root.position.set(...PIP); scene.add(pip.root);
    const by = W.crowd(scene, 3, 300, (i) => { const pos = [[-5.5, 0, -24], [5, 0, -25.5], [-2.5, 0, -29]][i]; return { pos, rotY: W.yawTo(pos, PIP) }; });
    const fx = {
      L: F.fire(scene, { size: 1.2, height: 2.4, radius: 0.35, opacity: 0.35, seed: 8 }),
      R: F.fire(scene, { size: 1.2, height: 2.4, radius: 0.35, opacity: 0.35, light: false, seed: 9 }),
      ground: F.fire(scene, { size: 1.6, height: 1.6, radius: 1.6, count: 300, opacity: 0.3, light: false, seed: 10 }),
      sparks: F.embers(scene, { center: [0, 0, -20], area: [5, 0, 5], height: 10, count: 200 }),
    };
    return { city, pip, by, fx };
  },
  update(t, ctx, { city, pip, by, fx }) {
    const T = t + 33.67; city.tick(T);
    const k = A.progress(t, 0, 2.93, A.ease.out);
    W.cam(ctx, t, [A.lerp(1.6, 0.9, k), A.lerp(3.6, 3.0, k), A.lerp(-6.5, -11.0, k)], [0, A.lerp(3.2, 2.9, k), -20], 42, 0.1 + 0.08 * A.progress(t, 0.4, 1.2));
    const panic = A.progress(t, 0.15, 0.45, A.ease.out), tr = Math.sin(T * 23) * 0.04;
    pip.setPose(A.addPose(A.blendPose(A.POSES.stand, W.POSE.panicFire, panic), { torso: [tr, 0, 0], shoulderL: [tr * 2, 0, 0], shoulderR: [-tr * 2, 0, 0] }));
    pip.setExpression(t < 0.25 ? 'surprised' : 'scared', false);
    pip.root.position.z = PIP[2] + A.progress(t, 0.3, 2.9) * 0.8;
    pip.root.updateMatrixWorld(true);
    const grow = A.progress(t, 0.2, 1.6, A.ease.in) * (1 + 0.3 * Math.sin(T * 7) * Math.sin(T * 2.9));
    const hl = pip.handWorld('L'), hr = pip.handWorld('R');
    fx.L.update({ origin: hl, intensity: 0.3 + grow, visible: t > 0.2 });
    fx.R.update({ origin: hr, intensity: 0.3 + grow, visible: t > 0.2 });
    fx.ground.update({ origin: [0, 0, pip.root.position.z + 1.6], intensity: A.progress(t, 1.2, 2.6), visible: t > 1.2 });
    fx.sparks.update({ intensity: A.progress(t, 0.4, 1.4) });
    by.forEach((n, i) => {
      const back = A.progress(t, 0.5 + i * 0.15, 1.6 + i * 0.15);
      const dir = new THREE.Vector3(n.base.pos[0] - PIP[0], 0, n.base.pos[2] - PIP[2]).normalize();
      n.root.position.set(n.base.pos[0] + dir.x * back * 2.5, 0, n.base.pos[2] + dir.z * back * 2.5);
      n.setPose(A.addPose(A.blendPose(A.POSES.shocked, A.POSES.stepBack, back), A.idle(T + i))); n.setExpression('scared', A.isBlinking(T, i));
    });
  },
};
