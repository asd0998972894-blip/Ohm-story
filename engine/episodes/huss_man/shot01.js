// Shot 01 (0.00-4.45) "ในเมืองนี้... ทุกคนที่เกิดมา จะได้รับคลาสอาชีพ" : crane down over the town, class icons over heads
import { createTown } from '../../lib/town.js';
import { createCrowd, createVillager } from '../../lib/villager.js';
import { townLights, camera, kf, iconSprite, walkAlong } from './common.js';
const ICONS = ['⚔️', '🔮', '🗡️', '🏹', '🛡️', '🔨', '🪄', '⚔️', '🏹', '🔮'];
export default {
  duration: 4.45, mood: 'day', bloom: 0.3,
  setup({ scene, stage, lights }) {
    const town = createTown(scene, { sky: 'day', lanternLights: 0 });
    townLights(scene, stage, lights, 'day', [0, 0, -6]);
    const paths = [[[-3, 18], [-2, -30]], [[3, -24], [2.5, 16]], [[-9, 4], [8, -6]], [[7, 9], [-6, 2]], [[-1, -10], [1, 14]], [[10, -3], [-11, -9]], [[-4, -34], [-3, 8]], [[4, 4], [5, -40]], [[-12, -6], [9, 6]], [[1.5, 20], [0, -16]]];
    const walkers = createCrowd(scene, paths.map(([a]) => [a[0], a[1], 0]), { seed: 11 });
    walkers.forEach((w, i) => { const ic = iconSprite(ICONS[i], { size: 1.5 }); ic.position.y = 7.4; w.root.add(ic); w.icon = ic; w.path = paths[i]; });
    return { town, walkers };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.3 });
    s.walkers.forEach((w, i) => {
      walkAlong(w, t + w.phase, A, { from: w.path[0], to: w.path[1], t0: 0, t1: 40 + i * 3, speed: 1.0 + (i % 3) * 0.1 });
      w.icon.position.y = 7.4 + Math.sin(t * 2 + i) * 0.15; w.setExpression(i % 3 ? 'happy' : 'neutral', A.isBlinking(t, i));
    });
    camera(cam, t, { pos: kf(t, [[0, [2, 30, 48]], [4.45, [1, 6.8, 21]]]), look: kf(t, [[0, [0, 2, -8]], [4.45, [0, 5, -4]]]), fov: kf(t, [[0, 40], [4.45, 42]]) });
  },
};
