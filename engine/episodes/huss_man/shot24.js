// Shot 24 (97.50-100.00) "ฮัส! ฮัส! ฮัส!" : the whole crowd shouts HUSS at Ohm three times, Ohm deadpan
import { createTown } from '../../lib/town.js';
import { createCrowd } from '../../lib/villager.js';
import { createSoundWaves } from '../../lib/fx_sound.js';
import { townLights, camera, kf, XP, makeHud, comicText, popScale } from './common.js';
const START = 97.5, L = (g) => g - START, H = [L(97.6), L(98.22), L(98.85)];
const OHM = [-0.8, 20.2];
export default {
  duration: 2.5, mood: 'day', bloom: 0.3,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'day', lanternLights: 0 });
    townLights(scene, stage, lights, 'day', [0, 0, 20]);
    const ohm = createOhm(); ohm.root.position.set(OHM[0], 0, OHM[1]); scene.add(ohm.root);
    const pos = [];
    for (let i = 0; i < 9; i++) { const a = Math.PI * 1.75 + (i / 8) * Math.PI * 1.5; const r = 4.6 + (i % 2) * 1.2; const x = OHM[0] + Math.cos(a) * r, z = OHM[1] + Math.sin(a) * r; pos.push([x, z, Math.atan2(OHM[0] - x, OHM[1] - z)]); }
    const crowd = createCrowd(scene, pos, { seed: 77 });
    const waves = createSoundWaves(scene, { pool: 90 });
    const hud = makeHud(stage);
    const SP = [[270, 1720, -0.12], [810, 1600, 0.1], [540, 1820, 0.03]];
    const texts = SP.map(([x, y, r], i) => hud.add(comicText('HUSS!', { size: 150, color: '#ffffff', stroke: '#0a2a5a', burst: '#5ad8ff', seed: 4 + i }), { x, y, opacity: 0, z: 3 }));
    texts.forEach((tx, i) => tx.set({ rot: SP[i][2] }));
    return { town, ohm, crowd, waves, texts };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.3 });
    s.crowd.forEach((v, i) => {
      const k = H.reduce((m, h) => Math.max(m, kf(t, [[h - 0.12, 0], [h, 1], [h + 0.4, 0.6]])), 0);
      v.setPose(A.addPose(XP.cupShout, { torso: [-0.12 * k, 0, 0], head: [-0.15 * k, 0, 0] }));
      v.setExpression(k > 0.5 ? 'shout' : 'laugh');
    });
    const em = [];
    H.forEach((h) => s.crowd.forEach((v) => { const p = v.root.position; const dx = OHM[0] - p.x, dz = OHM[1] - p.z; em.push({ t0: h, pos: [p.x, 4.7, p.z], dir: [dx, 0, dz], power: 0.3, color: 0xd8f4ff }); }));
    s.waves.update(t, em);
    const jolt = H.reduce((m, h) => m + Math.max(0, 1 - Math.abs(t - h - 0.12) / 0.15), 0);
    s.ohm.root.rotation.y = Math.PI;
    s.ohm.setPose(A.addPose(XP.deadpan, { head: [-0.08 * jolt, 0, 0], torso: [-0.03 * jolt, 0, 0] }));
    s.ohm.setExpression('neutral', false);
    s.texts.forEach((tx, i) => { const p = popScale(t, H[i], { dur: 0.18, tOut: 2.45, outDur: 0.05 }); tx.set({ scale: p * 0.62, opacity: Math.min(1, p * 2) }); });
    camera(cam, t, { pos: [OHM[0] + 0.8, 6.0, OHM[1] - kf(t, [[0, 15], [2.5, 13]])], look: [OHM[0], 3.8, OHM[1]], fov: 46,
      shakes: H.map((h) => ({ t0: h, amp: 0.08, dur: 0.25 })) });
  },
};
