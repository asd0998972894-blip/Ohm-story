// s28 Morning: people pour out into the street, cheering and hugging.
import * as C from './common.js';
import { dur } from './timeline.js';
const D = dur('s28');
const CROWD = [['townMan', -12, -30, 1.4, 31], ['townWoman', 12, -26, -1.4, 32], ['child', -10, -40, 1.2, 33], ['baker', 11, -44, -1.0, 34], ['lady', -12, -52, 1.0, 35], ['farmer', 12, -58, -1.3, 36], ['child', 9, -34, -1.6, 37, { top: 0xd0a030 }], ['oldMan', -11, -20, 1.5, 38, { cane: true }]];
export default {
  duration: D, mood: 'sunset', bloom: 0.45,
  async setup(ctx) { const town = await C.buildTown(ctx, { tod: 'morning', board: false }); const crowd = C.people(ctx.scene, CROWD); C.shadowFocus(ctx.lights, 0, -40, town.L); return { town, crowd }; },
  update(t, { camera, actions: A }, { town, crowd }) {
    town.tower.setTime(7 + t / 3600);
    crowd.forEach((p, i) => {
      const [, x0, z0, ry] = CROWD[i], k = A.progress(t, 0.1 * i, 1.6 + 0.1 * i), inward = Math.sign(-x0);
      p.root.position.set(x0 + inward * 6 * k, 0, z0); p.root.rotation.y = ry;
      const cheer = A.progress(t, 1.4 + 0.1 * i, 2.0 + 0.1 * i);
      let pose = A.blendPose(A.walk(t + i, { speed: 1.3 }), i % 2 ? A.POSES.victory : A.POSES.wave, cheer);
      if (i % 2 === 0) pose = A.addPose(pose, { shoulderR: [0, 0, Math.sin(t * 9 + i) * 0.35 * cheer] });
      const jump = p.options.preset === 'child' ? Math.abs(Math.sin(t * 6 + i)) * 0.6 * cheer : 0;
      p.setPose({ ...pose, hipsY: (pose.hipsY || 0) + jump }); p.setExpression('happy', false);
    });
    C.camTrack(camera, A, [[0, [5, 7, -2], [-1, 5, -40], 46], [D, [3, 9, -8], [0, 5, -40], 44]], t, 0.6);
  },
};
