// Shot 07 (21.95-25.35) "เพราะสกิลเดียวที่เขามี คือการตะโกนว่า... ฮัส!" : Ohm tries it - one tiny weak ring
import { createTown } from '../../lib/town.js';
import { createSoundWaves } from '../../lib/fx_sound.js';
import { townLights, camera, kf, plazaCrowd, XP, laughBounce, makeHud, comicText, popScale } from './common.js';
const START = 21.95, L = (g) => g - START, HUSS = L(24.76);
export default {
  duration: 3.4, mood: 'day', bloom: 0.35,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'day', lanternLights: 0 });
    townLights(scene, stage, lights, 'day', [0, 0, 0]);
    const ohm = createOhm(); ohm.root.position.y = 0.5; scene.add(ohm.root);
    const crowd = plazaCrowd(scene, { n: 16, radius: 7.5, seed: 47, gap: 0.8 });
    const waves = createSoundWaves(scene);
    const hud = makeHud(stage);
    const txt = hud.add(comicText('huss..', { size: 90, burst: null, color: '#dff4ff', stroke: '#24405a' }), { x: 640, y: 1260, opacity: 0, z: 3 });
    return { town, ohm, crowd, waves, txt };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.3 });
    s.ohm.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [HUSS - 0.9, 'relaxed'], [HUSS - 0.3, XP.cupShout], [HUSS + 0.3, XP.cupShout], [HUSS + 0.8, XP.deadpan], [3.4, XP.deadpan]], t), A.idle(t)));
    s.ohm.setExpression(t > HUSS - 0.05 && t < HUSS + 0.4 ? 'shout' : t > HUSS + 0.4 ? 'sad' : 'determined', A.isBlinking(t));
    s.waves.update(t, [{ t0: HUSS, pos: [0, 5.4, 1.2], dir: [0.6, 0.15, 1], power: 0.12 }]);
    const p = popScale(t, HUSS + 0.02, { dur: 0.25, tOut: HUSS + 0.7, outDur: 0.35 });
    s.txt.set({ scale: p * 0.9, opacity: Math.min(1, p), y: 1260 - Math.max(0, t - HUSS) * 60 });
    s.crowd.forEach((v, i) => { const after = t > HUSS + 0.25; v.setPose(A.addPose(after ? (i % 2 ? XP.laughBelly : XP.laughPoint) : A.POSES.relaxed, after ? laughBounce(t, v.phase, 1.2) : A.idle(t + i))); v.setExpression(after ? 'laugh' : 'neutral', !after && A.isBlinking(t, i)); });
    camera(cam, t, { pos: kf(t, [[0, [1.8, 5.2, 10.5]], [3.4, [1.0, 5.4, 8.2]]]), look: kf(t, [[0, [0, 4.9, 0]], [3.4, [0, 5.3, 0]]]), fov: 38 });
  },
};
