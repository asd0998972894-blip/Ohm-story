// RETREAT: "the fifth element... impossible" — the commander, shaken, sweeps his arm; the soldiers turn and leave.
import * as W from '../../lib/world.js';
import { dur, temple, army, HOLD, setCam, L3 } from './common.js';
export default {
  duration: dur(16), mood: 'mystery', bloom: 0.5,
  setup({ scene, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    set.doorLight.intensity = 12;
    const c = W.createCommander(); c.root.position.set(0, 0, 9.8); c.root.rotation.y = Math.PI; scene.add(c.root);
    const a = army(scene, { rows: 2, cols: 3, z0: 12, dx: 4.4, dz: 3.2, torchIdx: [0, 5] });
    return { ...set, c, a };
  },
  update(t, { camera, actions: A }, { dust, c, a }) {
    const D = dur(16), sweep = A.progress(t, 2.9, 3.6, A.ease.out), turnC = A.progress(t, 4.4, 5.4, A.ease.inOut);
    let pose = A.addPose(A.POSES.shocked, { head: [Math.sin(t * 18) * 0.03, 0, 0] });
    pose = A.blendPose(pose, { shoulderL: [-1.4, 0, 1.2], elbowL: [-0.2, 0, 0], head: [0, 0.4, 0], torso: [0, 0.2, 0] }, sweep);
    c.setPose(A.addPose(pose, { capeSway: sweep * 0.2 })); c.setExpression(sweep > 0.4 ? 'angry' : 'shocked');
    c.root.rotation.y = Math.PI - turnC * Math.PI * 0.85;
    a.list.forEach(({ s, ph, z0, x0 }, i) => {
      const tt = A.progress(t, 3.6 + i * 0.12, 4.3 + i * 0.12, A.ease.inOut);
      s.root.rotation.y = Math.PI * (1 - tt);
      const go = Math.max(0, t - 4.2 - i * 0.12);
      s.root.position.set(x0, 0, z0 + go * 2.6);
      s.setPose(A.addPose(go > 0 ? A.walk(t + ph, { speed: 0.9 }) : A.idle(t + i), HOLD));
    });
    a.torches.forEach((f) => f.update(t)); dust.update(t, { drift: 0.3 });
    const k = A.progress(t, 0, D, A.ease.inOut);
    setCam(camera, L3(A, [-1.6, 6.4, 3.8], [-3.5, 8.5, -2.0], k), L3(A, [0, 7.2, 9.8], [0, 6, 12], k), A.lerp(36, 46, k), t);
  },
};
