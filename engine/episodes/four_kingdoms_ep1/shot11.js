// STORM: a giant tornado slams into the Wind Kingdom's floating islands; lightning.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(11), mood: 'danger', bloom: 0.45,
  setup({ scene, camera, lib, lights }) {
    scene.background.set(0x4a505c); scene.fog.color.set(0x4a505c); scene.fog.near = 25; scene.fog.far = 110;
    lights.hemi.color.set(0x8a9ab0); lights.hemi.intensity = 1.1; lights.key.color.set(0xd0d8e8); lights.key.intensity = 2.4; lights.rim.color.set(0x8ab0ff);
    W.floatingIsland(scene, 6, -2, -6, { w: 18, grass: 0x3a7a4a, seed: 1 });
    const cs = W.castle(scene, 8, -8, { wall: 0xc8d0c0, roof: 0x2a6a4a, flag: 0x9affc0, s: 0.8 }); cs.group.position.y = -1.4;
    const isl = [[-18, 4, -20, 8], [24, 8, -30, 6], [-10, -10, -6, 7]].map(([x, y, z, w], i) => W.floatingIsland(scene, x, y, z, { w, grass: 0x3a7a4a, seed: i + 3 }));
    const tor = W.tornado(scene, { x: -6, z: -10, h: 40, n: 220, r0: 1.5, r1: 11, color: 0x9aa0aa });
    const ov = W.screenOverlay(scene, camera);
    const rain = lib.particles(scene, { count: 600, area: 50, height: 30, color: 0xb0c0e0, size: 0.07, seed: 3 });
    return { tor, cs, isl, ov, rain };
  },
  update(t, { scene, camera, actions: A, lights }, { tor, cs, isl, ov, rain }) {
    tor.update(t, A.progress(t, 0, 0.8, A.ease.out));
    cs.update(t * 3); rain.update(t, { fall: 18, drift: 2 });
    isl.forEach((g, i) => { g.rotation.z = Math.sin(t * 2 + i) * 0.04; });
    const flash = Math.max(0, 1 - Math.abs(t - 1.6) * 8) + Math.max(0, 1 - Math.abs(t - 1.85) * 10) * 0.6;
    ov.set(0xdde8ff, flash * 0.55); lights.key.intensity = 2.4 + flash * 4;
    const k = A.progress(t, 0, dur(11));
    setCam(camera, L3(A, [6, 4, 30], [5, 6, 25], k), L3(A, [-5, 10, -10], [-5, 19, -10], k), 46, t, W.shake(t, 0.25));
  },
};
