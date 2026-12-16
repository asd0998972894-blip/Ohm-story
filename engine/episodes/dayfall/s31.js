// s31 Final: Ohm on the clock tower, watching over the town, stuck in the same sunset forever.
// The camera pulls away until he is a tiny figure; the clock's last tick, then stillness.
import * as C from './common.js';
import * as T from '../../lib/town.js';
import { dur, at } from './timeline.js';
const D = dur('s31'), STOP = at('s31', 167.2);
export default {
  duration: D, mood: 'sunset', bloom: 0.55,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'sunset', board: false, gate: false });
    const ohm = ctx.createOhm(); ctx.scene.add(ohm.root); ohm.root.position.set(-2.6, 64.5, C.TOWER_Z + 5.4); ohm.root.rotation.y = 0.25;
    const fill = C.faceLight(ctx.scene, { color: 0xffc090, intensity: 16, distance: 12 }); fill.position.set(-5, 71, C.TOWER_Z + 11);
    C.shadowFocus(ctx.lights, 0, -130, town.L);
    return { town, ohm };
  },
  update(t, { camera, actions: A }, { town, ohm }) {
    town.tower.setTime(T.tickTime(t, 6 + 47 / 60, STOP));
    ohm.setPose(A.addPose(A.addPose(A.POSES.relaxed, A.idle(t, 0.7)), { head: [0.3, 0, 0] })); ohm.setExpression(t < 4 ? 'sad' : 'neutral', A.isBlinking(t));
    const z0 = C.TOWER_Z;
    C.camTrack(camera, A, [[0, [-6.5, 69.4, z0 + 14.5], [-2.6, 68.8, z0 + 5.4], 36], [1.5, [-6.8, 69.2, z0 + 16], [-2.6, 68.6, z0 + 5.4], 36], [D, [8, 46, z0 + 105], [0, 58, z0], 40]], t, 0.25);
  },
};
