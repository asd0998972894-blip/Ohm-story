// Scene 9 (level up): blue energy spirals around Ohm in the dungeon hall. LEVEL UP! 1 -> 35, then the new skill
// DRAGON ANALYSIS unlocks.
// VO: s09a "จากเลเวลหนึ่ง... เขาเติบโตจนถึงเลเวลสามสิบห้า"  s09b "และปลดล็อกสกิลพิเศษ... Dragon Analysis!"
// A  low hero orbit: magic circle under him, spiral of light, LEVEL UP banner + level window
// B  close low angle on his face (eyes glow): NEW SKILL window "DRAGON ANALYSIS" in red-gold
import * as T from '../../lib/toonworld.js';
import { swordKit, analyzeEyes, createBurst } from '../../lib/forms.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, cue, above, powerSpiral, xpStream } from './common.js';

const C = CUES.shot09, D = DUR.shot09;
const a = cue(C, 's09a'), b = cue(C, 's09b');
const LVUP = a.t + 2.05, CUT = b.t - 0.1, SKILL = b.t + 1.75;

export default {
  duration: D, mood: 'mystery', bloom: 0.85,
  setup({ scene, stage, lights, camera, createOhm, THREE }) {
    T.toonLighting(stage, lights, 'dungeon');
    const H = T.dungeonHall(scene);
    const ohm = createOhm(); scene.add(ohm.root); ohm.root.rotation.y = 0.3;
    const sword = swordKit(ohm, 'R'); const eyes = analyzeEyes(ohm);
    const circle = T.magicCircle(scene, { radius: 7, color: 0x47d6ff, intensity: 2.6, points: 6 });
    const pillar = T.energyBeam(scene, { from: [0, 0, 0], to: [0, 70, 0], color: 0x47d6ff, width: 2.2 });
    const spiral = powerSpiral(scene, { count: 320 });
    const xp = xpStream(scene, { count: 160 });
    const burst = createBurst(scene, { count: 160 });
    const { ui, subs } = hudFor(stage, camera, C);
    const banner = ui.banner('LEVEL UP!');
    const lv = ui.panel({ title: 'LEVEL UP', rows: [['Level', '1  →  35', '#ffcf4a'], ['HP', '120  →  4,200'], ['INT', '999  →  9,999', '#4fe3ff'], ['EXP', 'MAX', '#6dff7a']] });
    const sk = ui.panel({ title: 'NEW SKILL UNLOCKED', accent: '#ff8a5a', rows: [['สกิลใหม่', 'DRAGON ANALYSIS', '#ffcf4a'], ['ประเภท', 'วิเคราะห์ระดับตำนาน', '#ffb08a']] });
    return { H, ohm, sword, eyes, circle, pillar, spiral, xp, burst, banner, lv, sk, subs, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    const V = s.THREE.Vector3;
    T.tick(t); s.H.tick(t);
    const { ohm } = s;
    const charge = A.progress(t, 0.2, LVUP, A.ease.in);
    const power = A.progress(t, LVUP - 0.1, LVUP + 0.3);
    const pose = A.blendPose(A.addPose(A.POSES.crouch, { hipsY: 0.45, hipL: [0.5, 0, 0], hipR: [0.5, 0, 0], kneeL: [-0.7, 0, 0], kneeR: [-0.7, 0, 0] }), A.addPose(A.POSES.victory, { shoulderR: [0, 0, 1.0] }), power * (1 - A.progress(t, LVUP + 1.4, LVUP + 2.2)));
    const end = A.progress(t, LVUP + 1.4, LVUP + 2.2);
    ohm.setPose(A.addPose(A.blendPose(pose, A.POSES.fightReady, end), A.idle(t, 0.6)));
    ohm.setExpression(t < LVUP ? 'determined' : 'determined', false);
    s.sword.set(1, t, 0.3 + power * 0.7); s.eyes.set(0.5 + power * 0.7, t);
    s.circle.update(t, { on: 0.4 + charge * 0.6, spin: 0.8 + power * 1.5 });
    s.pillar.update(t, { grow: 0 });
    s.spiral.update(t, { k: 0.3 + charge * 0.7, center: new V(0, 0, 0), height: 10 + power * 6, radius: 3.4 });
    s.xp.update(t, { t0: 0, t1: LVUP, from: new V(0, 14, 0), to: above(ohm, 3), spread: 14 });
    s.burst.update(t, t >= LVUP ? LVUP : null, new V(0, 0, 0), 0x47d6ff, 1.1);
    if (t < CUT) {
      const ang = -0.5 + t * 0.32, R = 13 - t * 0.6;
      camera.position.set(Math.sin(ang) * R, 2.2 + t * 0.25, Math.cos(ang) * R);
      camera.fov = 50; camera.updateProjectionMatrix(); camera.lookAt(0, 6.5, 0);
    } else {
      lib.cameraAt(camera, [[CUT, { pos: [2.2, 3.4, 7.2], look: [0.3, 5.6, 0], fov: 46 }], [D, { pos: [1.6, 3.6, 6.0], look: [0.3, 5.8, 0], fov: 44 }]], t, A.ease.linear);
    }
    const sh = Math.max(0, 1 - Math.abs(t - LVUP - 0.05) / 0.3);
    camera.position.x += Math.sin(t * 71) * sh * 0.25;
    s.banner.update(t, { t0: LVUP, tOut: CUT - 0.3, y: 1560 });
    s.lv.update(t, { t0: LVUP + 0.35, tOut: CUT - 0.2, y: 1150, scale: 0.78, rowEvery: 0.22 });
    s.sk.update(t, { t0: SKILL, y: 1420, scale: 0.82, rowEvery: 0.25 });
    s.subs(t);
  },
};
