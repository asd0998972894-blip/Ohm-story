// EARTH SPLITS: a glowing fissure tears across the Earth Kingdom toward the castle.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(12), mood: 'danger', bloom: 0.5,
  setup({ scene, lib, lights }) {
    scene.background.set(0x3a1a0e); scene.fog.color.set(0x3a1a0e); lights.key.color.set(0xffa060); lights.key.intensity = 1.8; lights.hemi.intensity = 0.85;
    W.ground2(scene, { color: 0x5a4430 });
    [[-25, -45, 30], [22, -48, 34]].forEach(([x, z, h], i) => W.mountain(scene, x, z, { h, w: h * 0.9, color: 0x4a3828, seed: i }));
    const cs = W.castle(scene, 0, -30, { wall: 0x7a5a40, roof: 0x4a3426, flag: 0xffb040, s: 1 });
    const cr = W.crack(scene, { x: 0, z: -8, len: 36, ground: 0x5a4430 }); cr.group.rotation.y = Math.PI / 2 - 0.25;
    const cr2 = W.crack(scene, { x: 6, z: -14, len: 22, seed: 5, ground: 0x5a4430 }); cr2.group.rotation.y = 0.5;
    const dust = lib.particles(scene, { count: 250, area: 30, height: 6, color: 0xc8a070, size: 0.12, seed: 2 });
    return { cs, cr, cr2, dust };
  },
  update(t, { camera, actions: A }, { cs, cr, cr2, dust }) {
    const k1 = A.progress(t, 0.2, 2.8, A.ease.inOut);
    cr.update(t, k1); cr2.update(t, A.progress(t, 1.2, 3.4)); cs.update(t); dust.update(t, { drift: 1.5 * k1 });
    const k = A.progress(t, 0, dur(12));
    setCam(camera, L3(A, [10, 26, 14], [8, 16, 12], k), L3(A, [0, 0, -10], [0, 2, -14], k), 44, t, W.shake(t, 0.12 + k1 * 0.25));
  },
};
