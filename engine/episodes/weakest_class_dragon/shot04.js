// Scene 4 (the reveal): the crystal flickers and dies to a dull grey. The crowd laughs. Status window:
// Analyst, rank E, ATK 0.
// VO: s04a "แต่ผลที่ออกมา... กลับทำให้ทุกคนหัวเราะ"  s04b "เขาได้รับคลาส... นักวิเคราะห์"  s04c "คลาสที่ไม่มีพลังโจมตี... แม้แต่แต้มเดียว"
// A  side on the dais: the crystal stutters and greys out, Ohm's hopeful face turns to surprise
// B  over Ohm's shoulder towards the hall: the crowd laughs and points
// C  close on Ohm: the CHARACTER STATUS window opens above him on "นักวิเคราะห์", he lowers his head
// D  slow push-in, wider: Ohm alone in front of the grey crystal, window still up (ATK 0)
import * as T from '../../lib/toonworld.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, cue, SWORD } from './common.js';
import { guildSet, audienceUpdate, DAIS_Y, OHM_DAIS_Z } from './guild.js';

const C = CUES.shot04, D = DUR.shot04;
const a = cue(C, 's04a'), b = cue(C, 's04b'), c = cue(C, 's04c');
const DIM = 0.6, LAUGH = a.t + 1.55, CUT1 = a.t + 1.4, CUT2 = b.t - 0.15, REVEAL = b.t + 1.25, CUT3 = c.t - 0.3;

export default {
  duration: D, mood: 'interior', bloom: 0.6,
  setup({ scene, stage, lights, camera, createOhm, THREE }) {
    const S = guildSet(scene, stage, lights, THREE);
    const ohm = createOhm(); scene.add(ohm.root);
    ohm.root.position.set(0, DAIS_Y, OHM_DAIS_Z); ohm.root.rotation.y = Math.PI;
    const { subs, ui } = hudFor(stage, camera, C);
    const status = ui.panel({ title: 'CHARACTER STATUS', rows: [
      ['ชื่อ', 'โอม'], ['คลาส', 'นักวิเคราะห์ (Analyst)', '#9fe6ff'], ['Rank', 'E', '#ff6a5a'], ['Level', '1'],
      ['ATK', '0', '#ff5a4a'], ['DEF', '5'], ['INT', '999', '#4fe3ff'], ['Skill', 'Analyze', '#ffcf4a'],
    ] });
    const dof = T.cinematicDOF(stage, { focus: 20, aperture: 0.002, maxblur: 0.006 });
    const grey = new THREE.Color(0x8a8f98), blue = new THREE.Color(0x5ad8ff), col = new THREE.Color();
    return { ...S, ohm, subs, status, dof, grey, blue, col, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.G.tick(t, { circleOn: 0.8 * (1 - A.progress(t, DIM, DIM + 0.8)) });
    // crystal: stutter, then dull grey
    const k = A.progress(t, DIM, DIM + 0.9);
    const stutter = t > DIM - 0.2 && t < DIM + 0.9 ? (Math.sin(t * 47) > 0 ? 1 : 0.3) : 1;
    s.col.copy(s.blue).lerp(s.grey, k);
    s.crystal.update(t, { color: s.col, power: (1.3 * (1 - k) + 0.12 * k) * stutter });
    audienceUpdate(s.audience, t, A, { laugh: A.progress(t, LAUGH - 0.3, LAUGH + 0.4) * (1 - 0.4 * A.progress(t, c.t + 1.5, D)), SWORD });

    // Ohm: hand on crystal -> pulls back surprised -> sad, head down
    const { ohm } = s;
    const back = A.progress(t, DIM + 0.6, DIM + 1.2, A.ease.out);
    const sad = A.progress(t, REVEAL - 0.1, REVEAL + 0.8);
    let pose = A.blendPose(SWORD.reach, A.POSES.shocked, back);
    pose = A.blendPose(pose, A.addPose(A.POSES.sad, { shoulderL: [0.05, 0, 0.05], shoulderR: [0.05, 0, -0.05] }), sad);
    ohm.setPose(A.addPose(pose, A.idle(t, 0.6)));
    ohm.root.position.z = OHM_DAIS_Z + back * 1.2 + A.progress(t, CUT2 - 0.6, CUT2) * 1.5;
    ohm.root.rotation.y = Math.PI * (1 - A.progress(t, CUT2 - 0.7, CUT2 + 0.1));      // turns towards the laughing hall
    ohm.setExpression(t < DIM + 0.5 ? 'happy' : t < REVEAL ? 'surprised' : 'sad', A.isBlinking(t, 4) && t > REVEAL + 0.6);

    const head = [0, DAIS_Y + 5, ohm.root.position.z];
    if (t < CUT1) {
      lib.cameraAt(camera, [[0, { pos: [-9, 9.5, -56], look: [0, 9.5, -49], fov: 44 }], [CUT1, { pos: [-8, 9.2, -55], look: [0, 9.2, -49], fov: 40 }]], t, A.ease.linear);
      s.dof.focus = camera.position.distanceTo(new s.THREE.Vector3(...head));
    } else if (t < CUT2) {
      lib.cameraAt(camera, [[CUT1, { pos: [9, 8.5, -43], look: [-5, 5.5, -20], fov: 50 }], [CUT2, { pos: [8, 8.2, -41], look: [-4, 5.5, -20], fov: 48 }]], t, A.ease.linear);
      s.dof.focus = 32;
    } else if (t < CUT3) {
      lib.cameraAt(camera, [[CUT2, { pos: [-3.5, 8.4, -35], look: [0, 10.6, -45], fov: 46 }], [CUT3, { pos: [-2.6, 6.6, -38], look: [0, 10.2, -45], fov: 44 }]], t, A.ease.linear);
      s.dof.focus = camera.position.distanceTo(new s.THREE.Vector3(...head));
    } else {
      lib.cameraAt(camera, [[CUT3, { pos: [6, 7, -24], look: [0, 10.5, -48], fov: 44 }], [D, { pos: [4, 6.5, -31], look: [0, 11, -48], fov: 42 }]], t, A.ease.inOut);
      s.dof.focus = camera.position.distanceTo(new s.THREE.Vector3(...head));
    }
    s.status.update(t, { t0: REVEAL, y: 1360, scale: 0.86, rowEvery: 0.28 });
    s.subs(t);
  },
};
