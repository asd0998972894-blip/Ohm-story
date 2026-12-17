// Shot 08 (25.35-29.70) "แถมตอนเริ่มต้น... เขายังมีเลเวลเพียงหนึ่ง อีกด้วย" : Lv. 1 pops, Ohm slumps, camera pulls up and away
import { createTown } from '../../lib/town.js';
import { townLights, camera, kf, XP, makeHud, levelCanvas, popScale, walkAlong } from './common.js';
import { createCrowd } from '../../lib/villager.js';
const START = 25.35, L = (g) => g - START, LV = L(27.3);
export default {
  duration: 4.35, mood: 'sunset', bloom: 0.4,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'sunset', lanternLights: 3 });
    townLights(scene, stage, lights, 'sunset', [0, 0, 0]);
    const ohm = createOhm(); ohm.root.position.y = 0.5; scene.add(ohm.root);
    const paths = [[[5, 4], [16, 14]], [[-6, 3], [-17, 10]], [[3, -6], [10, -22]], [[-4, -5], [-8, -24]], [[7, -2], [19, -4]]];
    const leavers = createCrowd(scene, paths.map(([a]) => [a[0], a[1], 0]), { seed: 51 }); leavers.forEach((v, i) => (v.path = paths[i]));
    const hud = makeHud(stage);
    const lv = hud.add(levelCanvas(1, { size: 130, color: '#ff8a7a' }), { x: 540, y: 1480, opacity: 0, z: 3 });
    return { town, ohm, leavers, lv };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.15, lanternK: 1 });
    s.ohm.setPose(A.addPose(A.poseAt([[0, XP.deadpan], [LV, XP.deadpan], [LV + 0.5, XP.slump], [4.35, XP.slump]], t), A.idle(t, 0.7)));
    s.ohm.setExpression(t > LV ? 'sad' : 'neutral', A.isBlinking(t));
    s.leavers.forEach((v, i) => { walkAlong(v, t, A, { from: v.path[0], to: v.path[1], t0: 0.2 + i * 0.15, t1: 6 + i * 0.3, speed: 1.0 }); v.setExpression('happy', A.isBlinking(t, i)); });
    const p = popScale(t, LV, { dur: 0.3 }); s.lv.set({ scale: p, opacity: Math.min(1, p * 2), y: 1480 - Math.max(0, t - LV - 0.6) * 25 });
    camera(cam, t, { pos: kf(t, [[0, [0.5, 5.4, 11]], [1.6, [0.6, 5.6, 11.8]], [4.35, [1.5, 15, 22]]]), look: kf(t, [[0, [0, 5.0, 0]], [4.35, [0, 2.5, 0]]]), fov: 38 });
  },
};
