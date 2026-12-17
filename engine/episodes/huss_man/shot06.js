// Shot 06 (17.80-21.95) "อาชีพที่ทำให้คนทั้งเมือง... หัวเราะเยาะเขา" : the crowd points and laughs, slow orbit around Ohm
import { createTown } from '../../lib/town.js';
import { townLights, camera, kf, plazaCrowd, XP, laughBounce } from './common.js';
const START = 17.8, L = (g) => g - START, PEAK = L(20.75);
export default {
  duration: 4.15, mood: 'day', bloom: 0.3,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'day', lanternLights: 0 });
    townLights(scene, stage, lights, 'day', [0, 0, 0]);
    const ohm = createOhm(); ohm.root.position.y = 0.5; scene.add(ohm.root);
    const crowd = plazaCrowd(scene, { n: 18, radius: 6.8, seed: 43, gap: 0.9 });
    return { town, ohm, crowd };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.3 });
    const a = kf(t, [[0, 0.55], [4.15, -0.45]], (x) => x);
    const R = 13.5;
    s.ohm.root.rotation.y = kf(t, [[0, 0], [1.4, 0.5], [2.6, -0.5], [4.15, 0.1]]);
    s.ohm.setPose(A.addPose(A.poseAt([[0, 'shocked'], [0.6, 'relaxed'], [2.5, XP.shrug], [4.15, XP.slump]], t), A.idle(t)));
    s.ohm.setExpression(t < 2.5 ? 'surprised' : 'sad', A.isBlinking(t));
    s.crowd.forEach((v, i) => {
      const amt = kf(t, [[0, 0.5], [PEAK, 1.3], [4.15, 1]]);
      v.setPose(A.addPose(i % 3 === 0 ? XP.laughBelly : XP.laughPoint, laughBounce(t, v.phase, amt)));
      v.setExpression('laugh');
    });
    camera(cam, t, { pos: [Math.sin(a) * R, 6.4, Math.cos(a) * R], look: [0, 4.0, 0], fov: 44 });
  },
};
