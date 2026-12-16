// TEMPLE REVEAL: Ohm stops at the edge of the trees; the camera rises over his shoulder to reveal the glowing temple.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(18), mood: 'mystery', bloom: 0.55,
  setup({ scene, createOhm, lib, lights }) {
    lights.key.position.set(-6, 16, -20); lights.key.intensity = 2.4;
    W.forest(scene, lib, { seed: 18, zMin: -10, zMax: 30, path: 7 });
    const r = lib.rng(4); for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 90, z = -30 - r() * 40; if (Math.abs(x) > 26) lib.tree(scene, x, z, { h: 7 + r() * 6, color: 0x1f4f2e, seed: i + 300 }); }
    const T = W.temple(scene, { x: 0, z: -34, s: 1 });
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const flies = lib.particles(scene, { count: 200, area: 40, height: 8, color: 0xd8f0ff, size: 0.12, seed: 18 });
    return { ohm, T, flies };
  },
  update(t, { camera, actions: A }, { ohm, T, flies }) {
    const stop = A.progress(t, 0, 0.9, A.ease.out);
    const z = -4 - stop * 2.8;
    ohm.root.position.set(0, 0, z);
    let pose = A.blendPose(A.walk(t, { speed: 1.6, run: true }), A.POSES.alert, stop);
    pose = A.addPose(pose, A.idle(t, stop));
    pose = A.blendPose(pose, { ...A.POSES.lookUp, head: [-0.2, 0, 0] }, A.progress(t, 1.4, 2.2) * 0.6);
    ohm.setPose(pose); ohm.setExpression('surprised', A.isBlinking(t));
    T.door.material.emissiveIntensity = 0.7 + Math.sin(t * 2.2) * 0.15; flies.update(t, { drift: 0.8 });
    const k = A.progress(t, 0.3, dur(18), A.ease.inOut);
    setCam(camera, L3(A, [2.8, 6.8, z + 8], [5, 11, 8], k), L3(A, [0.3, 4.6, z - 14], [0, 7, -32], k), A.lerp(40, 44, k), t);
  },
};
