// QUAKE: the temple shakes; dust and stones fall; Ohm staggers and looks toward the entrance glowing red.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, temple, palmMark, setCam, L3 } from './common.js';
export default {
  duration: dur(7), mood: 'mystery', bloom: 0.5,
  setup({ scene, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    const ohm = createOhm(); ohm.root.position.set(0, 0, -1.5); scene.add(ohm.root);
    palmMark(ohm).set(0.8);
    const r = lib.rng(7), stones = [];
    for (let i = 0; i < 14; i++) { const s = W.nature.rockMesh(0x6e6e66, i + 20); s.scale.setScalar(0.18 + r() * 0.3); s.position.set((r() - 0.5) * 12, 15, -1.5 + (r() - 0.5) * 10); scene.add(s); stones.push({ s, t0: r() * 1.8, x: s.position.x, z: s.position.z }); }
    const fall = lib.particles(scene, { count: 500, area: 14, height: 15, color: 0xb8b0a0, size: 0.07, seed: 8 });
    return { ...set, ohm, stones, fall };
  },
  update(t, { camera, actions: A }, { T, dust, doorLight, doorPlane, ohm, stones, fall }) {
    const q = A.progress(t, 0, 0.4) * (1 - A.progress(t, 2.2, 2.65) * 0.5);
    const stag = A.progress(t, 0.15, 0.6, A.ease.out), look = A.progress(t, 1.2, 1.9, A.ease.inOut);
    let pose = A.blendPose(A.POSES.relaxed, { ...A.POSES.shocked, hipL: [-0.3, 0, 0.15], kneeL: [0.4, 0, 0], hipsY: -0.2 }, stag);
    pose = A.addPose(pose, { head: [-0.05, -0.35 * look, 0], torso: [0, -0.2 * look, 0], hips: [0, 0, Math.sin(t * 9) * 0.04 * q] });
    ohm.setPose(A.addPose(pose, A.idle(t))); ohm.root.position.x = -stag * 0.4;
    ohm.setExpression('scared', false);
    stones.forEach(({ s, t0, x, z }) => { const ft = Math.max(0, t - t0); s.position.set(x, Math.max(0.2, 15 - 4.9 * ft * ft * 2), z); s.rotation.set(ft * 3, ft * 2, 0); });
    fall.update(t, { fall: 3, drift: 0.2 }); dust.update(t, { drift: 0.5 });
    doorLight.intensity = 10 + look * 25; doorPlane.material.emissiveIntensity = 0.5 + look * 1.2;
    T.glyphs.forEach((g) => { g.material.emissiveIntensity = 0.8 + Math.abs(Math.sin(t * 17)) * 0.6; });
    const k = A.progress(t, 0, dur(7), A.ease.inOut);
    setCam(camera, L3(A, [-4.5, 4.8, 8], [-3.6, 5.2, 6.2], k), L3(A, [0, 4.6, -1.5], [0.4, 5.0, 0.5], k), 40, t, W.shake(t, q * 0.25));
  },
};
