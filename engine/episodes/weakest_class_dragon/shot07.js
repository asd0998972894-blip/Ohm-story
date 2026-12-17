// Scene 7 (reading every attack): the golem slams three times; each time a red circle marks where the fists
// will land and a blue circle marks the safe spot. Ohm dashes to it a split second before impact.
// VO: s07a "เขาไม่มีแรงมากพอ... จะต่อสู้ตรง ๆ"  s07b "แต่เขามองเห็นทุกจังหวะโจมตี"  s07c "และรู้ว่า... ควรหลบตรงไหน"
// A  behind Ohm: slam 1, dash left     B  side wide: slam 2, dash right     C  low front: slam 3, dash, stance
import * as T from '../../lib/toonworld.js';
import { golem } from '../../lib/monsters.js';
import { swordKit, analyzeEyes } from '../../lib/forms.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, above, SWORD } from './common.js';

const C = CUES.shot07, D = DUR.shot07;
const GZ = -28;
// each attack: wind-up start, Ohm's spot before / after the dodge
const HITS = [
  { t0: 0.3, from: [0, -11], to: [-9, -9] },
  { t0: 3.0, from: [-9, -9], to: [8, -8] },
  { t0: 5.7, from: [8, -8], to: [-2, -6] },
];
const DUR_SMASH = 1.5, SLAM = 0.62;          // slam lands at t0 + SLAM*DUR_SMASH
const CUT1 = 2.75, CUT2 = 5.45;

export default {
  duration: D, mood: 'mystery', bloom: 0.75,
  setup({ scene, stage, lights, camera, createOhm, THREE }) {
    T.toonLighting(stage, lights, 'dungeon');
    const H = T.dungeonHall(scene);
    const G = golem(scene, { scale: 1.5 }); G.root.position.set(0, 0, GZ);
    const ohm = createOhm(); scene.add(ohm.root);
    const sword = swordKit(ohm, 'R'); const eyes = analyzeEyes(ohm);
    const danger = T.magicCircle(scene, { radius: 6, color: 0xff2a2a, intensity: 2.2, points: 3 });
    const safe = T.magicCircle(scene, { radius: 3.2, color: 0x47d6ff, intensity: 2.6 });
    const { ui, subs } = hudFor(stage, camera, C);
    const barO = ui.hpBar({ name: 'โอม', level: 1 });
    const barG = ui.hpBar({ name: 'โกเลมหิน', level: 48, color: 'enemy' });
    const miss = [ui.damage('MISS', { color: '#9fe6ff', size: 70 }), ui.damage('MISS', { color: '#9fe6ff', size: 70 }), ui.damage('MISS', { color: '#9fe6ff', size: 70 })];
    return { H, G, ohm, sword, eyes, danger, safe, barO, barG, miss, subs, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    const V = s.THREE.Vector3;
    T.tick(t); s.H.tick(t);
    // which attack are we in
    let i = HITS.length - 1; while (i > 0 && t < HITS[i].t0 - 0.3) i--;
    const h = HITS[i], u = (t - h.t0) / DUR_SMASH, slamT = h.t0 + SLAM * DUR_SMASH;
    const dashK = A.progress(t, slamT - 0.42, slamT - 0.1, A.ease.out);
    // golem aims at where Ohm stands before the dodge
    const yaw = Math.atan2(h.from[0] - 0, h.from[1] - GZ);
    const prevYaw = i ? Math.atan2(HITS[i - 1].from[0], HITS[i - 1].from[1] - GZ) : yaw;
    s.G.root.rotation.y = prevYaw + (yaw - prevYaw) * A.progress(t, h.t0 - 0.3, h.t0 + 0.3);
    s.G.update(t, { smash: Math.max(0, Math.min(1, u)), core: 0.35 });
    // danger / safe markers
    const fist = [Math.sin(yaw) * 9, GZ + Math.cos(yaw) * 9 + 0];
    const mk = A.progress(t, h.t0 + 0.1, h.t0 + 0.35) * (1 - A.progress(t, slamT + 0.25, slamT + 0.6));
    s.danger.mesh.position.set(fist[0], 0.1, fist[1]); s.danger.light.position.set(fist[0], 1.5, fist[1]);
    s.danger.update(t, { on: mk * (0.7 + 0.3 * Math.sin(t * 20)), spin: 1.2 });
    s.safe.mesh.position.set(h.to[0], 0.12, h.to[1]); s.safe.light.position.set(h.to[0], 1.5, h.to[1]);
    s.safe.update(t, { on: A.progress(t, h.t0 + 0.25, h.t0 + 0.5) * (1 - A.progress(t, slamT + 0.1, slamT + 0.5)), spin: -0.8 });
    // Ohm: stance -> dash to the safe spot -> stance, always facing the golem
    const { ohm } = s;
    const x = h.from[0] + (h.to[0] - h.from[0]) * dashK, z = h.from[1] + (h.to[1] - h.from[1]) * dashK;
    ohm.root.position.set(x, 0, z);
    ohm.root.rotation.y = Math.atan2(0 - x, GZ - z);
    const dashing = Math.sin(Math.PI * dashK);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.fightReady, SWORD.dash, dashing), A.idle(t, 0.5)));
    ohm.setExpression('determined', A.isBlinking(t, 7) && dashing < 0.1);
    s.sword.set(1, t, 0.35); s.eyes.set(0.9, t);

    if (t < CUT1) {
      lib.cameraAt(camera, [[0, { pos: [2, 9, 25], look: [-6, 10, GZ], fov: 56 }], [CUT1, { pos: [0, 9.5, 21], look: [-7, 10, GZ], fov: 54 }]], t, A.ease.linear);
    } else if (t < CUT2) {
      lib.cameraAt(camera, [[CUT1, { pos: [38, 12, 8], look: [-1, 10, -19], fov: 52 }], [CUT2, { pos: [36, 13, 2], look: [-1, 10, -19], fov: 52 }]], t, A.ease.linear);
    } else {
      lib.cameraAt(camera, [[CUT2, { pos: [-16, 4, 14], look: [0, 11, GZ], fov: 54 }], [D, { pos: [-12, 4.4, 17], look: [0, 12, GZ], fov: 52 }]], t, A.ease.linear);
    }
    const imp = Math.max(0, 1 - Math.abs(t - slamT - 0.12) / 0.3);
    camera.position.x += Math.sin(t * 71) * imp * 0.7; camera.position.y += Math.cos(t * 53) * imp * 0.5;

    s.barO.update(t, { world: above(ohm, 7.4), hp: 1, scale: 0.72 });
    s.barG.update(t, { world: s.G.headWorld(new V()).add(new V(0, 7, 0)), hp: 1, scale: 0.8 });
    s.miss.forEach((m, k) => m.update(t, { t0: HITS[k].t0 + SLAM * DUR_SMASH + 0.05, world: new V(HITS[k].to[0], 8.5, HITS[k].to[1]), dur: 1.0 }));
    s.subs(t);
  },
};
