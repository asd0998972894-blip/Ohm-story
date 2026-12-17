// THE COMMANDER: a taller horned figure in a black cape steps through the red-lit doorway. Low angle, tilting up.
import * as W from '../../lib/world.js';
import { dur, temple, army, HOLD, setCam, L3 } from './common.js';
export default {
  duration: dur(9), mood: 'mystery', bloom: 0.55,
  setup({ scene, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    const c = W.createCommander(); c.root.rotation.y = Math.PI; scene.add(c.root);
    const a = army(scene, { rows: 1, cols: 3, z0: 18, dx: 3.6, torchIdx: [0, 2] });
    return { ...set, c, a };
  },
  update(t, { camera, actions: A }, { dust, doorLight, doorPlane, c, a }) {
    const D = dur(9), wk = A.progress(t, 0, 3.0, (x) => x);
    c.root.position.set(0, 0, A.lerp(16, 8.5, wk));
    let pose = A.blendPose(A.walk(t, { speed: 0.7 }), A.POSES.stand, A.progress(t, 2.7, 3.2));
    c.setPose(A.addPose(pose, { ...A.idle(t), capeSway: Math.sin(t * 2.6) * 0.08 })); c.setExpression('stern');
    a.list.forEach(({ s, ph, z0 }) => { s.root.position.z = z0 - A.progress(t, 0.5, 3.5) * 4; s.setPose(A.addPose(A.walk(t + ph, { speed: 0.8, amount: 1 - A.progress(t, 3.2, 3.6) }), HOLD)); });
    a.torches.forEach((f) => f.update(t)); dust.update(t, { drift: 0.3 });
    doorLight.intensity = 16; doorPlane.material.emissiveIntensity = 0.5;
    const k = A.progress(t, 0, D, A.ease.inOut);
    setCam(camera, L3(A, [2.2, 1.0, 0.0], [1.8, 1.5, 0.6], k), L3(A, [0, 3.5, 14], [0, 7.6, 8.5], k), A.lerp(46, 48, k), t);
  },
};
