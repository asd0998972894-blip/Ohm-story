// Scene 6 (the skill awakens): deep in the dungeon a stone golem rises. Ohm's eyes glow blue, a scan sweeps the
// golem and finds the glowing core in its chest. ANALYZE SKILL window.
// VO: s06a "ในดันเจี้ยน... เขาเผชิญหน้ากับโกเลมระดับสูง"  s06b "และในวินาทีนั้น... สกิล Analyze ก็แสดงความสามารถที่แท้จริงออกมา!"
// A  low wide behind Ohm: the golem pushes itself up, eyes ignite, HP bars appear over both
// B  close on Ohm's face: his eyes light up blue on "สกิล Analyze"
// C  over the shoulder: the scan ring sweeps the golem top to bottom, the chest core flares, reticle + window
import * as T from '../../lib/toonworld.js';
import { golem } from '../../lib/monsters.js';
import { swordKit, analyzeEyes } from '../../lib/forms.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, cue, above, scanRing, reticle } from './common.js';

const C = CUES.shot06, D = DUR.shot06;
const b = cue(C, 's06b');
const CUT1 = b.t - 0.15, EYES = b.t + 1.3, CUT2 = EYES + 0.65, SCAN = CUT2 + 0.1, CORE = SCAN + 0.9, WIN = SCAN + 1.1;
export const GOLEM_Z = -28;

export default {
  duration: D, mood: 'mystery', bloom: 0.75,
  setup({ scene, stage, lights, camera, createOhm, THREE }) {
    T.toonLighting(stage, lights, 'dungeon');
    const H = T.dungeonHall(scene);
    const G = golem(scene, { scale: 1.5 }); G.root.position.set(0, 0, GOLEM_Z);
    const ohm = createOhm(); scene.add(ohm.root); ohm.root.position.set(0, 0, 6); ohm.root.rotation.y = Math.PI;
    const sword = swordKit(ohm, 'R'); const eyes = analyzeEyes(ohm);
    const scan = scanRing(scene, { radius: 13 });
    const { hud, ui, subs } = hudFor(stage, camera, C);
    const barO = ui.hpBar({ name: 'โอม', level: 1 });
    const barG = ui.hpBar({ name: 'โกเลมหิน', level: 48, color: 'enemy' });
    const ret = reticle(hud, ui, { label: 'จุดอ่อน: แกนเวท' });
    const win = ui.panel({ title: 'ANALYZE SKILL', rows: [
      ['เป้าหมาย', 'Stone Golem'], ['Rank', 'A', '#ff6a5a'], ['จุดอ่อน', 'แกนเวทที่อก', '#4fe3ff'], ['รูปแบบการโจมตี', 'วิเคราะห์สำเร็จ', '#6dff7a'],
    ] });
    const dof = T.cinematicDOF(stage, { focus: 20, aperture: 0.0015, maxblur: 0.006 });
    return { H, G, ohm, sword, eyes, scan, barO, barG, ret, win, subs, dof, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    const V = s.THREE.Vector3;
    T.tick(t); s.H.tick(t);
    const rise = 1 - A.progress(t, 0.3, 2.2, A.ease.inOut);
    const roar = A.progress(t, 2.2, 2.8) * (1 - A.progress(t, 3.6, 4.3));
    s.G.update(t, { collapse: rise * 0.55, smash: roar * 0.45, core: t < CORE ? 0.25 : 0.25 + 1.1 * A.progress(t, CORE, CORE + 0.4), lookYaw: Math.sin(t * 0.5) * 0.08 });
    const { ohm } = s;
    const ready = A.progress(t, 1.6, 2.4);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.alert, A.POSES.fightReady, ready), A.idle(t, 0.7)));
    ohm.setExpression(t < EYES ? 'serious' : 'determined', A.isBlinking(t, 3) && Math.abs(t - EYES) > 0.6);
    const eg = A.progress(t, EYES - 0.1, EYES + 0.3, A.ease.out);
    s.sword.set(1, t, eg * 0.5); s.eyes.set(eg, t);

    if (t < CUT1) {
      lib.cameraAt(camera, [[0, { pos: [3.5, 3.6, 21], look: [-1, 12, GOLEM_Z], fov: 52 }], [CUT1, { pos: [3, 4, 17], look: [-1, 13, GOLEM_Z], fov: 50 }]], t, A.ease.linear);
      s.dof.focus = 30;
    } else if (t < CUT2) {
      lib.cameraAt(camera, [[CUT1, { pos: [-1.2, 6.0, -0.6], look: [0, 5.1, 6], fov: 46 }], [CUT2, { pos: [-0.9, 5.9, 0.6], look: [0, 5.1, 6], fov: 44 }]], t, A.ease.linear);
      s.dof.focus = camera.position.distanceTo(new V(0, 5, 6));
    } else {
      lib.cameraAt(camera, [[CUT2, { pos: [5, 6.5, 17], look: [0, 13, GOLEM_Z], fov: 50 }], [D, { pos: [3.5, 7, 13], look: [0, 12.5, GOLEM_Z], fov: 48 }]], t, A.ease.linear);
      s.dof.focus = 34;
    }
    const shake = roar > 0.5 ? (roar - 0.5) * 0.5 : 0;
    camera.position.x += Math.sin(t * 57) * shake; camera.position.y += Math.cos(t * 43) * shake * 0.6;

    s.scan.update(t, { t0: SCAN, dur: 1.0, y0: 30, y1: 0.5, center: new V(0, 0, GOLEM_Z), r: 12 });
    const bars = t < CUT1 ? A.progress(t, 1.8, 2.3) : t >= CUT2 ? 1 : 0;
    s.barO.update(t, { world: above(ohm, 7.4), hp: 1, opacity: bars, scale: 0.78 });
    s.barG.update(t, { world: s.G.headWorld(new V()).add(new V(0, 7, 0)), hp: 1, opacity: bars, scale: 0.85 });
    s.ret.update(t, { t0: CORE + 0.1, world: s.G.coreWorld(new V()), scale: 0.55 });
    s.win.update(t, { t0: WIN, y: 1450, scale: 0.8, rowEvery: 0.25 });
    s.subs(t);
  },
};
