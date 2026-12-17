// Scene 3 (hope): Ohm walks down the guild hall to the awakening crystal and lays his hand on it.
// VO: s03a "โอมเองก็เข้าร่วมพิธีปลุกพลัง... ด้วยความหวัง"  s03b "ว่าเขาจะได้เป็นนักดาบ... หรือนักเวทที่แข็งแกร่ง!"
// A  behind Ohm, following him up the red carpet between the watching crowd, crystal glowing ahead
// B  front three-quarter on the dais: he raises his hand, the crystal flares bright, hopeful smile; slow orbit
import * as T from '../../lib/toonworld.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, cue, SWORD } from './common.js';
import { guildSet, audienceUpdate, DAIS_Y, OHM_DAIS_Z } from './guild.js';

const C = CUES.shot03, D = DUR.shot03;
const CUT = cue(C, 's03b').t - 0.2;

export default {
  duration: D, mood: 'interior', bloom: 0.7,
  setup({ scene, stage, lights, camera, createOhm, THREE }) {
    const S = guildSet(scene, stage, lights, THREE);
    const ohm = createOhm(); scene.add(ohm.root);
    const { subs } = hudFor(stage, camera, C);
    const dof = T.cinematicDOF(stage, { focus: 20, aperture: 0.002, maxblur: 0.006 });
    return { ...S, ohm, subs, dof, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.G.tick(t, { circleOn: 0.8 });
    audienceUpdate(s.audience, t, A, { laugh: 0, SWORD });
    const { ohm } = s;
    let reach = 0;
    if (t < CUT) {
      const z = -6 - 24 * (t / CUT);
      ohm.root.position.set(0, 0, z); ohm.root.rotation.y = Math.PI;
      ohm.setPose(A.walk(t, { speed: 1.0 }));
      ohm.setExpression('happy', A.isBlinking(t, 2));
      lib.cameraAt(camera, [
        [0, { pos: [9, 17, 22], look: [0, 7, -40], fov: 46 }],
        [CUT, { pos: [7, 15, -4], look: [0, 9, -50], fov: 46 }],
      ], t, A.ease.linear);
      s.dof.focus = camera.position.distanceTo(ohm.root.position) + 1;
    } else {
      ohm.root.position.set(0, DAIS_Y, OHM_DAIS_Z); ohm.root.rotation.y = Math.PI;
      reach = A.progress(t, CUT + 0.4, CUT + 1.3, A.ease.out);
      ohm.setPose(A.addPose(A.blendPose(A.POSES.relaxed, SWORD.reach, reach), A.idle(t, 0.7)));
      ohm.setExpression(t > CUT + 1.6 ? 'happy' : 'determined', A.isBlinking(t, 5));
      lib.cameraAt(camera, [
        [CUT, { pos: [-8.5, 8.6, -55.5], look: [0, 8.6, -48.3], fov: 46 }],
        [D, { pos: [-6, 8.2, -57], look: [0, 9.0, -48.3], fov: 44 }],
      ], t, A.ease.inOut);
      s.dof.focus = camera.position.distanceTo(new s.THREE.Vector3(0, 8, OHM_DAIS_Z));
    }
    const flare = A.progress(t, CUT + 1.1, CUT + 1.8, A.ease.out);
    s.crystal.update(t, { color: 0x5ad8ff, power: 0.7 + flare * 0.7 + Math.sin(t * 3) * 0.1 });
    s.subs(t);
  },
};
