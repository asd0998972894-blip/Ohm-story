// Shot 18 (62.50-68.05) "โอมไม่มีทางเลือก / เขาสูดหายใจลึก ๆ... ก่อนจะตะโกนออกมาสุดเสียง" : scared -> determined, deep breath
import { createDungeon } from '../../lib/dungeon.js';
import { caveLights, camera, kf, XP, faceLight, motes } from './common.js';
const START = 62.5, L = (g) => g - START, DET = L(64.4), HOLD = L(66.27);
export default {
  duration: 5.55, mood: 'danger', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'chamber', torchLights: 2 });
    caveLights(scene, stage, lights, 'chamber', [0, 0, 12]);
    const ohm = createOhm(); ohm.root.position.set(0.4, 0, 14); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const fl = faceLight(scene, { color: 0xfff2ea, intensity: 16 }); fl.position.set(2.5, 7, 8);
    const breath = motes(scene, 120, { color: 0xbfe8ff, seed: 6 });
    return { d, ohm, breath };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t, { lavaK: 1, dustFall: 0.5 });
    const P = A.poseAt([[0, XP.stumble], [0.8, 'alert'], [DET, 'alert'], [DET + 0.4, 'fightReady'], [DET + 0.9, 'fightReady'], [HOLD, XP.inhale, (x) => x * x * (3 - 2 * x)], [5.55, XP.inhale]], t);
    const chest = t > DET + 0.9 ? kf(t, [[DET + 0.9, 0], [HOLD, 1]]) : 0;
    s.ohm.setPose(A.addPose(P, A.addPose(A.idle(t, t > HOLD ? 0.2 : 1), { torso: [-0.08 * chest, 0, 0] })));
    s.ohm.root.scale.set(1 + 0.04 * chest, 1, 1 + 0.06 * chest);
    s.ohm.setExpression(t < DET ? 'scared' : 'determined', t < HOLD && A.isBlinking(t));
    s.breath.update(t, { k: t > DET + 0.9 && t < HOLD + 0.2 ? 0.8 : 0, mode: 'converge', center: [0.4, 5.6, 13.2], radius: 3, height: 2, size: 0.1 });
    camera(cam, t, { pos: kf(t, [[0, [2.2, 5.2, 4.5]], [5.55, [0.5, 5.8, 8.8]]], (x) => x * (2 - x)), look: kf(t, [[0, [0.4, 4.8, 14]], [5.55, [0.4, 5.9, 14]]]), fov: kf(t, [[0, 40], [5.55, 34]]),
      shakes: t > HOLD ? [{ t0: HOLD, amp: 0.02, dur: 2, freq: 50 }] : [] });
  },
};
