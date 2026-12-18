// Test: techniques taken from the reference video (docs/research/2026-12-18_reference_video_breakdown.md).
// 0–2.4s  blocky walk (then swagger) toward the camera, low hero camera backing away (MOVES.heroWalk) + rarity badge
// 2.4–4.6 grey grade + body reveal head -> shirt -> legs (MOVES.tiltReveal)
// 4.6–5.6 white flash into sepia (flashback)
// 5.6–7.0 red (fail) then green (success) washes, slow walk; ends with a short fade to black
// Centre captions with a yellow key word (createCaptions) drawn after the grade (addHudPass).
import * as T from '../lib/toonworld.js';
import { createHud, createCaptions, rarityBadge, popScale } from '../lib/hud.js';

const CUES = [
  { t: 0.1, d: 1.1, text: 'ในเมือง*นี้*' },
  { t: 1.2, d: 1.2, text: 'โอม*เดินเท่*ไป' },
  { t: 2.4, d: 0.75, text: '*ผม*ดำ' },
  { t: 3.15, d: 0.7, text: '*แจ็กเก็ต*ดำ' },
  { t: 3.85, d: 0.75, text: 'กางเกง*คาร์โก้*' },
  { t: 4.6, d: 1.0, text: 'เพราะ*...*' },
  { t: 5.6, d: 0.7, text: 'ไฟ*แดง*' },
  { t: 6.3, d: 0.7, text: 'ไฟ*เขียว*ขึ้น' },
];
const WALK = 6.5;                 // units per second that match walkBlocky's stride (no foot sliding)

export default {
  duration: 7,
  mood: 'day',
  bloom: 0.3,
  setup({ scene, stage, createOhm, lights, lib }) {
    T.toonLighting(stage, lights, 'day');
    T.street(scene, { mode: 'day', seed: 4 });
    const dof = T.cinematicDOF(stage, { focus: 7, aperture: 0.006, maxblur: 0.012 });
    const ohm = createOhm(); ohm.root.position.set(0, 0.02, -8); scene.add(ohm.root);
    const hud = createHud(1080, 1920);
    lib.addHudPass(stage, hud);
    const badge = hud.add(rarityBadge('default'), { x: 540, y: 1700, z: 4, opacity: 0 });
    return { ohm, dof, hud: { badge, caps: createCaptions(hud, CUES, { y: 760 }) } };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    const { ohm, dof, hud } = S;
    const P = ohm.root.position;
    P.y = 0.02;
    if (t < 2.4) {                                   // cool blocky walk, hero camera backs away
      P.z = -8 + t * WALK;
      ohm.setPose(A.walkBlocky(t, { style: t < 1.2 ? 'blocky' : 'swagger' }));
      ohm.setExpression('happy', A.isBlinking(t));
      lib.setCam(camera, lib.MOVES.heroWalk(P.x, P.z), t);
    } else if (t < 4.6) {                            // standing, body reveal
      P.z = -8 + 2.4 * WALK;
      ohm.setPose(A.addPose(A.POSES.sad, A.idle(t)));
      ohm.setExpression('sad', A.isBlinking(t));
      lib.cameraAt(camera, lib.MOVES.tiltReveal(P.x, P.z, [2.4, 3.15, 3.85]), t);
    } else if (t < 5.6) {                            // flashback: Ohm floats a little in sepia
      P.z = -8 + 2.4 * WALK;
      P.y = 0.6 + A.floatBob(t);
      ohm.setPose(A.floatPose(t));
      ohm.setExpression('surprised', A.isBlinking(t));
      lib.cameraAt(camera, [[4.6, lib.SHOTS.full(P.x, P.z)], [5.6, lib.SHOTS.medium(P.x, P.z)]], t);
    } else {                                         // slow determined walk, red then green
      P.z = -8 + 2.4 * WALK + (t - 5.6) * 3.6;
      ohm.setPose(A.walkBlocky(t, { style: 'slow' }));
      ohm.setExpression('determined', A.isBlinking(t));
      lib.setCam(camera, lib.MOVES.followBehind(P.x, P.z), t);
    }
    lib.gradeAt(stage, [[0, 'normal'], [2.35, 'normal'], [2.5, 'bw'], [4.6, 'bw'], [4.61, 'flashback'], [5.55, 'flashback'], [5.65, 'fail'], [6.25, 'fail'], [6.4, 'success']], t,
      { flash: [[4.45, 0.4]], fade: [6.75, 7.0] });
    hud.badge.set({ scale: popScale(t, 2.5, { tOut: 4.4 }), opacity: t > 2.5 && t < 4.65 ? 1 : 0 });
    hud.caps(t);
    dof.focus = camera.position.distanceTo(P);
  },
};
