// Shot 23 (90.90-97.50) "แต่มีข้อเสียอยู่อย่างหนึ่ง... / ทุกครั้งที่โอมเดินผ่านเมือง / ผู้คนจะตะโกนใส่เขาพร้อมกันว่า..."
// day: side tracking shot, Ohm walks proudly down the street; people stop and turn toward him one by one
import { createTown } from '../../lib/town.js';
import { createCrowd } from '../../lib/villager.js';
import { townLights, camera, kf, makeHud } from './common.js';
const START = 90.9, L = (g) => g - START, TURN = L(95.0), NOTICE = L(96.3);
export default {
  duration: 6.6, mood: 'day', bloom: 0.3,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'day', lanternLights: 0 });
    townLights(scene, stage, lights, 'day', [0, 0, 24]);
    const ohm = createOhm(); scene.add(ohm.root);
    const pos = [];
    for (let i = 0; i < 9; i++) pos.push([-4.4 - (i % 3) * 0.9, 34 - i * 2.4, (i % 2 ? 1 : -1) * 1.2 + Math.PI / 2]);
    const crowd = createCrowd(scene, pos, { seed: 77 });
    crowd.forEach((v) => { v.baseRy = v.root.rotation.y; });
    return { town, ohm, crowd };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.3 });
    const walking = t < NOTICE;
    const z = kf(t, [[0, 36], [NOTICE, 20.5], [6.6, 20.2]], (x) => x);
    s.ohm.root.position.set(-0.8, 0, z); s.ohm.root.rotation.y = walking ? Math.PI : kf(t, [[NOTICE, Math.PI], [NOTICE + 0.4, Math.PI - 0.9]]);
    if (walking) s.ohm.setPose(A.addPose(A.walk(t, { speed: 0.9 }), { torso: [-0.1, 0, 0], head: [-0.15, 0, 0], shoulderL: [0, 0, 0.1], shoulderR: [0, 0, -0.1] }));
    else s.ohm.setPose(A.addPose(A.POSES.alert, A.idle(t)));
    s.ohm.setExpression(walking ? 'happy' : 'surprised', A.isBlinking(t));
    const oz = s.ohm.root.position.z;
    s.crowd.forEach((v, i) => {
      const myT = TURN + i * 0.12;
      const face = Math.atan2(-0.8 - v.root.position.x, oz - v.root.position.z);
      v.root.rotation.y = kf(t, [[myT, v.baseRy], [myT + 0.35, face]]);
      const talk = t < myT;
      v.setPose(A.addPose(talk ? (i % 2 ? A.POSES.relaxed : A.POSES.thinking || A.POSES.relaxed) : A.POSES.alert, A.idle(t + v.phase)));
      v.setExpression(talk ? (i % 3 ? 'happy' : 'laugh') : 'happy');
    });
    camera(cam, t, { pos: [3.6, 4.2, oz - 14], look: [-1.6, 4.0, oz + 1], fov: 46 });
  },
};
