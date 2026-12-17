// Shot 25 (100.00-104.06) "ถ้าได้คลาสแบบโอม... จะตะโกนว่าอะไร? คอมเมนต์มาเลย!" : Ohm sighs, then turns to camera and points
import { createTown } from '../../lib/town.js';
import { townLights, camera, kf, XP, makeHud, systemWindow, popScale, faceLight } from './common.js';
const START = 100.0, L = (g) => g - START, POINT = L(101.6), CTA = L(102.74);
export default {
  duration: 4.06, mood: 'sunset', bloom: 0.4,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'sunset', lanternLights: 2 });
    townLights(scene, stage, lights, 'sunset', [0, 0, 20]);
    const ohm = createOhm(); ohm.root.position.set(-0.8, 0, 20.2); scene.add(ohm.root);
    const fl = faceLight(scene, { color: 0xffe2c8, intensity: 12 }); fl.position.set(0.5, 5.5, 25);
    const hud = makeHud(stage);
    const cta = hud.add(systemWindow({ title: 'OHM STORY', lines: [{ text: 'คอมเมนต์มาเลย!', size: 104, color: '#ffd84a' }] }), { x: 540, y: 1580, opacity: 0, z: 3 });
    return { town, ohm, cta };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.4, lanternK: 1 });
    s.ohm.root.rotation.y = kf(t, [[0, 0.7], [POINT - 0.4, 0.7], [POINT, 0]]);
    const pose = A.poseAt([[0, XP.slump], [0.9, XP.slump], [1.3, XP.shrug], [POINT - 0.1, XP.shrug], [POINT + 0.2, XP.pointCam], [4.06, XP.pointCam]], t);
    s.ohm.setPose(A.addPose(pose, A.idle(t)));
    s.ohm.setExpression(t < 1.2 ? 'sad' : t < POINT ? 'neutral' : 'happy', A.isBlinking(t));
    const p = popScale(t, CTA, { dur: 0.3 }); s.cta.set({ scale: p, opacity: Math.min(1, p * 2) });
    camera(cam, t, { pos: [kf(t, [[0, 2.4], [4.06, 0.2]]), kf(t, [[0, 4.6], [4.06, 4.6]]), 20.2 + kf(t, [[0, 11], [4.06, 7.2]], (x) => x)], look: [-0.6, 4.4, 20.2], fov: 40 });
  },
};
