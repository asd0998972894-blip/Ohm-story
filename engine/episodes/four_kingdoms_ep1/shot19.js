// INSIDE THE TEMPLE: a white crystal floats above the stone altar; Ohm walks toward it, awed.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export function templeSet(scene, lib, lights) {
  lights.key.castShadow = false; lights.key.intensity = 0.6; lights.hemi.intensity = 0.55;
  const T = W.templeInterior(scene, {});
  const cr = W.crystal(scene, { x: 0, y: 5.6, z: -6, size: 0.8 });
  const dust = lib.particles(scene, { count: 300, area: 18, height: 12, color: 0xcfe0ff, size: 0.05, seed: 3 });
  return { T, cr, dust };
}
export default {
  duration: dur(19), mood: 'mystery', bloom: 0.45,
  setup({ scene, createOhm, lib, lights }) {
    const set = templeSet(scene, lib, lights);
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...set, ohm };
  },
  update(t, { camera, actions: A }, { T, cr, dust, ohm }) {
    const wk = 1 - A.progress(t, 2.6, 3.2);
    const z = A.lerp(8, -1.6, A.progress(t, 0, 3.1, (x) => x * (2 - x)));
    ohm.root.position.set(0, 0, z);
    let pose = A.blendPose(A.POSES.relaxed, A.walk(t, { speed: 0.9 }), wk);
    pose = A.addPose(pose, A.idle(t, 1 - wk));
    pose = A.addPose(pose, { head: [-0.12, 0, 0] });
    ohm.setPose(pose); ohm.setExpression('surprised', A.isBlinking(t));
    cr.update(t, 0.5); dust.update(t, { drift: 0.3 });
    const k = A.progress(t, 0, dur(19), A.ease.inOut);
    setCam(camera, L3(A, [-5.5, 5.2, -9], [-4.2, 5.4, -8.6], k), L3(A, [0, 4.4, 4], [0, 4.8, -2.5], k), 42, t);
  },
};
