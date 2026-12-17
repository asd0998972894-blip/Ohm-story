// Shot 09 (29.70-33.00) "วันหนึ่ง โอมเข้าไปในดันเจี้ยน เพื่อเก็บเลเวล" : follow Ohm from behind into the torch-lit cave mouth
import { createDungeon } from '../../lib/dungeon.js';
import { caveLights, camera, kf } from './common.js';
export default {
  duration: 3.3, mood: 'mystery', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'entrance', torchLights: 4 });
    caveLights(scene, stage, lights, 'entrance', [0, 0, -4]);
    lights.rim.position.set(-8, 10, -20); lights.rim.intensity = 2.2;
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { d, ohm };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t);
    const z = kf(t, [[0, 7], [3.3, -5.5]], (x) => x), x = s.d.extras.land.pathAt(z) * 0.2;
    s.ohm.root.position.set(x, 0, z);
    s.ohm.setPose(A.addPose(A.walk(t, { speed: 1.0 }), { head: [0, Math.sin(t * 1.2) * 0.25, 0] }));
    s.ohm.setExpression('determined', A.isBlinking(t));
    camera(cam, t, { pos: kf(t, [[0, [4, 8.5, 30]], [3.3, [2, 6.2, 17]]]), look: kf(t, [[0, [0, 6, -14]], [3.3, [0, 4.8, -16]]]), fov: 44 });
  },
};
