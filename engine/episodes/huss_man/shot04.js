// Shot 04 (11.00-15.65) "แต่สำหรับโอม... เขากลับได้รับคลาสที่ไม่มีใครเคยได้ยินมาก่อน" : Ohm steps onto the rune dais, light column rises
import { createTown } from '../../lib/town.js';
import { townLights, camera, kf, lightColumn, plazaCrowd } from './common.js';
const START = 11.0, L = (g) => g - START, RISE = L(12.7);
export default {
  duration: 4.65, mood: 'day', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'day', lanternLights: 0 });
    townLights(scene, stage, lights, 'day', [0, 0, 0]);
    const ohm = createOhm(); scene.add(ohm.root);
    const crowd = plazaCrowd(scene, { seed: 41 });
    const col = lightColumn(scene);
    return { town, ohm, crowd, col };
  },
  update(t, { camera: cam, actions: A }, s) {
    const glow = kf(t, [[RISE - 0.6, 0.35], [RISE, 1.0], [4.65, 0.9]]);
    s.town.update(t, { runeGlow: glow });
    s.col.set(kf(t, [[RISE - 0.1, 0], [RISE + 0.5, 1]]), t);
    // walk onto the dais (from +z), then look up into the light
    const z = kf(t, [[0, 6.5], [1.5, 0]], (x) => x), walking = t < 1.5;
    const y = kf(t, [[0.9, 0], [1.3, 0.5]]);
    s.ohm.root.position.set(0, y, z); s.ohm.root.rotation.y = Math.PI * 0 + (walking ? Math.PI : kf(t, [[1.5, Math.PI], [2.2, 0]]));
    const look = A.poseAt([[1.5, 'relaxed'], [RISE, 'relaxed'], [RISE + 0.6, 'lookUp'], [4.65, 'lookUp']], t);
    s.ohm.setPose(walking ? A.walk(t, { speed: 1.05 }) : A.addPose(look, A.idle(t)));
    s.ohm.setExpression(t > RISE + 0.3 ? 'surprised' : 'serious', A.isBlinking(t));
    s.crowd.forEach((v, i) => { v.setPose(A.addPose(t > RISE ? A.POSES.lookUp : A.POSES.relaxed, A.idle(t + i))); v.setExpression(t > RISE + 0.2 ? 'surprised' : 'neutral', A.isBlinking(t, i)); });
    camera(cam, t, { pos: kf(t, [[0, [2.5, 3.6, 19]], [4.65, [1.2, 4.8, 10.5]]]), look: kf(t, [[0, [0, 3.6, 2]], [4.65, [0, 5.2, 0]]]), fov: 38 });
  },
};
