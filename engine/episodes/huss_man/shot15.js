// Shot 15 (52.30-55.75) "แต่เรื่องยังไม่จบ / เมื่อโอมเดินลึกเข้าไปในดันเจี้ยน" : low tracking behind Ohm into a vast dark hall
import { createDungeon } from '../../lib/dungeon.js';
import { createBoss } from '../../lib/monsters.js';
import { caveLights, camera, kf, faceLight } from './common.js';
export const CROUCH = { torso: [0.55, 0, 0], head: [0.5, 0, 0], hipL: [-1.0, 0, 0.1], kneeL: [1.6, 0, 0], hipR: [-1.0, 0, -0.1], kneeR: [1.6, 0, 0], shoulderL: [-0.5, 0, 0.2], shoulderR: [-0.5, 0, -0.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], hipsY: -3.2 };
export default {
  duration: 3.45, mood: 'danger', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'chamber', torchLights: 2 });
    caveLights(scene, stage, lights, 'chamber', [0, 0, 6]);
    lights.key.intensity = 0.9;
    const bl = faceLight(scene, { color: 0xff6a3a, intensity: 14, distance: 26 }); bl.position.set(0, 3, 4);
    const back = faceLight(scene, { color: 0xffe2c8, intensity: 45, distance: 22 }); back.position.set(3, 7, 24);
    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const boss = createBoss(); boss.root.position.set(0, 0, -8); boss.setPose(CROUCH); boss.setEyes(0); scene.add(boss.root);
    return { d, ohm, boss };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t, { lavaK: 0.35, dustFall: 0.25 });
    s.boss.setEyes(0.02 + 0.03 * Math.sin(t * 2)); s.boss.setPose({ ...CROUCH, torso: [0.55 + Math.sin(t * 1.1) * 0.02, 0, 0] });
    const z = kf(t, [[0, 18.5], [3.45, 14.5]], (x) => x);
    s.ohm.root.position.set(0.4, 0, z);
    s.ohm.setPose(A.addPose(A.walk(t, { speed: 0.85 }), { head: [-0.12, Math.sin(t * 1.4) * 0.3, 0] }));
    s.ohm.setExpression('serious', A.isBlinking(t));
    camera(cam, t, { pos: kf(t, [[0, [4.5, 4.5, 30.5]], [3.45, [3.5, 5.0, 27.5]]]), look: kf(t, [[0, [0, 5.0, 0]], [3.45, [0, 6.0, -4]]]), fov: 60 });
  },
};
