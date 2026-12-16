// s08 Ohm reads the rules (close-up from the board side); behind him townspeople hurry home.
import * as C from './common.js';
import { dur } from './timeline.js';
export default {
  duration: dur('s08'), mood: 'sunset', bloom: 0.4,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'dusk', lampLights: [16, -1] });
    const ohm = ctx.createOhm(); ctx.scene.add(ohm.root); ohm.root.position.set(0.6, 0, -8); ohm.root.rotation.y = Math.PI;
    const runners = C.people(ctx.scene, [['townWoman', -12, 18, Math.PI / 2, 1], ['farmer', 13, 30, -Math.PI / 2, 2], ['child', -10, 24, Math.PI / 2, 3]]);
    C.shadowFocus(ctx.lights, 0, 0, town.L);
    const fill = C.faceLight(ctx.scene, { intensity: 22 }); fill.position.set(2.5, 7, -13);
    return { town, ohm, runners };
  },
  update(t, { camera, actions: A }, { town, ohm, runners }) {
    town.tower.setTime(7.0 + t / 3600);
    ohm.setPose(A.addPose(A.addPose(A.POSES.relaxed, A.idle(t)), { head: [-0.3 + Math.sin(t * 0.8) * 0.04, Math.sin(t * 0.6) * 0.1, 0] }));
    ohm.setExpression(t < 2 ? 'thinking' : 'serious', A.isBlinking(t));
    const sp = [5.5, -5, 6.5];
    runners.forEach((p, i) => {
      const x0 = [-12, 13, -10][i]; p.root.position.x = x0 + sp[i] * t;
      p.setPose(A.walk(t + i, { speed: 1.6, run: true })); p.setExpression('scared', false);
    });
    C.camTrack(camera, A, [[0, [1.8, 5.6, -16.5], [0.4, 4.9, -8], 40], [dur('s08'), [1.0, 5.4, -15.2], [0.5, 5.0, -8], 38]], t, 0.6);
  },
};
