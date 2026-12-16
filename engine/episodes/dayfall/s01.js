// s01 Hook: the tower clock ticks... and stops on "พรุ่งนี้". Pull back to reveal the town at sunset.
import * as C from './common.js';
import * as T from '../../lib/town.js';
import { dur, at } from './timeline.js';
const STOP = at('s01', 5.45);
export default {
  duration: dur('s01'), mood: 'sunset', bloom: 0.45,
  async setup(ctx) { const town = await C.buildTown(ctx, { tod: 'sunset', board: false, gate: false }); C.shadowFocus(ctx.lights, 0, -120, town.L); return { town }; },
  update(t, { camera, actions: A }, { town }) {
    town.tower.setTime(T.tickTime(t, 6 + 47 / 60, STOP)); town.tower.clocks[0].setGlow(0.35 * (1 - A.progress(t, STOP, STOP + 0.6)) + 0.12);
    const cz = C.TOWER_Z + 7.2, cy = 52.5;
    C.camTrack(camera, A, [
      [0, [0.3, cy, cz + 17], [0, cy, cz], 36],
      [1.4, [0.2, cy - 0.2, cz + 18.5], [0, cy, cz], 36],
      [6.65, [9, 15, -48], [0, 40, C.TOWER_Z], 38],
    ], t, 0.6);
  },
};
