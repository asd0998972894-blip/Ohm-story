// THE RIVERS STOP: a river in the Water Kingdom slows and freezes still, droplets hang in the air.
import * as W from '../../lib/world.js';
import * as THREE from 'three';
import { dur, setCam, L3 } from './common.js';
const C1 = new THREE.Color(0x5a6878);
export default {
  duration: dur(10), mood: 'mystery', bloom: 0.4,
  setup({ scene, lib, lights }) {
    scene.background.set(0x2a3a5a); lights.key.position.set(-8, 14, 6); lights.key.intensity = 2.2;
    lib.ground(scene, { size: 160, color: 0x3a5a40, tufts: false });
    W.nature.grassTufts(scene, { area: 80, count: 4000, color: 0x4a6a48, keepOut: (x) => Math.abs(x) < 10.5 });
    const bed = W.nature.mesh(new THREE.BoxGeometry(14, 0.4, 160), W.nature.envMat('dirt', 0x2a3a44)); bed.position.set(0, -0.1, 0); scene.add(bed);
    for (const s of [-1, 1]) W.nature.mound(scene, { x: s * 8, z: 0, w: 6, d: 170, h: 1.0, kind: 'grass', color: 0x4a6a44, seed: 5 + s });
    const river = W.water(scene, { w: 12, d: 160, seg: 60, color: 0x1a5aa0, y: 0.35, amp: 0.5 });
    const r = lib.rng(6);
    for (let i = 0; i < 40; i++) { const s = r() < 0.5 ? -1 : 1; lib.tree(scene, s * (11 + r() * 25), (r() - 0.5) * 120, { h: 4 + r() * 4, color: 0x2a5a44, seed: i }); }
    const cs = W.castle(scene, -14, -50, { wall: 0xdde4ee, roof: 0x2a6ad8, flag: 0x4ad8ff, s: 1 });
    const drops = []; for (let i = 0; i < 30; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), W.mat(0x9ad8ff, { opacity: 0.85, rough: 0.05 })); d.scale.y = 1.3; scene.add(d); drops.push({ d, x: (r() - 0.5) * 10, z: (r() - 0.5) * 30, ph: r() }); }
    return { river, drops, cs };
  },
  update(t, { camera, actions: A }, { river, drops, cs }) {
    const stop = A.progress(t, 0.3, 1.5, A.ease.out); // 0 flowing → 1 frozen
    const tt = t < 1.5 ? t - stop * (t - 0.3) * 0.5 : 1.5 - 0.6; // slow down the wave clock, then hold
    river.update(Math.min(t, 0.3) + (t > 0.3 ? (1 - Math.pow(1 - Math.min(1, (t - 0.3) / 1.2), 2)) * 0.6 : 0), { a: 0.5, flow: 1.4 });
    river.material.color.set(0x174a8c).lerp(C1, stop); river.material.roughness = 0.5;
    drops.forEach(({ d, x, z, ph }) => { const life = Math.min(t, 0.3 + 0.6 * stop) * 1.3 + ph; const y = 0.5 + Math.sin(((life % 1)) * Math.PI) * 2.5; d.position.set(x, y, z); d.rotation.y = life * 4; });
    cs.update(t * (1 - stop));
    const k = A.progress(t, 0, dur(10));
    setCam(camera, L3(A, [9, 14, 20], [6, 6, 13], k), L3(A, [0, 0, -6], [0, 1.5, -6], k), 42, t);
  },
};
