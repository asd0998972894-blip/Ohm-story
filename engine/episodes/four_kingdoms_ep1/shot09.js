// BLACK FIRE in the Fire Kingdom: violet-black flames erupt in front of the castle and spread.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(9), mood: 'danger', bloom: 0.55,
  setup({ scene, lib, lights }) {
    scene.background.set(0x14040a); lights.hemi.color.set(0x8a3aaa); lights.hemi.intensity = 0.9; lights.key.color.set(0xc08aff); lights.key.intensity = 1.6; scene.fog.far = 150;
    W.ground2(scene, { color: 0x24100e });
    const cs = W.castle(scene, 0, -40, { wall: 0x4a2420, roof: 0x8a1810, flag: 0x3a0a3a, s: 1.1, windowGlow: 0x9a3aff });
    W.mountain(scene, -40, -75, { h: 46, w: 40, color: 0x2a1418 }); W.mountain(scene, 38, -80, { h: 52, w: 44, color: 0x24121a });
    const fires = [];
    const r = lib.rng(31);
    for (let i = 0; i < 9; i++) fires.push({ f: W.fire(scene, { x: (r() - 0.5) * 22, z: -2 - r() * 12, n: 28, size: 2.4, h: 8 + r() * 4, spread: 2.2, light: 30, seed: i + 40, dark: true }), d: r() * 1.4 });
    const ash = lib.particles(scene, { count: 300, area: 30, height: 14, color: 0x9a6aff, size: 0.08, seed: 13 });
    return { cs, fires, ash };
  },
  update(t, { camera, actions: A }, { cs, fires, ash }) {
    fires.forEach(({ f, d }) => f.update(t, A.progress(t, d * 0.6, d * 0.6 + 0.6, A.ease.out)));
    cs.update(t); ash.update(t, { fall: -1, drift: 0.6 });
    const k = A.progress(t, 0, dur(9));
    setCam(camera, L3(A, [0, 3.5, 15], [0, 4.5, 9], k), L3(A, [0, 8, -10], [0, 10, -14], k), 44, t);
  },
};
