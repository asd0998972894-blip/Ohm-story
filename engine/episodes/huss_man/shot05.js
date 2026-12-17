// Shot 05 (15.65-17.80) "คลาส... ฮัสแมน!" : snap zoom to Ohm's face, system window CLASS: HUSS MAN
import { createTown } from '../../lib/town.js';
import { townLights, camera, kf, lightColumn, plazaCrowd, makeHud, systemWindow, popScale } from './common.js';
const START = 15.65, L = (g) => g - START, REVEAL = L(16.56);
export default {
  duration: 2.15, mood: 'day', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'day', lanternLights: 0 });
    townLights(scene, stage, lights, 'day', [0, 0, 0]);
    const ohm = createOhm(); ohm.root.position.y = 0.5; scene.add(ohm.root);
    const crowd = plazaCrowd(scene, { seed: 41 });
    const col = lightColumn(scene);
    const hud = makeHud(stage);
    const win = hud.add(systemWindow({ lines: [{ text: 'CLASS', size: 64, color: '#9ad8ff' }, { text: 'HUSS MAN', size: 150, color: '#ffd84a' }] }), { x: 540, y: 1640, opacity: 0, z: 3 });
    return { town, ohm, crowd, col, win };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: kf(t, [[0, 0.9], [REVEAL + 0.3, 0.4]]) });
    s.col.set(kf(t, [[0, 0.9], [REVEAL, 1.0], [REVEAL + 0.6, 0.25]]), t + 4);
    s.ohm.setPose(A.addPose(A.poseAt([[0, 'lookUp'], [REVEAL - 0.1, 'lookUp'], [REVEAL + 0.15, 'shocked'], [2.15, 'shocked']], t), A.idle(t)));
    s.ohm.setExpression(t > REVEAL ? 'surprised' : 'thinking', t > REVEAL + 1.0 && A.isBlinking(t));
    s.crowd.forEach((v, i) => { v.setPose(A.addPose(A.POSES.relaxed, A.idle(t + i))); v.setExpression(t > REVEAL ? 'surprised' : 'neutral'); });
    const p = popScale(t, REVEAL, { dur: 0.3 }); s.win.set({ scale: p, opacity: Math.min(1, p * 2) });
    const snap = (x) => 1 - Math.pow(1 - x, 5);
    camera(cam, t, { pos: kf(t, [[0, [1.2, 4.9, 10.5]], [REVEAL - 0.08, [1.0, 5.0, 10]], [REVEAL + 0.12, [0.3, 5.9, 7.2], snap], [2.15, [0.25, 5.95, 6.8]]]),
      look: kf(t, [[0, [0, 5.3, 0]], [REVEAL + 0.12, [0, 6.2, 0], snap]]), fov: kf(t, [[0, 38], [REVEAL + 0.12, 33, snap]]), shakes: [{ t0: REVEAL + 0.1, amp: 0.06, dur: 0.35 }] });
  },
};
