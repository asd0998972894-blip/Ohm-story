// Scene 15 (ending): sunrise on the peak. The fallen dragon lies behind Ohm; far below, the town he saved.
// The camera pulls back, then a warm close-up, and he turns to us for the call to comment.
// VO: s15a "วันนั้นทุกคนจึงเข้าใจว่า"  s15b "คลาสที่อ่อนแอที่สุด... ไม่ได้หมายความว่าจะเป็นคนที่อ่อนแอที่สุด"
//     s15c "เพราะบางครั้ง... ความรู้ ก็แข็งแกร่งกว่าพลังทั้งหมดในโลก!"  s15d "ตอนหน้าอยากให้โอมเจอกับอะไร... คอมเมนต์มาเลย!"
// A  pull back and up from behind Ohm at the cliff edge: the town below, the fallen dragon behind, sunrise
// B  warm close-up from the side: a quiet smile, wind
// C  he turns to the camera, smiles and points at us (CTA)
import * as T from '../../lib/toonworld.js';
import { dragon } from '../../lib/monsters.js';
import { swordKit } from '../../lib/forms.js';
import { CUES, DUR } from './vo_cues.js';
import { cue, hudFor } from './common.js';

const C = CUES.shot15, D = DUR.shot15;
const CUT1 = cue(C, 's15c').t - 0.2, CUT2 = cue(C, 's15d').t - 0.25;
const OZ = -125;

export default {
  duration: D, mood: 'sunset', bloom: 0.7,
  setup({ scene, stage, lights, camera, createOhm, THREE }) {
    T.toonLighting(stage, lights, 'dusk');
    lights.key.position.set(0, 14, -40); lights.key.intensity = 3.4;
    const W = T.ruinedPeak(scene, { seed: 3, mode: 'dusk', swirl: 0.3, lowerMountains: false, keepClear: [[0, -40, 14], [0, -20, 8]] });
    const K = T.kingdom(scene, { mode: 'dusk', sky: false, seed: 2, mist: true });
    K.root.position.set(0, -120, -680);
    const sun = T.glowSprite(scene, { color: 0xffb060, size: 900, intensity: 2.2, position: [0, 60, -2600] });
    const Dg = dragon(scene, { scale: 2.0 }); Dg.root.position.set(-40, 0, -62); Dg.root.rotation.y = Math.PI * 0.62;
    const front = new THREE.PointLight(0xffc890, 0, 30, 1.5); front.position.set(1, 8, OZ + 8); scene.add(front);
    const ohm = createOhm(); scene.add(ohm.root); ohm.root.position.set(0, 0, OZ);
    const sword = swordKit(ohm, 'R');
    const dust = T.floaters(scene, { count: 200, center: [0, 0, OZ], area: 60, height: 20, color: 0xffd8a0, size: 0.16, rise: 0.2 });
    const dof = T.cinematicDOF(stage, { focus: 30, aperture: 0.0004, maxblur: 0.006 });
    const { subs } = hudFor(stage, camera, C);
    return { W, K, sun, Dg, ohm, sword, dust, dof, subs, front, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.W.tick(t); s.dust.update(t);
    s.Dg.update(t, { spread: 0.7, flap: 0, core: 0, collapse: 1, look: 0.3 });
    const { ohm } = s;
    const turn = A.progress(t, CUT2 + 0.05, CUT2 + 0.7);
    ohm.root.rotation.y = Math.PI * (1 - turn) + Math.sin(t * 0.3) * 0.03;
    const point = A.progress(t, CUT2 + 0.9, CUT2 + 1.3, A.ease.out) * (1 - A.progress(t, D - 0.9, D - 0.4));
    const wave = A.progress(t, D - 0.9, D - 0.5);
    let pose = A.addPose(A.POSES.relaxed, { head: [-0.08, 0, 0] });
    pose = A.blendPose(pose, A.addPose(A.POSES.pointFwd, { head: [0, 0.1, 0], torso: [0, 0.15, 0] }), point);
    pose = A.blendPose(pose, A.addPose(A.POSES.wave, { shoulderR: [0, 0, Math.sin(t * 9) * 0.25] }), wave);
    ohm.setPose(A.addPose(pose, A.idle(t, 0.8)));
    ohm.setExpression(t < 2 ? 'serious' : 'happy', A.isBlinking(t, 6));
    s.sword.set(t < CUT2 ? 1 : 1 - turn, t, 0);
    s.front.intensity = t >= CUT2 ? 40 : 0;
    if (t < CUT1) {
      lib.cameraAt(camera, [
        [0, { pos: [3.5, 8.5, OZ + 15], look: [0, -40, -600], fov: 46 }],
        [CUT1, { pos: [16, 34, OZ + 80], look: [-10, -90, -650], fov: 50 }],
      ], t, A.ease.inOut);
      s.dof.focus = camera.position.distanceTo(ohm.root.position); s.dof.aperture = 0.0002;
    } else if (t < CUT2) {
      lib.cameraAt(camera, [[CUT1, { pos: [-4.6, 5.8, OZ - 5.2], look: [0, 5.3, OZ], fov: 40 }], [CUT2, { pos: [-3.8, 5.7, OZ - 4.4], look: [0, 5.4, OZ], fov: 38 }]], t, A.ease.linear);
      s.dof.focus = camera.position.distanceTo(ohm.root.position.clone().setY(5)); s.dof.aperture = 0.003;
    } else {
      lib.cameraAt(camera, [[CUT2, { pos: [0.6, 5.6, OZ + 9.5], look: [0, 5.0, OZ], fov: 44 }], [D, { pos: [0.4, 5.4, OZ + 7.5], look: [0, 5.1, OZ], fov: 44 }]], t, A.ease.linear);
      s.dof.focus = camera.position.distanceTo(ohm.root.position.clone().setY(5)); s.dof.aperture = 0.003;
    }
    s.subs(t);
  },
};
