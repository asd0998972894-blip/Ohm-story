// Scene 5 (rejected): in front of the ancient dungeon gate a party of adventurers turns its back on Ohm and
// leaves. Ohm decides to go in alone.
// VO: s05a "ไม่มีปาร์ตี้ไหนยอมรับเขา"  s05b "ทุกคนมองว่าเขาเป็น... ตัวถ่วง"  s05c "โอมจึงตัดสินใจ... เดินเข้าดันเจี้ยนด้วยตัวเอง"
// A  side wide: Ohm (left) asks to join; the four adventurers (right) shake their heads, turn and walk off
// B  low behind Ohm: he turns to the giant dark doorway and walks towards it, blue braziers, mist; camera follows
import * as T from '../../lib/toonworld.js';
import { createNPC, giveProp } from '../../lib/npc.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, cue } from './common.js';

const C = CUES.shot05, D = DUR.shot05;
const CUT = cue(C, 's05c').t - 0.25;
const PARTY = [
  { x: 7, z: -31, kind: 'warrior', prop: 'shield', dir: 0.9, speed: 3.6, turn: 0.9 },
  { x: 11, z: -25, kind: 'warrior', prop: 'sword', dir: 1.25, speed: 4.2, turn: 1.25 },
  { x: 15, z: -32, kind: 'mage', prop: 'staff', dir: 0.65, speed: 3.2, turn: 1.6 },
  { x: 12, z: -19, kind: 'adventurer', prop: 'spear', dir: 1.55, speed: 3.9, turn: 1.1 },
];

export default {
  duration: D, mood: 'mystery', bloom: 0.75,
  setup({ scene, stage, lights, camera, createOhm }) {
    T.toonLighting(stage, lights, 'dungeon');
    const Gt = T.dungeonGate(scene);
    const party = PARTY.map((p, i) => {
      const npc = createNPC({ seed: 120 + i * 7, kind: p.kind }); scene.add(npc.root);
      giveProp(npc, p.prop, p.prop === 'shield' ? { side: 'L' } : p.prop === 'staff' ? { glow: 0xff7a3a } : {});
      if (p.prop === 'shield') giveProp(npc, 'sword');
      return { ...p, npc };
    });
    const ohm = createOhm(); scene.add(ohm.root);
    const { subs } = hudFor(stage, camera, C);
    return { Gt, party, ohm, subs };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.Gt.tick(t);
    // party: face Ohm, shake heads, turn away one by one and walk off at their own pace and angle
    for (const p of s.party) {
      const leave = Math.max(0, t - p.turn - 0.5);
      const x = p.x + Math.sin(p.dir) * p.speed * leave, z = p.z + Math.cos(p.dir) * p.speed * leave;
      p.npc.root.position.set(x, 0, z);
      const turnK = A.progress(t, p.turn, p.turn + 0.5);
      p.npc.root.rotation.y = -Math.PI / 2 + (p.dir + Math.PI / 2) * turnK;
      const shake = t < p.turn ? Math.sin(t * 9) * 0.25 * A.progress(t, 0.2, 0.5) : 0;
      const base = leave > 0 ? A.walk(t + p.x, { speed: p.speed * 0.42 }) : A.addPose(A.POSES.armsCrossed, A.idle(t + p.x));
      p.npc.setPose(A.addPose(base, { head: [0, shake, 0] }));
      p.npc.setExpression(t < p.turn + 0.3 ? 'serious' : 'neutral', A.isBlinking(t, p.x));
    }
    const { ohm } = s;
    if (t < CUT) {
      ohm.root.position.set(-6, 0, -26); ohm.root.rotation.y = Math.PI / 2 - 0.15;
      const ask = A.progress(t, 0.1, 0.5) * (1 - A.progress(t, 1.4, 2.0));
      let pose = A.blendPose(A.POSES.relaxed, A.addPose(A.POSES.pointFwd, { shoulderR: [0.6, 0, 0], elbowR: [-0.7, 0, 0] }), ask);
      pose = A.blendPose(pose, A.POSES.sad, A.progress(t, 2.6, 3.4));
      ohm.setPose(A.addPose(pose, A.idle(t, 0.6)));
      ohm.setExpression(t < 1.6 ? 'happy' : 'sad', A.isBlinking(t, 2));
      if (t < 2.55) lib.cameraAt(camera, [[0, { pos: [-13, 7, -21], look: [9, 5, -27], fov: 46 }], [2.55, { pos: [-11.5, 6.8, -22], look: [9, 5, -27], fov: 44 }]], t, A.ease.linear);
      else lib.cameraAt(camera, [[2.55, { pos: [4.5, 6.2, -22.8], look: [-6, 4.9, -26.6], fov: 40 }], [CUT, { pos: [3.2, 6.0, -23.4], look: [-6, 4.8, -26.6], fov: 38 }]], t, A.ease.linear);
    } else {
      const u = t - CUT;
      const turn = A.progress(t, CUT, CUT + 0.6);
      const walkK = A.progress(t, CUT + 0.4, CUT + 0.9);
      const z = -28 - Math.max(0, u - 0.5) * 5.2;
      ohm.root.position.set(-2, 0, z); ohm.root.rotation.y = Math.PI / 2 + Math.PI / 2 * turn;
      const pose = A.blendPose(A.addPose(A.POSES.relaxed, A.idle(t)), A.walk(t, { speed: 1.25 }), walkK);
      ohm.setPose(A.addPose(pose, { head: [-0.05, 0, 0] }));
      ohm.setExpression('determined', A.isBlinking(t, 6));
      lib.cameraAt(camera, [[CUT, { pos: [5, 5, 4], look: [-1, 14, -78], fov: 50 }], [D, { pos: [2.5, 5.5, -10], look: [-1, 15, -78], fov: 50 }]], t, A.ease.inOut);
    }
    s.subs(t);
  },
};
