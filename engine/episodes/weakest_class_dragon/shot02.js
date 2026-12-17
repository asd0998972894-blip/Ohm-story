// Scene 2 (world rules): a bright fantasy kingdom; at 19 everyone receives a class.
// VO: s02a "ในโลกใบนี้... เมื่อทุกคนอายุครบสิบเก้าปี"  s02b "พวกเขาจะได้รับคลาสประจำตัว"  s02c "ซึ่งเป็นตัวกำหนดอนาคต... และพลังของตัวเอง"
// A  crane down over the castle town into the plaza
// B  ground level in the plaza crowd: three young adventurers get their class (magic circle + light pillar):
//    a swordsman (gold blade), a fire mage, a water mage. Townsfolk walk / chat around them (rule 9).
import * as T from '../../lib/toonworld.js';
import { createNPC, crowd, giveProp } from '../../lib/npc.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, cue, SWORD } from './common.js';

const C = CUES.shot02, D = DUR.shot02;
const CUT = cue(C, 's02b').t - 0.25;
const HEROES = [
  { x: -15, z: 2, kind: 'warrior', prop: 'sword', glow: 0xffd04a, at: cue(C, 's02b').t + 0.2, ry: 0.5 },
  { x: 3, z: -10, kind: 'mage', prop: 'staff', glow: 0xff5a1a, at: cue(C, 's02b').t + 1.0, ry: -0.1 },
  { x: 19, z: 4, kind: 'mage', prop: 'staff', glow: 0x3ab0ff, at: cue(C, 's02c').t + 0.3, ry: -0.6 },
];

export default {
  duration: D, mood: 'day', bloom: 0.55,
  setup({ scene, stage, lights, camera }) {
    T.toonLighting(stage, lights, 'day');
    const K = T.kingdom(scene, { mode: 'day', seed: 2 });
    const heroes = HEROES.map((h, i) => {
      const npc = createNPC({ seed: 40 + i, kind: h.kind }); scene.add(npc.root);
      npc.root.position.set(h.x, 0, h.z); npc.root.rotation.y = h.ry;
      giveProp(npc, h.prop, { glow: h.glow });
      const circle = T.magicCircle(scene, { x: h.x, z: h.z, radius: 5, color: h.glow, intensity: 2.2 });
      const beam = T.energyBeam(scene, { from: [h.x, 0, h.z], to: [h.x, 90, h.z], color: h.glow, width: 1 });
      return { ...h, npc, circle, beam };
    });
    const avoid = (x, z) => HEROES.some((h) => Math.hypot(x - h.x, z - h.z) < 7) || Math.hypot(x, z) > 46;
    const folk = crowd(scene, createNPC, { count: 16, center: [0, 0], area: [88, 80], dur: D, seed: 12, minGap: 4, walkFrac: 0.6, avoid, kinds: ['villager', 'adventurer', 'villager', 'mage', 'warrior', 'villager'] });
    const { subs } = hudFor(stage, camera, C);
    return { K, heroes, folk, subs };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t);
    s.folk.update(t, A);
    for (const h of s.heroes) {
      const k = A.progress(t, h.at, h.at + 0.6, A.ease.out);
      h.circle.update(t, { on: k, spin: 0.6 });
      h.beam.update(t, { grow: A.progress(t, h.at + 0.1, h.at + 0.5, A.ease.out) * (1 - A.progress(t, h.at + 1.6, h.at + 2.6)), width: 0.35 });
      const raise = A.progress(t, h.at + 0.2, h.at + 0.8, A.ease.out);
      const pose = h.prop === 'sword' ? A.POSES.pointUp : A.addPose(A.POSES.pointFwd, { shoulderR: [-0.6, 0, 0] });
      h.npc.setPose(A.addPose(A.blendPose(A.POSES.relaxed, pose, raise), A.idle(t + h.x)));
      h.npc.setExpression(k > 0.3 ? 'happy' : 'neutral', A.isBlinking(t, h.x));
    }
    if (t < CUT) {
      lib.cameraAt(camera, [
        [0, { pos: [60, 190, 470], look: [0, 30, -120], fov: 50 }],
        [CUT, { pos: [28, 70, 190], look: [0, 12, -10], fov: 46 }],
      ], t, A.ease.out);
    } else {
      lib.cameraAt(camera, [
        [CUT, { pos: [-34, 14, 46], look: [-8, 6, -2], fov: 42 }],
        [D, { pos: [16, 15, 46], look: [10, 6, -2], fov: 42 }],
      ], t, A.ease.inOut);
    }
    s.subs(t);
  },
};
